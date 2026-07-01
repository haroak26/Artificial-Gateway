import { useState } from "react";
import {
  Eye,
  EyeOff,
  Copy,
  Activity,
  DollarSign,
  Database,
  ArrowUpRight,
  BarChart3,
} from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { useWorkspace } from "@/contexts/workspace-context";
import { Button } from "@/components/button";
import { SecondaryButton } from "@/components/secondary-button";
import {
  PageHeader,
  Panel,
  PanelHeader,
  PanelTitle,
  PanelDescription,
  PanelBody,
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

function StatCard({ icon, label, value, trend }: { icon: React.ReactNode; label: string; value: string; trend?: string }) {
  return (
    <div className="rounded-xl border border-border bg-background p-5 flex items-start gap-4">
      <div className="w-10 h-10 rounded-lg bg-muted flex items-center justify-center shrink-0 text-muted-foreground">
        {icon}
      </div>
      <div className="min-w-0">
        <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">{label}</p>
        <p className="text-2xl font-semibold tracking-tight mt-0.5">{value}</p>
        {trend && <p className="text-xs text-muted-foreground mt-1">{trend}</p>}
      </div>
    </div>
  );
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
        title="Home"
        subtitle={`${activeWorkspace?.name ?? "Workspace"}`}
        width="full"
      />

      <div className="px-6 md:px-10 pb-8 space-y-6">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            icon={<Activity className="h-5 w-5" />}
            label="Requests"
            value={usage ? formatNumber(usage.totalRequests) : "-"}
            trend="Last 30 days"
          />
          <StatCard
            icon={<Database className="h-5 w-5" />}
            label="Tokens"
            value={usage ? formatNumber(usage.totalTokens) : "-"}
            trend="Last 30 days"
          />
          <StatCard
            icon={<DollarSign className="h-5 w-5" />}
            label="Est. Cost"
            value={usage ? formatCost(usage.totalCostUsd) : "-"}
            trend="Last 30 days"
          />
          <StatCard
            icon={<BarChart3 className="h-5 w-5" />}
            label="Avg. Latency"
            value={usage ? formatDuration(usage.avgLatencyMs ?? null) : "-"}
            trend="Last 30 days"
          />
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {apiKeyDisplay && (
            <Panel>
              <PanelHeader>
                <div>
                  <PanelTitle>API Key</PanelTitle>
                  <PanelDescription className="mt-0.5">
                    Your primary API key for authentication
                  </PanelDescription>
                </div>
              </PanelHeader>
              <PanelBody>
                <div className="flex items-center gap-2">
                  <div className="flex-1 overflow-hidden rounded-lg border border-border bg-muted/50">
                    <div className="overflow-hidden whitespace-nowrap text-ellipsis px-3 py-2.5 font-mono text-xs">
                      {showKey ? firstKey.keyPrefix : apiKeyDisplay}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowKey(!showKey)}
                    className="flex items-center justify-center w-9 h-9 rounded-lg border border-border text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
                    title={showKey ? "Hide key" : "Show key"}
                  >
                    {showKey ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                  <button
                    type="button"
                    className="flex items-center justify-center w-9 h-9 rounded-lg border border-border text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
                    title="Copy to clipboard"
                    onClick={() => navigator.clipboard.writeText(firstKey.keyPrefix)}
                  >
                    <Copy className="h-4 w-4" />
                  </button>
                  <SecondaryButton size="small" onClick={() => window.location.href = "/api-keys"}>
                    Manage
                  </SecondaryButton>
                </div>
              </PanelBody>
            </Panel>
          )}


        </div>

        <Panel>
          <PanelHeader className="flex items-center justify-between">
            <PanelTitle>Recent Requests</PanelTitle>
            <SecondaryButton size="small" className="gap-1" onClick={() => window.location.href = "/logs"}>
              View All
              <ArrowUpRight className="h-3 w-3" />
            </SecondaryButton>
          </PanelHeader>
          {recentLogs.length === 0 ? (
            <PanelBody>
              <div className="flex flex-col items-center gap-3 py-12">
                <Activity className="h-10 w-10 text-muted-foreground/30" />
                <p className="text-sm text-muted-foreground">No requests yet</p>
                <p className="text-xs text-muted-foreground/60">Start using the API to see requests here</p>
              </div>
            </PanelBody>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-border text-[10px] font-medium uppercase tracking-[0.1em] text-muted-foreground">
                    <th className="px-5 py-3 font-medium">Status</th>
                    <th className="px-5 py-3 font-medium">Time</th>
                    <th className="px-5 py-3 font-medium">Model</th>
                    <th className="px-5 py-3 font-medium">Tokens</th>
                    <th className="px-5 py-3 font-medium">Cost</th>
                    <th className="px-5 py-3 font-medium">Latency</th>
                  </tr>
                </thead>
                <tbody>
                  {recentLogs.map((log: any) => (
                    <tr
                      key={log.id}
                      className="border-b border-border transition-colors hover:bg-muted/30"
                    >
                      <td className="px-5 py-3">
                        <Tag variant={log.status === 200 ? "default" : "destructive"}>
                          {log.status}
                        </Tag>
                      </td>
                      <td className="px-5 py-3 text-muted-foreground">
                        {timeAgo(new Date(log.createdAt))}
                      </td>
                      <td className="px-5 py-3 font-mono">{log.modelName}</td>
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
      </div>
    </div>
  );
}