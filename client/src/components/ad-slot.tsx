import { X } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface AdSlotProps {
  variant?: "fixed" | "banner" | "card" | "micro";
  className?: string;
}

const content = {
  fixed: {
    label: "Sponsored",
    title: "Advertise with us",
    desc: "Reach thousands of AI engineers building with the latest models.",
    link: "artificial-gateway.com/advertise",
  },
  banner: {
    label: "Sponsored",
    title: "Deploy AI at scale with the unified API",
    desc: "One endpoint, every major provider. Sub-10ms routing.",
    link: "artificial-gateway.com",
  },
  card: {
    label: "Ad",
    title: "Build with the best",
    desc: "Try the models topping the leaderboards today.",
    link: "artificial-gateway.com/models",
  },
  micro: {
    label: "Sponsor",
    title: "artificial-gateway.com",
    desc: "",
    link: "",
  },
};

export function AdSlot({ variant = "fixed", className }: AdSlotProps) {
  const [dismissed, setDismissed] = useState(false);

  if (dismissed) return null;

  const c = content[variant];

  if (variant === "banner") {
    return (
      <div
        className={cn(
          "relative flex items-center gap-4 rounded-lg border border-border bg-card/50 px-5 py-3",
          className,
        )}
      >
        <Button
          variant="outline"
          size="icon-sm"
          onClick={() => setDismissed(true)}
          aria-label="Dismiss"
          className="absolute right-2 top-2 h-auto w-auto p-0 rounded-none hover:bg-transparent text-muted-foreground hover:text-foreground [&>svg]:h-3 [&>svg]:w-3"
        >
          <X className="h-3 w-3" />
        </Button>
        <span className="shrink-0 font-mono text-[10px] font-medium uppercase tracking-[0.1em] text-muted-foreground">
          {c.label}
        </span>
        <span className="text-sm font-medium text-foreground">{c.title}</span>
        <span className="hidden text-sm text-muted-foreground sm:inline">{c.desc}</span>
        <span className="ml-auto shrink-0 font-mono text-[10px] text-muted-foreground">
          {c.link}
        </span>
      </div>
    );
  }

  if (variant === "card") {
    return (
      <div className={cn("relative rounded-lg border border-border bg-card/50 px-4 py-3", className)}>
        <Button
          variant="outline"
          size="icon-sm"
          onClick={() => setDismissed(true)}
          aria-label="Dismiss"
          className="absolute right-2 top-2 h-auto w-auto p-0 rounded-none hover:bg-transparent text-muted-foreground hover:text-foreground [&>svg]:h-3 [&>svg]:w-3"
        >
          <X className="h-3 w-3" />
        </Button>
        <p className="mb-1 font-mono text-[10px] font-medium uppercase tracking-[0.1em] text-muted-foreground">
          {c.label}
        </p>
        <p className="text-sm font-medium text-foreground">{c.title}</p>
        <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">{c.desc}</p>
        <p className="mt-2 font-mono text-[10px] text-muted-foreground">{c.link}</p>
      </div>
    );
  }

  if (variant === "micro") {
    return (
      <span className={cn("inline-flex items-center gap-1.5 font-mono text-[10px] text-muted-foreground/60", className)}>
        <Button
          variant="outline"
          size="icon-sm"
          onClick={() => setDismissed(true)}
          aria-label="Dismiss"
          className="h-auto w-auto p-0 rounded-none hover:bg-transparent text-muted-foreground hover:text-foreground [&>svg]:h-2.5 [&>svg]:w-2.5"
        >
          <X className="h-2.5 w-2.5" />
        </Button>
        <span className="font-medium uppercase tracking-[0.1em]">{c.label}</span>
        <span>{c.title}</span>
      </span>
    );
  }

  return (
    <div
      className={cn(
        "fixed bottom-4 right-4 z-40 w-64 rounded-lg border border-border bg-card p-4 shadow-lg",
        className,
      )}
    >
      <Button
        variant="outline"
        size="icon-sm"
        onClick={() => setDismissed(true)}
        aria-label="Dismiss"
        className="absolute right-2 top-2 h-auto w-auto p-0 rounded-none hover:bg-transparent text-muted-foreground hover:text-foreground [&>svg]:h-3 [&>svg]:w-3"
      >
        <X className="h-3 w-3" />
      </Button>
      <p className="mb-1 font-mono text-[10px] font-medium uppercase tracking-[0.1em] text-muted-foreground">
        {c.label}
      </p>
      <p className="text-sm font-medium text-foreground">{c.title}</p>
      <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">{c.desc}</p>
      <div className="mt-3 h-px bg-border" />
      <p className="mt-2 font-mono text-[10px] text-muted-foreground">{c.link}</p>
    </div>
  );
}
