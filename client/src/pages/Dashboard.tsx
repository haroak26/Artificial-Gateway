import { useState } from "react";
import {
  Eye,
  EyeOff,
  Copy,
  Activity,
  DollarSign,
  Database,
  ArrowUpRight,
} from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { useWorkspace } from "@/contexts/workspace-context";
import { Button } from "@/components/ui/button";
import {
  Container,
  Section,
  PageHeader,
  Panel,
  PanelHeader,
  PanelTitle,
  PanelDescription,
  PanelBody,
  Stat,
  Tag,
} from "@/components/system";

function formatNumber(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
  return n.toLocaleString();
}

function formatCost(cost: number): string {
  if (cost < 0.01) return `$${cost.toFixed(4)}`;
  return `$${cost.toFixed(2)}`;
}

function formatDuration(ms: number | null): string {
  if (ms === null || ms === undefined) return "-";
  if (ms < 1000) return `${ms}ms`;
  return `${(ms / 1000).toFixed(1)}s`;
}

function timeAgo(date: Date): string {
  const secs = Math.floor((Date.now() - date.getTime()) / 1000);
  if (secs < 60) return `${secs}s ago`;
  if (secs < 3600) return `${Math.floor(secs / 60)}m ago`;
  if (secs < 86400) return `${Math.floor(secs / 3600)}h ago`;
  return `${Math.floor(secs / 86400)}d ago`;
}

export default function Dashboard() {
  const { activeWorkspaceId, activeWorkspace } = useWorkspace();
  const [showKey, setShowKey] = useState(false);

  const { data: usage } = useQuery<any>({
    queryKey: [`/api/workspaces/${activeWorkspaceId}/usage`],
    enabled: !!activeWorkspaceId,
  });

  const { data: keys = [] } = useQuery<any[]>({
    queryKey: [`/api/workspaces/${activeWorkspaceId}/api-keys`],
    enabled: !!activeWorkspaceId,
  });

  const { data: recentLogs = [] } = useQuery<any[]>({
    queryKey: [`/api/workspaces/${activeWorkspaceId}/usage/logs`],
    enabled: !!activeWorkspaceId,
  });

  const firstKey = keys[0];
  const apiKeyDisplay = firstKey ? `${firstKey.keyPrefix}${"•".repeat(20)}` : null;

  return (
    <div className="flex-1">
      <PageHeader
        title="Dashboard"
        subtitle={`${activeWorkspace?.name ?? "Workspace"}${"  \u00b7  "}Pro Plan`}
      />

      <Section size="tight">
        <Container className="space-y-5">
          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            <Stat
              icon={<Activity className="h-3.5 w-3.5" />}
              label="Requests (30d)"
              value={usage ? formatNumber(usage.totalRequests) : "-"}
            />
            <Stat
              icon={<Database className="h-3.5 w-3.5" />}
              label="Tokens (30d)"
              value={usage ? formatNumber(usage.totalTokens) : "-"}
            />
            <Stat
              icon={<DollarSign className="h-3.5 w-3.5" />}
              label="Est. Cost (30d)"
              value={usage ? formatCost(usage.totalCostUsd) : "-"}
            />
          </div>

          {apiKeyDisplay && (
            <Panel>
              <PanelHeader>
                <div>
                  <PanelTitle>API Keys</PanelTitle>
                  <PanelDescription className="mt-0.5">
                    Use this key to authenticate with the Artificial Gateway API.
                  </PanelDescription>
                </div>
              </PanelHeader>
              <PanelBody>
                <div className="flex flex-col gap-2.5 md:flex-row md:items-center">
                  <div className="flex flex-1 overflow-hidden border border-border bg-background">
                    <div className="flex-1 overflow-hidden whitespace-nowrap text-ellipsis px-3 py-2 font-mono text-xs">
                      {showKey ? firstKey.keyPrefix : apiKeyDisplay}
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowKey(!showKey)}
                      className="border-l border-border px-3 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                      title={showKey ? "Hide key" : "Show key"}
                    >
                      {showKey ? (
                        <EyeOff className="h-3.5 w-3.5" />
                      ) : (
                        <Eye className="h-3.5 w-3.5" />
                      )}
                    </button>
                    <button
                      type="button"
                      className="border-l border-border px-3 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                      title="Copy to clipboard"
                      onClick={() => navigator.clipboard.writeText(firstKey.keyPrefix)}
                    >
                      <Copy className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    className="shrink-0 gap-1.5"
                    onClick={() => window.location.href = "/api-keys"}
                  >
                    Manage Keys
                  </Button>
                </div>
              </PanelBody>
            </Panel>
          )}

          <Panel>
            <PanelHeader>
              <PanelTitle>Recent Requests</PanelTitle>
              <Button variant="outline" size="sm" className="gap-1">
                View All
                <ArrowUpRight className="h-3 w-3" />
              </Button>
            </PanelHeader>
            {recentLogs.length === 0 ? (
              <PanelBody>
                <div className="flex flex-col items-center gap-2 py-8">
                  <Activity className="h-8 w-8 text-muted-foreground/40" />
                  <p className="text-xs text-muted-foreground">No requests yet</p>
                </div>
              </PanelBody>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-border font-mono text-[10px] font-medium uppercase tracking-[0.1em] text-muted-foreground">
                      <th className="px-5 py-3 font-medium">Status</th>
                      <th className="px-5 py-3 font-medium">Time</th>
                      <th className="px-5 py-3 font-medium">Model</th>
                      <th className="px-5 py-3 font-medium">Tokens</th>
                      <th className="px-5 py-3 font-medium">Cost</th>
                      <th className="px-5 py-3 font-medium">Latency</th>
                    </tr>
                  </thead>
                  <tbody className="font-mono">
                    {recentLogs.map((log: any) => (
                      <tr
                        key={log.id}
                        className="border-b border-border transition-colors hover:bg-muted/30"
                      >
                        <td className="px-5 py-3">
                          <Tag
                            variant={
                              log.status === 200 ? "default" : "destructive"
                            }
                          >
                            {log.status}
                          </Tag>
                        </td>
                        <td className="px-5 py-3 text-muted-foreground">
                          {timeAgo(new Date(log.createdAt))}
                        </td>
                        <td className="px-5 py-3">{log.modelName}</td>
                        <td className="px-5 py-3 text-muted-foreground">
                          {log.totalTokens.toLocaleString()}
                        </td>
                        <td className="px-5 py-3 text-muted-foreground">
                          {formatCost(log.costUsd)}
                        </td>
                        <td className="px-5 py-3 text-muted-foreground">
                          {formatDuration(log.durationMs)}
                        </td>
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
