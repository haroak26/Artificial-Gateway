import { Link } from "wouter";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-6">
      <div className="mx-auto max-w-sm text-center">
        <p className="font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-muted-foreground">
          Error 404
        </p>
        <p className="mt-3 text-5xl font-bold tracking-tighter text-foreground">
          404
        </p>
        <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
          The page you're looking for doesn't exist or has been moved.
        </p>
        <div className="mt-8">
          <Button variant="outline" asChild>
            <Link href="/dashboard">
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to Dashboard
            </Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
