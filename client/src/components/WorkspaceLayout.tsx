import { ReactNode, useState } from "react";
import { Link, useLocation } from "wouter";
import { SidebarContent } from "@/components/SidebarContent";
import { LogoFull } from "@/components/LogoFull";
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
      <aside className="w-[198px] min-w-[198px] border-r border-border bg-background flex flex-col">
        <div className="h-14 flex items-center border-b border-border shrink-0 pl-[6px] pr-4">
          <Link href="/home" className="flex items-center">
            <LogoFull className="h-8 w-auto" />
          </Link>
        </div>
        <SidebarContent location={location} />
      </aside>
      <div className="flex flex-1 flex-col min-w-0">
        <header className="h-14 border-b border-border flex items-center justify-end px-6 bg-background shrink-0">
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
