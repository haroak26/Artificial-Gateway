import { useState } from "react";
import { Link } from "wouter";
import { TextInput } from "@/components/text-input";

export default function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await fetch("/api/forgot-password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email }),
    });
    setSent(true);
  };

  return (
    <div className="flex items-center justify-center bg-background px-4">
      <div className="w-full max-w-lg">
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
            <button type="submit" className="w-full h-10 rounded-lg bg-brand text-brand-foreground text-[14px] font-medium">Send reset link</button>
          </form>
        )}
        <p className="mt-6 text-center text-[13px] text-muted-foreground">
          <Link href="/auth" className="text-foreground underline">Back to sign in</Link>
        </p>
      </div>
    </div>
  );
}
