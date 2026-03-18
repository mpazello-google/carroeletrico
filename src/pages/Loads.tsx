import { useState } from "react";
import { AppLayout } from "@/components/layout/AppLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { useLoads } from "@/hooks/useLoads";
import { useRelays } from "@/hooks/useRelays";
import { LoadStatusBadge } from "@/components/dashboard/StatusBadge";
import { supabase } from "@/integrations/supabase/client";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Plus, Clock, Pencil, Trash2 } from "lucide-react";
import { format } from "date-fns";

export default function Loads() {
  const { data: loads, isLoading } = useLoads();
  const { data: relays } = useRelays();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [editingLoad, setEditingLoad] = useState<any>(null);
  const [form, setForm] = useState({ relay_id: "", duration: "2", start: "" });
  const [editForm, setEditForm] = useState({ relay_id: "", duration: "2", start: "", status: "pending" });

  const getRelayCurrent = (relayId: string) => {
    const relay = relays?.find((r) => r.id === relayId);
    return relay?.max_current || 0;
  };

  const calcPower = (current: number, voltage: number, phaseConfig: string): number => {
    switch (phaseConfig) {
      case "bi": return current * voltage * 2;
      case "tri": return current * voltage * Math.sqrt(3);
      default: return current * voltage;
    }
  };

  const handleAdd = async () => {
    if (!form.relay_id) { toast.error("Selecione um relay"); return; }
    const startTime = form.start ? new Date(form.start).toISOString() : new Date().toISOString();
    const { error } = await supabase.from("loads").insert({
      relay_id: form.relay_id,
      requested_current: getRelayCurrent(form.relay_id),
      duration_hours: parseFloat(form.duration) || 2,
      start_time: startTime,
      status: "pending",
    });
    if (error) { toast.error(error.message); return; }
    toast.success("Carga solicitada");
    queryClient.invalidateQueries({ queryKey: ["loads"] });
    setForm({ relay_id: "", duration: "2", start: "" });
    setOpen(false);
  };

  const handleEdit = (load: any) => {
    setEditingLoad(load);
    setEditForm({
      relay_id: load.relay_id,
      duration: String(load.duration_hours),
      start: load.start_time ? format(new Date(load.start_time), "yyyy-MM-dd'T'HH:mm") : "",
      status: load.status,
    });
    setEditOpen(true);
  };

  const handleUpdate = async () => {
    if (!editingLoad) return;
    const { error } = await supabase
      .from("loads")
      .update({
        relay_id: editForm.relay_id,
        requested_current: getRelayCurrent(editForm.relay_id),
        duration_hours: parseFloat(editForm.duration) || 2,
        start_time: editForm.start ? new Date(editForm.start).toISOString() : null,
        status: editForm.status as any,
      })
      .eq("id", editingLoad.id);
    if (error) { toast.error(error.message); return; }
    toast.success("Carga atualizada");
    queryClient.invalidateQueries({ queryKey: ["loads"] });
    setEditOpen(false);
    setEditingLoad(null);
  };

  const handleDelete = async (id: string) => {
    const { error } = await supabase.from("loads").delete().eq("id", id);
    if (error) { toast.error(error.message); return; }
    toast.success("Carga excluída");
    queryClient.invalidateQueries({ queryKey: ["loads"] });
  };

  const renderForm = (f: typeof form, setF: typeof setForm, onSubmit: () => void, submitLabel: string, showStatus = false) => {
    const selectedRelay = relays?.find((r) => r.id === f.relay_id);
    return (
    <div className="space-y-4">
      <div>
        <Label>Relay</Label>
        <Select value={f.relay_id} onValueChange={(v) => setF({ ...f, relay_id: v })}>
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
      {selectedRelay && (
        <div className="rounded-md border border-border bg-muted/50 p-3 space-y-1">
          <p className="text-xs font-medium text-muted-foreground">Características da carga</p>
          <div className="grid grid-cols-3 gap-2 text-sm">
            <div>
              <span className="text-xs text-muted-foreground">Tipo</span>
              <p className="font-mono font-semibold">{selectedRelay.phase_configuration.toUpperCase()}</p>
            </div>
            <div>
              <span className="text-xs text-muted-foreground">Corrente</span>
              <p className="font-mono font-semibold">{selectedRelay.max_current}A</p>
            </div>
            <div>
              <span className="text-xs text-muted-foreground">Tensão</span>
              <p className="font-mono font-semibold">{selectedRelay.voltage}V</p>
            </div>
          </div>
          <p className="text-xs text-muted-foreground">
            Potência: <span className="font-semibold font-mono">{(calcPower(selectedRelay.max_current, selectedRelay.voltage, selectedRelay.phase_configuration) / 1000).toFixed(2)} kW</span>
          </p>
        </div>
      )}
      <div>
        <Label>Duração (h)</Label>
        <Select value={f.duration} onValueChange={(v) => setF({ ...f, duration: v })}>
          <SelectTrigger><SelectValue /></SelectTrigger>
          <SelectContent>
            {[2, 4, 6, 8].map((h) => (
              <SelectItem key={h} value={String(h)}>{h}h</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      {showStatus && (
        <div>
          <Label>Status</Label>
          <Select value={(f as any).status} onValueChange={(v) => setF({ ...f, status: v } as any)}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              {["pending", "scheduled", "running", "completed", "rejected"].map((s) => (
                <SelectItem key={s} value={s}>{s}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}
      <div>
        <Label>Horário Inicial (opcional)</Label>
        <Input type="datetime-local" value={f.start} onChange={(e) => setF({ ...f, start: e.target.value })} />
      </div>
      <Button onClick={onSubmit} className="w-full">{submitLabel}</Button>
    </div>
    );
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
              <DialogHeader><DialogTitle>Solicitar Carga</DialogTitle></DialogHeader>
              {renderForm(form, setForm, handleAdd, "Solicitar Carga")}
            </DialogContent>
          </Dialog>
        </div>

        {/* Edit dialog */}
        <Dialog open={editOpen} onOpenChange={setEditOpen}>
          <DialogContent>
            <DialogHeader><DialogTitle>Editar Carga</DialogTitle></DialogHeader>
            {renderForm(editForm, setEditForm as any, handleUpdate, "Salvar Alterações", true)}
          </DialogContent>
        </Dialog>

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
                    <div className="flex items-center gap-1">
                      <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => handleEdit(l)}>
                        <Pencil className="h-3.5 w-3.5" />
                      </Button>
                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:text-destructive">
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                          <AlertDialogHeader>
                            <AlertDialogTitle>Excluir carga?</AlertDialogTitle>
                            <AlertDialogDescription>Esta ação não pode ser desfeita.</AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>Cancelar</AlertDialogCancel>
                            <AlertDialogAction onClick={() => handleDelete(l.id)}>Excluir</AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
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
