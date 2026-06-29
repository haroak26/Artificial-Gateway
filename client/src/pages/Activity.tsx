import { History } from "lucide-react";
import {
  Container,
  Section,
  PageHeader,
  Panel,
  PanelHeader,
  PanelTitle,
  PanelBody,
} from "@/components/system";

export default function Activity() {
  return (
    <div className="flex-1">
      <PageHeader
        title="Activity"
        subtitle="Recent activity across your workspace"
        width="full"
      />

      <Section size="tight">
        <Container width="full" className="space-y-5">
          <Panel>
            <PanelHeader>
              <PanelTitle>Recent Events</PanelTitle>
            </PanelHeader>
            <PanelBody>
              <div className="flex flex-col items-center gap-2 py-8">
                <History className="h-8 w-8 text-muted-foreground/40" />
                <p className="text-xs text-muted-foreground">No recent activity</p>
              </div>
            </PanelBody>
          </Panel>
        </Container>
      </Section>
    </div>
  );
}
