import { useParams } from "react-router-dom";
import { AppLayout } from "@/components/layout/AppLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { useDevice } from "@/hooks/useDevices";
import { useRelays, useStatusPoll } from "@/hooks/useRelays";
import { StatusBadge } from "@/components/dashboard/StatusBadge";
import { RelayCard } from "@/components/dashboard/RelayCard";
import { AddRelayDialog } from "@/components/dashboard/AddRelayDialog";
import { RelayConfigDialog } from "@/components/dashboard/RelayConfigDialog";
import { supabase } from "@/integrations/supabase/client";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Cpu, Trash2 } from "lucide-react";

export default function DeviceDetail() {
  const { id } = useParams<{ id: string }>();
  const { data: device, isLoading: loadingDevice } = useDevice(id);
  const { data: relays, isLoading: loadingRelays } = useRelays(id);
  const queryClient = useQueryClient();
  useStatusPoll(id);

  const handleDeleteRelay = async (relayId: string) => {
    try {
      // Delete phases first, then relay
      await supabase.from("relay_phases").delete().eq("relay_id", relayId);
      const { error } = await supabase.from("relays").delete().eq("id", relayId);
      if (error) throw error;
      toast.success("Relay excluído");
      queryClient.invalidateQueries({ queryKey: ["relays"] });
    } catch (err: any) {
      toast.error(err.message || "Erro ao excluir");
    }
  };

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

  const existingNumbers = relays?.map((r) => r.relay_number) || [];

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
            <div className="flex items-center justify-between">
              <CardTitle className="text-base">Relays</CardTitle>
              {id && <AddRelayDialog deviceId={id} existingNumbers={existingNumbers} />}
            </div>
          </CardHeader>
          <CardContent>
            {loadingRelays ? (
              <p className="text-sm text-muted-foreground">Carregando relays...</p>
            ) : !relays || relays.length === 0 ? (
              <p className="text-sm text-muted-foreground">Nenhum relay cadastrado. Clique em "Adicionar Relay" para começar.</p>
            ) : (
              <div className="grid gap-3 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
                {relays.map((relay) => (
                  <div key={relay.id} className="relative group">
                    <RelayCard relay={relay as any} />
                    <div className="absolute top-2 right-2 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <RelayConfigDialog relay={relay as any} />
                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-7 w-7 text-destructive hover:text-destructive"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                          <AlertDialogHeader>
                            <AlertDialogTitle>Excluir Relay {relay.relay_number}?</AlertDialogTitle>
                            <AlertDialogDescription>
                              Esta ação não pode ser desfeita. O relay e suas configurações serão removidos.
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>Cancelar</AlertDialogCancel>
                            <AlertDialogAction onClick={() => handleDeleteRelay(relay.id)}>
                              Excluir
                            </AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  );
}
