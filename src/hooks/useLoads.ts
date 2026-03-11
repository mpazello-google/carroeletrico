import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useEffect } from "react";

export function useLoads(relayId?: string) {
  const query = useQuery({
    queryKey: ["loads", relayId],
    queryFn: async () => {
      let q = supabase.from("loads").select("*, relays(*, devices(*))").order("created_at", { ascending: false });
      if (relayId) q = q.eq("relay_id", relayId);
      const { data, error } = await q;
      if (error) throw error;
      return data;
    },
  });

  useEffect(() => {
    const channel = supabase
      .channel("loads-realtime")
      .on("postgres_changes", { event: "*", schema: "public", table: "loads" }, () => {
        query.refetch();
      })
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, []);

  return query;
}
