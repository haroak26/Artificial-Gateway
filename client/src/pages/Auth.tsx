import { Link, useLocation, useSearch } from "wouter";
import { ArrowUpRight, Mail } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";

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
    <div className="w-full bg-background px-4">
      <div className="mx-auto w-full max-w-sm">
        <div className="text-center mb-8">
          <h1 className="text-lg font-semibold tracking-tight">
            {isSignInMode ? "Sign in" : "Get started"}
          </h1>
          <p className="text-[13px] text-muted-foreground mt-1">
            {isSignInMode ? "Sign in to your account" : "Create your account"}
          </p>
        </div>

        <div className="space-y-3">
          <a
            href="/auth/google?redirect=/home"
            className="flex items-center gap-3 rounded-lg border border-border bg-card p-4 hover:bg-accent transition-colors"
          >
            <svg className="h-5 w-5 shrink-0" viewBox="0 0 24 24" aria-hidden>
              <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z" fill="#4285F4" />
              <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
              <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
              <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
            </svg>
            <div className="flex-1">
              <div className="text-sm font-medium">Continue with Google</div>
              <div className="text-xs text-muted-foreground">Sign up or sign in with your Google account</div>
            </div>
            <ArrowUpRight className="h-4 w-4 text-muted-foreground shrink-0" />
          </a>

          {isSignInMode ? (
            <Link
              href="/auth/login"
              className="flex items-center gap-3 rounded-lg border border-border bg-card p-4 hover:bg-accent transition-colors"
            >
              <Mail className="h-5 w-5 shrink-0 text-muted-foreground" />
              <div className="flex-1">
                <div className="text-sm font-medium">Sign in with Email</div>
                <div className="text-xs text-muted-foreground">Use your email and password to sign in</div>
              </div>
              <ArrowUpRight className="h-4 w-4 text-muted-foreground shrink-0" />
            </Link>
          ) : (
            <Link
              href="/auth/register"
              className="flex items-center gap-3 rounded-lg border border-border bg-card p-4 hover:bg-accent transition-colors"
            >
              <Mail className="h-5 w-5 shrink-0 text-muted-foreground" />
              <div className="flex-1">
                <div className="text-sm font-medium">Sign up with Email</div>
                <div className="text-xs text-muted-foreground">Create an account with your email</div>
              </div>
              <ArrowUpRight className="h-4 w-4 text-muted-foreground shrink-0" />
            </Link>
          )}

          <div className="text-center pt-2">
            <Link
              href={isSignInMode ? "/auth?mode=signup" : "/auth?mode=signin"}
              className="text-[13px] text-muted-foreground hover:text-foreground transition-colors"
            >
              {isSignInMode ? "Don't have an account? Sign up" : "Already have an account? Sign in"}
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
