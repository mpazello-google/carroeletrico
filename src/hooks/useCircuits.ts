import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useEffect } from "react";

export function useCircuits() {
  const query = useQuery({
    queryKey: ["circuits"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("circuits")
        .select("*")
        .order("name");
      if (error) throw error;
      return data;
    },
  });

  useEffect(() => {
    const channel = supabase
      .channel("circuits-realtime")
      .on("postgres_changes", { event: "*", schema: "public", table: "circuits" }, () => {
        query.refetch();
      })
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, []);

  return query;
}
