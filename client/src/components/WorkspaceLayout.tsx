import { ReactNode, useState } from "react";
import { useLocation } from "wouter";
import { SidebarContent } from "@/components/SidebarContent";
import { StatusSidebarContent } from "@/components/StatusSidebarContent";
import { SettingsSidebarContent } from "@/components/SettingsSidebarContent";
import { AccountSidebarContent } from "@/components/AccountSidebarContent";
import { Search } from "lucide-react";
import { TextInput } from "@/components/text-input";

export function WorkspaceLayout({ children }: { children: ReactNode }) {
  const [location, setLocation] = useLocation();
  const [searchQuery, setSearchQuery] = useState("");

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      setLocation(`/models?q=${encodeURIComponent(searchQuery.trim())}`);
    }
  };

  return (
    <div className="flex min-h-screen w-full bg-background font-sans text-foreground">
      <aside className="w-[198px] min-w-[198px] border-r border-border bg-background flex flex-col sticky top-0 self-start h-screen">
        <div className="h-14 flex items-center border-b border-border shrink-0 pl-[14px] pr-4">
        </div>
        {location.startsWith("/settings") ? (
          <SettingsSidebarContent location={location} />
        ) : location.startsWith("/status") ? (
          <StatusSidebarContent location={location} />
        ) : location.startsWith("/account") ? (
          <AccountSidebarContent location={location} />
        ) : (
          <SidebarContent location={location} />
        )}
      </aside>
      <div className="flex flex-1 flex-col min-w-0">
        <header className="h-14 border-b border-border flex items-center justify-end px-6 bg-background shrink-0 sticky top-0 z-50">
          <form onSubmit={handleSearch} className="relative max-w-xs w-full">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none z-10" />
            <TextInput
              placeholder="Search models..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9"
            />
          </form>
        </header>
        <main className="flex flex-1 flex-col">{children}</main>
      </div>
    </div>
  );
}