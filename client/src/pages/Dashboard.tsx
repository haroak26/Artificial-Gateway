import { useState } from "react";
import {
  Eye,
  EyeOff,
  Copy,
  RefreshCw,
  Activity,
  DollarSign,
  Database,
  ArrowUpRight,
} from "lucide-react";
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

const logs = [
  { id: "req_1a2b3c", time: "2 mins ago", model: "anthropic/claude-3-5-sonnet", tokens: 1450, cost: "$0.0045", status: 200, latency: "840ms" },
  { id: "req_4d5e6f", time: "15 mins ago", model: "openai/gpt-4o", tokens: 820, cost: "$0.0123", status: 200, latency: "1.2s" },
  { id: "req_7g8h9i", time: "1 hour ago", model: "google/gemini-2.5-pro", tokens: 4200, cost: "$0.0441", status: 200, latency: "2.1s" },
  { id: "req_0j1k2l", time: "2 hours ago", model: "openai/gpt-4o-mini", tokens: 150, cost: "$0.0001", status: 429, latency: "120ms" },
  { id: "req_3m4n5o", time: "5 hours ago", model: "deepseek/deepseek-v3", tokens: 8900, cost: "$0.0025", status: 200, latency: "3.5s" },
];

export default function Dashboard() {
  const [showKey, setShowKey] = useState(false);
  const apiKey = "sk-ag-9f8e7d6c5b4a3f2e1d0c";

  return (
    <div className="flex-1">
      <PageHeader
        title="Dashboard"
        subtitle="Default Organization &middot; Pro Plan"
      />

      <Section size="tight">
        <Container className="space-y-5">
          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            <Stat
              icon={<Activity className="h-3.5 w-3.5" />}
              label="Requests (30d)"
              value="142,593"
            />
            <Stat
              icon={<Database className="h-3.5 w-3.5" />}
              label="Tokens (30d)"
              value="48.2M"
            />
            <Stat
              icon={<DollarSign className="h-3.5 w-3.5" />}
              label="Est. Cost (30d)"
              value="$342.50"
            />
          </div>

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
                    {showKey
                      ? apiKey
                      : "••••••••••••••••••••••••••••••••"}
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
                  >
                    <Copy className="h-3.5 w-3.5" />
                  </button>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  className="shrink-0 gap-1.5"
                >
                  <RefreshCw className="h-3.5 w-3.5" /> Roll Key
                </Button>
              </div>
            </PanelBody>
          </Panel>

          <Panel>
            <PanelHeader>
              <PanelTitle>Recent Requests</PanelTitle>
              <Button variant="outline" size="sm" className="gap-1">
                View All
                <ArrowUpRight className="h-3 w-3" />
              </Button>
            </PanelHeader>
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
                  {logs.map((log) => (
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
                        {log.time}
                      </td>
                      <td className="px-5 py-3">{log.model}</td>
                      <td className="px-5 py-3 text-muted-foreground">
                        {log.tokens.toLocaleString()}
                      </td>
                      <td className="px-5 py-3 text-muted-foreground">
                        {log.cost}
                      </td>
                      <td className="px-5 py-3 text-muted-foreground">
                        {log.latency}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Panel>
        </Container>
      </Section>
    </div>
  );
}
