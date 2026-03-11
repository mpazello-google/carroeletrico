
-- Allow public (anon) read access to devices, relays, relay_phases, circuits, loads, relay_commands, relay_status
CREATE POLICY "Public can view devices" ON public.devices FOR SELECT TO anon USING (true);
CREATE POLICY "Public can view relays" ON public.relays FOR SELECT TO anon USING (true);
CREATE POLICY "Public can view relay_phases" ON public.relay_phases FOR SELECT TO anon USING (true);
CREATE POLICY "Public can view circuits" ON public.circuits FOR SELECT TO anon USING (true);
CREATE POLICY "Public can view loads" ON public.loads FOR SELECT TO anon USING (true);
CREATE POLICY "Public can view relay_commands" ON public.relay_commands FOR SELECT TO anon USING (true);
CREATE POLICY "Public can view relay_status" ON public.relay_status FOR SELECT TO anon USING (true);

-- Allow anon to insert/update for device operations (relay toggle, commands)
CREATE POLICY "Public can manage relays" ON public.relays FOR ALL TO anon USING (true) WITH CHECK (true);
CREATE POLICY "Public can insert relay_commands" ON public.relay_commands FOR INSERT TO anon WITH CHECK (true);
CREATE POLICY "Public can insert relay_status" ON public.relay_status FOR INSERT TO anon WITH CHECK (true);
CREATE POLICY "Public can manage circuits" ON public.circuits FOR ALL TO anon USING (true) WITH CHECK (true);
CREATE POLICY "Public can manage loads" ON public.loads FOR ALL TO anon USING (true) WITH CHECK (true);
