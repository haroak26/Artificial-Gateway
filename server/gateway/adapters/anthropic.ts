import { randomBytes } from "crypto";

export type AnthropicBody = {
  model: string;
  messages: Array<{ role: string; content: string }>;
  stream?: boolean;
  max_tokens?: number;
  temperature?: number;
  [key: string]: unknown;
};

const PROVIDER_TIMEOUT_MS = 30_000;

export async function callAnthropic(
  baseUrl: string,
  apiKey: string,
  body: AnthropicBody,
  isStream: boolean
): Promise<{ response: Response; path: string }> {
  const url = `${baseUrl.replace(/\/+$/, "")}/messages`;

  const msgs = body.messages || [];
  const systemMsg = msgs.find((m: any) => m.role === "system");
  const chatMsgs = systemMsg ? msgs.filter((m: any) => m.role !== "system") : msgs;

  const upstreamBody: Record<string, unknown> = {
    model: body.model,
    messages: chatMsgs.length > 0 ? chatMsgs : [{ role: "user", content: "..." }],
    max_tokens: body.max_tokens ?? 1024,
    stream: isStream,
  };

  if (systemMsg) {
    upstreamBody.system = systemMsg.content;
  }
  if (body.temperature !== undefined) {
    upstreamBody.temperature = body.temperature;
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), PROVIDER_TIMEOUT_MS);
  try {
    const response = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": apiKey,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify(upstreamBody),
      signal: controller.signal,
    });
    return { response, path: "/messages" };
  } finally {
    clearTimeout(timer);
  }
}

export function normalizeAnthropicResponse(raw: Record<string, unknown>, modelName: string): {
  body: Record<string, unknown>;
  promptTokens: number;
  completionTokens: number;
} {
  const anthropic = raw as any;
  let content = "";
  if (Array.isArray(anthropic.content)) {
    content = anthropic.content
      .filter((b: any) => b.type === "text")
      .map((b: any) => b.text)
      .join("");
  } else if (typeof anthropic.content === "string") {
    content = anthropic.content;
  }

  const promptTokens = anthropic.usage?.input_tokens || 0;
  const completionTokens = anthropic.usage?.output_tokens || 0;

  const stopMap: Record<string, string> = { end_turn: "stop", max_tokens: "length", stop_sequence: "stop" };

  return {
    body: {
      id: anthropic.id || `msg_${randomBytes(8).toString("hex")}`,
      object: "chat.completion",
      created: Math.floor(Date.now() / 1000),
      model: anthropic.model || modelName,
      choices: [
        {
          index: 0,
          message: { role: "assistant", content },
          finish_reason: stopMap[anthropic.stop_reason] || anthropic.stop_reason || "stop",
        },
      ],
      usage: {
        prompt_tokens: promptTokens,
        completion_tokens: completionTokens,
        total_tokens: promptTokens + completionTokens,
      },
    },
    promptTokens,
    completionTokens,
  };
}
