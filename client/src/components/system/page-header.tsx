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
    <div>
        <Container width={width} className={cn("pt-8 md:pt-10 pb-5 md:pb-6", className)}>
        {back && <div className="mb-4">{back}</div>}
        <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
          <div>
            {eyebrow && <Eyebrow className="mb-2">{eyebrow}</Eyebrow>}
            <h1 className="text-lg md:text-xl font-semibold tracking-tight">
              {title}
            </h1>
            {subtitle && (
              <p className="mt-0.5 text-xs text-muted-foreground">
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
