import { useState, useEffect } from "react";
import {
  Eye,
  EyeOff,
  Copy,
  Check,
  Activity,
  DollarSign,
  Database,
  ArrowUpRight,
  BarChart3,
  Code2,
  Terminal,
  X,
  Sparkles,
  MessageSquare,
} from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { useWorkspace } from "@/contexts/workspace-context";
import { Button } from "@/components/button";
import {
  PageHeader,
  Panel,
  PanelHeader,
  PanelTitle,
  PanelDescription,
  PanelBody,
  Tag,
} from "@/components/system";
import { useLocation } from "wouter";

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
  const [snippetTab, setSnippetTab] = useState<"sdk" | "curl">("sdk");
  const [copiedSnippet, setCopiedSnippet] = useState(false);
  const [dismissedGettingStarted, setDismissedGettingStarted] = useState(false);
  const [, setLocation] = useLocation();
  const freshKey = typeof window !== "undefined" ? sessionStorage.getItem("ag_fresh_key") : null;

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
  const hasFreshKey = !!freshKey;
  const displayableKey = freshKey || firstKey?.keyPrefix || "";
  const apiKeyDisplay = displayableKey ? `${firstKey?.keyPrefix ?? displayableKey.substring(0, 10)}${"•".repeat(20)}` : null;

  useEffect(() => {
    if (usage?.totalRequests && usage.totalRequests > 0) {
      setDismissedGettingStarted(true);
    }
  }, [usage?.totalRequests]);

  const showGettingStarted = !dismissedGettingStarted && usage?.totalRequests === 0 && displayableKey;

  const snippetCode = snippetTab === "sdk"
    ? `import { ArtificialGateway } from "artificial-gateway-sdk";\n\nconst ag = new ArtificialGateway({\n  apiKey: ${JSON.stringify(displayableKey)},\n  baseUrl: ${JSON.stringify(window.location.origin)},\n});\n\nconst reply = await ag.ask("mistral-small-latest", "Hello!");\nconsole.log(reply.choices[0]?.message?.content ?? "No reply");`
    : `curl ${window.location.origin}/v1/chat/completions \\\n  -H "Content-Type: application/json" \\\n  -H "Authorization: Bearer ${displayableKey}" \\\n  -d '{"model":"mistral-small-latest","messages":[{"role":"user","content":"Hello!"}]}'`;

  return (
    <div className="flex-1">
      <PageHeader
        title="Home"
        subtitle={`${activeWorkspace?.name ?? "Workspace"}`}
        width="full"
      />

      <div className="px-6 md:px-10 pb-8 space-y-6">
        {showGettingStarted && (
          <div className="relative rounded-xl border border-border bg-gradient-to-br from-background to-muted/50 p-6">
            <button
              type="button"
              onClick={() => setDismissedGettingStarted(true)}
              className="absolute top-4 right-4 flex size-7 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              <X className="h-4 w-4" />
            </button>
            <div className="flex items-center gap-3 mb-4">
              <div className="flex size-10 items-center justify-center rounded-lg bg-foreground text-background">
                <Sparkles className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-lg font-semibold tracking-tight">Your gateway is ready</h2>
                <p className="text-sm text-muted-foreground">Make your first API call in 10 seconds</p>
              </div>
            </div>
            <div className="rounded-lg border border-border overflow-hidden">
              <div className="flex border-b border-border">
                <button
                  type="button"
                  onClick={() => setSnippetTab("sdk")}
                  className={`flex items-center gap-1.5 px-4 py-2 text-xs font-medium transition-colors ${
                    snippetTab === "sdk"
                      ? "bg-foreground text-background"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  <Code2 className="h-3.5 w-3.5" />
                  SDK
                </button>
                <button
                  type="button"
                  onClick={() => setSnippetTab("curl")}
                  className={`flex items-center gap-1.5 px-4 py-2 text-xs font-medium transition-colors ${
                    snippetTab === "curl"
                      ? "bg-foreground text-background"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  <Terminal className="h-3.5 w-3.5" />
                  curl
                </button>
              </div>
              <div className="bg-muted/30 p-4">
                <pre className="overflow-x-auto text-xs leading-relaxed font-mono whitespace-pre-wrap">
                  {snippetCode}
                </pre>
                <div className="flex items-center gap-2 mt-3">
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard.writeText(snippetCode);
                      setCopiedSnippet(true);
                      setTimeout(() => setCopiedSnippet(false), 2000);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-md border border-border px-3 py-1.5 text-[11px] font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                  >
                    {copiedSnippet ? <Check className="h-3 w-3 text-green-500" /> : <Copy className="h-3 w-3" />}
                    {copiedSnippet ? "Copied!" : "Copy code"}
                  </button>
                  <Button design="outline" size="xs" className="gap-1" onClick={() => setLocation("/playground")}>
                    <MessageSquare className="h-3 w-3" />
                    Try in Playground
                  </Button>
                </div>
              </div>
            </div>
          </div>
        )}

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
                      {showKey ? displayableKey : apiKeyDisplay}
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
                    onClick={() => navigator.clipboard.writeText(displayableKey)}
                  >
                    <Copy className="h-4 w-4" />
                  </button>
                  <Button design="outline" size="xs" onClick={() => window.location.href = "/api-keys"}>
                    Manage
                  </Button>
                </div>
              </PanelBody>
            </Panel>
          )}
        </div>

        <Panel>
          <PanelHeader className="flex items-center justify-between">
            <PanelTitle>Recent Requests</PanelTitle>
            <Button design="outline" size="xs" className="gap-1" onClick={() => window.location.href = "/logs"}>
              View All
              <ArrowUpRight className="h-3 w-3" />
            </Button>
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