import { Card, CardContent } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { PhaseIndicator } from "./PhaseIndicator";
import { RelayConfigDialog } from "./RelayConfigDialog";
import { useToggleRelay } from "@/hooks/useRelays";
import { cn } from "@/lib/utils";
import { Loader2 } from "lucide-react";

interface RelayCardProps {
  relay: {
    id: string;
    relay_number: number;
    name: string;
    state: boolean;
    enabled: boolean;
    phase_configuration: string;
    max_current: number;
    voltage: number;
    device_id: string;
    relay_phases: { phase: "A" | "B" | "C" }[];
  };
}

export function RelayCard({ relay }: RelayCardProps) {
  const toggle = useToggleRelay();

  return (
    <Card className={cn(
      "transition-all",
      relay.state && "ring-1 ring-success/40 shadow-[0_0_12px_-3px_hsl(var(--success)/0.3)]",
      !relay.enabled && "opacity-50"
    )}>
      <CardContent className="p-4 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1">
            <div>
              <p className="text-xs font-mono text-muted-foreground">RELAY {relay.relay_number}</p>
              <p className="font-semibold text-sm">{relay.name || `Relay ${relay.relay_number}`}</p>
            </div>
            <RelayConfigDialog relay={relay} />
          </div>
          {toggle.isPending ? (
            <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
          ) : (
            <Switch
              checked={relay.state}
              disabled={!relay.enabled}
              onCheckedChange={(checked) =>
                toggle.mutate({ relayId: relay.id, state: checked, deviceId: relay.device_id, relayNumber: relay.relay_number })
              }
            />
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          {relay.relay_phases.map((rp) => (
            <PhaseIndicator key={rp.phase} phase={rp.phase} size="sm" />
          ))}
        </div>
        <div className="flex gap-3 text-xs font-mono text-muted-foreground">
          <span>{relay.phase_configuration.toUpperCase()}</span>
          <span>{relay.voltage}V</span>
          <span>{relay.max_current}A</span>
        </div>
      </CardContent>
    </Card>
  );
}
