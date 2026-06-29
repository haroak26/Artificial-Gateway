import { useState } from "react";
import { Search, Activity } from "lucide-react";
import { TextInput } from "@/components/text-input";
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
  Tag,
} from "@/components/system";

function timeAgo(date: Date): string {
  const secs = Math.floor((Date.now() - date.getTime()) / 1000);
  if (secs < 60) return `${secs}s ago`;
  if (secs < 3600) return `${Math.floor(secs / 60)}m ago`;
  if (secs < 86400) return `${Math.floor(secs / 3600)}h ago`;
  return `${Math.floor(secs / 86400)}d ago`;
}

export default function Tracking() {
  const { activeWorkspaceId } = useWorkspace();
  const [search, setSearch] = useState("");

  const { data: logs = [] } = useQuery<any[]>({
    queryKey: [`/api/workspaces/${activeWorkspaceId}/usage/logs?limit=50`],
    enabled: !!activeWorkspaceId,
  });

  const filtered = logs.filter(
    (t: any) => t.modelName?.toLowerCase().includes(search.toLowerCase()),
  );

  return (
    <div className="flex-1">
      <PageHeader
        title="Tracking"
        subtitle="Trace individual requests and monitor latency"
        width="full"
      />

      <Section size="tight">
        <Container width="full" className="space-y-5">
          <Panel>
            <PanelHeader>
              <PanelTitle>Request Traces</PanelTitle>
              <div className="relative">
                <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
                <TextInput
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search by model..."
                  className="w-56 pl-8"
                  size="sm"
                />
              </div>
            </PanelHeader>
            {filtered.length === 0 ? (
              <PanelBody>
                <div className="flex flex-col items-center gap-2 py-8">
                  <Activity className="h-8 w-8 text-muted-foreground/40" />
                  <p className="text-xs text-muted-foreground">No request traces yet</p>
                </div>
              </PanelBody>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-border font-mono text-[10px] font-medium uppercase tracking-[0.1em] text-muted-foreground">
                      <th className="px-5 py-3 font-medium">Request ID</th>
                      <th className="px-5 py-3 font-medium">Time</th>
                      <th className="px-5 py-3 font-medium">Model</th>
                      <th className="px-5 py-3 font-medium">Duration</th>
                      <th className="px-5 py-3 font-medium">Tokens</th>
                      <th className="px-5 py-3 font-medium">Cost</th>
                      <th className="px-5 py-3 font-medium">Status</th>
                    </tr>
                  </thead>
                  <tbody className="font-mono">
                    {filtered.map((t: any) => (
                      <tr key={t.id} className="border-b border-border transition-colors hover:bg-muted/30">
                        <td className="px-5 py-3 text-foreground">{t.id.slice(0, 12)}</td>
                        <td className="px-5 py-3 text-muted-foreground">
                          {timeAgo(new Date(t.createdAt))}
                        </td>
                        <td className="px-5 py-3">{t.modelName}</td>
                        <td className="px-5 py-3 text-muted-foreground">
                          {t.durationMs != null ? `${t.durationMs}ms` : "-"}
                        </td>
                        <td className="px-5 py-3 text-muted-foreground">
                          {t.totalTokens?.toLocaleString()}
                        </td>
                        <td className="px-5 py-3 text-muted-foreground">
                          ${Number(t.costUsd || 0).toFixed(4)}
                        </td>
                        <td className="px-5 py-3">
                          <Tag variant={t.status === 200 ? "default" : "destructive"}>
                            {t.status}
                          </Tag>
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
