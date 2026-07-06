import { useLocation, useSearch } from "wouter";
import { Mail } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";

export default function Auth() {
  const { user } = useAuth();
  const [, setLocation] = useLocation();
  const search = useSearch();

  const params = new URLSearchParams(search);
  const mode = params.get("mode") || "signup";
  const isSignInMode = mode === "signin";

  if (user) {
    setLocation("/home", { replace: true });
    return null;
  }

  return (
    <div className="flex min-h-full items-center justify-center px-4 py-12">
      <div className="w-full max-w-sm">
        <div className="text-center mb-10">
          <h1 className="text-2xl font-bold tracking-tight">
            {isSignInMode ? "Welcome back" : "Get started"}
          </h1>
          <p className="text-sm text-muted-foreground mt-2">
            {isSignInMode ? "Sign in to your account" : "Create your account to get started"}
          </p>
        </div>

        <div className="space-y-4">
          <a
            href="/auth/google?redirect=/home"
            className="inline-flex w-full items-center justify-center gap-3 rounded-xl border border-border bg-card px-5 py-3 text-sm font-medium hover:bg-accent transition-colors"
          >
            <svg className="h-5 w-5 shrink-0" viewBox="0 0 24 24" aria-hidden>
              <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z" fill="#4285F4" />
              <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
              <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
              <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
            </svg>
            Continue with Google
          </a>

          <div className="relative">
            <div className="absolute inset-0 flex items-center">
              <span className="w-full border-t" />
            </div>
            <div className="relative flex justify-center text-xs uppercase">
              <span className="bg-background px-2 text-muted-foreground">or</span>
            </div>
          </div>

          {isSignInMode ? (
            <Button
              onClick={() => setLocation("/auth/login")}
              className="w-full"
            >
              <Mail className="h-4 w-4" />
              Sign in with Email
            </Button>
          ) : (
            <Button
              onClick={() => setLocation("/auth/register")}
              className="w-full"
            >
              <Mail className="h-4 w-4" />
              Sign up with Email
            </Button>
          )}

          <div className="text-center pt-2">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setLocation(isSignInMode ? "/auth?mode=signup" : "/auth?mode=signin")}
              className="h-auto px-0 font-normal text-sm text-muted-foreground hover:text-foreground"
            >
              {isSignInMode ? "Don't have an account? Sign up" : "Already have an account? Sign in"}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
