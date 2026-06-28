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
} from "@/components/system";

const modelData = [
  { model: "gpt-4o", requests: 45230, tokens: 12400000, cost: 98.20 },
  { model: "claude-3-5-sonnet", requests: 28100, tokens: 8900000, cost: 72.40 },
  { model: "gpt-4o-mini", requests: 22100, tokens: 4200000, cost: 2.10 },
  { model: "gemini-2.5-pro", requests: 15400, tokens: 6100000, cost: 45.30 },
  { model: "deepseek-v3", requests: 12300, tokens: 15800000, cost: 4.50 },
];

const dailyData = [
  { date: "Jun 20", requests: 5500, tokens: 1700000, cost: 14.20 },
  { date: "Jun 21", requests: 5200, tokens: 1500000, cost: 12.80 },
  { date: "Jun 22", requests: 4900, tokens: 1400000, cost: 11.50 },
  { date: "Jun 23", requests: 6100, tokens: 1900000, cost: 16.30 },
  { date: "Jun 24", requests: 5800, tokens: 1700000, cost: 14.90 },
  { date: "Jun 25", requests: 6300, tokens: 2000000, cost: 17.10 },
  { date: "Jun 26", requests: 6700, tokens: 2100000, cost: 18.50 },
];

export default function UsageLogs() {
  const [days, setDays] = useState(7);

  return (
    <div className="flex-1">
      <PageHeader
        title="Logs"
        subtitle="Detailed usage statistics and history"
        actions={
          <div className="flex items-center gap-1">
            {([7, 30, 90] as const).map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => setDays(d)}
                className={`h-7 px-2.5 text-xs font-medium border transition-colors ${
                  days === d
                    ? "bg-foreground text-background border-foreground"
                    : "bg-background text-muted-foreground hover:text-foreground border-border"
                }`}
              >
                {d}d
              </button>
            ))}
          </div>
        }
      />

      <Section size="tight">
        <Container className="space-y-5">
          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            <Stat icon={<Activity className="h-3.5 w-3.5" />} label="Total Requests" value="45,700" />
            <Stat icon={<Database className="h-3.5 w-3.5" />} label="Total Tokens" value="12.3M" />
            <Stat icon={<DollarSign className="h-3.5 w-3.5" />} label="Total Cost" value="$108.30" />
          </div>

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            <Panel>
              <PanelHeader>
                <PanelTitle>Requests by Model</PanelTitle>
              </PanelHeader>
              <div className="divide-y divide-border">
                {modelData.map((m) => (
                  <div key={m.model} className="flex items-center justify-between px-5 py-3">
                    <code className="font-mono text-xs">{m.model}</code>
                    <div className="flex items-center gap-4">
                      <span className="text-xs text-muted-foreground">{m.requests.toLocaleString()} req</span>
                      <span className="text-xs text-muted-foreground">{m.tokens.toLocaleString()} tok</span>
                      <span className="font-mono text-xs">${m.cost.toFixed(2)}</span>
                    </div>
                  </div>
                ))}
              </div>
            </Panel>

            <Panel>
              <PanelHeader>
                <PanelTitle>Daily Breakdown</PanelTitle>
              </PanelHeader>
              <div className="divide-y divide-border">
                {dailyData.map((d) => (
                  <div key={d.date} className="flex items-center justify-between px-5 py-3">
                    <span className="text-xs text-muted-foreground">{d.date}</span>
                    <div className="flex items-center gap-4">
                      <span className="text-xs">{d.requests.toLocaleString()} req</span>
                      <span className="text-xs text-muted-foreground">{d.tokens.toLocaleString()} tok</span>
                      <span className="font-mono text-xs">${d.cost.toFixed(2)}</span>
                    </div>
                  </div>
                ))}
              </div>
            </Panel>
          </div>
        </Container>
      </Section>
    </div>
  );
}
