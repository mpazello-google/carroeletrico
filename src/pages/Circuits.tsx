import { useState } from "react";
import { AppLayout } from "@/components/layout/AppLayout";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useCircuits } from "@/hooks/useCircuits";
import { PhaseIndicator } from "@/components/dashboard/PhaseIndicator";
import { supabase } from "@/integrations/supabase/client";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Plus, Network } from "lucide-react";

export default function Circuits() {
  const { data: circuits, isLoading } = useCircuits();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ name: "", a: "100", b: "100", c: "100" });

  const handleAdd = async () => {
    if (!form.name) { toast.error("Nome obrigatório"); return; }
    const { error } = await supabase.from("circuits").insert({
      name: form.name,
      phase_a_max_current: parseFloat(form.a) || 0,
      phase_b_max_current: parseFloat(form.b) || 0,
      phase_c_max_current: parseFloat(form.c) || 0,
    });
    if (error) { toast.error(error.message); return; }
    toast.success("Circuito criado");
    queryClient.invalidateQueries({ queryKey: ["circuits"] });
    setForm({ name: "", a: "100", b: "100", c: "100" });
    setOpen(false);
  };

  return (
    <AppLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Circuitos</h1>
            <p className="text-sm text-muted-foreground">Configure limites de corrente por fase</p>
          </div>
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button size="sm"><Plus className="h-4 w-4 mr-1" /> Novo Circuito</Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Novo Circuito</DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                <div>
                  <Label>Nome</Label>
                  <Input placeholder="Quadro Principal" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
                </div>
                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <Label className="text-phase-a">Fase A (A)</Label>
                    <Input type="number" value={form.a} onChange={(e) => setForm({ ...form, a: e.target.value })} />
                  </div>
                  <div>
                    <Label className="text-phase-b">Fase B (A)</Label>
                    <Input type="number" value={form.b} onChange={(e) => setForm({ ...form, b: e.target.value })} />
                  </div>
                  <div>
                    <Label className="text-phase-c">Fase C (A)</Label>
                    <Input type="number" value={form.c} onChange={(e) => setForm({ ...form, c: e.target.value })} />
                  </div>
                </div>
                <Button onClick={handleAdd} className="w-full">Criar Circuito</Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>

        {isLoading ? (
          <p className="text-muted-foreground text-sm">Carregando...</p>
        ) : !circuits || circuits.length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center text-muted-foreground">
              <Network className="h-12 w-12 mx-auto mb-4 opacity-30" />
              <p>Nenhum circuito cadastrado</p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {circuits.map((c) => (
              <Card key={c.id}>
                <CardContent className="p-4 space-y-3">
                  <p className="font-semibold">{c.name}</p>
                  <div className="space-y-2">
                    <PhaseIndicator phase="A" current={0} maxCurrent={c.phase_a_max_current} />
                    <PhaseIndicator phase="B" current={0} maxCurrent={c.phase_b_max_current} />
                    <PhaseIndicator phase="C" current={0} maxCurrent={c.phase_c_max_current} />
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
