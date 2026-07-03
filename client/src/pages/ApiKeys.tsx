import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useWorkspace } from "@/contexts/workspace-context";
import { useAuth } from "@/hooks/use-auth";
import {
  Plus, Copy, Trash2, KeyRound, Code2, Check,
  Download, Package, Terminal,
  ChevronDown, ChevronRight, Users,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/button";
import { apiUrl } from "@/lib/utils";
import { SettingsPage } from "@/components/SettingsPage";
import { Tag } from "@/components/system";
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
  const [snippetTab, setSnippetTab] = useState<"quickstart" | "full" | "curl">("quickstart");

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
    minimal: string;
    curl: string;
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

  const quickCreateKey = useMutation({
    mutationFn: async () => {
      const res = await fetch(apiUrl(`/api/workspaces/${activeWorkspaceId}/api-keys`), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ name: "Quick Key", environment: "development" }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({ message: "Failed to create key" }));
        throw new Error(err.message);
      }
      return res.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: [`/api/workspaces/${activeWorkspaceId}/api-keys`] });
      queryClient.invalidateQueries({ queryKey: [`/api/workspaces/${activeWorkspaceId}/sdk-snippet`] });
      setShowNewKey(data.rawKey);
      try { sessionStorage.setItem("ag_fresh_key", data.rawKey); } catch {}
      toast({ title: "API key created" });
    },
    onError: (err: Error) => {
      toast({ title: "Failed to create key", description: err.message, variant: "destructive" });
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

  const snippetMap: Record<string, string | undefined> = {
    quickstart: snippetData?.minimal,
    full: snippetData?.snippet,
    curl: snippetData?.curl,
  };

  const rawSnippet = snippetMap[snippetTab];
  const liveSnippet = rawSnippet
    ? showNewKey
      ? rawSnippet.replace(/YOUR_API_KEY/g, showNewKey)
      : rawSnippet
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
    <SettingsPage
      title="API Keys"
      subtitle="Manage your API keys for accessing the gateway"
      actions={
        <div className="flex items-center gap-2">
          <Button onClick={() => quickCreateKey.mutate()} isLoading={quickCreateKey.isPending}>
            <Plus className="h-3.5 w-3.5" />
            Quick Create Key
          </Button>
          <Button design="outline" onClick={() => setLocation("/api-keys/create")}>
            Advanced Create
          </Button>
        </div>
      }
      loading={isLoading}
      skeletonRows={2}
    >
      {showNewKey && (
        <SettingsPage.Section title="New Key Created" description="Make sure to copy this now. You won't be able to see it again.">
          <SettingsPage.Row label="" stack>
            <div className="flex items-center gap-2 w-full">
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
          </SettingsPage.Row>
        </SettingsPage.Section>
      )}

      {groupedKeys.length > 0 && (
        <SettingsPage.Section title={`Access Tokens (${groupedKeys.length})`} description="Grouped API keys shared with team members">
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
                  className="flex w-full items-center justify-between py-3.5 text-left transition-colors hover:bg-muted/30"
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
                  <div className="ml-7 space-y-0 divide-y divide-border/50">
                    {group.keys.map((key) => {
                      const memberInfo = memberMap.get(key.userId);
                      return (
                        <div key={key.id} className="flex items-center justify-between py-3">
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2">
                              <p className="text-sm font-medium">
                                {memberInfo?.displayName || memberInfo?.username || key.userId}
                              </p>
                            </div>
                            <div className="mt-0.5 flex items-center gap-3">
                              <code className="font-mono text-xs text-muted-foreground">{key.keyPrefix}...</code>
                              <Tag variant="solid">${key.monthlySpendLimit?.toLocaleString() ?? ""}</Tag>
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
        </SettingsPage.Section>
      )}

      <SettingsPage.Section title={`Keys (${individualKeys.length})`}>
        {isLoading ? (
          <div className="flex items-center justify-center py-8">
            <div className="w-5 h-5 border-2 border-foreground/20 border-t-foreground rounded-full animate-spin" />
          </div>
        ) : individualKeys.length === 0 && groupedKeys.length === 0 ? (
          <div className="flex flex-col items-center gap-2 py-8">
            <KeyRound className="h-8 w-8 text-muted-foreground/40" />
            <p className="text-xs text-muted-foreground">No API keys yet</p>
          </div>
        ) : individualKeys.length === 0 ? (
          <div className="flex flex-col items-center gap-2 py-4">
            <p className="text-xs text-muted-foreground">All keys are grouped under Access Tokens above</p>
          </div>
        ) : (
          individualKeys.map((key: ApiKeyResponse) => (
            <div key={key.id} className="flex items-center justify-between py-4" data-testid={`row-apikey-${key.id}`}>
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
          ))
        )}
      </SettingsPage.Section>

      {templates.length > 0 && (
        <SettingsPage.Section title={`Templates (${templates.length})`} description="Saved configurations for quick key creation">
          {templates.map((tpl: any) => (
            <div key={tpl.id} className="flex items-center justify-between py-3">
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium">{tpl.name}</p>
                {tpl.description && (
                  <p className="text-xs text-muted-foreground mt-0.5">{tpl.description}</p>
                )}
              </div>
              <div className="flex items-center gap-2">
                <Button design="outline" size="xs" onClick={() => setLocation(`/api-keys/create?template=${tpl.id}`)}>
                  <Plus className="h-3 w-3" />
                  Use
                </Button>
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
        </SettingsPage.Section>
      )}

      {snippetTokens && (
        <div className="overflow-hidden border border-border">
          <div className="flex items-center justify-between border-b border-border">
            <div className="flex">
              <button
                type="button"
                onClick={() => setSnippetTab("quickstart")}
                className={`flex items-center gap-1.5 px-4 py-2.5 text-xs font-medium transition-colors ${
                  snippetTab === "quickstart"
                    ? "bg-foreground text-background"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <Code2 className="h-3.5 w-3.5" />
                Quickstart
              </button>
              <button
                type="button"
                onClick={() => setSnippetTab("full")}
                className={`flex items-center gap-1.5 px-4 py-2.5 text-xs font-medium transition-colors ${
                  snippetTab === "full"
                    ? "bg-foreground text-background"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <Package className="h-3.5 w-3.5" />
                Full SDK
              </button>
              <button
                type="button"
                onClick={() => setSnippetTab("curl")}
                className={`flex items-center gap-1.5 px-4 py-2.5 text-xs font-medium transition-colors ${
                  snippetTab === "curl"
                    ? "bg-foreground text-background"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <Terminal className="h-3.5 w-3.5" />
                curl
              </button>
            </div>
            <div className="flex items-center gap-1.5 pr-3">
              {snippetTab !== "curl" && snippetData?.sdkDownloadUrl && (
                <a
                  href={`${snippetData.sdkDownloadUrl}.mjs`}
                  download
                  className="inline-flex items-center gap-1 rounded border border-border px-2 py-1 text-[11px] font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                >
                  <Download className="h-3 w-3" />
                  ESM
                </a>
              )}
              {snippetTab !== "curl" && snippetData?.sdkDownloadUrl && (
                <a
                  href={`${snippetData.sdkDownloadUrl}.tgz`}
                  download
                  className="inline-flex items-center gap-1 rounded border border-border px-2 py-1 text-[11px] font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                >
                  <Package className="h-3 w-3" />
                  npm
                </a>
              )}
              <button
                type="button"
                onClick={copySnippet}
                className="inline-flex items-center gap-1 rounded border border-border px-2 py-1 text-[11px] font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              >
                {copied ? <Check className="h-3 w-3 text-green-500" /> : <Copy className="h-3 w-3" />}
                {copied ? "Copied!" : "Copy"}
              </button>
            </div>
          </div>
          <pre className="overflow-x-auto p-4 text-xs leading-relaxed bg-muted/30">
            <code>
              {snippetTokens.map((line, i) => (
                <div key={i} className="whitespace-pre">
                  {line.map((token, j) => {
                    const className =
                      token.t === "kw"
                        ? "text-foreground/75"
                        : token.t === "str"
                          ? "text-foreground/60"
                          : token.t === "punc"
                            ? "text-muted-foreground"
                            : "text-foreground";
                    return (
                      <span key={j} className={className}>
                        {token.v}
                      </span>
                    );
                  })}
                </div>
              ))}
            </code>
          </pre>
        </div>
      )}
    </SettingsPage>
  );
}
