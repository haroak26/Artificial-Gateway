import { useState, useCallback } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useWorkspace } from "@/contexts/workspace-context";
import { useToast } from "@/hooks/use-toast";
import {
  Shield,
  ShieldCheck,
  ShieldAlert,
  ShieldOff,
  Plus,
  Trash2,
  AlertTriangle,
  Eye,
  Ban,
  FileEdit,
  ScrollText,
  TestTube,
  Lightbulb,
  Search,
  RefreshCw,
  FlaskConical,
} from "lucide-react";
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
} from "@/components/system";
import { TinySwitch } from "@/components/ui/tiny-switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const DETECTION_LABELS: Record<string, { label: string; desc: string }> = {
  injection: {
    label: "Prompt Injection",
    desc: "Jailbreak attempts, role-playing attacks, instruction override",
  },
  pii: {
    label: "PII Leakage",
    desc: "SSNs, credit cards, API keys, emails, phone numbers",
  },
  codeLeakage: {
    label: "Code Leakage",
    desc: "Source code in prompts from unauthorized contexts",
  },
  topicPolicy: {
    label: "Topic Policy",
    desc: "Configurable blocklists for competitors, adult content, violence",
  },
};

const DETECTION_TYPE_OPTIONS = [
  { value: "injection", label: "Injection" },
  { value: "pii", label: "PII" },
  { value: "code", label: "Code" },
  { value: "custom", label: "Custom" },
] as const;

const ACTION_OPTIONS = [
  { value: "block", label: "Block", icon: Ban },
  { value: "redact", label: "Redact", icon: FileEdit },
  { value: "flag", label: "Flag", icon: AlertTriangle },
  { value: "audit", label: "Audit", icon: Eye },
] as const;

const SEVERITY_LABELS: Record<string, { label: string; color: string }> = {
  low: { label: "Low", color: "text-yellow-500 bg-yellow-500/10" },
  medium: { label: "Medium", color: "text-orange-500 bg-orange-500/10" },
  high: { label: "High", color: "text-red-500 bg-red-500/10" },
  critical: { label: "Critical", color: "text-red-600 bg-red-600/10" },
};

function classNames(...classes: (string | false | null | undefined)[]): string {
  return classes.filter(Boolean).join(" ");
}

function FirewallSkeleton() {
  return (
    <div className="flex-1">
      <PageHeader title="Firewall" subtitle="Configure prompt injection and PII scanning" width="full" />
      <Section size="tight">
        <Container width="full" className="space-y-5">
          {[1, 2, 3, 4].map((i) => (
            <Panel key={i}>
              <PanelBody>
                <div className="h-14 animate-pulse rounded-lg bg-muted" />
              </PanelBody>
            </Panel>
          ))}
        </Container>
      </Section>
    </div>
  );
}

