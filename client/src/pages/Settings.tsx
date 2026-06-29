import { useState } from "react";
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

export default function Settings() {
  const [workspaceName, setWorkspaceName] = useState("Default Organization");
  const [saved, setSaved] = useState(false);

  const save = () => {
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  return (
    <div className="flex-1">
      <PageHeader
        title="Settings"
        subtitle="Configure your workspace preferences"
        width="full"
      />

      <Section size="tight">
        <Container width="full" className="space-y-5">
          <Panel>
            <PanelHeader>
              <div>
                <PanelTitle>General</PanelTitle>
                <PanelDescription className="mt-0.5">
                  Workspace name and display preferences
                </PanelDescription>
              </div>
            </PanelHeader>
            <PanelBody className="space-y-4">
              <div>
                <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                  Workspace Name
                </p>
                <div className="mt-1.5 flex items-center gap-2">
                  <TextInput
                    type="text"
                    value={workspaceName}
                    onChange={(e) => setWorkspaceName(e.target.value)}
                    className="flex-1"
                  />
                  <button
                    type="button"
                    onClick={save}
                    className="inline-flex h-9 items-center rounded-md border border-border bg-background px-4 text-xs font-medium text-foreground transition-colors hover:bg-muted"
                  >
                    {saved ? "Saved" : "Save"}
                  </button>
                </div>
              </div>
            </PanelBody>
          </Panel>

          <Panel>
            <PanelHeader>
              <div>
                <PanelTitle>Rate Limits</PanelTitle>
                <PanelDescription className="mt-0.5">
                  Default rate limits for API requests
                </PanelDescription>
              </div>
            </PanelHeader>
            <PanelBody className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium">Requests per minute</p>
                  <p className="text-xs text-muted-foreground">Maximum API requests per minute</p>
                </div>
                <code className="font-mono text-sm">10,000</code>
              </div>
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium">Tokens per minute</p>
                  <p className="text-xs text-muted-foreground">Maximum tokens processed per minute</p>
                </div>
                <code className="font-mono text-sm">5,000,000</code>
              </div>
            </PanelBody>
          </Panel>

          <Panel>
            <PanelHeader>
              <div>
                <PanelTitle>Danger Zone</PanelTitle>
                <PanelDescription className="mt-0.5">
                  Irreversible workspace actions
                </PanelDescription>
              </div>
            </PanelHeader>
            <PanelBody>
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium">Delete workspace</p>
                  <p className="text-xs text-muted-foreground">
                    Permanently delete this workspace and all data
                  </p>
                </div>
                <button
                  type="button"
                  className="inline-flex h-9 items-center rounded-md border border-destructive/30 bg-background px-4 text-xs font-medium text-destructive transition-colors hover:bg-destructive/5"
                >
                  Delete
                </button>
              </div>
            </PanelBody>
          </Panel>
        </Container>
      </Section>
    </div>
  );
}
