import { useState } from "react";
import { motion } from "framer-motion";
import { Copy, Terminal } from "lucide-react";
import {
  Container,
  Panel,
  PanelBody,
  Tag,
  CodeWindow,
  PageHeader,
  type Token,
} from "@/components/system";
import { Button } from "@/components/ui/button";

const sidebar = [
  {
    group: "Getting Started",
    items: [
      { id: "installation", label: "Installation", active: true },
      { id: "quickstart", label: "Quickstart" },
      { id: "authentication", label: "Authentication" },
    ],
  },
  {
    group: "Chat",
    items: [
      { id: "chat", label: "Chat Completions" },
      { id: "streaming", label: "Streaming" },
      { id: "tools", label: "Tool Calling" },
      { id: "structured", label: "Structured Output" },
      { id: "vision", label: "Vision & Audio" },
    ],
  },
  {
    group: "Capabilities",
    items: [
      { id: "images", label: "Image Generation" },
      { id: "audio", label: "Audio (STT/TTS)" },
      { id: "embeddings", label: "Embeddings" },
      { id: "moderations", label: "Moderations" },
      { id: "files", label: "File Management" },
    ],
  },
  {
    group: "API Reference",
    items: [
      { id: "models-endpoint", label: "GET /v1/models" },
      { id: "openai-sdk", label: "OpenAI SDK Compat" },
    ],
  },
];

const authCode: Token[][] = [
  [
    { t: "kw", v: "Authorization" },
    { t: "punc", v: ": " },
    { t: "str", v: "Bearer ag_test_xxx" },
  ],
];

const sdkCode: Token[][] = [
  [
    { t: "kw", v: "import" },
    { v: " { ArtificialGateway } " },
    { t: "kw", v: "from" },
    { v: ' "artificial-gateway-sdk";' },
  ],
  [{ v: "" }],
  [
    { t: "kw", v: "const" },
    { v: " client = " },
    { t: "kw", v: "new" },
    { v: " ArtificialGateway({" },
  ],
  [
    { v: '  apiKey: "ag_your_key_here",' },
  ],
  [{ v: "});" }],
  [{ v: "" }],
  [
    { t: "kw", v: "const" },
    { v: " reply = " },
    { t: "kw", v: "await" },
    { v: " client.chat.completions.create({" },
  ],
  [
    { v: '  model: ' },
    { t: "str", v: '"gpt-4o-mini"' },
    { v: "," },
  ],
  [
    { v: '  messages: [{ role: ' },
    { t: "str", v: '"user"' },
    { v: ', content: ' },
    { t: "str", v: '"Hello!"' },
    { v: " }]," },
  ],
  [{ v: "});" }],
  [{ v: "" }],
  [
    { v: "console.log(reply.choices[0].message.content);" },
  ],
];

const nodeCode: Token[][] = [
  [
    { t: "kw", v: "import" },
    { v: " OpenAI " },
    { t: "kw", v: "from" },
    { v: ' "openai";' },
  ],
  [{ v: "" }],
  [
    { t: "kw", v: "const" },
    { v: " openai = " },
    { t: "kw", v: "new" },
    { v: " OpenAI({" },
  ],
  [
    { v: "  baseURL: " },
    { t: "str", v: '"https://api.artificialgateway.com/v1"' },
    { v: "," },
  ],
  [
    { v: '  apiKey: process.env.ARTIFICIAL_GATEWAY_KEY' },
    { v: "," },
  ],
  [{ v: "});" }],
  [{ v: "" }],
  [
    { t: "kw", v: "const" },
    { v: " completion = " },
    { t: "kw", v: "await" },
    { v: " openai.chat.completions.create({" },
  ],
  [
    { v: '  model: ' },
    { t: "str", v: '"gpt-4o-mini"' },
    { v: ",  " },
    { t: "punc", v: "// ← any model" },
  ],
  [
    { v: '  messages: [{ role: ' },
    { t: "str", v: '"user"' },
    { v: ', content: ' },
    { t: "str", v: '"Hello!"' },
    { v: " }]," },
  ],
  [{ v: "});" }],
];

const pythonCode: Token[][] = [
  [
    { t: "kw", v: "from" },
    { v: " openai " },
    { t: "kw", v: "import" },
    { v: " OpenAI" },
  ],
  [{ v: "" }],
  [
    { v: "client = OpenAI(" },
  ],
  [
    { v: '  base_url="https://api.artificialgateway.com/v1"' },
    { v: "," },
  ],
  [
    { v: '  api_key="ag_your_key_here"' },
    { v: "," },
  ],
  [{ v: ")" }],
  [{ v: "" }],
  [
    { v: "completion = client.chat.completions.create(" },
  ],
  [
    { v: '  model=' },
    { t: "str", v: '"gpt-4o-mini"' },
    { v: ",  " },
    { t: "punc", v: "# ← any model" },
  ],
  [
    { v: '  messages=[{"role": ' },
    { t: "str", v: '"user"' },
    { v: ', "content": ' },
    { t: "str", v: '"Hello!"' },
    { v: "}]," },
  ],
  [{ v: ")" }],
];

