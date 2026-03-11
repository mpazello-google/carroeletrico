import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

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
    const qos = parseInt(config.qos || "1");

    console.log("Using broker:", host, "username:", username);

    // HiveMQ Cloud REST API for MQTT publish
    const url = `https://${host}:8443/api/v1/mqtt/publish`;
    const auth = btoa(`${username}:${password}`);

    const mqttPayload = typeof payload === "string" ? payload : JSON.stringify(payload);

    console.log("Publishing to:", url, "topic:", topic);

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 10000);

    try {
      const response = await fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Basic ${auth}`,
        },
        body: JSON.stringify({
          topic,
          payload: mqttPayload,
          qos,
        }),
        signal: controller.signal,
      });

      clearTimeout(timeout);

      const responseText = await response.text();
      console.log("HiveMQ response:", response.status, responseText);

      if (!response.ok) {
        throw new Error(`HiveMQ API error: ${response.status} - ${responseText}`);
      }

      return new Response(
        JSON.stringify({ status: "published", topic }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    } catch (fetchErr) {
      clearTimeout(timeout);
      if (fetchErr.name === "AbortError") {
        console.error("HiveMQ request timed out");
        throw new Error("HiveMQ request timed out after 10s");
      }
      throw fetchErr;
    }
  } catch (err) {
    console.error("Error:", err.message);
    return new Response(
      JSON.stringify({ error: err.message }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
