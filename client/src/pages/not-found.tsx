import { useLocation } from "wouter";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/button";

export default function NotFound() {
  const [, setLocation] = useLocation();

  return (
    <div className="flex min-h-full items-center justify-center px-4 py-12">
      <div className="w-full max-w-sm text-center">
        <p className="font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-muted-foreground">
          Error 404
        </p>
        <p className="mt-3 text-5xl font-bold tracking-tighter text-foreground">
          404
        </p>
        <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
          The page you're looking for doesn't exist or has been moved.
        </p>
        <div className="mt-8 flex items-center justify-center">
          <Button onClick={() => setLocation("/home")} tone="brand">
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Home
          </Button>
        </div>
      </div>
    </div>
  );
}
