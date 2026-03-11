import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

interface StatusBadgeProps {
  online?: boolean;
  label?: string;
}

export function StatusBadge({ online, label }: StatusBadgeProps) {
  return (
    <Badge
      variant="outline"
      className={cn(
        "gap-1.5 font-mono text-xs",
        online
          ? "border-success/30 bg-success/10 text-success"
          : "border-destructive/30 bg-destructive/10 text-destructive"
      )}
    >
      <span className={cn(
        "h-1.5 w-1.5 rounded-full",
        online ? "bg-success animate-pulse-slow" : "bg-destructive"
      )} />
      {label ?? (online ? "Online" : "Offline")}
    </Badge>
  );
}

export function LoadStatusBadge({ status }: { status: string }) {
  const colors: Record<string, string> = {
    pending: "border-warning/30 bg-warning/10 text-warning",
    scheduled: "border-primary/30 bg-primary/10 text-primary",
    running: "border-success/30 bg-success/10 text-success",
    completed: "border-muted-foreground/30 bg-muted text-muted-foreground",
    rejected: "border-destructive/30 bg-destructive/10 text-destructive",
  };

  return (
    <Badge variant="outline" className={cn("font-mono text-xs capitalize", colors[status])}>
      {status}
    </Badge>
  );
}
