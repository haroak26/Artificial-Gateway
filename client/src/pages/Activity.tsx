import {
  Container,
  Section,
  PageHeader,
  Panel,
  PanelHeader,
  PanelTitle,
  PanelBody,
  Tag,
  Dot,
} from "@/components/system";

const events = [
  { id: 1, action: "API Key created", detail: "sk-ag-****", user: "you", time: "2 mins ago", type: "key" },
  { id: 2, action: "Model enabled", detail: "gpt-4o", user: "you", time: "15 mins ago", type: "model" },
  { id: 3, action: "Usage limit updated", detail: "$500 monthly cap", user: "you", time: "1 hour ago", type: "billing" },
  { id: 4, action: "Team member invited", detail: "alice@example.com", user: "you", time: "3 hours ago", type: "team" },
  { id: 5, action: "API Key rotated", detail: "sk-ag-****", user: "you", time: "1 day ago", type: "key" },
  { id: 6, action: "Provider added", detail: "Anthropic", user: "system", time: "2 days ago", type: "provider" },
  { id: 7, action: "Billing invoice paid", detail: "$89.50", user: "system", time: "5 days ago", type: "billing" },
  { id: 8, action: "Team member removed", detail: "bob@example.com", user: "admin", time: "1 week ago", type: "team" },
];

const typeVariant: Record<string, "default" | "outline" | "solid" | "destructive"> = {
  key: "outline",
  model: "default",
  billing: "solid",
  team: "default",
  provider: "outline",
};

export default function Activity() {
  return (
    <div className="flex-1">
      <PageHeader
        title="Activity"
        subtitle="Recent activity across your workspace"
      />

      <Section size="tight">
        <Container className="space-y-5">
          <Panel>
            <PanelHeader>
              <PanelTitle>Recent Events</PanelTitle>
            </PanelHeader>
            <div className="divide-y divide-border">
              {events.map((event) => (
                <div key={event.id} className="flex items-start gap-4 px-5 py-4">
                  <Dot tone="primary" className="mt-2 shrink-0" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-medium">{event.action}</p>
                      <Tag variant={typeVariant[event.type] || "default"}>
                        {event.type}
                      </Tag>
                    </div>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {event.detail} &middot; by {event.user}
                    </p>
                  </div>
                  <span className="shrink-0 text-xs text-muted-foreground">
                    {event.time}
                  </span>
                </div>
              ))}
            </div>
          </Panel>
        </Container>
      </Section>
    </div>
  );
}
