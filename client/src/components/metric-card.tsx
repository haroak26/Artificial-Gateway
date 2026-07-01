import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export interface MetricCardProps {
  icon: ReactNode;
  label: string;
  value: string;
  trend?: string;
  className?: string;
}

export function MetricCard({ icon, label, value, trend, className }: MetricCardProps) {
  return (
    <div className={cn("rounded-lg border bg-card px-5 py-4", className)}>
      <div className="flex items-center justify-between">
        <span className="text-xs text-muted-foreground">{label}</span>
        <span className="text-muted-foreground">{icon}</span>
      </div>
      <p className="mt-2 text-xl font-semibold tracking-tight">{value}</p>
      {trend && <p className="mt-1 text-xs text-muted-foreground">{trend}</p>}
    </div>
  );
}