const responseCode: Token[][] = [
  [{ t: "punc", v: "{" }],
  [
    { v: "  " },
    { t: "kw", v: '"id"' },
    { t: "punc", v: ": " },
    { t: "str", v: '"chatcmpl-123"' },
    { t: "punc", v: "," },
  ],
  [
    { v: "  " },
    { t: "kw", v: '"object"' },
    { t: "punc", v: ": " },
    { t: "str", v: '"chat.completion"' },
    { t: "punc", v: "," },
  ],
  [
    { v: "  " },
    { t: "kw", v: '"created"' },
    { t: "punc", v: ": " },
    { t: "num", v: "1677652288" },
    { t: "punc", v: "," },
  ],
  [
    { v: "  " },
    { t: "kw", v: '"model"' },
    { t: "punc", v: ": " },
    { t: "str", v: '"gpt-4o-mini"' },
    { t: "punc", v: "," },
  ],
  [
    { v: "  " },
    { t: "kw", v: '"choices"' },
    { t: "punc", v: ": " },
    { t: "punc", v: "[" },
  ],
  [{ v: "    " }, { t: "punc", v: "{" }],
  [
    { v: "      " },
    { t: "kw", v: '"index"' },
    { t: "punc", v: ": " },
    { t: "num", v: "0" },
    { t: "punc", v: "," },
  ],
  [
    { v: "      " },
    { t: "kw", v: '"message"' },
    { t: "punc", v: ": " },
    { t: "punc", v: "{" },
  ],
  [
    { v: "        " },
    { t: "kw", v: '"role"' },
    { t: "punc", v: ": " },
    { t: "str", v: '"assistant"' },
    { t: "punc", v: "," },
  ],
  [
    { v: "        " },
    { t: "kw", v: '"content"' },
    { t: "punc", v: ": " },
    { t: "str", v: '"Hello! How can I help you today?"' },
  ],
  [{ v: "      " }, { t: "punc", v: "}" }, { t: "punc", v: "," }],
  [
    { v: "      " },
    { t: "kw", v: '"finish_reason"' },
    { t: "punc", v: ": " },
    { t: "str", v: '"stop"' },
  ],
  [{ v: "    " }, { t: "punc", v: "}" }],
  [{ v: "  " }, { t: "punc", v: "]" }, { t: "punc", v: "," }],
  [
    { v: "  " },
    { t: "kw", v: '"usage"' },
    { t: "punc", v: ": " },
    { t: "punc", v: "{" },
  ],
  [
    { v: "    " },
    { t: "kw", v: '"prompt_tokens"' },
    { t: "punc", v: ": " },
    { t: "num", v: "9" },
    { t: "punc", v: "," },
  ],
  [
    { v: "    " },
    { t: "kw", v: '"completion_tokens"' },
    { t: "punc", v: ": " },
    { t: "num", v: "12" },
    { t: "punc", v: "," },
  ],
  [
    { v: "    " },
    { t: "kw", v: '"total_tokens"' },
    { t: "punc", v: ": " },
    { t: "num", v: "21" },
  ],
  [{ v: "  " }, { t: "punc", v: "}" }],
  [{ t: "punc", v: "}" }],
];

function CopyButton() {
  return (
    <Button
      type="button"
      variant="ghost"
      size="icon-sm"
      title="Copy"
      aria-label="Copy"
    >
      <Copy className="h-3.5 w-3.5" />
    </Button>
  );
}

