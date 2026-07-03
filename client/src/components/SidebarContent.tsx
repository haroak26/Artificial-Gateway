import { Link, useLocation } from "wouter";
import { cn } from "@/lib/utils";
import { useAuth } from "@/hooks/use-auth";
import {
  LayoutDashboard,
  Zap,
  ChartNoAxesCombined,
  ChartBar,
  FileText,
  Crosshair,
  Key,
  Shield,
  HardDrive,
  Heart,
  UserCheck,
  Receipt,
  Cog,
  User,
  FileCode2,
  AlertTriangle,
  GitCompareArrows,
  Globe,
  MessageSquare,
  BookOpen,
} from "lucide-react";

type TabItem = {
  href: string;
  label: string;
  icon: React.ElementType;
};

const sections: { label: string; items: TabItem[] }[] = [
  {
    label: "Overview",
    items: [
      { href: "/home", label: "Home", icon: LayoutDashboard },
      { href: "/playground", label: "Playground", icon: MessageSquare },
      { href: "/activity", label: "Activity", icon: Zap },
      { href: "/analytics", label: "Analytics", icon: ChartNoAxesCombined },
      { href: "/docs", label: "Docs", icon: BookOpen },
    ],
  },
  {
    label: "Monitoring",
    items: [
      { href: "/usage", label: "Usage", icon: ChartBar },
      { href: "/logs", label: "Logs", icon: FileText },
      { href: "/tracking", label: "Tracking", icon: Crosshair },
      { href: "/anomalies", label: "Anomalies", icon: AlertTriangle },
    ],
  },
  {
    label: "Development",
    items: [
      { href: "/api-keys", label: "API Keys", icon: Key },
      { href: "/guardrails", label: "Guardrails", icon: Shield },
      { href: "/cache", label: "Semantic Cache", icon: HardDrive },
      { href: "/gateway/health", label: "Provider Health", icon: Heart },
      { href: "/policy", label: "Policy", icon: FileCode2 },
      { href: "/sla", label: "SLA Routing", icon: GitCompareArrows },
    ],
  },
  {
    label: "Workspace",
    items: [
      { href: "/team", label: "Team", icon: UserCheck },
      { href: "/deployment", label: "Deployment", icon: Globe },
      { href: "/billing", label: "Billing", icon: Receipt },
      { href: "/settings", label: "Settings", icon: Cog },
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

export function SidebarContent({ location }: { location: string }) {
  const { user } = useAuth();

  return (
    <div className="flex flex-col h-full bg-background min-w-0">
      <div className="flex-1 overflow-y-auto scrollbar-none px-2 pt-6">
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
        <Link href="/account" className="outline-none focus:outline-none focus-visible:outline-none">
          <div
            className={cn(
          "flex items-center gap-2 h-[30px] px-1.5 rounded-md transition-colors duration-150 cursor-pointer select-none outline-none focus:outline-none focus-visible:outline-none",
              location === "/account" || location.startsWith("/account/")
                ? "bg-muted/70 text-foreground border border-border/40"
                : "text-muted-foreground hover:bg-muted/50 hover:text-foreground"
            )}
          >
            <User size={16} strokeWidth={location === "/account" || location.startsWith("/account/") ? 2 : 1.5} className="shrink-0" />
            <span className="text-sm truncate flex-1 leading-snug">{user?.name || "Account"}</span>
          </div>
        </Link>
      </div>
    </div>
  );
}
