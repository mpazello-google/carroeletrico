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

      // Fetch device info and all relays for this device
      const [{ data: device }, { data: allRelays }] = await Promise.all([
        supabase.from("devices").select("device_id").eq("id", deviceId).single(),
        supabase.from("relays").select("relay_number, state").eq("device_id", deviceId).order("relay_number"),
      ]);

      if (device) {
        // Build full payload with all 8 relays
        const payload: Record<string, boolean | number | string> = {
          device: device.device_id,
        };
        for (let i = 1; i <= 8; i++) {
          const relay = allRelays?.find((r) => r.relay_number === i);
          // Use the new state for the toggled relay, otherwise use DB state
          payload[`relay${i}`] = i === relayNumber ? state : (relay?.state ?? false);
        }
        payload.ts = Math.floor(Date.now() / 1000);

        await supabase.functions.invoke("mqtt-publish", {
          body: {
            topic: `devices/${device.device_id}/command`,
            payload,
          },
        });
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["relays"] });
    },
  });
}
