import { useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { ArrowUpDown, Trophy, Zap, DollarSign, Layers, Gauge } from "lucide-react";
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

interface LeaderboardEntry {
  rank: number;
  name: string;
  id: string;
  provider: string;
  inputPrice: number;
  outputPrice: number;
  contextWindow: number;
  score: number;
}

function computeScore(model: ApiModel): number {
  const priceScore = Math.max(0, 100 - model.pricingPrompt * 2.5);
  const contextScore = Math.min(100, (model.contextLength / 1000000) * 40);
  return Math.round((priceScore + contextScore) / 2);
}

type SortField = "rank" | "name" | "provider" | "inputPrice" | "contextWindow" | "score";

export default function Leaderboards() {
  const [sortField, setSortField] = useState<SortField>("score");
  const [sortAsc, setSortAsc] = useState(false);

  const { data: allModels = [] } = useQuery<ApiModel[]>({
    queryKey: ["/api/models"],
  });

  const entries = useMemo(() => {
    const available = allModels
      .filter((m) => m.isEnabled)
      .map((m) => ({
        rank: 0,
        name: m.displayName,
        id: m.modelId,
        provider: m.providerName,
        inputPrice: m.pricingPrompt,
        outputPrice: m.pricingCompletion,
        contextWindow: m.contextLength,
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
  }, [allModels, sortField, sortAsc]);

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
        subtitle="Models ranked by composite score — balancing cost and context capacity."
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
                      <TableCell colSpan={6} className="py-12 text-center text-sm text-muted-foreground">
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
              Score is a composite of input price and context window size.
            </p>
            <AdSlot variant="micro" className="shrink-0" />
          </div>

          <AdSlot variant="card" className="mt-4" />
        </Container>
      </Section>
    </div>
  );
}
