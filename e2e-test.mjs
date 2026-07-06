import OpenAI from "openai";

const BASE = "http://localhost:5000";
const SUFFIX = Date.now();
const USER = {
  username: `e2e-test-${SUFFIX}`,
  email: `e2e-test-${SUFFIX}@example.com`,
  password: "TestPass123!",
};

main().catch((err) => {
  console.error("\n❌ FAILED:", err.message);
  process.exit(1);
});

async function main() {
  // ── 1. Register ────────────────────────────────────────────────────────
  console.log("1. Registering test user …");
  const reg = await fetch(`${BASE}/api/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(USER),
  });
  const regBody = await reg.json();
  if (!reg.ok) {
    if (regBody.message?.includes?.("already")) {
      console.log("   User exists, proceeding to login.");
    } else {
      throw new Error(`Register: ${regBody.message ?? reg.status}`);
    }
  } else {
    console.log(`   Registered: ${regBody.username} (${regBody.id})`);
  }

  const raw = reg.headers.get("set-cookie") ?? "";
  const cookie = raw.split(";")[0];
  if (!cookie) throw new Error("No session cookie received");

  // ── 2. Create workspace (auto-creates API key) ─────────────────────────
  console.log("2. Creating workspace …");
  const ws = await fetch(`${BASE}/api/workspaces`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Cookie: cookie },
    body: JSON.stringify({ name: "E2E Test" }),
  });
  const wsBody = await ws.json();
  if (!ws.ok) throw new Error(`Create workspace: ${wsBody.message ?? ws.status}`);
  const apiKey = wsBody.apiKey;
  if (!apiKey) throw new Error("No API key returned");
  console.log(`   Workspace: ${wsBody.workspace.name}`);
  console.log(`   API Key:   ${apiKey.slice(0, 20)}…`);

  // ── 3. Test GET /v1/models ─────────────────────────────────────────────
  console.log("3. Listing models …");
  const modelsRes = await fetch(`${BASE}/v1/models`, {
    headers: { Authorization: `Bearer ${apiKey}` },
  });
  if (!modelsRes.ok) {
    const b = await modelsRes.json().catch(() => ({}));
    throw new Error(`GET /v1/models: ${b.error?.message ?? modelsRes.status}`);
  }
  const modelsData = await modelsRes.json();
  const hasMistral = modelsData.data?.some?.((m) =>
    m.id.includes("mistral-small"),
  );
  console.log(`   ${modelsData.data?.length ?? 0} models returned`);
  console.log(`   mistral-small-latest present: ${!!hasMistral}`);

  // ── 4. POST /v1/chat/completions with mistral-small-latest ────────────
  console.log("4. Chat completion with mistral-small-latest …");
  const client = new OpenAI({
    baseURL: `${BASE}/v1`,
    apiKey,
  });

  const chat = await client.chat.completions.create({
    model: "mistral-small-latest",
    messages: [{ role: "user", content: "Reply with just the word OK" }],
    max_tokens: 20,
  });

  const text = chat.choices?.[0]?.message?.content ?? "";
  const model = chat.model ?? "";
  const usage = chat.usage ?? {};
  console.log(`   Response: ${text}`);
  console.log(`   Model:    ${model}`);
  console.log(`   Usage:    ${JSON.stringify(usage)}`);

  // ── 5. Verify ──────────────────────────────────────────────────────────
  const failures = [];
  if (!text) failures.push("Empty response content");
  if (!chat.id) failures.push("Missing response id");
  if (!chat.created) failures.push("Missing created timestamp");
  if (!usage?.total_tokens) failures.push("Missing usage stats");

  if (failures.length > 0) {
    console.error("\n   Validation failures:", failures.join(", "));
    process.exitCode = 1;
    return;
  }

  console.log("\n✅ E2E test passed!");
}
