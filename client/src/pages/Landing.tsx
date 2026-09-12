import { useState } from "react";
import { motion } from "framer-motion";
import { Link } from "wouter";
import { ArrowUpRight, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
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
  { label: "OpenAI-compatible endpoint", desc: "Keep your SDK, prompts, and tool calls. Just change baseURL to /v1 and swap the key — no rewrites." },
  { label: "Swap models with one string", desc: "Move from gpt-4o to claude-sonnet-4 to deepseek-chat by changing `model`. No new client, no adapter layer." },
  { label: "Bring your own keys", desc: "Use your existing provider accounts. Route through your keys for billing continuity and rate limits." },
  { label: "Latency-based routing", desc: "Real-time telemetry picks the fastest healthy endpoint per request, with automatic retries and fallback." },
  { label: "Guardrails for production", desc: "Per-key budgets, rate limits, caching, and audit logs — built for staging to prod parity." },
  { label: "Full observability", desc: "Every request logged with model, latency, tokens, and cost. Inspect in Usage, Logs, and Analytics." },
  { label: "Self-host when you need to", desc: "Run the same gateway in your VPC with Docker. Same API, complete data control." },
];

const faqItems = [
  { q: "How do I integrate as a developer?", a: "Install your existing OpenAI SDK, set baseURL to our /v1 endpoint, and use an ag_ API key. Chat completions, streaming, tool use, and /v1/models all work the same way." },
  { q: "Do I need new provider subscriptions?", a: "No. Bring your own provider keys from Anthropic, OpenAI, Google, DeepSeek, Mistral, xAI, and others. Or use managed plans for consolidated billing." },
  { q: "How do I swap models?", a: "Change the `model` string in your request. No SDK changes, no vendor-specific clients. Test in /playground, then promote the same string to production." },
  { q: "Does streaming and tool calling work?", a: "Yes. SSE streaming, function/tool calls, and structured output pass through with OpenAI-compatible schemas." },
  { q: "How do fallbacks and retries work?", a: "Configure per-workspace policies for retries, fallback models, timeouts, and cost caps. The gateway routes around failures automatically." },
  { q: "What does it cost?", a: "Free plan includes a 5% routing fee with no monthly charge. Max is $5/month with no routing fees. Enterprise is custom with SSO and SLAs." },
  { q: "What about prompts and data privacy?", a: "We don't store prompts or completions by default. Requests pass through in memory and forward to the provider. Self-host for full VPC isolation." },
  { q: "Can I self-host?", a: "Yes. Self-host with Docker on your own infra, or use our managed cloud for zero setup. Both expose the same OpenAI-compatible API." },
];

const modelProviders = [
  "Anthropic", "OpenAI", "Google", "DeepSeek", "Mistral", "xAI", "Qwen",
];

