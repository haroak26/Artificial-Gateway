import { Link, useLocation } from "wouter";
import {
  LayoutDashboard,
  Activity,
  TrendingUp,
  BarChart3,
  ScrollText,
  Radar,
  KeyRound,
  Users,
  CreditCard,
  Settings,
  UserCircle,
  HeartPulse,
  Database,
} from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarSeparator,
  SidebarTrigger,
} from "@/components/ui/sidebar";

const sections = [
  {
    label: "Overview",
    items: [
      { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
      { href: "/activity", label: "Activity", icon: Activity },
      { href: "/analytics", label: "Analytics", icon: TrendingUp },
    ],
  },
  {
    label: "Monitoring",
    items: [
      { href: "/usage", label: "Usage", icon: BarChart3 },
      { href: "/logs", label: "Logs", icon: ScrollText },
      { href: "/tracking", label: "Tracking", icon: Radar },
    ],
  },
  {
    label: "Development",
    items: [
      { href: "/api-keys", label: "API Keys", icon: KeyRound },
      { href: "/cache", label: "Semantic Cache", icon: Database },
      { href: "/gateway/health", label: "Provider Health", icon: HeartPulse },
    ],
  },
  {
    label: "Workspace",
    items: [
      { href: "/team", label: "Team", icon: Users },
      { href: "/billing", label: "Billing", icon: CreditCard },
      { href: "/settings", label: "Settings", icon: Settings },
    ],
  },
];

export function AppSidebar() {
  const [location] = useLocation();
  const { user, logout } = useAuth();

  return (
    <Sidebar collapsible="icon" className="border-r border-border">
      <SidebarHeader className="flex-row items-center justify-between border-b border-border px-4 py-3">
        <span className="truncate text-sm font-medium group-data-[collapsible=icon]:hidden">
          {user?.name || "Workspace"}
        </span>
        <SidebarTrigger className="text-muted-foreground hover:text-foreground" />
      </SidebarHeader>

      <SidebarContent>
        {sections.map((section) => (
          <SidebarGroup key={section.label}>
            <div className="pl-2 pr-3 pb-1 pt-3 group-data-[collapsible=icon]:hidden">
              <span className="font-mono text-xs font-medium uppercase tracking-[0.08em] text-muted-foreground">
                {section.label}
              </span>
            </div>
            <SidebarGroupContent>
              <SidebarMenu>
                {section.items.map((item) => {
                  const isActive = location === item.href;
                  return (
                    <SidebarMenuItem key={item.href}>
                      <SidebarMenuButton asChild isActive={isActive} tooltip={item.label}>
                        <Link href={item.href}>
                          <item.icon className="size-4" />
                          <span>{item.label}</span>
                        </Link>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  );
                })}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        ))}
      </SidebarContent>

      <SidebarSeparator />

      <SidebarFooter className="p-2">
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton asChild isActive={location === "/account"} tooltip={user?.name || "User"}>
              <Link href="/account">
                <UserCircle className="size-4" />
                <span className="truncate">{user?.name || "Account"}</span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  );
}
