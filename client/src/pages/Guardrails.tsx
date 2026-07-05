import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useWorkspace } from "@/contexts/workspace-context";
import {
  ShieldCheck,
  ShieldAlert,
  Plus,
  Trash2,
  AlertTriangle,
  Eye,
  Ban,
  FileEdit,
  ScrollText,
  Gauge,
  Network,
  Brain,
  ToggleLeft,
} from "lucide-react";
import { apiUrl } from "@/lib/utils";
import { SettingsPage } from "@/components/SettingsPage";
import { Button, IconButton } from "@/components/button";
import { TextInput } from "@/components/text-input";
import { TinySwitch } from "@/components/ui/tiny-switch";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const DETECTION_LABELS: Record<string, { label: string; desc: string }> = {
  injection: { label: "Prompt Injection", desc: "Jailbreak attempts, role-playing attacks, instruction override" },
  codeLeakage: { label: "Code Leakage", desc: "Source code in prompts from unauthorized contexts" },
  topicPolicy: { label: "Topic Policy", desc: "Configurable blocklists for competitors, adult content, violence" },
};

const PII_TYPE_LABELS: Record<string, { label: string; desc: string; severity: string }> = {
  ssn: { label: "SSN", desc: "Social Security Numbers", severity: "Critical" },
  creditCard: { label: "Credit Card", desc: "Credit/debit card numbers with Luhn validation", severity: "Critical" },
  apiKey: { label: "API Key / Secret", desc: "OpenAI, Stripe, GitHub, and high-entropy tokens", severity: "Critical" },
  awsKey: { label: "AWS Access Key", desc: "AKIA/ASIA prefixed AWS keys", severity: "Critical" },
  email: { label: "Email Address", desc: "user@example.com", severity: "High" },
  phone: { label: "Phone Number", desc: "US and E.164 formatted phone numbers", severity: "Medium" },
  ipAddress: { label: "IP Address", desc: "Private and localhost IP addresses", severity: "Medium" },
};

const SCANNER_MODE_LABELS: Record<string, string> = {
  regex: "Regex (fast, no dependencies)",
  ml: "ML (Transformers.js, more accurate)",
  hybrid: "Hybrid (run both, block if either fires)",
};

const MODEL_ACCESS_MODE_LABELS: Record<string, string> = {
  allow_all: "Allow all models and providers",
  block_all: "Block all models and providers",
  allow_selected: "Allow only selected models and providers",
  block_selected: "Block selected models and providers",
};

const SEVERITY_COLORS: Record<string, string> = {
  low: "text-yellow-500",
  medium: "text-orange-500",
  high: "text-red-500",
  critical: "text-red-600",
};

