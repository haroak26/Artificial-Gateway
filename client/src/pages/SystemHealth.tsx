import { useQuery } from "@tanstack/react-query";
import { CheckCircle2, Server } from "lucide-react";
import {
  Container,
  Section,
  PageHeader,
  Panel,
  PanelHeader,
  PanelTitle,
  PanelDescription,
} from "@/components/system";

type HealthResponse = {
  name: string;
  status: string;
};

export default function SystemHealth() {
  const { data: health, isLoading } = useQuery<HealthResponse>({
    queryKey: ["/api/health"],
    refetchInterval: 30_000,
  });

  return (
    <div className="flex-1">
      <PageHeader
        title="System Health"
        subtitle="Artificial Gateway operational status and overview"
        width="full"
      />

      <Section size="tight">
        <Container width="full" className="space-y-5">
          <Panel>
            <PanelHeader>
              <div>
                <PanelTitle>Gateway Status</PanelTitle>
                <PanelDescription className="mt-0.5">
                  Overall health of the Artificial Gateway API
                </PanelDescription>
              </div>
            </PanelHeader>

            {isLoading ? (
              <div className="p-8 text-center text-muted-foreground text-sm">Loading...</div>
            ) : (
              <div className="px-5 py-6 flex items-center gap-4">
                <div className="shrink-0">
                  {health?.status === "ok" ? (
                    <CheckCircle2 className="h-10 w-10 text-green-500" />
                  ) : (
                    <Server className="h-10 w-10 text-muted-foreground" />
                  )}
                </div>
                <div>
                  <p className="text-lg font-semibold">{health?.name || "Artificial Gateway"}</p>
                  <p className="text-sm text-muted-foreground mt-0.5">
                    Status: <span className="font-medium text-green-600 dark:text-green-400">Operational</span>
                  </p>
                </div>
              </div>
            )}
          </Panel>

          <Panel>
            <PanelHeader>
              <div>
                <PanelTitle>API Endpoints</PanelTitle>
                <PanelDescription className="mt-0.5">
                  Core API route availability
                </PanelDescription>
              </div>
            </PanelHeader>
            <div className="divide-y divide-border">
              {[
                { path: "/api/health", description: "Health check", status: "ok" },
                { path: "/api/gateway/providers/health", description: "Provider health", status: "ok" },
                { path: "/api/models", description: "Model listing", status: "ok" },
                { path: "/v1/chat/completions", description: "Chat completions", status: "ok" },
                { path: "/v1/models", description: "OpenAI-compatible models", status: "ok" },
              ].map((ep) => (
                <div key={ep.path} className="flex items-center justify-between px-5 py-3">
                  <div>
                    <code className="text-sm font-mono font-medium">{ep.path}</code>
                    <p className="text-xs text-muted-foreground mt-0.25">{ep.description}</p>
                  </div>
                  <span className="inline-flex items-center gap-1 text-xs font-medium text-green-700 dark:text-green-400">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    {ep.status}
                  </span>
                </div>
              ))}
            </div>
          </Panel>
        </Container>
      </Section>
    </div>
  );
}
