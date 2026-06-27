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
  { q: "What is Artificial Gateway?", a: "Artificial Gateway is an open source API gateway that provides a single unified endpoint for every major LLM provider. One integration gives you access to Anthropic, OpenAI, Google, DeepSeek, Mistral, xAI, and more." },
  { q: "How do I use Artificial Gateway?", a: "Just change the base URL and API key in your existing OpenAI SDK client. We handle translation, formatting, retries, and routing to the fastest available provider." },
  { q: "Do I need extra AI subscriptions?", a: "No. Artificial Gateway works with your existing provider accounts and API keys. You can also use our managed plans for consolidated billing." },
  { q: "Can I use my existing subscriptions?", a: "Yes. Bring your own API keys from any supported provider. We route requests through your accounts." },
  { q: "Can I only use the cloud gateway?", a: "No. You can self-host the open source gateway on your own infrastructure, or use our managed cloud for zero setup." },
  { q: "How much does it cost?", a: "The open source gateway is free. We offer managed cloud plans with consolidated billing, caching, and enterprise features starting at $99/month." },
  { q: "What about data and privacy?", a: "Artificial Gateway does not store your prompts or responses. All data passes through in memory and is forwarded to the provider. Self-host for complete data control." },
  { q: "Is Artificial Gateway open source?", a: "Yes. The core gateway is fully open source under the MIT license. You can self-host or use our managed cloud." },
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
              <Link href="/dashboard" className="text-brand hover:text-brand/80 transition-colors">Get started now</Link>
            </div>
            <h1 className="mb-3 text-[36px] font-bold leading-tight tracking-tighter md:text-[42px] text-foreground">
              The AI gateway your stack deserves.
            </h1>
            <p className="mb-8 max-w-2xl text-[15px] leading-[180%] text-muted-foreground">
              One unified API for every major LLM provider. Swap models by changing a single string — no SDK changes, no vendor lock-in.
            </p>
            <div className="flex flex-col gap-3 sm:flex-row">
              <Button asChild size="lg" className="bg-brand text-brand-foreground hover:bg-brand/90">
                <Link href="/dashboard">Get Started<ArrowUpRight className="h-4 w-4" /></Link>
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
            {/* Anthropic */}
            <svg viewBox="0 0 24 24" className="h-6 w-auto text-muted-foreground/40 hover:text-muted-foreground/70 transition-colors" aria-label="Anthropic">
              <path fill="currentColor" d="M17.3041 3.541h-3.6718l6.696 16.918H24Zm-10.6082 0L0 20.459h3.7442l1.3693-3.5527h7.0052l1.3693 3.5528h3.7442L10.5363 3.5409Zm-.3712 10.2232 2.2914-5.9456 2.2914 5.9456Z"/>
            </svg>

            {/* OpenAI */}
            <svg viewBox="0 0 1180 320" className="h-6 w-auto text-muted-foreground/40 hover:text-muted-foreground/70 transition-colors" aria-label="OpenAI">
              <path fill="currentColor" d="m367.44 153.84c0 52.32 33.6 88.8 80.16 88.8s80.16-36.48 80.16-88.8-33.6-88.8-80.16-88.8-80.16 36.48-80.16 88.8zm129.6 0c0 37.44-20.4 61.68-49.44 61.68s-49.44-24.24-49.44-61.68 20.4-61.68 49.44-61.68 49.44 24.24 49.44 61.68z"/>
              <path fill="currentColor" d="m614.27 242.64c35.28 0 55.44-29.76 55.44-65.52s-20.16-65.52-55.44-65.52c-16.32 0-28.32 6.48-36.24 15.84v-13.44h-28.8v169.2h28.8v-56.4c7.92 9.36 19.92 15.84 36.24 15.84zm-36.96-69.12c0-23.76 13.44-36.72 31.2-36.72 20.88 0 32.16 16.32 32.16 40.32s-11.28 40.32-32.16 40.32c-17.76 0-31.2-13.2-31.2-36.48z"/>
              <path fill="currentColor" d="m747.65 242.64c25.2 0 45.12-13.2 54-35.28l-24.72-9.36c-3.84 12.96-15.12 20.16-29.28 20.16-18.48 0-31.44-13.2-33.6-34.8h88.32v-9.6c0-34.56-19.44-62.16-55.92-62.16s-60 28.56-60 65.52c0 38.88 25.2 65.52 61.2 65.52zm-1.44-106.8c18.24 0 26.88 12 27.12 25.92h-57.84c4.32-17.04 15.84-25.92 30.72-25.92z"/>
              <path fill="currentColor" d="m823.98 240h28.8v-73.92c0-18 13.2-27.6 26.16-27.6 15.84 0 22.08 11.28 22.08 26.88v74.64h28.8v-83.04c0-27.12-15.84-45.36-42.24-45.36-16.32 0-27.6 7.44-34.8 15.84v-13.44h-28.8z"/>
              <path fill="currentColor" d="m1014.17 67.68-65.28 172.32h30.48l14.64-39.36h74.4l14.88 39.36h30.96l-65.28-172.32zm16.8 34.08 27.36 72h-54.24z"/>
              <path fill="currentColor" d="m1163.69 68.18h-30.72v172.32h30.72z"/>
              <path fill="currentColor" d="m297.06 130.97c7.26-21.79 4.76-45.66-6.85-65.48-17.46-30.4-52.56-46.04-86.84-38.68-15.25-17.18-37.16-26.95-60.13-26.81-35.04-.08-66.13 22.48-76.91 55.82-22.51 4.61-41.94 18.7-53.31 38.67-17.59 30.32-13.58 68.54 9.92 94.54-7.26 21.79-4.76 45.66 6.85 65.48 17.46 30.4 52.56 46.04 86.84 38.68 15.24 17.18 37.16 26.95 60.13 26.8 35.06.09 66.16-22.49 76.94-55.86 22.51-4.61 41.94-18.7 53.31-38.67 17.57-30.32 13.55-68.51-9.94-94.51z"/>
            </svg>

            {/* Google */}
            <svg viewBox="0 0 272 92" className="h-6 w-auto text-muted-foreground/40 hover:text-muted-foreground/70 transition-colors" aria-label="Google">
              <path fill="currentColor" d="M115.75 47.18c0 12.77-9.99 22.18-22.25 22.18s-22.25-9.41-22.25-22.18C71.25 34.32 81.24 25 93.5 25s22.25 9.32 22.25 22.18zm-9.74 0c0-7.98-5.79-13.44-12.51-13.44S80.99 39.2 80.99 47.18c0 7.9 5.79 13.44 12.51 13.44s12.51-5.55 12.51-13.44z"/>
              <path fill="currentColor" d="M163.75 47.18c0 12.77-9.99 22.18-22.25 22.18s-22.25-9.41-22.25-22.18c0-12.85 9.99-22.18 22.25-22.18s22.25 9.32 22.25 22.18zm-9.74 0c0-7.98-5.79-13.44-12.51-13.44s-12.51 5.46-12.51 13.44c0 7.9 5.79 13.44 12.51 13.44s12.51-5.55 12.51-13.44z"/>
              <path fill="currentColor" d="M209.75 26.34v39.82c0 16.38-9.66 23.07-21.08 23.07-10.75 0-17.22-7.19-19.66-13.07l8.48-3.53c1.51 3.61 5.21 7.87 11.17 7.87 7.31 0 11.84-4.51 11.84-13v-3.19h-.34c-2.18 2.69-6.38 5.04-11.68 5.04-11.09 0-21.25-9.66-21.25-22.09 0-12.52 10.16-22.26 21.25-22.26 5.29 0 9.49 2.35 11.68 4.96h.34v-3.61h9.25zm-8.56 20.92c0-7.81-5.21-13.52-11.84-13.52-6.72 0-12.35 5.71-12.35 13.52 0 7.73 5.63 13.36 12.35 13.36 6.63 0 11.84-5.63 11.84-13.36z"/>
              <path fill="currentColor" d="M225 3v65h-9.5V3h9.5z"/>
              <path fill="currentColor" d="M262.02 54.48l7.56 5.04c-2.44 3.61-8.32 9.83-18.48 9.83-12.6 0-22.01-9.74-22.01-22.18 0-13.19 9.49-22.18 20.92-22.18 11.51 0 17.14 9.16 18.98 14.11l1.01 2.52-29.65 12.28c2.27 4.45 5.8 6.72 10.75 6.72 4.96 0 8.4-2.44 10.92-6.14zm-23.27-7.98l19.82-8.23c-1.09-2.77-4.37-4.7-8.23-4.7-4.95 0-11.84 4.37-11.59 12.93z"/>
            </svg>

            {/* DeepSeek */}
            <svg viewBox="0 0 24 24" className="h-6 w-auto text-muted-foreground/40 hover:text-muted-foreground/70 transition-colors" aria-label="DeepSeek">
              <path fill="currentColor" d="M23.748 4.651c-.254-.124-.364.113-.512.233-.051.04-.094.09-.137.137-.372.397-.806.657-1.373.626-.829-.046-1.537.214-2.163.848-.133-.782-.575-1.248-1.247-1.548-.352-.155-.708-.311-.955-.65-.172-.24-.219-.509-.305-.774-.055-.16-.11-.323-.293-.35-.2-.031-.278.136-.356.276-.313.572-.434 1.202-.422 1.84.027 1.436.633 2.58 1.838 3.393.137.094.172.187.129.323-.082.28-.18.553-.266.833-.055.179-.137.218-.328.14a5.5 5.5 0 0 1-1.737-1.179c-.857-.828-1.631-1.743-2.597-2.46a12 12 0 0 0-.689-.47c-.985-.957.13-1.743.387-1.836.27-.098.094-.433-.778-.428-.872.003-1.67.295-2.687.685a3 3 0 0 1-.465.136 9.6 9.6 0 0 0-2.883-.101c-1.885.21-3.39 1.1-4.497 2.622C.082 8.776-.231 10.854.152 13.02c.403 2.284 1.568 4.175 3.36 5.653 1.857 1.533 3.997 2.284 6.438 2.14 1.482-.085 3.132-.284 4.994-1.86.47.234.962.328 1.78.398.629.058 1.235-.031 1.705-.129.735-.155.684-.836.418-.961-2.155-1.004-1.682-.595-2.112-.926 1.095-1.295 2.768-3.598 3.284-6.733.05-.346.115-.834.108-1.114-.004-.171.035-.238.23-.257a4.2 4.2 0 0 0 1.545-.475c1.397-.763 1.96-2.016 2.093-3.517.02-.23-.004-.467-.247-.588"/>
            </svg>

            {/* Mistral AI */}
            <svg viewBox="0 0 183 183" className="h-6 w-auto text-muted-foreground/40 hover:text-muted-foreground/70 transition-colors" aria-label="Mistral AI">
              <rect x="33" y="33" width="24" height="23" fill="currentColor"/>
              <rect x="33" y="56" width="47" height="24" fill="currentColor"/>
              <rect x="33" y="80" width="118" height="23" fill="currentColor"/>
              <rect x="127" y="103" width="24" height="24" fill="currentColor"/>
              <rect x="80" y="103" width="24" height="24" fill="currentColor"/>
              <rect x="33" y="103" width="24" height="24" fill="currentColor"/>
              <rect x="104" y="127" width="70" height="23" fill="currentColor"/>
              <rect x="10" y="127" width="70" height="23" fill="currentColor"/>
              <rect x="104" y="56" width="47" height="24" fill="currentColor"/>
              <rect x="127" y="33" width="24" height="23" fill="currentColor"/>
            </svg>

            {/* xAI */}
            <svg viewBox="0 0 24 24" className="h-5 w-auto text-muted-foreground/40 hover:text-muted-foreground/70 transition-colors" aria-label="xAI">
              <path fill="currentColor" d="M14.234 10.162 22.977 0h-2.072l-7.591 8.824L7.251 0H.258l9.168 13.343L.258 24H2.33l8.016-9.318L16.749 24h6.993zm-2.837 3.299-.929-1.329L3.076 1.56h3.182l5.965 8.532.929 1.329 7.754 11.09h-3.182z"/>
            </svg>

            {/* Qwen */}
            <svg viewBox="0 0 200 80" className="h-6 w-auto text-muted-foreground/40 hover:text-muted-foreground/70 transition-colors" aria-label="Qwen">
              <text x="0" y="52" fill="currentColor" fontFamily="system-ui, sans-serif" fontSize="52" fontWeight="700" letterSpacing="-1">Qwen</text>
            </svg>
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
              Artificial Gateway is an open source API gateway that provides a single unified endpoint for every major LLM provider. One integration, every model.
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
