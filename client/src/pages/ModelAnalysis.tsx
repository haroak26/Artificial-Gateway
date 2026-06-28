import { useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { Search, Zap, Clock, Gauge, DollarSign } from "lucide-react";
import { TextInput } from "@/components/text-input";
import { useConfig } from "@/hooks/use-config";
import {
  Container,
  Section,
  PageHeader,
  Panel,
  PanelBody,
} from "@/components/system";

interface AAModelEntry {
  id: string;
  name: string;
  slug: string;
  model_creator?: { name: string };
  evaluations?: {
    artificial_analysis_intelligence_index?: number;
    artificial_analysis_coding_index?: number;
    artificial_analysis_agentic_index?: number;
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
}

export default function ModelAnalysis() {
  const [search, setSearch] = useState("");
  const { data: config, isLoading: configLoading } = useConfig();
  const aaKey = config?.artificialAnalysisKey;

  const { data, isLoading, error } = useQuery<{ data?: AAModelEntry[] }>({
    queryKey: ["artificial-analysis", "models"],
    queryFn: async () => {
      if (!aaKey) throw new Error("No API key");
      const res = await fetch("https://api.artificialanalysis.ai/v1/models", {
        headers: { Authorization: `Bearer ${aaKey}` },
      });
      if (!res.ok) throw new Error(`AA API error: ${res.status}`);
      return res.json();
    },
    staleTime: 1000 * 60 * 15,
    retry: 1,
    enabled: !!aaKey,
  });

  const models = useMemo(() => {
    if (!data?.data) return [];
    const q = search.toLowerCase();
    return data.data.filter(
      (m) =>
        m.name?.toLowerCase().includes(q) ||
        m.slug?.toLowerCase().includes(q) ||
        m.model_creator?.name?.toLowerCase().includes(q),
    );
  }, [data, search]);

  return (
    <div className="flex-1">
      <PageHeader
        eyebrow="Data"
        title="Model Analysis"
        subtitle="Performance benchmarks and analysis powered by Artificial Analysis."
      />

      <Section size="tight" className="pt-6">
        <Container>
          {configLoading ? (
            <Panel>
              <PanelBody>
                <p className="text-sm text-muted-foreground">Loading configuration…</p>
              </PanelBody>
            </Panel>
          ) : !aaKey ? (
            <Panel>
              <PanelBody>
                <p className="text-sm text-muted-foreground">
                  Set <code className="font-mono text-foreground">ARTIFICIAL_ANALYSIS_KEY</code> in your environment to view model analysis.
                </p>
              </PanelBody>
            </Panel>
          ) : (
            <>
              <div className="relative mb-6 w-full md:w-72">
                <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
                <TextInput
                  placeholder="Search models…"
                  className="pl-8"
                  size="sm"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>

              {isLoading ? (
                <Panel>
                  <PanelBody>
                    <p className="text-sm text-muted-foreground">Loading model data…</p>
                  </PanelBody>
                </Panel>
              ) : error ? (
                <Panel>
                  <PanelBody>
                    <p className="text-sm text-muted-foreground">
                      Failed to load data from Artificial Analysis.
                    </p>
                    <AaFooter />
                  </PanelBody>
                </Panel>
              ) : models.length === 0 ? (
                <Panel>
                  <PanelBody>
                    <p className="text-sm text-muted-foreground">No models match your search.</p>
                  </PanelBody>
                </Panel>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse text-sm">
                    <thead>
                      <tr className="border-b border-border">
                        <th className="py-3 pr-4 text-left font-mono text-[10px] font-medium uppercase tracking-[0.1em] text-muted-foreground">
                          Model
                        </th>
                        <th className="py-3 pr-4 text-left font-mono text-[10px] font-medium uppercase tracking-[0.1em] text-muted-foreground">
                          Provider
                        </th>
                        <th className="py-3 pr-4 text-right font-mono text-[10px] font-medium uppercase tracking-[0.1em] text-muted-foreground">
                          <span className="inline-flex items-center gap-1"><Zap className="h-3 w-3" /> Speed</span>
                        </th>
                        <th className="py-3 pr-4 text-right font-mono text-[10px] font-medium uppercase tracking-[0.1em] text-muted-foreground">
                          <span className="inline-flex items-center gap-1"><Clock className="h-3 w-3" /> Latency</span>
                        </th>
                        <th className="py-3 pr-4 text-right font-mono text-[10px] font-medium uppercase tracking-[0.1em] text-muted-foreground">
                          Intelligence
                        </th>
                        <th className="py-3 text-right font-mono text-[10px] font-medium uppercase tracking-[0.1em] text-muted-foreground">
                          <span className="inline-flex items-center gap-1"><DollarSign className="h-3 w-3" /> Input</span>
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {models.map((m) => (
                        <tr key={m.id} className="border-b border-border/50 last:border-0">
                          <td className="py-3 pr-4 font-medium text-foreground">
                            {m.name}
                          </td>
                          <td className="py-3 pr-4 text-muted-foreground">
                            {m.model_creator?.name ?? "\u2014"}
                          </td>
                          <td className="py-3 pr-4 text-right font-mono text-foreground/80">
                            {m.performance?.median_output_tokens_per_second != null
                              ? `${m.performance.median_output_tokens_per_second.toFixed(0)} tok/s`
                              : "\u2014"}
                          </td>
                          <td className="py-3 pr-4 text-right font-mono text-foreground/80">
                            {m.performance?.median_time_to_first_token_seconds != null
                              ? `${(m.performance.median_time_to_first_token_seconds * 1000).toFixed(0)}ms`
                              : "\u2014"}
                          </td>
                          <td className="py-3 pr-4 text-right font-mono text-foreground/80">
                            {m.evaluations?.artificial_analysis_intelligence_index != null
                              ? m.evaluations.artificial_analysis_intelligence_index.toFixed(1)
                              : "\u2014"}
                          </td>
                          <td className="py-3 text-right font-mono text-foreground/80">
                            {m.pricing?.price_1m_input_tokens != null
                              ? `$${m.pricing.price_1m_input_tokens.toFixed(2)}`
                              : "\u2014"}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  <div className="mt-6 flex items-center justify-end gap-2 text-[10px] text-muted-foreground/60">
                    <img
                      src="https://cdn.brandfetch.io/idal7GNydk/w/400/h/400/theme/dark/icon.jpeg?c=1bxid64Mup7aczewSAYMX&t=1782291533225"
                      alt=""
                      width={12}
                      height={12}
                      className="object-contain"
                    />
                    Powered by Artificial Analysis
                  </div>
                </div>
              )}
            </>
          )}
        </Container>
      </Section>
    </div>
  );
}

function AaFooter() {
  return (
    <div className="mt-6 flex items-center gap-2 text-[10px] text-muted-foreground/60">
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
