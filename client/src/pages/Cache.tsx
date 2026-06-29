import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Database, Zap, DollarSign, Activity, Trash2, RotateCw } from "lucide-react";
import { useWorkspace } from "@/contexts/workspace-context";
import {
  Container,
  Section,
  PageHeader,
  Panel,
  PanelHeader,
  PanelTitle,
  PanelBody,
  Stat,
} from "@/components/system";

function formatNumber(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
  return n.toLocaleString();
}

function percent(fraction: number): string {
  return `${(fraction * 100).toFixed(1)}%`;
}

export default function Cache() {
  const { activeWorkspaceId } = useWorkspace();
  const queryClient = useQueryClient();

  const { data: stats, isLoading } = useQuery<any>({
    queryKey: [`/api/workspaces/${activeWorkspaceId}/cache`],
    enabled: !!activeWorkspaceId,
    refetchInterval: 10_000,
  });

  const clearCache = useMutation({
    mutationFn: async (model?: string) => {
      const params = model ? `?model=${encodeURIComponent(model)}` : "";
      await fetch(`/api/workspaces/${activeWorkspaceId}/cache${params}`, { method: "DELETE" });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/workspaces/${activeWorkspaceId}/cache`] });
    },
  });

  const entriesByModel = stats?.entriesByModel ?? [];

  return (
    <div className="flex-1">
      <PageHeader
        title="Semantic Cache"
        subtitle="Response caching by semantic similarity — reduce costs and latency"
        width="full"
        actions={
          <button
            type="button"
            onClick={() => clearCache.mutate(undefined)}
            disabled={clearCache.isPending || !stats?.totalEntries}
            className="inline-flex h-7 items-center gap-1.5 rounded-md border border-border bg-background px-2.5 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground disabled:opacity-40"
          >
            <Trash2 className="h-3 w-3" />
            Clear All
          </button>
        }
      />

      <Section size="tight">
        <Container width="full" className="space-y-5">
          <div className="grid grid-cols-1 gap-3 md:grid-cols-4">
            <Stat
              icon={<Database className="h-3.5 w-3.5" />}
              label="Cache Entries"
              value={isLoading ? "-" : formatNumber(stats?.totalEntries ?? 0)}
            />
            <Stat
              icon={<Zap className="h-3.5 w-3.5" />}
              label="Total Hits"
              value={isLoading ? "-" : formatNumber(stats?.totalHits ?? 0)}
            />
            <Stat
              icon={<Activity className="h-3.5 w-3.5" />}
              label="Hit Rate"
              value={isLoading ? "-" : percent(stats?.hitRate ?? 0)}
            />
            <Stat
              icon={<DollarSign className="h-3.5 w-3.5" />}
              label="Cost Saved"
              value={isLoading ? "-" : "$0.00"}
            />
          </div>

          <Panel>
            <PanelHeader>
              <PanelTitle>Entries by Model</PanelTitle>
              {entriesByModel.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    const model = window.prompt("Model name to clear (leave empty for all):");
                    if (model !== null) clearCache.mutate(model || undefined);
                  }}
                  className="inline-flex h-7 items-center gap-1.5 rounded-md border border-border bg-background px-2.5 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
                >
                  <Trash2 className="h-3 w-3" />
                  Clear Model
                </button>
              )}
            </PanelHeader>
            {entriesByModel.length === 0 ? (
              <PanelBody>
                <div className="flex flex-col items-center gap-2 py-8">
                  <RotateCw className="h-8 w-8 text-muted-foreground/40" />
                  <p className="text-xs text-muted-foreground">No cache entries yet. Send a request with <code className="rounded bg-muted px-1 py-0.5 font-mono text-[11px]">cache: {"{ enabled: true }"}</code> to start caching.</p>
                </div>
              </PanelBody>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-border font-mono text-[10px] font-medium uppercase tracking-[0.1em] text-muted-foreground">
                      <th className="px-5 py-3 font-medium">Model</th>
                      <th className="px-5 py-3 font-medium">Entries</th>
                      <th className="px-5 py-3 font-medium">Hits</th>
                      <th className="px-5 py-3 font-medium">Hit Rate</th>
                      <th className="px-5 py-3 font-medium"></th>
                    </tr>
                  </thead>
                  <tbody className="font-mono">
                    {entriesByModel.map((m: any) => {
                      const hitRate = m.entries > 0 ? m.hits / m.entries : 0;
                      return (
                        <tr key={m.model} className="border-b border-border transition-colors hover:bg-muted/30">
                          <td className="px-5 py-3 text-foreground">{m.model}</td>
                          <td className="px-5 py-3 text-muted-foreground">{formatNumber(m.entries)}</td>
                          <td className="px-5 py-3 text-muted-foreground">{formatNumber(m.hits)}</td>
                          <td className="px-5 py-3">
                            <div className="flex items-center gap-2">
                              <div className="h-1.5 w-16 bg-muted">
                                <div className="h-full bg-foreground/20" style={{ width: `${(hitRate * 100).toFixed(0)}%` }} />
                              </div>
                              <span className="text-muted-foreground">{percent(hitRate)}</span>
                            </div>
                          </td>
                          <td className="px-5 py-3">
                            <button
                              type="button"
                              onClick={() => clearCache.mutate(m.model)}
                              disabled={clearCache.isPending}
                              className="text-muted-foreground hover:text-foreground transition-colors disabled:opacity-40"
                              title="Clear cache for this model"
                            >
                              <Trash2 className="h-3 w-3" />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </Panel>
        </Container>
      </Section>
    </div>
  );
}
