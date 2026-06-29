import { useState } from "react";
import { Link } from "wouter";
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
    <div className="w-full bg-background px-4">
      <div className="mx-auto w-full max-w-sm">
        <div className="text-center mb-8">
          <h1 className="text-lg font-semibold tracking-tight">Set new password</h1>
        </div>
        {done ? (
          <div className="text-center">
            <p className="text-[13px] text-muted-foreground mb-4">Password updated successfully.</p>
            <Link href="/auth" className="text-[13px] text-foreground underline">Sign in</Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <TextInput
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="New password (8+ characters)"
              required
              minLength={8}
            />
            {error && <p className="text-[13px] text-destructive">{error}</p>}
            <Button type="submit" size="small" tone="brand" className="w-full">Reset password</Button>
          </form>
        )}
      </div>
    </div>
  );
}
