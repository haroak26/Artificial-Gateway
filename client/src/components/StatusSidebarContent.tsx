import { Link } from "wouter";
import { cn } from "@/lib/utils";
import { useAuth } from "@/hooks/use-auth";
import { ArrowLeft, Heart, Cpu, Monitor, User } from "lucide-react";

type TabItem = {
  href: string;
  label: string;
  icon: React.ElementType;
};

const sections: { label: string; items: TabItem[] }[] = [
  {
    label: "Status",
    items: [
      { href: "/status/providers", label: "Provider Health", icon: Heart },
      { href: "/status/models", label: "Model Health", icon: Cpu },
      { href: "/status/system", label: "System Health", icon: Monitor },
    ],
  },
];

function TabRow({ item, location }: { item: TabItem; location: string }) {
  const active = location === item.href;
  const Icon = item.icon;
  return (
    <Link href={item.href} className="outline-none focus:outline-none focus-visible:outline-none">
      <div
        className={cn(
          "flex items-center gap-2 h-[30px] px-1.5 rounded-md transition-colors duration-150 cursor-pointer select-none outline-none focus:outline-none focus-visible:outline-none",
          active
            ? "bg-muted/70 text-foreground border border-border/40"
            : "text-muted-foreground hover:bg-muted/50 hover:text-foreground/80"
        )}
      >
        <Icon size={16} strokeWidth={active ? 2 : 1.5} className="shrink-0" />
        <span className="text-sm truncate flex-1 leading-snug">{item.label}</span>
      </div>
    </Link>
  );
}

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-1.5 px-1 mb-2">
      <span className="shrink-0 text-[11px] font-semibold text-muted-foreground/60 tracking-wider uppercase pl-0.5">{children}</span>
      <div className="flex-1 h-px bg-border/60" />
    </div>
  );
}

function SectionSpacer() {
  return <div className="h-6" />;
}

export function StatusSidebarContent({ location }: { location: string }) {
  const { user } = useAuth();

  return (
    <div className="flex flex-col h-full bg-background min-w-0">
      <div className="px-2 pt-3 pb-2 shrink-0 border-b border-border mb-3">
        <Link href="/home" className="outline-none focus:outline-none focus-visible:outline-none">
          <div className="flex items-center gap-2 h-[30px] px-1.5 rounded-md text-muted-foreground hover:bg-muted/50 hover:text-foreground/80 transition-colors duration-150 cursor-pointer select-none">
            <ArrowLeft size={16} strokeWidth={1.5} className="shrink-0" />
            <span className="text-sm truncate flex-1 leading-snug">Back to Menu</span>
          </div>
        </Link>
      </div>
      <div className="flex-1 overflow-y-auto scrollbar-none px-2">
        {sections.map((section, i) => (
          <div key={section.label}>
            {i > 0 && <SectionSpacer />}
            <SectionLabel>{section.label}</SectionLabel>
            <div className="flex flex-col gap-0.5">
              {section.items.map((item) => (
                <TabRow key={item.href} item={item} location={location} />
              ))}
            </div>
          </div>
        ))}
      </div>
      <div className="px-2 pb-4 shrink-0 border-t border-border pt-3">
        <div className="flex items-center gap-2 px-1.5">
          <User size={16} strokeWidth={1.5} className="shrink-0 text-muted-foreground" />
          <span className="text-sm truncate text-muted-foreground leading-snug">{user?.name || "Account"}</span>
        </div>
      </div>
    </div>
  );
}
