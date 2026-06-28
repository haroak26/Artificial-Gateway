import { useState } from "react";
import { Search, ArrowUpRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Container,
  Section,
  PageHeader,
  Panel,
  PanelHeader,
  PanelTitle,
  PanelBody,
  Tag,
} from "@/components/system";

const traces = [
  { id: "req_a1b2c3", model: "gpt-4o", duration: "1.2s", tokens: 450, cost: "$0.0090", status: 200, timestamp: "2025-06-26T14:32:10Z", ip: "203.0.113.42" },
  { id: "req_d4e5f6", model: "claude-3-5-sonnet", duration: "2.4s", tokens: 1200, cost: "$0.0150", status: 200, timestamp: "2025-06-26T14:28:00Z", ip: "198.51.100.17" },
  { id: "req_g7h8i9", model: "gpt-4o-mini", duration: "0.3s", tokens: 85, cost: "$0.0001", status: 429, timestamp: "2025-06-26T14:15:33Z", ip: "203.0.113.55" },
  { id: "req_j0k1l2", model: "gemini-2.5-pro", duration: "3.1s", tokens: 3200, cost: "$0.0336", status: 200, timestamp: "2025-06-26T13:55:00Z", ip: "192.0.2.88" },
  { id: "req_m3n4o5", model: "deepseek-v3", duration: "4.5s", tokens: 8900, cost: "$0.0025", status: 200, timestamp: "2025-06-26T13:20:00Z", ip: "198.51.100.33" },
];

export default function Tracking() {
  const [search, setSearch] = useState("");

  const filtered = traces.filter(
    (t) => t.id.includes(search) || t.model.includes(search),
  );

  return (
    <div className="flex-1">
      <PageHeader
        title="Tracking"
        subtitle="Trace individual requests and monitor latency"
      />

      <Section size="tight">
        <Container className="space-y-5">
          <Panel>
            <PanelHeader>
              <PanelTitle>Request Traces</PanelTitle>
              <div className="relative">
                <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search by ID or model..."
                  className="h-8 w-56 border border-border bg-background pl-8 pr-3 text-xs outline-none focus:border-foreground/30"
                />
              </div>
            </PanelHeader>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-border font-mono text-[10px] font-medium uppercase tracking-[0.1em] text-muted-foreground">
                    <th className="px-5 py-3 font-medium">Request ID</th>
                    <th className="px-5 py-3 font-medium">Time</th>
                    <th className="px-5 py-3 font-medium">Model</th>
                    <th className="px-5 py-3 font-medium">Duration</th>
                    <th className="px-5 py-3 font-medium">Tokens</th>
                    <th className="px-5 py-3 font-medium">Cost</th>
                    <th className="px-5 py-3 font-medium">Status</th>
                    <th className="px-5 py-3 font-medium">IP</th>
                  </tr>
                </thead>
                <tbody className="font-mono">
                  {filtered.map((t) => (
                    <tr key={t.id} className="border-b border-border transition-colors hover:bg-muted/30">
                      <td className="px-5 py-3 text-foreground">{t.id}</td>
                      <td className="px-5 py-3 text-muted-foreground">
                        {new Date(t.timestamp).toLocaleTimeString()}
                      </td>
                      <td className="px-5 py-3">{t.model}</td>
                      <td className="px-5 py-3 text-muted-foreground">{t.duration}</td>
                      <td className="px-5 py-3 text-muted-foreground">{t.tokens.toLocaleString()}</td>
                      <td className="px-5 py-3 text-muted-foreground">{t.cost}</td>
                      <td className="px-5 py-3">
                        <Tag variant={t.status === 200 ? "default" : "destructive"}>
                          {t.status}
                        </Tag>
                      </td>
                      <td className="px-5 py-3 text-muted-foreground">{t.ip}</td>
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
