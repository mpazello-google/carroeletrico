import { useState } from "react";
import { AppLayout } from "@/components/layout/AppLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useDevices } from "@/hooks/useDevices";
import { useRelays, useStatusPoll } from "@/hooks/useRelays";
import { useLoads } from "@/hooks/useLoads";
import { useCircuits } from "@/hooks/useCircuits";
import { useLoadScheduler } from "@/hooks/useLoadScheduler";
import { StatusBadge, LoadStatusBadge } from "@/components/dashboard/StatusBadge";
import { PhaseIndicator } from "@/components/dashboard/PhaseIndicator";
import { Cpu, ToggleLeft, Zap, Clock, Activity, Filter, Power } from "lucide-react";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { format, formatDistanceToNow } from "date-fns";
import { ptBR } from "date-fns/locale";
export default function Dashboard() {
  // Calcula potência corretamente baseado na configuração de fases
  const calcPower = (current: number, voltage: number, phaseConfig: string): number => {
    switch (phaseConfig) {
      case "bi":
        return current * voltage * 2;
      case "tri":
        return current * voltage * Math.sqrt(3);
      default: // mono
        return current * voltage;
    }
  };

  const { data: devices } = useDevices();
  const { data: relays } = useRelays();
  const { data: loads } = useLoads();
  const { data: circuits } = useCircuits();
  useLoadScheduler();
  useStatusPoll();
  const [loadFilter, setLoadFilter] = useState<string>("all");

  const onlineCount = devices?.filter((d) => d.online).length ?? 0;
  const activeRelays = relays?.filter((r) => r.state).length ?? 0;
  const runningLoads = loads?.filter((l) => l.status === "running").length ?? 0;

  const stats = [
    { label: "Dispositivos", value: devices?.length ?? 0, sub: `${onlineCount} online`, icon: Cpu, color: "text-primary" },
    { label: "Relays Ativos", value: activeRelays, sub: `de ${relays?.length ?? 0}`, icon: ToggleLeft, color: "text-success" },
    { label: "Cargas Ativas", value: runningLoads, sub: `de ${loads?.length ?? 0}`, icon: Zap, color: "text-warning" },
    { label: "Circuitos", value: circuits?.length ?? 0, sub: "configurados", icon: Activity, color: "text-phase-c" },
  ];

  return (
    <AppLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Dashboard</h1>
          <p className="text-sm text-muted-foreground">Monitoramento em tempo real do sistema de energia</p>
        </div>

        {/* Stats grid */}
        <div className="grid gap-4 grid-cols-2 lg:grid-cols-4">
          {stats.map((s) => (
            <Card key={s.label}>
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-medium text-muted-foreground">{s.label}</p>
                  <s.icon className={`h-4 w-4 ${s.color}`} />
                </div>
                <p className="mt-1 text-2xl font-bold font-mono">{s.value}</p>
                <p className="text-xs text-muted-foreground">{s.sub}</p>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Circuits phase summary */}
        {circuits && circuits.length > 0 && (
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Circuitos - Limites de Fase</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {circuits.map((c) => {
                // Relays do circuito (prioriza circuit_id no relay, com fallback para circuit_id do device)
                const runningRelayIds = new Set(
                  (loads ?? [])
                    .filter((l) => l.status === "running")
                    .map((l) => l.relay_id)
                );

                const circuitRelays = relays?.filter((r) => {
                  const relayIsActive = r.state || runningRelayIds.has(r.id);
                  if (!relayIsActive) return false;

                  const relayCircuitId = (r as any).circuit_id;
                  if (relayCircuitId) return relayCircuitId === c.id;

                  const relayDevice = devices?.find((d) => d.id === r.device_id);
                  return relayDevice?.circuit_id === c.id;
                }) ?? [];

                const phaseCurrents = { A: 0, B: 0, C: 0 };
                circuitRelays.forEach((r) => {
                  const phases = r.relay_phases?.map((rp: any) => rp.phase) ?? [];
                  phases.forEach((p: string) => {
                    if (p in phaseCurrents) {
                      phaseCurrents[p as keyof typeof phaseCurrents] += r.max_current || 0;
                    }
                  });
                });

                return (
                <div key={c.id} className="space-y-2">
                  <p className="text-sm font-semibold">{c.name}</p>
                  <div className="flex flex-wrap gap-4">
                    <PhaseIndicator phase="A" current={phaseCurrents.A} maxCurrent={c.phase_a_max_current} />
                    <PhaseIndicator phase="B" current={phaseCurrents.B} maxCurrent={c.phase_b_max_current} />
                    <PhaseIndicator phase="C" current={phaseCurrents.C} maxCurrent={c.phase_c_max_current} />
                  </div>
                </div>
                );
              })}
            </CardContent>
          </Card>
        )}

        {/* Devices overview with active relays */}
        <div className="grid gap-4 md:grid-cols-2">
          {!devices || devices.length === 0 ? (
            <Card className="md:col-span-2">
              <CardContent className="py-12 text-center text-muted-foreground">
                <Cpu className="h-12 w-12 mx-auto mb-4 opacity-30" />
                <p>Nenhum dispositivo cadastrado. Vá para <strong>Dispositivos</strong> para adicionar.</p>
              </CardContent>
            </Card>
          ) : (
            devices.map((d) => {
              const deviceRelays = relays?.filter((r) => r.device_id === d.id) ?? [];
              const activeDeviceRelays = deviceRelays.filter((r) => r.state);
              const totalCurrent = activeDeviceRelays.reduce((sum, r) => sum + (r.max_current || 0), 0);
              const totalPower = activeDeviceRelays.reduce(
                (sum, r) => sum + calcPower(r.max_current || 0, r.voltage || 220, r.phase_configuration),
                0
              );

              return (
                <Card key={d.id}>
                  <CardHeader className="pb-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Cpu className="h-4 w-4 text-muted-foreground" />
                        <CardTitle className="text-base">{d.name || d.device_id}</CardTitle>
                      </div>
                      <StatusBadge online={d.online} />
                    </div>
                    <p className="text-xs font-mono text-muted-foreground">{d.device_id}</p>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    {/* Totals */}
                    <div className="grid grid-cols-3 gap-2 rounded-md bg-muted/50 p-2">
                      <div className="text-center">
                        <p className="text-lg font-bold font-mono text-primary">{activeDeviceRelays.length}</p>
                        <p className="text-[10px] text-muted-foreground">Ligados</p>
                      </div>
                      <div className="text-center">
                        <p className="text-lg font-bold font-mono text-warning">{totalCurrent.toFixed(1)}A</p>
                        <p className="text-[10px] text-muted-foreground">Corrente</p>
                      </div>
                      <div className="text-center">
                        <p className="text-lg font-bold font-mono text-destructive">{(totalPower / 1000).toFixed(2)}kW</p>
                        <p className="text-[10px] text-muted-foreground">Potência</p>
                      </div>
                    </div>

                    {/* Active relays list */}
                    {activeDeviceRelays.length > 0 ? (
                      <div className="space-y-1.5">
                        <p className="text-xs font-medium text-muted-foreground">Cargas Ligadas</p>
                        {activeDeviceRelays.map((r) => {
                          const relayLoad = loads?.find((l) => l.relay_id === r.id && l.status === "running");
                          return (
                          <div key={r.id} className="rounded border border-success/20 bg-success/5 px-2.5 py-1.5 space-y-1">
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-2">
                                <div className="h-1.5 w-1.5 rounded-full bg-success animate-pulse" />
                                <span className="text-xs font-medium">{r.name || `Relay ${r.relay_number}`}</span>
                              </div>
                              <div className="flex gap-2 text-xs font-mono text-muted-foreground">
                                <span>{r.phase_configuration.toUpperCase()}</span>
                                <span>{r.max_current}A</span>
                                <span>{r.voltage}V</span>
                                <span className="text-foreground font-semibold">{(calcPower(r.max_current || 0, r.voltage || 220, r.phase_configuration) / 1000).toFixed(2)}kW</span>
                              </div>
                            </div>
                            {relayLoad?.start_time && (
                              <div className="flex gap-3 text-[10px] font-mono text-muted-foreground pl-3.5">
                                <span>⏱ {format(new Date(relayLoad.start_time), "HH:mm")}</span>
                                <span>⏳ {formatDistanceToNow(new Date(relayLoad.start_time), { locale: ptBR, addSuffix: false })}</span>
                                {relayLoad.duration_hours > 0 ? <span>📅 {relayLoad.duration_hours}h</span> : <span>🔧 Manual</span>}
                              </div>
                            )}
                          </div>
                          );
                        })}
                      </div>
                    ) : (
                      <p className="text-xs text-muted-foreground text-center py-2">Nenhuma carga ligada</p>
                    )}
                  </CardContent>
                </Card>
              );
            })
          )}
        </div>

        {/* Recent loads */}
        {loads && loads.length > 0 && (
          <Card>
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-base flex items-center gap-2">
                  <Clock className="h-4 w-4" /> Cargas Recentes
                </CardTitle>
                <ToggleGroup type="single" value={loadFilter} onValueChange={(v) => v && setLoadFilter(v)} size="sm">
                  <ToggleGroupItem value="all" className="text-xs px-2.5 h-7">Todas</ToggleGroupItem>
                  <ToggleGroupItem value="running" className="text-xs px-2.5 h-7">Ativas</ToggleGroupItem>
                  <ToggleGroupItem value="pending" className="text-xs px-2.5 h-7">Pendentes</ToggleGroupItem>
                  <ToggleGroupItem value="completed" className="text-xs px-2.5 h-7">Concluídas</ToggleGroupItem>
                </ToggleGroup>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {(() => {
                  const filtered = loadFilter === "all"
                    ? loads
                    : loads.filter((l) => l.status === loadFilter);
                  return filtered.length === 0 ? (
                    <p className="text-xs text-muted-foreground text-center py-4">Nenhuma carga com este filtro</p>
                  ) : (
                    filtered.slice(0, 10).map((l) => (
                      <div key={l.id} className="flex items-center justify-between rounded-md border p-3">
                        <div>
                          <p className="text-sm font-medium">
                            {l.requested_current}A × {l.duration_hours > 0 ? `${l.duration_hours}h` : <span className="inline-flex items-center gap-1"><Power className="h-3 w-3" />Manual</span>}
                          </p>
                          <p className="text-xs text-muted-foreground font-mono">
                            Relay: {(l as any).relays?.name || "—"}
                          </p>
                        </div>
                        <LoadStatusBadge status={l.status} />
                      </div>
                    ))
                  );
                })()}
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </AppLayout>
  );
}
