import { useState } from "react";
import { motion } from "framer-motion";
import { Link } from "wouter";
import { ArrowUpRight, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { TextInput } from "@/components/text-input";
import { ThemeToggle } from "@/components/theme-toggle";
import { Section } from "@/components/system/section";
import { SectionHeading } from "@/components/system/section-heading";
import {
  Accordion, AccordionContent, AccordionItem, AccordionTrigger,
} from "@/components/ui/accordion";
const BRANDS = [
  { name: "OpenAI", src: "https://cdn.brandfetch.io/idR3duQxYl/theme/dark/logo.svg?c=1bxid64Mup7aczewSAYMX&t=1741166761458" },
  { name: "Anthropic", src: "https://cdn.brandfetch.io/idmJWF3N06/theme/dark/logo.svg?c=1bxid64Mup7aczewSAYMX&t=1721803183485" },
  { name: "Claude", src: "https://cdn.brandfetch.io/idW5s392j1/theme/dark/logo.svg?c=1bxid64Mup7aczewSAYMX&t=1738315809101" },
  { name: "ElevenLabs", src: "https://cdn.brandfetch.io/idl_sWY35e/w/1988/h/257/theme/dark/logo.png?c=1bxid64Mup7aczewSAYMX&t=1741336812856" },
  { name: "Google", src: "https://cdn.brandfetch.io/id6O2oGzv-/theme/dark/logo.svg?c=1bxid64Mup7aczewSAYMX&t=1731911497387" },
  { name: "DeepMind", src: "https://cdn.brandfetch.io/idg6HTgaLd/theme/dark/logo.svg?c=1bxid64Mup7aczewSAYMX&t=1772333227255" },
  { name: "DeepSeek", src: "https://cdn.brandfetch.io/idC_7w82en/theme/dark/logo.svg?c=1bxid64Mup7aczewSAYMX&t=1766410489022" },
  { name: "Mistral", src: "https://cdn.brandfetch.io/idtiX4Hc7r/theme/dark/logo.svg?c=1bxid64Mup7aczewSAYMX&t=1750938652363" },
  { name: "Liquid AI", src: "https://cdn.brandfetch.io/idPsqoipfQ/theme/dark/logo.svg?c=1bxid64Mup7aczewSAYMX&t=1774489215888" },
  { name: "xAI", src: "https://cdn.brandfetch.io/iddjpnb3_W/theme/dark/logo.svg?c=1bxid64Mup7aczewSAYMX&t=1739946163827" },
  { name: "z.ai", src: "https://cdn.brandfetch.io/id2SThvT37/theme/dark/logo.svg?c=1bxid64Mup7aczewSAYMX&t=1782073866642" },
  { name: "MiniMax", src: "https://cdn.brandfetch.io/idml4symqn/w/560/h/129/theme/dark/logo.webp?c=1bxid64Mup7aczewSAYMX&t=1751354677087" },
];

function BrandLogo({ src, name }: { src: string; name: string }) {
  const [failed, setFailed] = useState(false);
  if (failed) return null;
  return (
    <div className="flex items-center justify-center w-44 h-16 shrink-0">
      <img
        src={src}
        alt={name}
        className="max-h-12 w-auto max-w-36 object-contain"
        onError={() => setFailed(true)}
      />
    </div>
  );
}


function BrandLogos() {
  return (
    <div className="relative overflow-hidden w-full">
      <div className="flex animate-marquee" style={{ width: "max-content" }}>
        <div className="flex gap-8 shrink-0">
          {BRANDS.map((b, i) => (
            <BrandLogo key={`${b.name}-${i}`} src={b.src} name={b.name} />
          ))}
        </div>
        <div className="flex gap-8 shrink-0">
          {BRANDS.map((b, i) => (
            <BrandLogo key={`${b.name}-${i}-dup`} src={b.src} name={b.name} />
          ))}
        </div>
      </div>
    </div>
  );
}

const features = [
  { label: "Unified API", desc: "One schema for every major model provider. Swap providers by changing a single string." },
  { label: "Latency Routing", desc: "Routes to the fastest available instance based on real-time endpoint telemetry." },
  { label: "Cost Control", desc: "Set hard limits per project. Automatic fallback to cheaper models." },
  { label: "OpenAI Compatible", desc: "Drop-in replacement for the OpenAI SDK. Change the base URL and API key." },
  { label: "10+ Providers", desc: "Anthropic, OpenAI, Google, DeepSeek, Mistral, xAI, Qwen. One endpoint." },
  { label: "Enterprise Grade", desc: "SSO, audit logs, rate limiting, and custom SLAs for teams at scale." },
  { label: "Any Model", desc: "Available as a self-hosted gateway, cloud API, and desktop app." },
];

const faqItems = [
  { q: "What is Artificial Gateway?", a: "Artificial Gateway is an API gateway that provides a single unified endpoint for every major LLM provider. One integration gives you access to Anthropic, OpenAI, Google, DeepSeek, Mistral, xAI, and more." },
  { q: "How do I use Artificial Gateway?", a: "Just change the base URL and API key in your existing OpenAI SDK client. We handle translation, formatting, retries, and routing to the fastest available provider." },
  { q: "Do I need extra AI subscriptions?", a: "No. Artificial Gateway works with your existing provider accounts and API keys. You can also use our managed plans for consolidated billing." },
  { q: "Can I use my existing subscriptions?", a: "Yes. Bring your own API keys from any supported provider. We route requests through your accounts." },
  { q: "Can I only use the cloud gateway?", a: "No. You can self-host the gateway on your own infrastructure, or use our managed cloud for zero setup." },
  { q: "How much does it cost?", a: "The Free plan includes a 5% routing fee with no monthly charge. The Max plan is $5/month with no routing fees. Enterprise plans are custom-priced." },
  { q: "What about data and privacy?", a: "Artificial Gateway does not store your prompts or responses. All data passes through in memory and is forwarded to the provider. Self-host for complete data control." },
  { q: "Can I self-host Artificial Gateway?", a: "Yes. You can self-host the gateway and manage everything on your own infrastructure, or use our managed cloud for zero setup." },
];

const modelProviders = [
  "Anthropic", "OpenAI", "Google", "DeepSeek", "Mistral", "xAI", "Qwen",
];

export default function Home() {
  return (
    <>
      {/* Hero */}
      <section className="relative overflow-hidden px-6 md:px-20 py-20 md:py-24">
        <div className="pointer-events-none absolute inset-0 -z-10">
          <div className="absolute -top-40 right-0 h-[500px] w-[500px] rounded-full bg-brand/5 blur-3xl" />
          <div className="absolute -bottom-40 -left-20 h-[400px] w-[400px] rounded-full bg-brand/5 blur-3xl" />
        </div>
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, ease: "easeOut" }}
            className="relative"
          >
            <div className="mb-6 inline-flex items-center gap-1.5 font-mono text-[11px] font-medium uppercase tracking-[0.12em] text-muted-foreground">
              <span className="size-1.5 bg-brand" aria-hidden />
              <span className="bg-brand/10 px-1.5 py-0.5 text-[10px] font-semibold text-brand">New</span>
              Cloud API available in beta.
            </div>
            <h1 className="mb-3 text-[36px] font-bold leading-tight tracking-tighter md:text-[42px] text-foreground">
              The AI gateway your stack deserves.
            </h1>
            <p className="mb-8 max-w-2xl text-[15px] leading-[180%] text-muted-foreground">
              One unified API for every major LLM provider. Swap models by changing a single string — no SDK changes, no vendor lock-in.
            </p>
            <div className="flex flex-col gap-3 sm:flex-row">
              <Button asChild size="lg" className="bg-brand text-brand-foreground hover:bg-brand/90">
                <Link href="/auth?mode=signup">Get Started<ArrowUpRight className="h-4 w-4" /></Link>
              </Button>
              <Button asChild variant="outline" size="lg">
                <Link href="/docs">Read the Docs</Link>
              </Button>
            </div>
          </motion.div>
      </section>

      {/* Company logos */}
      <section className="border-t border-border px-6 md:px-20 py-14 md:py-18">
        <div className="mx-auto max-w-5xl">
          <p className="text-center text-[11px] font-mono uppercase tracking-[0.14em] text-muted-foreground/50 mb-10">
            Serving models from every major provider
          </p>
          <div className="flex flex-wrap items-center justify-center gap-x-12 gap-y-8">
            <BrandLogos />
          </div>
        </div>
      </section>

      {/* Video / Demo */}
      <section className="border-t border-border px-6 md:px-20 py-12 md:py-16">
        <div className="aspect-video w-full border border-border bg-card flex items-center justify-center">
          <div className="text-center">
            <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-muted-foreground">Demo Video</p>
            <p className="mt-2 text-sm text-muted-foreground">Gateway dashboard preview</p>
          </div>
        </div>
      </section>

      {/* What is Artificial Gateway? */}
      <section className="border-t border-border px-6 md:px-20 py-16 md:py-20">
        <div className="mx-auto max-w-5xl">
          <div className="mb-10">
            <h3 className="text-base font-bold tracking-tight">What is Artificial Gateway?</h3>
            <p className="mt-3 max-w-2xl text-[15px] leading-[200%] text-muted-foreground">
              Artificial Gateway is an API gateway that provides a single unified endpoint for every major LLM provider. One integration, every model.
            </p>
          </div>
          <ul className="space-y-4">
            {features.map((feature, i) => (
              <li key={i} className="flex items-start gap-3 text-[15px] leading-[200%]">
                <span className="mt-0 shrink-0 text-muted-foreground font-mono text-xs">[*]</span>
                <div>
                  <strong className="font-semibold text-foreground">{feature.label}</strong>
                  <span className="text-muted-foreground"> — {feature.desc}</span>
                </div>
              </li>
            ))}
          </ul>
          <div className="mt-8">
            <Button asChild variant="outline" size="sm">
              <Link href="/docs">Read docs<ChevronRight className="h-3.5 w-3.5" /></Link>
            </Button>
          </div>
        </div>
      </section>

      {/* How it Works */}
      <Section divider="top" size="default" className="px-6 md:px-20">
        <div className="mx-auto max-w-5xl">
          <SectionHeading
            eyebrow="Integration"
            title="Go live in three steps"
            subtitle="Connect your provider, make a single API call, and scale infinitely."
          />
          <div className="mt-12 grid gap-8 md:grid-cols-3">
            {[
              { step: "01", title: "Connect", desc: "Bring your own API key from any supported provider. No extra subscriptions needed." },
              { step: "02", title: "Integrate", desc: "Change the base URL and API key in your existing OpenAI SDK client. That is it." },
              { step: "03", title: "Scale", desc: "Automatic routing to the fastest provider with hard cost limits per project." },
            ].map((item, i) => (
              <div key={i} className="relative flex flex-col items-start gap-3">
                <span className="flex size-8 items-center justify-center border border-border bg-card text-xs font-mono font-medium">
                  {item.step}
                </span>
                <div>
                  <h4 className="text-sm font-semibold">{item.title}</h4>
                  <p className="mt-1 text-sm text-muted-foreground leading-relaxed">{item.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </Section>

      {/* Capabilities */}
      <Section divider="top" size="default" className="px-6 md:px-20">
        <div className="mx-auto max-w-5xl">
          <SectionHeading
            eyebrow="Capabilities"
            title="Built for production"
            subtitle="Performance, reliability, and security out of the box."
          />
          <div className="mt-10 grid gap-4 md:grid-cols-2">
            <div className="border border-border bg-card p-6 md:row-span-2 flex flex-col justify-between">
              <div>
                <span className="font-mono text-[10px] font-medium uppercase tracking-[0.1em] text-muted-foreground">Performance</span>
                <h4 className="mt-2 text-lg font-bold tracking-tight">Sub-10ms routing</h4>
                <p className="mt-1 text-sm text-muted-foreground leading-relaxed">
                  Real-time telemetry across all endpoints routes each request to the fastest available instance.
                </p>
              </div>
              <div className="mt-8 font-mono text-3xl font-bold tracking-tight">10ms</div>
            </div>
            <div className="border border-border bg-card p-5 flex flex-col justify-between">
              <span className="font-mono text-[10px] font-medium uppercase tracking-[0.1em] text-muted-foreground">Coverage</span>
              <div>
                <div className="font-mono text-2xl font-semibold">15+</div>
                <div className="text-xs text-muted-foreground">Model providers</div>
              </div>
            </div>
            <div className="border border-border bg-card p-5 flex flex-col justify-between">
              <span className="font-mono text-[10px] font-medium uppercase tracking-[0.1em] text-muted-foreground">Reliability</span>
              <div>
                <div className="font-mono text-2xl font-semibold">99.9%</div>
                <div className="text-xs text-muted-foreground">Uptime guarantee</div>
              </div>
            </div>
            <div className="border border-border bg-card p-5 flex items-center justify-between md:col-span-2">
              <div>
                <span className="font-mono text-[10px] font-medium uppercase tracking-[0.1em] text-muted-foreground">Security</span>
                <div className="mt-1 text-sm font-medium">No data stored. Self-host available. MIT licensed.</div>
              </div>
              <ArrowUpRight className="h-4 w-4 text-muted-foreground shrink-0" />
            </div>
          </div>
        </div>
      </Section>

      {/* Privacy */}
      <section className="border-t border-border px-6 md:px-20 py-16 md:py-20">
        <div className="mx-auto max-w-2xl">
          <h3 className="text-base font-bold tracking-tight">Built for privacy first</h3>
          <div className="mt-3 flex items-start gap-3 text-[15px] leading-[200%]">
            <span className="mt-0 shrink-0 text-muted-foreground font-mono text-xs">[*]</span>
            <div>
              <p className="text-muted-foreground">
                Artificial Gateway does not store any of your prompts or context data. All requests pass through in memory and are forwarded directly to the provider. Self-host for complete data control.
              </p>
              <p className="mt-2">
                Learn more about <Link href="/docs/enterprise" className="text-brand hover:text-brand/80 transition-colors">privacy</Link>.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="border-t border-border px-6 md:px-20 py-16 md:py-20">
        <div className="mx-auto max-w-3xl">
          <h3 className="text-base font-bold tracking-tight">FAQ</h3>
          <Accordion type="single" collapsible className="mt-6">
            {faqItems.map((item, i) => (
              <AccordionItem key={i} value={`item-${i}`}>
                <AccordionTrigger className="text-[15px] font-medium">
                  {item.q}
                </AccordionTrigger>
                <AccordionContent className="text-[15px] leading-[200%] text-muted-foreground">
                  {item.a}
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </div>
      </section>

      {/* Models / Zen CTA */}
      <section className="border-t border-border px-6 md:px-20 py-16 md:py-20">
          <div className="mx-auto max-w-3xl">
          <strong className="text-base font-bold tracking-tight md:text-lg">
            Access reliable optimized models for every task
          </strong>
          <p className="mt-4 max-w-[90%] text-[15px] leading-[200%] text-muted-foreground">
            Our platform gives you access to a handpicked set of AI models that we have tested and benchmarked specifically for production workloads. No need to worry about inconsistent performance across providers.
          </p>
          <div className="mt-6 flex flex-wrap gap-6">
            {modelProviders.map((name) => (
              <div key={name} className="font-mono text-xs tracking-tight text-muted-foreground/50">{name}</div>
            ))}
          </div>
          <div className="mt-8">
            <Button asChild size="sm">
              <Link href="/models">Browse all models<ArrowUpRight className="h-3.5 w-3.5" /></Link>
            </Button>
          </div>
        </div>
      </section>

      {/* Email Subscription */}
      <section className="border-t border-border px-6 md:px-20 py-16 md:py-20">
        <div className="mx-auto max-w-md text-center">
          <h3 className="text-base font-bold tracking-tight">Be the first to know when we release new features</h3>
          <p className="mt-2 text-[15px] text-muted-foreground">Join the waitlist for early access.</p>
          <form
            onSubmit={(e) => e.preventDefault()}
            className="mt-6 flex gap-2"
          >
            <TextInput
              type="email"
              placeholder="Email address"
              required
              className="flex-1"
            />
            <Button type="submit" size="default">Subscribe</Button>
          </form>
        </div>
      </section>

      {/* Legal Bar */}
      <div className="border-t border-border px-6 md:px-20">
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3 py-4">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <span className="text-xs text-muted-foreground">
              &copy; {new Date().getFullYear()} Artificial Gateway
            </span>
            <Link href="/brand" className="text-xs text-muted-foreground hover:text-foreground transition-colors">Brand</Link>
            <Link href="/legal/privacy" className="text-xs text-muted-foreground hover:text-foreground transition-colors">Privacy</Link>
            <Link href="/legal/terms" className="text-xs text-muted-foreground hover:text-foreground transition-colors">Terms</Link>
          </div>
          <ThemeToggle />
        </div>
      </div>
    </>
  );
}