const quickstartSnippet = `import OpenAI from "openai";

const client = new OpenAI({
  baseURL: "https://api.artificialgateway.com/v1",
  apiKey: process.env.ARTIFICIAL_GATEWAY_KEY, // ag_...
});

const res = await client.chat.completions.create({
  model: "claude-sonnet-4-20250514", // swap to gpt-4o, deepseek-chat, etc.
  messages: [{ role: "user", content: "Hello from the gateway" }],
  stream: true,
});`;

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
            <div className="mb-6 inline-flex items-center gap-1.5 font-sans text-[11px] font-medium uppercase tracking-[0.12em] text-muted-foreground">
              <span className="size-1.5 bg-brand" aria-hidden />
              <span className="bg-brand/10 px-1.5 py-0.5 text-[10px] font-semibold text-brand">For developers</span>
              OpenAI-compatible API — live in beta.
            </div>
            <h1 className="mb-3 text-[36px] font-bold leading-tight tracking-tighter md:text-[42px] text-foreground">
              One API for every LLM. Ship faster.
            </h1>
            <p className="mb-8 max-w-2xl text-[15px] leading-[180%] text-muted-foreground">
              Developers integrate once with an OpenAI-compatible endpoint, then swap models with a single string. Bring your own keys, stream responses, call tools, and get retries, fallbacks, and usage logs out of the box.
            </p>
            <div className="flex flex-col gap-3 sm:flex-row">
              <Button asChild>
                <Link href="/auth?mode=signup">Get an API key<ArrowUpRight className="h-4 w-4" /></Link>
              </Button>
              <Button variant="outline" asChild>
                <Link href="/docs">Read the Docs</Link>
              </Button>
            </div>
          </motion.div>
      </section>

      {/* Quickstart */}
      <section className="border-t border-border px-6 md:px-20 py-12 md:py-16">
        <div className="mx-auto max-w-5xl grid gap-6 md:grid-cols-2 md:items-center">
          <div>
            <h2 className="text-base font-bold tracking-tight">Integrate in minutes, not days</h2>
            <p className="mt-3 max-w-xl text-[15px] leading-[200%] text-muted-foreground">
              Keep your OpenAI SDK and existing code. Change the base URL, set your key, and you are routing to any supported provider.
            </p>
            <div className="mt-6 flex flex-col gap-3 sm:flex-row">
              <Button asChild size="sm">
                <Link href="/playground">Try in Playground<ArrowUpRight className="h-3.5 w-3.5" /></Link>
              </Button>
              <Button variant="outline" asChild size="sm">
                <Link href="/models">Browse models<ChevronRight className="h-3.5 w-3.5" /></Link>
              </Button>
            </div>
          </div>
          <div className="rounded-lg border border-border bg-card overflow-hidden">
            <div className="border-b border-border px-4 py-2 font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
              quickstart.ts
            </div>
            <pre className="overflow-x-auto p-4 font-mono text-[12.5px] leading-relaxed text-foreground">
              <code>{quickstartSnippet}</code>
            </pre>
          </div>
        </div>
      </section>

      {/* Company logos */}
      <section className="border-t border-border px-6 md:px-20 py-14 md:py-18">
        <div className="mx-auto max-w-5xl">
          <p className="text-center text-[11px] font-sans uppercase tracking-[0.14em] text-muted-foreground/50 mb-10">
            Works with the models you already use
          </p>
          <div className="flex flex-wrap items-center justify-center gap-x-12 gap-y-8">
            <BrandLogos />
          </div>
        </div>
      </section>

      {/* Video / Demo */}
      <section className="border-t border-border px-6 md:px-20 py-12 md:py-16">
        <div className="aspect-video w-full rounded-lg border border-border bg-card flex items-center justify-center">
          <div className="text-center">
            <p className="font-sans text-[11px] uppercase tracking-[0.12em] text-muted-foreground">For developers</p>
            <p className="mt-2 text-sm text-muted-foreground">Gateway dashboard, logs, and tracing preview</p>
          </div>
        </div>
      </section>

      {/* What is Artificial Gateway? */}
      <section className="border-t border-border px-6 md:px-20 py-16 md:py-20">
        <div className="mx-auto max-w-5xl">
          <div className="mb-10">
            <h3 className="text-base font-bold tracking-tight">Built for developers shipping LLM features</h3>
            <p className="mt-3 max-w-2xl text-[15px] leading-[200%] text-muted-foreground">
              One OpenAI-compatible endpoint for chat, streaming, tools, and embeddings — with routing, retries, budgets, and observability built in.
            </p>
          </div>
          <ul className="space-y-4">
            {features.map((feature, i) => (
              <li key={i} className="flex items-start gap-3 text-[15px] leading-[200%]">
                <span className="mt-0 shrink-0 text-muted-foreground font-sans text-xs">[*]</span>
                <div>
                  <strong className="font-semibold text-foreground">{feature.label}</strong>
                  <span className="text-muted-foreground"> — {feature.desc}</span>
                </div>
              </li>
            ))}
          </ul>
          <div className="mt-8">
            <Button variant="outline" asChild size="sm">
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
            subtitle="Create a key, point your SDK at /v1, and observe every request."
          />
          <div className="mt-12 grid gap-8 md:grid-cols-3">
            {[
              { step: "01", title: "Create a key", desc: "Generate an ag_ key, add provider keys in /providers. Separate keys for dev, staging, and prod." },
              { step: "02", title: "Point your client", desc: "Set baseURL to /v1 in your OpenAI SDK. Same code for chat, streaming, and tool calls." },
              { step: "03", title: "Ship and observe", desc: "Set budgets and fallbacks, then debug with logs, traces, latency, and cost per request." },
            ].map((item, i) => (
              <div key={i} className="relative flex flex-col items-start gap-3">
                <span className="flex w-8 h-8 items-center justify-center rounded-lg border border-border bg-card text-xs font-sans font-medium">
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
            title="Production defaults developers expect"
            subtitle="Performance, reliability, and security without extra infra."
          />
          <div className="mt-10 grid gap-4 md:grid-cols-2">
            <div className="rounded-lg border border-border bg-card p-6 md:row-span-2 flex flex-col justify-between">
              <div>
                <span className="font-sans text-[10px] font-medium uppercase tracking-[0.1em] text-muted-foreground">Performance</span>
                <h4 className="mt-2 text-lg font-bold tracking-tight">Sub-10ms routing overhead</h4>
                <p className="mt-1 text-sm text-muted-foreground leading-relaxed">
                  Real-time telemetry routes each request to the fastest healthy endpoint, with retries built in.
                </p>
              </div>
              <div className="mt-8 font-sans text-3xl font-bold tracking-tight">10ms</div>
            </div>
            <div className="rounded-lg border border-border bg-card p-5 flex flex-col justify-between">
              <span className="font-sans text-[10px] font-medium uppercase tracking-[0.1em] text-muted-foreground">Compatibility</span>
              <div>
                <div className="font-sans text-2xl font-semibold">OpenAI API</div>
                <div className="text-xs text-muted-foreground">/v1/chat/completions, streaming, tools, /v1/models</div>
              </div>
            </div>
            <div className="rounded-lg border border-border bg-card p-5 flex flex-col justify-between">
              <span className="font-sans text-[10px] font-medium uppercase tracking-[0.1em] text-muted-foreground">Reliability</span>
              <div>
                <div className="font-sans text-2xl font-semibold">99.9%</div>
                <div className="text-xs text-muted-foreground">Uptime target with automatic fallbacks</div>
              </div>
            </div>
            <div className="rounded-lg border border-border bg-card p-5 flex items-center justify-between md:col-span-2">
              <div>
                <span className="font-sans text-[10px] font-medium uppercase tracking-[0.1em] text-muted-foreground">Security</span>
                <div className="mt-1 text-sm font-medium">No prompts stored by default. BYOK, scopes, and self-host available.</div>
              </div>
              <ArrowUpRight className="h-4 w-4 text-muted-foreground shrink-0" />
            </div>
          </div>
        </div>
      </Section>

      {/* Privacy */}
      <section className="border-t border-border px-6 md:px-20 py-16 md:py-20">
        <div className="mx-auto max-w-2xl">
          <h3 className="text-base font-bold tracking-tight">Privacy that passes code review</h3>
          <div className="mt-3 flex items-start gap-3 text-[15px] leading-[200%]">
            <span className="mt-0 shrink-0 text-muted-foreground font-sans text-xs">[*]</span>
            <div>
              <p className="text-muted-foreground">
                Requests pass through in memory and forward directly to the provider. No prompts stored by default, scoped keys per environment, and self-hosting for VPC isolation.
              </p>
              <p className="mt-2">
                Learn more in <Link href="/docs" className="text-brand hover:text-brand/80 transition-colors">docs</Link>.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="border-t border-border px-6 md:px-20 py-16 md:py-20">
        <div className="mx-auto max-w-3xl">
          <h3 className="text-base font-bold tracking-tight">Developer FAQ</h3>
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
            Stop managing provider SDKs
          </strong>
          <p className="mt-4 max-w-[90%] text-[15px] leading-[200%] text-muted-foreground">
            Test in Playground, benchmark in /data/benchmarks, then ship the same model string to production. One integration for every provider your team needs.
          </p>
          <div className="mt-6 flex flex-wrap gap-6">
            {modelProviders.map((name) => (
              <div key={name} className="font-sans text-xs tracking-tight text-muted-foreground/50">{name}</div>
            ))}
          </div>
          <div className="mt-8">
            <Button asChild size="sm">
              <Link href="/models">Browse all models<ArrowUpRight className="h-3.5 w-3.5" /></Link>
            </Button>
          </div>
        </div>
      </section>

    </>
  );
}
