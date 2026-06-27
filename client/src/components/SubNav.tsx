import React from "react";
import { Link, useLocation } from "wouter";
import { cn } from "@/lib/utils";

export type SubNavItem = {
  href: string;
  label: string;
  icon?: React.ComponentType<{ className?: string }>;
  exact?: boolean;
};

interface SubNavProps {
  items: readonly SubNavItem[];
  className?: string;
}

function isItemActive(location: string, item: SubNavItem) {
  if (item.exact) return location === item.href;
  return location === item.href || location.startsWith(`${item.href}/`);
}

export function SubNav({ items, className }: SubNavProps) {
  const [location] = useLocation();

  if (items.length === 0) return null;

  return (
    <div className={cn("w-full border-t border-border/50", className)} data-testid="subnav">
      <div className="mx-auto flex h-10 w-full max-w-[1280px] items-center overflow-x-auto whitespace-nowrap px-4 sm:h-11 sm:px-6">
        <div className="flex w-full items-center gap-0.5">
          {items.map((item, index) => {
            const Icon = item.icon;
            const active = isItemActive(location, item);
            return (
              <React.Fragment key={item.href}>
                {index > 0 && <span aria-hidden className="mx-1.5 h-5 w-px shrink-0 bg-border/55" />}
                <Link
                  href={item.href}
                  data-active={active}
                  data-testid={`subnav-${item.label.toLowerCase().replace(/\s+/g, "-")}`}
                  className={cn(
                    "inline-flex h-8 items-center gap-1.5 rounded-md px-2 text-[13.5px] font-medium tracking-tight transition-colors duration-150 sm:text-[14px]",
                    active ? "text-foreground" : "text-[#8A8A8A] hover:text-foreground",
                  )}
                >
                  {Icon && (
                    <Icon
                      className={cn(
                        "h-4 w-4 shrink-0 transition-colors",
                        active ? "text-brand" : "text-[#8A8A8A]",
                      )}
                    />
                  )}
                  <span>{item.label}</span>
                </Link>
              </React.Fragment>
            );
          })}
          <span aria-hidden className="ml-auto h-full w-4 shrink-0" />
        </div>
      </div>
    </div>
  );
}
