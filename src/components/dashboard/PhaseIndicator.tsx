import { cn } from "@/lib/utils";

interface PhaseIndicatorProps {
  phase: "A" | "B" | "C";
  current?: number;
  maxCurrent?: number;
  size?: "sm" | "md";
}

const phaseColors: Record<string, string> = {
  A: "bg-phase-a",
  B: "bg-phase-b",
  C: "bg-phase-c",
};

const phaseTextColors: Record<string, string> = {
  A: "text-phase-a",
  B: "text-phase-b",
  C: "text-phase-c",
};

export function PhaseIndicator({ phase, current, maxCurrent, size = "md" }: PhaseIndicatorProps) {
  const pct = maxCurrent && current ? Math.min((current / maxCurrent) * 100, 100) : 0;
  
  return (
    <div className={cn("flex items-center gap-2", size === "sm" ? "text-xs" : "text-sm")}>
      <div className={cn("rounded-full", phaseColors[phase], size === "sm" ? "h-2 w-2" : "h-3 w-3")} />
      <span className={cn("font-mono font-bold", phaseTextColors[phase])}>
        Fase {phase}
      </span>
      {current !== undefined && (
        <span className="font-mono text-muted-foreground">
          {current.toFixed(1)}A
          {maxCurrent && ` / ${maxCurrent}A`}
        </span>
      )}
      {maxCurrent && current !== undefined && (
        <div className="h-1.5 w-16 rounded-full bg-muted overflow-hidden">
          <div
            className={cn(
              "h-full rounded-full transition-all",
              phaseColors[phase],
              pct > 90 && "animate-pulse-slow"
            )}
            style={{ width: `${pct}%` }}
          />
        </div>
      )}
    </div>
  );
}
