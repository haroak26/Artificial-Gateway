import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Mail, Crown, Copy, Trash2, UserPlus, X, Clock, Loader2 } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { useWorkspace } from "@/contexts/workspace-context";
import { useToast } from "@/hooks/use-toast";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { apiUrl } from "@/lib/utils";
import { SettingsPage } from "@/components/SettingsPage";
import { Tag } from "@/components/system";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

type Member = {
  id: string;
  userId: string;
  username: string;
  email: string;
  displayName: string | null;
  role: string;
  joinedAt: string;
};

type Invitation = {
  id: string;
  email: string;
  role: string;
  status: string;
  token: string;
  expiresAt: string;
  createdAt: string;
  acceptLink?: string;
  inviter: { id: string; username: string; displayName: string | null };
};

export default function Team() {
  const { user } = useAuth();
  const { activeWorkspaceId } = useWorkspace();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState("member");
  const [copiedLink, setCopiedLink] = useState<string | null>(null);

  const { data: members = [], isLoading: membersLoading } = useQuery<Member[]>({
    queryKey: [`/api/workspaces/${activeWorkspaceId}/members`],
    enabled: !!activeWorkspaceId,
  });

  const { data: invitations = [], isLoading: invitesLoading } = useQuery<Invitation[]>({
    queryKey: [`/api/workspaces/${activeWorkspaceId}/invitations`],
    enabled: !!activeWorkspaceId,
  });

  const currentMember = members.find((m) => m.userId === user?.id);
  const isOwner = currentMember?.role === "owner";
  const isAdmin = currentMember?.role === "admin" || isOwner;

  const sendInvite = useMutation({
    mutationFn: async () => {
      const res = await fetch(apiUrl(`/api/workspaces/${activeWorkspaceId}/invitations`), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ email: inviteEmail, role: inviteRole }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({ message: "Failed to send invite" }));
        throw new Error(err.message);
      }
      return res.json();
    },
    onSuccess: (data) => {
      toast({ title: "Invitation sent", description: `Invite sent to ${inviteEmail}` });
      setInviteEmail("");
      queryClient.invalidateQueries({ queryKey: [`/api/workspaces/${activeWorkspaceId}/invitations`] });
      setCopiedLink(data.acceptLink);
    },
    onError: (err: Error) => {
      toast({ title: "Failed to send invite", description: err.message, variant: "destructive" });
    },
  });

  const revokeInvite = useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(apiUrl(`/api/workspaces/${activeWorkspaceId}/invitations/${id}`), {
        method: "DELETE",
        credentials: "include",
      });
      if (!res.ok) throw new Error("Failed to revoke invite");
    },
    onSuccess: () => {
      toast({ title: "Invitation cancelled" });
      queryClient.invalidateQueries({ queryKey: [`/api/workspaces/${activeWorkspaceId}/invitations`] });
    },
    onError: (err: Error) => {
      toast({ title: "Failed to revoke", description: err.message, variant: "destructive" });
    },
  });

  const removeMember = useMutation({
    mutationFn: async (memberId: string) => {
      const res = await fetch(apiUrl(`/api/workspaces/${activeWorkspaceId}/members/${memberId}`), {
        method: "DELETE",
        credentials: "include",
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({ message: "Failed to remove member" }));
        throw new Error(err.message);
      }
    },
    onSuccess: () => {
      toast({ title: "Member removed" });
      queryClient.invalidateQueries({ queryKey: [`/api/workspaces/${activeWorkspaceId}/members`] });
    },
    onError: (err: Error) => {
      toast({ title: "Failed to remove", description: err.message, variant: "destructive" });
    },
  });

  const changeRole = useMutation({
    mutationFn: async ({ memberId, role }: { memberId: string; role: string }) => {
      const res = await fetch(apiUrl(`/api/workspaces/${activeWorkspaceId}/members/${memberId}`), {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ role }),
      });
      if (!res.ok) throw new Error("Failed to change role");
    },
    onSuccess: () => {
      toast({ title: "Role updated" });
      queryClient.invalidateQueries({ queryKey: [`/api/workspaces/${activeWorkspaceId}/members`] });
    },
    onError: (err: Error) => {
      toast({ title: "Failed to update role", description: err.message, variant: "destructive" });
    },
  });

  return (
    <SettingsPage title="Team" subtitle="Manage workspace members and roles">
      {isAdmin && (
        <SettingsPage.Section title="Invite Member" description="Send an invite to join your workspace">
          <SettingsPage.Row label="" stack>
            <div className="flex flex-col gap-2.5 md:flex-row md:items-center w-full">
              <Input
                type="email"
                placeholder="colleague@company.com"
                className="flex-1"
                value={inviteEmail}
                onChange={(e) => setInviteEmail(e.target.value)}
              />
              <Select value={inviteRole} onValueChange={setInviteRole}>
                <SelectTrigger className="w-[130px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="member">Member</SelectItem>
                  <SelectItem value="admin">Admin</SelectItem>
                </SelectContent>
              </Select>
              <Button
                onClick={() => sendInvite.mutate()}
                disabled={sendInvite.isPending || !inviteEmail}
              >
                {sendInvite.isPending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <UserPlus className="h-3.5 w-3.5" />}
                {sendInvite.isPending ? "Sending..." : "Send Invite"}
              </Button>
            </div>
          </SettingsPage.Row>
          {copiedLink && (
            <div className="flex items-center gap-2 rounded-md border border-border bg-muted/30 px-3 py-2">
              <code className="flex-1 truncate text-xs text-muted-foreground">{copiedLink}</code>
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                onClick={() => {
                  navigator.clipboard.writeText(copiedLink);
                  toast({ title: "Link copied" });
                }}
                className="hover:bg-transparent"
              >
                <Copy className="h-3.5 w-3.5" />
              </Button>
            </div>
          )}
        </SettingsPage.Section>
      )}

      {invitations.length > 0 && (
        <SettingsPage.Section title={`Pending Invitations (${invitations.length})`}>
          {invitations.map((inv) => {
            const expiresIn = new Date(inv.expiresAt).getTime() - Date.now();
            const expiresDays = Math.ceil(expiresIn / (1000 * 60 * 60 * 24));
            return (
              <div key={inv.id} className="flex items-center justify-between py-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="flex size-8 shrink-0 items-center justify-center bg-muted text-xs font-medium">
                    {inv.email.charAt(0).toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-medium truncate">{inv.email}</p>
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      <Tag variant="solid">{inv.role}</Tag>
                      <span className="flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        {expiresDays > 0 ? `${expiresDays}d remaining` : "Expiring soon"}
                      </span>
                    </div>
                  </div>
                </div>
                {isAdmin && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    onClick={() => revokeInvite.mutate(inv.id)}
                    className="size-7 hover:bg-destructive/10 hover:text-destructive"
                  >
                    <X className="h-3.5 w-3.5" />
                  </Button>
                )}
              </div>
            );
          })}
        </SettingsPage.Section>
      )}

      <SettingsPage.Section title={`Members (${members.length})`}>
        {membersLoading ? (
          <div className="flex items-center justify-center py-8">
            <div className="w-5 h-5 border-2 border-foreground/20 border-t-foreground rounded-full animate-spin" />
          </div>
        ) : (
          members.map((m) => (
            <div key={m.id} className="flex items-center justify-between py-4">
              <div className="flex items-center gap-3 min-w-0">
                <div className="flex size-8 shrink-0 items-center justify-center bg-muted text-xs font-medium">
                  {(m.displayName || m.username).charAt(0).toUpperCase()}
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-medium">{m.displayName || m.username}</p>
                    {m.role === "owner" && <Crown className="h-3 w-3 text-yellow-500" />}
                  </div>
                  <p className="text-xs text-muted-foreground">{m.email}</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                {m.role === "owner" ? (
                  <Tag variant="solid">owner</Tag>
                ) : isOwner ? (
                  <Select
                    value={m.role}
                    onValueChange={(role) => changeRole.mutate({ memberId: m.id, role })}
                  >
                    <SelectTrigger className="h-7 w-[100px] text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="admin">admin</SelectItem>
                      <SelectItem value="member">member</SelectItem>
                    </SelectContent>
                  </Select>
                ) : (
                  <Tag variant="solid">{m.role}</Tag>
                )}
                {isAdmin && m.role !== "owner" && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    onClick={() => {
                      if (window.confirm(`Remove ${m.displayName || m.username} from this workspace?`)) {
                        removeMember.mutate(m.id);
                      }
                    }}
                    className="size-7 hover:bg-destructive/10 hover:text-destructive"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                )}
              </div>
            </div>
          ))
        )}
      </SettingsPage.Section>
    </SettingsPage>
  );
}
