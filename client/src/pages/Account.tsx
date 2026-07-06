import { LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SettingsPage } from "@/components/SettingsPage";
import { useAuth } from "@/hooks/use-auth";

export default function Account() {
  const { user, logout } = useAuth();

  return (
    <SettingsPage title="Account" subtitle="Manage your account settings">
      <SettingsPage.Section>
        <SettingsPage.Row label="Name" align="start">
          <span className="text-sm">{user?.name}</span>
        </SettingsPage.Row>
        <SettingsPage.Row label="Email" align="start">
          <span className="text-sm">{user?.email}</span>
        </SettingsPage.Row>
        <SettingsPage.Row label="Member since" align="start">
          <span className="text-sm">
            {user?.createdAt
              ? new Date(user.createdAt).toLocaleDateString("en-US", {
                  month: "long",
                  year: "numeric",
                })
              : "-"}
          </span>
        </SettingsPage.Row>
      </SettingsPage.Section>

      <SettingsPage.Section title="Plan">
        <SettingsPage.Row
          label="Pro Plan"
          hint="$20 / month · 1M requests included"
        >
          <span className="text-xs text-muted-foreground">Current</span>
        </SettingsPage.Row>
      </SettingsPage.Section>

      <SettingsPage.Section title="Sign Out" description="Sign out of your account on this device">
        <SettingsPage.Row label="">
          <Button variant="destructive" size="sm" onClick={logout}>
            <LogOut className="h-3.5 w-3.5" />
            Sign Out
          </Button>
        </SettingsPage.Row>
      </SettingsPage.Section>
    </SettingsPage>
  );
}
