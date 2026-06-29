import { useState } from "react";
import { Link } from "wouter";
import { Button } from "@/components/button";
import { TextInput } from "@/components/text-input";
import { apiUrl } from "@/lib/utils";

export default function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await fetch(apiUrl("/api/forgot-password"), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email }),
    });
    setSent(true);
  };

  return (
    <div className="w-full bg-background px-4">
      <div className="mx-auto w-full max-w-sm">
        <div className="text-center mb-8">
          <h1 className="text-lg font-semibold tracking-tight">Reset password</h1>
        </div>
        {sent ? (
          <p className="text-[13px] text-muted-foreground text-center">If that email exists, a reset link has been sent.</p>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <TextInput
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Email address"
              required
            />
            <Button type="submit" size="small" tone="brand" className="w-full">Send reset link</Button>
          </form>
        )}
        <p className="mt-6 text-center text-[13px] text-muted-foreground">
          <Link href="/auth" className="text-foreground underline">Back to sign in</Link>
        </p>
      </div>
    </div>
  );
}
