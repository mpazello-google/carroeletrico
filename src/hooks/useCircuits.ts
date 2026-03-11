import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export function useCircuits() {
  return useQuery({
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
}
