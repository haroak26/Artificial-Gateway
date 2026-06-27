import { cn } from "@/lib/utils";

const tones = {
  primary: "bg-primary",
  neutral: "bg-muted-foreground",
  muted: "bg-muted-foreground/40",
} as const;

export function Dot({
  tone = "neutral",
  className,
}: {
  tone?: keyof typeof tones;
  className?: string;
}) {
  return (
    <span
      className={cn("inline-block size-1.5 rounded-full", tones[tone], className)}
      aria-hidden
    />
  );
}
