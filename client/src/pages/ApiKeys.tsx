import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useWorkspace } from "@/contexts/workspace-context";
import { useAuth } from "@/hooks/use-auth";
import {
  Plus, Copy, Trash2, KeyRound, Code2, Check,
  Download, Package, FileJson, FileType,
  ChevronDown, ChevronRight, Users, Globe,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/button";
import { SecondaryButton } from "@/components/secondary-button";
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
import { useLocation } from "wouter";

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

type ApiKeyResponse = {
  id: string;
  keyPrefix: string;
  name: string;
  rateLimitRpm: number | null;
  monthlySpendLimit: number | null;
  allowedIps: string[] | null;
  groupId: string | null;
  userId: string | null;
  environment: string;
  groupHardCap: number | null;
  groupSoftCap: number | null;
  lastUsedAt: string | null;
  createdAt: string;
};

type ApiKeysGroup = {
  groupId: string;
  name: string;
  environment: string;
  groupHardCap: number | null;
  groupSoftCap: number | null;
  keys: ApiKeyResponse[];
};

export default function ApiKeys() {
  const { activeWorkspaceId } = useWorkspace();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [, setLocation] = useLocation();
  const [showNewKey, setShowNewKey] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [expandedGroups, setExpandedGroups] = useState<Set<string>>(new Set());

  const { data: keys = [], isLoading } = useQuery<ApiKeyResponse[]>({
    queryKey: [`/api/workspaces/${activeWorkspaceId}/api-keys`],
    enabled: !!activeWorkspaceId,
  });

  const { data: membersData = [] } = useQuery<any[]>({
    queryKey: [`/api/workspaces/${activeWorkspaceId}/members`],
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

  const { data: templates = [] } = useQuery<any[]>({
    queryKey: [`/api/workspaces/${activeWorkspaceId}/templates`],
    enabled: !!activeWorkspaceId,
  });

  const deleteTemplate = useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(apiUrl(`/api/workspaces/${activeWorkspaceId}/templates/${id}`), {
        method: "DELETE",
        credentials: "include",
      });
      if (!res.ok) throw new Error("Failed to delete template");
    },
    onSuccess: () => {
      toast({ title: "Template deleted" });
      queryClient.invalidateQueries({ queryKey: [`/api/workspaces/${activeWorkspaceId}/templates`] });
    },
    onError: (err: Error) => {
      toast({ title: "Failed to delete", description: err.message, variant: "destructive" });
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
      toast({ title: "API key deleted" });
      queryClient.invalidateQueries({ queryKey: [`/api/workspaces/${activeWorkspaceId}/api-keys`] });
    },
    onError: (err: Error) => {
      toast({ title: "Failed to delete", description: err.message, variant: "destructive" });
    },
  });

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    toast({ title: "Copied to clipboard" });
  };

  const memberMap = new Map(membersData.map((m: any) => [m.userId, m]));

  const { individualKeys, groupedKeys } = keys.reduce<{
    individualKeys: ApiKeyResponse[];
    groupedKeys: ApiKeysGroup[];
  }>(
    (acc, key) => {
      if (key.groupId) {
        let group = acc.groupedKeys.find((g) => g.groupId === key.groupId);
        if (!group) {
          group = {
            groupId: key.groupId,
            name: key.name,
            environment: key.environment,
            groupHardCap: key.groupHardCap,
            groupSoftCap: key.groupSoftCap,
            keys: [],
          };
          acc.groupedKeys.push(group);
        }
        group.keys.push(key);
      } else {
        acc.individualKeys.push(key);
      }
      return acc;
    },
    { individualKeys: [], groupedKeys: [] }
  );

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
        actions={
          <Button tone="brand" onClick={() => setLocation("/api-keys/create")}>
            <Plus className="h-3.5 w-3.5" />
            Create API Key
          </Button>
        }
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

          {groupedKeys.length > 0 && (
            <Panel>
              <PanelHeader>
                <PanelTitle>Access Tokens ({groupedKeys.length})</PanelTitle>
                <PanelDescription className="mt-0.5">
                  Grouped API keys shared with team members
                </PanelDescription>
              </PanelHeader>
              <div className="divide-y divide-border">
                {groupedKeys.map((group) => {
                  const expanded = expandedGroups.has(group.groupId);
                  return (
                    <div key={group.groupId}>
                      <button
                        type="button"
                        onClick={() => {
                          const next = new Set(expandedGroups);
                          if (expanded) next.delete(group.groupId);
                          else next.add(group.groupId);
                          setExpandedGroups(next);
                        }}
                        className="flex w-full items-center justify-between px-5 py-3.5 text-left transition-colors hover:bg-muted/30"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          {expanded ? <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground" /> : <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />}
                          <Users className="h-4 w-4 text-muted-foreground" />
                          <div className="min-w-0">
                            <p className="text-sm font-medium">{group.name}</p>
                            <div className="flex items-center gap-2 mt-0.5">
                              <Tag>{group.environment}</Tag>
                              <span className="text-xs text-muted-foreground">{group.keys.length} members</span>
                              {group.groupHardCap && (
                                <span className="text-xs text-muted-foreground">
                                  ${group.groupHardCap.toLocaleString()} cap
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      </button>
                      {expanded && (
                        <div className="border-t border-border divide-y divide-border/50">
                          {group.keys.map((key) => {
                            const memberInfo = memberMap.get(key.userId);
                            return (
                              <div key={key.id} className="flex items-center justify-between px-5 py-3 pl-14">
                                <div className="min-w-0 flex-1">
                                  <div className="flex items-center gap-2">
                                    <p className="text-sm font-medium">
                                      {memberInfo?.displayName || memberInfo?.username || key.userId}
                                    </p>
                                  </div>
                                  <div className="mt-0.5 flex items-center gap-3">
                                    <code className="font-mono text-xs text-muted-foreground">{key.keyPrefix}...</code>
                                    <Tag variant="solid">${key.monthlySpendLimit?.toLocaleString() ?? "∞"}</Tag>
                                    {key.lastUsedAt && (
                                      <span className="text-[11px] text-muted-foreground">
                                        Used: {new Date(key.lastUsedAt).toLocaleDateString()}
                                      </span>
                                    )}
                                  </div>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => {
                                    if (confirm("Remove this member's key from the access token?")) {
                                      deleteKey.mutate(key.id);
                                    }
                                  }}
                                  className="flex size-8 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </Panel>
          )}

          <Panel>
            <PanelHeader>
              <PanelTitle>Keys ({individualKeys.length})</PanelTitle>
            </PanelHeader>
            {isLoading ? (
              <div className="flex items-center justify-center py-8">
                <div className="w-5 h-5 border-2 border-foreground/20 border-t-foreground rounded-full animate-spin" />
              </div>
            ) : individualKeys.length === 0 && groupedKeys.length === 0 ? (
              <PanelBody>
                <div className="flex flex-col items-center gap-2 py-8">
                  <KeyRound className="h-8 w-8 text-muted-foreground/40" />
                  <p className="text-xs text-muted-foreground">No API keys yet</p>
                </div>
              </PanelBody>
            ) : individualKeys.length === 0 ? (
              <PanelBody>
                <div className="flex flex-col items-center gap-2 py-4">
                  <p className="text-xs text-muted-foreground">All keys are grouped under Access Tokens above</p>
                </div>
              </PanelBody>
            ) : (
              <div className="divide-y divide-border">
                {individualKeys.map((key: ApiKeyResponse) => (
                  <div key={key.id} className="flex items-center justify-between px-5 py-4" data-testid={`row-apikey-${key.id}`}>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-medium">{key.name}</p>
                        <Tag>{key.environment}</Tag>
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

          {templates.length > 0 && (
            <Panel>
              <PanelHeader>
                <PanelTitle>Templates ({templates.length})</PanelTitle>
                <PanelDescription className="mt-0.5">
                  Saved configurations for quick key creation
                </PanelDescription>
              </PanelHeader>
              <div className="divide-y divide-border">
                {templates.map((tpl: any) => (
                  <div key={tpl.id} className="flex items-center justify-between px-5 py-3">
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium">{tpl.name}</p>
                      {tpl.description && (
                        <p className="text-xs text-muted-foreground mt-0.5">{tpl.description}</p>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <SecondaryButton size="small" onClick={() => setLocation(`/api-keys/create?template=${tpl.id}`)}>
                      <Plus className="h-3 w-3" />
                      Use
                    </SecondaryButton>
                      <button
                        type="button"
                        onClick={() => {
                          if (confirm(`Delete template "${tpl.name}"?`)) deleteTemplate.mutate(tpl.id);
                        }}
                        className="flex size-7 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </Panel>
          )}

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
