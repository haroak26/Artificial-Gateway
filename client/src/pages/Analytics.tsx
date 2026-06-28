import { Activity, Database, DollarSign, TrendingUp } from "lucide-react";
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

const topModels = [
  { name: "gpt-4o", requests: 45230, tokens: "12.4M", cost: "$98.20" },
  { name: "claude-3-5-sonnet", requests: 28100, tokens: "8.9M", cost: "$72.40" },
  { name: "gpt-4o-mini", requests: 22100, tokens: "4.2M", cost: "$2.10" },
  { name: "gemini-2.5-pro", requests: 15400, tokens: "6.1M", cost: "$45.30" },
  { name: "deepseek-v3", requests: 12300, tokens: "15.8M", cost: "$4.50" },
];

const dailyData = [
  { date: "Jun 13", requests: 4200, tokens: "1.2M" },
  { date: "Jun 14", requests: 3800, tokens: "1.0M" },
  { date: "Jun 15", requests: 5100, tokens: "1.5M" },
  { date: "Jun 16", requests: 4600, tokens: "1.3M" },
  { date: "Jun 17", requests: 4900, tokens: "1.4M" },
  { date: "Jun 18", requests: 5300, tokens: "1.6M" },
  { date: "Jun 19", requests: 4800, tokens: "1.3M" },
  { date: "Jun 20", requests: 5500, tokens: "1.7M" },
  { date: "Jun 21", requests: 5200, tokens: "1.5M" },
  { date: "Jun 22", requests: 4900, tokens: "1.4M" },
  { date: "Jun 23", requests: 6100, tokens: "1.9M" },
  { date: "Jun 24", requests: 5800, tokens: "1.7M" },
  { date: "Jun 25", requests: 6300, tokens: "2.0M" },
  { date: "Jun 26", requests: 6700, tokens: "2.1M" },
];

const maxReq = Math.max(...dailyData.map((d) => d.requests));

export default function Analytics() {
  return (
    <div className="flex-1">
      <PageHeader
        title="Analytics"
        subtitle="Detailed usage trends and performance metrics"
      />

      <Section size="tight">
        <Container className="space-y-5">
          <div className="grid grid-cols-1 gap-3 md:grid-cols-4">
            <Stat icon={<Activity className="h-3.5 w-3.5" />} label="Total Requests" value="142,593" />
            <Stat icon={<Database className="h-3.5 w-3.5" />} label="Total Tokens" value="48.2M" />
            <Stat icon={<DollarSign className="h-3.5 w-3.5" />} label="Total Cost" value="$342.50" />
            <Stat icon={<TrendingUp className="h-3.5 w-3.5" />} label="Avg. Daily" value="4,753" />
          </div>

          <Panel>
            <PanelHeader>
              <PanelTitle>Daily Requests (14 days)</PanelTitle>
            </PanelHeader>
            <PanelBody>
              <div className="space-y-1.5">
                {dailyData.map((d) => (
                  <div key={d.date} className="flex items-center gap-3">
                    <span className="w-16 shrink-0 text-xs text-muted-foreground">{d.date}</span>
                    <div className="flex-1">
                      <div
                        className="h-5 bg-foreground/10"
                        style={{ width: `${(d.requests / maxReq) * 100}%` }}
                      />
                    </div>
                    <span className="w-16 shrink-0 text-right text-xs font-mono text-muted-foreground">
                      {d.requests}
                    </span>
                  </div>
                ))}
              </div>
            </PanelBody>
          </Panel>

          <Panel>
            <PanelHeader>
              <PanelTitle>Top Models by Usage</PanelTitle>
            </PanelHeader>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-border font-mono text-[10px] font-medium uppercase tracking-[0.1em] text-muted-foreground">
                    <th className="px-5 py-3 font-medium">Model</th>
                    <th className="px-5 py-3 font-medium">Requests</th>
                    <th className="px-5 py-3 font-medium">Tokens</th>
                    <th className="px-5 py-3 font-medium">Cost</th>
                  </tr>
                </thead>
                <tbody className="font-mono">
                  {topModels.map((m) => (
                    <tr key={m.name} className="border-b border-border transition-colors hover:bg-muted/30">
                      <td className="px-5 py-3">{m.name}</td>
                      <td className="px-5 py-3 text-muted-foreground">{m.requests.toLocaleString()}</td>
                      <td className="px-5 py-3 text-muted-foreground">{m.tokens}</td>
                      <td className="px-5 py-3 text-muted-foreground">{m.cost}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Panel>
        </Container>
      </Section>
    </div>
  );
}
