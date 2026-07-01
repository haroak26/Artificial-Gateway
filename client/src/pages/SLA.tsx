import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useWorkspace } from "@/contexts/workspace-context";
import { useToast } from "@/hooks/use-toast";
import { Plus, Trash2 } from "lucide-react";
import { TextInput } from "@/components/text-input";
import { Button } from "@/components/button";
import { SecondaryButton } from "@/components/secondary-button";
import { apiUrl } from "@/lib/utils";
import {
  Container, Section, PageHeader, Panel, PanelHeader, PanelTitle, PanelDescription, PanelBody, Tag,
} from "@/components/system";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";

export default function SLA() {
  const { activeWorkspaceId } = useWorkspace();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [name, setName] = useState("");
  const [priority, setPriority] = useState("latency");
  const [maxP99, setMaxP99] = useState("");
  const [minReliability, setMinReliability] = useState("");
  const [fallback, setFallback] = useState("best_effort");
  const [isDefault, setIsDefault] = useState(false);
  const [simPolicyId, setSimPolicyId] = useState("");
  const [simModel, setSimModel] = useState("");
  const [simResult, setSimResult] = useState<any>(null);

  const { data: policies = [], isLoading } = useQuery<any[]>({
    queryKey: [`/api/workspaces/${activeWorkspaceId}/sla-policies`],
    enabled: !!activeWorkspaceId,
  });

  const createPolicy = useMutation({
    mutationFn: async () => {
      const res = await fetch(apiUrl(`/api/workspaces/${activeWorkspaceId}/sla-policies`), {
        method: "POST", headers: { "Content-Type": "application/json" }, credentials: "include",
        body: JSON.stringify({
          name, priority,
          constraints: {
            maxP99LatencyMs: maxP99 ? parseInt(maxP99) : undefined,
            minReliability: minReliability ? parseFloat(minReliability) : undefined,
          },
          fallback, isDefault,
        }),
      });
      if (!res.ok) { const err = await res.json(); throw new Error(err.message); }
      return res.json();
    },
    onSuccess: () => {
      toast({ title: "SLA policy created" });
      queryClient.invalidateQueries({ queryKey: [`/api/workspaces/${activeWorkspaceId}/sla-policies`] });
      setName(""); setMaxP99(""); setMinReliability("");
    },
    onError: (err: Error) => toast({ title: "Failed to create", description: err.message, variant: "destructive" }),
  });

  const deletePolicy = useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(apiUrl(`/api/workspaces/${activeWorkspaceId}/sla-policies/${id}`), {
        method: "DELETE", credentials: "include",
      });
      if (!res.ok) throw new Error("Failed to delete");
    },
    onSuccess: () => {
      toast({ title: "Policy deleted" });
      queryClient.invalidateQueries({ queryKey: [`/api/workspaces/${activeWorkspaceId}/sla-policies`] });
    },
  });

  const simulate = useMutation({
    mutationFn: async () => {
      const res = await fetch(apiUrl(`/api/workspaces/${activeWorkspaceId}/sla/simulate`), {
        method: "POST", headers: { "Content-Type": "application/json" }, credentials: "include",
        body: JSON.stringify({ policyId: simPolicyId, modelName: simModel || undefined }),
      });
      if (!res.ok) throw new Error("Simulation failed");
      return res.json();
    },
    onSuccess: setSimResult,
    onError: (err: Error) => toast({ title: "Simulation failed", description: err.message, variant: "destructive" }),
  });

  return (
    <div className="flex-1">
      <PageHeader title="SLA Routing" subtitle="Define routing policies based on latency, cost, and reliability" width="full" />
      <Section size="tight">
        <Container width="full" className="space-y-5">
          <Panel>
            <PanelHeader>
              <PanelTitle>Create Policy</PanelTitle>
            </PanelHeader>
            <PanelBody className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-foreground">Name</label>
                  <TextInput value={name} onChange={(e) => setName(e.target.value)} placeholder="Production Low Latency" />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-foreground">Priority</label>
                  <Select value={priority} onValueChange={setPriority}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="cost">Cost</SelectItem>
                      <SelectItem value="latency">Latency</SelectItem>
                      <SelectItem value="reliability">Reliability</SelectItem>
                      <SelectItem value="balanced">Balanced</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-foreground">Fallback</label>
                  <Select value={fallback} onValueChange={setFallback}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="best_effort">Best Effort</SelectItem>
                      <SelectItem value="relax">Relax Constraints</SelectItem>
                      <SelectItem value="strict">Strict (503)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-foreground">Max P99 Latency (ms)</label>
                  <TextInput type="number" value={maxP99} onChange={(e) => setMaxP99(e.target.value)} placeholder="3000" />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-foreground">Min Reliability</label>
                  <TextInput type="number" value={minReliability} onChange={(e) => setMinReliability(e.target.value)} placeholder="0.99" step="0.01" />
                </div>
                <div className="flex items-end pb-2">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input type="checkbox" checked={isDefault} onChange={(e) => setIsDefault(e.target.checked)} className="rounded border-border" />
                    <span className="text-xs text-foreground">Set as default</span>
                  </label>
                </div>
              </div>
              <Button tone="brand" onClick={() => createPolicy.mutate()} isLoading={createPolicy.isPending} disabled={!name}>
                <Plus className="h-3.5 w-3.5" />
                Create Policy
              </Button>
            </PanelBody>
          </Panel>

          {policies.length > 0 && (
            <Panel>
              <PanelHeader>
                <PanelTitle>Policies ({policies.length})</PanelTitle>
              </PanelHeader>
              <div className="divide-y divide-border">
                {policies.map((p: any) => (
                  <div key={p.id} className="flex items-center justify-between px-5 py-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-medium">{p.name}</p>
                        <Tag>{p.priority}</Tag>
                        {p.isDefault && <Tag variant="solid">default</Tag>}
                      </div>
                      <p className="text-xs text-muted-foreground mt-0.5">Fallback: {p.fallback}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => { if (confirm("Delete this policy?")) deletePolicy.mutate(p.id); }}
                      className="flex size-7 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </Panel>
          )}

          <Panel>
            <PanelHeader>
              <PanelTitle>Simulation</PanelTitle>
              <PanelDescription className="mt-0.5">
                Test how a policy would route a request without making it
              </PanelDescription>
            </PanelHeader>
            <PanelBody className="space-y-4">
              <div className="flex gap-3">
                <div className="flex-1">
                  <label className="mb-1.5 block text-xs font-medium text-foreground">Policy</label>
                  <Select value={simPolicyId} onValueChange={setSimPolicyId}>
                    <SelectTrigger><SelectValue placeholder="Select policy" /></SelectTrigger>
                    <SelectContent>
                      {policies.map((p: any) => (
                        <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex-1">
                  <label className="mb-1.5 block text-xs font-medium text-foreground">Model (optional)</label>
                  <TextInput value={simModel} onChange={(e) => setSimModel(e.target.value)} placeholder="gpt-4o" />
                </div>
                <div className="flex items-end">
                  <Button tone="brand" onClick={() => simulate.mutate()} isLoading={simulate.isPending} disabled={!simPolicyId}>
                    Simulate
                  </Button>
                </div>
              </div>

              {simResult && (
                <div className="rounded-lg border border-border divide-y divide-border">
                  {simResult.rankedProviders?.map((r: any, i: number) => (
                    <div key={r.providerId} className={`flex items-center justify-between px-4 py-3 ${i === 0 ? "bg-muted/20" : ""}`}>
                      <div className="flex items-center gap-3">
                        {i === 0 && <span className="text-xs font-bold text-foreground">#1</span>}
                        <div>
                          <p className="text-sm font-medium">{r.providerName}</p>
                          <div className="flex items-center gap-2 text-xs text-muted-foreground mt-0.5">
                            <span>Score: {r.score.toFixed(2)}</span>
                            {r.constraintsMet ? (
                              <span className="text-green-600">✓ constraints met</span>
                            ) : (
                              <span className="text-red-600" title={r.failedConstraints?.join("; ")}>✗ {r.failedConstraints?.length} failed</span>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                  {simResult.fallbackApplied && (
                    <div className="px-4 py-2 text-xs text-yellow-600 bg-yellow-50">
                      ⚠ Fallback applied — constraints were relaxed
                    </div>
                  )}
                </div>
              )}
            </PanelBody>
          </Panel>
        </Container>
      </Section>
    </div>
  );
}
