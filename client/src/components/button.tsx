import React from "react";
import { Slot } from "@radix-ui/react-slot";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

type ButtonSize = "normal" | "small" | "lg";
type ButtonTone = "brand" | "destructive";

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  size?: ButtonSize;
  tone?: ButtonTone;
  isLoading?: boolean;
  asChild?: boolean;
}

const sizeClasses: Record<ButtonSize, string> = {
  normal: "h-9 px-5 text-[15px]",
  small: "h-8 px-4 text-xs",
  lg: "h-10 px-6 text-[15px]",
};

const toneClasses: Record<ButtonTone, string> = {
  brand:
    "bg-brand text-brand-foreground hover:bg-brand/90 focus-visible:ring-brand/40",
  destructive:
    "bg-destructive text-destructive-foreground hover:bg-destructive/90 focus-visible:ring-destructive/40",
};

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    { className, size = "normal", tone = "brand", isLoading, disabled, asChild = false, children, ...props },
    ref,
  ) => {
    const Comp = asChild ? Slot : "button";
    return (
      <Comp
        ref={ref}
        disabled={disabled || isLoading}
        className={cn(
          "inline-flex items-center justify-center gap-2 rounded-full font-normal tracking-tight transition-colors",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2",
          "disabled:opacity-50 disabled:cursor-not-allowed disabled:pointer-events-none",
          sizeClasses[size],
          toneClasses[tone],
          className,
        )}
        {...props}
      >
        {isLoading && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
        {children}
      </Comp>
    );
  },
);
Button.displayName = "Button";
