import { LogoIcon } from "@/components/LogoIcon";

export function LogoFull({ className = "h-12 w-auto" }: { className?: string }) {
  return (
    <span className={className + " flex items-center gap-0"}>
      <LogoIcon className="h-12 w-12" />
      <span className="font-medium tracking-tight text-foreground -ml-1.5">
        Artificial Gateway
      </span>
    </span>
  );
}
