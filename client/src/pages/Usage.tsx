import { useState } from "react";
import { Activity, Database, DollarSign } from "lucide-react";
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
  Tag,
} from "@/components/system";

function formatNumber(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
  return n.toLocaleString();
}

export default function Usage() {
  const [period, setPeriod] = useState<"7d" | "30d" | "90d">("30d");
  const { activeWorkspaceId } = useWorkspace();

  const days = period === "7d" ? 7 : period === "90d" ? 90 : 30;

  const { data: usage } = useQuery<any>({
    queryKey: [`/api/workspaces/${activeWorkspaceId}/usage?days=${days}`],
    enabled: !!activeWorkspaceId,
  });

  const byModel = usage?.requestsByModel ?? [];

  return (
    <div className="flex-1">
      <PageHeader
        title="Usage"
        subtitle="Detailed usage breakdown by model and time period"
        width="full"
        actions={
          <div className="flex items-center gap-1">
            {(["7d", "30d", "90d"] as const).map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setPeriod(p)}
                className={`h-7 px-2.5 text-xs font-medium rounded-md border transition-colors ${
                  period === p
                    ? "bg-foreground text-background border-foreground"
                    : "bg-background text-muted-foreground hover:text-foreground border-border"
                }`}
              >
                {p}
              </button>
            ))}
          </div>
        }
      />

      <Section size="tight">
        <Container width="full" className="space-y-5">
          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            <Stat icon={<Activity className="h-3.5 w-3.5" />} label="Total Requests" value={usage ? formatNumber(usage.totalRequests) : "-"} />
            <Stat icon={<Database className="h-3.5 w-3.5" />} label="Total Tokens" value={usage ? formatNumber(usage.totalTokens) : "-"} />
            <Stat icon={<DollarSign className="h-3.5 w-3.5" />} label="Total Cost" value={usage ? `$${usage.totalCostUsd.toFixed(2)}` : "-"} />
          </div>

          <Panel>
            <PanelHeader>
              <PanelTitle>Usage by Model</PanelTitle>
            </PanelHeader>
            {byModel.length === 0 ? (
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
                      <th className="px-5 py-3 font-medium">Share</th>
                    </tr>
                  </thead>
                  <tbody className="font-mono">
                    {byModel.map((m: any) => {
                      const share = usage?.totalRequests
                        ? ((m.requests / usage.totalRequests) * 100).toFixed(1)
                        : "0";
                      return (
                        <tr key={m.modelName} className="border-b border-border transition-colors hover:bg-muted/30">
                          <td className="px-5 py-3">{m.modelName}</td>
                          <td className="px-5 py-3 text-muted-foreground">{m.requests.toLocaleString()}</td>
                          <td className="px-5 py-3 text-muted-foreground">{m.tokens.toLocaleString()}</td>
                          <td className="px-5 py-3 text-muted-foreground">${Number(m.cost).toFixed(2)}</td>
                          <td className="px-5 py-3">
                            <div className="flex items-center gap-2">
                              <div className="h-1.5 w-16 bg-muted">
                                <div className="h-full bg-foreground/20" style={{ width: `${share}%` }} />
                              </div>
                              <span className="text-muted-foreground">{share}%</span>
                            </div>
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
