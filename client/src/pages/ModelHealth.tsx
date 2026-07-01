import { useQuery } from "@tanstack/react-query";
import { CheckCircle2, XCircle, Cpu } from "lucide-react";
import {
  Container,
  Section,
  PageHeader,
  Panel,
  PanelHeader,
  PanelTitle,
  PanelDescription,
} from "@/components/system";

type ModelHealthEntry = {
  id: number;
  providerId: number;
  providerName: string;
  providerLogoUrl: string | null;
  modelId: string;
  displayName: string;
  isEnabled: boolean;
  contextLength: number;
};

export default function ModelHealth() {
  const { data: models = [], isLoading } = useQuery<ModelHealthEntry[]>({
    queryKey: ["/api/models"],
  });

  return (
    <div className="flex-1">
      <PageHeader
        title="Model Health"
        subtitle="Availability and status of all configured models"
        width="full"
      />

      <Section size="tight">
        <Container width="full" className="space-y-5">
          <Panel>
            <PanelHeader>
              <div>
                <PanelTitle>Model Status</PanelTitle>
                <PanelDescription className="mt-0.5">
                  All models configured across your providers
                </PanelDescription>
              </div>
            </PanelHeader>

            {isLoading ? (
              <div className="p-8 text-center text-muted-foreground text-sm">Loading...</div>
            ) : models.length === 0 ? (
              <div className="flex flex-col items-center gap-2 py-10">
                <Cpu className="h-8 w-8 text-muted-foreground/30" />
                <p className="text-xs text-muted-foreground">No models configured yet.</p>
              </div>
            ) : (
              <div className="divide-y divide-border">
                <div className="grid grid-cols-5 px-5 py-2.5 bg-muted/30">
                  <span className="col-span-2 text-[11px] font-medium text-muted-foreground uppercase tracking-wider">Model</span>
                  <span className="text-[11px] font-medium text-muted-foreground uppercase tracking-wider">Provider</span>
                  <span className="text-[11px] font-medium text-muted-foreground uppercase tracking-wider text-right">Context</span>
                  <span className="text-[11px] font-medium text-muted-foreground uppercase tracking-wider text-right">Status</span>
                </div>
                {models.map((m) => (
                  <div key={m.id} className="grid grid-cols-5 items-center px-5 py-4">
                    <div className="col-span-2 flex items-center gap-2.5">
                      <div>
                        <p className="text-sm font-medium">{m.displayName}</p>
                        <code className="text-[11px] font-mono text-muted-foreground">{m.modelId}</code>
                      </div>
                    </div>
                    <div className="text-sm text-muted-foreground">{m.providerName}</div>
                    <div className="text-right text-sm font-mono">
                      {m.contextLength.toLocaleString()}
                    </div>
                    <div className="text-right">
                      {m.isEnabled ? (
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-green-700 dark:text-green-400">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Enabled
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-red-700 dark:text-red-400">
                          <XCircle className="h-3.5 w-3.5" />
                          Disabled
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Panel>
        </Container>
      </Section>
    </div>
  );
}
