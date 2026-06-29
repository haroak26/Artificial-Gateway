import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { CheckCircle2, AlertTriangle, XCircle, Plug } from "lucide-react";
import {
  Container,
  Section,
  PageHeader,
  Panel,
  PanelHeader,
  PanelTitle,
  PanelDescription,
  Tag,
} from "@/components/system";

type ProviderHealthEntry = {
  providerId: number;
  name: string;
  displayName: string;
  logoUrl: string | null;
  isEnabled: boolean;
  state: "closed" | "open" | "half-open";
  p99LatencyMs: number;
  errorRate: number;
  requestCount: number;
  errorCount: number;
};

function ProviderLogo({ src, name }: { src?: string | null; name: string }) {
  const [failed, setFailed] = useState(false);
  if (!src || failed) {
    return <Plug className="h-4 w-4 text-muted-foreground shrink-0" strokeWidth={1.5} />;
  }
  return (
    <img
      src={src}
      alt={`${name} logo`}
      width={16}
      height={16}
      className="rounded object-contain shrink-0"
      onError={() => setFailed(true)}
    />
  );
}

function StateBadge({ state }: { state: ProviderHealthEntry["state"] }) {
  if (state === "closed") {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-medium text-green-700 dark:text-green-400">
        <CheckCircle2 className="h-3.5 w-3.5" />
        Healthy
      </span>
    );
  }
  if (state === "half-open") {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-medium text-yellow-700 dark:text-yellow-400">
        <AlertTriangle className="h-3.5 w-3.5" />
        Degraded
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 text-xs font-medium text-red-700 dark:text-red-400">
      <XCircle className="h-3.5 w-3.5" />
      Open
    </span>
  );
}

export default function GatewayHealth() {
  const { data: providers = [], isLoading } = useQuery<ProviderHealthEntry[]>({
    queryKey: ["/api/gateway/providers/health"],
    refetchInterval: 10_000,
  });

  return (
    <div className="flex-1">
      <PageHeader
        title="Provider Health"
        subtitle="Real-time circuit breaker status and latency for all configured providers"
        width="full"
      />

      <Section size="tight">
        <Container width="full" className="space-y-5">
          <Panel>
            <PanelHeader>
              <div>
                <PanelTitle>Provider Status</PanelTitle>
                <PanelDescription className="mt-0.5">
                  Circuit state, p99 latency, and error rate over the last hour. Refreshes every 10s.
                </PanelDescription>
              </div>
            </PanelHeader>

            {isLoading ? (
              <div className="p-8 text-center text-muted-foreground text-sm">Loading...</div>
            ) : providers.length === 0 ? (
              <div className="flex flex-col items-center gap-2 py-10">
                <Plug className="h-8 w-8 text-muted-foreground/30" />
                <p className="text-xs text-muted-foreground">No providers configured yet.</p>
              </div>
            ) : (
              <div className="divide-y divide-border">
                <div className="grid grid-cols-6 px-5 py-2.5 bg-muted/30">
                  <span className="col-span-2 text-[11px] font-medium text-muted-foreground uppercase tracking-wider">Provider</span>
                  <span className="text-[11px] font-medium text-muted-foreground uppercase tracking-wider">Circuit</span>
                  <span className="text-[11px] font-medium text-muted-foreground uppercase tracking-wider text-right">p99 Latency</span>
                  <span className="text-[11px] font-medium text-muted-foreground uppercase tracking-wider text-right">Error Rate</span>
                  <span className="text-[11px] font-medium text-muted-foreground uppercase tracking-wider text-right">Requests</span>
                </div>
                {providers.map((p) => (
                  <div key={p.providerId} className="grid grid-cols-6 items-center px-5 py-4" data-testid={`row-provider-${p.providerId}`}>
                    <div className="col-span-2 flex items-center gap-2.5">
                      <ProviderLogo src={p.logoUrl} name={p.displayName} />
                      <div>
                        <p className="text-sm font-medium">{p.displayName}</p>
                        <div className="flex items-center gap-1.5 mt-0.5">
                          <code className="text-[11px] font-mono text-muted-foreground">{p.name}</code>
                          {!p.isEnabled && <Tag variant="destructive">disabled</Tag>}
                        </div>
                      </div>
                    </div>
                    <div>
                      <StateBadge state={p.state} />
                    </div>
                    <div className="text-right">
                      <span className="text-sm font-mono">{p.p99LatencyMs > 0 ? `${p.p99LatencyMs.toFixed(0)}ms` : "—"}</span>
                    </div>
                    <div className="text-right">
                      <span className="text-sm font-mono">
                        {p.requestCount > 0 ? `${(p.errorRate * 100).toFixed(1)}%` : "—"}
                      </span>
                    </div>
                    <div className="text-right">
                      <span className="text-sm font-mono">{p.requestCount}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Panel>

          <Panel>
            <PanelHeader>
              <div>
                <PanelTitle>Circuit Breaker States</PanelTitle>
                <PanelDescription className="mt-0.5">
                  How circuit states work in the intelligent router
                </PanelDescription>
              </div>
            </PanelHeader>
            <div className="divide-y divide-border">
              {[
                { icon: <CheckCircle2 className="h-4 w-4 text-green-600" />, label: "Healthy (Closed)", desc: "Provider is healthy. All requests are routed normally." },
                { icon: <AlertTriangle className="h-4 w-4 text-yellow-600" />, label: "Degraded (Half-Open)", desc: "Cooldown period ended. Next request is a probe — success closes the circuit, failure reopens it." },
                { icon: <XCircle className="h-4 w-4 text-red-600" />, label: "Open", desc: "Provider exceeded the failure threshold (5 failures in 60s). Requests are skipped for 30s." },
              ].map((row) => (
                <div key={row.label} className="flex items-start gap-3 px-5 py-4">
                  <div className="mt-0.5 shrink-0">{row.icon}</div>
                  <div>
                    <p className="text-sm font-medium">{row.label}</p>
                    <p className="text-xs text-muted-foreground mt-0.5">{row.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </Panel>
        </Container>
      </Section>
    </div>
  );
}
