import { Activity, Database, DollarSign, TrendingUp } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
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

export default function Analytics() {
  const { activeWorkspaceId } = useWorkspace();

  const { data: usage } = useQuery<any>({
    queryKey: [`/api/workspaces/${activeWorkspaceId}/usage`],
    enabled: !!activeWorkspaceId,
  });

  const byDay = usage?.requestsByDay ?? [];
  const maxReq = byDay.length > 0 ? Math.max(...byDay.map((d: any) => d.requests)) : 0;
  const avgDaily = byDay.length > 0 ? Math.round(byDay.reduce((s: number, d: any) => s + d.requests, 0) / byDay.length) : 0;

  return (
    <div className="flex-1">
      <PageHeader
        title="Analytics"
        subtitle="Detailed usage trends and performance metrics"
        width="full"
      />

      <Section size="tight">
        <Container width="full" className="space-y-5">
          <div className="grid grid-cols-1 gap-3 md:grid-cols-4">
            <Stat icon={<Activity className="h-3.5 w-3.5" />} label="Total Requests" value={usage ? formatNumber(usage.totalRequests) : "-"} />
            <Stat icon={<Database className="h-3.5 w-3.5" />} label="Total Tokens" value={usage ? formatNumber(usage.totalTokens) : "-"} />
            <Stat icon={<DollarSign className="h-3.5 w-3.5" />} label="Total Cost" value={usage ? `$${usage.totalCostUsd.toFixed(2)}` : "-"} />
            <Stat icon={<TrendingUp className="h-3.5 w-3.5" />} label="Avg. Daily" value={usage ? formatNumber(avgDaily) : "-"} />
          </div>

          <Panel>
            <PanelHeader>
              <PanelTitle>Daily Requests ({byDay.length} days)</PanelTitle>
            </PanelHeader>
            {byDay.length === 0 ? (
              <PanelBody>
                <div className="flex flex-col items-center gap-2 py-8">
                  <TrendingUp className="h-8 w-8 text-muted-foreground/40" />
                  <p className="text-xs text-muted-foreground">No data yet</p>
                </div>
              </PanelBody>
            ) : (
              <PanelBody>
                <div className="space-y-1.5">
                  {byDay.map((d: any) => (
                    <div key={d.date} className="flex items-center gap-3">
                      <span className="w-16 shrink-0 text-xs text-muted-foreground">{d.date}</span>
                      <div className="flex-1">
                        <div
                          className="h-5 bg-foreground/10"
                          style={{ width: `${(d.requests / maxReq) * 100}%` }}
                        />
                      </div>
                      <span className="w-16 shrink-0 text-right text-xs font-mono text-muted-foreground">
                        {d.requests}
                      </span>
                    </div>
                  ))}
                </div>
              </PanelBody>
            )}
          </Panel>

          <Panel>
            <PanelHeader>
              <PanelTitle>Top Models by Usage</PanelTitle>
            </PanelHeader>
            {!usage || usage.requestsByModel?.length === 0 ? (
              <PanelBody>
                <div className="flex flex-col items-center gap-2 py-8">
                  <Database className="h-8 w-8 text-muted-foreground/40" />
                  <p className="text-xs text-muted-foreground">No data yet</p>
                </div>
              </PanelBody>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-border font-mono text-[10px] font-medium uppercase tracking-[0.1em] text-muted-foreground">
                      <th className="px-5 py-3 font-medium">Model</th>
                      <th className="px-5 py-3 font-medium">Requests</th>
                      <th className="px-5 py-3 font-medium">Tokens</th>
                      <th className="px-5 py-3 font-medium">Cost</th>
                    </tr>
                  </thead>
                  <tbody className="font-mono">
                    {usage.requestsByModel.map((m: any) => (
                      <tr key={m.modelName} className="border-b border-border transition-colors hover:bg-muted/30">
                        <td className="px-5 py-3">{m.modelName}</td>
                        <td className="px-5 py-3 text-muted-foreground">{m.requests.toLocaleString()}</td>
                        <td className="px-5 py-3 text-muted-foreground">{m.tokens.toLocaleString()}</td>
                        <td className="px-5 py-3 text-muted-foreground">${Number(m.cost).toFixed(2)}</td>
                      </tr>
                    ))}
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
