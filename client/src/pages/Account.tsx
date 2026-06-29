import { LogOut } from "lucide-react";
import {
  Container,
  Section,
  PageHeader,
  Panel,
  PanelHeader,
  PanelTitle,
  PanelDescription,
  PanelBody,
} from "@/components/system";
import { useAuth } from "@/hooks/use-auth";

export default function Account() {
  const { user, logout } = useAuth();

  return (
    <div className="flex-1">
      <PageHeader
        title="Account"
        subtitle="Manage your account settings"
        width="full"
      />

      <Section size="tight">
        <Container width="full" className="space-y-5">
          <Panel>
            <PanelHeader>
              <PanelTitle>Profile</PanelTitle>
            </PanelHeader>
            <PanelBody className="space-y-4">
              <div>
                <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                  Name
                </p>
                <p className="mt-1 text-sm">{user?.name}</p>
              </div>
              <div>
                <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                  Email
                </p>
                <p className="mt-1 text-sm">{user?.email}</p>
              </div>
              <div>
                <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                  Member since
                </p>
                <p className="mt-1 text-sm">
                  {user?.createdAt
                    ? new Date(user.createdAt).toLocaleDateString("en-US", { month: "long", year: "numeric" })
                    : "-"}
                </p>
              </div>
            </PanelBody>
          </Panel>

          <Panel>
            <PanelHeader>
              <PanelTitle>Plan</PanelTitle>
            </PanelHeader>
            <PanelBody>
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium">Pro Plan</p>
                  <p className="text-xs text-muted-foreground">
                    $20 / month &middot; 1M requests included
                  </p>
                </div>
                <span className="text-xs text-muted-foreground">
                  Current
                </span>
              </div>
            </PanelBody>
          </Panel>

          <Panel>
            <PanelHeader>
              <div>
                <PanelTitle>Sign Out</PanelTitle>
                <PanelDescription className="mt-0.5">
                  Sign out of your account on this device
                </PanelDescription>
              </div>
            </PanelHeader>
            <PanelBody>
              <button
                type="button"
                onClick={logout}
                className="inline-flex h-9 items-center gap-1.5 rounded-md border border-destructive/30 bg-background px-4 text-xs font-medium text-destructive transition-colors hover:bg-destructive/5"
              >
                <LogOut className="h-3.5 w-3.5" />
                Sign Out
              </button>
            </PanelBody>
          </Panel>
        </Container>
      </Section>
    </div>
  );
}
