import { type ReactNode } from "react";
import { cn } from "@/lib/utils";

export interface PageHeaderProps {
  title: string;
  subtitle?: ReactNode;
  subtitleRight?: ReactNode;
  actions?: ReactNode;
  className?: string;
}

export function PageHeader({ title, subtitle, subtitleRight, actions, className }: PageHeaderProps) {
  return (
    <div className={cn("pt-6 pb-1", className)}>
      <div className="flex items-start justify-between gap-4">
        <h1 className="text-[22px] font-bold leading-snug tracking-[-0.02em] text-foreground">
          {title}
        </h1>
        {actions && (
          <div className="flex shrink-0 items-center gap-3 pt-[2px]">{actions}</div>
        )}
      </div>
      {(subtitle || subtitleRight) && (
        <div className="mt-1.5 flex items-center justify-between gap-4">
          {subtitle ? (
            <p className="text-[13.5px] text-muted-foreground">{subtitle}</p>
          ) : (
            <span />
          )}
          {subtitleRight}
        </div>
      )}
    </div>
  );
}
