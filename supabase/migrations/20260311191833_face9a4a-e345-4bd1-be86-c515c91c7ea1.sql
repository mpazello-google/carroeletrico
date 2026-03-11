
CREATE TABLE public.mqtt_config (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  key text UNIQUE NOT NULL,
  value text NOT NULL,
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

ALTER TABLE public.mqtt_config ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public can view mqtt_config" ON public.mqtt_config FOR SELECT TO anon USING (true);
CREATE POLICY "Public can manage mqtt_config" ON public.mqtt_config FOR ALL TO anon USING (true) WITH CHECK (true);
CREATE POLICY "Authenticated can manage mqtt_config" ON public.mqtt_config FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- Seed default config
INSERT INTO public.mqtt_config (key, value) VALUES
  ('broker_host', ''),
  ('broker_port', '8883'),
  ('username', ''),
  ('password', ''),
  ('topic_prefix', 'ems'),
  ('qos', '1'),
  ('use_tls', 'true');
