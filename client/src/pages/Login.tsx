import { useState } from "react";
import { useLocation, Link } from "wouter";
import { useLogin } from "@/hooks/use-user";
import { Button } from "@/components/button";
import { TextInput } from "@/components/text-input";

export default function Login() {
  const [, navigate] = useLocation();
  const login = useLogin();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    try {
      const result = await login.mutateAsync({ username, password });
      if ((result as any).requiresTwoFactor) {
        navigate(`/auth/loading-verification?challenge=${(result as any).challengeId}`);
      } else {
        navigate("/home");
      }
    } catch (err: any) {
      setError(err.message);
    }
  };

  return (
    <div className="w-full bg-background px-4">
      <div className="mx-auto w-full max-w-sm">
        <div className="text-center mb-8">
          <h1 className="text-lg font-semibold tracking-tight">Welcome back</h1>
          <p className="text-[13px] text-muted-foreground mt-1">Sign in to Artificial Gateway</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <TextInput
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Username or email"
              autoFocus
            />
          </div>
          <div>
            <TextInput
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Password"
            />
          </div>
          {error && <p className="text-[13px] text-destructive">{error}</p>}
          <Button type="submit" size="small" tone="brand" className="w-full" disabled={login.isPending}>
            {login.isPending ? "Signing in..." : "Sign in"}
          </Button>
        </form>

        <div className="mt-6 text-center space-y-2">
          <Link href="/auth/forgot-password" className="text-[13px] text-muted-foreground hover:text-foreground transition-colors block">
            Forgot password?
          </Link>
          <p className="text-[13px] text-muted-foreground">
            Don't have an account?{" "}
            <Link href="/auth?mode=signup" className="text-foreground underline">Sign up</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
