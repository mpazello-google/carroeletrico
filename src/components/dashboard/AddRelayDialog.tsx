import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Plus } from "lucide-react";

interface AddRelayDialogProps {
  deviceId: string;
  existingNumbers: number[];
}

export function AddRelayDialog({ deviceId, existingNumbers }: AddRelayDialogProps) {
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  const nextNumber = Math.max(0, ...existingNumbers) + 1;

  const [form, setForm] = useState({
    relay_number: nextNumber,
    name: "",
    phase_configuration: "mono" as "mono" | "bi" | "tri",
    voltage: 220,
    max_current: 0,
  });

  const handleSave = async () => {
    if (!form.relay_number) {
      toast.error("Número do relay é obrigatório");
      return;
    }
    if (existingNumbers.includes(form.relay_number)) {
      toast.error("Já existe um relay com este número");
      return;
    }

    setSaving(true);
    try {
      const { data, error } = await supabase
        .from("relays")
        .insert({
          device_id: deviceId,
          relay_number: form.relay_number,
          name: form.name || `Relay ${form.relay_number}`,
          phase_configuration: form.phase_configuration,
          voltage: form.voltage,
          max_current: form.max_current,
        })
        .select("id")
        .single();

      if (error) throw error;

      // Insert default phase
      const defaultPhases: ("A" | "B" | "C")[] = form.phase_configuration === "tri"
        ? ["A", "B", "C"]
        : form.phase_configuration === "bi"
          ? ["A", "B"]
          : ["A"];

      await supabase.from("relay_phases").insert(
        defaultPhases.map((phase) => ({ relay_id: data.id, phase }))
      );

      toast.success("Relay adicionado");
      queryClient.invalidateQueries({ queryKey: ["relays"] });
      setForm({
        relay_number: form.relay_number + 1,
        name: "",
        phase_configuration: "mono",
        voltage: 220,
        max_current: 0,
      });
      setOpen(false);
    } catch (err: any) {
      toast.error(err.message || "Erro ao adicionar");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm">
          <Plus className="h-4 w-4 mr-1" /> Adicionar Relay
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle>Novo Relay</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Número</Label>
              <Input
                type="number"
                value={form.relay_number}
                onChange={(e) => setForm({ ...form, relay_number: Number(e.target.value) })}
              />
            </div>
            <div>
              <Label>Nome</Label>
              <Input
                placeholder={`Relay ${form.relay_number}`}
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
            </div>
          </div>

          <div>
            <Label>Tipo de Carga</Label>
            <Select
              value={form.phase_configuration}
              onValueChange={(v) => setForm({ ...form, phase_configuration: v as any })}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="mono">Monofásico</SelectItem>
                <SelectItem value="bi">Bifásico</SelectItem>
                <SelectItem value="tri">Trifásico</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Tensão (V)</Label>
              <Input
                type="number"
                value={form.voltage}
                onChange={(e) => setForm({ ...form, voltage: Number(e.target.value) })}
              />
            </div>
            <div>
              <Label>Corrente Máx (A)</Label>
              <Input
                type="number"
                value={form.max_current}
                onChange={(e) => setForm({ ...form, max_current: Number(e.target.value) })}
              />
            </div>
          </div>

          <Button onClick={handleSave} disabled={saving} className="w-full">
            {saving ? "Salvando..." : "Adicionar"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
