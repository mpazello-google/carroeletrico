import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useEffect, useRef, useState, useCallback } from "react";
import { getSchedulerInterval } from "@/hooks/useLoadScheduler";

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

// Guard to prevent overlapping poll invocations
let pollInFlight = false;

export function useStatusPoll(deviceId?: string) {
  const queryClient = useQueryClient();
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const [intervalMs, setIntervalMs] = useState(getSchedulerInterval);

  // Listen for interval changes
  useEffect(() => {
    const handler = () => setIntervalMs(getSchedulerInterval());
    window.addEventListener("scheduler-interval-changed", handler);
    return () => window.removeEventListener("scheduler-interval-changed", handler);
  }, []);

  const poll = useCallback(async () => {
    // Skip if another poll is already running
    if (pollInFlight) {
      console.log("Poll skipped — previous still in flight");
      return;
    }
    pollInFlight = true;
    try {
      console.log("Polling MQTT status...");
      const { data, error } = await supabase.functions.invoke("mqtt-status-poll");
      if (error) {
        console.error("Status poll error:", error.message);
        return;
      }
      console.log("Status poll result:", data);
      if (deviceId) {
        queryClient.invalidateQueries({ queryKey: ["relays", deviceId] });
        queryClient.invalidateQueries({ queryKey: ["device", deviceId] });
      }
      queryClient.invalidateQueries({ queryKey: ["relays"] });
      queryClient.invalidateQueries({ queryKey: ["devices"] });
    } catch (err) {
      console.error("Status poll failed:", err);
    } finally {
      pollInFlight = false;
    }
  }, [deviceId, queryClient]);

  useEffect(() => {
    // Enforce minimum interval of 6s (poll timeout is 5s)
    const safeInterval = Math.max(intervalMs, 6000);

    poll();
    intervalRef.current = setInterval(poll, safeInterval);

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [poll, intervalMs]);
}

// Track in-flight mutations to avoid invalidation conflicts
const pendingMutations = new Map<string, number>();
// Lock to prevent double-fire per relay
const mutationLocks = new Set<string>();

export function useToggleRelay() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ relayId, state, deviceId, relayNumber }: { relayId: string; state: boolean; deviceId: string; relayNumber: number }) => {
      // Prevent double-fire: if this relay already has a mutation in flight, reject
      if (mutationLocks.has(relayId)) {
        throw new Error("Relay toggle already in progress");
      }
      mutationLocks.add(relayId);

      try {
        const { error } = await supabase
          .from("relays")
          .update({ state })
          .eq("id", relayId);
        if (error) throw error;

        // Log the command
        await supabase.from("relay_commands").insert({
          relay_id: relayId,
          command: { state, ts: Date.now(), source: "manual" },
        });

        if (state) {
          await supabase.from("loads").insert({
            relay_id: relayId,
            requested_current: 0,
            duration_hours: 0,
            start_time: new Date().toISOString(),
            status: "running" as const,
          });
          const { data: relay } = await supabase
            .from("relays")
            .select("max_current")
            .eq("id", relayId)
            .single();
          if (relay) {
            await supabase.from("loads")
              .update({ requested_current: relay.max_current })
              .eq("relay_id", relayId)
              .eq("status", "running")
              .eq("duration_hours", 0);
          }
        } else {
          await supabase.from("loads")
            .update({
              status: "completed" as const,
              end_time: new Date().toISOString(),
            })
            .eq("relay_id", relayId)
            .eq("status", "running");
        }

        // Fetch device info
        const { data: device } = await supabase
          .from("devices")
          .select("device_id")
          .eq("id", deviceId)
          .single();

        if (device) {
          const payload = {
            device: device.device_id,
            [`relay${relayNumber}`]: state,
            ts: Math.floor(Date.now() / 1000),
          };

          await supabase.functions.invoke("mqtt-publish", {
            body: {
              topic: `devices/${device.device_id}/command`,
              payload,
            },
          });
        }
      } finally {
        mutationLocks.delete(relayId);
      }
    },
    mutationKey: ["toggle-relay"],
    onMutate: async ({ relayId, state, deviceId }) => {
      // Track this relay's pending count
      pendingMutations.set(relayId, (pendingMutations.get(relayId) || 0) + 1);

      // Cancel outgoing refetches
      await queryClient.cancelQueries({ queryKey: ["relays"] });
      await queryClient.cancelQueries({ queryKey: ["relays", deviceId] });

      // Snapshot previous value
      const previousRelays = queryClient.getQueryData(["relays", deviceId]);
      const previousAllRelays = queryClient.getQueryData(["relays"]);

      // Optimistically update relay state
      const updateRelayData = (old: any) => {
        if (!old) return old;
        return old.map((r: any) =>
          r.id === relayId ? { ...r, state } : r
        );
      };

      queryClient.setQueryData(["relays", deviceId], updateRelayData);
      queryClient.setQueryData(["relays"], updateRelayData);

      return { previousRelays, previousAllRelays, deviceId, relayId };
    },
    onError: (_err, _vars, context) => {
      if (context?.previousRelays !== undefined) {
        queryClient.setQueryData(["relays", context.deviceId], context.previousRelays);
      }
      if (context?.previousAllRelays !== undefined) {
        queryClient.setQueryData(["relays"], context.previousAllRelays);
      }
    },
    onSettled: (_data, _err, vars, context) => {
      // Decrement pending count
      const relayId = context?.relayId || vars.relayId;
      const count = (pendingMutations.get(relayId) || 1) - 1;
      if (count <= 0) {
        pendingMutations.delete(relayId);
      } else {
        pendingMutations.set(relayId, count);
      }

      // Only invalidate when no more pending mutations for this relay
      if (count <= 0) {
        queryClient.invalidateQueries({ queryKey: ["relays"] });
        queryClient.invalidateQueries({ queryKey: ["relays", vars.deviceId] });
        queryClient.invalidateQueries({ queryKey: ["loads"] });
      }
    },
  });
}
