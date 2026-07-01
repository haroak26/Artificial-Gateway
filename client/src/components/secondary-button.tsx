import React from "react";
import { Slot } from "@radix-ui/react-slot";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

type SecondaryButtonSize = "normal" | "small";

export interface SecondaryButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  size?: SecondaryButtonSize;
  isLoading?: boolean;
  asChild?: boolean;
}

const sizeClasses: Record<SecondaryButtonSize, string> = {
  normal: "h-9 px-5 text-[15px]",
  small: "h-8 px-4 text-xs",
};

export const SecondaryButton = React.forwardRef<HTMLButtonElement, SecondaryButtonProps>(
  ({ className, size = "normal", isLoading, disabled, asChild = false, children, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    return (
      <Comp
        ref={ref}
        disabled={disabled || isLoading}
        className={cn(
          "inline-flex items-center justify-center gap-2 rounded-full font-normal tracking-tight transition-colors",
          "border border-[hsl(0_0%_90%)] bg-transparent text-foreground",
          "hover:bg-[hsl(0_0%_96%)]",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40 focus-visible:ring-offset-2",
          "disabled:opacity-50 disabled:cursor-not-allowed disabled:pointer-events-none",
          sizeClasses[size],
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
SecondaryButton.displayName = "SecondaryButton";
