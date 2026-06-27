import { Link, useLocation } from "wouter";
import { ReactNode, useState, useEffect } from "react";
import { LogOut, Menu, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";

function LogoFull({ className = "h-9 w-auto" }: { className?: string }) {
  return (
    <span className={className + " flex items-center gap-2"}>
      <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5" aria-hidden="true">
        <path d="M2 20 C6 14, 14 7, 20 5 L22 5 L22 22 L2 22 Z" fill="currentColor" fillOpacity="0.1" />
        <path d="M2 20 C6 14, 14 7, 20 5" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
        <circle cx="20" cy="5" r="2" fill="currentColor" />
        <line x1="2" y1="22" x2="22" y2="22" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeOpacity="0.2" />
      </svg>
      <span className="font-medium tracking-tight text-foreground">
        Artificial Gateway
      </span>
    </span>
  );
}

export function AppLayout({ children }: { children: ReactNode }) {
  const [location] = useLocation();
  const { user, logout } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const isAuthPage =
    location === "/login" ||
    location === "/register" ||
    location === "/login/email" ||
    location === "/auth" ||
    location.startsWith("/auth/");
  const isLanding = location === "/";

  const navLinks = [
    { href: "/models", label: "Models" },
    { href: "/docs", label: "Docs" },
    { href: "/pricing", label: "Pricing" },
  ];

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location]);

  if (isAuthPage) {
    return (
      <div className="fixed inset-0 flex bg-background font-sans text-foreground">
        <div className="relative mx-auto flex h-full w-full max-w-[67.5rem] flex-col border-x border-border overflow-hidden">
          <div className="flex justify-center pt-8">
            <Link href="/">
              <LogoFull />
            </Link>
          </div>
          <div className="flex flex-1 items-center justify-center px-6 overflow-hidden">
            {children}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-background font-sans text-foreground">
      <div className="mx-auto w-full max-w-[67.5rem] border-x border-border">
        <header className="sticky top-0 z-50 border-b border-border bg-background">
          <div className={`flex h-14 items-center justify-between md:h-20 ${isLanding ? "px-4 md:px-20" : "px-4 md:px-6"}`}>
            <Link href="/" className="flex items-center">
              <LogoFull className="h-9 w-auto" />
            </Link>

            <div className="flex items-center gap-2">
              <nav className="hidden items-center gap-0.5 md:flex">
                <Link
                  href="/data/leaderboards"
                  className={`px-3 py-1 text-sm transition-colors ${
                    location === "/data/leaderboards"
                      ? "text-foreground"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  Data
                </Link>
                {navLinks.map((link) => {
                  const isActive =
                    location === link.href ||
                    location.startsWith(link.href + "/");
                  return (
                    <Link
                      key={link.href}
                      href={link.href}
                      className={`px-3 py-1 text-sm transition-colors ${
                        isActive
                          ? "text-foreground"
                          : "text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      {link.label}
                    </Link>
                  );
                })}
              </nav>

              <div className="hidden h-5 w-px bg-border md:block" />

              <div className="hidden items-center gap-2 md:flex">
                {user ? (
                  <>
                    <span className="hidden text-sm text-muted-foreground sm:inline">{user.name}</span>
                    <Button size="sm" variant="outline" asChild>
                      <Link href="/dashboard">Open workspace</Link>
                    </Button>
                    <button
                      onClick={logout}
                      className="flex size-8 items-center justify-center text-muted-foreground hover:text-foreground transition-colors"
                      title="Sign out"
                    >
                      <LogOut className="h-4 w-4" />
                    </button>
                  </>
                ) : (
                  <>
                    <Button size="sm" variant="outline" asChild>
                      <Link href="/auth">Sign in</Link>
                    </Button>
                    <Button size="sm" asChild>
                      <Link href="/auth">Get started</Link>
                    </Button>
                  </>
                )}
              </div>

              <div className="flex items-center gap-1.5 md:hidden">
                {user ? (
                  <Button size="sm" variant="outline" asChild>
                    <Link href="/dashboard">Workspace</Link>
                  </Button>
                ) : (
                  <Button size="sm" asChild>
                    <Link href="/auth">Get started</Link>
                  </Button>
                )}
                <button
                  onClick={() => setMobileMenuOpen((o) => !o)}
                  className="flex size-8 items-center justify-center text-muted-foreground hover:text-foreground transition-colors"
                  aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
                >
                  {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
                </button>
              </div>
            </div>
          </div>

          {mobileMenuOpen && (
            <div className="border-t border-border bg-background md:hidden">
              <nav className="flex flex-col">
                <Link
                  href="/data/leaderboards"
                  className={`border-b border-border/40 px-5 py-3.5 text-sm transition-colors ${
                    location === "/data/leaderboards"
                      ? "font-medium text-foreground"
                      : "text-muted-foreground"
                  }`}
                >
                  Data
                </Link>
                {navLinks.map((link) => {
                  const isActive =
                    location === link.href ||
                    location.startsWith(link.href + "/");
                  return (
                    <Link
                      key={link.href}
                      href={link.href}
                      className={`border-b border-border/40 px-5 py-3.5 text-sm transition-colors ${
                        isActive ? "font-medium text-foreground" : "text-muted-foreground"
                      }`}
                    >
                      {link.label}
                    </Link>
                  );
                })}
              </nav>
              {user ? (
                <div className="flex flex-col gap-3 px-5 py-4">
                  <span className="text-sm text-muted-foreground">{user.name}</span>
                  <button
                    onClick={() => { logout(); setMobileMenuOpen(false); }}
                    className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors"
                  >
                    <LogOut className="h-4 w-4" />
                    Sign out
                  </button>
                </div>
              ) : (
                <div className="px-5 py-4">
                  <Button variant="outline" size="sm" className="w-full" asChild>
                    <Link href="/auth">Sign in</Link>
                  </Button>
                </div>
              )}
            </div>
          )}
        </header>

        <main className="flex flex-1 flex-col">{children}</main>
      </div>
    </div>
  );
}
