import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useWorkspace } from "@/contexts/workspace-context";
import { useLocation } from "wouter";
import { ArrowLeft, Plus, Trash2, Check, Copy, Users } from "lucide-react";
import { TextInput } from "@/components/text-input";
import { Button } from "@/components/button";
import { SecondaryButton } from "@/components/secondary-button";
import { apiUrl } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

type Provider = { id: string; name: string; displayName: string; isEnabled: boolean };
type Model = { id: string; providerId: string; modelId: string; displayName: string; providerName: string; isEnabled: boolean };
type Member = { id: string; userId: string; username: string; email: string; displayName: string | null; role: string };
type MemberConfig = {
  userId: string;
  username: string;
  email: string;
  hardCap: string;
  softCap: string;
  allowedProviderIds: string[];
  allowedModelIds: string[];
};

export default function CreateApiKey() {
  const { activeWorkspaceId } = useWorkspace();
  const queryClient = useQueryClient();
  const [, setLocation] = useLocation();
  const { toast } = useToast();

  const [name, setName] = useState("");
  const [environment, setEnvironment] = useState<"development" | "production">("development");
  const [selectedProviderIds, setSelectedProviderIds] = useState<string[]>([]);
  const [selectedModelIds, setSelectedModelIds] = useState<string[]>([]);
  const [softCap, setSoftCap] = useState("");
  const [hardCap, setHardCap] = useState("");
  const [memberConfigs, setMemberConfigs] = useState<MemberConfig[]>([]);

  const [expiresAt, setExpiresAt] = useState("");
  const [timeWindowStart, setTimeWindowStart] = useState("");
  const [timeWindowEnd, setTimeWindowEnd] = useState("");
  const [timeWindowDays, setTimeWindowDays] = useState(0);
  const [webhookUrl, setWebhookUrl] = useState("");
  const [webhookSecret, setWebhookSecret] = useState("");
  const [rotationPeriodDays, setRotationPeriodDays] = useState("");
  const [budgetMode, setBudgetMode] = useState<"allocated" | "pool">("allocated");
  const [saveTemplate, setSaveTemplate] = useState(false);
  const [templateName, setTemplateName] = useState("");

  const dayLabels = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
  const dayBits = [1, 2, 4, 8, 16, 32, 64];

  const toggleDay = (bit: number) => {
    setTimeWindowDays((prev) => prev & bit ? prev & ~bit : prev | bit);
  };

  const { data: templates = [] } = useQuery<any[]>({
    queryKey: [`/api/workspaces/${activeWorkspaceId}/templates`],
    enabled: !!activeWorkspaceId,
  });

  const { data: providers = [] } = useQuery<Provider[]>({
    queryKey: ["/api/providers"],
    enabled: !!activeWorkspaceId,
  });

  const { data: allModels = [] } = useQuery<Model[]>({
    queryKey: ["/api/models"],
    enabled: !!activeWorkspaceId,
  });

  const enabledProviders = providers.filter((p) => p.isEnabled);
  const enabledModels = allModels.filter((m) => m.isEnabled && enabledProviders.some((p) => p.id === m.providerId));

  const { data: workspaceMembers = [] } = useQuery<Member[]>({
    queryKey: [`/api/workspaces/${activeWorkspaceId}/members`],
    enabled: !!activeWorkspaceId,
  });

  const modelsByProvider = enabledProviders.map((p) => ({
    provider: p,
    models: enabledModels.filter((m) => m.providerId === p.id),
  })).filter((g) => g.models.length > 0);

  const toggleProvider = (id: string) => {
    setSelectedProviderIds((prev) =>
      prev.includes(id) ? prev.filter((p) => p !== id) : [...prev, id]
    );
  };

  const toggleModel = (id: string) => {
    setSelectedModelIds((prev) =>
      prev.includes(id) ? prev.filter((m) => m !== id) : [...prev, id]
    );
  };

  const addMember = (m: Member) => {
    if (memberConfigs.some((mc) => mc.userId === m.userId)) return;
    setMemberConfigs([...memberConfigs, {
      userId: m.userId,
      username: m.displayName || m.username,
      email: m.email,
      hardCap: "",
      softCap: "",
      allowedProviderIds: [...selectedProviderIds],
      allowedModelIds: [...selectedModelIds],
    }]);
  };

  const removeMember = (userId: string) => {
    setMemberConfigs(memberConfigs.filter((mc) => mc.userId !== userId));
  };

  const updateMember = (userId: string, field: keyof MemberConfig, value: any) => {
    setMemberConfigs(memberConfigs.map((mc) => (mc.userId === userId ? { ...mc, [field]: value } : mc)));
  };

  const selectedMemberIds = memberConfigs.map((mc) => mc.userId);
  const availableMembers = workspaceMembers.filter(
    (m) => !selectedMemberIds.includes(m.userId) && m.role !== "owner"
  );

  const createKey = useMutation({
    mutationFn: async () => {
      const body: any = {
        name: name || "Default",
        environment,
        allowedProviderIds: selectedProviderIds.length > 0 ? selectedProviderIds : undefined,
        allowedModelIds: selectedModelIds.length > 0 ? selectedModelIds : undefined,
        softCap: softCap ? parseFloat(softCap) : undefined,
        hardCap: hardCap ? parseFloat(hardCap) : undefined,
        expiresAt: expiresAt || undefined,
        timeWindowStart: timeWindowStart || undefined,
        timeWindowEnd: timeWindowEnd || undefined,
        timeWindowDays: timeWindowDays || undefined,
        webhookUrl: webhookUrl || undefined,
        webhookSecret: webhookSecret || undefined,
        rotationPeriodDays: rotationPeriodDays ? parseInt(rotationPeriodDays) : undefined,
        budgetMode: memberConfigs.length > 0 ? budgetMode : undefined,
      };
      if (memberConfigs.length > 0) {
        body.members = memberConfigs.map((mc) => ({
          userId: mc.userId,
          hardCap: mc.hardCap ? parseFloat(mc.hardCap) : undefined,
          softCap: mc.softCap ? parseFloat(mc.softCap) : undefined,
          allowedProviderIds: mc.allowedProviderIds.length > 0 ? mc.allowedProviderIds : undefined,
          allowedModelIds: mc.allowedModelIds.length > 0 ? mc.allowedModelIds : undefined,
        }));
      }
      const res = await fetch(apiUrl(`/api/workspaces/${activeWorkspaceId}/api-keys`), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(body),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({ message: "Failed to create key" }));
        throw new Error(err.message);
      }
      return res.json();
    },
    onSuccess: async (data) => {
      queryClient.invalidateQueries({ queryKey: [`/api/workspaces/${activeWorkspaceId}/api-keys`] });
      queryClient.invalidateQueries({ queryKey: [`/api/workspaces/${activeWorkspaceId}/sdk-snippet`] });
      if (saveTemplate && templateName) {
        const config = {
          environment,
          allowedProviderIds: selectedProviderIds,
          allowedModelIds: selectedModelIds,
          softCap,
          hardCap,
          expiresAt,
          timeWindowStart,
          timeWindowEnd,
          timeWindowDays,
          webhookUrl,
          webhookSecret,
          rotationPeriodDays,
          budgetMode,
          members: memberConfigs.map((mc) => ({
            userId: mc.userId,
            hardCap: mc.hardCap,
            softCap: mc.softCap,
            allowedProviderIds: mc.allowedProviderIds,
            allowedModelIds: mc.allowedModelIds,
          })),
        };
        await fetch(apiUrl(`/api/workspaces/${activeWorkspaceId}/templates`), {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({ name: templateName, config }),
        });
        queryClient.invalidateQueries({ queryKey: [`/api/workspaces/${activeWorkspaceId}/templates`] });
      }
      if (data.keys) {
        toast({ title: "Access token created", description: `${data.keys.length} member keys generated` });
      } else {
        toast({ title: "API key created" });
      }
    },
    onError: (err: Error) => {
      toast({ title: "Failed to create", description: err.message, variant: "destructive" });
    },
  });

  return (
    <div className="flex-1">
      <PageHeader
        title={memberConfigs.length > 0 ? "Create Access Token" : "Create API Key"}
        subtitle="Configure a new credential with granular controls"
        width="full"
        back={
          <button
            type="button"
            onClick={() => setLocation("/api-keys")}
            className="flex size-8 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
        }
      />

      <Section size="tight">
        <Container width="full" className="space-y-5">
          {/* Basic Info */}
          <Panel>
            <PanelHeader>
              <PanelTitle>Basic Info</PanelTitle>
              <PanelDescription className="mt-0.5">
                Name and configure your credential
              </PanelDescription>
            </PanelHeader>
            <PanelBody className="space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-foreground">Name</label>
                <TextInput
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="My API Key"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-medium text-foreground">Environment</label>
                <Select value={environment} onValueChange={(v: "development" | "production") => setEnvironment(v)}>
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="development">Development</SelectItem>
                    <SelectItem value="production">Production</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              {memberConfigs.length > 0 && (
                <div className="flex items-center gap-2 rounded-md border border-border bg-muted/30 px-3 py-2">
                  <Users className="h-4 w-4 text-muted-foreground" />
                  <span className="text-xs text-muted-foreground">
                    Creating an <strong>Access Token</strong> — each selected member will receive their own unique key with their specific limits.
                  </span>
                </div>
              )}
            </PanelBody>
          </Panel>

          {/* Allowed Providers & Models */}
          <Panel>
            <PanelHeader>
              <PanelTitle>{memberConfigs.length > 0 ? "Token-Level Providers & Models" : "Allowed Providers & Models"}</PanelTitle>
              <PanelDescription className="mt-0.5">
                {memberConfigs.length > 0
                  ? "These act as defaults for all members. Each member can narrow these further."
                  : "Restrict which providers and models this key can use"}
              </PanelDescription>
            </PanelHeader>
            <PanelBody className="space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-foreground">Allowed Providers</label>
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => setSelectedProviderIds(
                      selectedProviderIds.length === enabledProviders.length ? [] : enabledProviders.map((p) => p.id)
                    )}
                    className={`rounded px-2 py-0.5 text-[11px] font-medium transition-colors ${
                      selectedProviderIds.length === enabledProviders.length
                        ? "bg-foreground text-background"
                        : "bg-muted text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    All
                  </button>
                  {enabledProviders.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => toggleProvider(p.id)}
                      className={`rounded px-2 py-0.5 text-[11px] font-medium transition-colors ${
                        selectedProviderIds.includes(p.id)
                          ? "bg-foreground text-background"
                          : "bg-muted text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      {p.displayName}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-medium text-foreground">Allowed Models</label>
                <div className="flex flex-wrap gap-1.5">
                  {modelsByProvider.map((group) => (
                    <div key={group.provider.id} className="w-full">
                      <p className="mb-1 text-[11px] font-medium text-muted-foreground">{group.provider.displayName}</p>
                      <div className="flex flex-wrap gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            const allGroupModelIds = group.models.map((m) => m.id);
                            const allSelected = allGroupModelIds.every((id) => selectedModelIds.includes(id));
                            setSelectedModelIds((prev) =>
                              allSelected
                                ? prev.filter((id) => !allGroupModelIds.includes(id))
                                : [...prev, ...allGroupModelIds.filter((id) => !prev.includes(id))]
                            );
                          }}
                          className={`rounded px-2 py-0.5 text-[11px] font-medium transition-colors ${
                            group.models.every((m) => selectedModelIds.includes(m.id))
                              ? "bg-foreground text-background"
                              : "bg-muted text-muted-foreground hover:text-foreground"
                          }`}
                        >
                          All {group.provider.displayName}
                        </button>
                        {group.models.map((md) => (
                          <button
                            key={md.id}
                            type="button"
                            onClick={() => toggleModel(md.id)}
                            className={`rounded px-2 py-0.5 text-[11px] font-medium transition-colors ${
                              selectedModelIds.includes(md.id)
                                ? "bg-foreground text-background"
                                : "bg-muted text-muted-foreground hover:text-foreground"
                            }`}
                          >
                            {md.displayName}
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </PanelBody>
          </Panel>

          {/* Usage Caps */}
          <Panel>
            <PanelHeader>
              <PanelTitle>{memberConfigs.length > 0 ? "Token-Level Usage Caps" : "Usage Caps"}</PanelTitle>
              <PanelDescription className="mt-0.5">
                {memberConfigs.length > 0
                  ? "Set the total spending limit for this access token. This cap is shared across all members."
                  : "Set spending limits for this API key. Soft cap sends an alert, hard cap disables the key."}
              </PanelDescription>
            </PanelHeader>
            <PanelBody className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-foreground">Soft Cap ($)</label>
                  <TextInput
                    type="number"
                    value={softCap}
                    onChange={(e) => setSoftCap(e.target.value)}
                    placeholder="Alert when reached"
                    min="0"
                    step="0.01"
                  />
                  <p className="mt-1 text-[11px] text-muted-foreground">Sends an alert when usage reaches this amount</p>
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-foreground">Hard Cap ($)</label>
                  <TextInput
                    type="number"
                    value={hardCap}
                    onChange={(e) => setHardCap(e.target.value)}
                    placeholder="Disable when reached"
                    min="0"
                    step="0.01"
                  />
                  <p className="mt-1 text-[11px] text-muted-foreground">Disables the key when usage reaches this amount</p>
                </div>
              </div>
              {memberConfigs.length > 0 && (
                <div className="rounded-md border border-border divide-y divide-border">
                  <div className="flex items-center gap-3 px-3 py-2">
                    <span className="text-xs font-medium text-foreground">Budget Mode:</span>
                    <button
                      type="button"
                      onClick={() => setBudgetMode("allocated")}
                      className={`rounded px-2.5 py-1 text-[11px] font-medium transition-colors ${
                        budgetMode === "allocated" ? "bg-foreground text-background" : "bg-muted text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      Allocated (per member)
                    </button>
                    <button
                      type="button"
                      onClick={() => setBudgetMode("pool")}
                      className={`rounded px-2.5 py-1 text-[11px] font-medium transition-colors ${
                        budgetMode === "pool" ? "bg-foreground text-background" : "bg-muted text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      Shared Pool
                    </button>
                  </div>
                  {budgetMode === "allocated" && hardCap && (
                    <div className="px-3 py-2">
                      <p className="text-xs text-muted-foreground">
                        ${(parseFloat(hardCap) / (memberConfigs.length || 1)).toFixed(2)} available per member per month
                        ({memberConfigs.length} members, ${parseFloat(hardCap).toFixed(2)} total)
                      </p>
                    </div>
                  )}
                  {budgetMode === "pool" && (
                    <div className="px-3 py-2">
                      <p className="text-xs text-muted-foreground">
                        Shared pool of ${hardCap ? parseFloat(hardCap).toFixed(2) : "∞"} across {memberConfigs.length} members
                      </p>
                    </div>
                  )}
                </div>
              )}
            </PanelBody>
          </Panel>

          {/* Team Members */}
          <Panel>
            <PanelHeader>
              <PanelTitle>Team Members</PanelTitle>
              <PanelDescription className="mt-0.5">
                {memberConfigs.length > 0
                  ? "Each member gets their own unique key with their specific limits"
                  : "Select team members to create an Access Token with per-member keys"}
              </PanelDescription>
            </PanelHeader>
            <PanelBody className="space-y-4">
              {availableMembers.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {availableMembers.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => addMember(m)}
                      className="inline-flex items-center gap-1.5 rounded-md border border-border bg-background px-3 py-1.5 text-xs font-medium text-foreground transition-colors hover:bg-muted"
                    >
                      <Plus className="h-3 w-3" />
                      {m.displayName || m.username}
                    </button>
                  ))}
                </div>
              )}

              {memberConfigs.length > 0 && (
                <div className="divide-y divide-border rounded-lg border border-border">
                  {memberConfigs.map((mc) => {
                    const memberModelsByProvider = modelsByProvider
                      .map((g) => ({
                        provider: g.provider,
                        models: g.models.filter((md) =>
                          mc.allowedProviderIds.length === 0 || mc.allowedProviderIds.includes(g.provider.id)
                        ),
                      }))
                      .filter((g) => g.models.length > 0);

                    return (
                      <div key={mc.userId} className="space-y-3 p-4">
                        <div className="flex items-center justify-between">
                          <div>
                            <p className="text-sm font-medium">{mc.username}</p>
                            <p className="text-xs text-muted-foreground">{mc.email}</p>
                          </div>
                          <button
                            type="button"
                            onClick={() => removeMember(mc.userId)}
                            className="flex size-7 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                          <div>
                            <label className="mb-1 block text-[11px] font-medium text-muted-foreground">Soft Cap ($)</label>
                            <TextInput
                              type="number"
                              size="sm"
                              value={mc.softCap}
                              onChange={(e) => updateMember(mc.userId, "softCap", e.target.value)}
                              placeholder={softCap || "No limit"}
                              min="0"
                              step="0.01"
                            />
                          </div>
                          <div>
                            <label className="mb-1 block text-[11px] font-medium text-muted-foreground">Hard Cap ($)</label>
                            <TextInput
                              type="number"
                              size="sm"
                              value={mc.hardCap}
                              onChange={(e) => updateMember(mc.userId, "hardCap", e.target.value)}
                              placeholder={hardCap || "No limit"}
                              min="0"
                              step="0.01"
                            />
                          </div>
                        </div>
                        <div>
                          <label className="mb-1 block text-[11px] font-medium text-muted-foreground">Allowed Providers</label>
                          <div className="flex flex-wrap gap-1.5">
                            {enabledProviders.map((p) => (
                              <button
                                key={p.id}
                                type="button"
                                onClick={() => {
                                  const current = mc.allowedProviderIds;
                                  updateMember(
                                    mc.userId,
                                    "allowedProviderIds",
                                    current.includes(p.id) ? current.filter((id) => id !== p.id) : [...current, p.id]
                                  );
                                }}
                                className={`rounded px-2 py-0.5 text-[11px] font-medium transition-colors ${
                                  mc.allowedProviderIds.includes(p.id)
                                    ? "bg-foreground text-background"
                                    : "bg-muted text-muted-foreground hover:text-foreground"
                                }`}
                              >
                                {p.displayName}
                              </button>
                            ))}
                          </div>
                        </div>
                        <div>
                          <label className="mb-1 block text-[11px] font-medium text-muted-foreground">Allowed Models</label>
                          <div className="flex flex-wrap gap-1.5">
                            {memberModelsByProvider.map((group) => (
                              <div key={group.provider.id} className="w-full">
                                <div className="flex flex-wrap gap-1.5">
                                  {group.models.map((md) => (
                                    <button
                                      key={md.id}
                                      type="button"
                                      onClick={() => {
                                        const current = mc.allowedModelIds;
                                        updateMember(
                                          mc.userId,
                                          "allowedModelIds",
                                          current.includes(md.id) ? current.filter((id) => id !== md.id) : [...current, md.id]
                                        );
                                      }}
                                      className={`rounded px-2 py-0.5 text-[11px] font-medium transition-colors ${
                                        mc.allowedModelIds.includes(md.id)
                                          ? "bg-foreground text-background"
                                          : "bg-muted text-muted-foreground hover:text-foreground"
                                      }`}
                                    >
                                      {md.displayName}
                                    </button>
                                  ))}
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </PanelBody>
          </Panel>

          {/* Expiry & Time Windows */}
          <Panel>
            <PanelHeader>
              <PanelTitle>Expiry & Schedule</PanelTitle>
              <PanelDescription className="mt-0.5">
                Restrict when this credential can be used
              </PanelDescription>
            </PanelHeader>
            <PanelBody className="space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-foreground">Expires At</label>
                <TextInput
                  type="datetime-local"
                  value={expiresAt}
                  onChange={(e) => setExpiresAt(e.target.value)}
                />
                <p className="mt-1 text-[11px] text-muted-foreground">Leave empty for no expiry</p>
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-foreground">Allow From</label>
                  <TextInput
                    type="time"
                    value={timeWindowStart}
                    onChange={(e) => setTimeWindowStart(e.target.value)}
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-foreground">Allow Until</label>
                  <TextInput
                    type="time"
                    value={timeWindowEnd}
                    onChange={(e) => setTimeWindowEnd(e.target.value)}
                  />
                </div>
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-medium text-foreground">Allowed Days</label>
                <div className="flex flex-wrap gap-1.5">
                  {dayLabels.map((label, i) => (
                    <button
                      key={label}
                      type="button"
                      onClick={() => toggleDay(dayBits[i])}
                      className={`rounded px-2.5 py-1 text-[11px] font-medium transition-colors ${
                        timeWindowDays & dayBits[i]
                          ? "bg-foreground text-background"
                          : "bg-muted text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>
            </PanelBody>
          </Panel>

          {/* Webhook Alerts */}
          <Panel>
            <PanelHeader>
              <PanelTitle>Webhook Alerts</PanelTitle>
              <PanelDescription className="mt-0.5">
                Get notified when usage reaches budget thresholds (50%, 75%, 90%, 100%)
              </PanelDescription>
            </PanelHeader>
            <PanelBody className="space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-foreground">Webhook URL</label>
                <TextInput
                  type="url"
                  value={webhookUrl}
                  onChange={(e) => setWebhookUrl(e.target.value)}
                  placeholder="https://hooks.example.com/budget-alerts"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-medium text-foreground">Webhook Secret</label>
                <TextInput
                  type="password"
                  value={webhookSecret}
                  onChange={(e) => setWebhookSecret(e.target.value)}
                  placeholder="Optional secret for verification"
                />
                <p className="mt-1 text-[11px] text-muted-foreground">
                  Sent as X-Webhook-Secret header. Fire at 50%, 75%, 90%, and 100% of hard cap.
                </p>
              </div>
            </PanelBody>
          </Panel>

          {/* Rotation */}
          <Panel>
            <PanelHeader>
              <PanelTitle>Auto-Rotation</PanelTitle>
              <PanelDescription className="mt-0.5">
                Automatically rotate this credential on a schedule
              </PanelDescription>
            </PanelHeader>
            <PanelBody>
              <div>
                <label className="mb-1.5 block text-xs font-medium text-foreground">Rotation Period</label>
                <Select value={rotationPeriodDays} onValueChange={setRotationPeriodDays}>
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="No auto-rotation" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="">No auto-rotation</SelectItem>
                    <SelectItem value="30">Every 30 days</SelectItem>
                    <SelectItem value="60">Every 60 days</SelectItem>
                    <SelectItem value="90">Every 90 days</SelectItem>
                  </SelectContent>
                </Select>
                <p className="mt-1 text-[11px] text-muted-foreground">
                  New key is auto-generated before expiry. Old key enters a grace period.
                </p>
              </div>
            </PanelBody>
          </Panel>

          {/* Save as Template */}
          <Panel>
            <PanelHeader>
              <PanelTitle>Save as Template</PanelTitle>
              <PanelDescription className="mt-0.5">
                Reuse this configuration later
              </PanelDescription>
            </PanelHeader>
            <PanelBody>
              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="save-template"
                  checked={saveTemplate}
                  onChange={(e) => setSaveTemplate(e.target.checked)}
                  className="rounded border-border"
                />
                <label htmlFor="save-template" className="text-xs text-foreground">
                  Save this configuration as a reusable template
                </label>
              </div>
              {saveTemplate && (
                <TextInput
                  value={templateName}
                  onChange={(e) => setTemplateName(e.target.value)}
                  placeholder="Template name (e.g., Production Frontend)"
                  className="mt-3"
                />
              )}
            </PanelBody>
          </Panel>

          {/* Submit */}
          <div className="flex items-center justify-end gap-3 pb-8">
            <SecondaryButton onClick={() => setLocation("/api-keys")}>
              Cancel
            </SecondaryButton>
            <Button
              tone="brand"
              onClick={() => createKey.mutate()}
              isLoading={createKey.isPending}
            >
              {createKey.isPending
                ? "Creating..."
                : memberConfigs.length > 0
                  ? `Create Access Token (${memberConfigs.length} members)`
                  : "Create API Key"}
            </Button>
          </div>
        </Container>
      </Section>
    </div>
  );
}
