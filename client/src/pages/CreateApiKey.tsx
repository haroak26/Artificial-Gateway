import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useWorkspace } from "@/contexts/workspace-context";
import { useLocation } from "wouter";
import { ArrowLeft, Plus, Trash2, Check, Copy, Users, Loader2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Field, FieldLabel, FieldDescription } from "@/components/ui/field";
import { Button } from "@/components/ui/button";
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
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            onClick={() => setLocation("/api-keys")}
            className="[&>svg]:h-4 [&>svg]:w-4"
          >
            <ArrowLeft className="h-4 w-4" />
          </Button>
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
              <Field>
                <FieldLabel htmlFor="cak-name">Name</FieldLabel>
                <Input
                  id="cak-name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="My API Key"
                />
              </Field>
              <Field>
                <FieldLabel>Environment</FieldLabel>
                <Select value={environment} onValueChange={(v: "development" | "production") => setEnvironment(v)}>
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="development">Development</SelectItem>
                    <SelectItem value="production">Production</SelectItem>
                  </SelectContent>
                </Select>
              </Field>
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
                  <Button
                    type="button"
                    variant={selectedProviderIds.length === enabledProviders.length ? "default" : "outline"}
                    size="sm"
                    onClick={() => setSelectedProviderIds(
                      selectedProviderIds.length === enabledProviders.length ? [] : enabledProviders.map((p) => p.id)
                    )}
                    className="h-auto px-2 py-0.5 text-[11px] rounded"
                  >
                    All
                  </Button>
                  {enabledProviders.map((p) => (
                    <Button
                      key={p.id}
                      type="button"
                      variant={selectedProviderIds.includes(p.id) ? "default" : "outline"}
                      size="sm"
                      onClick={() => toggleProvider(p.id)}
                      className="h-auto px-2 py-0.5 text-[11px] rounded"
                    >
                      {p.displayName}
                    </Button>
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
                        <Button
                          type="button"
                          variant={group.models.every((m) => selectedModelIds.includes(m.id)) ? "default" : "outline"}
                          size="sm"
                          onClick={() => {
                            const allGroupModelIds = group.models.map((m) => m.id);
                            const allSelected = allGroupModelIds.every((id) => selectedModelIds.includes(id));
                            setSelectedModelIds((prev) =>
                              allSelected
                                ? prev.filter((id) => !allGroupModelIds.includes(id))
                                : [...prev, ...allGroupModelIds.filter((id) => !prev.includes(id))]
                            );
                          }}
                          className="h-auto px-2 py-0.5 text-[11px] rounded"
                        >
                          All {group.provider.displayName}
                        </Button>
                        {group.models.map((md) => (
                          <Button
                            key={md.id}
                            type="button"
                            variant={selectedModelIds.includes(md.id) ? "default" : "outline"}
                            size="sm"
                            onClick={() => toggleModel(md.id)}
                            className="h-auto px-2 py-0.5 text-[11px] rounded"
                          >
                            {md.displayName}
                          </Button>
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
                <Field>
                  <FieldLabel htmlFor="cak-soft-cap">Soft Cap ($)</FieldLabel>
                  <Input
                    id="cak-soft-cap"
                    type="number"
                    value={softCap}
                    onChange={(e) => setSoftCap(e.target.value)}
                    placeholder="Alert when reached"
                    min="0"
                    step="0.01"
                  />
                  <FieldDescription>Sends an alert when usage reaches this amount</FieldDescription>
                </Field>
                <Field>
                  <FieldLabel htmlFor="cak-hard-cap">Hard Cap ($)</FieldLabel>
                  <Input
                    id="cak-hard-cap"
                    type="number"
                    value={hardCap}
                    onChange={(e) => setHardCap(e.target.value)}
                    placeholder="Disable when reached"
                    min="0"
                    step="0.01"
                  />
                  <FieldDescription>Disables the key when usage reaches this amount</FieldDescription>
                </Field>
              </div>
              {memberConfigs.length > 0 && (
                <div className="rounded-md border border-border divide-y divide-border">
                  <div className="flex items-center gap-3 px-3 py-2">
                    <span className="text-xs font-medium text-foreground">Budget Mode:</span>
                    <Button
                      type="button"
                      variant={budgetMode === "allocated" ? "default" : "outline"}
                      size="sm"
                      onClick={() => setBudgetMode("allocated")}
                      className="h-auto px-2.5 py-1 text-[11px] rounded"
                    >
                      Allocated (per member)
                    </Button>
                    <Button
                      type="button"
                      variant={budgetMode === "pool" ? "default" : "outline"}
                      size="sm"
                      onClick={() => setBudgetMode("pool")}
                      className="h-auto px-2.5 py-1 text-[11px] rounded"
                    >
                      Shared Pool
                    </Button>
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
                    <Button
                      key={m.id}
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => addMember(m)}
                      className="h-auto px-3 py-1.5 text-xs gap-1.5 [&>svg]:h-3 [&>svg]:w-3"
                    >
                      <Plus className="h-3 w-3" />
                      {m.displayName || m.username}
                    </Button>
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
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon-sm"
                            onClick={() => removeMember(mc.userId)}
                            className="size-7 hover:bg-destructive/10 hover:text-destructive"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                          <Field>
                            <FieldLabel htmlFor={`cak-member-soft-${mc.userId}`}>Soft Cap ($)</FieldLabel>
                            <Input
                              id={`cak-member-soft-${mc.userId}`}
                              type="number"
                              value={mc.softCap}
                              onChange={(e) => updateMember(mc.userId, "softCap", e.target.value)}
                              placeholder={softCap || "No limit"}
                              min="0"
                              step="0.01"
                              className="h-8"
                            />
                          </Field>
                          <Field>
                            <FieldLabel htmlFor={`cak-member-hard-${mc.userId}`}>Hard Cap ($)</FieldLabel>
                            <Input
                              id={`cak-member-hard-${mc.userId}`}
                              type="number"
                              value={mc.hardCap}
                              onChange={(e) => updateMember(mc.userId, "hardCap", e.target.value)}
                              placeholder={hardCap || "No limit"}
                              min="0"
                              step="0.01"
                              className="h-8"
                            />
                          </Field>
                        </div>
                        <div>
                          <label className="mb-1 block text-[11px] font-medium text-muted-foreground">Allowed Providers</label>
                          <div className="flex flex-wrap gap-1.5">
                              {enabledProviders.map((p) => (
                                <Button
                                  key={p.id}
                                  type="button"
                                  variant={mc.allowedProviderIds.includes(p.id) ? "default" : "outline"}
                                  size="sm"
                                  onClick={() => {
                                    const current = mc.allowedProviderIds;
                                    updateMember(
                                      mc.userId,
                                      "allowedProviderIds",
                                      current.includes(p.id) ? current.filter((id) => id !== p.id) : [...current, p.id]
                                    );
                                  }}
                                  className="h-auto px-2 py-0.5 text-[11px] rounded"
                                >
                                  {p.displayName}
                                </Button>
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
                                    <Button
                                      key={md.id}
                                      type="button"
                                      variant={mc.allowedModelIds.includes(md.id) ? "default" : "outline"}
                                      size="sm"
                                      onClick={() => {
                                        const current = mc.allowedModelIds;
                                        updateMember(
                                          mc.userId,
                                          "allowedModelIds",
                                          current.includes(md.id) ? current.filter((id) => id !== md.id) : [...current, md.id]
                                        );
                                      }}
                                      className="h-auto px-2 py-0.5 text-[11px] rounded"
                                    >
                                      {md.displayName}
                                    </Button>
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
              <Field>
                <FieldLabel htmlFor="cak-expires-at">Expires At</FieldLabel>
                <Input
                  id="cak-expires-at"
                  type="datetime-local"
                  value={expiresAt}
                  onChange={(e) => setExpiresAt(e.target.value)}
                />
                <FieldDescription>Leave empty for no expiry</FieldDescription>
              </Field>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Field>
                  <FieldLabel htmlFor="cak-allow-from">Allow From</FieldLabel>
                  <Input
                    id="cak-allow-from"
                    type="time"
                    value={timeWindowStart}
                    onChange={(e) => setTimeWindowStart(e.target.value)}
                  />
                </Field>
                <Field>
                  <FieldLabel htmlFor="cak-allow-until">Allow Until</FieldLabel>
                  <Input
                    id="cak-allow-until"
                    type="time"
                    value={timeWindowEnd}
                    onChange={(e) => setTimeWindowEnd(e.target.value)}
                  />
                </Field>
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-medium text-foreground">Allowed Days</label>
                <div className="flex flex-wrap gap-1.5">
                  {dayLabels.map((label, i) => (
                    <Button
                      key={label}
                      type="button"
                      variant={timeWindowDays & dayBits[i] ? "default" : "outline"}
                      size="sm"
                      onClick={() => toggleDay(dayBits[i])}
                      className="h-auto px-2.5 py-1 text-[11px] rounded"
                    >
                      {label}
                    </Button>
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
              <Field>
                <FieldLabel htmlFor="cak-webhook-url">Webhook URL</FieldLabel>
                <Input
                  id="cak-webhook-url"
                  type="url"
                  value={webhookUrl}
                  onChange={(e) => setWebhookUrl(e.target.value)}
                  placeholder="https://hooks.example.com/budget-alerts"
                />
              </Field>
              <Field>
                <FieldLabel htmlFor="cak-webhook-secret">Webhook Secret</FieldLabel>
                <Input
                  id="cak-webhook-secret"
                  type="password"
                  value={webhookSecret}
                  onChange={(e) => setWebhookSecret(e.target.value)}
                  placeholder="Optional secret for verification"
                />
                <FieldDescription>
                  Sent as X-Webhook-Secret header. Fire at 50%, 75%, 90%, and 100% of hard cap.
                </FieldDescription>
              </Field>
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
              <Field>
                <FieldLabel>Rotation Period</FieldLabel>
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
                <FieldDescription>
                  New key is auto-generated before expiry. Old key enters a grace period.
                </FieldDescription>
              </Field>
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
                <Field className="mt-3">
                  <FieldLabel htmlFor="cak-template-name">Template name</FieldLabel>
                  <Input
                    id="cak-template-name"
                    value={templateName}
                    onChange={(e) => setTemplateName(e.target.value)}
                    placeholder="Template name (e.g., Production Frontend)"
                  />
                </Field>
              )}
            </PanelBody>
          </Panel>

          {/* Submit */}
          <div className="flex items-center justify-end gap-3 pb-8">
            <Button variant="outline" onClick={() => setLocation("/api-keys")}>
              Cancel
            </Button>
            <Button
              onClick={() => createKey.mutate()}
              disabled={createKey.isPending}
            >
              {createKey.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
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
