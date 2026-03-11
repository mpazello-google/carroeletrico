import { useState } from "react";
import { Link } from "react-router-dom";
import { AppLayout } from "@/components/layout/AppLayout";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useDevices } from "@/hooks/useDevices";
import { useCircuits } from "@/hooks/useCircuits";
import { StatusBadge } from "@/components/dashboard/StatusBadge";
import { supabase } from "@/integrations/supabase/client";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Plus, Cpu, ChevronRight } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { ptBR } from "date-fns/locale";

export default function Devices() {
  const { data: devices, isLoading } = useDevices();
  const { data: circuits } = useCircuits();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ device_id: "", name: "", circuit_id: "" });

  const handleAdd = async () => {
    if (!form.device_id) { toast.error("Device ID obrigatório"); return; }
    const { error } = await supabase.from("devices").insert({
      device_id: form.device_id,
      name: form.name || form.device_id,
      circuit_id: form.circuit_id || null,
    });
    if (error) { toast.error(error.message); return; }

    // Create 8 relays for the device
    const { data: device } = await supabase
      .from("devices")
      .select("id")
      .eq("device_id", form.device_id)
      .single();

    if (device) {
      const relaysToInsert = Array.from({ length: 8 }, (_, i) => ({
        device_id: device.id,
        relay_number: i + 1,
        name: `Relay ${i + 1}`,
      }));
      await supabase.from("relays").insert(relaysToInsert);
    }

    toast.success("Dispositivo adicionado");
    queryClient.invalidateQueries({ queryKey: ["devices"] });
    queryClient.invalidateQueries({ queryKey: ["relays"] });
    setForm({ device_id: "", name: "", circuit_id: "" });
    setOpen(false);
  };

  return (
    <AppLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Dispositivos</h1>
            <p className="text-sm text-muted-foreground">Gerencie seus ESP8266 e relays</p>
          </div>
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button size="sm"><Plus className="h-4 w-4 mr-1" /> Adicionar</Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Novo Dispositivo</DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                <div>
                  <Label>Device ID (ESP8266)</Label>
                  <Input
                    placeholder="esp-13526563"
                    value={form.device_id}
                    onChange={(e) => setForm({ ...form, device_id: e.target.value })}
                  />
                </div>
                <div>
                  <Label>Nome</Label>
                  <Input
                    placeholder="Painel Principal"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                  />
                </div>
                <div>
                  <Label>Circuito</Label>
                  <Select value={form.circuit_id} onValueChange={(v) => setForm({ ...form, circuit_id: v })}>
                    <SelectTrigger>
                      <SelectValue placeholder="Selecionar circuito" />
                    </SelectTrigger>
                    <SelectContent>
                      {circuits?.map((c) => (
                        <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <Button onClick={handleAdd} className="w-full">Adicionar Dispositivo</Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>

        {isLoading ? (
          <p className="text-muted-foreground text-sm">Carregando...</p>
        ) : !devices || devices.length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center text-muted-foreground">
              <Cpu className="h-12 w-12 mx-auto mb-4 opacity-30" />
              <p>Nenhum dispositivo cadastrado</p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {devices.map((d) => (
              <Link key={d.id} to={`/devices/${d.id}`}>
                <Card className="hover:border-primary/30 transition-colors cursor-pointer">
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between">
                      <div className="space-y-1">
                        <p className="font-semibold">{d.name || d.device_id}</p>
                        <p className="text-xs font-mono text-muted-foreground">{d.device_id}</p>
                      </div>
                      <StatusBadge online={d.online} />
                    </div>
                    <div className="mt-3 flex items-center justify-between text-xs text-muted-foreground">
                      <span>
                        {d.last_seen
                          ? `Visto ${formatDistanceToNow(new Date(d.last_seen), { locale: ptBR, addSuffix: true })}`
                          : "Nunca visto"}
                      </span>
                      <ChevronRight className="h-4 w-4" />
                    </div>
                    {d.circuits && (
                      <p className="mt-1 text-xs text-muted-foreground">
                        Circuito: {(d.circuits as any).name}
                      </p>
                    )}
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        )}
      </div>
    </AppLayout>
  );
}