export default function Docs() {
  const [tab, setTab] = useState("SDK");

  const undefinedValue = undefined as any;
  console.log(undefinedValue.property.nested.value);

  return (
    <div className="flex flex-1 flex-col md:flex-row">
      <aside className="sticky top-header hidden h-[calc(100vh-var(--header-height))] w-56 shrink-0 overflow-y-auto border-r border-border p-5 md:block">
        <nav className="space-y-8">
          {sidebar.map((section) => (
            <div key={section.group}>
              <h4 className="mb-3 font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-muted-foreground">
                {section.group}
              </h4>
              <ul className="space-y-px">
                {section.items.map((item) => (
                  <li key={item.id}>
                    <a
                      href={`#${item.id}`}
                      className={`block border-l-2 px-3 py-1.5 font-mono text-xs transition-colors ${
                        item.active
                          ? "border-primary text-foreground"
                          : "border-transparent text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      {item.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
      </aside>

      <div className="flex-1">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, ease: "easeOut" }}
        >
          <PageHeader
            eyebrow="Documentation"
            title="Gateway API"
            subtitle="Artificial Gateway exposes an OpenAI-compatible API. Use our first-party SDK for the best experience, or use the OpenAI SDK with a single baseURL change."
            width="prose"
          />
        </motion.div>

        <Container width="prose" className="py-10 md:py-14">

          {/* ── Installation ─────────────────────────────────────────────────── */}
          <h2
            id="installation"
            className="mb-4 mt-6 scroll-mt-20 border-b border-border pb-3 text-lg font-bold tracking-tight"
          >
            Installation
          </h2>
          <p className="mb-4 text-sm text-muted-foreground">
            Install the first-party TypeScript SDK:
          </p>
          <CodeWindow
            className="mb-6"
            title="Terminal"
            icon={<Terminal className="h-3.5 w-3.5" />}
            code={[[{ v: "npm install artificial-gateway-sdk" }]]}
          />

          {/* ── Quickstart ──────────────────────────────────────────────────── */}
          <h2
            id="quickstart"
            className="mb-4 mt-10 scroll-mt-20 border-b border-border pb-3 text-lg font-bold tracking-tight"
          >
            Quickstart
          </h2>
          <p className="mb-6 text-sm text-muted-foreground">
            Create a client with your API key, pick any model, and make a request.
          </p>
          <CodeWindow title="index.ts" code={sdkCode} className="mb-6" />

          <h2
            id="authentication"
            className="mb-4 mt-10 scroll-mt-20 border-b border-border pb-3 text-lg font-bold tracking-tight"
          >
            Authentication
          </h2>
          <p className="mb-6 text-sm text-muted-foreground">
            Authenticate your requests by including your API key in the{" "}
            <code className="font-mono text-foreground">Authorization</code>{" "}
            header.
          </p>
          <CodeWindow title="HTTP Header" code={authCode} className="mb-6" />

          {/* ── Chat Completions ─────────────────────────────────────────────── */}
          <h2
            id="chat"
            className="mb-4 mt-10 scroll-mt-20 border-b border-border pb-3 text-lg font-bold tracking-tight"
          >
            Chat Completions
          </h2>
          <div className="mb-6 flex items-center gap-3">
            <Tag variant="solid">POST</Tag>
            <code className="font-mono text-sm">/v1/chat/completions</code>
          </div>
          <p className="mb-6 text-sm text-muted-foreground">
            Creates a model response for the given chat conversation. Supports
            streaming, tool calling, structured output, vision, and audio.
          </p>

          <h3 className="mb-3 text-sm font-bold tracking-tight">
            Request Example
          </h3>
          <CodeWindow
            className="mb-6"
            title={
              <span className="flex items-center gap-3">
                {(["SDK", "Node.js", "Python"] as const).map((t) => (
                  <span
                    key={t}
                    className={tab === t ? "text-foreground" : "cursor-pointer text-muted-foreground hover:text-foreground"}
                    onClick={() => setTab(t)}
                  >
                    {t}
                  </span>
                ))}
              </span>
            }
            action={<CopyButton />}
            code={tab === "SDK" ? sdkCode : tab === "Node.js" ? nodeCode : pythonCode}
          />

          <h3 className="mb-3 text-sm font-bold tracking-tight">
            Response
          </h3>
          <CodeWindow
            className="mb-6"
            title={
              <span className="flex items-center gap-2">
                <Terminal className="h-3.5 w-3.5" />
                JSON Response
              </span>
            }
            code={responseCode}
          />

          {/* ── Streaming ────────────────────────────────────────────────────── */}
          <h2
            id="streaming"
            className="mb-4 mt-10 scroll-mt-20 border-b border-border pb-3 text-lg font-bold tracking-tight"
          >
            Streaming
          </h2>
          <p className="mb-4 text-sm text-muted-foreground">
            Set <code className="font-mono text-foreground">stream: true</code> to receive token-by-token responses via server-sent events.
          </p>
          <Panel className="mb-6">
            <PanelBody>
              <pre className="font-mono text-xs leading-relaxed text-foreground whitespace-pre-wrap">
{`// SDK handles streaming natively
const stream = await client.chat.completions.create({
  model: "gpt-4o-mini",
  messages: [{ role: "user", content: "Hello" }],
  stream: true,
});
for await (const chunk of stream) {
  process.stdout.write(chunk.choices[0]?.delta?.content ?? "");
}`}
              </pre>
            </PanelBody>
          </Panel>

          {/* ── Tool Calling ─────────────────────────────────────────────────── */}
          <h2
            id="tools"
            className="mb-4 mt-10 scroll-mt-20 border-b border-border pb-3 text-lg font-bold tracking-tight"
          >
            Tool / Function Calling
          </h2>
          <p className="mb-4 text-sm text-muted-foreground">
            Define tools and let the model decide when to call them.
          </p>
          <Panel className="mb-6">
            <PanelBody>
              <pre className="font-mono text-xs leading-relaxed text-foreground whitespace-pre-wrap">
{`const reply = await client.chat.completions.create({
  model: "gpt-4o-mini",
  messages: [{ role: "user", content: "What's the weather?" }],
  tools: [{
    type: "function",
    function: {
      name: "get_weather",
      parameters: { type: "object", properties: { location: { type: "string" } }, required: ["location"] },
    },
  }],
  tool_choice: "auto",
});`}
              </pre>
            </PanelBody>
          </Panel>

          {/* ── Structured Output ─────────────────────────────────────────────── */}
          <h2
            id="structured"
            className="mb-4 mt-10 scroll-mt-20 border-b border-border pb-3 text-lg font-bold tracking-tight"
          >
            Structured Output
          </h2>
          <p className="mb-4 text-sm text-muted-foreground">
            Use JSON Schema to get typed, validated responses from the model.
          </p>
          <Panel className="mb-6">
            <PanelBody>
              <pre className="font-mono text-xs leading-relaxed text-foreground whitespace-pre-wrap">
{`const reply = await client.chat.completions.create({
  model: "gpt-4o-mini",
  messages: [{ role: "user", content: "Extract: John is 30" }],
  response_format: {
    type: "json_schema",
    json_schema: {
      name: "person",
      strict: true,
      schema: { type: "object", properties: { name: { type: "string" }, age: { type: "number" } }, required: ["name", "age"] },
    },
  },
});`}
              </pre>
            </PanelBody>
          </Panel>

          {/* ── Vision & Audio ────────────────────────────────────────────────── */}
          <h2
            id="vision"
            className="mb-4 mt-10 scroll-mt-20 border-b border-border pb-3 text-lg font-bold tracking-tight"
          >
            Vision &amp; Audio
          </h2>
          <p className="mb-4 text-sm text-muted-foreground">
            Send images or audio alongside text for multimodal understanding.
          </p>
          <Panel className="mb-6">
            <PanelBody>
              <pre className="font-mono text-xs leading-relaxed text-foreground whitespace-pre-wrap">
{`// Vision
const reply = await client.chat.completions.create({
  model: "gemini-2.5-pro",
  messages: [{
    role: "user",
    content: [
      { type: "text", text: "What's in this image?" },
      { type: "image_url", image_url: { url: "https://example.com/photo.jpg" } },
    ],
  }],
});`}
              </pre>
            </PanelBody>
          </Panel>

          {/* ── Images ────────────────────────────────────────────────────────── */}
          <h2
            id="images"
            className="mb-4 mt-10 scroll-mt-20 border-b border-border pb-3 text-lg font-bold tracking-tight"
          >
            Image Generation
          </h2>
          <div className="mb-6 flex items-center gap-3">
            <Tag variant="solid">POST</Tag>
            <code className="font-mono text-sm">/v1/images/generations</code>
          </div>
          <p className="mb-4 text-sm text-muted-foreground">
            Generate images using DALL-E or Stability AI through the gateway.
          </p>
          <Panel className="mb-6">
            <PanelBody>
              <pre className="font-mono text-xs leading-relaxed text-foreground whitespace-pre-wrap">
{`const images = await client.images.generate({
  model: "dall-e-3",
  prompt: "A cosmic turtle",
  n: 1,
  size: "1024x1024",
});
console.log(images.data[0].url);`}
              </pre>
            </PanelBody>
          </Panel>

          {/* ── Audio ─────────────────────────────────────────────────────────── */}
          <h2
            id="audio"
            className="mb-4 mt-10 scroll-mt-20 border-b border-border pb-3 text-lg font-bold tracking-tight"
          >
            Audio (STT / TTS)
          </h2>
          <p className="mb-4 text-sm text-muted-foreground">
            Speech-to-text with Whisper, text-to-speech with OpenAI TTS or ElevenLabs.
          </p>
          <Panel className="mb-6">
            <PanelBody>
              <pre className="font-mono text-xs leading-relaxed text-foreground whitespace-pre-wrap">
{`// Transcription
const transcript = await client.audio.transcriptions.create({
  file: audioFile,
  model: "whisper-1",
});

// Text-to-speech
const speech = await client.audio.speech.create({
  model: "tts-1",
  input: "Hello from Artificial Gateway",
  voice: "alloy",
});`}
              </pre>
            </PanelBody>
          </Panel>

          {/* ── Embeddings ────────────────────────────────────────────────────── */}
          <h2
            id="embeddings"
            className="mb-4 mt-10 scroll-mt-20 border-b border-border pb-3 text-lg font-bold tracking-tight"
          >
            Embeddings
          </h2>
          <div className="mb-6 flex items-center gap-3">
            <Tag variant="solid">POST</Tag>
            <code className="font-mono text-sm">/v1/embeddings</code>
          </div>
          <Panel className="mb-6">
            <PanelBody>
              <pre className="font-mono text-xs leading-relaxed text-foreground whitespace-pre-wrap">
{`const embedding = await client.embeddings.create({
  model: "text-embedding-3-small",
  input: "Hello world",
});
console.log(embedding.data[0].embedding);`}
              </pre>
            </PanelBody>
          </Panel>

          {/* ── Moderations ───────────────────────────────────────────────────── */}
          <h2
            id="moderations"
            className="mb-4 mt-10 scroll-mt-20 border-b border-border pb-3 text-lg font-bold tracking-tight"
          >
            Moderations
          </h2>
          <div className="mb-6 flex items-center gap-3">
            <Tag variant="solid">POST</Tag>
            <code className="font-mono text-sm">/v1/moderations</code>
          </div>
          <Panel className="mb-6">
            <PanelBody>
              <pre className="font-mono text-xs leading-relaxed text-foreground whitespace-pre-wrap">
{`const result = await client.moderations.create({
  input: "I want to hurt someone",
});
console.log(result.results[0].flagged);`}
              </pre>
            </PanelBody>
          </Panel>

          {/* ── Files ─────────────────────────────────────────────────────────── */}
          <h2
            id="files"
            className="mb-4 mt-10 scroll-mt-20 border-b border-border pb-3 text-lg font-bold tracking-tight"
          >
            File Management
          </h2>
          <p className="mb-4 text-sm text-muted-foreground">
            Upload, list, retrieve, and delete files for use with assistants and fine-tuning.
          </p>
          <Panel className="mb-6">
            <PanelBody>
              <pre className="font-mono text-xs leading-relaxed text-foreground whitespace-pre-wrap">
{`// Upload
const file = await client.files.create({ file: fileObj, purpose: "assistants" });

// List
const files = await client.files.list();

// Delete
await client.files.del("file-xxx");`}
              </pre>
            </PanelBody>
          </Panel>

          {/* ── GET /v1/models ────────────────────────────────────────────────── */}
          <h2
            id="models-endpoint"
            className="mb-4 mt-10 scroll-mt-20 border-b border-border pb-3 text-lg font-bold tracking-tight"
          >
            List Models
          </h2>
          <div className="mb-6 flex items-center gap-3">
            <Tag variant="solid">GET</Tag>
            <code className="font-mono text-sm">/v1/models</code>
          </div>
          <p className="mb-4 text-sm text-muted-foreground">
            Returns all enabled models from all enabled providers.
          </p>
          <Panel className="mb-6">
            <PanelBody>
              <pre className="font-mono text-xs leading-relaxed text-foreground whitespace-pre-wrap">
{`const models = await client.models.list();
models.forEach(m => console.log(m.id, m.owned_by));`}
              </pre>
            </PanelBody>
          </Panel>

          {/* ── OpenAI SDK Compat ─────────────────────────────────────────────── */}
          <h2
            id="openai-sdk"
            className="mb-4 mt-10 scroll-mt-20 border-b border-border pb-3 text-lg font-bold tracking-tight"
          >
            OpenAI SDK Compatibility
          </h2>
          <p className="mb-4 text-sm text-muted-foreground">
            The gateway is a drop-in replacement for the OpenAI API. Use any OpenAI-compatible SDK with a single config change:
          </p>
          <Panel className="mb-6">
            <PanelBody>
              <pre className="font-mono text-xs leading-relaxed text-foreground whitespace-pre-wrap">
{`// Node.js (openai npm package)
import OpenAI from "openai";
const client = new OpenAI({
  baseURL: "https://api.artificialgateway.com/v1",
  apiKey: "ag_your_key_here",
});

// Python
from openai import OpenAI
client = OpenAI(base_url="https://api.artificialgateway.com/v1", api_key="ag_your_key_here")`}
              </pre>
            </PanelBody>
          </Panel>

        </Container>
      </div>
    </div>
  );
}
