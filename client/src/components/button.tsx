import React from "react";
import { Slot } from "@radix-ui/react-slot";
import { Loader, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

/* ─── Types ─── */

export type ButtonDesign = "primary" | "secondary" | "outline" | "ghost" | "destructive" | "pill" | "pill-secondary" | "pill-ghost";
export type IconButtonDesign = "outline" | "ghost" | "secondary";
export type ButtonSize = "xs" | "sm" | "md";

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  design?: ButtonDesign;
  size?: ButtonSize;
  isLoading?: boolean;
  icon?: LucideIcon;
  href?: string;
  asChild?: boolean;
}

export interface IconButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  icon?: LucideIcon;
  design?: IconButtonDesign;
  size?: ButtonSize;
  badge?: number;
}

/* ─── Shared base ─── */

const base =
  "inline-flex items-center justify-center font-medium leading-none shrink-0 whitespace-nowrap min-w-fit " +
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/50 " +
  "disabled:cursor-not-allowed disabled:pointer-events-none select-none";

/* ─── Main button ─── */

const mainSize: Record<ButtonSize, string> = {
  xs: "p-[6px] text-[12px] rounded-[10px] gap-[4px] [&>svg]:h-[12px] [&>svg]:w-[12px] [&>svg]:shrink-0",
  sm: "p-[7px] text-[14px] rounded-[12px] gap-[6px] [&>svg]:h-[14px] [&>svg]:w-[14px] [&>svg]:shrink-0",
  md: "p-[8px] text-[14px] rounded-[14px] gap-[8px] [&>svg]:h-[14px] [&>svg]:w-[14px] [&>svg]:shrink-0",
};

const mainDesign: Record<ButtonDesign, string> = {
  primary:
    "bg-primary text-primary-foreground hover:bg-primary/90 active:bg-primary/80 disabled:bg-surface-hover disabled:text-fg-muted",
  secondary:
    "bg-surface-hover text-foreground hover:bg-surface-active active:bg-surface-active/80",
  outline:
    "bg-transparent border border-border text-foreground hover:bg-surface-active active:bg-surface-active/80",
  ghost:
    "bg-transparent text-foreground hover:bg-surface-active active:bg-surface-active/80",
  destructive:
    "bg-destructive text-destructive-foreground hover:bg-destructive/90 active:bg-destructive/80",
  pill:
    "bg-primary text-primary-foreground hover:bg-primary/90 active:bg-primary/80 rounded-full",
  "pill-secondary":
    "bg-surface-hover text-foreground hover:bg-surface-active active:bg-surface-active/80 rounded-full",
  "pill-ghost":
    "bg-transparent text-foreground hover:bg-surface-active active:bg-surface-active/80 rounded-full",
};

const loaderSize: Record<ButtonSize, string> = {
  xs: "h-[12px] w-[12px]",
  sm: "h-[14px] w-[14px]",
  md: "h-[16px] w-[16px]",
};

/* ─── Icon button ─── */

const iconSize: Record<ButtonSize, string> = {
  xs: "p-[6px] rounded-[10px] [&>svg]:h-[12px] [&>svg]:w-[12px] [&>svg]:shrink-0",
  sm: "p-[7px] rounded-[12px] [&>svg]:h-[14px] [&>svg]:w-[14px] [&>svg]:shrink-0",
  md: "p-[8px] rounded-[14px] [&>svg]:h-[16px] [&>svg]:w-[16px] [&>svg]:shrink-0",
};

const iconDesign: Record<IconButtonDesign, string> = {
  outline:
    "bg-transparent border border-border text-fg-muted hover:bg-surface-hover hover:text-foreground",
  ghost:
    "bg-transparent text-fg-muted hover:bg-surface-hover hover:text-foreground",
  secondary:
    "bg-surface-hover text-foreground hover:bg-surface-active active:bg-surface-active/80",
};

/* ─── Button ─── */

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, design = "primary", size = "sm", isLoading, disabled, icon: Icon, href, asChild, children, ...props }, ref) => {
    const classes = cn(base, mainSize[size], mainDesign[design], className);

    if (asChild) {
      const Comp = Slot;
      return (
        <Comp ref={ref} className={classes} {...props}>
          {isLoading ? (
            <Loader className={cn("animate-spin shrink-0 origin-center", loaderSize[size])} aria-hidden="true" />
          ) : (
            <>
              {Icon && <Icon className="shrink-0" />}
              {children}
            </>
          )}
        </Comp>
      );
    }

    if (href) {
      return (
        <a href={href} className={classes}>
          {isLoading ? (
            <Loader className={cn("animate-spin shrink-0 origin-center", loaderSize[size])} aria-hidden="true" />
          ) : (
            <>
              {Icon && <Icon className="shrink-0" />}
              {children}
            </>
          )}
        </a>
      );
    }

    return (
      <button
        ref={ref}
        disabled={disabled || isLoading}
        className={classes}
        {...props}
      >
        {isLoading ? (
          <Loader className={cn("animate-spin shrink-0 origin-center", loaderSize[size])} aria-hidden="true" />
        ) : (
          <>
            {Icon && <Icon className="shrink-0" />}
            {children}
          </>
        )}
      </button>
    );
  },
);
Button.displayName = "Button";

/* ─── IconButton ─── */

export function IconButton({
  icon: Icon,
  design = "outline",
  size = "sm",
  badge,
  className,
  children,
  type = "button",
  ...props
}: IconButtonProps) {
  return (
    <button
      type={type}
      className={cn(base, iconSize[size], iconDesign[design], "relative", className)}
      {...props}
    >
      {children ?? (Icon ? <Icon className="shrink-0" /> : null)}
      {badge !== undefined && badge > 0 && (
        <span className="absolute -right-1 -top-1 inline-flex h-4 min-w-[16px] items-center justify-center rounded-full bg-brand px-1 text-[9px] font-bold text-white">
          {badge > 99 ? "99+" : badge}
        </span>
      )}
    </button>
  );
}
