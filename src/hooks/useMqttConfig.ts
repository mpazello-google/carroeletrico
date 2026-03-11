import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export type MqttConfigMap = Record<string, string>;

export function useMqttConfig() {
  return useQuery({
    queryKey: ["mqtt_config"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("mqtt_config")
        .select("key, value");
      if (error) throw error;
      const map: MqttConfigMap = {};
      data?.forEach((row: any) => {
        map[row.key] = row.value;
      });
      return map;
    },
  });
}

export function useUpdateMqttConfig() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (configs: MqttConfigMap) => {
      for (const [key, value] of Object.entries(configs)) {
        const { error } = await supabase
          .from("mqtt_config")
          .update({ value })
          .eq("key", key);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["mqtt_config"] });
    },
  });
}

export function useTestMqttConnection() {
  return useMutation({
    mutationFn: async () => {
      const { data, error } = await supabase.functions.invoke("mqtt-publish", {
        body: {
          topic: "ems/test/ping",
          payload: { test: true, ts: Date.now() },
        },
      });
      if (error) throw error;
      return data;
    },
  });
}
