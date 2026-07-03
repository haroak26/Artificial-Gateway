import { useState } from "react";
import { SettingsPage } from "@/components/SettingsPage";

export default function Settings() {
  const [workspaceName, setWorkspaceName] = useState("Default Organization");
  const [saved, setSaved] = useState(false);

  const save = () => {
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  return (
    <SettingsPage
      title="Settings"
      subtitle="Configure your workspace preferences"
      onSave={save}
    >
      <SettingsPage.Section>
        <SettingsPage.Row label="Workspace Name" stack>
          <SettingsPage.Input
            type="text"
            value={workspaceName}
            onChange={(e) => setWorkspaceName(e.target.value)}
          />
        </SettingsPage.Row>
      </SettingsPage.Section>

      <SettingsPage.Section title="Rate Limits" description="Default rate limits for API requests">
        <SettingsPage.Row
          label="Requests per minute"
          hint="Maximum API requests per minute"
        >
          <code className="font-mono text-sm">10,000</code>
        </SettingsPage.Row>
        <SettingsPage.Row
          label="Tokens per minute"
          hint="Maximum tokens processed per minute"
        >
          <code className="font-mono text-sm">5,000,000</code>
        </SettingsPage.Row>
      </SettingsPage.Section>

      <SettingsPage.Section title="Danger Zone" description="Irreversible workspace actions">
        <SettingsPage.Row
          label="Delete workspace"
          hint="Permanently delete this workspace and all data"
        >
          <SettingsPage.Save
            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            showCheck={false}
          >
            Delete
          </SettingsPage.Save>
        </SettingsPage.Row>
      </SettingsPage.Section>
    </SettingsPage>
  );
}
