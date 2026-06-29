import { Mail, Crown } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { TextInput } from "@/components/text-input";
import {
  Container,
  Section,
  PageHeader,
  Panel,
  PanelHeader,
  PanelTitle,
  PanelDescription,
  PanelBody,
  Tag,
} from "@/components/system";

export default function Team() {
  const { user } = useAuth();

  return (
    <div className="flex-1">
      <PageHeader
        title="Team"
        subtitle="Manage workspace members and roles"
        width="full"
      />

      <Section size="tight">
        <Container width="full" className="space-y-5">
          <Panel>
            <PanelHeader>
              <div>
                <PanelTitle>Invite Member</PanelTitle>
                <PanelDescription className="mt-0.5">
                  Send an invite to join your workspace
                </PanelDescription>
              </div>
            </PanelHeader>
            <PanelBody>
              <div className="flex flex-col gap-2.5 md:flex-row md:items-center">
                <TextInput
                  type="email"
                  placeholder="colleague@company.com"
                  className="flex-1"
                />
                <button
                  type="button"
                  className="inline-flex h-9 items-center gap-1.5 rounded-md border border-border bg-background px-4 text-xs font-medium text-foreground transition-colors hover:bg-muted"
                >
                  <Mail className="h-3.5 w-3.5" />
                  Send Invite
                </button>
              </div>
            </PanelBody>
          </Panel>

          <Panel>
            <PanelHeader>
              <PanelTitle>Members (1)</PanelTitle>
            </PanelHeader>
            <div className="divide-y divide-border">
              <div className="flex items-center justify-between px-5 py-4">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="flex size-8 shrink-0 items-center justify-center bg-muted text-xs font-medium">
                    {(user?.displayName || user?.username || "U").charAt(0).toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-medium">{user?.displayName || user?.username}</p>
                      <Crown className="h-3 w-3 text-yellow-500" />
                    </div>
                    <p className="text-xs text-muted-foreground">{user?.email}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <Tag variant="solid">owner</Tag>
                </div>
              </div>
            </div>
          </Panel>
        </Container>
      </Section>
    </div>
  );
}
