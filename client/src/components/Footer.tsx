import { Link } from "wouter";
import { LogoFull } from "@/components/LogoFull";
import { ThemeToggle } from "@/components/theme-toggle";

const productLinks = [
  { href: "/models", label: "Models" },
  { href: "/docs", label: "Docs" },
  { href: "/pricing", label: "Pricing" },
];

const dataLinks = [
  { href: "/data/model-analysis", label: "Model Analysis" },
  { href: "/data/benchmarks", label: "Benchmarks" },
  { href: "/data/leaderboards", label: "Leaderboards" },
];

const legalLinks = [
  { href: "/privacy", label: "Privacy" },
  { href: "/terms", label: "Terms" },
];

export function Footer() {
  return (
    <footer className="border-t border-border">
      <div className="px-6 md:px-20 py-12 md:py-16">
        <div className="flex flex-wrap items-start gap-y-8">
          <div>
            <Link href="/">
              <LogoFull className="h-10 w-auto" />
            </Link>
            <p className="mt-3 ml-4 text-xs text-muted-foreground leading-relaxed max-w-[220px]">
              The unified API gateway for every major LLM provider.
            </p>
          </div>
          <div className="flex flex-wrap gap-x-16 gap-y-8 ml-20">
            <div>
              <span className="font-mono text-[10px] font-medium uppercase tracking-[0.1em] text-muted-foreground">
                Product
              </span>
              <nav className="mt-3 flex flex-col gap-2">
                {productLinks.map((link) => (
                  <Link
                    key={link.href}
                    href={link.href}
                    className="text-xs text-muted-foreground hover:text-foreground transition-colors"
                  >
                    {link.label}
                  </Link>
                ))}
              </nav>
            </div>
            <div>
              <span className="font-mono text-[10px] font-medium uppercase tracking-[0.1em] text-muted-foreground">
                Data
              </span>
              <nav className="mt-3 flex flex-col gap-2">
                {dataLinks.map((link) => (
                  <Link
                    key={link.href}
                    href={link.href}
                    className="text-xs text-muted-foreground hover:text-foreground transition-colors"
                  >
                    {link.label}
                  </Link>
                ))}
              </nav>
            </div>
            <div>
              <span className="font-mono text-[10px] font-medium uppercase tracking-[0.1em] text-muted-foreground">
                Legal
              </span>
              <nav className="mt-3 flex flex-col gap-2">
                {legalLinks.map((link) => (
                  <Link
                    key={link.href}
                    href={link.href}
                    className="text-xs text-muted-foreground hover:text-foreground transition-colors"
                  >
                    {link.label}
                  </Link>
                ))}
              </nav>
            </div>
          </div>
        </div>
        <div className="mt-10 flex flex-wrap items-center justify-between gap-x-4 gap-y-3 border-t border-border pt-6">
          <span className="ml-4 text-xs text-muted-foreground">
            Proudly developed in the United Kingdom &mdash; exclusively EU-hosted
          </span>
          <ThemeToggle />
        </div>
      </div>
    </footer>
  );
}
