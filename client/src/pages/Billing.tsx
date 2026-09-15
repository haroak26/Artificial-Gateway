import { useEffect } from "react";
import { CreditCard, DollarSign, FileText } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";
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

const PLAN_LABELS: Record<string, { label: string; requests: string; price: string }> = {
  free: { label: "Free", requests: "10K requests included", price: "$0/month" },
  starter: { label: "Starter", requests: "100K requests included", price: "$10/month" },
  pro: { label: "Pro", requests: "1M requests included", price: "$30/month" },
  max: { label: "Max", requests: "10M requests included", price: "$100/month" },
};

export default function Billing() {
  const { user } = useAuth();
  const plan = user?.plan || "free";
  const planInfo = PLAN_LABELS[plan] || PLAN_LABELS.free;

  useEffect(() => {
    window.localStorage.setItem("ag.activeWorkspaceId", plan);
  }, [plan]);

  const { data: usage } = useQuery<any>({
    queryKey: ["/api/me/plan"],
  });

  return (
    <div className="flex-1">
      <PageHeader
        title="Billing"
        subtitle="Manage your subscription and payment history"
        width="full"
      />

      <Section size="tight">
        <Container width="full" className="space-y-5">
          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            <Stat icon={<DollarSign className="h-3.5 w-3.5" />} label="Monthly Spend" value="$0.00" />
            <Stat icon={<CreditCard className="h-3.5 w-3.5" />} label="Current Plan" value={planInfo.label} />
            <Stat icon={<FileText className="h-3.5 w-3.5" />} label="Invoices" value="0" />
          </div>

          <Panel>
            <PanelHeader>
              <div>
                <PanelTitle>Current Plan</PanelTitle>
                <PanelDescription className="mt-0.5">
                  You are on the {planInfo.label} plan
                </PanelDescription>
              </div>
            </PanelHeader>
            <PanelBody>
              <div className="flex items-center justify-between">
                <div className="space-y-1">
                  <p className="text-sm font-medium">{planInfo.label} Plan &middot; {planInfo.price}</p>
                  <p className="text-xs text-muted-foreground">
                    {planInfo.requests}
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
            <PanelBody>
              <div className="flex flex-col items-center gap-2 py-8">
                <FileText className="h-8 w-8 text-muted-foreground/40" />
                <p className="text-xs text-muted-foreground">No invoices yet</p>
              </div>
            </PanelBody>
          </Panel>
        </Container>
      </Section>
    </div>
  );
}
