import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useWorkspace } from "@/contexts/workspace-context";
import {
  Plus, Copy, Trash2, KeyRound, Code2, Check,
  Download, Package, FileJson, FileType,
  ChevronDown,
} from "lucide-react";
import { TextInput } from "@/components/text-input";
import { apiUrl } from "@/lib/utils";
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
  CodeWindow,
} from "@/components/system";
import type { Token } from "@/components/system";

function tokenizeSnippet(snippet: string): Token[][] {
  return snippet.split("\n").map((line) => {
    const tokens: Token[] = [];
    let remaining = line;

    while (remaining.length > 0) {
      const kwMatch = remaining.match(/^(import|from|const|await|for|of|async|new)\b/);
      if (kwMatch) {
        tokens.push({ t: "kw", v: kwMatch[0] });
        remaining = remaining.slice(kwMatch[0].length);
        continue;
      }
      const strMatch = remaining.match(/^("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|`(?:[^`\\]|\\.)*`)/);
      if (strMatch) {
        tokens.push({ t: "str", v: strMatch[0] });
        remaining = remaining.slice(strMatch[0].length);
        continue;
      }
      const puncMatch = remaining.match(/^([{}()[\].,;:])/);
      if (puncMatch) {
        tokens.push({ t: "punc", v: puncMatch[0] });
        remaining = remaining.slice(puncMatch[0].length);
        continue;
      }
      tokens.push({ v: remaining[0] });
      remaining = remaining.slice(1);
    }

    return tokens;
  });
}

export default function ApiKeys() {
  const { activeWorkspaceId } = useWorkspace();
  const queryClient = useQueryClient();
  const [showNewKey, setShowNewKey] = useState<string | null>(null);
  const [newKeyName, setNewKeyName] = useState("");
  const [copied, setCopied] = useState(false);

  const { data: keys = [], isLoading } = useQuery<any[]>({
    queryKey: [`/api/workspaces/${activeWorkspaceId}/api-keys`],
    enabled: !!activeWorkspaceId,
  });

  const { data: snippetData } = useQuery<{
    snippet: string;
    baseUrl?: string;
    sdkVersion?: string;
    sdkDownloadUrl?: string;
  }>({
    queryKey: [`/api/workspaces/${activeWorkspaceId}/sdk-snippet`],
    enabled: !!activeWorkspaceId,
  });

  const createKey = useMutation({
    mutationFn: async (name: string) => {
      const res = await fetch(apiUrl(`/api/workspaces/${activeWorkspaceId}/api-keys`), {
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
      queryClient.invalidateQueries({ queryKey: [`/api/workspaces/${activeWorkspaceId}/sdk-snippet`] });
    },
  });

  const deleteKey = useMutation({
    mutationFn: async (keyId: string) => {
      const res = await fetch(apiUrl(`/api/workspaces/${activeWorkspaceId}/api-keys/${keyId}`), {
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

  // When a new key was just created, inject the real key into the snippet so
  // users can paste it directly without editing. Falls back to the placeholder
  // ("YOUR_API_KEY") once the new-key banner is dismissed.
  const liveSnippet = snippetData?.snippet
    ? showNewKey
      ? snippetData.snippet.replace(/YOUR_API_KEY/g, showNewKey)
      : snippetData.snippet
    : null;

  const copySnippet = () => {
    if (liveSnippet) {
      navigator.clipboard.writeText(liveSnippet);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const snippetTokens = liveSnippet ? tokenizeSnippet(liveSnippet) : null;

  return (
    <div className="flex-1">
      <PageHeader
        title="API Keys"
        subtitle="Manage your API keys for accessing the gateway"
        width="full"
      />

      <Section size="tight">
        <Container width="full" className="space-y-5">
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
                  <code className="flex-1 border border-border bg-background px-3 py-2 font-mono text-xs break-all" data-testid="text-new-api-key">
                    {showNewKey}
                  </code>
                  <button
                    type="button"
                    data-testid="button-copy-new-key"
                    onClick={() => copyToClipboard(showNewKey)}
                    className="flex size-9 items-center justify-center rounded-md border border-border text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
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
                  data-testid="input-key-name"
                />
                <button
                  type="button"
                  data-testid="button-create-key"
                  onClick={() => createKey.mutate(newKeyName || "Default")}
                  disabled={createKey.isPending}
                  className="inline-flex h-9 items-center gap-1.5 rounded-md border border-border bg-background px-4 text-xs font-medium text-foreground transition-colors hover:bg-muted disabled:opacity-50"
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
                  <div key={key.id} className="flex items-center justify-between px-5 py-4" data-testid={`row-apikey-${key.id}`}>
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
                      data-testid={`button-delete-key-${key.id}`}
                      onClick={() => {
                        if (confirm("Delete this API key? This cannot be undone.")) {
                          deleteKey.mutate(key.id);
                        }
                      }}
                      className="flex size-8 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </Panel>

          {snippetTokens && (
            <CodeWindow
              title="SDK Quick Start"
              icon={<Code2 className="h-3.5 w-3.5" />}
              action={
                <div className="flex items-center gap-1.5">
                  {snippetData?.sdkDownloadUrl && (
                    <a
                      href={`${snippetData.sdkDownloadUrl}.mjs`}
                      download
                      data-testid="button-download-sdk-esm"
                      className="inline-flex items-center gap-1 rounded border border-border px-2 py-1 text-[11px] font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                    >
                      <Download className="h-3 w-3" />
                      ESM
                    </a>
                  )}
                  {snippetData?.sdkDownloadUrl && (
                    <a
                      href={`${snippetData.sdkDownloadUrl}.tgz`}
                      download
                      data-testid="button-download-sdk-tgz"
                      className="inline-flex items-center gap-1 rounded border border-border px-2 py-1 text-[11px] font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                    >
                      <Package className="h-3 w-3" />
                      npm
                    </a>
                  )}
                  <button
                    type="button"
                    data-testid="button-copy-sdk-snippet"
                    onClick={copySnippet}
                    className="inline-flex items-center gap-1 rounded border border-border px-2 py-1 text-[11px] font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                  >
                    {copied ? <Check className="h-3 w-3 text-green-500" /> : <Copy className="h-3 w-3" />}
                    {copied ? "Copied!" : "Copy"}
                  </button>
                </div>
              }
              code={snippetTokens}
            />
          )}
        </Container>
      </Section>
    </div>
  );
}
