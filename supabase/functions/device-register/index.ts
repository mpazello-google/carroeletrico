import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { device_id, name } = await req.json();

    if (!device_id) {
      return new Response(
        JSON.stringify({ error: "device_id is required" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    // Check if device already exists
    const { data: existing } = await supabase
      .from("devices")
      .select("id")
      .eq("device_id", device_id)
      .maybeSingle();

    if (existing) {
      // Update last_seen and online status
      await supabase
        .from("devices")
        .update({ online: true, last_seen: new Date().toISOString() })
        .eq("id", existing.id);

      return new Response(
        JSON.stringify({ status: "updated", id: existing.id }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Insert new device
    const { data: device, error } = await supabase
      .from("devices")
      .insert({
        device_id,
        name: name || device_id,
        online: true,
        last_seen: new Date().toISOString(),
      })
      .select("id")
      .single();

    if (error) throw error;

    // Create 8 default relays
    const relays = Array.from({ length: 8 }, (_, i) => ({
      device_id: device.id,
      relay_number: i + 1,
      name: `Relay ${i + 1}`,
    }));
    await supabase.from("relays").insert(relays);

    return new Response(
      JSON.stringify({ status: "created", id: device.id }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (err) {
    return new Response(
      JSON.stringify({ error: err.message }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
