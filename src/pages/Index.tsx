import { AppLayout } from "@/components/layout/AppLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useDevices } from "@/hooks/useDevices";
import { useRelays } from "@/hooks/useRelays";
import { useLoads } from "@/hooks/useLoads";
import { useCircuits } from "@/hooks/useCircuits";
import { StatusBadge, LoadStatusBadge } from "@/components/dashboard/StatusBadge";
import { PhaseIndicator } from "@/components/dashboard/PhaseIndicator";
import { Cpu, ToggleLeft, Zap, Clock, Activity } from "lucide-react";

export default function Dashboard() {
  const { data: devices } = useDevices();
  const { data: relays } = useRelays();
  const { data: loads } = useLoads();
  const { data: circuits } = useCircuits();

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
              {circuits.map((c) => (
                <div key={c.id} className="space-y-2">
                  <p className="text-sm font-semibold">{c.name}</p>
                  <div className="flex flex-wrap gap-4">
                    <PhaseIndicator phase="A" current={0} maxCurrent={c.phase_a_max_current} />
                    <PhaseIndicator phase="B" current={0} maxCurrent={c.phase_b_max_current} />
                    <PhaseIndicator phase="C" current={0} maxCurrent={c.phase_c_max_current} />
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        )}

        {/* Devices overview */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Dispositivos</CardTitle>
          </CardHeader>
          <CardContent>
            {!devices || devices.length === 0 ? (
              <p className="text-sm text-muted-foreground py-8 text-center">
                Nenhum dispositivo cadastrado. Vá para <strong>Dispositivos</strong> para adicionar.
              </p>
            ) : (
              <div className="space-y-2">
                {devices.map((d) => (
                  <div key={d.id} className="flex items-center justify-between rounded-md border p-3">
                    <div className="flex items-center gap-3">
                      <Cpu className="h-4 w-4 text-muted-foreground" />
                      <div>
                        <p className="text-sm font-medium">{d.name || d.device_id}</p>
                        <p className="text-xs font-mono text-muted-foreground">{d.device_id}</p>
                      </div>
                    </div>
                    <StatusBadge online={d.online} />
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Recent loads */}
        {loads && loads.length > 0 && (
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <Clock className="h-4 w-4" /> Cargas Recentes
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {loads.slice(0, 5).map((l) => (
                  <div key={l.id} className="flex items-center justify-between rounded-md border p-3">
                    <div>
                      <p className="text-sm font-medium">
                        {l.requested_current}A × {l.duration_hours}h
                      </p>
                      <p className="text-xs text-muted-foreground font-mono">
                        Relay: {(l as any).relays?.name || "—"}
                      </p>
                    </div>
                    <LoadStatusBadge status={l.status} />
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </AppLayout>
  );
}
