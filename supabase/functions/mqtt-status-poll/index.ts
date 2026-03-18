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

    // Read MQTT config
    const { data: configRows, error: configError } = await supabase
      .from("mqtt_config")
      .select("key, value");

    if (configError) throw new Error(`Failed to read MQTT config: ${configError.message}`);

    const config: Record<string, string> = {};
    configRows?.forEach((row: { key: string; value: string }) => {
      config[row.key] = row.value;
    });

    const host = config.broker_host || Deno.env.get("HIVEMQ_HOST")!;
    const username = config.username || Deno.env.get("HIVEMQ_USERNAME")!;
    const password = config.password || Deno.env.get("HIVEMQ_PASSWORD")!;
    const topicPrefix = config.topic_prefix || "ems";

    // Fetch all devices from DB to map device_id -> uuid
    const { data: devices, error: devError } = await supabase
      .from("devices")
      .select("id, device_id");

    if (devError) throw new Error(`Failed to read devices: ${devError.message}`);

    const deviceMap = new Map<string, string>();
    devices?.forEach((d: { id: string; device_id: string }) => {
      deviceMap.set(d.device_id, d.id);
    });

    if (deviceMap.size === 0) {
      return new Response(
        JSON.stringify({ status: "no_devices" }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const brokerUrl = `wss://${host}:8884/mqtt`;
    const statusTopic = `devices/+/status`;

    console.log(`Subscribing to ${statusTopic} on ${host}`);

    const collected: Array<{ device: string; payload: Record<string, unknown> }> = [];

    await new Promise<void>((resolve, reject) => {
      const timeout = setTimeout(() => {
        console.log(`Poll timeout reached, collected ${collected.length} messages`);
        client.end();
        resolve();
      }, 5000);

      const client = mqtt.connect(brokerUrl, {
        username,
        password,
        protocol: "wss",
        connectTimeout: 8000,
        clean: true,
      });

      client.on("connect", () => {
        console.log("Connected, subscribing to status topics");
        client.subscribe(statusTopic, { qos: 1 }, (err) => {
          if (err) {
            clearTimeout(timeout);
            client.end();
            reject(err);
          }
        });
      });

      client.on("message", (_topic: string, message: Buffer) => {
        try {
          const parsed = JSON.parse(message.toString());
          console.log("Received status:", parsed);
          collected.push({ device: parsed.device, payload: parsed });
        } catch (e) {
          console.error("Failed to parse message:", e);
        }
      });

      client.on("error", (err) => {
        clearTimeout(timeout);
        console.error("MQTT error:", err.message);
        client.end();
        reject(err);
      });
    });

    // Deduplicate: keep only the latest message per device (highest ts)
    const latestByDevice = new Map<string, { device: string; payload: Record<string, unknown> }>();
    for (const msg of collected) {
      const existing = latestByDevice.get(msg.device);
      const msgTs = Number(msg.payload.ts || 0);
      const existingTs = existing ? Number(existing.payload.ts || 0) : -1;
      if (msgTs > existingTs) {
        latestByDevice.set(msg.device, msg);
      }
    }

    // Update DB for each device's latest status
    const updates: string[] = [];

    for (const [, msg] of latestByDevice) {
      const deviceUuid = deviceMap.get(msg.device);
      if (!deviceUuid) {
        console.log(`Unknown device: ${msg.device}, skipping`);
        continue;
      }

      // Update each relay state
      for (let i = 1; i <= 8; i++) {
        const key = `relay${i}`;
        if (key in msg.payload) {
          const state = Boolean(msg.payload[key]);
          const { error } = await supabase
            .from("relays")
            .update({ state })
            .eq("device_id", deviceUuid)
            .eq("relay_number", i);

          if (error) {
            console.error(`Failed to update relay ${i} for ${msg.device}:`, error.message);
          }
        }
      }

      // Update device online status and last_seen
      await supabase
        .from("devices")
        .update({ online: true, last_seen: new Date().toISOString() })
        .eq("id", deviceUuid);

      // Log status in relay_status table
      await supabase.from("relay_status").insert({
        device_id: deviceUuid,
        status: msg.payload,
      });

      updates.push(msg.device);
    }

    return new Response(
      JSON.stringify({ status: "ok", devices_updated: updates, messages_collected: collected.length }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (err) {
    console.error("Error:", err.message);
    return new Response(
      JSON.stringify({ error: err.message }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
