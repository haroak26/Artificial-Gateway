import { cn } from "@/lib/utils";
import type { ReactNode } from "react";
import { Container, type ContainerWidth } from "./container";
import { Eyebrow } from "./eyebrow";

export function PageHeader({
  eyebrow,
  title,
  subtitle,
  actions,
  back,
  width = "default",
  className,
}: {
  eyebrow?: ReactNode;
  title: ReactNode;
  subtitle?: ReactNode;
  actions?: ReactNode;
  back?: ReactNode;
  width?: ContainerWidth;
  className?: string;
}) {
  return (
    <div className="border-b border-border">
      <Container width={width} className={cn("py-8 md:py-10", className)}>
        {back && <div className="mb-5">{back}</div>}
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div>
            {eyebrow && <Eyebrow className="mb-3">{eyebrow}</Eyebrow>}
            <h1 className="text-3xl md:text-4xl font-bold tracking-tight text-balance">
              {title}
            </h1>
            {subtitle && (
              <p className="mt-2 max-w-xl text-sm text-muted-foreground text-pretty">
                {subtitle}
              </p>
            )}
          </div>
          {actions && <div className="flex items-center gap-2">{actions}</div>}
        </div>
      </Container>
    </div>
  );
}
