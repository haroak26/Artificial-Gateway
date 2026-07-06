import React from "react";
import { Check } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function SettingsSection({
  title,
  description,
  action,
  children,
  className,
}: {
  title: string;
  description?: React.ReactNode;
  action?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section className={cn("w-full", className)}>
      <header className="flex items-end justify-between gap-3 pb-1">
        <div className="min-w-0">
          <h2 className="text-[15px] font-semibold leading-tight text-foreground">
            {title}
          </h2>
          {description && (
            <p className="mt-1 text-[13px] leading-snug text-muted-foreground">
              {description}
            </p>
          )}
        </div>
        {action && <div className="shrink-0">{action}</div>}
      </header>
      <div className="mt-3 divide-y divide-border/60">{children}</div>
    </section>
  );
}

export function SettingsRow({
  label,
  hint,
  children,
  align = "center",
  stack = false,
  className,
}: {
  label: React.ReactNode;
  hint?: React.ReactNode;
  children?: React.ReactNode;
  align?: "center" | "start";
  stack?: boolean;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col gap-2 py-3 sm:gap-4",
        !stack && "sm:flex-row sm:items-center sm:justify-between",
        align === "start" && !stack && "sm:items-start",
        className,
      )}
    >
      <div className="min-w-0 sm:flex-1">
        <p className="text-[13.5px] font-medium leading-snug text-foreground">
          {label}
        </p>
        {hint && (
          <p className="mt-0.5 text-[12px] leading-snug text-muted-foreground">
            {hint}
          </p>
        )}
      </div>
      {children !== undefined && (
        <div
          className={cn(
            "flex w-full items-center gap-2 sm:w-auto sm:justify-end",
            stack && "sm:w-full",
          )}
        >
          {children}
        </div>
      )}
    </div>
  );
}

export function SettingsDivider() {
  return <div className="h-px w-full bg-border/60" />;
}

export function SaveButton({
  children = "Save",
  showCheck = true,
  className,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  showCheck?: boolean;
}) {
  return (
    <Button
      type="button"
      size="sm"
      className={cn("rounded-lg bg-foreground text-background hover:bg-foreground/90", className)}
      {...props}
    >
      {showCheck && <Check className="h-3.5 w-3.5" strokeWidth={2.5} />}
      {children}
    </Button>
  );
}

export function GhostButton({
  children,
  className,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <Button variant="ghost" type="button" size="sm" className={className} {...props}>
      {children}
    </Button>
  );
}

export function IconButton({
  className,
  children,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <Button
      variant="outline"
      type="button"
      size="icon-sm"
      aria-label={props["aria-label"] ?? "icon-button"}
      className={className}
      {...props}
    >
      {children}
    </Button>
  );
}

export const settingsInputClass =
  "h-10 w-full rounded-lg border border-[hsl(0_0%_90%)] bg-background px-3.5 text-sm text-foreground outline-none transition-colors placeholder:text-muted-foreground focus:border-brand focus:ring-[3px] focus:ring-brand/20";

export function SettingsInput(
  props: Omit<React.InputHTMLAttributes<HTMLInputElement>, "size">,
) {
  return <Input {...props} className={cn("min-w-0", props.className)} />;
}

export function PageContainer({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("mx-auto w-full max-w-3xl px-1 pt-1", className)}>
      {children}
    </div>
  );
}
