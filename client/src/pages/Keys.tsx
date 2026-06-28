import { useState } from "react";
import { Plus, Copy, Trash2, Eye, EyeOff, KeyRound } from "lucide-react";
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

const initialKeys = [
  { id: 1, name: "Production", prefix: "sk-ag-9f8e7d", created: "Jan 15, 2025", lastUsed: "2 mins ago", status: "active" as const },
  { id: 2, name: "Staging", prefix: "sk-ag-1a2b3c", created: "Mar 3, 2025", lastUsed: "1 hour ago", status: "active" as const },
  { id: 3, name: "Development", prefix: "sk-ag-4d5e6f", created: "Jun 10, 2025", lastUsed: "Never", status: "active" as const },
];

export default function Keys() {
  const [keys, setKeys] = useState(initialKeys);
  const [newKeyName, setNewKeyName] = useState("");
  const [revealedIds, setRevealedIds] = useState<Set<number>>(new Set());

  const toggleReveal = (id: number) => {
    setRevealedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const createKey = () => {
    const name = newKeyName.trim() || "Default";
    const newKey = {
      id: Date.now(),
      name,
      prefix: `sk-ag-${Math.random().toString(36).slice(2, 8)}`,
      created: new Date().toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }),
      lastUsed: "Never",
      status: "active" as const,
    };
    setKeys([newKey, ...keys]);
    setNewKeyName("");
  };

  const deleteKey = (id: number) => {
    setKeys(keys.filter((k) => k.id !== id));
  };

  return (
    <div className="flex-1">
      <PageHeader
        title="API Keys"
        subtitle="Manage API keys for accessing the gateway"
      />

      <Section size="tight">
        <Container className="space-y-5">
          <Panel>
            <PanelHeader>
              <div>
                <PanelTitle>Create Key</PanelTitle>
                <PanelDescription className="mt-0.5">
                  Generate a new API key for programmatic access
                </PanelDescription>
              </div>
            </PanelHeader>
            <PanelBody>
              <div className="flex flex-col gap-2.5 md:flex-row md:items-center">
                <TextInput
                  type="text"
                  value={newKeyName}
                  onChange={(e) => setNewKeyName(e.target.value)}
                  placeholder="Key name (optional)"
                  className="flex-1"
                  onKeyDown={(e) => e.key === "Enter" && createKey()}
                />
                <button
                  type="button"
                  onClick={createKey}
                  className="inline-flex h-9 items-center gap-1.5 border border-border bg-background px-4 text-xs font-medium text-foreground transition-colors hover:bg-muted"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Create Key
                </button>
              </div>
            </PanelBody>
          </Panel>

          <Panel>
            <PanelHeader>
              <PanelTitle>Your Keys</PanelTitle>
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
                {keys.map((key) => (
                  <div key={key.id} className="flex items-center justify-between px-5 py-4">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-medium">{key.name}</p>
                        <Tag variant={key.status === "active" ? "default" : "destructive"}>
                          {key.status}
                        </Tag>
                      </div>
                      <div className="mt-1 flex items-center gap-3">
                        <code className="font-mono text-xs text-muted-foreground">
                          {revealedIds.has(key.id) ? key.prefix + "...xyz" : key.prefix + "..."}
                        </code>
                        <button
                          type="button"
                          onClick={() => toggleReveal(key.id)}
                          className="text-muted-foreground hover:text-foreground transition-colors"
                        >
                          {revealedIds.has(key.id) ? <EyeOff className="h-3 w-3" /> : <Eye className="h-3 w-3" />}
                        </button>
                        <button
                          type="button"
                          onClick={() => navigator.clipboard.writeText(key.prefix)}
                          className="text-muted-foreground hover:text-foreground transition-colors"
                        >
                          <Copy className="h-3 w-3" />
                        </button>
                      </div>
                      <p className="mt-1 text-[11px] text-muted-foreground">
                        Created {key.created} &middot; Last used {key.lastUsed}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => deleteKey(key.id)}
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
