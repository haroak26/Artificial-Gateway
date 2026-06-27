import { useRegister, useLogin, useLogout, useUser } from "./use-user";
import type { AppUser } from "./use-user";

type AuthUser = AppUser & { name: string };

export function useAuth() {
  const { data: user } = useUser();
  const registerMutation = useRegister();
  const loginMutation = useLogin();
  const logoutMutation = useLogout();

  const authUser: AuthUser | null = user
    ? { ...user, name: user.displayName || user.username }
    : null;

  return {
    user: authUser,
    register: async (email: string, password: string, name: string) => {
      const username = name.toLowerCase().replace(/\s+/g, "_").replace(/[^a-z0-9_]/g, "").slice(0, 32) ||
        email.split("@")[0]?.toLowerCase().replace(/[^a-z0-9_]/g, "").slice(0, 32) ||
        `user_${Date.now()}`;

      await registerMutation.mutateAsync({
        username,
        email,
        password,
        displayName: name,
      });
    },
    login: async (email: string, password: string) => {
      const result = await loginMutation.mutateAsync({ username: email, password });
      return result;
    },
    logout: async () => {
      await logoutMutation.mutateAsync();
    },
  };
}
