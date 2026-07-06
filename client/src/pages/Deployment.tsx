import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useWorkspace } from "@/contexts/workspace-context";
import { useToast } from "@/hooks/use-toast";
import { Copy, Check, Server, Shield, Key, Trash2, Plus, RefreshCw, Loader2 } from "lucide-react";
import { apiUrl } from "@/lib/utils";
import {
  Container, Section, PageHeader, Panel, PanelHeader, PanelTitle, PanelDescription, PanelBody, Tag,
} from "@/components/system";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

const DEPLOY_COMMANDS = {
  docker: `docker run -d -p 5000:5000 \\
  -e DATABASE_URL=postgres://user:pass@host:5432/ag \\
  -e JWT_PRIVATE_KEY="$(openssl genrsa 2048 2>/dev/null | base64)" \\
  -e PUBLIC_URL=http://localhost:5000 \\
  artificial/gateway:latest`,
  compose: `# docker-compose.yml
services:
  db:
    image: postgres:16
    environment:
      POSTGRES_DB: artificial_gateway
      POSTGRES_PASSWORD: \${DB_PASSWORD:-changeme}
    volumes:
      - pgdata:/var/lib/postgresql/data
    healthcheck:
      test: ["CMD-SHELL", "pg_isready"]

  gateway:
    image: artificial/gateway:latest
    ports:
      - "5000:5000"
    environment:
      DATABASE_URL: postgres://postgres:\${DB_PASSWORD:-changeme}@db:5432/artificial_gateway
      JWT_PRIVATE_KEY: \${JWT_PRIVATE_KEY}
      PUBLIC_URL: \${PUBLIC_URL:-http://localhost:5000}
    depends_on:
      db:
        condition: service_healthy

volumes:
  pgdata:`,
};

const ENV_VARS = [
  { key: "DATABASE_URL", required: true, default: "postgres://...", description: "PostgreSQL connection string" },
  { key: "JWT_PRIVATE_KEY", required: true, default: "auto-generated", description: "RSA private key for JWT signing (PEM, base64-encoded)" },
  { key: "PUBLIC_URL", required: false, default: "http://localhost:5000", description: "Public-facing URL of your gateway" },
  { key: "RESEND_API_KEY", required: false, default: "—", description: "For sending invitation and rotation emails" },
  { key: "LICENSE_KEY", required: false, default: "—", description: "Enterprise license key for premium features" },
  { key: "LIQUID_ANOMALY_BASE_URL", required: false, default: "—", description: "Base URL for anomaly detection model" },
  { key: "LIQUID_ANOMALY_API_KEY", required: false, default: "—", description: "API key for anomaly detection model" },
  { key: "DISABLE_HEARTBEAT", required: false, default: "false", description: "Set to 'true' to disable phone-home" },
  { key: "INSTANCE_ID", required: false, default: "auto-generated", description: "Unique ID for this gateway instance" },
  { key: "DEPLOYMENT_TYPE", required: false, default: "docker", description: "docker | kubernetes | linux" },
];

