import { useQuery } from "@tanstack/react-query";
import { useWorkspace } from "@/contexts/workspace-context";
import { useUser } from "@/hooks/use-user";
import { Activity, BarChart3, DollarSign, Key, Zap } from "lucide-react";
import { cn } from "@/lib/utils";

function StatCard({ label, value, sub, icon: Icon }: { label: string; value: string; sub?: string; icon: any }) {
  return (
    <div className="rounded-xl border bg-card p-5">
      <div className="flex items-center justify-between mb-3">
        <span className="text-[13px] font-medium text-muted-foreground">{label}</span>
        <Icon className="h-4 w-4 text-muted-foreground" strokeWidth={1.5} />
      </div>
      <p className="text-2xl font-semibold tracking-tight">{value}</p>
      {sub && <p className="text-[12px] text-muted-foreground mt-1">{sub}</p>}
    </div>
  );
}

function useGreeting() {
  const { data: user } = useUser();
  const hour = new Date().getHours();
  const greeting =
    hour < 5 ? "Good Evening" :
    hour < 12 ? "Good Morning" :
    hour < 18 ? "Good Afternoon" :
    "Good Evening";
  const fullName = user?.displayName || user?.username || "";
  const firstName = fullName.split(/\s+/)[0] || "";
  return `${greeting}${firstName ? `, ${firstName}` : ""}`;
}

export default function Dashboard() {
  const { activeWorkspaceId } = useWorkspace();
  const greeting = useGreeting();

  const { data: usage } = useQuery<any>({
    queryKey: [`/api/workspaces/${activeWorkspaceId}/usage`],
    enabled: !!activeWorkspaceId,
  });

  const { data: models } = useQuery<any[]>({
    queryKey: ["/api/models"],
  });

  const stats = usage ?? {
    totalRequests: 0,
    totalTokens: 0,
    totalCostUsd: 0,
    requestsByDay: [],
    requestsByModel: [],
  };

  const enabledModels = models?.filter((m: any) => m.isEnabled)?.length ?? 0;

  return (
      <div className="max-w-5xl">
        <div className="mb-8">
          <h1 className="text-xl font-semibold tracking-tight">{greeting}</h1>
          <p className="text-[13px] text-muted-foreground mt-1">
            Here's your API usage overview.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <StatCard
            label="Requests"
            value={stats.totalRequests.toLocaleString()}
            icon={Activity}
          />
          <StatCard
            label="Tokens"
            value={stats.totalTokens.toLocaleString()}
            icon={BarChart3}
          />
          <StatCard
            label="Spent"
            value={`$${stats.totalCostUsd.toFixed(4)}`}
            icon={DollarSign}
          />
          <StatCard
            label="Models Available"
            value={String(enabledModels)}
            icon={Zap}
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="rounded-xl border bg-card p-5">
            <h3 className="text-[13px] font-semibold mb-4">Usage by Model</h3>
            {stats.requestsByModel?.length > 0 ? (
              <div className="space-y-3">
                {stats.requestsByModel.slice(0, 10).map((m: any, i: number) => (
                  <div key={i} className="flex items-center justify-between">
                    <span className="text-[13px] font-mono">{m.modelName}</span>
                    <div className="flex items-center gap-4">
                      <span className="text-[12px] text-muted-foreground">{m.requests} req</span>
                      <span className="text-[12px] font-medium">${Number(m.cost).toFixed(4)}</span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-[13px] text-muted-foreground">No usage data yet</p>
            )}
          </div>

          <div className="rounded-xl border bg-card p-5">
            <h3 className="text-[13px] font-semibold mb-4">Daily Requests</h3>
            {stats.requestsByDay?.length > 0 ? (
              <div className="space-y-2">
                {stats.requestsByDay.slice(-14).map((d: any, i: number) => (
                  <div key={i} className="flex items-center gap-3">
                    <span className="text-[12px] text-muted-foreground w-16 shrink-0">{d.date}</span>
                    <div className="flex-1 h-5 bg-muted rounded relative overflow-hidden">
                      <div
                        className="absolute inset-y-0 left-0 bg-brand/20 rounded transition-all"
                        style={{
                          width: `${Math.min((d.requests / Math.max(...stats.requestsByDay.slice(-14).map((x: any) => x.requests))) * 100, 100)}%`
                        }}
                      />
                    </div>
                    <span className="text-[12px] font-mono w-20 text-right">{d.requests}</span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-[13px] text-muted-foreground">No usage data yet</p>
            )}
          </div>
        </div>

        <div className="mt-8 rounded-xl border bg-card p-5">
          <h3 className="text-[13px] font-semibold mb-3">Quick Start</h3>
          <div className="space-y-2 text-[13px] text-muted-foreground">
            <p>1. Create an API key from the <a href="/api-keys" className="text-foreground underline">API Keys</a> page</p>
            <p>2. Use it as the Bearer token in your requests:</p>
            <pre className="bg-muted p-3 rounded-lg text-[12px] mt-2 overflow-x-auto">
              <code>{`curl https://your-gateway.com/v1/chat/completions \\
  -H "Authorization: Bearer ag_..." \\
  -H "Content-Type: application/json" \\
  -d '{
    "model": "gpt-4o-mini",
    "messages": [{"role": "user", "content": "Hello!"}]
  }'`}</code>
            </pre>
          </div>
        </div>
      </div>
  );
}
