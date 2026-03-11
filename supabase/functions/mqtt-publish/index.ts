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
    const { topic, payload } = await req.json();
    console.log("Received request:", { topic, payload });

    if (!topic || payload === undefined) {
      return new Response(
        JSON.stringify({ error: "topic and payload are required" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Read MQTT config from database
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    const { data: configRows, error: configError } = await supabase
      .from("mqtt_config")
      .select("key, value");

    if (configError) {
      console.error("Error reading mqtt_config:", configError);
      throw new Error(`Failed to read MQTT config: ${configError.message}`);
    }

    const config: Record<string, string> = {};
    configRows?.forEach((row: { key: string; value: string }) => {
      config[row.key] = row.value;
    });

    const host = config.broker_host || Deno.env.get("HIVEMQ_HOST")!;
    const username = config.username || Deno.env.get("HIVEMQ_USERNAME")!;
    const password = config.password || Deno.env.get("HIVEMQ_PASSWORD")!;
    const qos = parseInt(config.qos || "1") as 0 | 1 | 2;

    console.log("Connecting to broker:", host, "username:", username);

    // Connect via MQTT over secure WebSocket (port 8884 for HiveMQ Cloud)
    const brokerUrl = `wss://${host}:8884/mqtt`;

    const mqttPayload = typeof payload === "string" ? payload : JSON.stringify(payload);

    // Publish using mqtt.js
    await new Promise<void>((resolve, reject) => {
      const timeout = setTimeout(() => {
        reject(new Error("MQTT connection timed out after 10s"));
      }, 10000);

      const client = mqtt.connect(brokerUrl, {
        username,
        password,
        protocol: "wss",
        connectTimeout: 8000,
        clean: true,
      });

      client.on("connect", () => {
        console.log("Connected to MQTT broker");
        client.publish(topic, mqttPayload, { qos }, (err) => {
          clearTimeout(timeout);
          if (err) {
            console.error("Publish error:", err);
            client.end();
            reject(err);
          } else {
            console.log("Published successfully to:", topic);
            client.end();
            resolve();
          }
        });
      });

      client.on("error", (err) => {
        clearTimeout(timeout);
        console.error("MQTT connection error:", err.message);
        client.end();
        reject(err);
      });
    });

    return new Response(
      JSON.stringify({ status: "published", topic }),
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
