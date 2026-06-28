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

const sidebar = [
  {
    group: "Getting Started",
    items: [
      { id: "quickstart", label: "Quickstart", active: true },
      { id: "authentication", label: "Authentication" },
      { id: "base-url", label: "Base URL" },
    ],
  },
  {
    group: "Endpoints",
    items: [
      { id: "chat", label: "/v1/chat/completions" },
      { id: "models", label: "/v1/models" },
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

const curlCode: Token[][] = [
  [
    { t: "kw", v: "curl " },
    { t: "str", v: "https://api.artificialgateway.com/v1/chat/completions" },
    { v: " " },
    { t: "punc", v: "\\" },
  ],
  [
    { v: "  -H " },
    { t: "str", v: '"Authorization: Bearer $ARTIFICIAL_GATEWAY_KEY"' },
    { v: " " },
    { t: "punc", v: "\\" },
  ],
  [
    { v: "  -H " },
    { t: "str", v: '"Content-Type: application/json"' },
    { v: " " },
    { t: "punc", v: "\\" },
  ],
  [{ v: "  -d " }, { t: "punc", v: "'" }, { t: "punc", v: "{" }],
  [
    { v: "    " },
    { t: "kw", v: '"model"' },
    { t: "punc", v: ": " },
    { t: "str", v: '"anthropic/claude-3-5-sonnet"' },
    { t: "punc", v: "," },
  ],
  [
    { v: "    " },
    { t: "kw", v: '"messages"' },
    { t: "punc", v: ": " },
    { t: "punc", v: "[" },
  ],
  [
    { v: "      " },
    { t: "punc", v: "{ " },
    { t: "kw", v: '"role"' },
    { t: "punc", v: ": " },
    { t: "str", v: '"system"' },
    { t: "punc", v: ", " },
    { t: "kw", v: '"content"' },
    { t: "punc", v: ": " },
    { t: "str", v: '"You are a helpful assistant."' },
    { t: "punc", v: " }" },
  ],
  [
    { v: "      " },
    { t: "punc", v: "{ " },
    { t: "kw", v: '"role"' },
    { t: "punc", v: ": " },
    { t: "str", v: '"user"' },
    { t: "punc", v: ", " },
    { t: "kw", v: '"content"' },
    { t: "punc", v: ": " },
    { t: "str", v: '"Hello!"' },
    { t: "punc", v: " }" },
  ],
  [{ v: "    " }, { t: "punc", v: "]" }],
  [{ v: "  " }, { t: "punc", v: "}" }, { t: "punc", v: "'" }],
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
    { t: "punc", v: "// ← change this" },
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
    { v: '  api_key="..."' },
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
    { t: "punc", v: "# ← change this" },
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
    { t: "str", v: '"anthropic/claude-3-5-sonnet"' },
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
    <button
      type="button"
      className="text-muted-foreground transition-colors hover:text-foreground"
      title="Copy"
    >
      <Copy className="h-3.5 w-3.5" />
    </button>
  );
}

export default function Docs() {
  const [tab, setTab] = useState("cURL");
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
            title="API Reference"
            subtitle="Artificial Gateway exposes an OpenAI-compatible API. If you already use the OpenAI SDK, integrating takes one line of code."
            width="prose"
          />
        </motion.div>

        <Container width="prose" className="py-10 md:py-14">

          <h2
            id="authentication"
            className="mb-4 mt-10 border-b border-border pb-3 text-lg font-bold tracking-tight"
          >
            Authentication
          </h2>
          <p className="mb-6 text-sm text-muted-foreground">
            Authenticate your requests by including your API key in the{" "}
            <code className="font-mono text-foreground">Authorization</code>{" "}
            header.
          </p>
          <CodeWindow title="HTTP Header" code={authCode} className="mb-6" />

          <h2
            id="base-url"
            className="mb-4 mt-10 border-b border-border pb-3 text-lg font-bold tracking-tight"
          >
            Base URL
          </h2>
          <Panel className="mb-6">
            <PanelBody className="font-mono text-xs text-foreground">
              https://api.artificialgateway.com/v1
            </PanelBody>
          </Panel>

          <h2
            id="chat"
            className="mb-4 mt-10 border-b border-border pb-3 text-lg font-bold tracking-tight"
          >
            Create Chat Completion
          </h2>
          <div className="mb-6 flex items-center gap-3">
            <Tag variant="solid">POST</Tag>
            <code className="font-mono text-sm">/v1/chat/completions</code>
          </div>
          <p className="mb-6 text-sm text-muted-foreground">
            Creates a model response for the given chat conversation. Supports
            streaming and function calling.
          </p>

          <h3 className="mb-3 text-sm font-bold tracking-tight">
            Request Example
          </h3>
          <CodeWindow
            className="mb-6"
            title={
              <span className="flex items-center gap-3">
                {(["cURL", "Node.js", "Python"] as const).map((t) => (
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
            code={tab === "cURL" ? curlCode : tab === "Node.js" ? nodeCode : pythonCode}
          />

          <h3 className="mb-3 text-sm font-bold tracking-tight">
            Response Example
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
        </Container>
      </div>
    </div>
  );
}