export default function Firewall() {
  const { activeWorkspaceId } = useWorkspace();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  // ── Data fetching ────────────────────────────────────────────────────

  const { data: config, isLoading } = useQuery<any>({
    queryKey: [`/api/workspaces/${activeWorkspaceId}/firewall`],
    enabled: !!activeWorkspaceId,
  });

  const { data: auditData, refetch: refetchAudit } = useQuery<any>({
    queryKey: [`/api/workspaces/${activeWorkspaceId}/firewall/logs`],
    enabled: !!activeWorkspaceId,
  });

  const { data: apiKeys } = useQuery<any[]>({
    queryKey: [`/api/workspaces/${activeWorkspaceId}/api-keys`],
    enabled: !!activeWorkspaceId,
  });

  // ── Save mutation ────────────────────────────────────────────────────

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
      toast({ title: "Firewall updated", description: "Configuration saved successfully." });
    },
    onError: (err: Error) => {
      toast({ title: "Save failed", description: err.message, variant: "destructive" });
    },
  });

  // ── Local config state ───────────────────────────────────────────────

  const [localConfig, setLocalConfig] = useState<Record<string, any> | null>(null);
  const cfg = localConfig ?? config ?? { enabled: false, detectionTypes: {} };
  const enabled = cfg.enabled ?? false;
  const dt = cfg.detectionTypes ?? {};

  const patchConfig = useCallback(
    (patch: Record<string, any>) => {
      const next = { ...cfg, ...patch };
      setLocalConfig(next);
      saveConfig.mutate(next);
    },
    [cfg, saveConfig]
  );

  // ── Detection type toggles ───────────────────────────────────────────

  const toggleEnabled = (val: boolean) => patchConfig({ enabled: val });

  const toggleDetection = (type: string, val: boolean) => {
    patchConfig({
      detectionTypes: {
        ...dt,
        [type]: { ...(dt[type] ?? { action: "block" }), enabled: val },
      },
    });
  };

  const changeAction = (type: string, action: string) => {
    patchConfig({
      detectionTypes: {
        ...dt,
        [type]: { ...(dt[type] ?? { enabled: true }), action },
      },
    });
  };

  const toggleAdvanced = (key: string, val: boolean | number | string) => patchConfig({ [key]: val });

  // ── Blocklist ────────────────────────────────────────────────────────

  const [blocklist, setBlocklist] = useState<
    Array<{ id: string; term: string; category: string; enabled: boolean }>
  >(cfg.blocklist ?? []);
  const [newTerm, setNewTerm] = useState("");
  const [newCategory, setNewCategory] = useState("custom");

  const persistBlocklist = (updated: any[]) => {
    setBlocklist(updated);
    saveConfig.mutate({ ...cfg, blocklist: updated });
  };

  const addBlocklistTerm = () => {
    if (!newTerm.trim()) return;
    persistBlocklist([
      ...blocklist,
      { id: crypto.randomUUID(), term: newTerm.trim(), category: newCategory, enabled: true },
    ]);
    setNewTerm("");
    toast({ title: "Term added", description: `"${newTerm.trim()}" added to blocklist.` });
  };

  const removeBlocklistTerm = (id: string) => {
    const term = blocklist.find((t) => t.id === id)?.term;
    persistBlocklist(blocklist.filter((t) => t.id !== id));
    toast({ title: "Term removed", description: `"${term}" removed from blocklist.` });
  };

  // ── Custom regex rules ───────────────────────────────────────────────

  const [rules, setRules] = useState<
    Array<{
      id: string;
      name: string;
      pattern: string;
      detectionType: string;
      action: string;
      enabled: boolean;
    }>
  >(cfg.customRegexRules ?? []);
  const [showNewRule, setShowNewRule] = useState(false);
  const [newRuleName, setNewRuleName] = useState("");
  const [newRulePattern, setNewRulePattern] = useState("");
  const [newRuleType, setNewRuleType] = useState("custom");
  const [newRuleAction, setNewRuleAction] = useState("block");
  const [ruleError, setRuleError] = useState("");

  const persistRules = (updated: any[]) => {
    setRules(updated);
    saveConfig.mutate({ ...cfg, customRegexRules: updated });
  };

  const addRule = () => {
    setRuleError("");
    if (!newRuleName.trim()) {
      setRuleError("Rule name is required.");
      return;
    }
    if (!newRulePattern.trim()) {
      setRuleError("Regex pattern is required.");
      return;
    }
    try {
      new RegExp(newRulePattern);
    } catch {
      setRuleError("Invalid regex pattern. Check your syntax.");
      return;
    }
    persistRules([
      ...rules,
      {
        id: crypto.randomUUID(),
        name: newRuleName.trim(),
        pattern: newRulePattern.trim(),
        detectionType: newRuleType,
        action: newRuleAction,
        enabled: true,
      },
    ]);
    setNewRuleName("");
    setNewRulePattern("");
    setNewRuleType("custom");
    setNewRuleAction("block");
    setShowNewRule(false);
    toast({ title: "Rule added", description: `"${newRuleName.trim()}" added.` });
  };

  const removeRule = (id: string) => {
    const rule = rules.find((r) => r.id === id);
    persistRules(rules.filter((r) => r.id !== id));
    toast({ title: "Rule removed", description: `"${rule?.name}" removed.` });
  };

  // ── Test/Dry-Run ─────────────────────────────────────────────────────

  const [testPrompt, setTestPrompt] = useState("");
  const [testResult, setTestResult] = useState<any>(null);
  const [testLoading, setTestLoading] = useState(false);

  const runTest = async () => {
    if (!testPrompt.trim()) return;
    setTestLoading(true);
    setTestResult(null);
    try {
      const res = await fetch(
        apiUrl(`/api/workspaces/${activeWorkspaceId}/firewall/test`),
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({
            messages: [{ role: "user", content: testPrompt }],
          }),
        }
      );
      if (!res.ok) {
        const err = await res.json().catch(() => ({ message: "Test failed" }));
        throw new Error(err.message);
      }
      const data = await res.json();
      setTestResult(data);
    } catch (err: any) {
      toast({
        title: "Test failed",
        description: err.message,
        variant: "destructive",
      });
    } finally {
      setTestLoading(false);
    }
  };

  // ── Audit log filter ─────────────────────────────────────────────────

  const [filterType, setFilterType] = useState<string>("all");
  const filteredAuditEntries = (auditData?.entries ?? []).filter((e: any) => {
    if (filterType === "all") return true;
    return e.detectionType === filterType;
  });

  // ── Per-key override display ────────────────────────────────────────

  const keysWithOverride = (apiKeys ?? []).filter((k: any) => k.firewallOverride);

  // ── Loading state ────────────────────────────────────────────────────

  if (isLoading) return <FirewallSkeleton />;

  return (
    <div className="flex-1">
      <PageHeader
        title="Firewall"
        subtitle="Prompt injection & PII detection for your LLM gateway"
        width="full"
        actions={
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1.5">
              {enabled ? (
                <Shield className="h-4 w-4 text-green-500" />
              ) : (
                <ShieldOff className="h-4 w-4 text-muted-foreground" />
              )}
              <span
                className={`text-xs font-medium ${
                  enabled ? "text-green-500" : "text-muted-foreground"
                }`}
              >
                {enabled ? "Protected" : "Disabled"}
              </span>
            </div>
            <TinySwitch checked={enabled} onCheckedChange={toggleEnabled} />
          </div>
        }
      />

      <Section size="tight">
        <Container className="space-y-5 pb-10">
          {!enabled && (
            <Panel>
              <PanelBody>
                <div className="flex flex-col items-center gap-3 py-12">
                  <ShieldAlert className="h-10 w-10 text-muted-foreground/40" />
                  <p className="text-sm font-medium text-muted-foreground">
                    Firewall is disabled
                  </p>
                  <p className="text-xs text-muted-foreground text-center max-w-md">
                    Enable the firewall to automatically scan every prompt for injection
                    attacks, PII leakage, and policy violations before they reach your LLM
                    provider.
                  </p>
                </div>
              </PanelBody>
            </Panel>
          )}

          {enabled && (
            <>
              {/* ── Detection Types ────────────────────────────────────────── */}
              <Panel>
                <PanelHeader>
                  <PanelTitle>Detection Types</PanelTitle>
                  <PanelDescription className="mt-0.5">
                    Configure what to scan for and how to respond when a match is found
                  </PanelDescription>
                </PanelHeader>
                <PanelBody className="space-y-3">
                  {Object.entries(DETECTION_LABELS).map(([type, meta]) => {
                    const d = dt[type] ?? { enabled: false, action: "block" };
                    return (
                      <div
                        key={type}
                        className="flex flex-col gap-3 rounded-lg border border-border p-4"
                      >
                        <div className="flex items-center justify-between">
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2">
                              <span className="text-sm font-medium">{meta.label}</span>
                              {d.enabled && (
                                <span className="rounded bg-primary/10 px-1.5 py-0.5 text-[10px] font-medium text-primary">
                                  {ACTION_OPTIONS.find((a) => a.value === d.action)
                                    ?.label ?? d.action}
                                </span>
                              )}
                            </div>
                            <p className="text-xs text-muted-foreground mt-0.5">
                              {meta.desc}
                            </p>
                          </div>
                          <TinySwitch
                            checked={d.enabled ?? false}
                            onCheckedChange={(v) => toggleDetection(type, v)}
                          />
                        </div>
                        {d.enabled && (
                          <div className="flex items-center gap-2 pt-1">
                            <span className="text-xs text-muted-foreground">
                              On match:
                            </span>
                            <Select
                              value={d.action ?? "block"}
                              onValueChange={(v) => changeAction(type, v)}
                            >
                              <SelectTrigger className="h-8 w-[130px] text-xs">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                {ACTION_OPTIONS.map((opt) => (
                                  <SelectItem key={opt.value} value={opt.value}>
                                    <span className="flex items-center gap-1.5">
                                      <opt.icon className="h-3 w-3" />
                                      {opt.label}
                                    </span>
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </PanelBody>
              </Panel>

              {/* ── Custom Regex Rules ─────────────────────────────────────── */}
              <Panel>
                <PanelHeader>
                  <div className="flex items-center justify-between">
                    <div>
                      <PanelTitle>Custom Regex Rules</PanelTitle>
                      <PanelDescription className="mt-0.5">
                        Define your own regex patterns for custom threat detection
                      </PanelDescription>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowNewRule(true)}
                      className="inline-flex h-8 items-center gap-1 rounded-md border border-border bg-background px-3 text-xs font-medium transition-colors hover:bg-muted"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Add Rule
                    </button>
                  </div>
                </PanelHeader>

                {/* New rule form */}
                {showNewRule && (
                  <div className="border-b border-border px-5 py-4">
                    <div className="space-y-3">
                      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                        <div>
                          <label className="block text-xs font-medium text-foreground mb-1">
                            Rule Name
                          </label>
                          <input
                            type="text"
                            value={newRuleName}
                            onChange={(e) => setNewRuleName(e.target.value)}
                            placeholder="e.g., Slack token pattern"
                            className="w-full rounded-md border border-border bg-background px-3 py-2 text-xs"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-foreground mb-1">
                            Regex Pattern
                          </label>
                          <input
                            type="text"
                            value={newRulePattern}
                            onChange={(e) => setNewRulePattern(e.target.value)}
                            placeholder="e.g., xox[baprs]-[A-Za-z0-9]{10,}"
                            className="w-full rounded-md border border-border bg-background px-3 py-2 text-xs font-mono"
                          />
                        </div>
                      </div>
                      {ruleError && (
                        <p className="text-[11px] text-destructive">{ruleError}</p>
                      )}
                      <div className="flex items-center gap-2">
                        <div className="flex items-center gap-2">
                          <label className="text-xs text-muted-foreground">
                            Detection type:
                          </label>
                          <select
                            value={newRuleType}
                            onChange={(e) => setNewRuleType(e.target.value)}
                            className="rounded-md border border-border bg-background px-2 py-1.5 text-xs"
                          >
                            {DETECTION_TYPE_OPTIONS.map((opt) => (
                              <option key={opt.value} value={opt.value}>
                                {opt.label}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div className="flex items-center gap-2">
                          <label className="text-xs text-muted-foreground">
                            Action:
                          </label>
                          <select
                            value={newRuleAction}
                            onChange={(e) => setNewRuleAction(e.target.value)}
                            className="rounded-md border border-border bg-background px-2 py-1.5 text-xs"
                          >
                            {ACTION_OPTIONS.map((opt) => (
                              <option key={opt.value} value={opt.value}>
                                {opt.label}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div className="ml-auto flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setShowNewRule(false);
                              setRuleError("");
                            }}
                            className="inline-flex h-8 items-center rounded-md border border-border bg-background px-3 text-xs transition-colors hover:bg-muted"
                          >
                            Cancel
                          </button>
                          <button
                            type="button"
                            onClick={addRule}
                            className="inline-flex h-8 items-center rounded-md bg-primary px-3 text-xs font-medium text-primary-foreground transition-colors hover:bg-primary/90"
                          >
                            Save Rule
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* Rules list */}
                <PanelBody>
                  {rules.length === 0 && !showNewRule ? (
                    <div className="flex flex-col items-center gap-2 py-6">
                      <Lightbulb className="h-6 w-6 text-muted-foreground/40" />
                      <p className="text-xs text-muted-foreground">
                        No custom rules defined
                      </p>
                    </div>
                  ) : (
                    <div className="divide-y divide-border">
                      {rules.map((rule) => (
                        <div
                          key={rule.id}
                          className="flex items-center justify-between py-2.5"
                        >
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2">
                              <span className="text-sm font-medium">{rule.name}</span>
                              <Tag>{rule.detectionType}</Tag>
                              <Tag>
                                {ACTION_OPTIONS.find((a) => a.value === rule.action)
                                  ?.label ?? rule.action}
                              </Tag>
                            </div>
                            <code className="mt-0.5 block truncate font-mono text-[11px] text-muted-foreground">
                              {rule.pattern}
                            </code>
                          </div>
                          <button
                            type="button"
                            onClick={() => removeRule(rule.id)}
                            className="ml-2 flex size-7 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </PanelBody>
              </Panel>

              {/* ── Blocklist ──────────────────────────────────────────────── */}
              <Panel>
                <PanelHeader>
                  <PanelTitle>Blocklist</PanelTitle>
                  <PanelDescription className="mt-0.5">
                    Terms and topics to scan across all detection types
                  </PanelDescription>
                </PanelHeader>
                <PanelBody>
                  <div className="flex items-center gap-2 mb-4">
                    <input
                      type="text"
                      value={newTerm}
                      onChange={(e) => setNewTerm(e.target.value)}
                      placeholder="Term to block..."
                      className="flex-1 rounded-md border border-border bg-background px-3 py-2 text-xs"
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
                    <button
                      type="button"
                      onClick={addBlocklistTerm}
                      disabled={!newTerm.trim()}
                      className="inline-flex h-9 items-center gap-1.5 rounded-md border border-border bg-background px-3 text-xs font-medium transition-colors hover:bg-muted disabled:opacity-50"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Add
                    </button>
                  </div>
                  {blocklist.length === 0 ? (
                    <p className="py-4 text-center text-xs text-muted-foreground">
                      No blocklist terms configured
                    </p>
                  ) : (
                    <div className="divide-y divide-border">
                      {blocklist.map((entry) => (
                        <div
                          key={entry.id}
                          className="flex items-center justify-between py-2.5"
                        >
                          <div className="flex items-center gap-2">
                            <span className="text-sm">{entry.term}</span>
                            <span className="rounded bg-muted px-1.5 py-0.5 text-[10px] text-muted-foreground">
                              {entry.category}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => removeBlocklistTerm(entry.id)}
                            className="flex size-7 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </PanelBody>
              </Panel>

              {/* ── Test / Dry-Run ─────────────────────────────────────────── */}
              <Panel>
                <PanelHeader>
                  <div className="flex items-center justify-between">
                    <div>
                      <PanelTitle>Test / Dry-Run</PanelTitle>
                      <PanelDescription className="mt-0.5">
                        Test a prompt against the firewall without sending it to a
                        provider
                      </PanelDescription>
                    </div>
                    <FlaskConical className="h-4 w-4 text-muted-foreground" />
                  </div>
                </PanelHeader>
                <PanelBody>
                  <div className="space-y-3">
                    <textarea
                      value={testPrompt}
                      onChange={(e) => setTestPrompt(e.target.value)}
                      placeholder="Enter a prompt to test..."
                      rows={3}
                      className="w-full rounded-md border border-border bg-background px-3 py-2 text-xs font-mono resize-y"
                    />
                    <div className="flex items-center justify-between">
                      <p className="text-[11px] text-muted-foreground">
                        This will not send the prompt to any provider
                      </p>
                      <button
                        type="button"
                        onClick={runTest}
                        disabled={!testPrompt.trim() || testLoading}
                        className="inline-flex h-8 items-center gap-1.5 rounded-md bg-primary px-3 text-xs font-medium text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-50"
                      >
                        {testLoading ? (
                          <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <TestTube className="h-3.5 w-3.5" />
                        )}
                        {testLoading ? "Testing..." : "Run Test"}
                      </button>
                    </div>

                    {/* Test results */}
                    {testResult && (
                      <div className="rounded-lg border border-border overflow-hidden">
                        <div className="flex items-center gap-2 border-b border-border bg-muted/30 px-4 py-2">
                          {testResult.blocked ? (
                            <ShieldAlert className="h-4 w-4 text-destructive" />
                          ) : testResult.redacted ? (
                            <FileEdit className="h-4 w-4 text-orange-500" />
                          ) : (
                            <ShieldCheck className="h-4 w-4 text-green-500" />
                          )}
                          <span
                            className={`text-xs font-medium ${
                              testResult.blocked
                                ? "text-destructive"
                                : testResult.redacted
                                ? "text-orange-500"
                                : "text-green-500"
                            }`}
                          >
                            {testResult.blocked
                              ? "Blocked"
                              : testResult.redacted
                              ? "Redacted"
                              : "Passed"}
                          </span>
                          <span className="text-[11px] text-muted-foreground">
                            {testResult.detectionCount} detection
                            {testResult.detectionCount !== 1 ? "s" : ""}
                          </span>
                        </div>
                        {testResult.detections.length > 0 && (
                          <div className="divide-y divide-border">
                            {testResult.detections.map((d: any, i: number) => (
                              <div key={i} className="px-4 py-2.5">
                                <div className="flex items-center gap-2">
                                  <span
                                    className={classNames(
                                      "rounded px-1.5 py-0.5 text-[10px] font-medium",
                                      SEVERITY_LABELS[d.severity]?.color ??
                                        "text-muted-foreground bg-muted"
                                    )}
                                  >
                                    {SEVERITY_LABELS[d.severity]?.label ?? d.severity}
                                  </span>
                                  <Tag>{d.type}</Tag>
                                  <Tag>{d.action}</Tag>
                                </div>
                                <code className="mt-1 block truncate font-mono text-[11px] text-muted-foreground">
                                  {d.matched}
                                </code>
                              </div>
                            ))}
                          </div>
                        )}
                        {testResult.redactedMessages && (
                          <div className="border-t border-border bg-muted/20 px-4 py-3">
                            <p className="text-[11px] font-medium text-muted-foreground mb-1">
                              Redacted output:
                            </p>
                            <code className="block rounded bg-background p-2 font-mono text-[11px] text-foreground whitespace-pre-wrap">
                              {testResult.redactedMessages[0]}
                            </code>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </PanelBody>
              </Panel>

              {/* ── Advanced Detection ─────────────────────────────────────── */}
              <Panel>
                <PanelHeader>
                  <PanelTitle>Advanced Detection</PanelTitle>
                  <PanelDescription className="mt-0.5">
                    ML-based and secondary classification options
                  </PanelDescription>
                </PanelHeader>
                <PanelBody className="space-y-5">
                  {/* ML Classifier */}
                  <div className="flex flex-col gap-3 rounded-lg border border-border p-4">
                    <div className="flex items-center justify-between">
                      <div className="min-w-0 flex-1">
                        <span className="text-sm font-medium">
                          ML Classifier
                        </span>
                        <p className="text-xs text-muted-foreground">
                          Lightweight feature-based classifier for injection
                          pattern detection (~2-10ms added latency). Detects
                          instruction overrides, jailbreaks, role-playing
                          attacks, and prompt exfiltration.
                        </p>
                      </div>
                      <TinySwitch
                        checked={cfg.mlClassifierEnabled ?? false}
                        onCheckedChange={(v) =>
                          toggleAdvanced("mlClassifierEnabled", v)
                        }
                      />
                    </div>
                    {cfg.mlClassifierEnabled && (
                      <div className="flex items-center gap-3">
                        <span className="text-xs text-muted-foreground whitespace-nowrap">
                          Threshold:
                        </span>
                        <input
                          type="range"
                          min="0.1"
                          max="0.95"
                          step="0.05"
                          value={cfg.mlClassifierThreshold ?? 0.6}
                          onChange={(e) =>
                            toggleAdvanced(
                              "mlClassifierThreshold",
                              parseFloat(e.target.value)
                            )
                          }
                          className="flex-1 h-1.5 cursor-pointer accent-primary"
                        />
                        <code className="w-10 text-center text-xs font-mono tabular-nums text-foreground">
                          {cfg.mlClassifierThreshold ?? 0.6}
                        </code>
                      </div>
                    )}
                  </div>

                  {/* LLM Secondary Check */}
                  <div className="flex flex-col gap-3 rounded-lg border border-border p-4">
                    <div className="flex items-center justify-between">
                      <div className="min-w-0 flex-1">
                        <span className="text-sm font-medium">
                          LLM Secondary Check
                        </span>
                        <p className="text-xs text-muted-foreground">
                          Uses a configured model to perform secondary
                          classification on suspicious prompts (~1-8s added
                          latency). Best for high-security environments.
                        </p>
                      </div>
                      <TinySwitch
                        checked={cfg.llmSecondaryEnabled ?? false}
                        onCheckedChange={(v) =>
                          toggleAdvanced("llmSecondaryEnabled", v)
                        }
                      />
                    </div>
                    {cfg.llmSecondaryEnabled && (
                      <div className="space-y-3">
                        <div>
                          <label className="block text-xs text-muted-foreground mb-1">
                            Judge model (leave empty for auto-select)
                          </label>
                          <input
                            type="text"
                            value={cfg.llmJudgeModel ?? ""}
                            onChange={(e) =>
                              toggleAdvanced("llmJudgeModel", e.target.value)
                            }
                            placeholder="e.g., gpt-4o-mini"
                            className="w-full rounded-md border border-border bg-background px-3 py-2 text-xs"
                          />
                        </div>
                        <div>
                          <label className="block text-xs text-muted-foreground mb-1">
                            Custom judge prompt (optional)
                          </label>
                          <textarea
                            value={cfg.llmJudgePrompt ?? ""}
                            onChange={(e) =>
                              toggleAdvanced(
                                "llmJudgePrompt",
                                e.target.value
                              )
                            }
                            placeholder="Leave empty for default security classification prompt"
                            rows={2}
                            className="w-full rounded-md border border-border bg-background px-3 py-2 text-xs resize-y"
                          />
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Response Scanning */}
                  <div className="flex items-center justify-between rounded-lg border border-border p-4">
                    <div className="min-w-0 flex-1">
                      <span className="text-sm font-medium">
                        Response Scanning
                      </span>
                      <p className="text-xs text-muted-foreground">
                        Scan LLM responses for PII or policy violations before
                        delivery to the client
                      </p>
                    </div>
                    <TinySwitch
                      checked={cfg.responseScanningEnabled ?? false}
                      onCheckedChange={(v) =>
                        toggleAdvanced("responseScanningEnabled", v)
                      }
                    />
                  </div>
                </PanelBody>
              </Panel>

              {/* ── Per-Key Override ───────────────────────────────────────── */}
              {keysWithOverride.length > 0 && (
                <Panel>
                  <PanelHeader>
                    <PanelTitle>Per-Key Overrides</PanelTitle>
                    <PanelDescription className="mt-0.5">
                      API keys with firewall settings that differ from workspace
                      defaults
                    </PanelDescription>
                  </PanelHeader>
                  <PanelBody>
                    <div className="divide-y divide-border">
                      {keysWithOverride.map((key: any) => (
                        <div key={key.id} className="py-2.5">
                          <div className="flex items-center gap-2">
                            <code className="font-mono text-xs">{key.name}</code>
                            <code className="font-mono text-[11px] text-muted-foreground">
                              {key.keyPrefix}...
                            </code>
                          </div>
                          <pre className="mt-1 rounded bg-muted/50 p-2 font-mono text-[11px] text-muted-foreground overflow-x-auto">
                            {JSON.stringify(key.firewallOverride, null, 2)}
                          </pre>
                        </div>
                      ))}
                    </div>
                  </PanelBody>
                </Panel>
              )}

              {/* ── Audit Log ──────────────────────────────────────────────── */}
              <Panel>
                <PanelHeader>
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <PanelTitle>Audit Log</PanelTitle>
                      <PanelDescription className="mt-0.5">
                        Recent firewall detections and actions taken
                      </PanelDescription>
                    </div>
                    <div className="flex items-center gap-2">
                      <Search className="h-3.5 w-3.5 text-muted-foreground" />
                      <select
                        value={filterType}
                        onChange={(e) => setFilterType(e.target.value)}
                        className="rounded-md border border-border bg-background px-2 py-1.5 text-xs"
                      >
                        <option value="all">All Types</option>
                        <option value="injection">Injection</option>
                        <option value="pii">PII</option>
                        <option value="code_leak">Code Leak</option>
                        <option value="topic_policy">Topic Policy</option>
                      </select>
                      <button
                        type="button"
                        onClick={() => refetchAudit()}
                        className="inline-flex size-7 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted"
                      >
                        <RefreshCw className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </PanelHeader>
                {filteredAuditEntries.length === 0 ? (
                  <PanelBody>
                    <div className="flex flex-col items-center gap-2 py-8">
                      <ShieldCheck className="h-8 w-8 text-muted-foreground/40" />
                      <p className="text-xs text-muted-foreground">
                        {auditData?.entries?.length === 0
                          ? "No detections yet"
                          : "No matching entries"}
                      </p>
                    </div>
                  </PanelBody>
                ) : (
                  <div className="divide-y divide-border">
                    {filteredAuditEntries.map((entry: any) => (
                      <div key={entry.id} className="px-5 py-3">
                        <div className="flex items-center gap-2">
                          <span
                            className={classNames(
                              "rounded px-1.5 py-0.5 text-[10px] font-medium",
                              SEVERITY_LABELS[entry.severity]?.color ??
                                "text-muted-foreground bg-muted"
                            )}
                          >
                            {SEVERITY_LABELS[entry.severity]?.label ?? entry.severity}
                          </span>
                          <Tag>{entry.detectionType}</Tag>
                          <Tag>{entry.action}</Tag>
                          <span className="ml-auto text-[11px] text-muted-foreground">
                            {new Date(entry.createdAt).toLocaleString(undefined, {
                              month: "short",
                              day: "numeric",
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                          </span>
                        </div>
                        <p className="mt-1 font-mono text-[11px] text-muted-foreground truncate">
                          {entry.matched}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </Panel>
            </>
          )}
        </Container>
      </Section>
    </div>
  );
}
