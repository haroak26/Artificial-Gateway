import { Link, useLocation } from "wouter";
import { ReactNode, useState, useEffect } from "react";
import { LogOut, Menu, X } from "lucide-react";
import { Button, IconButton } from "@/components/button";
import { useAuth } from "@/hooks/use-auth";
import {
  Dropdown,
  DropdownTrigger,
  DropdownContent,
  DropdownItem,
  DropdownSeparator,
} from "@/components/dropdown";
import { LogoFull } from "@/components/LogoFull";
import { Footer } from "@/components/Footer";

export function AppLayout({ children }: { children: ReactNode }) {
  const [location, setLocation] = useLocation();
  const { user, logout } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const isAuthPage =
    location === "/login" ||
    location === "/register" ||
    location === "/login/email" ||
    location === "/auth" ||
    location.startsWith("/auth/");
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
      <div className="flex min-h-screen flex-col bg-background font-sans text-foreground">
        <div className="mx-auto flex w-full max-w-[80rem] flex-1 flex-col border-x border-border">
          <div className="flex flex-1 items-center justify-center px-6">
            {children}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-background font-sans text-foreground">
      <div className="mx-auto flex w-full max-w-[80rem] flex-1 flex-col border-x border-border">
        <header className="sticky top-0 z-50 border-b border-border bg-background">
          <div className="flex h-14 items-center justify-between md:h-20 pl-6 md:pl-16 pr-6 md:pr-20">
            <Link href="/" className="flex items-center">
              <LogoFull className="h-12 w-auto" />
            </Link>

            <div className="flex items-center gap-2">
              <nav className="hidden items-center gap-0.5 md:flex">
                <Dropdown>
                  <DropdownTrigger asChild>
                    <Button
                      design="ghost"
                      size="small"
                      type="button"
                      className={`h-auto px-3 py-1 text-sm font-medium rounded-md hover:bg-transparent ${
                        location.startsWith("/data/")
                          ? "text-foreground"
                          : "text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      Data
                    </Button>
                  </DropdownTrigger>
                  <DropdownContent align="start" className="w-48">
                    <DropdownItem
                      selected={location === "/data/model-analysis"}
                      onClick={() => setLocation("/data/model-analysis")}
                    >
                      Model Analysis
                    </DropdownItem>
                    <DropdownItem
                      selected={location === "/data/benchmarks"}
                      onClick={() => setLocation("/data/benchmarks")}
                    >
                      Benchmarks
                    </DropdownItem>
                    <DropdownSeparator />
                    <DropdownItem
                      selected={location === "/data/leaderboards"}
                      onClick={() => setLocation("/data/leaderboards")}
                    >
                      Leaderboards
                    </DropdownItem>
                  </DropdownContent>
                </Dropdown>
                {navLinks.map((link) => {
                  const isActive =
                    location === link.href ||
                    location.startsWith(link.href + "/");
                  return (
                    <Link
                      key={link.href}
                      href={link.href}
                      className={`rounded-md px-3 py-1 text-sm transition-colors ${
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
                    <Button design="outline" asChild size="xs">
                      <Link href="/home">Open workspace</Link>
                    </Button>
                    <IconButton
                      design="ghost"
                      size="small"
                      onClick={logout}
                      title="Sign out"
                      aria-label="Sign out"
                      className="hover:bg-transparent [&>svg]:h-4 [&>svg]:w-4 text-muted-foreground hover:text-foreground"
                    >
                      <LogOut className="h-4 w-4" />
                    </IconButton>
                  </>
                ) : (
                  <>
                    <Button design="outline" asChild>
                      <Link href="/auth?mode=signin">Sign In</Link>
                    </Button>
                    <Button asChild>
                      <Link href="/auth?mode=signup">Get Started</Link>
                    </Button>
                  </>
                )}
              </div>

              <div className="flex items-center gap-1.5 md:hidden">
                {user ? (
                  <Button design="outline" asChild size="xs">
                    <Link href="/home">Workspace</Link>
                  </Button>
                ) : (
                    <Button asChild>
                      <Link href="/auth?mode=signup">Get Started</Link>
                    </Button>
                )}
                <IconButton
                  design="ghost"
                  size="small"
                  onClick={() => setMobileMenuOpen((o) => !o)}
                  aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
                  className="hover:bg-transparent [&>svg]:h-5 [&>svg]:w-5 text-muted-foreground hover:text-foreground"
                >
                  {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
                </IconButton>
              </div>
            </div>
          </div>

          {mobileMenuOpen && (
            <div className="border-t border-border bg-background md:hidden">
              <nav className="flex flex-col">
                <span className="border-b border-border/40 px-5 py-2 text-[10px] font-medium uppercase tracking-[0.1em] text-muted-foreground">
                  Data
                </span>
                <Link
                  href="/data/model-analysis"
                  className={`border-b border-border/40 px-5 py-3 pl-8 text-sm transition-colors ${
                    location === "/data/model-analysis"
                      ? "font-medium text-foreground"
                      : "text-muted-foreground"
                  }`}
                >
                  Model Analysis
                </Link>
                <Link
                  href="/data/benchmarks"
                  className={`border-b border-border/40 px-5 py-3 pl-8 text-sm transition-colors ${
                    location === "/data/benchmarks"
                      ? "font-medium text-foreground"
                      : "text-muted-foreground"
                  }`}
                >
                  Benchmarks
                </Link>
                <Link
                  href="/data/leaderboards"
                  className={`border-b border-border/40 px-5 py-3 pl-8 text-sm transition-colors ${
                    location === "/data/leaderboards"
                      ? "font-medium text-foreground"
                      : "text-muted-foreground"
                  }`}
                >
                  Leaderboards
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
                  <Button
                    design="ghost"
                    size="small"
                    type="button"
                    onClick={() => { logout(); setMobileMenuOpen(false); }}
                    className="h-auto px-0 font-normal text-sm justify-start text-muted-foreground hover:text-foreground hover:bg-transparent [&>svg]:h-4 [&>svg]:w-4"
                  >
                    <LogOut className="h-4 w-4" />
                    Sign out
                  </Button>
                </div>
              ) : (
                <div className="px-5 py-4">
                  <Button design="outline" asChild size="xs" className="w-full">
                    <Link href="/auth?mode=signin">Sign In</Link>
                  </Button>
                </div>
              )}
            </div>
          )}
        </header>

        <main className="flex flex-1 flex-col">{children}</main>
        <Footer />
      </div>
    </div>
  );
}