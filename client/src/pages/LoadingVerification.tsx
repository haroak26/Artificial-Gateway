import { useEffect, useState } from "react";
import { useLocation } from "wouter";
import { apiUrl } from "@/lib/utils";

export default function LoadingVerification() {
  const params = new URLSearchParams(window.location.search);
  const challengeId = params.get("challenge") || "";
  const [, navigate] = useLocation();
  const [error, setError] = useState("");

  useEffect(() => {
    if (!challengeId) return;

    const poll = async () => {
      try {
        const res = await fetch(apiUrl(`/api/login/2fa/status?challengeId=${challengeId}`), {
          credentials: "include",
        });
        if (!res.ok) throw new Error("Verification failed");
        const data = await res.json();
        if (data.verified) {
          navigate("/dashboard");
          return true;
        }
      } catch (err: any) {
        setError(err.message);
        return true;
      }
      return false;
    };

    const interval = setInterval(async () => {
      const done = await poll();
      if (done) clearInterval(interval);
    }, 2000);

    return () => clearInterval(interval);
  }, [challengeId]);

  return (
    <div className="flex items-center justify-center bg-background px-4">
      <div className="text-center">
        <h1 className="text-lg font-semibold tracking-tight mb-2">Verifying your email</h1>
        {error ? (
          <p className="text-[13px] text-destructive">{error}</p>
        ) : (
          <p className="text-[13px] text-muted-foreground">Please check your email and click the verification link.</p>
        )}
      </div>
    </div>
  );
}
