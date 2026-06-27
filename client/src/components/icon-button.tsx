import * as React from "react";
import { type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export interface IconButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  icon?: LucideIcon;
  badge?: number;
  size?: "small" | "default";
}

export function IconButton({
  icon: Icon,
  badge,
  size = "default",
  className,
  children,
  type = "button",
  ...props
}: IconButtonProps) {
  return (
    <button
      type={type}
      className={cn(
        "relative inline-flex items-center justify-center rounded-lg border border-border/60 bg-background text-muted-foreground transition-colors hover:bg-muted hover:text-foreground",
        size === "small" ? "h-8 w-8" : "h-9 w-9",
        className,
      )}
      {...props}
    >
      {children ? (
        <span className="inline-flex items-center justify-center [&>svg]:h-4 [&>svg]:w-4">{children}</span>
      ) : Icon ? (
        <Icon className="h-4 w-4" />
      ) : null}
      {badge !== undefined && badge > 0 && (
        <span className="absolute -right-1 -top-1 inline-flex h-4 min-w-[16px] items-center justify-center rounded-full bg-brand px-1 text-[9px] font-bold text-white">
          {badge > 99 ? "99+" : badge}
        </span>
      )}
    </button>
  );
}
