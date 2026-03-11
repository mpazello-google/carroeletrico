import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useEffect } from "react";

export function useRelays(deviceId?: string) {
  const query = useQuery({
    queryKey: ["relays", deviceId],
    queryFn: async () => {
      let q = supabase.from("relays").select("*, relay_phases(*)").order("relay_number");
      if (deviceId) q = q.eq("device_id", deviceId);
      const { data, error } = await q;
      if (error) throw error;
      return data;
    },
  });

  useEffect(() => {
    const channel = supabase
      .channel("relays-realtime")
      .on("postgres_changes", { event: "*", schema: "public", table: "relays" }, () => {
        query.refetch();
      })
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, []);

  return query;
}

export function useToggleRelay() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ relayId, state, deviceId, relayNumber }: { relayId: string; state: boolean; deviceId: string; relayNumber: number }) => {
      const { error } = await supabase
        .from("relays")
        .update({ state })
        .eq("id", relayId);
      if (error) throw error;

      // Log the command
      await supabase.from("relay_commands").insert({
        relay_id: relayId,
        command: { state, ts: Date.now() },
      });

      // Publish to HiveMQ via edge function
      const { data: device } = await supabase
        .from("devices")
        .select("device_id")
        .eq("id", deviceId)
        .single();

      if (device) {
        await supabase.functions.invoke("mqtt-publish", {
          body: {
            topic: `ems/${device.device_id}/relay/${relayNumber}/cmd`,
            payload: { state, relay: relayNumber, ts: Date.now() },
          },
        });
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["relays"] });
    },
  });
}
