import { useEffect, useState } from "react";
import { useLocation } from "wouter";
import { useMutation } from "@tanstack/react-query";
import { useUser } from "@/hooks/use-user";
import { apiUrl } from "@/lib/utils";

export default function AcceptInvitation() {
  const [params, setParams] = useState<URLSearchParams | null>(null);
  const [, setLocation] = useLocation();
  const { data: user, isLoading: userLoading } = useUser();

  useEffect(() => {
    setParams(new URLSearchParams(window.location.search));
  }, []);

  const acceptMutation = useMutation({
    mutationFn: async (token: string) => {
      const res = await fetch(apiUrl(`/api/invitations/${token}/accept`), {
        method: "POST",
        credentials: "include",
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({ message: "Failed to accept invitation" }));
        throw new Error(err.message);
      }
      return res.json();
    },
    onSuccess: (data) => {
      setLocation(`/home?workspaceId=${data.workspaceId}`);
    },
    onError: (err: Error) => {
      setLocation(`/auth?error=${encodeURIComponent(err.message)}`);
    },
  });

  useEffect(() => {
    if (userLoading || !params) return;
    const token = params.get("token");
    if (!token) {
      setLocation("/auth?error=Invalid invitation link");
      return;
    }
    if (!user) {
      setLocation(`/auth?redirect=${encodeURIComponent(`/invitations/accept?token=${token}`)}`);
      return;
    }
    acceptMutation.mutate(token);
  }, [params, user, userLoading]);

  return (
    <div className="min-h-screen bg-background flex items-center justify-center">
      <div className="flex flex-col items-center gap-4">
        <div className="w-6 h-6 border-2 border-foreground/20 border-t-foreground rounded-full animate-spin" />
        <p className="text-sm text-muted-foreground">Accepting invitation...</p>
      </div>
    </div>
  );
}