export default function Deployment() {
  const { activeWorkspaceId } = useWorkspace();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<"deploy" | "byok" | "instances">("deploy");
  const [copied, setCopied] = useState("");
  const [newInstanceName, setNewInstanceName] = useState("");
  const [newInstanceUrl, setNewInstanceUrl] = useState("");

  const { data: providers = [] } = useQuery<any[]>({
    queryKey: ["/api/providers"],
    enabled: !!activeWorkspaceId,
  });

  const { data: instances = [] } = useQuery<any[]>({
    queryKey: [`/api/workspaces/${activeWorkspaceId}/instances`],
    enabled: !!activeWorkspaceId && tab === "instances",
  });

  const { data: licenseInfo } = useQuery<any>({
    queryKey: ["/api/license"],
  });

  const copyToClipboard = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    setCopied(label);
    setTimeout(() => setCopied(""), 2000);
    toast({ title: "Copied to clipboard" });
  };

  const testProvider = useMutation({
    mutationFn: async (providerId: string) => {
      const res = await fetch(apiUrl(`/api/workspaces/${activeWorkspaceId}/providers/${providerId}/test`), {
        method: "POST", headers: { "Content-Type": "application/json" }, credentials: "include",
        body: JSON.stringify({}),
      });
      if (!res.ok) throw new Error("Test failed");
      return res.json();
    },
    onSuccess: (data) => {
      if (data.success) toast({ title: "Connection successful", description: `${data.latencyMs}ms latency` });
      else toast({ title: "Connection failed", description: data.error, variant: "destructive" });
    },
  });

  const registerInstance = useMutation({
    mutationFn: async () => {
      const res = await fetch(apiUrl(`/api/workspaces/${activeWorkspaceId}/instances`), {
        method: "POST", headers: { "Content-Type": "application/json" }, credentials: "include",
        body: JSON.stringify({ name: newInstanceName, baseUrl: newInstanceUrl }),
      });
      if (!res.ok) throw new Error("Failed to register");
      return res.json();
    },
    onSuccess: () => {
      toast({ title: "Instance registered" });
      queryClient.invalidateQueries({ queryKey: [`/api/workspaces/${activeWorkspaceId}/instances`] });
      setNewInstanceName(""); setNewInstanceUrl("");
    },
  });

  const deleteInstance = useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(apiUrl(`/api/workspaces/${activeWorkspaceId}/instances/${id}`), {
        method: "DELETE", credentials: "include",
      });
      if (!res.ok) throw new Error("Failed to delete");
    },
    onSuccess: () => {
      toast({ title: "Instance removed" });
      queryClient.invalidateQueries({ queryKey: [`/api/workspaces/${activeWorkspaceId}/instances`] });
    },
  });

  return (
    <div className="flex-1">
      <PageHeader
        title="Deployment"
        subtitle="Self-host the gateway and manage your provider keys"
        width="full"
      />

      <Section size="tight">
        <Container width="full" className="space-y-5">
          <div className="flex gap-1.5 border-b border-border pb-1">
            {(["deploy", "byok", "instances"] as const).map((t) => (
              <Button
                key={t}
                variant={tab === t ? "secondary" : "ghost"}
                size="sm"
                type="button"
                onClick={() => setTab(t)}
                className={`h-auto py-1.5 rounded-t-md rounded-b-none ${
                  tab === t
                    ? "border border-border border-b-background -mb-px"
                    : "border border-transparent"
                }`}
              >
                {t === "deploy" ? "Deploy" : t === "byok" ? "Provider Keys" : "Instances"}
              </Button>
            ))}
            <div className="flex-1 flex items-center justify-end pr-1">
              {licenseInfo && (
                <Tag variant={licenseInfo.plan === "enterprise" ? "solid" : undefined}>
                  {licenseInfo.plan === "enterprise" ? "Enterprise" : "Community"}
                </Tag>
              )}
            </div>
          </div>

          {tab === "deploy" && (
            <>
              <Panel>
                <PanelHeader>
                  <PanelTitle>Docker Quick Start</PanelTitle>
                  <PanelDescription className="mt-0.5">
                    Deploy with a single command
                  </PanelDescription>
                </PanelHeader>
                <PanelBody>
                  <div className="relative">
                    <pre className="bg-muted rounded-md p-4 text-xs font-mono overflow-x-auto whitespace-pre-wrap">
                      {DEPLOY_COMMANDS.docker}
                    </pre>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      type="button"
                      aria-label="Copy docker command"
                      onClick={() => copyToClipboard(DEPLOY_COMMANDS.docker, "docker")}
                      className="absolute top-2 right-2 h-auto w-auto p-1.5 hover:bg-background"
                    >
                      {copied === "docker" ? <Check className="h-3.5 w-3.5 text-green-500" /> : <Copy className="h-3.5 w-3.5" />}
                    </Button>
                  </div>
                </PanelBody>
              </Panel>

              <Panel>
                <PanelHeader>
                  <PanelTitle>Docker Compose</PanelTitle>
                  <PanelDescription className="mt-0.5">
                    Production-ready deployment with PostgreSQL
                  </PanelDescription>
                </PanelHeader>
                <PanelBody>
                  <div className="relative">
                    <pre className="bg-muted rounded-md p-4 text-xs font-mono overflow-x-auto whitespace-pre-wrap">
                      {DEPLOY_COMMANDS.compose}
                    </pre>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      type="button"
                      aria-label="Copy compose command"
                      onClick={() => copyToClipboard(DEPLOY_COMMANDS.compose, "compose")}
                      className="absolute top-2 right-2 h-auto w-auto p-1.5 hover:bg-background"
                    >
                      {copied === "compose" ? <Check className="h-3.5 w-3.5 text-green-500" /> : <Copy className="h-3.5 w-3.5" />}
                    </Button>
                  </div>
                </PanelBody>
              </Panel>

              <Panel>
                <PanelHeader>
                  <PanelTitle>Environment Variables</PanelTitle>
                  <PanelDescription className="mt-0.5">
                    Configuration reference for self-hosted deployments
                  </PanelDescription>
                </PanelHeader>
                <div className="divide-y divide-border">
                  {ENV_VARS.map((ev) => (
                    <div key={ev.key} className="flex items-start gap-4 px-5 py-3">
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <code className="text-xs font-mono font-medium">{ev.key}</code>
                          {ev.required && <Tag>required</Tag>}
                        </div>
                        <p className="text-xs text-muted-foreground mt-0.5">{ev.description}</p>
                      </div>
                      <div className="shrink-0 text-right">
                        <code className="text-xs text-muted-foreground">{ev.default}</code>
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          type="button"
                          aria-label={`Copy ${ev.key}`}
                          onClick={() => copyToClipboard(ev.key, ev.key)}
                          className="ml-2 h-auto w-auto p-0 hover:bg-transparent"
                        >
                          <Copy className="h-3 w-3 inline" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </Panel>
            </>
          )}

          {tab === "byok" && (
            <Panel>
              <PanelHeader>
                <PanelTitle>Provider Keys ({providers.length})</PanelTitle>
                <PanelDescription className="mt-0.5">
                  Manage upstream API keys for your providers
                </PanelDescription>
              </PanelHeader>
              {providers.length === 0 ? (
                <PanelBody>
                  <div className="flex flex-col items-center gap-2 py-8">
                    <Key className="h-8 w-8 text-muted-foreground/40" />
                    <p className="text-xs text-muted-foreground">No providers configured yet</p>
                  </div>
                </PanelBody>
              ) : (
                <div className="divide-y divide-border">
                  {providers.map((p: any) => (
                    <div key={p.id} className="flex items-center justify-between px-5 py-4">
                      <div className="flex items-center gap-3 min-w-0 flex-1">
                        <Server className="h-4 w-4 shrink-0 text-muted-foreground" />
                        <div className="min-w-0">
                          <p className="text-sm font-medium">{p.displayName}</p>
                          <div className="flex items-center gap-2 mt-0.5">
                            <code className="text-xs text-muted-foreground">
                              {p.apiKey ? `${p.apiKey.slice(0, 8)}...${p.apiKey.slice(-4)}` : "No key"}
                            </code>
                            {p.isEnabled !== false && <Tag>active</Tag>}
                          </div>
                        </div>
                      </div>
                      <Button variant="outline" size="sm" onClick={() => testProvider.mutate(p.id)} disabled={testProvider.isPending}>
                        {testProvider.isPending ? <Loader2 className="h-3 w-3 animate-spin" /> : <RefreshCw className="h-3 w-3" />}
                        Test
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </Panel>
          )}

          {tab === "instances" && (
            <>
              <Panel>
                <PanelHeader>
                  <PanelTitle>Register Instance</PanelTitle>
                  <PanelDescription className="mt-0.5">
                    Track your self-hosted gateway instances
                  </PanelDescription>
                </PanelHeader>
                <PanelBody>
                  <div className="flex flex-col gap-2.5 md:flex-row md:items-center">
                    <Input
                      value={newInstanceName}
                      onChange={(e) => setNewInstanceName(e.target.value)}
                      placeholder="Production EU"
                      className="flex-1"
                    />
                    <Input
                      value={newInstanceUrl}
                      onChange={(e) => setNewInstanceUrl(e.target.value)}
                      placeholder="https://gateway.mycompany.com"
                      className="flex-[2]"
                    />
                    <Button onClick={() => registerInstance.mutate()} disabled={registerInstance.isPending || !newInstanceName || !newInstanceUrl}>
                      {registerInstance.isPending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Plus className="h-3.5 w-3.5" />}
                      Register
                    </Button>
                  </div>
                </PanelBody>
              </Panel>

              {instances.length > 0 && (
                <Panel>
                  <PanelHeader>
                    <PanelTitle>Instances ({instances.length})</PanelTitle>
                  </PanelHeader>
                  <div className="divide-y divide-border">
                    {instances.map((inst: any) => (
                      <div key={inst.id} className="flex items-center justify-between px-5 py-3">
                        <div>
                          <div className="flex items-center gap-2">
                            <Server className="h-4 w-4 text-muted-foreground" />
                            <p className="text-sm font-medium">{inst.name}</p>
                            <Tag>{inst.status}</Tag>
                          </div>
                          <code className="text-xs text-muted-foreground">{inst.baseUrl}</code>
                          {inst.lastHeartbeatAt && (
                            <span className="text-xs text-muted-foreground ml-3">
                              Last seen: {new Date(inst.lastHeartbeatAt).toLocaleDateString()}
                            </span>
                          )}
                        </div>
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          type="button"
                          aria-label="Remove instance"
                          onClick={() => { if (confirm("Remove this instance?")) deleteInstance.mutate(inst.id); }}
                          className="size-7 hover:bg-destructive/10 hover:text-destructive"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    ))}
                  </div>
                </Panel>
              )}
            </>
          )}
        </Container>
      </Section>
    </div>
  );
}
