import { useState, useMemo } from "react";
import { ArrowUpDown, Trophy, Zap, DollarSign, Layers, Gauge } from "lucide-react";
import { models } from "@/data/models";
import { cn } from "@/lib/utils";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Container,
  Section,
  PageHeader,
  Tag,
  Panel,
} from "@/components/system";
import { AdSlot } from "@/components/ad-slot";

interface LeaderboardEntry {
  rank: number;
  name: string;
  id: string;
  provider: string;
  latency: "fast" | "medium" | "slow";
  inputPrice: number;
  outputPrice: number;
  contextWindow: number;
  score: number;
}

function computeScore(model: typeof models[0]): number {
  const latencyScore = model.latency === "fast" ? 90 : model.latency === "medium" ? 60 : 30;
  const priceScore = Math.max(0, 100 - model.inputPricePerMillion * 2.5);
  const contextScore = Math.min(100, (model.contextWindow / 1000000) * 40);
  return Math.round((latencyScore + priceScore + contextScore) / 3);
}

type SortField = "rank" | "name" | "provider" | "latency" | "inputPrice" | "contextWindow" | "score";

const latencyLabel = { fast: "Fast", medium: "Medium", slow: "Slow" };
const latencySort = { fast: 0, medium: 1, slow: 2 };

export default function Leaderboards() {
  const [sortField, setSortField] = useState<SortField>("score");
  const [sortAsc, setSortAsc] = useState(false);

  const entries = useMemo(() => {
    const available = models
      .filter((m) => m.status !== "unavailable")
      .map((m) => ({
        rank: 0,
        name: m.name,
        id: m.id,
        provider: m.provider,
        latency: m.latency,
        inputPrice: m.inputPricePerMillion,
        outputPrice: m.outputPricePerMillion,
        contextWindow: m.contextWindow,
        score: computeScore(m),
      }));

    available.sort((a, b) => {
      let cmp = 0;
      switch (sortField) {
        case "rank":
        case "score":
          cmp = b.score - a.score;
          break;
        case "name":
          cmp = a.name.localeCompare(b.name);
          break;
        case "provider":
          cmp = a.provider.localeCompare(b.provider);
          break;
        case "latency":
          cmp = latencySort[a.latency] - latencySort[b.latency];
          break;
        case "inputPrice":
          cmp = a.inputPrice - b.inputPrice;
          break;
        case "contextWindow":
          cmp = b.contextWindow - a.contextWindow;
          break;
      }
      return sortAsc ? cmp : -cmp;
    });

    return available.map((entry, i) => ({ ...entry, rank: i + 1 }));
  }, [sortField, sortAsc]);

  const toggleSort = (field: SortField) => {
    if (sortField === field) {
      setSortAsc(!sortAsc);
    } else {
      setSortField(field);
      setSortAsc(false);
    }
  };

  function SortableHead({
    field,
    children,
    className,
  }: {
    field: SortField;
    children: React.ReactNode;
    className?: string;
  }) {
    const active = sortField === field;
    return (
      <TableHead
        className={cn(
          "cursor-pointer select-none transition-colors hover:text-foreground",
          active && "text-foreground",
          className,
        )}
        onClick={() => toggleSort(field)}
      >
        <div className="flex items-center gap-1">
          {children}
          <ArrowUpDown className={cn("h-3 w-3 text-muted-foreground/50", active && "text-foreground")} />
        </div>
      </TableHead>
    );
  }

  return (
    <div className="flex-1">
      <PageHeader
        eyebrow={
          <span className="flex items-center gap-1.5">
            <Trophy className="h-3.5 w-3.5" />
            Benchmark Rankings
          </span>
        }
        title="Leaderboards"
        subtitle="Models ranked by composite score — balancing speed, cost, and context capacity."
      />

      <AdSlot variant="banner" className="mx-6 mt-6 mb-4 md:mx-20" />

      <Section size="tight">
        <Container>
          <Panel>
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <SortableHead field="rank" className="w-12">
                      #
                    </SortableHead>
                    <SortableHead field="name">Model</SortableHead>
                    <SortableHead field="provider">Provider</SortableHead>
                    <SortableHead field="latency">
                      <Zap className="h-3 w-3" />
                      Speed
                    </SortableHead>
                    <SortableHead field="inputPrice">
                      <DollarSign className="h-3 w-3" />
                      Input Price
                    </SortableHead>
                    <SortableHead field="contextWindow">
                      <Layers className="h-3 w-3" />
                      Context
                    </SortableHead>
                    <SortableHead field="score">
                      <Gauge className="h-3 w-3" />
                      Score
                    </SortableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {entries.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={7} className="py-12 text-center text-sm text-muted-foreground">
                        No models available.
                      </TableCell>
                    </TableRow>
                  ) : (
                    entries.map((entry) => (
                      <TableRow key={entry.id}>
                        <TableCell className="font-mono text-xs text-muted-foreground">
                          {entry.rank}
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <span className="font-medium text-sm">{entry.name}</span>
                            <Tag variant="outline" className="text-[10px]">
                              {entry.id}
                            </Tag>
                          </div>
                        </TableCell>
                        <TableCell>
                          <span className="text-sm text-muted-foreground">{entry.provider}</span>
                        </TableCell>
                        <TableCell>
                          <Tag>
                            <span
                              className={`size-1.5 rounded-full ${
                                entry.latency === "fast"
                                  ? "bg-emerald-500"
                                  : entry.latency === "medium"
                                    ? "bg-amber-500"
                                    : "bg-muted-foreground"
                              }`}
                            />
                            {latencyLabel[entry.latency]}
                          </Tag>
                        </TableCell>
                        <TableCell className="font-mono text-xs">
                          <div className="text-muted-foreground">
                            ${entry.inputPrice.toFixed(2)} / M
                          </div>
                        </TableCell>
                        <TableCell className="font-mono text-xs text-muted-foreground">
                          {entry.contextWindow >= 1000000
                            ? `${(entry.contextWindow / 1000000).toFixed(0)}M`
                            : `${(entry.contextWindow / 1000).toFixed(0)}k`}
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <div className="h-1.5 w-16 overflow-hidden rounded-full bg-muted">
                              <div
                                className="h-full rounded-full bg-brand transition-all"
                                style={{ width: `${entry.score}%` }}
                              />
                            </div>
                            <span className="font-mono text-xs font-medium tabular-nums">
                              {entry.score}
                            </span>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          </Panel>

          <div className="mt-4 flex items-start justify-between gap-4">
            <p className="text-xs text-muted-foreground">
              Score is a composite of latency, input price, and context window size.
              Models marked as unavailable are excluded.
            </p>
            <AdSlot variant="micro" className="shrink-0" />
          </div>

          <AdSlot variant="card" className="mt-4" />
        </Container>
      </Section>
    </div>
  );
}
