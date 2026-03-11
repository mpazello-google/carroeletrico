
-- Create update_updated_at function
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

-- ==================== CIRCUITS ====================
CREATE TABLE public.circuits (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  phase_a_max_current NUMERIC NOT NULL DEFAULT 0,
  phase_b_max_current NUMERIC NOT NULL DEFAULT 0,
  phase_c_max_current NUMERIC NOT NULL DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.circuits ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Authenticated users can view circuits" ON public.circuits FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated users can manage circuits" ON public.circuits FOR ALL TO authenticated USING (true) WITH CHECK (true);

CREATE TRIGGER update_circuits_updated_at BEFORE UPDATE ON public.circuits
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- ==================== DEVICES ====================
CREATE TABLE public.devices (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  device_id TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL DEFAULT '',
  online BOOLEAN NOT NULL DEFAULT false,
  last_seen TIMESTAMP WITH TIME ZONE,
  circuit_id UUID REFERENCES public.circuits(id) ON DELETE SET NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.devices ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Authenticated users can view devices" ON public.devices FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated users can manage devices" ON public.devices FOR ALL TO authenticated USING (true) WITH CHECK (true);

CREATE TRIGGER update_devices_updated_at BEFORE UPDATE ON public.devices
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- ==================== RELAYS ====================
CREATE TYPE public.phase_config AS ENUM ('mono', 'bi', 'tri');
CREATE TYPE public.load_status AS ENUM ('pending', 'scheduled', 'running', 'completed', 'rejected');

CREATE TABLE public.relays (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  device_id UUID NOT NULL REFERENCES public.devices(id) ON DELETE CASCADE,
  relay_number INTEGER NOT NULL CHECK (relay_number BETWEEN 1 AND 8),
  name TEXT NOT NULL DEFAULT '',
  phase_configuration public.phase_config NOT NULL DEFAULT 'mono',
  voltage NUMERIC NOT NULL DEFAULT 220,
  max_current NUMERIC NOT NULL DEFAULT 0,
  enabled BOOLEAN NOT NULL DEFAULT true,
  state BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE (device_id, relay_number)
);

ALTER TABLE public.relays ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Authenticated users can view relays" ON public.relays FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated users can manage relays" ON public.relays FOR ALL TO authenticated USING (true) WITH CHECK (true);

CREATE TRIGGER update_relays_updated_at BEFORE UPDATE ON public.relays
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- ==================== RELAY PHASES ====================
CREATE TYPE public.phase_type AS ENUM ('A', 'B', 'C');

CREATE TABLE public.relay_phases (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  relay_id UUID NOT NULL REFERENCES public.relays(id) ON DELETE CASCADE,
  phase public.phase_type NOT NULL,
  UNIQUE (relay_id, phase)
);

ALTER TABLE public.relay_phases ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Authenticated users can view relay_phases" ON public.relay_phases FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated users can manage relay_phases" ON public.relay_phases FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- ==================== LOADS ====================
CREATE TABLE public.loads (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  relay_id UUID NOT NULL REFERENCES public.relays(id) ON DELETE CASCADE,
  requested_current NUMERIC NOT NULL,
  duration_hours NUMERIC NOT NULL,
  start_time TIMESTAMP WITH TIME ZONE,
  end_time TIMESTAMP WITH TIME ZONE,
  status public.load_status NOT NULL DEFAULT 'pending',
  predicted_start TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.loads ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Authenticated users can view loads" ON public.loads FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated users can manage loads" ON public.loads FOR ALL TO authenticated USING (true) WITH CHECK (true);

CREATE TRIGGER update_loads_updated_at BEFORE UPDATE ON public.loads
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- ==================== RELAY COMMANDS (audit) ====================
CREATE TABLE public.relay_commands (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  relay_id UUID NOT NULL REFERENCES public.relays(id) ON DELETE CASCADE,
  command JSONB NOT NULL,
  sent_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.relay_commands ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Authenticated users can view relay_commands" ON public.relay_commands FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated users can insert relay_commands" ON public.relay_commands FOR INSERT TO authenticated WITH CHECK (true);

-- ==================== RELAY STATUS (audit) ====================
CREATE TABLE public.relay_status (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  device_id UUID NOT NULL REFERENCES public.devices(id) ON DELETE CASCADE,
  status JSONB NOT NULL,
  received_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.relay_status ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Authenticated users can view relay_status" ON public.relay_status FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated users can insert relay_status" ON public.relay_status FOR INSERT TO authenticated WITH CHECK (true);

-- Enable realtime for key tables
ALTER PUBLICATION supabase_realtime ADD TABLE public.devices;
ALTER PUBLICATION supabase_realtime ADD TABLE public.relays;
ALTER PUBLICATION supabase_realtime ADD TABLE public.loads;
