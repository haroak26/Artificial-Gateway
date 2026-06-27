import { useRoute, Link } from "wouter";
import { models } from "@/data/models";
import {
  ArrowLeft,
  CheckCircle2,
  Copy,
  Terminal,
  Globe,
  Hash,
  Clock,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Container,
  Section,
  PageHeader,
  Panel,
  PanelHeader,
  PanelTitle,
  PanelBody,
  Tag,
  Dot,
  SpecRow,
  CodeWindow,
  type Token,
} from "@/components/system";

const allCapabilities = [
  "vision",
  "function-calling",
  "streaming",
  "reasoning",
  "audio",
];

const latencyTone = {
  fast: "primary",
  medium: "neutral",
  slow: "muted",
} as const;

export default function ModelDetail() {
  const [, params] = useRoute("/models/:id");
  const modelId = params?.id;
  const model = models.find((m) => m.id === modelId);

  if (!model) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="max-w-sm px-4 text-center">
          <h1 className="mb-2 text-2xl font-bold tracking-tight">
            Model not found
          </h1>
          <p className="mb-8 text-sm text-muted-foreground">
            The model &ldquo;{modelId}&rdquo; does not exist in our registry.
          </p>
          <Button asChild>
            <Link href="/models">View All Models</Link>
          </Button>
        </div>
      </div>
    );
  }

  const curlCode: Token[][] = [
    [
      { t: "kw", v: "curl " },
      { t: "str", v: "https://api.artificialgateway.com/v1/chat/completions" },
      { v: " " },
      { t: "punc", v: "\\" },
    ],
    [
      { v: "  -H " },
      { t: "str", v: '"Authorization: Bearer $ARTIFICIAL_GATEWAY_KEY"' },
      { v: " " },
      { t: "punc", v: "\\" },
    ],
    [
      { v: "  -H " },
      { t: "str", v: '"Content-Type: application/json"' },
      { v: " " },
      { t: "punc", v: "\\" },
    ],
    [{ v: "  -d " }, { t: "punc", v: "'" }, { t: "punc", v: "{" }],
    [
      { v: "    " },
      { t: "kw", v: '"model"' },
      { t: "punc", v: ": " },
      { t: "str", v: `"${model.id}"` },
      { t: "punc", v: "," },
    ],
    [
      { v: "    " },
      { t: "kw", v: '"messages"' },
      { t: "punc", v: ": " },
      { t: "punc", v: "[" },
    ],
    [
      { v: "      " },
      { t: "punc", v: "{ " },
      { t: "kw", v: '"role"' },
      { t: "punc", v: ": " },
      { t: "str", v: '"user"' },
      { t: "punc", v: ", " },
      { t: "kw", v: '"content"' },
      { t: "punc", v: ": " },
      { t: "str", v: '"Hello, how are you?"' },
      { t: "punc", v: " }" },
    ],
    [{ v: "    " }, { t: "punc", v: "]" }],
    [{ v: "  " }, { t: "punc", v: "}" }, { t: "punc", v: "'" }],
  ];

  return (
    <div className="flex-1">
      {model.status === "unavailable" && (
        <div className="border-b border-border bg-muted/50 px-6 py-2.5 text-center text-xs font-medium text-muted-foreground">
          This model is temporarily unavailable and cannot be used.
        </div>
      )}
      <PageHeader
        eyebrow={
          <span className="flex items-center gap-2 normal-case tracking-normal">
            <span>{model.provider}</span>
            <span className="size-1 bg-muted-foreground/40" aria-hidden />
            <Tag variant="outline">{model.id}</Tag>
          </span>
        }
        title={model.name}
        back={
          <Link
            href="/models"
            className="inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
          >
            <ArrowLeft className="h-4 w-4" /> Back to Models
          </Link>
        }
        actions={
          <Button asChild disabled={model.status === "unavailable"}>
            <Link href="/dashboard">
              Use in Playground
              <Terminal className="h-4 w-4" />
            </Link>
          </Button>
        }
      />

      <Section>
        <Container>
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
            <div className="space-y-10 lg:col-span-2">
              <section>
                <h2 className="mb-4 text-xl font-semibold tracking-tight">
                  Overview
                </h2>
                <p className="text-pretty text-base leading-relaxed text-muted-foreground">
                  {model.description}
                </p>
              </section>

              <section>
                <h2 className="mb-5 text-xl font-semibold tracking-tight">
                  Capabilities
                </h2>
                <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
                  {allCapabilities.map((cap) => {
                    const hasCap = model.capabilities.includes(cap);
                    return (
                      <Panel
                        key={cap}
                        className={`flex items-center gap-3 p-4 ${
                          hasCap ? "" : "opacity-40"
                        }`}
                      >
                        {hasCap ? (
                          <CheckCircle2 className="h-4 w-4 shrink-0 text-primary" />
                        ) : (
                          <span className="size-4 shrink-0 border border-muted-foreground/40" />
                        )}
                        <span className="font-mono text-sm capitalize">
                          {cap}
                        </span>
                      </Panel>
                    );
                  })}
                </div>
              </section>

              <section>
                <h2 className="mb-5 text-xl font-semibold tracking-tight">
                  Usage Example
                </h2>
                <CodeWindow
                  title="cURL"
                  icon={<Terminal className="h-3.5 w-3.5" />}
                  action={
                    <button
                      className="text-muted-foreground transition-colors hover:text-foreground"
                      title="Copy"
                      type="button"
                    >
                      <Copy className="h-3.5 w-3.5" />
                    </button>
                  }
                  code={curlCode}
                />
              </section>
            </div>

            <div className="space-y-4">
              <Panel>
                <PanelHeader>
                  <PanelTitle>Specifications</PanelTitle>
                </PanelHeader>
                <PanelBody className="divide-y divide-border">
                  <div className="pb-4">
                    <SpecRow
                      icon={<Globe className="h-4 w-4" />}
                      label="Context Window"
                      value={`${model.contextWindow.toLocaleString()} tokens`}
                    />
                  </div>
                  <div className="py-4">
                    <SpecRow
                      icon={<Hash className="h-4 w-4" />}
                      label="Max Output"
                      value="4,096 tokens"
                    />
                  </div>
                  <div className="pt-4">
                    <SpecRow
                      icon={<Clock className="h-4 w-4" />}
                      label="Training Data"
                      value="Oct 2023"
                    />
                  </div>
                </PanelBody>
              </Panel>

              <Panel>
                <PanelHeader>
                  <PanelTitle>Pricing</PanelTitle>
                </PanelHeader>
                <PanelBody className="divide-y divide-border">
                  <div className="flex items-center justify-between pb-4">
                    <span className="text-sm text-muted-foreground">
                      Input (per 1M)
                    </span>
                    <span className="font-mono text-sm font-semibold">
                      ${model.inputPricePerMillion.toFixed(2)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between pt-4">
                    <span className="text-sm text-muted-foreground">
                      Output (per 1M)
                    </span>
                    <span className="font-mono text-sm font-semibold">
                      ${model.outputPricePerMillion.toFixed(2)}
                    </span>
                  </div>
                </PanelBody>
              </Panel>

              <Panel>
                <PanelHeader>
                  <PanelTitle>Latency</PanelTitle>
                </PanelHeader>
                <PanelBody>
                  <div className="flex items-center gap-2 text-sm font-medium">
                    <Dot tone={latencyTone[model.latency]} />
                    {model.latency.charAt(0).toUpperCase() + model.latency.slice(1)}
                  </div>
                </PanelBody>
              </Panel>
            </div>
          </div>
        </Container>
      </Section>
    </div>
  );
}
