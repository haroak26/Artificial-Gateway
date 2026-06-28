import { CreditCard, DollarSign, FileText, Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Container,
  Section,
  PageHeader,
  Panel,
  PanelHeader,
  PanelTitle,
  PanelDescription,
  PanelBody,
  Stat,
  Tag,
} from "@/components/system";

const invoices = [
  { id: "INV-001", date: "Jun 1, 2025", amount: "$89.50", status: "paid" as const, plan: "Pro" },
  { id: "INV-002", date: "May 1, 2025", amount: "$89.50", status: "paid" as const, plan: "Pro" },
  { id: "INV-003", date: "Apr 1, 2025", amount: "$89.50", status: "paid" as const, plan: "Pro" },
  { id: "INV-004", date: "Mar 1, 2025", amount: "$20.00", status: "paid" as const, plan: "Pro" },
  { id: "INV-005", date: "Feb 1, 2025", amount: "$0.00", status: "paid" as const, plan: "Free" },
];

export default function Billing() {
  return (
    <div className="flex-1">
      <PageHeader
        title="Billing"
        subtitle="Manage your subscription and payment history"
      />

      <Section size="tight">
        <Container className="space-y-5">
          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            <Stat icon={<DollarSign className="h-3.5 w-3.5" />} label="Monthly Spend" value="$342.50" />
            <Stat icon={<CreditCard className="h-3.5 w-3.5" />} label="Current Plan" value="Pro" />
            <Stat icon={<FileText className="h-3.5 w-3.5" />} label="Invoices" value="5" />
          </div>

          <Panel>
            <PanelHeader>
              <div>
                <PanelTitle>Current Plan</PanelTitle>
                <PanelDescription className="mt-0.5">
                  You are on the Pro plan
                </PanelDescription>
              </div>
            </PanelHeader>
            <PanelBody>
              <div className="flex items-center justify-between">
                <div className="space-y-1">
                  <p className="text-sm font-medium">Pro Plan &middot; $20/month</p>
                  <p className="text-xs text-muted-foreground">
                    1M requests included &middot; $0.001 per additional request
                  </p>
                </div>
                <Tag variant="solid">Current</Tag>
              </div>
            </PanelBody>
          </Panel>

          <Panel>
            <PanelHeader>
              <PanelTitle>Invoices</PanelTitle>
            </PanelHeader>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-border font-mono text-[10px] font-medium uppercase tracking-[0.1em] text-muted-foreground">
                    <th className="px-5 py-3 font-medium">Invoice</th>
                    <th className="px-5 py-3 font-medium">Date</th>
                    <th className="px-5 py-3 font-medium">Plan</th>
                    <th className="px-5 py-3 font-medium">Amount</th>
                    <th className="px-5 py-3 font-medium">Status</th>
                    <th className="px-5 py-3 font-medium" />
                  </tr>
                </thead>
                <tbody className="font-mono">
                  {invoices.map((inv) => (
                    <tr key={inv.id} className="border-b border-border transition-colors hover:bg-muted/30">
                      <td className="px-5 py-3">{inv.id}</td>
                      <td className="px-5 py-3 text-muted-foreground">{inv.date}</td>
                      <td className="px-5 py-3 text-muted-foreground">{inv.plan}</td>
                      <td className="px-5 py-3">{inv.amount}</td>
                      <td className="px-5 py-3">
                        <Tag variant={inv.status === "paid" ? "default" : "destructive"}>
                          {inv.status}
                        </Tag>
                      </td>
                      <td className="px-5 py-3">
                        <button
                          type="button"
                          className="flex items-center gap-1 text-muted-foreground hover:text-foreground transition-colors"
                        >
                          <Download className="h-3 w-3" />
                        </button>
                      </td>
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
