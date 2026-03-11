import { useParams } from "react-router-dom";
import { AppLayout } from "@/components/layout/AppLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useDevice } from "@/hooks/useDevices";
import { useRelays, useStatusPoll } from "@/hooks/useRelays";
import { StatusBadge } from "@/components/dashboard/StatusBadge";
import { RelayCard } from "@/components/dashboard/RelayCard";
import { Cpu } from "lucide-react";

export default function DeviceDetail() {
  const { id } = useParams<{ id: string }>();
  const { data: device, isLoading: loadingDevice } = useDevice(id);
  const { data: relays, isLoading: loadingRelays } = useRelays(id);
  useStatusPoll(id);

  if (loadingDevice) {
    return (
      <AppLayout>
        <p className="text-muted-foreground">Carregando...</p>
      </AppLayout>
    );
  }

  if (!device) {
    return (
      <AppLayout>
        <p className="text-muted-foreground">Dispositivo não encontrado.</p>
      </AppLayout>
    );
  }

  return (
    <AppLayout>
      <div className="space-y-6">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
            <Cpu className="h-5 w-5 text-primary" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-bold tracking-tight">
                {device.name || device.device_id}
              </h1>
              <StatusBadge online={device.online} />
            </div>
            <p className="text-sm font-mono text-muted-foreground">{device.device_id}</p>
          </div>
        </div>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Relays</CardTitle>
          </CardHeader>
          <CardContent>
            {loadingRelays ? (
              <p className="text-sm text-muted-foreground">Carregando relays...</p>
            ) : !relays || relays.length === 0 ? (
              <p className="text-sm text-muted-foreground">Nenhum relay encontrado.</p>
            ) : (
              <div className="grid gap-3 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
                {relays.map((relay) => (
                  <RelayCard key={relay.id} relay={relay as any} />
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  );
}
