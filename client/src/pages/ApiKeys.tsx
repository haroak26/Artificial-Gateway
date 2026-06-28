import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useWorkspace } from "@/contexts/workspace-context";
import { Plus, Copy, Trash2, KeyRound } from "lucide-react";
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

export default function ApiKeys() {
  const { activeWorkspaceId } = useWorkspace();
  const queryClient = useQueryClient();
  const [showNewKey, setShowNewKey] = useState<string | null>(null);
  const [newKeyName, setNewKeyName] = useState("");

  const { data: keys = [], isLoading } = useQuery<any[]>({
    queryKey: [`/api/workspaces/${activeWorkspaceId}/api-keys`],
    enabled: !!activeWorkspaceId,
  });

  const createKey = useMutation({
    mutationFn: async (name: string) => {
      const res = await fetch(`/api/workspaces/${activeWorkspaceId}/api-keys`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ name }),
      });
      if (!res.ok) throw new Error("Failed to create key");
      return res.json();
    },
    onSuccess: (data) => {
      setShowNewKey(data.rawKey);
      queryClient.invalidateQueries({ queryKey: [`/api/workspaces/${activeWorkspaceId}/api-keys`] });
    },
  });

  const deleteKey = useMutation({
    mutationFn: async (keyId: number) => {
      const res = await fetch(`/api/workspaces/${activeWorkspaceId}/api-keys/${keyId}`, {
        method: "DELETE",
        credentials: "include",
      });
      if (!res.ok) throw new Error("Failed to delete key");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/workspaces/${activeWorkspaceId}/api-keys`] });
    },
  });

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
  };

  return (
    <div className="flex-1">
      <PageHeader
        title="API Keys"
        subtitle="Manage your API keys for accessing the gateway"
      />

      <Section size="tight">
        <Container className="space-y-5">
          {showNewKey && (
            <Panel>
              <PanelHeader>
                <PanelTitle>New Key Created</PanelTitle>
                <PanelDescription className="mt-0.5">
                  Make sure to copy this now. You won't be able to see it again.
                </PanelDescription>
              </PanelHeader>
              <PanelBody>
                <div className="flex items-center gap-2">
                  <code className="flex-1 border border-border bg-background px-3 py-2 font-mono text-xs break-all">
                    {showNewKey}
                  </code>
                  <button
                    type="button"
                    onClick={() => copyToClipboard(showNewKey)}
                    className="flex size-9 items-center justify-center border border-border text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                  >
                    <Copy className="h-3.5 w-3.5" />
                  </button>
                </div>
              </PanelBody>
            </Panel>
          )}

          <Panel>
            <PanelHeader>
              <div>
                <PanelTitle>Create Key</PanelTitle>
                <PanelDescription className="mt-0.5">
                  Generate a new API key
                </PanelDescription>
              </div>
            </PanelHeader>
            <PanelBody>
              <div className="flex flex-col gap-2.5 md:flex-row md:items-center">
                <TextInput
                  type="text"
                  value={newKeyName}
                  onChange={(e) => setNewKeyName(e.target.value)}
                  placeholder="Key name..."
                  className="flex-1"
                />
                <button
                  type="button"
                  onClick={() => createKey.mutate(newKeyName || "Default")}
                  disabled={createKey.isPending}
                  className="inline-flex h-9 items-center gap-1.5 border border-border bg-background px-4 text-xs font-medium text-foreground transition-colors hover:bg-muted disabled:opacity-50"
                >
                  <Plus className="h-3.5 w-3.5" />
                  {createKey.isPending ? "Creating..." : "Create Key"}
                </button>
              </div>
            </PanelBody>
          </Panel>

          <Panel>
            <PanelHeader>
              <PanelTitle>Your Keys ({keys.length})</PanelTitle>
            </PanelHeader>
            {keys.length === 0 ? (
              <PanelBody>
                <div className="flex flex-col items-center gap-2 py-8">
                  <KeyRound className="h-8 w-8 text-muted-foreground/40" />
                  <p className="text-xs text-muted-foreground">No API keys yet</p>
                </div>
              </PanelBody>
            ) : (
              <div className="divide-y divide-border">
                {keys.map((key: any) => (
                  <div key={key.id} className="flex items-center justify-between px-5 py-4">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-medium">{key.name}</p>
                        <Tag>{key.status || "active"}</Tag>
                      </div>
                      <div className="mt-1 flex items-center gap-3">
                        <code className="font-mono text-xs text-muted-foreground">{key.keyPrefix}...</code>
                        {key.lastUsedAt && (
                          <span className="text-[11px] text-muted-foreground">
                            Last used: {new Date(key.lastUsedAt).toLocaleDateString()}
                          </span>
                        )}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        if (confirm("Delete this API key? This cannot be undone.")) {
                          deleteKey.mutate(key.id);
                        }
                      }}
                      className="flex size-8 items-center justify-center text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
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
