import { cn } from "@/lib/utils";
import type { ReactNode } from "react";

export interface Token {
  t?: string;
  v: string;
}

export function CodeWindow({
  title,
  icon,
  action,
  code,
  className,
}: {
  title: ReactNode;
  icon?: ReactNode;
  action?: ReactNode;
  code: Token[][];
  className?: string;
}) {
  return (
    <div className={cn("overflow-hidden rounded-xl border border-border bg-card", className)}>
      <div className="flex items-center justify-between border-b border-border px-4 py-2.5">
        <div className="flex items-center gap-2">
          {icon && <span className="text-muted-foreground">{icon}</span>}
          <span className="text-xs font-medium text-muted-foreground">{title}</span>
        </div>
        {action && <span>{action}</span>}
      </div>
      <pre className="overflow-x-auto p-4 text-xs leading-relaxed">
        <code>
          {code.map((line, i) => (
            <div key={i} className="whitespace-pre">
              {line.map((token, j) => {
                const className =
                  token.t === "kw"
                    ? "text-purple-400"
                    : token.t === "str"
                      ? "text-green-400"
                      : token.t === "punc"
                        ? "text-yellow-400"
                        : "text-muted-foreground";
                return (
                  <span key={j} className={className}>
                    {token.v}
                  </span>
                );
              })}
            </div>
          ))}
        </code>
      </pre>
    </div>
  );
}
