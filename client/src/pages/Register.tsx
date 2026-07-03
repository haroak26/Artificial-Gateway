import { useState, type FormEvent } from "react";
import { Link, useLocation } from "wouter";
import { ArrowUpRight, Check, Copy, Terminal, Code2 } from "lucide-react";
import { Button } from "@/components/button";
import { useAuth } from "@/hooks/use-auth";
import { TextInput } from "@/components/text-input";
import { apiUrl } from "@/lib/utils";

type Step = "account" | "workspace" | "apikey";

const steps: Step[] = ["account", "workspace", "apikey"];

export default function Register() {
  const [step, setStep] = useState<Step>("account");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [workspaceName, setWorkspaceName] = useState("");
  const [createdKey, setCreatedKey] = useState("");
  const [copied, setCopied] = useState(false);
  const [snippetTab, setSnippetTab] = useState<"sdk" | "curl">("sdk");
  const { register, user } = useAuth();
  const [, setLocation] = useLocation();

  if (user && step === "account") {
    setLocation("/home", { replace: true });
    return null;
  }

  async function handleCreateAccount(e: FormEvent) {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      await register(email, password, name);
      setWorkspaceName("My Workspace");
      setStep("workspace");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Registration failed");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleCreateWorkspace(e: FormEvent) {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const res = await fetch(apiUrl("/api/workspaces"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ name: workspaceName || "My Workspace" }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({ message: "Failed to create workspace" }));
        throw new Error(err.message ?? "Failed to create workspace");
      }
      const data = await res.json();
      setCreatedKey(data.apiKey);
      try { sessionStorage.setItem("ag_fresh_key", data.apiKey); } catch {}
      setStep("apikey");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create workspace");
    } finally {
      setSubmitting(false);
    }
  }

  function copyToClipboard(text: string) {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="flex min-h-full items-center justify-center px-4 py-12">
      <div className="w-full max-w-sm">
        <div className="text-center mb-10">
          {step === "account" && (
            <>
              <h1 className="text-2xl font-bold tracking-tight">Create an account</h1>
              <p className="text-sm text-muted-foreground mt-2">
                Get started with Artificial Gateway
              </p>
            </>
          )}
          {step === "workspace" && (
            <>
              <h1 className="text-2xl font-bold tracking-tight">Create your workspace</h1>
              <p className="text-sm text-muted-foreground mt-2">
                Name your workspace to get started
              </p>
            </>
          )}
          {step === "apikey" && (
            <>
              <h1 className="text-2xl font-bold tracking-tight">Your API Key</h1>
              <p className="text-sm text-muted-foreground mt-2">
                Save this key — you won't be able to see it again
              </p>
            </>
          )}
        </div>

        <div className="flex items-center justify-center gap-2 mb-8">
          {steps.map((s, i) => (
            <div key={s} className="flex items-center gap-2">
              <div
                className={`h-2.5 w-2.5 rounded-full transition-colors ${
                  step === s ? "bg-brand" : steps.indexOf(step) > i ? "bg-brand/50" : "bg-border"
                }`}
              />
              {i < steps.length - 1 && (
                <div
                  className={`h-px w-10 transition-colors ${
                    steps.indexOf(step) > i ? "bg-brand/50" : "bg-border"
                  }`}
                />
              )}
            </div>
          ))}
        </div>

        <div className="rounded-xl border border-border bg-card p-8">
          {step === "account" && (
            <form onSubmit={handleCreateAccount} className="space-y-5">
              <div>
                <label htmlFor="name" className="mb-1.5 block text-sm font-medium">
                  Name
                </label>
                <TextInput
                  id="name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Your name"
                />
              </div>
              <div>
                <label htmlFor="email" className="mb-1.5 block text-sm font-medium">
                  Email
                </label>
                <TextInput
                  id="email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                />
              </div>
              <div>
                <label htmlFor="password" className="mb-1.5 block text-sm font-medium">
                  Password
                </label>
                <TextInput
                  id="password"
                  type="password"
                  required
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="At least 8 characters"
                />
              </div>
              {error && <p className="text-sm text-destructive">{error}</p>}
              <Button type="submit" className="w-full" disabled={submitting}>
                {submitting ? "Creating account..." : "Create account"}
              </Button>
            </form>
          )}

          {step === "workspace" && (
            <form onSubmit={handleCreateWorkspace} className="space-y-5">
              <div>
                <label htmlFor="workspaceName" className="mb-1.5 block text-sm font-medium">
                  Workspace Name
                </label>
                <TextInput
                  id="workspaceName"
                  type="text"
                  required
                  value={workspaceName}
                  onChange={(e) => setWorkspaceName(e.target.value)}
                  placeholder="My Workspace"
                />
              </div>
              {error && <p className="text-sm text-destructive">{error}</p>}
              <Button type="submit" className="w-full" disabled={submitting}>
                {submitting ? "Creating workspace..." : "Create workspace"}
              </Button>
            </form>
          )}

          {step === "apikey" && (
            <div className="space-y-5">
              <div className="rounded-xl border border-border bg-background p-4">
                <div className="flex items-center gap-2">
                  <code className="flex-1 font-mono text-xs break-all">{createdKey}</code>
                  <button
                    type="button"
                    onClick={() => copyToClipboard(createdKey)}
                    className="flex size-9 items-center justify-center rounded-md border border-border text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                  >
                    {copied ? <Check className="h-3.5 w-3.5 text-green-500" /> : <Copy className="h-3.5 w-3.5" />}
                  </button>
                </div>
              </div>

              <div className="rounded-xl border border-border overflow-hidden">
                <div className="flex border-b border-border">
                  <button
                    type="button"
                    onClick={() => setSnippetTab("sdk")}
                    className={`flex items-center gap-1.5 px-4 py-2.5 text-xs font-medium transition-colors ${
                      snippetTab === "sdk"
                        ? "bg-foreground text-background"
                        : "text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    <Code2 className="h-3.5 w-3.5" />
                    SDK
                  </button>
                  <button
                    type="button"
                    onClick={() => setSnippetTab("curl")}
                    className={`flex items-center gap-1.5 px-4 py-2.5 text-xs font-medium transition-colors ${
                      snippetTab === "curl"
                        ? "bg-foreground text-background"
                        : "text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    <Terminal className="h-3.5 w-3.5" />
                    curl
                  </button>
                </div>
                <div className="bg-muted/30 p-4">
                  <pre className="overflow-x-auto text-xs leading-relaxed font-mono">
                    {snippetTab === "sdk" ? (
                      <code>{`import { ArtificialGateway } from "artificial-gateway-sdk";

const ag = new ArtificialGateway({
  apiKey: ${JSON.stringify(createdKey)},
  baseUrl: ${JSON.stringify(window.location.origin)},
});

const reply = await ag.ask("mistral-small-latest", "Hello!");
console.log(reply.choices[0]?.message?.content ?? "No reply");`}</code>
                    ) : (
                      <code>{`curl ${window.location.origin}/v1/chat/completions \\
  -H "Content-Type: application/json" \\
  -H "Authorization: Bearer ${createdKey}" \\
  -d '{"model":"mistral-small-latest","messages":[{"role":"user","content":"Hello!"}]}'`}</code>
                    )}
                  </pre>
                  <button
                    type="button"
                    onClick={() => {
                      const code = snippetTab === "sdk"
                        ? `import { ArtificialGateway } from "artificial-gateway-sdk";\n\nconst ag = new ArtificialGateway({\n  apiKey: ${JSON.stringify(createdKey)},\n  baseUrl: ${JSON.stringify(window.location.origin)},\n});\n\nconst reply = await ag.ask("mistral-small-latest", "Hello!");\nconsole.log(reply.choices[0]?.message?.content ?? "No reply");`
                        : `curl ${window.location.origin}/v1/chat/completions \\\n  -H "Content-Type: application/json" \\\n  -H "Authorization: Bearer ${createdKey}" \\\n  -d '{"model":"mistral-small-latest","messages":[{"role":"user","content":"Hello!"}]}'`;
                      navigator.clipboard.writeText(code);
                      setCopied(true);
                      setTimeout(() => setCopied(false), 2000);
                    }}
                    className="mt-3 inline-flex items-center gap-1.5 rounded-md border border-border px-3 py-1.5 text-[11px] font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                  >
                    {copied ? <Check className="h-3 w-3 text-green-500" /> : <Copy className="h-3 w-3" />}
                    {copied ? "Copied!" : "Copy code"}
                  </button>
                </div>
              </div>

              <Button
                type="button"
                className="w-full"
                onClick={() => setLocation("/home")}
              >
                Go to Dashboard
              </Button>
            </div>
          )}
        </div>

        {step === "account" && (
          <p className="mt-6 text-center text-sm text-muted-foreground">
            Already have an account?{" "}
            <Link href="/auth?mode=signin" className="font-medium text-foreground underline">
              Sign in<ArrowUpRight className="ml-0.5 inline h-3 w-3" />
            </Link>
          </p>
        )}
      </div>
    </div>
  );
}
