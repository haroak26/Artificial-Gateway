import { useState } from "react";
import { Mail, UserMinus, Shield, Crown } from "lucide-react";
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

type Role = "owner" | "admin" | "member";

interface Member {
  id: number;
  name: string;
  email: string;
  role: Role;
  added: string;
}

const initialMembers: Member[] = [
  { id: 1, name: "You", email: "you@example.com", role: "owner", added: "Jan 2025" },
  { id: 2, name: "Alice Chen", email: "alice@example.com", role: "admin", added: "Feb 2025" },
  { id: 3, name: "Bob Martinez", email: "bob@example.com", role: "member", added: "Mar 2025" },
];

const roleBadge: Record<Role, "default" | "outline" | "solid" | "destructive"> = {
  owner: "solid",
  admin: "default",
  member: "outline",
};

export default function Team() {
  const [members, setMembers] = useState(initialMembers);
  const [inviteEmail, setInviteEmail] = useState("");

  const inviteMember = () => {
    const email = inviteEmail.trim();
    if (!email) return;
    const newMember: Member = {
      id: Date.now(),
      name: email.split("@")[0],
      email,
      role: "member",
      added: "Just now",
    };
    setMembers([...members, newMember]);
    setInviteEmail("");
  };

  const removeMember = (id: number) => {
    setMembers(members.filter((m) => m.id !== id));
  };

  return (
    <div className="flex-1">
      <PageHeader
        title="Team"
        subtitle="Manage workspace members and roles"
      />

      <Section size="tight">
        <Container className="space-y-5">
          <Panel>
            <PanelHeader>
              <div>
                <PanelTitle>Invite Member</PanelTitle>
                <PanelDescription className="mt-0.5">
                  Send an invite to join your workspace
                </PanelDescription>
              </div>
            </PanelHeader>
            <PanelBody>
              <div className="flex flex-col gap-2.5 md:flex-row md:items-center">
                <TextInput
                  type="email"
                  value={inviteEmail}
                  onChange={(e) => setInviteEmail(e.target.value)}
                  placeholder="colleague@company.com"
                  className="flex-1"
                  onKeyDown={(e) => e.key === "Enter" && inviteMember()}
                />
                <button
                  type="button"
                  onClick={inviteMember}
                  className="inline-flex h-9 items-center gap-1.5 border border-border bg-background px-4 text-xs font-medium text-foreground transition-colors hover:bg-muted"
                >
                  <Mail className="h-3.5 w-3.5" />
                  Send Invite
                </button>
              </div>
            </PanelBody>
          </Panel>

          <Panel>
            <PanelHeader>
              <PanelTitle>Members ({members.length})</PanelTitle>
            </PanelHeader>
            <div className="divide-y divide-border">
              {members.map((m) => (
                <div key={m.id} className="flex items-center justify-between px-5 py-4">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="flex size-8 shrink-0 items-center justify-center bg-muted text-xs font-medium">
                      {m.name.charAt(0).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-medium">{m.name}</p>
                        {m.role === "owner" && <Crown className="h-3 w-3 text-yellow-500" />}
                      </div>
                      <p className="text-xs text-muted-foreground">{m.email}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <Tag variant={roleBadge[m.role]}>{m.role}</Tag>
                    {m.role !== "owner" && (
                      <button
                        type="button"
                        onClick={() => removeMember(m.id)}
                        className="flex size-8 items-center justify-center text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
                      >
                        <UserMinus className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </Panel>
        </Container>
      </Section>
    </div>
  );
}
