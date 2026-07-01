import { useState, useEffect, useMemo } from "react";
import { useRoute, Link } from "wouter";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowLeft,
  Copy,
  Terminal,
  Globe,
  Hash,
  Clock,
  Gauge,
  Zap,
  BarChart3,
} from "lucide-react";
import { Button } from "@/components/button";
import { cn } from "@/lib/utils";
import { useConfig } from "@/hooks/use-config";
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

interface ApiModel {
  id: number;
  providerId: number;
  providerName: string;
  modelId: string;
  displayName: string;
  description: string;
  contextLength: number;
  pricingPrompt: number;
  pricingCompletion: number;
  isEnabled: boolean;
  isFeatured: boolean;
}

export default function ModelDetail() {
  const [, params] = useRoute("/models/:id");
  const modelId = params?.id;

  const { data: allModels = [] } = useQuery<ApiModel[]>({
    queryKey: ["/api/models"],
  });

  const model = allModels.find((m) => m.modelId === modelId) ?? null;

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
      { t: "str", v: `"${model.modelId}"` },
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

  const { data: config } = useConfig();
  const aaKey = config?.artificialAnalysisKey;

  return (
    <div className="flex-1">
      {!model.isEnabled && (
        <div className="border-b border-border bg-muted/50 px-6 py-2.5 text-center text-xs font-medium text-muted-foreground">
          This model is not currently enabled.
        </div>
      )}
      <PageHeader
        eyebrow={
          <span className="flex items-center gap-2 normal-case tracking-normal">
            <span>{model.providerName}</span>
            <span className="size-1 bg-muted-foreground/40" aria-hidden />
            <Tag variant="outline">{model.modelId}</Tag>
          </span>
        }
        title={model.displayName}
        back={
          <Link
            href="/models"
            className="inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
          >
            <ArrowLeft className="h-4 w-4" /> Back to Models
          </Link>
        }
        actions={
          <Button asChild disabled={!model.isEnabled} size="small" tone="brand">
            <Link href="/home">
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
                      value={`${model.contextLength.toLocaleString()} tokens`}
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
                      ${model.pricingPrompt.toFixed(2)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between pt-4">
                    <span className="text-sm text-muted-foreground">
                      Output (per 1M)
                    </span>
                    <span className="font-mono text-sm font-semibold">
                      ${model.pricingCompletion.toFixed(2)}
                    </span>
                  </div>
                </PanelBody>
              </Panel>

              <Panel>
                <PanelHeader>
                  <PanelTitle>Status</PanelTitle>
                </PanelHeader>
                <PanelBody>
                  <div className="flex items-center gap-2 text-sm font-medium">
                    <Dot tone={model.isEnabled ? "primary" : "muted"} />
                    {model.isEnabled ? "Available" : "Disabled"}
                  </div>
                </PanelBody>
              </Panel>

            </div>
          </div>
        </Container>
      </Section>

      {aaKey && (
        <Section divider="top" size="sm">
          <Container>
            <ArtificialAnalysisPanel modelId={model.modelId} aaKey={aaKey} />
          </Container>
        </Section>
      )}
    </div>
  );
}

interface AAModelEntry {
  id: string;
  name: string;
  slug: string;
}

interface AAModelDetail {
  id: string;
  name: string;
  slug: string;
  model_creator?: { name: string };
  evaluations?: {
    artificial_analysis_intelligence_index?: number;
    artificial_analysis_coding_index?: number;
    artificial_analysis_agentic_index?: number;
    hle?: number;
    gpqa_diamond?: number;
    mmmu_pro?: number | null;
  };
  performance?: {
    median_output_tokens_per_second?: number;
    median_time_to_first_token_seconds?: number;
    median_time_to_first_answer_token_seconds?: number;
  };
  pricing?: {
    price_1m_input_tokens?: number;
    price_1m_output_tokens?: number;
  };
  context_window_tokens?: number;
}

function ArtificialAnalysisPanel({ modelId, aaKey }: { modelId: string; aaKey: string }) {
  const { data: listData } = useQuery<{ data?: AAModelEntry[] }>({
    queryKey: ["artificial-analysis", "models"],
    queryFn: async () => {
      const res = await fetch("https://api.artificialanalysis.ai/v1/models", {
        headers: { Authorization: `Bearer ${aaKey}` },
      });
      if (!res.ok) throw new Error(`AA API error: ${res.status}`);
      return res.json();
    },
    staleTime: 1000 * 60 * 15,
    retry: 1,
  });

  const slug = useMemo(() => {
    const q = modelId.toLowerCase();
    return listData?.data?.find(
      (m) => m.slug?.toLowerCase() === q || m.name?.toLowerCase().includes(q),
    )?.slug ?? null;
  }, [listData, modelId]);

  const { data: detailData, isLoading, error } = useQuery<{ data?: AAModelDetail }>({
    queryKey: ["artificial-analysis", "model", slug],
    queryFn: async () => {
      const res = await fetch(`https://api.artificialanalysis.ai/v1/models/${slug}`, {
        headers: { Authorization: `Bearer ${aaKey}` },
      });
      if (!res.ok) throw new Error(`AA API error: ${res.status}`);
      return res.json();
    },
    staleTime: 1000 * 60 * 15,
    retry: 1,
    enabled: !!slug,
  });

  const model = detailData?.data;

  if (isLoading || (!slug && listData)) {
    return (
      <Panel>
        <PanelHeader>
          <PanelTitle>Benchmarks by Artificial Analysis</PanelTitle>
        </PanelHeader>
        <PanelBody>
          <p className="text-xs text-muted-foreground">Loading stats…</p>
        </PanelBody>
      </Panel>
    );
  }

  if (error || !model) {
    return (
      <Panel>
        <PanelHeader>
          <PanelTitle>Benchmarks by Artificial Analysis</PanelTitle>
        </PanelHeader>
        <PanelBody>
          <p className="text-xs text-muted-foreground">
            {slug ? "Stats unavailable" : "Model not found in Artificial Analysis"}
          </p>
          <AaFooter />
        </PanelBody>
      </Panel>
    );
  }

  return (
    <Panel>
      <PanelHeader>
        <PanelTitle>Benchmarks by Artificial Analysis</PanelTitle>
      </PanelHeader>
      <PanelBody>
        <div className="grid grid-cols-2 gap-x-8 gap-y-4">
          {model.evaluations?.artificial_analysis_intelligence_index != null && (
            <div>
              <div className="text-[10px] font-medium uppercase tracking-[0.08em] text-muted-foreground mb-0.5">
                Intelligence
              </div>
              <span className="font-mono text-lg font-semibold">
                {model.evaluations.artificial_analysis_intelligence_index.toFixed(1)}
              </span>
            </div>
          )}
          {model.evaluations?.artificial_analysis_coding_index != null && (
            <div>
              <div className="text-[10px] font-medium uppercase tracking-[0.08em] text-muted-foreground mb-0.5">
                Coding
              </div>
              <span className="font-mono text-lg font-semibold">
                {model.evaluations.artificial_analysis_coding_index.toFixed(1)}
              </span>
            </div>
          )}
          {model.evaluations?.artificial_analysis_agentic_index != null && (
            <div>
              <div className="text-[10px] font-medium uppercase tracking-[0.08em] text-muted-foreground mb-0.5">
                Agentic
              </div>
              <span className="font-mono text-lg font-semibold">
                {model.evaluations.artificial_analysis_agentic_index.toFixed(1)}
              </span>
            </div>
          )}
          {model.performance?.median_output_tokens_per_second != null && (
            <div>
              <div className="text-[10px] font-medium uppercase tracking-[0.08em] text-muted-foreground mb-0.5">
                Speed
              </div>
              <span className="font-mono text-lg font-semibold">
                {model.performance.median_output_tokens_per_second.toFixed(0)} tok/s
              </span>
            </div>
          )}
        </div>

        {(model.evaluations?.hle != null || model.evaluations?.gpqa_diamond != null) && (
          <div className="mt-5 border-t border-border pt-4">
            <div className="text-[10px] font-medium uppercase tracking-[0.08em] text-muted-foreground mb-3">
              Standard Benchmarks
            </div>
            <div className="grid grid-cols-3 gap-4">
              {model.evaluations.hle != null && (
                <div>
                  <div className="text-[10px] text-muted-foreground mb-0.5">HLE</div>
                  <span className="font-mono text-sm font-medium">
                    {(model.evaluations.hle * 100).toFixed(0)}%
                  </span>
                </div>
              )}
              {model.evaluations.gpqa_diamond != null && (
                <div>
                  <div className="text-[10px] text-muted-foreground mb-0.5">GPQA Diamond</div>
                  <span className="font-mono text-sm font-medium">
                    {(model.evaluations.gpqa_diamond * 100).toFixed(0)}%
                  </span>
                </div>
              )}
              {model.evaluations.mmmu_pro != null && (
                <div>
                  <div className="text-[10px] text-muted-foreground mb-0.5">MMMU-Pro</div>
                  <span className="font-mono text-sm font-medium">
                    {(model.evaluations.mmmu_pro * 100).toFixed(0)}%
                  </span>
                </div>
              )}
            </div>
          </div>
        )}

        <AaFooter />
      </PanelBody>
    </Panel>
  );
}

function AaFooter() {
  return (
    <div className="flex items-center gap-2 pt-4 text-[10px] text-muted-foreground/60">
      <img
        src="https://cdn.brandfetch.io/idal7GNydk/w/400/h/400/theme/dark/icon.jpeg?c=1bxid64Mup7aczewSAYMX&t=1782291533225"
        alt=""
        width={12}
        height={12}
        className="object-contain"
      />
      Powered by Artificial Analysis
    </div>
  );
}
