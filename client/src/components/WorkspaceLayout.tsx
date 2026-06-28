import { ReactNode } from "react";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/AppSidebar";

function MobileHeader() {
  return (
    <header className="flex h-12 items-center gap-3 border-b border-border px-4 md:hidden">
      <SidebarTrigger className="text-muted-foreground hover:text-foreground" />
      <span className="text-sm font-medium">Workspace</span>
    </header>
  );
}

function WorkspaceInner({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen w-full bg-background font-sans text-foreground">
      <AppSidebar />
      <div className="flex flex-1 flex-col">
        <MobileHeader />
        <main className="flex flex-1 flex-col">{children}</main>
      </div>
    </div>
  );
}

export function WorkspaceLayout({ children }: { children: ReactNode }) {
  return (
    <SidebarProvider>
      <WorkspaceInner>{children}</WorkspaceInner>
    </SidebarProvider>
  );
}
