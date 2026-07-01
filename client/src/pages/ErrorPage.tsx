import { useLocation } from "wouter";
import { ArrowLeft, RefreshCw } from "lucide-react";
import { Button } from "@/components/button";
import { SecondaryButton } from "@/components/secondary-button";

export function ErrorPage({
  code = "500",
  title = "Something went wrong",
  message = "An unexpected error occurred. Please try again.",
}: {
  code?: string;
  title?: string;
  message?: string;
}) {
  const [, setLocation] = useLocation();

  return (
    <div className="flex min-h-full items-center justify-center px-4 py-12">
      <div className="w-full max-w-sm text-center">
        <p className="font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-muted-foreground">
          Error {code}
        </p>
        <p className="mt-3 text-5xl font-bold tracking-tighter text-foreground">
          {code}
        </p>
        <p className="mt-3 text-sm font-medium text-foreground">{title}</p>
        <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
          {message}
        </p>
        <div className="mt-8 flex items-center justify-center gap-3">
          <SecondaryButton onClick={() => window.location.reload()}>
            <RefreshCw className="h-3.5 w-3.5" />
            Try Again
          </SecondaryButton>
          <Button onClick={() => setLocation("/home")} tone="brand">
            <ArrowLeft className="h-3.5 w-3.5" />
            Home
          </Button>
        </div>
      </div>
    </div>
  );
}
