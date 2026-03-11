import { useEffect, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useQueryClient } from "@tanstack/react-query";

export function useLoadScheduler() {
  const queryClient = useQueryClient();
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    const run = async () => {
      try {
        console.log("Running load scheduler...");
        const { data, error } = await supabase.functions.invoke("load-scheduler");
        if (error) {
          console.error("Load scheduler error:", error.message);
          return;
        }
        console.log("Scheduler result:", data);
        if (data?.started > 0 || data?.completed > 0) {
          queryClient.invalidateQueries({ queryKey: ["loads"] });
          queryClient.invalidateQueries({ queryKey: ["relays"] });
          queryClient.invalidateQueries({ queryKey: ["devices"] });
        }
      } catch (err) {
        console.error("Scheduler failed:", err);
      }
    };

    run();
    intervalRef.current = setInterval(run, 30000);

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [queryClient]);
}
