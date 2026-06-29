import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export type ContainerWidth = "default" | "narrow" | "wide" | "prose" | "full";

const widthClasses: Record<ContainerWidth, string> = {
  default: "max-w-5xl",
  narrow: "max-w-3xl",
  wide: "max-w-7xl",
  prose: "max-w-prose",
  full: "max-w-none",
};

export function Container({
  children,
  width = "default",
  className,
}: {
  children: ReactNode;
  width?: ContainerWidth;
  className?: string;
}) {
  return (
    <div className={cn("mx-auto w-full px-6 md:px-10", widthClasses[width], className)}>
      {children}
    </div>
  );
}
