import { useState } from "react";
import { Copy, Check, Info, Zap, AlertTriangle } from "lucide-react";
import { Button } from "@/components/button";

export function useCopy(text: string) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };
  return { copy, copied };
}

export function CodeBlock({
  code,
  language = "html",
  filename,
}: {
  code: string;
  language?: string;
  filename?: string;
}) {
  const { copy, copied } = useCopy(code);
  return (
    <div className="overflow-hidden border border-border">
      <div className="flex items-center justify-between border-b border-border px-4 py-2.5">
        <span className="font-mono text-[11px] font-medium text-muted-foreground">
          {filename ?? language}
        </span>
        <Button
          design="ghost"
          size="small"
          onClick={copy}
          className={`h-auto px-2.5 py-1 text-xs font-medium rounded-md gap-1.5 hover:bg-transparent [&>svg]:h-3 [&>svg]:w-3 ${
            copied
              ? "text-brand"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          {copied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
          {copied ? "Copied" : "Copy"}
        </Button>
      </div>
      <pre className="overflow-auto p-4 text-xs leading-6 text-foreground">
        <code>{code}</code>
      </pre>
    </div>
  );
}

type CalloutVariant = "info" | "tip" | "warning";

const calloutConfig: Record<CalloutVariant, { border: string; bg: string; icon: React.ReactNode; label: string }> = {
  info: {
    border: "border-brand/25",
    bg: "bg-brand/5",
    icon: <Info className="h-3.5 w-3.5 text-brand mt-0.5 shrink-0" />,
    label: "Note",
  },
  tip: {
    border: "border-emerald-400/30",
    bg: "bg-emerald-50/60",
    icon: <Zap className="h-3.5 w-3.5 text-emerald-600 mt-0.5 shrink-0" />,
    label: "Tip",
  },
  warning: {
    border: "border-amber-400/30",
    bg: "bg-amber-50/60",
    icon: <AlertTriangle className="h-3.5 w-3.5 text-amber-500 mt-0.5 shrink-0" />,
    label: "Warning",
  },
};

export function Callout({ variant = "info", children }: { variant?: CalloutVariant; children: React.ReactNode }) {
  const c = calloutConfig[variant];
  return (
    <div className={`flex gap-2.5 border ${c.border} ${c.bg} px-3.5 py-3`}>
      {c.icon}
      <div className="text-xs leading-5 text-foreground/80">
        <span className="font-semibold text-foreground">{c.label}: </span>
        {children}
      </div>
    </div>
  );
}

export function StepBadge({ n }: { n: number }) {
  return (
    <div className="flex h-6 w-6 shrink-0 items-center justify-center bg-brand text-[11px] font-bold text-white">
      {n}
    </div>
  );
}

export function IC({ children }: { children: React.ReactNode }) {
  return (
    <code className="bg-muted px-1.5 py-0.5 font-mono text-[11px] border border-border/60 text-foreground">
      {children}
    </code>
  );
}

export type Framework =
  | "html"
  | "react"
  | "nextjs-app"
  | "nextjs-pages"
  | "vue"
  | "nuxt"
  | "sveltekit"
  | "remix"
  | "wordpress";

export const FRAMEWORKS: { id: Framework; label: string }[] = [
  { id: "html", label: "HTML" },
  { id: "react", label: "React / Vite" },
  { id: "nextjs-app", label: "Next.js App" },
  { id: "nextjs-pages", label: "Next.js Pages" },
  { id: "vue", label: "Vue.js" },
  { id: "nuxt", label: "Nuxt.js" },
  { id: "sveltekit", label: "SvelteKit" },
  { id: "remix", label: "Remix" },
  { id: "wordpress", label: "WordPress" },
];

export function getFrameworkSnippet(
  framework: Framework,
  scriptUrl: string,
  key: string,
  domain: string,
): { code: string; language: string; filename: string } {
  switch (framework) {
    case "html":
      return {
        code: `<!-- Paste once inside <head> -->\n<script async src="${scriptUrl}" data-website-id="${key}" data-domain="${domain}"></script>`,
        language: "html",
        filename: "index.html",
      };
    case "react":
      return {
        code: `<!-- Paste once inside <head> of your root HTML -->\n<script async src="${scriptUrl}" data-website-id="${key}" data-domain="${domain}"></script>`,
        language: "html",
        filename: "public/index.html",
      };
    case "nextjs-app":
      return {
        code: `// app/layout.tsx\nimport Script from 'next/script'\n\nexport default function RootLayout({ children }: { children: React.ReactNode }) {\n  return (\n    <html lang="en">\n      <body>\n        {children}\n        <Script\n          async\n          src="${scriptUrl}"\n          data-website-id="${key}"\n          data-domain="${domain}"\n          strategy="afterInteractive"\n        />\n      </body>\n    </html>\n  )\n}`,
        language: "tsx",
        filename: "app/layout.tsx",
      };
    case "nextjs-pages":
      return {
        code: `// pages/_app.tsx\nimport Script from 'next/script'\nimport type { AppProps } from 'next/app'\n\nexport default function App({ Component, pageProps }: AppProps) {\n  return (\n    <>\n      <Script\n        async\n        src="${scriptUrl}"\n        data-website-id="${key}"\n        data-domain="${domain}"\n        strategy="afterInteractive"\n      />\n      <Component {...pageProps} />\n    </>\n  )\n}`,
        language: "tsx",
        filename: "pages/_app.tsx",
      };
    case "vue":
      return {
        code: `<!-- Paste once inside <head> -->\n<script async src="${scriptUrl}" data-website-id="${key}" data-domain="${domain}"></script>`,
        language: "html",
        filename: "index.html",
      };
    case "nuxt":
      return {
        code: `// nuxt.config.ts\nexport default defineNuxtConfig({\n  app: {\n    head: {\n      script: [\n        {\n          src: '${scriptUrl}',\n          'data-website-id': '${key}',\n          'data-domain': '${domain}',\n          async: true,\n          tagPosition: 'head',\n        },\n      ],\n    },\n  },\n})`,
        language: "typescript",
        filename: "nuxt.config.ts",
      };
    case "sveltekit":
      return {
        code: `<!-- src/routes/+layout.svelte -->\n<svelte:head>\n  <script async src="${scriptUrl}" data-website-id="${key}" data-domain="${domain}"></script>\n</svelte:head>`,
        language: "html",
        filename: "src/routes/+layout.svelte",
      };
    case "remix":
      return {
        code: `// app/root.tsx\nimport { Links, Meta, Outlet, Scripts } from '@remix-run/react'\n\nexport default function App() {\n  return (\n    <html lang="en">\n      <head>\n        <Meta />\n        <Links />\n        <script\n          async\n          src="${scriptUrl}"\n          data-website-id="${key}"\n          data-domain="${domain}"\n        />\n      </head>\n      <body>\n        <Outlet />\n        <Scripts />\n      </body>\n    </html>\n  )\n}`,
        language: "tsx",
        filename: "app/root.tsx",
      };
    case "wordpress":
      return {
        code: `<?php\n// functions.php — add to your active theme\nfunction ag_tracking() {\n  echo '<script async src="${scriptUrl}" data-website-id="${key}" data-domain="${domain}"></script>';\n}\nadd_action( 'wp_head', 'ag_tracking' );`,
        language: "php",
        filename: "functions.php",
      };
    default:
      return {
        code: `<script async src="${scriptUrl}" data-website-id="${key}" data-domain="${domain}"></script>`,
        language: "html",
        filename: "index.html",
      };
  }
}

export function FrameworkPicker({
  scriptUrl,
  siteKey,
  domain,
}: {
  scriptUrl: string;
  siteKey: string;
  domain: string;
}) {
  const [fw, setFw] = useState<Framework>("html");
  const { code, language, filename } = getFrameworkSnippet(fw, scriptUrl, siteKey, domain);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-1.5">
        {FRAMEWORKS.map((f) => (
          <Button
            key={f.id}
            design="ghost"
            size="small"
            onClick={() => setFw(f.id)}
            className={`h-auto px-3 py-1.5 text-xs font-medium rounded-md hover:bg-transparent ${
              fw === f.id
                ? "bg-brand text-brand-foreground hover:bg-brand/90"
                : "bg-muted text-muted-foreground hover:bg-muted/70 hover:text-foreground"
            }`}
          >
            {f.label}
          </Button>
        ))}
      </div>
      <CodeBlock code={code} language={language} filename={filename} />
    </div>
  );
}
