import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { useWorkspace } from "@/contexts/workspace-context";
import { useToast } from "@/hooks/use-toast";
import { Loader2 } from "lucide-react";
import { apiUrl } from "@/lib/utils";
import { Container, Section, PageHeader, Panel, PanelHeader, PanelTitle, PanelDescription, PanelBody } from "@/components/system";
import { Button } from "@/components/ui/button";

const DEFAULT_YAML = `# Define a key or access token as code
name: production-frontend
environment: production
models:
  - gpt-4o
  - claude-sonnet-4
providers:
  - openai
  - anthropic
budget:
  hardCap: 1000
  softCap: 800
rotation:
  periodDays: 90
  graceDays: 7
schedule:
  timeWindowStart: "09:00"
  timeWindowEnd: "17:00"
  timeWindowDays: 31
members:
  - userId: user-abc-123
    hardCap: 400
  - userId: user-def-456
    hardCap: 400
`;

export default function Policy() {
  const { activeWorkspaceId } = useWorkspace();
  const { toast } = useToast();
  const [yamlStr, setYamlStr] = useState(DEFAULT_YAML);
  const [diffResult, setDiffResult] = useState<any>(null);

  const validatePolicy = useMutation({
    mutationFn: async () => {
      const res = await fetch(apiUrl(`/api/workspaces/${activeWorkspaceId}/policies/validate`), {
        method: "POST", headers: { "Content-Type": "application/json" }, credentials: "include",
        body: JSON.stringify({ yaml: yamlStr }),
      });
      if (!res.ok) { const err = await res.json(); throw new Error(err.message); }
      return res.json();
    },
    onSuccess: (data) => toast({ title: data.valid ? "Valid policy" : "Invalid policy", description: data.message }),
    onError: (err: Error) => toast({ title: "Validation failed", description: err.message, variant: "destructive" }),
  });

  const diffPolicy = useMutation({
    mutationFn: async () => {
      const res = await fetch(apiUrl(`/api/workspaces/${activeWorkspaceId}/policies/diff`), {
        method: "POST", headers: { "Content-Type": "application/json" }, credentials: "include",
        body: JSON.stringify({ yaml: yamlStr }),
      });
      if (!res.ok) throw new Error("Failed to compute diff");
      return res.json();
    },
    onSuccess: setDiffResult,
    onError: (err: Error) => toast({ title: "Diff failed", description: err.message, variant: "destructive" }),
  });

  const applyPolicy = useMutation({
    mutationFn: async () => {
      const res = await fetch(apiUrl(`/api/workspaces/${activeWorkspaceId}/policies/apply`), {
        method: "POST", headers: { "Content-Type": "application/json" }, credentials: "include",
        body: JSON.stringify({ yaml: yamlStr }),
      });
      if (!res.ok) { const err = await res.json(); throw new Error(err.message); }
      return res.json();
    },
    onSuccess: (data) => {
      toast({ title: "Policy applied", description: data.keys ? `${data.keys.length} keys created` : "Key created" });
      setDiffResult(null);
    },
    onError: (err: Error) => toast({ title: "Apply failed", description: err.message, variant: "destructive" }),
  });

  return (
    <div className="flex-1">
      <PageHeader title="Policy as Code" subtitle="Define API keys and access tokens declaratively in YAML" width="full" />
      <Section size="tight">
        <Container width="full" className="space-y-5">
          <Panel>
            <PanelHeader>
              <PanelTitle>Policy YAML</PanelTitle>
              <PanelDescription className="mt-0.5">Edit the policy below and apply it to create or update keys</PanelDescription>
            </PanelHeader>
            <PanelBody>
              <textarea
                value={yamlStr}
                onChange={(e) => setYamlStr(e.target.value)}
                className="w-full h-[400px] font-mono text-xs border border-border bg-background rounded-md p-3 resize-y focus:outline-none focus:ring-2 focus:ring-brand/20"
                spellCheck={false}
              />
            </PanelBody>
          </Panel>

          <div className="flex flex-wrap items-center gap-3">
            <Button variant="outline" size="sm" onClick={() => validatePolicy.mutate()} disabled={validatePolicy.isPending}>
              {validatePolicy.isPending && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              {validatePolicy.isPending ? "Validating..." : "Validate"}
            </Button>
            <Button variant="outline" size="sm" onClick={() => diffPolicy.mutate()} disabled={diffPolicy.isPending}>
              {diffPolicy.isPending && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              {diffPolicy.isPending ? "Diffing..." : "Preview Changes"}
            </Button>
            <Button onClick={() => applyPolicy.mutate()} disabled={applyPolicy.isPending}>
              {applyPolicy.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
              {applyPolicy.isPending ? "Applying..." : "Apply Policy"}
            </Button>
          </div>

          {diffResult && (
            <Panel>
              <PanelHeader>
                <PanelTitle>Changes Preview</PanelTitle>
              </PanelHeader>
              <div className="divide-y divide-border text-xs">
                {diffResult.additions?.map((a: any, i: number) => (
                  <div key={i} className="px-5 py-2 text-green-600 font-medium">+ Add: {a.name} ({a.type})</div>
                ))}
                {diffResult.modifications?.map((m: any, i: number) => (
                  <div key={i} className="px-5 py-2 text-yellow-600 font-medium">~ Modify: {m.name} — {m.changedFields?.join(", ")}</div>
                ))}
                {diffResult.deletions?.map((d: any, i: number) => (
                  <div key={i} className="px-5 py-2 text-red-600 font-medium">- Delete: {d.name}</div>
                ))}
                {!diffResult.additions?.length && !diffResult.modifications?.length && !diffResult.deletions?.length && (
                  <div className="px-5 py-2 text-muted-foreground">No changes detected</div>
                )}
              </div>
            </Panel>
          )}
        </Container>
      </Section>
    </div>
  );
}
