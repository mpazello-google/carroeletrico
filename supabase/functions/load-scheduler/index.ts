import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";
import mqtt from "npm:mqtt@5.10.4";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    const now = new Date();
    const results = { started: 0, completed: 0, errors: [] as string[] };

    // 1. Find scheduled/pending loads that should START (start_time <= now)
    const { data: toStart, error: startErr } = await supabase
      .from("loads")
      .select("*, relays(*, devices(device_id))")
      .in("status", ["pending", "scheduled"])
      .lte("start_time", now.toISOString());

    if (startErr) throw startErr;

    // 2. Find running loads that should STOP (start_time + duration_hours <= now)
    const { data: running, error: runErr } = await supabase
      .from("loads")
      .select("*, relays(*, devices(device_id))")
      .eq("status", "running");

    if (runErr) throw runErr;

    // Read MQTT config
    const { data: configRows } = await supabase
      .from("mqtt_config")
      .select("key, value");

    const config: Record<string, string> = {};
    configRows?.forEach((row: { key: string; value: string }) => {
      config[row.key] = row.value;
    });

    const host = config.broker_host || Deno.env.get("HIVEMQ_HOST")!;
    const username = config.username || Deno.env.get("HIVEMQ_USERNAME")!;
    const password = config.password || Deno.env.get("HIVEMQ_PASSWORD")!;
    const brokerUrl = `wss://${host}:8884/mqtt`;

    // Helper to publish MQTT command
    const publishCommand = (deviceId: string, relayNumber: number, state: boolean): Promise<void> => {
      return new Promise((resolve, reject) => {
        const timeout = setTimeout(() => reject(new Error("MQTT timeout")), 10000);
        const client = mqtt.connect(brokerUrl, {
          username,
          password,
          protocol: "wss",
          connectTimeout: 8000,
          clean: true,
        });

        client.on("connect", () => {
          const topic = `devices/${deviceId}/command`;
          const payload = JSON.stringify({
            device: deviceId,
            [`relay${relayNumber}`]: state,
            ts: Math.floor(Date.now() / 1000),
          });

          client.publish(topic, payload, { qos: 1 }, (err) => {
            clearTimeout(timeout);
            client.end();
            if (err) reject(err);
            else resolve();
          });
        });

        client.on("error", (err) => {
          clearTimeout(timeout);
          client.end();
          reject(err);
        });
      });
    };

    // START loads
    for (const load of toStart || []) {
      try {
        const relay = load.relays as any;
        const device = relay?.devices;
        if (!relay || !device) continue;

        // Turn on relay in DB
        await supabase.from("relays").update({ state: true }).eq("id", relay.id);

        // Update load status
        await supabase.from("loads").update({
          status: "running",
          start_time: load.start_time || now.toISOString(),
        }).eq("id", load.id);

        // Log command
        await supabase.from("relay_commands").insert({
          relay_id: relay.id,
          command: { state: true, ts: Date.now(), source: "scheduler" },
        });

        // Send MQTT command
        await publishCommand(device.device_id, relay.relay_number, true);

        results.started++;
        console.log(`Started load ${load.id} on relay ${relay.relay_number}`);
      } catch (err) {
        results.errors.push(`Start ${load.id}: ${err.message}`);
        console.error(`Failed to start load ${load.id}:`, err.message);
      }
    }

    // STOP loads that exceeded duration
    for (const load of running || []) {
      try {
        // Skip manual loads (duration_hours = 0) — they are stopped manually
        if (!load.duration_hours || load.duration_hours <= 0) continue;

        const startTime = new Date(load.start_time!);
        const endTime = new Date(startTime.getTime() + load.duration_hours * 3600000);

        if (now < endTime) continue; // Not yet time to stop

        const relay = load.relays as any;
        const device = relay?.devices;
        if (!relay || !device) continue;

        // Check if other running loads use the same relay
        const otherRunning = (running || []).filter(
          (l) => l.id !== load.id && l.relay_id === load.relay_id
        );
        const hasStartTimeInFuture = otherRunning.some((l) => {
          const lEnd = new Date(new Date(l.start_time!).getTime() + l.duration_hours * 3600000);
          return lEnd > now;
        });

        // Turn off relay only if no other active loads
        if (!hasStartTimeInFuture) {
          await supabase.from("relays").update({ state: false }).eq("id", relay.id);

          // Send MQTT command
          await publishCommand(device.device_id, relay.relay_number, false);

          // Log command
          await supabase.from("relay_commands").insert({
            relay_id: relay.id,
            command: { state: false, ts: Date.now(), source: "scheduler" },
          });
        }

        // Update load status
        await supabase.from("loads").update({
          status: "completed",
          end_time: now.toISOString(),
        }).eq("id", load.id);

        results.completed++;
        console.log(`Completed load ${load.id} on relay ${relay.relay_number}`);
      } catch (err) {
        results.errors.push(`Stop ${load.id}: ${err.message}`);
        console.error(`Failed to stop load ${load.id}:`, err.message);
      }
    }

    console.log("Scheduler results:", results);

    return new Response(
      JSON.stringify({ status: "ok", ...results }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (err) {
    console.error("Scheduler error:", err.message);
    return new Response(
      JSON.stringify({ error: err.message }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
