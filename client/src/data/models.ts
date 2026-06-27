export type Latency = "fast" | "medium" | "slow";
export type ModelStatus = "available" | "unavailable";

export interface Model {
  id: string;
  name: string;
  provider: string;
  contextWindow: number;
  inputPricePerMillion: number;
  outputPricePerMillion: number;
  capabilities: string[];
  latency: Latency;
  status?: ModelStatus;
  description: string;
}

export const models: Model[] = [
  {
    id: "claude-fable-5",
    name: "Claude Fable 5",
    provider: "Anthropic",
    contextWindow: 1000000,
    inputPricePerMillion: 10.00,
    outputPricePerMillion: 50.00,
    capabilities: ["vision", "function-calling", "reasoning", "streaming"],
    latency: "slow",
    status: "unavailable",
    description: "Anthropic's most capable widely released model, for demanding reasoning and long-horizon agentic work."
  },
  {
    id: "claude-opus-4-8",
    name: "Claude Opus 4.8",
    provider: "Anthropic",
    contextWindow: 1000000,
    inputPricePerMillion: 5.00,
    outputPricePerMillion: 25.00,
    capabilities: ["vision", "function-calling", "reasoning"],
    latency: "medium",
    description: "Opus-tier model for complex reasoning, long-horizon agentic coding, and high-autonomy work."
  },
  {
    id: "claude-sonnet-4-6",
    name: "Claude Sonnet 4.6",
    provider: "Anthropic",
    contextWindow: 1000000,
    inputPricePerMillion: 3.00,
    outputPricePerMillion: 15.00,
    capabilities: ["vision", "function-calling", "streaming"],
    latency: "fast",
    description: "Best combination of speed and intelligence for enterprise workloads."
  },
  {
    id: "claude-haiku-4-5",
    name: "Claude Haiku 4.5",
    provider: "Anthropic",
    contextWindow: 200000,
    inputPricePerMillion: 1.00,
    outputPricePerMillion: 5.00,
    capabilities: ["vision", "function-calling"],
    latency: "fast",
    description: "The fastest model with near-frontier intelligence for high-throughput tasks."
  },
  {
    id: "gpt-5.5",
    name: "GPT-5.5",
    provider: "OpenAI",
    contextWindow: 1000000,
    inputPricePerMillion: 5.00,
    outputPricePerMillion: 30.00,
    capabilities: ["vision", "function-calling", "streaming", "reasoning"],
    latency: "fast",
    description: "OpenAI's flagship model for complex reasoning and coding at a new class of intelligence."
  },
  {
    id: "gpt-5.4",
    name: "GPT-5.4",
    provider: "OpenAI",
    contextWindow: 1000000,
    inputPricePerMillion: 2.50,
    outputPricePerMillion: 15.00,
    capabilities: ["vision", "function-calling", "streaming", "reasoning"],
    latency: "fast",
    description: "Affordable frontier model with strong reasoning and coding capabilities."
  },
  {
    id: "gpt-5.4-mini",
    name: "GPT-5.4 Mini",
    provider: "OpenAI",
    contextWindow: 400000,
    inputPricePerMillion: 0.75,
    outputPricePerMillion: 4.50,
    capabilities: ["vision", "function-calling", "streaming", "reasoning"],
    latency: "fast",
    description: "Strongest mini model for coding, computer use, and subagents at low cost."
  },
  {
    id: "gpt-5.4-nano",
    name: "GPT-5.4 Nano",
    provider: "OpenAI",
    contextWindow: 400000,
    inputPricePerMillion: 0.20,
    outputPricePerMillion: 1.25,
    capabilities: ["vision", "function-calling", "streaming"],
    latency: "fast",
    description: "Ultra-efficient model for latency-sensitive and cost-optimized use cases."
  },
  {
    id: "gpt-5.4-pro",
    name: "GPT-5.4 Pro",
    provider: "OpenAI",
    contextWindow: 1050000,
    inputPricePerMillion: 30.00,
    outputPricePerMillion: 180.00,
    capabilities: ["vision", "function-calling", "reasoning"],
    latency: "medium",
    description: "OpenAI's most advanced model with enhanced reasoning for complex, high-stakes tasks."
  },
  {
    id: "gpt-5.5-pro",
    name: "GPT-5.5 Pro",
    provider: "OpenAI",
    contextWindow: 1050000,
    inputPricePerMillion: 30.00,
    outputPricePerMillion: 180.00,
    capabilities: ["vision", "function-calling", "reasoning"],
    latency: "medium",
    description: "Premium tier of GPT-5.5 with maximum reasoning capability for the most demanding workloads."
  },
  {
    id: "gpt-5.3-codex",
    name: "GPT-5.3 Codex",
    provider: "OpenAI",
    contextWindow: 400000,
    inputPricePerMillion: 1.75,
    outputPricePerMillion: 14.00,
    capabilities: ["vision", "function-calling", "reasoning"],
    latency: "fast",
    description: "OpenAI's most advanced agentic coding model with frontier software engineering performance."
  },
  {
    id: "gemini-3.5-flash",
    name: "Gemini 3.5 Flash",
    provider: "Google",
    contextWindow: 1048576,
    inputPricePerMillion: 1.50,
    outputPricePerMillion: 9.00,
    capabilities: ["vision", "function-calling", "streaming", "audio", "reasoning"],
    latency: "fast",
    description: "Google's latest flash model with multi-modal input and fast inference."
  },
  {
    id: "gemini-3.1-pro-preview",
    name: "Gemini 3.1 Pro Preview",
    provider: "Google",
    contextWindow: 1048576,
    inputPricePerMillion: 2.00,
    outputPricePerMillion: 12.00,
    capabilities: ["vision", "function-calling", "streaming", "audio", "reasoning"],
    latency: "medium",
    description: "Google's frontier reasoning model with enhanced software engineering and agentic reliability."
  },
  {
    id: "gemini-2.5-flash-lite",
    name: "Gemini 2.5 Flash Lite",
    provider: "Google",
    contextWindow: 1048576,
    inputPricePerMillion: 0.10,
    outputPricePerMillion: 0.40,
    capabilities: ["vision", "function-calling", "streaming"],
    latency: "fast",
    description: "High-efficiency model optimized for high-volume use cases at ultra-low cost."
  },
  {
    id: "gemini-2.5-flash",
    name: "Gemini 2.5 Flash",
    provider: "Google",
    contextWindow: 1048576,
    inputPricePerMillion: 0.30,
    outputPricePerMillion: 2.50,
    capabilities: ["vision", "function-calling", "streaming", "audio", "reasoning"],
    latency: "fast",
    description: "Fast and capable multimodal model balancing performance with cost efficiency."
  },
  {
    id: "gemini-2.5-pro",
    name: "Gemini 2.5 Pro",
    provider: "Google",
    contextWindow: 1048576,
    inputPricePerMillion: 1.25,
    outputPricePerMillion: 10.00,
    capabilities: ["vision", "function-calling", "streaming", "audio", "reasoning"],
    latency: "medium",
    description: "Google's premier multi-modal model with an expansive context window."
  },
  {
    id: "gemini-3.1-flash-lite",
    name: "Gemini 3.1 Flash Lite",
    provider: "Google",
    contextWindow: 1048576,
    inputPricePerMillion: 0.25,
    outputPricePerMillion: 1.50,
    capabilities: ["vision", "function-calling", "streaming", "audio", "reasoning"],
    latency: "fast",
    description: "High-efficiency model optimized for high-volume use cases with strong quality."
  },
  {
    id: "mistral-medium-3-5",
    name: "Mistral Medium 3.5",
    provider: "Mistral",
    contextWindow: 262144,
    inputPricePerMillion: 1.50,
    outputPricePerMillion: 7.50,
    capabilities: ["vision", "function-calling", "reasoning"],
    latency: "medium",
    description: "Frontier-class multimodal model optimized for agentic and coding use cases."
  },
  {
    id: "mistral-small-4",
    name: "Mistral Small 4",
    provider: "Mistral",
    contextWindow: 262144,
    inputPricePerMillion: 0.15,
    outputPricePerMillion: 0.60,
    capabilities: ["vision", "function-calling", "reasoning"],
    latency: "fast",
    description: "Hybrid model unifying instruct, reasoning, and coding in a single efficient model."
  },
  {
    id: "mistral-large-3",
    name: "Mistral Large 3",
    provider: "Mistral",
    contextWindow: 262144,
    inputPricePerMillion: 0.50,
    outputPricePerMillion: 1.50,
    capabilities: ["vision", "function-calling"],
    latency: "medium",
    description: "State-of-the-art open-weight multimodal model with exceptional reasoning."
  },
  {
    id: "devstral-2",
    name: "Devstral 2",
    provider: "Mistral",
    contextWindow: 262144,
    inputPricePerMillion: 0.40,
    outputPricePerMillion: 2.00,
    capabilities: ["function-calling", "reasoning"],
    latency: "medium",
    description: "Frontier code agents model for solving complex software engineering tasks."
  },
  {
    id: "codestral",
    name: "Codestral",
    provider: "Mistral",
    contextWindow: 256000,
    inputPricePerMillion: 0.30,
    outputPricePerMillion: 0.90,
    capabilities: ["function-calling"],
    latency: "fast",
    description: "Cutting-edge language model specialized for code completion and generation."
  },
  {
    id: "ministral-3-14b",
    name: "Ministral 3 14B",
    provider: "Mistral",
    contextWindow: 262144,
    inputPricePerMillion: 0.20,
    outputPricePerMillion: 0.20,
    capabilities: ["vision", "function-calling"],
    latency: "fast",
    description: "Powerful model offering best-in-class text and vision capabilities in a compact size."
  },
  {
    id: "ministral-3-8b",
    name: "Ministral 3 8B",
    provider: "Mistral",
    contextWindow: 262144,
    inputPricePerMillion: 0.15,
    outputPricePerMillion: 0.15,
    capabilities: ["vision", "function-calling"],
    latency: "fast",
    description: "Efficient model balancing performance and cost for text and vision tasks."
  },
  {
    id: "deepseek-v4-pro",
    name: "DeepSeek V4 Pro",
    provider: "DeepSeek",
    contextWindow: 1048576,
    inputPricePerMillion: 0.44,
    outputPricePerMillion: 0.87,
    capabilities: ["function-calling", "reasoning", "streaming"],
    latency: "medium",
    description: "DeepSeek's flagship model with advanced reasoning and extended context."
  },
  {
    id: "deepseek-v4-flash",
    name: "DeepSeek V4 Flash",
    provider: "DeepSeek",
    contextWindow: 1048576,
    inputPricePerMillion: 0.09,
    outputPricePerMillion: 0.18,
    capabilities: ["function-calling", "reasoning"],
    latency: "fast",
    description: "Extremely cost-effective fast model designed for high-throughput applications."
  },
  {
    id: "deepseek-v3.2",
    name: "DeepSeek V3.2",
    provider: "DeepSeek",
    contextWindow: 131072,
    inputPricePerMillion: 0.23,
    outputPricePerMillion: 0.34,
    capabilities: ["function-calling", "reasoning"],
    latency: "fast",
    description: "Cost-efficient model with strong coding and math capabilities."
  },
  {
    id: "deepseek-r1-0528",
    name: "DeepSeek R1 0528",
    provider: "DeepSeek",
    contextWindow: 163840,
    inputPricePerMillion: 0.50,
    outputPricePerMillion: 2.15,
    capabilities: ["reasoning"],
    latency: "slow",
    description: "Advanced reasoning model for deeply complex multi-step queries."
  },
  {
    id: "qwen3.7-max",
    name: "Qwen3.7 Max",
    provider: "Qwen",
    contextWindow: 1000000,
    inputPricePerMillion: 1.25,
    outputPricePerMillion: 3.75,
    capabilities: ["vision", "function-calling", "reasoning"],
    latency: "medium",
    description: "Qwen's flagship model with top-tier reasoning and long-context understanding."
  },
  {
    id: "qwen3.7-plus",
    name: "Qwen3.7 Plus",
    provider: "Qwen",
    contextWindow: 1000000,
    inputPricePerMillion: 0.32,
    outputPricePerMillion: 1.28,
    capabilities: ["vision", "function-calling"],
    latency: "fast",
    description: "Versatile multimodal model balancing performance and cost for production workloads."
  },
  {
    id: "qwen3.6-flash",
    name: "Qwen3.6 Flash",
    provider: "Qwen",
    contextWindow: 1000000,
    inputPricePerMillion: 0.19,
    outputPricePerMillion: 1.13,
    capabilities: ["vision", "function-calling", "streaming"],
    latency: "fast",
    description: "Fast and efficient model supporting text, image, and video input with 1M context."
  },
  {
    id: "qwen3.6-plus",
    name: "Qwen3.6 Plus",
    provider: "Qwen",
    contextWindow: 1000000,
    inputPricePerMillion: 0.33,
    outputPricePerMillion: 1.95,
    capabilities: ["vision", "function-calling", "streaming"],
    latency: "fast",
    description: "Versatile mid-tier model with strong multimodal understanding."
  },
  {
    id: "qwen3-max-thinking",
    name: "Qwen3 Max Thinking",
    provider: "Qwen",
    contextWindow: 262144,
    inputPricePerMillion: 0.78,
    outputPricePerMillion: 3.90,
    capabilities: ["reasoning", "function-calling"],
    latency: "slow",
    description: "Flagship reasoning model for high-stakes cognitive tasks requiring deep multi-step reasoning."
  },
  {
    id: "qwen3-coder-plus",
    name: "Qwen3 Coder Plus",
    provider: "Qwen",
    contextWindow: 1000000,
    inputPricePerMillion: 0.65,
    outputPricePerMillion: 3.25,
    capabilities: ["function-calling", "reasoning"],
    latency: "medium",
    description: "Specialized coding model with deep reasoning and full 1M context window."
  },
  {
    id: "qwen3-vl-235b",
    name: "Qwen3 VL 235B",
    provider: "Qwen",
    contextWindow: 262144,
    inputPricePerMillion: 0.20,
    outputPricePerMillion: 0.88,
    capabilities: ["vision", "function-calling"],
    latency: "medium",
    description: "Massive vision-language model excelling at visual understanding and reasoning."
  },
  {
    id: "grok-4.3",
    name: "Grok 4.3",
    provider: "xAI",
    contextWindow: 1000000,
    inputPricePerMillion: 1.25,
    outputPricePerMillion: 2.50,
    capabilities: ["vision", "function-calling", "streaming", "reasoning"],
    latency: "fast",
    description: "xAI's most intelligent and fastest model for chat, coding, and image understanding."
  },
  {
    id: "grok-4.20",
    name: "Grok 4.20",
    provider: "xAI",
    contextWindow: 2000000,
    inputPricePerMillion: 1.25,
    outputPricePerMillion: 2.50,
    capabilities: ["vision", "function-calling", "streaming", "reasoning"],
    latency: "medium",
    description: "xAI's latest model with 2M context window, supporting multi-agent workflows."
  },
  {
    id: "grok-4.20-multi-agent",
    name: "Grok 4.20 Multi-Agent",
    provider: "xAI",
    contextWindow: 2000000,
    inputPricePerMillion: 1.25,
    outputPricePerMillion: 2.50,
    capabilities: ["vision", "function-calling", "streaming", "reasoning"],
    latency: "medium",
    description: "Multi-agent variant of Grok 4.20 optimized for collaborative agent workflows."
  },
  {
    id: "grok-build-0.1",
    name: "Grok Build 0.1",
    provider: "xAI",
    contextWindow: 256000,
    inputPricePerMillion: 1.00,
    outputPricePerMillion: 2.00,
    capabilities: ["vision", "function-calling", "reasoning"],
    latency: "fast",
    description: "Specialized build variant optimized for rapid code generation and tool use."
  }
];
