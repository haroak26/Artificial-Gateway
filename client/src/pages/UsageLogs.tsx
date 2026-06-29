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
} from "@/components/system";

function formatNumber(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
  return n.toLocaleString();
}

export default function UsageLogs() {
  const [days, setDays] = useState(7);
  const { activeWorkspaceId } = useWorkspace();

  const { data: usage } = useQuery<any>({
    queryKey: [`/api/workspaces/${activeWorkspaceId}/usage?days=${days}`],
    enabled: !!activeWorkspaceId,
  });

  return (
    <div className="flex-1">
      <PageHeader
        title="Logs"
        subtitle="Detailed usage statistics and history"
        width="full"
        actions={
          <div className="flex items-center gap-1">
            {([7, 30, 90] as const).map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => setDays(d)}
                className={`h-7 px-2.5 text-xs font-medium rounded-md border transition-colors ${
                  days === d
                    ? "bg-foreground text-background border-foreground"
                    : "bg-background text-muted-foreground hover:text-foreground border-border"
                }`}
              >
                {d}d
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

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            <Panel>
              <PanelHeader>
                <PanelTitle>Requests by Model</PanelTitle>
              </PanelHeader>
              {!usage || usage.requestsByModel?.length === 0 ? (
                <PanelBody>
                  <div className="flex flex-col items-center gap-2 py-8">
                    <Activity className="h-8 w-8 text-muted-foreground/40" />
                    <p className="text-xs text-muted-foreground">No data yet</p>
                  </div>
                </PanelBody>
              ) : (
                <div className="divide-y divide-border">
                  {usage.requestsByModel.map((m: any) => (
                    <div key={m.modelName} className="flex items-center justify-between px-5 py-3">
                      <code className="font-mono text-xs">{m.modelName}</code>
                      <div className="flex items-center gap-4">
                        <span className="text-xs text-muted-foreground">{m.requests.toLocaleString()} req</span>
                        <span className="text-xs text-muted-foreground">{m.tokens.toLocaleString()} tok</span>
                        <span className="font-mono text-xs">${Number(m.cost).toFixed(2)}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Panel>

            <Panel>
              <PanelHeader>
                <PanelTitle>Daily Breakdown</PanelTitle>
              </PanelHeader>
              {!usage || usage.requestsByDay?.length === 0 ? (
                <PanelBody>
                  <div className="flex flex-col items-center gap-2 py-8">
                    <Database className="h-8 w-8 text-muted-foreground/40" />
                    <p className="text-xs text-muted-foreground">No data yet</p>
                  </div>
                </PanelBody>
              ) : (
                <div className="divide-y divide-border">
                  {usage.requestsByDay.map((d: any) => (
                    <div key={d.date} className="flex items-center justify-between px-5 py-3">
                      <span className="text-xs text-muted-foreground">{d.date}</span>
                      <div className="flex items-center gap-4">
                        <span className="text-xs">{d.requests.toLocaleString()} req</span>
                        <span className="text-xs text-muted-foreground">{d.tokens.toLocaleString()} tok</span>
                        <span className="font-mono text-xs">${Number(d.cost).toFixed(2)}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Panel>
          </div>
        </Container>
      </Section>
    </div>
  );
}
