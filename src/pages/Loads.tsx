import { useState } from "react";
import { AppLayout } from "@/components/layout/AppLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useLoads } from "@/hooks/useLoads";
import { useRelays } from "@/hooks/useRelays";
import { LoadStatusBadge } from "@/components/dashboard/StatusBadge";
import { supabase } from "@/integrations/supabase/client";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Plus, Clock } from "lucide-react";
import { format } from "date-fns";

export default function Loads() {
  const { data: loads, isLoading } = useLoads();
  const { data: relays } = useRelays();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ relay_id: "", current: "10", duration: "2", start: "" });

  const handleAdd = async () => {
    if (!form.relay_id) { toast.error("Selecione um relay"); return; }
    const startTime = form.start ? new Date(form.start).toISOString() : new Date().toISOString();
    const { error } = await supabase.from("loads").insert({
      relay_id: form.relay_id,
      requested_current: parseFloat(form.current) || 0,
      duration_hours: parseFloat(form.duration) || 2,
      start_time: startTime,
      status: "pending",
    });
    if (error) { toast.error(error.message); return; }
    toast.success("Carga solicitada");
    queryClient.invalidateQueries({ queryKey: ["loads"] });
    setForm({ relay_id: "", current: "10", duration: "2", start: "" });
    setOpen(false);
  };

  return (
    <AppLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Cargas</h1>
            <p className="text-sm text-muted-foreground">Solicitações e agendamento de cargas elétricas</p>
          </div>
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button size="sm"><Plus className="h-4 w-4 mr-1" /> Nova Carga</Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Solicitar Carga</DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                <div>
                  <Label>Relay</Label>
                  <Select value={form.relay_id} onValueChange={(v) => setForm({ ...form, relay_id: v })}>
                    <SelectTrigger>
                      <SelectValue placeholder="Selecionar relay" />
                    </SelectTrigger>
                    <SelectContent>
                      {relays?.map((r) => (
                        <SelectItem key={r.id} value={r.id}>
                          Relay {r.relay_number} — {r.name || "Sem nome"}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label>Corrente (A)</Label>
                    <Input type="number" value={form.current} onChange={(e) => setForm({ ...form, current: e.target.value })} />
                  </div>
                  <div>
                    <Label>Duração (h)</Label>
                    <Select value={form.duration} onValueChange={(v) => setForm({ ...form, duration: v })}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {[2, 4, 6, 8].map((h) => (
                          <SelectItem key={h} value={String(h)}>{h}h</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div>
                  <Label>Horário Inicial (opcional)</Label>
                  <Input type="datetime-local" value={form.start} onChange={(e) => setForm({ ...form, start: e.target.value })} />
                </div>
                <Button onClick={handleAdd} className="w-full">Solicitar Carga</Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>

        {isLoading ? (
          <p className="text-sm text-muted-foreground">Carregando...</p>
        ) : !loads || loads.length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center text-muted-foreground">
              <Clock className="h-12 w-12 mx-auto mb-4 opacity-30" />
              <p>Nenhuma carga registrada</p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-3">
            {loads.map((l) => (
              <Card key={l.id}>
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <p className="font-semibold font-mono text-sm">
                          {l.requested_current}A × {l.duration_hours}h
                        </p>
                        <LoadStatusBadge status={l.status} />
                      </div>
                      <p className="text-xs text-muted-foreground">
                        Relay: {(l as any).relays?.name || "—"} •
                        Device: {(l as any).relays?.devices?.name || "—"}
                      </p>
                      {l.start_time && (
                        <p className="text-xs font-mono text-muted-foreground">
                          Início: {format(new Date(l.start_time), "dd/MM/yyyy HH:mm")}
                        </p>
                      )}
                      {l.predicted_start && l.status === "pending" && (
                        <p className="text-xs font-mono text-warning">
                          Previsão: {format(new Date(l.predicted_start), "dd/MM/yyyy HH:mm")}
                        </p>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </AppLayout>
  );
}
