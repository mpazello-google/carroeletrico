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
    mutationFn: async ({ relayId, state }: { relayId: string; state: boolean }) => {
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
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["relays"] });
    },
  });
}
