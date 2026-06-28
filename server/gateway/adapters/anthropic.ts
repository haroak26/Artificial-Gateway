import { randomBytes } from "crypto";

const PROVIDER_TIMEOUT_MS = 30_000;
const GATEWAY_FIELDS = new Set(["feature_id"]);

function detectMediaType(url: string): string {
  if (url.startsWith("data:image/png")) return "image/png";
  if (url.startsWith("data:image/jpeg") || url.startsWith("data:image/jpg")) return "image/jpeg";
  if (url.startsWith("data:image/webp")) return "image/webp";
  if (url.startsWith("data:image/gif")) return "image/gif";
  if (url.startsWith("data:image/svg")) return "image/svg+xml";
  if (url.match(/\.png($|\?)/i)) return "image/png";
  if (url.match(/\.jpe?g($|\?)/i)) return "image/jpeg";
  if (url.match(/\.webp($|\?)/i)) return "image/webp";
  if (url.match(/\.gif($|\?)/i)) return "image/gif";
  return "image/png";
}

function parseDataUri(dataUri: string): { mediaType: string; data: string } | null {
  const match = dataUri.match(/^data:([^;]+);base64,(.+)$/);
  if (!match) return null;
  return { mediaType: match[1], data: match[2] };
}

function convertContentPartsToAnthropic(parts: any[]): any[] {
  return parts.map((part) => {
    if (part.type === "text") return { type: "text", text: part.text };
    if (part.type === "image_url") {
      const url = part.image_url?.url || "";
      const parsed = url.startsWith("data:") ? parseDataUri(url) : null;
      if (parsed) {
        return { type: "image", source: { type: "base64", media_type: parsed.mediaType, data: parsed.data } };
      }
      return { type: "image", source: { type: "url", url } };
    }
    if (part.type === "input_audio") {
      const audio = part.input_audio || {};
      const mediaType = audio.format ? `audio/${audio.format}` : "audio/wav";
      return { type: "image", source: { type: "base64", media_type: mediaType, data: audio.data } };
    }
    if (part.type === "file") {
      const file = part.file || {};
      const mediaType = file.format || "application/octet-stream";
      return { type: "document", source: { type: "base64", media_type: mediaType, data: file.data }, title: file.filename };
    }
    return part;
  });
}

function convertContentToAnthropic(content: any): string | any[] {
  if (typeof content === "string") return content;
  if (Array.isArray(content)) return convertContentPartsToAnthropic(content);
  return String(content ?? "");
}

function convertMessagesToAnthropic(messages: any[]): {
  system: string | null;
  anthropicMessages: any[];
} {
  let system: string | null = null;
  const anthropicMessages: any[] = [];

  for (const msg of messages) {
    if (msg.role === "system") {
      if (typeof msg.content === "string") {
        system = system ? `${system}\n${msg.content}` : msg.content;
      } else if (Array.isArray(msg.content)) {
        const text = msg.content.filter((p: any) => p.type === "text").map((p: any) => p.text).join("\n");
        if (text) system = system ? `${system}\n${text}` : text;
      }
      continue;
    }

    if (msg.role === "tool") {
      anthropicMessages.push({
        role: "user",
        content: [{ type: "tool_result", tool_use_id: msg.tool_call_id!, content: msg.content ?? "" }],
      });
      continue;
    }

    if (msg.role === "assistant" && msg.tool_calls) {
      const content: any[] = [];
      if (msg.content) {
        content.push({ type: "text", text: msg.content });
      }
      for (const tc of msg.tool_calls) {
        content.push({
          type: "tool_use",
          id: tc.id,
          name: tc.function.name,
          input: JSON.parse(tc.function.arguments),
        });
      }
      anthropicMessages.push({ role: "assistant", content });
      continue;
    }

    anthropicMessages.push({
      role: msg.role === "assistant" ? "assistant" : "user",
      content: convertContentToAnthropic(msg.content),
    });
  }

  return { system, anthropicMessages };
}

function convertToolsToAnthropic(tools: any[]): any[] {
  return tools.map((t) => ({
    name: t.function.name,
    description: t.function.description || "",
    input_schema: t.function.parameters,
  }));
}

function convertToolChoice(toolChoice: any): any {
  if (!toolChoice || toolChoice === "none") return { type: "none" };
  if (toolChoice === "auto" || toolChoice === "required") return { type: "any" };
  if (typeof toolChoice === "object" && toolChoice.type === "function") {
    return { type: "tool", name: toolChoice.function.name };
  }
  return { type: "auto" };
}

export async function callAnthropic(
  baseUrl: string,
  apiKey: string,
  body: Record<string, unknown>,
  isStream: boolean
): Promise<{ response: globalThis.Response; path: string }> {
  const url = `${baseUrl.replace(/\/+$/, "")}/messages`;

  const messages = (body.messages as any[]) || [];
  const { system, anthropicMessages } = convertMessagesToAnthropic(messages);

  const upstreamBody: Record<string, unknown> = {
    model: body.model,
    messages: anthropicMessages.length > 0 ? anthropicMessages : [{ role: "user", content: "..." }],
    max_tokens: (body.max_tokens as number) ?? (body.max_completion_tokens as number) ?? 1024,
    stream: isStream,
  };

  if (system) upstreamBody.system = system;
  if (body.temperature !== undefined) upstreamBody.temperature = body.temperature;
  if (body.top_p !== undefined) upstreamBody.top_p = body.top_p;
  if (body.stop !== undefined) {
    upstreamBody.stop_sequences = typeof body.stop === "string" ? [body.stop] : body.stop;
  }
  if (body.metadata !== undefined) upstreamBody.metadata = body.metadata;

  const tools = body.tools as any[] | undefined;
  if (tools && tools.length > 0) {
    upstreamBody.tools = convertToolsToAnthropic(tools);
    if (body.tool_choice !== undefined) {
      upstreamBody.tool_choice = convertToolChoice(body.tool_choice);
    }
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
  const toolCalls: Array<{ id: string; type: "function"; function: { name: string; arguments: string } }> = [];

  if (Array.isArray(anthropic.content)) {
    for (const block of anthropic.content) {
      if (block.type === "text") {
        content += block.text;
      } else if (block.type === "tool_use") {
        toolCalls.push({
          id: block.id,
          type: "function",
          function: { name: block.name, arguments: JSON.stringify(block.input) },
        });
      }
    }
  } else if (typeof anthropic.content === "string") {
    content = anthropic.content;
  }

  const promptTokens = anthropic.usage?.input_tokens || 0;
  const completionTokens = anthropic.usage?.output_tokens || 0;
  const stopMap: Record<string, string> = { end_turn: "stop", max_tokens: "length", stop_sequence: "stop" };

  const message: Record<string, any> = { role: "assistant" };
  if (content) message.content = content;
  if (toolCalls.length > 0) message.tool_calls = toolCalls;

  return {
    body: {
      id: anthropic.id || `msg_${randomBytes(8).toString("hex")}`,
      object: "chat.completion",
      created: Math.floor(Date.now() / 1000),
      model: anthropic.model || modelName,
      choices: [
        {
          index: 0,
          message,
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
