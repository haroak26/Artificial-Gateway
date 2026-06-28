import { useState } from "react";
import { Activity, Database, DollarSign } from "lucide-react";
import {
  Container,
  Section,
  PageHeader,
  Panel,
  PanelHeader,
  PanelTitle,
  PanelBody,
  Stat,
  Tag,
} from "@/components/system";

const usageByModel = [
  { model: "gpt-4o", requests: 45230, tokens: 12400000, cost: 98.20 },
  { model: "claude-3-5-sonnet", requests: 28100, tokens: 8900000, cost: 72.40 },
  { model: "gpt-4o-mini", requests: 22100, tokens: 4200000, cost: 2.10 },
  { model: "gemini-2.5-pro", requests: 15400, tokens: 6100000, cost: 45.30 },
  { model: "deepseek-v3", requests: 12300, tokens: 15800000, cost: 4.50 },
  { model: "mistral-large", requests: 8900, tokens: 3200000, cost: 18.70 },
  { model: "llama-3-70b", requests: 5600, tokens: 2100000, cost: 8.40 },
  { model: "qwen-2.5-72b", requests: 3200, tokens: 980000, cost: 3.20 },
];

export default function Usage() {
  const [period, setPeriod] = useState<"7d" | "30d" | "90d">("30d");

  return (
    <div className="flex-1">
      <PageHeader
        title="Usage"
        subtitle="Detailed usage breakdown by model and time period"
        actions={
          <div className="flex items-center gap-1">
            {(["7d", "30d", "90d"] as const).map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setPeriod(p)}
                className={`h-7 px-2.5 text-xs font-medium border transition-colors ${
                  period === p
                    ? "bg-foreground text-background border-foreground"
                    : "bg-background text-muted-foreground hover:text-foreground border-border"
                }`}
              >
                {p}
              </button>
            ))}
          </div>
        }
      />

      <Section size="tight">
        <Container className="space-y-5">
          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            <Stat icon={<Activity className="h-3.5 w-3.5" />} label="Total Requests" value="142,593" />
            <Stat icon={<Database className="h-3.5 w-3.5" />} label="Total Tokens" value="48.2M" />
            <Stat icon={<DollarSign className="h-3.5 w-3.5" />} label="Total Cost" value="$342.50" />
          </div>

          <Panel>
            <PanelHeader>
              <PanelTitle>Usage by Model</PanelTitle>
            </PanelHeader>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-border font-mono text-[10px] font-medium uppercase tracking-[0.1em] text-muted-foreground">
                    <th className="px-5 py-3 font-medium">Model</th>
                    <th className="px-5 py-3 font-medium">Requests</th>
                    <th className="px-5 py-3 font-medium">Tokens</th>
                    <th className="px-5 py-3 font-medium">Cost</th>
                    <th className="px-5 py-3 font-medium">Share</th>
                  </tr>
                </thead>
                <tbody className="font-mono">
                  {usageByModel.map((m) => {
                    const share = ((m.requests / 142593) * 100).toFixed(1);
                    return (
                      <tr key={m.model} className="border-b border-border transition-colors hover:bg-muted/30">
                        <td className="px-5 py-3">{m.model}</td>
                        <td className="px-5 py-3 text-muted-foreground">{m.requests.toLocaleString()}</td>
                        <td className="px-5 py-3 text-muted-foreground">{m.tokens.toLocaleString()}</td>
                        <td className="px-5 py-3 text-muted-foreground">${m.cost.toFixed(2)}</td>
                        <td className="px-5 py-3">
                          <div className="flex items-center gap-2">
                            <div className="h-1.5 w-16 bg-muted">
                              <div className="h-full bg-foreground/20" style={{ width: `${share}%` }} />
                            </div>
                            <span className="text-muted-foreground">{share}%</span>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Panel>
        </Container>
      </Section>
    </div>
  );
}
