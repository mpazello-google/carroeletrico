import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { useQueryClient } from "@tanstack/react-query";
import { useCircuits } from "@/hooks/useCircuits";
import { toast } from "sonner";
import { Settings2 } from "lucide-react";

type PhaseConfig = "mono" | "bi" | "tri";
type Phase = "A" | "B" | "C";

const phaseOptions: Record<PhaseConfig, Phase[][]> = {
  mono: [["A"], ["B"], ["C"]],
  bi: [["A", "B"], ["B", "C"], ["A", "C"]],
  tri: [["A", "B", "C"]],
};

interface RelayConfigDialogProps {
  relay: {
    id: string;
    name: string;
    relay_number: number;
    phase_configuration: string;
    max_current: number;
    voltage: number;
    enabled: boolean;
    circuit_id?: string | null;
    relay_phases: { phase: Phase }[];
  };
}

export function RelayConfigDialog({ relay }: RelayConfigDialogProps) {
  const queryClient = useQueryClient();
  const { data: circuits } = useCircuits();
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  const [config, setConfig] = useState<PhaseConfig>(relay.phase_configuration as PhaseConfig);
  const [selectedPhases, setSelectedPhases] = useState<Phase[]>(
    relay.relay_phases.map((rp) => rp.phase)
  );
  const [name, setName] = useState(relay.name);
  const [maxCurrent, setMaxCurrent] = useState(relay.max_current);
  const [voltage, setVoltage] = useState(relay.voltage);
  const [enabled, setEnabled] = useState(relay.enabled);
  const [circuitId, setCircuitId] = useState(relay.circuit_id || "");

  useEffect(() => {
    if (open) {
      setConfig(relay.phase_configuration as PhaseConfig);
      setSelectedPhases(relay.relay_phases.map((rp) => rp.phase));
      setName(relay.name);
      setMaxCurrent(relay.max_current);
      setVoltage(relay.voltage);
      setEnabled(relay.enabled);
      setCircuitId(relay.circuit_id || "");
    }
  }, [open, relay]);

  useEffect(() => {
    const options = phaseOptions[config];
    const currentKey = [...selectedPhases].sort().join(",");
    const isValid = options.some((opt) => [...opt].sort().join(",") === currentKey);
    if (!isValid) {
      setSelectedPhases(options[0]);
    }
  }, [config]);

  const handleSave = async () => {
    setSaving(true);
    try {
      const { error } = await supabase
        .from("relays")
        .update({
          name,
          phase_configuration: config,
          max_current: maxCurrent,
          voltage,
          enabled,
          circuit_id: circuitId || null,
        })
        .eq("id", relay.id);
      if (error) throw error;

      await supabase.from("relay_phases").delete().eq("relay_id", relay.id);
      const phasesInsert = selectedPhases.map((phase) => ({
        relay_id: relay.id,
        phase,
      }));
      if (phasesInsert.length > 0) {
        const { error: phaseError } = await supabase.from("relay_phases").insert(phasesInsert);
        if (phaseError) throw phaseError;
      }

      toast.success("Relay configurado");
      queryClient.invalidateQueries({ queryKey: ["relays"] });
      setOpen(false);
    } catch (err: any) {
      toast.error(err.message || "Erro ao salvar");
    } finally {
      setSaving(false);
    }
  };

  const options = phaseOptions[config];

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="ghost" size="icon" className="h-7 w-7">
          <Settings2 className="h-3.5 w-3.5" />
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle>Configurar Relay {relay.relay_number}</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div>
            <Label>Nome</Label>
            <Input value={name} onChange={(e) => setName(e.target.value)} />
          </div>

          <div>
            <Label>Circuito</Label>
            <Select value={circuitId} onValueChange={setCircuitId}>
              <SelectTrigger>
                <SelectValue placeholder="Selecionar circuito" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">Nenhum</SelectItem>
                {circuits?.map((c) => (
                  <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label>Tipo de Carga</Label>
            <Select value={config} onValueChange={(v) => setConfig(v as PhaseConfig)}>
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

          <div>
            <Label>Fases</Label>
            <div className="mt-2 flex flex-wrap gap-2">
              {options.map((opt) => {
                const key = opt.join("+");
                const isSelected = [...selectedPhases].sort().join(",") === [...opt].sort().join(",");
                return (
                  <Button
                    key={key}
                    type="button"
                    size="sm"
                    variant={isSelected ? "default" : "outline"}
                    onClick={() => setSelectedPhases(opt)}
                    className="font-mono"
                  >
                    {opt.map((p) => `Fase ${p}`).join(" + ")}
                  </Button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Corrente Máx (A)</Label>
              <Input
                type="number"
                value={maxCurrent}
                onChange={(e) => setMaxCurrent(Number(e.target.value))}
              />
            </div>
            <div>
              <Label>Tensão (V)</Label>
              <Input
                type="number"
                value={voltage}
                onChange={(e) => setVoltage(Number(e.target.value))}
              />
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Checkbox
              id="enabled"
              checked={enabled}
              onCheckedChange={(v) => setEnabled(!!v)}
            />
            <Label htmlFor="enabled">Relay habilitado</Label>
          </div>

          <Button onClick={handleSave} disabled={saving} className="w-full">
            {saving ? "Salvando..." : "Salvar"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
