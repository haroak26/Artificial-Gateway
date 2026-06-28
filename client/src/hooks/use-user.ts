import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import type { SafeUser } from "@shared/schema";
import { apiUrl } from "@/lib/utils";

export type AppUser = SafeUser & { hasPassword?: boolean };

async function fetchUser(): Promise<AppUser | null> {
  const res = await fetch(apiUrl("/api/me"), { credentials: "include" });
  if (res.status === 401) return null;
  if (!res.ok) throw new Error("Failed to fetch user");
  return res.json();
}

export function useUser() {
  return useQuery<AppUser | null>({
    queryKey: ["/api/me"],
    queryFn: fetchUser,
    staleTime: 5 * 60 * 1000,
    retry: false,
  });
}

export type LoginResult =
  | { requiresTwoFactor: true; challengeId: string; expiresInSeconds: number }
  | AppUser;

export function useLogin() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: { username: string; password: string }) => {
      const res = await fetch(apiUrl("/api/login"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(data),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({ message: "Login failed" }));
        throw new Error(err.message ?? "Login failed");
      }
      return res.json() as Promise<LoginResult>;
    },
    onSuccess: (result) => {
      if ((result as { requiresTwoFactor?: boolean }).requiresTwoFactor) return;
      queryClient.setQueryData(["/api/me"], result as AppUser);
      queryClient.invalidateQueries();
    },
  });
}

export function useRegister() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: { username: string; email: string; password: string; displayName?: string }) => {
      const res = await fetch(apiUrl("/api/register"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(data),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({ message: "Registration failed" }));
        throw new Error(err.message ?? "Registration failed");
      }
      return res.json() as Promise<LoginResult>;
    },
    onSuccess: (result) => {
      if ((result as { requiresTwoFactor?: boolean }).requiresTwoFactor) return;
      queryClient.setQueryData(["/api/me"], result as AppUser);
      queryClient.invalidateQueries();
    },
  });
}

export function useLogout() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      const res = await fetch(apiUrl("/api/logout"), {
        method: "POST",
        credentials: "include",
      });
      if (!res.ok) throw new Error("Logout failed");
    },
    onSuccess: () => {
      queryClient.setQueryData(["/api/me"], null);
      queryClient.clear();
    },
  });
}
