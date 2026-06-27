import React from "react";
import * as PopoverPrimitive from "@radix-ui/react-popover";
import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

export const Dropdown = PopoverPrimitive.Root;
export const DropdownTrigger = PopoverPrimitive.Trigger;
export const DropdownAnchor = PopoverPrimitive.Anchor;

export const DropdownContent = React.forwardRef<
  React.ElementRef<typeof PopoverPrimitive.Content>,
  React.ComponentPropsWithoutRef<typeof PopoverPrimitive.Content>
>(({ className, align = "start", sideOffset = 6, ...props }, ref) => (
  <PopoverPrimitive.Portal>
    <PopoverPrimitive.Content
      ref={ref}
      align={align}
      sideOffset={sideOffset}
      className={cn(
        "z-50 min-w-[10rem] rounded-xl border border-[hsl(0_0%_90%)] bg-white p-1 text-foreground",
        "outline-none",
        "data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0",
        className,
      )}
      {...props}
    />
  </PopoverPrimitive.Portal>
));
DropdownContent.displayName = "DropdownContent";

export interface DropdownItemProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  selected?: boolean;
}

export const DropdownItem = React.forwardRef<HTMLButtonElement, DropdownItemProps>(
  ({ className, selected, children, ...props }, ref) => (
    <button
      ref={ref}
      type="button"
      role="menuitem"
      data-selected={selected ? "true" : undefined}
      className={cn(
        "flex w-full items-center justify-between gap-2 rounded-md px-3 py-2 text-left text-sm",
        "transition-colors outline-none",
        "hover:bg-[hsl(0_0%_94%)] focus-visible:bg-[hsl(0_0%_94%)]",
        "data-[selected=true]:bg-[hsl(0_0%_94%)] data-[selected=true]:font-medium",
        "disabled:opacity-50 disabled:cursor-not-allowed",
        className,
      )}
      {...props}
    >
      <span className="flex min-w-0 flex-1 items-center gap-2 truncate">{children}</span>
      {selected && <Check className="h-4 w-4 shrink-0 text-foreground/70" aria-hidden="true" />}
    </button>
  ),
);
DropdownItem.displayName = "DropdownItem";

export function DropdownSeparator({ className }: { className?: string }) {
  return <div className={cn("my-1 h-px bg-[hsl(0_0%_92%)]", className)} />;
}

export function DropdownLabel({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div
      className={cn(
        "px-3 pb-1 pt-2 text-[11px] font-medium uppercase tracking-[0.08em] text-foreground/45",
        className,
      )}
    >
      {children}
    </div>
  );
}
