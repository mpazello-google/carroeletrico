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

    if (!topic || payload === undefined) {
      return new Response(
        JSON.stringify({ error: "topic and payload are required" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const host = Deno.env.get("HIVEMQ_HOST")!;
    const username = Deno.env.get("HIVEMQ_USERNAME")!;
    const password = Deno.env.get("HIVEMQ_PASSWORD")!;

    // HiveMQ Cloud REST API for MQTT publish
    const url = `https://${host}:8443/api/v1/mqtt/publish`;
    const auth = btoa(`${username}:${password}`);

    const mqttPayload = typeof payload === "string" ? payload : JSON.stringify(payload);

    const response = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Basic ${auth}`,
      },
      body: JSON.stringify({
        topic,
        payload: mqttPayload,
        qos: 1,
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`HiveMQ API error: ${response.status} - ${errorText}`);
    }

    // Consume body
    await response.text();

    return new Response(
      JSON.stringify({ status: "published", topic }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (err) {
    return new Response(
      JSON.stringify({ error: err.message }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
