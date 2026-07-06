import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Plug, Plus, Trash2, ToggleLeft, ToggleRight, RefreshCw } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Field, FieldLabel } from "@/components/ui/field";
import { Button } from "@/components/ui/button";
import { apiUrl } from "@/lib/utils";

function ProviderLogo({ src, name, size = 20 }: { src?: string | null; name: string; size?: number }) {
  const [failed, setFailed] = useState(false);
  if (!src || failed) {
    return <Plug className="h-4 w-4 text-muted-foreground" strokeWidth={1.5} />;
  }
  return (
    <img
      src={src}
      alt={`${name} logo`}
      width={size}
      height={size}
      className="rounded object-contain shrink-0"
      style={{ width: size, height: size }}
      onError={() => setFailed(true)}
    />
  );
}

export default function Providers() {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ name: "", displayName: "", baseUrl: "", apiKey: "" });

  const { data: providers = [], isLoading } = useQuery<any[]>({
    queryKey: ["/api/providers"],
  });

  const createProvider = useMutation({
    mutationFn: async (data: typeof form) => {
      const res = await fetch(apiUrl("/api/providers"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error("Failed to create provider");
      return res.json();
    },
    onSuccess: () => {
      setShowForm(false);
      setForm({ name: "", displayName: "", baseUrl: "", apiKey: "" });
      queryClient.invalidateQueries({ queryKey: ["/api/providers"] });
    },
  });

  const deleteProvider = useMutation({
    mutationFn: async (id: string) => {
      await fetch(apiUrl(`/api/providers/${id}`), { method: "DELETE", credentials: "include" });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/providers"] });
    },
  });

  const toggleProvider = useMutation({
    mutationFn: async ({ id, isEnabled }: { id: string; isEnabled: boolean }) => {
      const res = await fetch(apiUrl(`/api/providers/${id}`), {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ isEnabled }),
      });
      if (!res.ok) throw new Error("Failed to toggle provider");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/providers"] });
    },
  });

  const fetchBrand = useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(apiUrl(`/api/providers/${id}/fetch-brand`), {
        method: "POST",
        credentials: "include",
      });
      if (!res.ok) throw new Error("Failed to fetch brand");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/providers"] });
    },
  });

  return (
      <div className="max-w-3xl">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-xl font-semibold tracking-tight">Providers</h1>
            <p className="text-[13px] text-muted-foreground mt-1">
              Configure upstream LLM providers.
            </p>
          </div>
          <Button
            onClick={() => setShowForm(!showForm)}
            className="h-9 px-4 text-[13px] rounded-lg gap-1.5 bg-brand text-brand-foreground hover:bg-brand/90 hover:opacity-90 [&>svg]:h-3.5 [&>svg]:w-3.5"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Provider
          </Button>
        </div>

        {showForm && (
          <div className="mb-6 rounded-xl border p-5">
            <h3 className="text-[13px] font-semibold mb-4">New Provider</h3>
            <div className="grid grid-cols-2 gap-4">
              <Field>
                <FieldLabel htmlFor="provider-name">Name</FieldLabel>
                <Input
                  id="provider-name"
                  type="text"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="openai"
                />
              </Field>
              <Field>
                <FieldLabel htmlFor="provider-display-name">Display Name</FieldLabel>
                <Input
                  id="provider-display-name"
                  type="text"
                  value={form.displayName}
                  onChange={(e) => setForm({ ...form, displayName: e.target.value })}
                  placeholder="OpenAI"
                />
              </Field>
              <Field className="col-span-2">
                <FieldLabel htmlFor="provider-base-url">Base URL</FieldLabel>
                <Input
                  id="provider-base-url"
                  type="text"
                  value={form.baseUrl}
                  onChange={(e) => setForm({ ...form, baseUrl: e.target.value })}
                  placeholder="https://api.openai.com/v1"
                  className="font-mono"
                />
              </Field>
              <Field className="col-span-2">
                <FieldLabel htmlFor="provider-api-key">API Key</FieldLabel>
                <Input
                  id="provider-api-key"
                  type="password"
                  value={form.apiKey}
                  onChange={(e) => setForm({ ...form, apiKey: e.target.value })}
                  placeholder="sk-..."
                  className="font-mono"
                />
              </Field>
            </div>
            <div className="flex justify-end gap-2 mt-4">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowForm(false)}
                className="text-[12px] rounded-lg"
              >
                Cancel
              </Button>
              <Button
                size="sm"
                onClick={() => createProvider.mutate(form)}
                disabled={!form.name || !form.baseUrl || !form.apiKey}
                className="text-[12px] rounded-lg bg-brand text-brand-foreground hover:bg-brand/90"
              >
                Save
              </Button>
            </div>
          </div>
        )}

        <div className="rounded-xl border overflow-hidden">
          <table className="w-full">
            <thead>
              <tr className="border-b bg-muted/30">
                <th className="text-left px-5 py-3 text-[12px] font-medium text-muted-foreground uppercase tracking-wider">Provider</th>
                <th className="text-left px-5 py-3 text-[12px] font-medium text-muted-foreground uppercase tracking-wider">Base URL</th>
                <th className="text-center px-5 py-3 text-[12px] font-medium text-muted-foreground uppercase tracking-wider">Enabled</th>
                <th className="text-right px-5 py-3 text-[12px] font-medium text-muted-foreground uppercase tracking-wider"></th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {providers.map((p: any) => (
                <tr key={p.id} className="hover:bg-muted/20 transition-colors">
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-2.5">
                        <ProviderLogo src={p.logoUrl} name={p.displayName} size={20} />
                        <div>
                          <p className="text-[13px] font-medium">{p.displayName}</p>
                          <code className="text-[11px] font-mono text-muted-foreground">{p.name}</code>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-4">
                      <code className="text-[12px] font-mono text-muted-foreground">{p.baseUrl}</code>
                    </td>
                    <td className="px-5 py-4 text-center">
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        onClick={() => toggleProvider.mutate({ id: p.id, isEnabled: !p.isEnabled })}
                        className="h-auto w-auto p-0 [&>svg]:h-5 [&>svg]:w-5 hover:bg-transparent"
                      >
                        {p.isEnabled ? (
                          <ToggleRight className="h-5 w-5 text-green-600" />
                        ) : (
                          <ToggleLeft className="h-5 w-5 text-muted-foreground" />
                        )}
                      </Button>
                    </td>
                    <td className="px-5 py-4 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          onClick={() => fetchBrand.mutate(p.id)}
                          disabled={fetchBrand.isPending}
                          title="Fetch brand logo from Brandfetch"
                        >
                          <RefreshCw className={`h-3.5 w-3.5 ${fetchBrand.isPending ? "animate-spin" : ""}`} />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          onClick={() => {
                            if (confirm("Delete this provider and all its models?")) {
                              deleteProvider.mutate(p.id);
                            }
                          }}
                          className="hover:bg-destructive/10 hover:text-destructive"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </td>
                  </tr>
              ))}
            </tbody>
          </table>
          {providers.length === 0 && (
            <div className="p-8 text-center text-muted-foreground">
              <Plug className="h-8 w-8 mx-auto mb-3 opacity-30" />
              <p className="text-[13px]">No providers configured yet.</p>
            </div>
          )}
        </div>
      </div>
  );
}
