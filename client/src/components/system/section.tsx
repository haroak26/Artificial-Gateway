import React from "react";
import { cn } from "@/lib/utils";

type SectionDivider = "top" | "bottom" | "both";
type SectionSize = "default" | "sm" | "lg" | "tight";

interface SectionProps extends React.HTMLAttributes<HTMLElement> {
  divider?: SectionDivider;
  size?: SectionSize;
  as?: "section" | "div" | "article";
}

export function Section({
  children,
  className,
  divider,
  size = "default",
  as: Tag = "section",
  ...props
}: SectionProps) {
  return (
    <Tag
      className={cn(
        divider === "top" && "border-t border-border",
        divider === "bottom" && "border-b border-border",
        divider === "both" && "border-y border-border",
        size === "tight" && "py-0",
        size === "sm" && "py-8 md:py-10",
        size === "default" && "py-12 md:py-16",
        size === "lg" && "py-20 md:py-24",
        className,
      )}
      {...props}
    >
      {children}
    </Tag>
  );
}
