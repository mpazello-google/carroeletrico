import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useEffect } from "react";

export function useDevices() {
  const query = useQuery({
    queryKey: ["devices"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("devices")
        .select("*, circuits(*)")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  useEffect(() => {
    const channel = supabase
      .channel("devices-realtime")
      .on("postgres_changes", { event: "*", schema: "public", table: "devices" }, () => {
        query.refetch();
      })
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, []);

  return query;
}

export function useDevice(deviceId: string | undefined) {
  return useQuery({
    queryKey: ["device", deviceId],
    queryFn: async () => {
      if (!deviceId) return null;
      const { data, error } = await supabase
        .from("devices")
        .select("*, circuits(*)")
        .eq("id", deviceId)
        .single();
      if (error) throw error;
      return data;
    },
    enabled: !!deviceId,
  });
}