export default function Guardrails() {
  const { activeWorkspaceId } = useWorkspace();
  const queryClient = useQueryClient();

  const { data: config, isLoading } = useQuery<any>({
    queryKey: [`/api/workspaces/${activeWorkspaceId}/firewall`],
    enabled: !!activeWorkspaceId,
  });

  const { data: providers } = useQuery<any[]>({
    queryKey: ["/api/providers"],
    enabled: !!activeWorkspaceId,
  });

  const { data: models } = useQuery<any[]>({
    queryKey: ["/api/models"],
    enabled: !!activeWorkspaceId,
  });

  const { data: auditData } = useQuery<any>({
    queryKey: [`/api/workspaces/${activeWorkspaceId}/firewall/logs`],
    enabled: !!activeWorkspaceId,
  });

  const saveConfig = useMutation({
    mutationFn: async (data: any) => {
      const res = await fetch(apiUrl(`/api/workspaces/${activeWorkspaceId}/firewall`), {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(data),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({ message: "Failed to save" }));
        throw new Error(err.message);
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/workspaces/${activeWorkspaceId}/firewall`] });
    },
  });

  const [localConfig, setLocalConfig] = useState<Record<string, any> | null>(null);
  const cfg = localConfig ?? config ?? { enabled: false, detectionTypes: {}, piiTypes: {}, scannerMode: "regex", modelAccessMode: "allow_all", allowedProviderIds: null, blockedProviderIds: null, allowedModelIds: null, blockedModelIds: null, blocklist: [] };

  const [blocklist, setBlocklist] = useState<Array<{ id: string; term: string; category: string; enabled: boolean }>>(
    cfg.blocklist ?? []
  );
  const [newTerm, setNewTerm] = useState("");
  const [newCategory, setNewCategory] = useState("custom");

  useEffect(() => {
    if (cfg.blocklist) setBlocklist(cfg.blocklist);
  }, [cfg.blocklist]);

  const [selectedProviders, setSelectedProviders] = useState<string[]>(cfg.allowedProviderIds ?? []);
  const [selectedModels, setSelectedModels] = useState<string[]>(cfg.allowedModelIds ?? []);

  useEffect(() => {
    if (cfg.allowedProviderIds) setSelectedProviders(cfg.allowedProviderIds);
    if (cfg.allowedModelIds) setSelectedModels(cfg.allowedModelIds);
  }, [cfg.allowedProviderIds, cfg.allowedModelIds]);

  if (isLoading) return (
    <SettingsPage
      title="Guardrails"
      subtitle="Unified content safety and model access control"
      loading
      skeletonRows={4}
    />
  );

  const enabled = cfg.enabled ?? false;
  const dt = cfg.detectionTypes ?? {};
  const pt = cfg.piiTypes ?? {};

  const update = (patch: Record<string, any>) => {
    const next = { ...cfg, ...patch };
    setLocalConfig(next);
    saveConfig.mutate(next);
  };

  const toggleEnabled = (val: boolean) => update({ enabled: val });

  const toggleDetection = (type: string, val: boolean) => {
    update({
      detectionTypes: {
        ...dt,
        [type]: { ...(dt[type] ?? { action: "block" }), enabled: val },
      },
    });
  };

  const changeAction = (type: string, action: string) => {
    update({
      detectionTypes: {
        ...dt,
        [type]: { ...(dt[type] ?? { enabled: true }), action },
      },
    });
  };

  const togglePiiType = (type: string, val: boolean) => {
    update({
      piiTypes: {
        ...pt,
        [type]: { ...(pt[type] ?? {}), enabled: val },
      },
    });
  };

  const addBlocklistTerm = () => {
    if (!newTerm.trim()) return;
    const updated = [...blocklist, { id: crypto.randomUUID(), term: newTerm.trim(), category: newCategory, enabled: true }];
    setBlocklist(updated);
    setNewTerm("");
    update({ blocklist: updated });
  };

  const removeBlocklistTerm = (id: string) => {
    const updated = blocklist.filter((t) => t.id !== id);
    setBlocklist(updated);
    update({ blocklist: updated });
  };

  const toggleProvider = (providerId: string) => {
    const next = selectedProviders.includes(providerId)
      ? selectedProviders.filter((id) => id !== providerId)
      : [...selectedProviders, providerId];
    setSelectedProviders(next);
    update({ allowedProviderIds: next.length > 0 ? next : null });
  };

  const toggleModel = (modelId: string) => {
    const next = selectedModels.includes(modelId)
      ? selectedModels.filter((id) => id !== modelId)
      : [...selectedModels, modelId];
    setSelectedModels(next);
    update({ allowedModelIds: next.length > 0 ? next : null });
  };

  return (
    <SettingsPage
      title="Guardrails"
      subtitle="Unified content safety, PII detection, and model access control"
      actions={
        <div className="flex items-center gap-2">
          <ShieldCheck className={`h-4 w-4 ${enabled ? "text-green-500" : "text-muted-foreground"}`} />
          <span className={`text-xs font-medium ${enabled ? "text-green-500" : "text-muted-foreground"}`}>
            {enabled ? "Protected" : "Disabled"}
          </span>
          <TinySwitch checked={enabled} onCheckedChange={toggleEnabled} />
        </div>
      }
    >
      {enabled && (
        <>
          <SettingsPage.Section title="Model & Provider Access" description="Control which models and providers this workspace can use">
            <SettingsPage.Row label="" stack>
              <Select
                value={cfg.modelAccessMode ?? "allow_all"}
                onValueChange={(v) => {
                  update({ modelAccessMode: v });
                  if (v === "allow_all" || v === "block_all") {
                    setSelectedProviders([]);
                    setSelectedModels([]);
                    update({ allowedProviderIds: null, allowedModelIds: null, blockedProviderIds: null, blockedModelIds: null });
                  }
                }}
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(MODEL_ACCESS_MODE_LABELS).map(([value, label]) => (
                    <SelectItem key={value} value={value}>{label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </SettingsPage.Row>

            {(cfg.modelAccessMode === "allow_selected" || cfg.modelAccessMode === "block_selected") && (
              <div className="divide-y divide-border/60">
                {providers?.map((p: any) => (
                  <div
                    key={p.id}
                    className="flex items-center justify-between py-3 pl-2"
                  >
                    <div className="min-w-0 flex-1">
                      <span className="text-sm font-medium">{p.displayName}</span>
                      <p className="text-xs text-muted-foreground">Provider</p>
                    </div>
                    <TinySwitch
                      checked={selectedProviders.includes(p.id)}
                      onCheckedChange={() => toggleProvider(p.id)}
                    />
                  </div>
                ))}
                {models
                  ?.filter((m: any) => m.isEnabled)
                  .map((m: any) => (
                    <div
                      key={m.id}
                      className="flex items-center justify-between py-3 pl-2"
                    >
                      <div className="min-w-0 flex-1">
                        <span className="text-sm font-medium">{m.displayName}</span>
                        <p className="text-xs text-muted-foreground">{m.providerName}</p>
                      </div>
                      <TinySwitch
                        checked={selectedModels.includes(m.modelId)}
                        onCheckedChange={() => toggleModel(m.modelId)}
                      />
                    </div>
                  ))}
              </div>
            )}
          </SettingsPage.Section>

          <SettingsPage.Section title="Detection Types" description="Configure what to scan for and how to respond">
            {Object.entries(DETECTION_LABELS).map(([type, meta]) => {
              const d = dt[type] ?? { enabled: false, action: "block" };
              return (
                <div key={type} className="flex flex-col gap-2 py-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="text-sm font-medium">{meta.label}</span>
                      <p className="text-xs text-muted-foreground mt-0.5">{meta.desc}</p>
                    </div>
                    <TinySwitch
                      checked={d.enabled ?? false}
                      onCheckedChange={(v) => toggleDetection(type, v)}
                    />
                  </div>
                  {d.enabled && (
                    <div className="flex items-center gap-2 pt-2">
                      <span className="text-xs text-muted-foreground">On detection:</span>
                      <Select value={d.action ?? "block"} onValueChange={(v) => changeAction(type, v)}>
                        <SelectTrigger className="h-8 w-[130px] text-xs">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="block">
                            <span className="flex items-center gap-1.5">
                              <Ban className="h-3 w-3" /> Block
                            </span>
                          </SelectItem>
                          <SelectItem value="redact">
                            <span className="flex items-center gap-1.5">
                              <FileEdit className="h-3 w-3" /> Redact
                            </span>
                          </SelectItem>
                          <SelectItem value="flag">
                            <span className="flex items-center gap-1.5">
                              <AlertTriangle className="h-3 w-3" /> Flag
                            </span>
                          </SelectItem>
                          <SelectItem value="audit">
                            <span className="flex items-center gap-1.5">
                              <Eye className="h-3 w-3" /> Audit
                            </span>
                          </SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  )}
                </div>
              );
            })}
          </SettingsPage.Section>

          <SettingsPage.Section title="Prompt Injection Scanner" description="Choose the scanning engine for injection detection">
            <SettingsPage.Row label="Scanner Engine" stack>
              <Select
                value={cfg.scannerMode ?? "regex"}
                onValueChange={(v) => update({ scannerMode: v })}
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(SCANNER_MODE_LABELS).map(([value, label]) => (
                    <SelectItem key={value} value={value}>{label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </SettingsPage.Row>
            <SettingsPage.Row
              label="ML Classifier"
              hint="Lightweight ONNX model for injection pattern classification"
            >
              <TinySwitch
                checked={cfg.mlClassifierEnabled ?? false}
                onCheckedChange={(v) => update({ mlClassifierEnabled: v })}
              />
            </SettingsPage.Row>
          </SettingsPage.Section>

          <SettingsPage.Section title="PII Leakage" description="Detect and protect sensitive information like emails, phone numbers, and credentials">
            <SettingsPage.Row
              label="PII Detection"
              hint="Master toggle for all personally identifiable information scanning"
            >
              <TinySwitch
                checked={dt.pii?.enabled ?? false}
                onCheckedChange={(v) => toggleDetection("pii", v)}
              />
            </SettingsPage.Row>
            {dt.pii?.enabled && (
              <div className="divide-y divide-border/60">
                {Object.entries(PII_TYPE_LABELS).map(([type, meta]) => {
                  const p = pt[type] ?? { enabled: true };
                  return (
                    <div key={type} className="flex items-center justify-between py-3 pl-2">
                      <div className="min-w-0 flex-1">
                        <span className="text-sm font-medium">{meta.label}</span>
                        <p className="text-xs text-muted-foreground">{meta.desc}</p>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className={`text-[11px] font-medium ${SEVERITY_COLORS[meta.severity.toLowerCase()] || "text-muted-foreground"}`}>
                          {meta.severity}
                        </span>
                        <TinySwitch
                          checked={p.enabled ?? false}
                          onCheckedChange={(v) => togglePiiType(type, !!v)}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </SettingsPage.Section>

          <SettingsPage.Section title="Keyword Blocklist" description="Terms and topics to block or flag across all detection types">
            <SettingsPage.Row label="" stack>
              <div className="flex items-center gap-2 w-full">
                <TextInput
                  type="text"
                  value={newTerm}
                  onChange={(e) => setNewTerm(e.target.value)}
                  placeholder="Term to block..."
                  size="small"
                  className="flex-1"
                  onKeyDown={(e) => e.key === "Enter" && addBlocklistTerm()}
                />
                <select
                  value={newCategory}
                  onChange={(e) => setNewCategory(e.target.value)}
                  className="rounded-md border border-border bg-background px-3 py-2 text-xs"
                >
                  <option value="custom">Custom</option>
                  <option value="competitors">Competitors</option>
                  <option value="adult">Adult Content</option>
                  <option value="violence">Violence</option>
                  <option value="legal">Legal</option>
                </select>
                <Button design="outline" size="xs" onClick={addBlocklistTerm} disabled={!newTerm.trim()}>
                  <Plus className="h-3.5 w-3.5" />
                  Add
                </Button>
              </div>
            </SettingsPage.Row>
            {blocklist.length === 0 ? (
              <p className="text-xs text-muted-foreground py-4 text-center">No blocklist terms configured</p>
            ) : (
              <div className="divide-y divide-border">
                {blocklist.map((entry) => (
                  <div key={entry.id} className="flex items-center justify-between py-2.5">
                    <div className="flex items-center gap-2">
                      <span className="text-sm">{entry.term}</span>
                      <span className="rounded bg-muted px-1.5 py-0.5 text-[10px] text-muted-foreground">
                        {entry.category}
                      </span>
                    </div>
                    <IconButton
                      design="ghost"
                      type="button"
                      aria-label="Remove term"
                      onClick={() => removeBlocklistTerm(entry.id)}
                      className="hover:bg-destructive/10 hover:text-destructive"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </IconButton>
                  </div>
                ))}
              </div>
            )}
          </SettingsPage.Section>

          <SettingsPage.Section title="Advanced Detection" description="ML-based and secondary classification options">
            <SettingsPage.Row
              label="LLM Secondary Check"
              hint="Use a fast LLM for secondary classification on suspicious prompts"
            >
              <TinySwitch
                checked={cfg.llmSecondaryEnabled ?? false}
                onCheckedChange={(v) => update({ llmSecondaryEnabled: v })}
              />
            </SettingsPage.Row>
            <SettingsPage.Row
              label="Response Scanning"
              hint="Scan LLM responses for PII or policy violations before delivery"
            >
              <TinySwitch
                checked={cfg.responseScanningEnabled ?? false}
                onCheckedChange={(v) => update({ responseScanningEnabled: v })}
              />
            </SettingsPage.Row>
          </SettingsPage.Section>

          <SettingsPage.Section title="Audit Log" description="Recent guardrails detections and actions" action={<ScrollText className="h-4 w-4 text-muted-foreground" />}>
            {!auditData || auditData.entries?.length === 0 ? (
              <div className="flex flex-col items-center gap-2 py-8">
                <ShieldCheck className="h-8 w-8 text-muted-foreground/40" />
                <p className="text-xs text-muted-foreground">No detections yet</p>
              </div>
            ) : (
              <div className="divide-y divide-border">
                {auditData.entries.slice(0, 10).map((entry: any) => (
                  <div key={entry.id} className="py-3">
                    <div className="flex items-center gap-2">
                      <span className={`text-xs font-medium ${SEVERITY_COLORS[entry.severity] || "text-muted-foreground"}`}>
                        {entry.detectionType}
                      </span>
                      <span className="rounded bg-muted px-1.5 py-0.5 text-[10px] text-muted-foreground">
                        {entry.action}
                      </span>
                      <span className="text-[11px] text-muted-foreground ml-auto">
                        {new Date(entry.createdAt).toLocaleString()}
                      </span>
                    </div>
                    <p className="mt-1 font-mono text-[11px] text-muted-foreground truncate">
                      {entry.matched}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </SettingsPage.Section>
        </>
      )}

      {!enabled && (
        <SettingsPage.Section>
          <div className="flex flex-col items-center gap-3 py-12">
            <ShieldAlert className="h-10 w-10 text-muted-foreground/40" />
            <p className="text-sm text-muted-foreground">Guardrails are currently disabled</p>
            <p className="text-xs text-muted-foreground text-center max-w-md">
              Enable guardrails to scan prompts for injection attacks, detect sensitive information,
              control model access, and enforce content policies.
            </p>
          </div>
        </SettingsPage.Section>
      )}
    </SettingsPage>
  );
}
