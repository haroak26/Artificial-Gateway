import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useWorkspace } from "@/contexts/workspace-context";
import { Activity, BarChart3, DollarSign, Search } from "lucide-react";

export default function UsageLogs() {
  const { activeWorkspaceId } = useWorkspace();
  const [days, setDays] = useState(7);

  const { data: usage } = useQuery<any>({
    queryKey: [`/api/workspaces/${activeWorkspaceId}/usage`, { days }],
    enabled: !!activeWorkspaceId,
    queryFn: async () => {
      const res = await fetch(`/api/workspaces/${activeWorkspaceId}/usage?days=${days}`, {
        credentials: "include",
      });
      return res.json();
    },
  });

  return (
      <div className="max-w-5xl">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-xl font-semibold tracking-tight">Usage Logs</h1>
            <p className="text-[13px] text-muted-foreground mt-1">
              Detailed usage statistics and history.
            </p>
          </div>
          <div className="flex items-center gap-2">
            {[7, 30, 90].map((d) => (
              <button
                key={d}
                onClick={() => setDays(d)}
                className={`h-8 px-3 rounded-lg text-[12px] font-medium border transition-colors ${
                    days === d
                      ? "bg-brand text-brand-foreground border-brand"
                      : "bg-background text-muted-foreground hover:text-foreground"
                }`}
              >
                {d}d
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
          <div className="rounded-xl border bg-card p-5">
            <div className="flex items-center gap-2 mb-2">
              <Activity className="h-4 w-4 text-muted-foreground" strokeWidth={1.5} />
              <span className="text-[12px] font-medium text-muted-foreground">Total Requests</span>
            </div>
            <p className="text-2xl font-semibold">{(usage?.totalRequests ?? 0).toLocaleString()}</p>
          </div>
          <div className="rounded-xl border bg-card p-5">
            <div className="flex items-center gap-2 mb-2">
              <BarChart3 className="h-4 w-4 text-muted-foreground" strokeWidth={1.5} />
              <span className="text-[12px] font-medium text-muted-foreground">Total Tokens</span>
            </div>
            <p className="text-2xl font-semibold">{(usage?.totalTokens ?? 0).toLocaleString()}</p>
          </div>
          <div className="rounded-xl border bg-card p-5">
            <div className="flex items-center gap-2 mb-2">
              <DollarSign className="h-4 w-4 text-muted-foreground" strokeWidth={1.5} />
              <span className="text-[12px] font-medium text-muted-foreground">Total Cost</span>
            </div>
            <p className="text-2xl font-semibold">${(usage?.totalCostUsd ?? 0).toFixed(4)}</p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="rounded-xl border bg-card p-5">
            <h3 className="text-[13px] font-semibold mb-3">Requests by Model</h3>
            {usage?.requestsByModel?.length > 0 ? (
              <div className="space-y-2">
                {usage.requestsByModel.map((m: any, i: number) => (
                  <div key={i} className="flex items-center justify-between py-1.5 border-b border-border/40 last:border-0">
                    <code className="text-[12px] font-mono">{m.modelName}</code>
                    <div className="flex items-center gap-4">
                      <span className="text-[12px] text-muted-foreground">{m.requests} req</span>
                      <span className="text-[12px] font-medium">{m.tokens.toLocaleString()} tok</span>
                      <span className="text-[12px] font-mono">${Number(m.cost).toFixed(4)}</span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-[13px] text-muted-foreground">No usage data for this period.</p>
            )}
          </div>

          <div className="rounded-xl border bg-card p-5">
            <h3 className="text-[13px] font-semibold mb-3">Daily Breakdown</h3>
            {usage?.requestsByDay?.length > 0 ? (
              <div className="space-y-2">
                {usage.requestsByDay.map((d: any, i: number) => (
                  <div key={i} className="flex items-center justify-between py-1.5 border-b border-border/40 last:border-0">
                    <span className="text-[12px] text-muted-foreground">{d.date}</span>
                    <div className="flex items-center gap-4">
                      <span className="text-[12px]">{d.requests} req</span>
                      <span className="text-[12px] text-muted-foreground">{d.tokens.toLocaleString()} tok</span>
                      <span className="text-[12px] font-mono">${Number(d.cost).toFixed(4)}</span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-[13px] text-muted-foreground">No usage data for this period.</p>
            )}
          </div>
        </div>
      </div>
  );
}
