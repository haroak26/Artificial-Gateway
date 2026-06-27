import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useWorkspace } from "@/contexts/workspace-context";
import { Key, Plus, Copy, Trash2, Eye, EyeOff } from "lucide-react";
import { cn } from "@/lib/utils";
import { TextInput } from "@/components/text-input";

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
      <div className="max-w-3xl">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-xl font-semibold tracking-tight">API Keys</h1>
            <p className="text-[13px] text-muted-foreground mt-1">Manage your API keys for accessing the gateway.</p>
          </div>
          <div className="flex items-center gap-2">
            <TextInput
              type="text"
              value={newKeyName}
              onChange={(e) => setNewKeyName(e.target.value)}
              placeholder="Key name..."
              className="w-40"
            />
            <button
              onClick={() => createKey.mutate(newKeyName || "Default")}
              disabled={createKey.isPending}
              className="inline-flex items-center gap-1.5 h-9 rounded-lg bg-brand text-brand-foreground px-4 text-[13px] font-medium hover:opacity-90 transition-opacity disabled:opacity-50"
            >
              <Plus className="h-3.5 w-3.5" />
              Create Key
            </button>
          </div>
        </div>

        {showNewKey && (
          <div className="mb-6 rounded-xl border border-foreground/20 bg-foreground/[0.02] p-4">
            <p className="text-[13px] font-medium mb-2">Your new API key</p>
            <div className="flex items-center gap-2">
              <code className="flex-1 bg-muted px-3 py-2 rounded-lg text-[13px] font-mono break-all">{showNewKey}</code>
              <button
                onClick={() => copyToClipboard(showNewKey)}
                className="p-2 rounded-lg hover:bg-muted transition-colors"
                title="Copy"
              >
                <Copy className="h-4 w-4" />
              </button>
            </div>
            <p className="text-[12px] text-destructive mt-2">Make sure to copy this now. You won't be able to see it again.</p>
          </div>
        )}

        <div className="rounded-xl border">
          {keys.length === 0 ? (
            <div className="p-8 text-center text-muted-foreground">
              <Key className="h-8 w-8 mx-auto mb-3 opacity-30" />
              <p className="text-[13px]">No API keys yet. Create one to get started.</p>
            </div>
          ) : (
            <div className="divide-y">
              {keys.map((key: any) => (
                <div key={key.id} className="flex items-center justify-between px-5 py-4">
                  <div className="min-w-0 flex-1">
                    <p className="text-[13px] font-medium">{key.name}</p>
                    <div className="flex items-center gap-2 mt-1">
                      <code className="text-[12px] font-mono text-muted-foreground">{key.keyPrefix}...</code>
                      {key.lastUsedAt && (
                        <span className="text-[11px] text-muted-foreground">
                          Last used: {new Date(key.lastUsedAt).toLocaleDateString()}
                        </span>
                      )}
                    </div>
                  </div>
                  <button
                    onClick={() => {
                      if (confirm("Delete this API key? This cannot be undone.")) {
                        deleteKey.mutate(key.id);
                      }
                    }}
                    className="p-2 rounded-lg hover:bg-destructive/10 text-muted-foreground hover:text-destructive transition-colors"
                    title="Delete key"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
  );
}
