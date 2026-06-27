import { useState } from "react";
import { useParams, useLocation } from "wouter";
import { useUser, useLogout } from "@/hooks/use-user";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { CircleUser, CreditCard, Database, ShieldAlert, SlidersHorizontal } from "lucide-react";
import { cn } from "@/lib/utils";
import { TextInput } from "@/components/text-input";

const SECTIONS = [
  { id: "profile", label: "Profile", icon: CircleUser },
  { id: "settings", label: "Settings", icon: SlidersHorizontal },
  { id: "billing", label: "Billing", icon: CreditCard },
  { id: "data", label: "Data", icon: Database },
  { id: "danger", label: "Danger", icon: ShieldAlert },
];

export default function Account() {
  const params = useParams();
  const section = params?.section || "profile";
  const { data: user, isLoading } = useUser();
  const logout = useLogout();

  return (
      <div className="max-w-4xl">
        <h1 className="text-xl font-semibold tracking-tight mb-8">Account</h1>

        <div className="flex gap-8">
          <nav className="w-48 shrink-0 space-y-1">
            {SECTIONS.map((s) => (
              <a
                key={s.id}
                href={`/account/${s.id}`}
                className={cn(
                  "flex items-center gap-2 px-3 py-2 rounded-lg text-[13px] transition-colors",
                  section === s.id
                    ? "bg-muted font-medium"
                    : "text-muted-foreground hover:text-foreground hover:bg-muted/50"
                )}
              >
                <s.icon className="h-4 w-4" strokeWidth={1.5} />
                {s.label}
              </a>
            ))}
          </nav>

          <div className="flex-1">
            {section === "profile" && <ProfileSection user={user} />}
            {section === "settings" && <SettingsSection />}
            {section === "billing" && <BillingSection user={user} />}
            {section === "danger" && <DangerSection onLogout={() => logout.mutate()} />}
          </div>
        </div>
      </div>
  );
}

function ProfileSection({ user }: { user: any }) {
  const queryClient = useQueryClient();
  const [displayName, setDisplayName] = useState(user?.displayName || "");

  const updateProfile = useMutation({
    mutationFn: async (data: any) => {
      const res = await fetch("/api/me", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error("Failed to update");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/me"] });
    },
  });

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-[15px] font-semibold mb-1">Profile</h2>
        <p className="text-[13px] text-muted-foreground">Manage your personal information.</p>
      </div>
      <div className="rounded-xl border p-5 space-y-4">
        <div>
          <label className="text-[12px] font-medium text-muted-foreground mb-1 block">Username</label>
          <p className="text-[14px] font-medium">{user?.username}</p>
        </div>
        <div>
          <label className="text-[12px] font-medium text-muted-foreground mb-1 block">Email</label>
          <p className="text-[14px] font-medium">{user?.email}</p>
        </div>
        <div>
          <label className="text-[12px] font-medium text-muted-foreground mb-1 block">Display Name</label>
          <div className="flex items-center gap-2">
            <TextInput
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="flex-1"
            />
            <button
              onClick={() => updateProfile.mutate({ displayName })}
              disabled={updateProfile.isPending}
              className="h-9 px-4 rounded-lg bg-brand text-brand-foreground text-[12px] font-medium disabled:opacity-50"
            >
              Save
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function SettingsSection() {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-[15px] font-semibold mb-1">Settings</h2>
        <p className="text-[13px] text-muted-foreground">Application preferences.</p>
      </div>
      <div className="rounded-xl border p-5">
        <p className="text-[13px] text-muted-foreground">Additional settings coming soon.</p>
      </div>
    </div>
  );
}

function BillingSection({ user }: { user: any }) {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-[15px] font-semibold mb-1">Billing</h2>
        <p className="text-[13px] text-muted-foreground">Manage your subscription and usage limits.</p>
      </div>
      <div className="rounded-xl border p-5">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-[13px] font-medium">Current Plan</p>
            <p className="text-[13px] text-muted-foreground mt-0.5 capitalize">{user?.plan || "Free"}</p>
          </div>
          <span className={cn(
            "px-2.5 py-1 rounded-lg text-[11px] font-medium",
            user?.plan === "free" ? "bg-muted text-muted-foreground" : "bg-foreground/5 text-foreground"
          )}>
            {user?.plan || "Free"}
          </span>
        </div>
      </div>
    </div>
  );
}

function DangerSection({ onLogout }: { onLogout: () => void }) {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-[15px] font-semibold mb-1">Danger Zone</h2>
        <p className="text-[13px] text-muted-foreground">Irreversible actions.</p>
      </div>
      <div className="rounded-xl border border-destructive/20 p-5">
        <p className="text-[13px] font-medium mb-3">Sign out</p>
        <p className="text-[13px] text-muted-foreground mb-4">Sign out of your account on this device.</p>
        <button
          onClick={onLogout}
          className="h-9 px-4 rounded-lg border border-destructive/30 text-destructive text-[12px] font-medium hover:bg-destructive/5 transition-colors"
        >
          Sign out
        </button>
      </div>
    </div>
  );
}
