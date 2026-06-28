import { useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { Search, TrendingUp, ChevronDown } from "lucide-react";
import { TextInput } from "@/components/text-input";
import {
  Container,
  Section,
  PageHeader,
  Panel,
  PanelBody,
  Tag,
} from "@/components/system";

interface BenchmarkRow {
  model: string;
  provider: string | null;
  average: number | null;
  mmlu_pro: number | null;
  gpqa: number | null;
  musr: number | null;
  math: number | null;
  humaneval: number | null;
  ifeval: number | null;
}

const COLUMNS = [
  { key: "average", label: "Average", color: "text-foreground" },
  { key: "mmlu_pro", label: "MMLU-Pro", color: "text-foreground/80" },
  { key: "gpqa", label: "GPQA", color: "text-foreground/80" },
  { key: "musr", label: "MuSR", color: "text-foreground/80" },
  { key: "math", label: "MATH", color: "text-foreground/80" },
  { key: "humaneval", label: "HumanEval", color: "text-foreground/80" },
  { key: "ifeval", label: "IFEval", color: "text-foreground/80" },
] as const;

export default function Benchmarks() {
  const [search, setSearch] = useState("");
  const [sortKey, setSortKey] = useState<string>("average");
  const [sortDir, setSortDir] = useState<"desc" | "asc">("desc");

  const { data = [], isLoading, error } = useQuery<BenchmarkRow[]>({
    queryKey: ["/api/benchmarks"],
    staleTime: 1000 * 60 * 15,
  });

  const rows = useMemo(() => {
    const q = search.toLowerCase();
    return data
      .filter(
        (r) =>
          r.model?.toLowerCase().includes(q) ||
          r.provider?.toLowerCase().includes(q),
      )
      .sort((a, b) => {
        const av = (a as any)[sortKey] ?? 0;
        const bv = (b as any)[sortKey] ?? 0;
        return sortDir === "desc" ? bv - av : av - bv;
      });
  }, [data, search, sortKey, sortDir]);

  function toggleSort(key: string) {
    if (sortKey === key) {
      setSortDir((d) => (d === "desc" ? "asc" : "desc"));
    } else {
      setSortKey(key);
      setSortDir("desc");
    }
  }

  return (
    <div className="flex-1">
      <PageHeader
        eyebrow="Data"
        title="Benchmarks"
        subtitle="Open LLM Leaderboard results — standard benchmark scores for popular models."
      />

      <Section size="tight" className="pt-6">
        <Container>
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
                <p className="text-sm text-muted-foreground">Loading benchmarks…</p>
              </PanelBody>
            </Panel>
          ) : error ? (
            <Panel>
              <PanelBody>
                <p className="text-sm text-muted-foreground">
                  Failed to load benchmark data.
                </p>
              </PanelBody>
            </Panel>
          ) : rows.length === 0 ? (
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
                    {COLUMNS.map((col) => (
                      <th
                        key={col.key}
                        className="py-3 pr-4 last:pr-0 text-right font-mono text-[10px] font-medium uppercase tracking-[0.1em] text-muted-foreground cursor-pointer hover:text-foreground select-none"
                        onClick={() => toggleSort(col.key)}
                      >
                        <span className="inline-flex items-center gap-1">
                          {col.label}
                          {sortKey === col.key && (
                            <ChevronDown
                              className={`h-3 w-3 transition-transform ${
                                sortDir === "asc" ? "rotate-180" : ""
                              }`}
                            />
                          )}
                        </span>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r) => (
                    <tr
                      key={r.model}
                      className="border-b border-border/50 last:border-0"
                    >
                      <td className="py-3 pr-4 font-medium text-foreground">
                        {r.model}
                      </td>
                      <td className="py-3 pr-4 text-muted-foreground">
                        {r.provider ?? "\u2014"}
                      </td>
                      {COLUMNS.map((col, i) => {
                        const val = (r as any)[col.key];
                        const isAvg = col.key === "average";
                        return (
                          <td
                            key={col.key}
                            className={`py-3 pr-4 last:pr-0 text-right font-mono ${
                              isAvg
                                ? "font-semibold text-foreground"
                                : "text-foreground/70"
                            }`}
                          >
                            {val != null ? val.toFixed(1) : "\u2014"}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>

              <div className="mt-6 flex items-center justify-end gap-2 text-[10px] text-muted-foreground/60">
                <TrendingUp className="h-3 w-3" />
                Data from Open LLM Leaderboard (Hugging Face)
              </div>
            </div>
          )}
        </Container>
      </Section>
    </div>
  );
}
