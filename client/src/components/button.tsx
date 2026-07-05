import React from "react";
import { Slot } from "@radix-ui/react-slot";
import { Loader, type LucideIcon } from "lucide-react";
import { cva } from "class-variance-authority";
import { cn } from "@/lib/utils";

/* ─── Types ─── */

export type ButtonDesign = "normal" | "secondary" | "ghost" | "outline" | "destructive";
export type IconButtonDesign = "outline" | "ghost" | "secondary";
export type ButtonSize = "small" | "regular";

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  design?: ButtonDesign | "primary";
  size?: ButtonSize | "xs" | "sm" | "md";
  isLoading?: boolean;
  icon?: LucideIcon;
  href?: string;
  asChild?: boolean;
}

export interface IconButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  icon?: LucideIcon;
  design?: IconButtonDesign;
  size?: ButtonSize | "xs" | "sm" | "md";
  badge?: number;
}

/* ─── Alias maps (backward compatibility) ─── */

const designAlias: Record<string, ButtonDesign> = { primary: "normal" };
const sizeAlias: Record<string, ButtonSize> = {
  xs: "small",
  sm: "small",
  md: "regular",
};

const resolveDesign = (design?: string): ButtonDesign =>
  (design && designAlias[design]) || (design as ButtonDesign) || "normal";
const resolveSize = (size?: string): ButtonSize =>
  (size && sizeAlias[size]) || (size as ButtonSize) || "regular";

/* ─── Variant definitions ─── */

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 font-sans font-medium leading-none shrink-0 whitespace-nowrap min-w-fit transition-colors outline-none " +
    "focus-visible:ring-2 focus-visible:ring-brand/40 " +
    "disabled:cursor-not-allowed disabled:pointer-events-none disabled:opacity-50 select-none",
  {
    variants: {
      design: {
        normal:
          "bg-primary text-primary-foreground hover:bg-primary/90 active:bg-primary/80",
        secondary:
          "bg-muted text-foreground hover:bg-muted/70 active:bg-muted",
        ghost:
          "bg-transparent text-foreground hover:bg-muted active:bg-accent",
        outline:
          "bg-transparent border border-input text-foreground hover:bg-muted active:bg-accent",
        destructive:
          "bg-destructive text-destructive-foreground hover:bg-destructive/90 active:bg-destructive/80",
      },
      size: {
        small:
          "h-8 px-3 text-xs rounded-md [&>svg]:h-3.5 [&>svg]:w-3.5 [&>svg]:shrink-0",
        regular:
          "h-10 px-4 text-sm rounded-lg [&>svg]:h-4 [&>svg]:w-4 [&>svg]:shrink-0",
      },
    },
    defaultVariants: { design: "normal", size: "regular" },
  },
);

const iconButtonVariants = cva(
  "inline-flex items-center justify-center shrink-0 whitespace-nowrap transition-colors outline-none relative " +
    "focus-visible:ring-2 focus-visible:ring-brand/40 " +
    "disabled:cursor-not-allowed disabled:pointer-events-none disabled:opacity-50 select-none",
  {
    variants: {
      design: {
        outline:
          "bg-transparent border border-input text-muted-foreground hover:bg-muted hover:text-foreground",
        ghost:
          "bg-transparent text-muted-foreground hover:bg-muted hover:text-foreground",
        secondary:
          "bg-muted text-foreground hover:bg-muted/70 active:bg-muted",
      },
      size: {
        small:
          "h-8 w-8 rounded-md [&>svg]:h-3.5 [&>svg]:w-3.5 [&>svg]:shrink-0",
        regular:
          "h-10 w-10 rounded-lg [&>svg]:h-4 [&>svg]:w-4 [&>svg]:shrink-0",
      },
    },
    defaultVariants: { design: "outline", size: "small" },
  },
);

const loaderSize: Record<ButtonSize, string> = {
  small: "h-3.5 w-3.5",
  regular: "h-4 w-4",
};

/* ─── Button ─── */

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className,
      design,
      size,
      isLoading,
      disabled,
      icon: Icon,
      href,
      asChild,
      children,
      ...props
    },
    ref,
  ) => {
    const resolvedDesign = resolveDesign(design);
    const resolvedSize = resolveSize(size);
    const classes = cn(
      buttonVariants({ design: resolvedDesign, size: resolvedSize }),
      className,
    );

    const inner = isLoading ? (
      <Loader
        className={cn("animate-spin shrink-0 origin-center", loaderSize[resolvedSize])}
        aria-hidden="true"
      />
    ) : (
      <>
        {Icon && <Icon className="shrink-0" />}
        {children}
      </>
    );

    if (asChild) {
      return (
        <Slot ref={ref} className={classes} {...props}>
          {inner}
        </Slot>
      );
    }

    if (href) {
      return (
        <a href={href} className={classes}>
          {inner}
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
        {inner}
      </button>
    );
  },
);
Button.displayName = "Button";

/* ─── IconButton ─── */

export function IconButton({
  icon: Icon,
  design = "outline",
  size,
  badge,
  className,
  children,
  type = "button",
  ...props
}: IconButtonProps) {
  const resolvedSize = resolveSize(size);
  return (
    <button
      type={type}
      className={cn(
        iconButtonVariants({ design, size: resolvedSize }),
        className,
      )}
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