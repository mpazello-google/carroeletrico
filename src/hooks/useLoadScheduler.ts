import { useEffect, useRef, useState, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useQueryClient } from "@tanstack/react-query";

const STORAGE_KEY = "scheduler_interval_ms";
const DEFAULT_INTERVAL = 5000;

export function getSchedulerInterval(): number {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (saved) {
    const val = parseInt(saved, 10);
    if (!isNaN(val) && val >= 1000) return val;
  }
  return DEFAULT_INTERVAL;
}

export function setSchedulerInterval(ms: number) {
  localStorage.setItem(STORAGE_KEY, String(Math.max(1000, ms)));
}

export function useSchedulerInterval() {
  const [interval, setInterval_] = useState(getSchedulerInterval);

  const update = useCallback((ms: number) => {
    const clamped = Math.max(1000, ms);
    setSchedulerInterval(clamped);
    setInterval_(clamped);
  }, []);

  return [interval, update] as const;
}

export function useLoadScheduler() {
  const queryClient = useQueryClient();
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const [intervalMs, setIntervalMs] = useState(getSchedulerInterval);

  // Listen for storage changes (from Settings page)
  useEffect(() => {
    const handler = () => setIntervalMs(getSchedulerInterval());
    window.addEventListener("storage", handler);
    window.addEventListener("scheduler-interval-changed", handler);
    return () => {
      window.removeEventListener("storage", handler);
      window.removeEventListener("scheduler-interval-changed", handler);
    };
  }, []);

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
        queryClient.invalidateQueries({ queryKey: ["loads"] });
        queryClient.invalidateQueries({ queryKey: ["relays"] });
        queryClient.invalidateQueries({ queryKey: ["devices"] });
      } catch (err) {
        console.error("Scheduler failed:", err);
      }
    };

    run();
    intervalRef.current = setInterval(run, intervalMs);

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [queryClient, intervalMs]);
}
