import { useState } from "react";
import { Link } from "wouter";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/button";
import { TextInput } from "@/components/text-input";
import { apiUrl } from "@/lib/utils";

export default function ResetPassword() {
  const params = new URLSearchParams(window.location.search);
  const token = params.get("token") || "";
  const [password, setPassword] = useState("");
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch(apiUrl("/api/reset-password"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, password }),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.message);
      }
      setDone(true);
    } catch (err: any) {
      setError(err.message);
    }
  };

  return (
    <div className="flex min-h-full items-center justify-center px-4 py-12">
      <div className="w-full max-w-sm">
        <div className="text-center mb-10">
          <h1 className="text-2xl font-bold tracking-tight">Set new password</h1>
          <p className="text-sm text-muted-foreground mt-2">
            Choose a new password for your account
          </p>
        </div>

        {done ? (
          <div className="rounded-xl border border-border bg-card p-8 text-center space-y-4">
            <p className="text-sm text-muted-foreground">Password updated successfully.</p>
            <Link
              href="/auth"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-foreground underline"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Sign in
            </Link>
          </div>
        ) : (
          <div className="rounded-xl border border-border bg-card p-8">
            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <label htmlFor="password" className="mb-1.5 block text-sm font-medium">
                  New password
                </label>
                <TextInput
                  id="password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="At least 8 characters"
                  required
                  minLength={8}
                />
              </div>
              {error && <p className="text-sm text-destructive">{error}</p>}
              <Button type="submit" className="w-full">Reset password</Button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
