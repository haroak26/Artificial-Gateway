import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useWorkspace } from "@/contexts/workspace-context";
import { useToast } from "@/hooks/use-toast";
import { AlertTriangle, CheckCircle, Loader2, RefreshCw } from "lucide-react";
import { apiUrl } from "@/lib/utils";
import {
  Container, Section, PageHeader, Panel, PanelHeader, PanelTitle, PanelDescription, PanelBody, Tag,
} from "@/components/system";
import { Button } from "@/components/ui/button";

const severityColors: Record<string, string> = {
  critical: "bg-red-100 text-red-800 border-red-200",
  high: "bg-orange-100 text-orange-800 border-orange-200",
  medium: "bg-yellow-100 text-yellow-800 border-yellow-200",
  low: "bg-blue-100 text-blue-800 border-blue-200",
};

export default function Anomalies() {
  const { activeWorkspaceId } = useWorkspace();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: alerts = [] } = useQuery<any[]>({
    queryKey: [`/api/workspaces/${activeWorkspaceId}/anomalies`],
    enabled: !!activeWorkspaceId,
    refetchInterval: 60_000,
  });

  const acknowledgeAlert = useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(apiUrl(`/api/workspaces/${activeWorkspaceId}/anomalies/${id}/acknowledge`), {
        method: "PATCH", credentials: "include",
      });
      if (!res.ok) throw new Error("Failed to acknowledge");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/workspaces/${activeWorkspaceId}/anomalies`] });
      toast({ title: "Alert acknowledged" });
    },
  });

  const runNow = useMutation({
    mutationFn: async () => {
      const res = await fetch(apiUrl(`/api/workspaces/${activeWorkspaceId}/anomalies/run-now`), {
        method: "POST", credentials: "include",
      });
      if (!res.ok) throw new Error("Failed to run check");
      return res.json();
    },
    onSuccess: (data) => {
      toast({ title: "Check complete", description: `${data.checked} alerts generated` });
      queryClient.invalidateQueries({ queryKey: [`/api/workspaces/${activeWorkspaceId}/anomalies`] });
    },
  });

  const unresolved = alerts.filter((a: any) => !a.resolvedAt);
  const resolved = alerts.filter((a: any) => a.resolvedAt);

  return (
    <div className="flex-1">
      <PageHeader
        title="Anomalies"
        subtitle="Detect unusual usage patterns and cost spikes"
        width="full"
        actions={
          <Button variant="outline" onClick={() => runNow.mutate()} disabled={runNow.isPending}>
            {runNow.isPending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <RefreshCw className="h-3.5 w-3.5" />}
            {runNow.isPending ? "Scanning..." : "Run Check"}
                    </Button>
        }
      />
      <Section size="tight">
        <Container width="full" className="space-y-5">
          <Panel>
            <PanelHeader>
              <PanelTitle>Active Alerts ({unresolved.length})</PanelTitle>
            </PanelHeader>
            {unresolved.length === 0 ? (
              <PanelBody>
                <div className="flex flex-col items-center gap-2 py-8">
                  <CheckCircle className="h-8 w-8 text-green-500/40" />
                  <p className="text-xs text-muted-foreground">No active anomalies</p>
                </div>
              </PanelBody>
            ) : (
              <div className="divide-y divide-border">
                {unresolved.map((alert: any) => (
                  <div key={alert.id} className="flex items-center justify-between px-5 py-3">
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      <AlertTriangle className={`h-4 w-4 shrink-0 ${alert.severity === "critical" ? "text-red-500" : alert.severity === "high" ? "text-orange-500" : "text-yellow-500"}`} />
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <p className="text-sm font-medium">{alert.alertType}</p>
                          <Tag className={severityColors[alert.severity] || ""}>{alert.severity}</Tag>
                        </div>
                        <div className="flex items-center gap-2 text-xs text-muted-foreground mt-0.5">
                          {alert.metric && <span>{alert.metric}: ${alert.currentValue?.toFixed(2)}</span>}
                          {alert.expectedValue && <span>(expected: ${alert.expectedValue?.toFixed(2)})</span>}
                          {alert.actionTaken === "key_suspended" && <Tag variant="solid">Key Suspended</Tag>}
                          <span>{new Date(alert.createdAt).toLocaleString()}</span>
                        </div>
                      </div>
                    </div>
                    <Button variant="outline" size="sm" onClick={() => acknowledgeAlert.mutate(alert.id)}>
                      <CheckCircle className="h-3 w-3" />
                      Acknowledge
          </Button>
                  </div>
                ))}
              </div>
            )}
          </Panel>

          {resolved.length > 0 && (
            <Panel>
              <PanelHeader>
                <PanelTitle>Resolved ({resolved.length})</PanelTitle>
              </PanelHeader>
              <div className="divide-y divide-border">
                {resolved.map((alert: any) => (
                  <div key={alert.id} className="flex items-center justify-between px-5 py-3 opacity-60">
                    <div className="flex items-center gap-3">
                      <CheckCircle className="h-4 w-4 text-green-500" />
                      <div>
                        <p className="text-sm">{alert.alertType} — <Tag>{alert.severity}</Tag></p>
                        <p className="text-xs text-muted-foreground">Resolved {new Date(alert.resolvedAt).toLocaleString()}</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </Panel>
          )}
        </Container>
      </Section>
    </div>
  );
}
