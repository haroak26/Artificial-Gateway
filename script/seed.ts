import { db } from "../server/db";
import { providers, models } from "../shared/schema";
import { eq, and } from "drizzle-orm";

type ProviderDef = {
  name: string;
  displayName: string;
  baseUrl: string;
};

type ModelDef = {
  modelId: string;
  displayName: string;
  description: string;
  contextLength: number;
  pricingPrompt: number;
  pricingCompletion: number;
  capabilities: string[];
  isFeatured: boolean;
};

const DIRECT_PROVIDERS: ProviderDef[] = [
  {
    name: "openai",
    displayName: "OpenAI",
    baseUrl: "https://api.openai.com/v1",
  },
  {
    name: "anthropic",
    displayName: "Anthropic",
    baseUrl: "https://api.anthropic.com/v1",
  },
  {
    name: "mistral",
    displayName: "Mistral AI",
    baseUrl: "https://api.mistral.ai/v1",
  },
  {
    name: "xai",
    displayName: "xAI",
    baseUrl: "https://api.x.ai/v1",
  },
  {
    name: "deepseek",
    displayName: "DeepSeek",
    baseUrl: "https://api.deepseek.com/v1",
  },
  {
    name: "glm",
    displayName: "Zhipu AI (GLM)",
    baseUrl: "https://open.bigmodel.cn/api/paas/v4",
  },
  {
    name: "google",
    displayName: "Google AI",
    baseUrl: "https://generativelanguage.googleapis.com/v1beta",
  },
  {
    name: "mimo",
    displayName: "Mimo AI",
    baseUrl: "https://api.mimo.ai/v1",
  },
];

// AGGREGATOR_PROVIDERS intentionally removed.
// Third-party aggregators (OpenRouter, Novita, Poe) can be re-added later.
const AGGREGATOR_PROVIDERS: ProviderDef[] = [];

const OPENAI_MODELS: ModelDef[] = [
  {
    modelId: "gpt-5.5",
    displayName: "GPT-5.5",
    description: "Latest GPT-5 model with state-of-the-art performance",
    contextLength: 256000,
    pricingPrompt: 0.00001,
    pricingCompletion: 0.00004,
    capabilities: ["chat", "vision", "function_calling", "json_mode", "streaming"],
    isFeatured: true,
  },
  {
    modelId: "gpt-5.5-pro",
    displayName: "GPT-5.5 Pro",
    description: "Most capable GPT-5.5 model for complex enterprise tasks",
    contextLength: 256000,
    pricingPrompt: 0.000025,
    pricingCompletion: 0.0001,
    capabilities: ["chat", "vision", "function_calling", "json_mode", "streaming"],
    isFeatured: true,
  },
  {
    modelId: "gpt-5.4",
    displayName: "GPT-5.4",
    description: "High-performance GPT-5 model with broad capabilities",
    contextLength: 256000,
    pricingPrompt: 0.000008,
    pricingCompletion: 0.000032,
    capabilities: ["chat", "vision", "function_calling", "json_mode", "streaming"],
    isFeatured: false,
  },
  {
    modelId: "gpt-5.4-pro",
    displayName: "GPT-5.4 Pro",
    description: "Enhanced GPT-5.4 for advanced reasoning and analysis",
    contextLength: 256000,
    pricingPrompt: 0.00002,
    pricingCompletion: 0.00008,
    capabilities: ["chat", "vision", "function_calling", "json_mode", "streaming"],
    isFeatured: false,
  },
  {
    modelId: "gpt-5.4-mini",
    displayName: "GPT-5.4 Mini",
    description: "Cost-efficient GPT-5.4 model for everyday tasks",
    contextLength: 128000,
    pricingPrompt: 0.0000004,
    pricingCompletion: 0.0000016,
    capabilities: ["chat", "vision", "function_calling", "json_mode", "streaming"],
    isFeatured: false,
  },
  {
    modelId: "gpt-5.4-nano",
    displayName: "GPT-5.4 Nano",
    description: "Fastest and most affordable GPT-5.4 model",
    contextLength: 128000,
    pricingPrompt: 0.0000001,
    pricingCompletion: 0.0000004,
    capabilities: ["chat", "function_calling", "json_mode", "streaming"],
    isFeatured: false,
  },
  {
    modelId: "gpt-5.3-codex",
    displayName: "GPT-5.3 Codex",
    description: "Specialized coding model with expert-level programming ability",
    contextLength: 256000,
    pricingPrompt: 0.000008,
    pricingCompletion: 0.000032,
    capabilities: ["chat", "function_calling", "json_mode", "streaming"],
    isFeatured: false,
  },
  {
    modelId: "gpt-5.2",
    displayName: "GPT-5.2",
    description: "Reliable GPT-5 model with strong general performance",
    contextLength: 256000,
    pricingPrompt: 0.000006,
    pricingCompletion: 0.000024,
    capabilities: ["chat", "vision", "function_calling", "json_mode", "streaming"],
    isFeatured: false,
  },
  {
    modelId: "gpt-5.2-pro",
    displayName: "GPT-5.2 Pro",
    description: "Enhanced GPT-5.2 with improved reasoning depth",
    contextLength: 256000,
    pricingPrompt: 0.000015,
    pricingCompletion: 0.00006,
    capabilities: ["chat", "vision", "function_calling", "json_mode", "streaming"],
    isFeatured: false,
  },
  {
    modelId: "gpt-5.1",
    displayName: "GPT-5.1",
    description: "Earlier GPT-5 model with strong all-around capabilities",
    contextLength: 128000,
    pricingPrompt: 0.000005,
    pricingCompletion: 0.00002,
    capabilities: ["chat", "vision", "function_calling", "json_mode", "streaming"],
    isFeatured: false,
  },
  {
    modelId: "gpt-5",
    displayName: "GPT-5",
    description: "Foundational GPT-5 model",
    contextLength: 128000,
    pricingPrompt: 0.000003,
    pricingCompletion: 0.000012,
    capabilities: ["chat", "vision", "function_calling", "json_mode", "streaming"],
    isFeatured: false,
  },
  {
    modelId: "gpt-5-pro",
    displayName: "GPT-5 Pro",
    description: "Enhanced GPT-5 for demanding applications",
    contextLength: 128000,
    pricingPrompt: 0.000008,
    pricingCompletion: 0.000032,
    capabilities: ["chat", "vision", "function_calling", "json_mode", "streaming"],
    isFeatured: false,
  },
  {
    modelId: "gpt-5-mini",
    displayName: "GPT-5 Mini",
    description: "Compact GPT-5 for lightweight tasks",
    contextLength: 128000,
    pricingPrompt: 0.00000025,
    pricingCompletion: 0.000001,
    capabilities: ["chat", "function_calling", "json_mode", "streaming"],
    isFeatured: false,
  },
  {
    modelId: "gpt-5-nano",
    displayName: "GPT-5 Nano",
    description: "Smallest and fastest GPT-5 model",
    contextLength: 128000,
    pricingPrompt: 0.00000008,
    pricingCompletion: 0.00000032,
    capabilities: ["chat", "function_calling", "json_mode", "streaming"],
    isFeatured: false,
  },
  {
    modelId: "o3-pro",
    displayName: "O3 Pro",
    description: "Most capable reasoning model for complex STEM and logic problems",
    contextLength: 200000,
    pricingPrompt: 0.000005,
    pricingCompletion: 0.00002,
    capabilities: ["chat", "reasoning", "function_calling", "streaming"],
    isFeatured: true,
  },
  {
    modelId: "o3",
    displayName: "O3",
    description: "Advanced reasoning model optimized for STEM and logic",
    contextLength: 200000,
    pricingPrompt: 0.000002,
    pricingCompletion: 0.000008,
    capabilities: ["chat", "reasoning", "function_calling", "streaming"],
    isFeatured: false,
  },
  {
    modelId: "gpt-4.1",
    displayName: "GPT-4.1",
    description: "GPT-4 model with 1M context window",
    contextLength: 1000000,
    pricingPrompt: 0.000002,
    pricingCompletion: 0.000008,
    capabilities: ["chat", "vision", "function_calling", "json_mode", "streaming"],
    isFeatured: false,
  },
  {
    modelId: "gpt-4.1-mini",
    displayName: "GPT-4.1 Mini",
    description: "Cost-efficient 4.1 model with 1M context",
    contextLength: 1000000,
    pricingPrompt: 0.0000004,
    pricingCompletion: 0.0000016,
    capabilities: ["chat", "vision", "function_calling", "json_mode", "streaming"],
    isFeatured: false,
  },
  {
    modelId: "gpt-4o-mini",
    displayName: "GPT-4o Mini",
    description: "Cost-efficient small model with strong performance",
    contextLength: 128000,
    pricingPrompt: 0.00000015,
    pricingCompletion: 0.0000006,
    capabilities: ["chat", "vision", "function_calling", "json_mode", "streaming"],
    isFeatured: true,
  },
  {
    modelId: "gpt-oss-120b",
    displayName: "GPT-OSS 120B",
    description: "Open-source 120B parameter model with broad capabilities",
    contextLength: 128000,
    pricingPrompt: 0.0000002,
    pricingCompletion: 0.0000008,
    capabilities: ["chat", "function_calling", "json_mode", "streaming"],
    isFeatured: false,
  },
  {
    modelId: "gpt-oss-20b",
    displayName: "GPT-OSS 20B",
    description: "Lightweight open-source model for efficient deployment",
    contextLength: 32768,
    pricingPrompt: 0.00000005,
    pricingCompletion: 0.0000002,
    capabilities: ["chat", "function_calling", "streaming"],
    isFeatured: false,
  },
  {
    modelId: "text-embedding-3-small",
    displayName: "Text Embedding 3 Small",
    description: "Small embedding model for text similarity",
    contextLength: 8191,
    pricingPrompt: 0.00000002,
    pricingCompletion: 0,
    capabilities: ["embeddings"],
    isFeatured: false,
  },
  {
    modelId: "text-embedding-3-large",
    displayName: "Text Embedding 3 Large",
    description: "Large embedding model for highest accuracy",
    contextLength: 8191,
    pricingPrompt: 0.00000013,
    pricingCompletion: 0,
    capabilities: ["embeddings"],
    isFeatured: false,
  },
  {
    modelId: "dall-e-3",
    displayName: "DALL-E 3",
    description: "Latest image generation model from OpenAI",
    contextLength: 0,
    pricingPrompt: 0.04,
    pricingCompletion: 0,
    capabilities: ["image_generation"],
    isFeatured: false,
  },
  {
    modelId: "tts-1",
    displayName: "TTS-1",
    description: "Text-to-speech model",
    contextLength: 0,
    pricingPrompt: 0.000015,
    pricingCompletion: 0,
    capabilities: ["text_to_speech"],
    isFeatured: false,
  },
  {
    modelId: "whisper-1",
    displayName: "Whisper",
    description: "Speech-to-text transcription model",
    contextLength: 0,
    pricingPrompt: 0.006,
    pricingCompletion: 0,
    capabilities: ["audio_transcription"],
    isFeatured: false,
  },
];

// Model data sourced from docs.anthropic.com/en/docs/about-claude/models
// Pricing is per-token (display as per-1M-tokens in UI)
const ANTHROPIC_MODELS: ModelDef[] = [
  {
    modelId: "claude-sonnet-4-6",
    displayName: "Claude Sonnet 4.6",
    description: "The best combination of speed and intelligence. Ideal for everyday coding, analysis, and customer-facing applications.",
    contextLength: 200000,
    pricingPrompt: 0.000003,
    pricingCompletion: 0.000015,
    capabilities: ["chat", "vision", "function_calling", "tool_use", "extended_thinking", "adaptive_thinking", "streaming"],
    isFeatured: true,
  },
  {
    modelId: "claude-sonnet-4-5-20250929",
    displayName: "Claude Sonnet 4.5",
    description: "Dated snapshot of Claude Sonnet 4.5 (legacy).",
    contextLength: 200000,
    pricingPrompt: 0.000003,
    pricingCompletion: 0.000015,
    capabilities: ["chat", "vision", "function_calling", "tool_use", "extended_thinking", "streaming"],
    isFeatured: false,
  },
  {
    modelId: "claude-sonnet-4-5",
    displayName: "Claude Sonnet 4.5",
    description: "Alias for Claude Sonnet 4.5 dated snapshot (legacy).",
    contextLength: 200000,
    pricingPrompt: 0.000003,
    pricingCompletion: 0.000015,
    capabilities: ["chat", "vision", "function_calling", "tool_use", "extended_thinking", "streaming"],
    isFeatured: false,
  },
  {
    modelId: "claude-opus-4-8",
    displayName: "Claude Opus 4.8",
    description: "Anthropic's most capable Opus-tier model for complex reasoning, long-horizon agentic coding, and high-autonomy work.",
    contextLength: 1000000,
    pricingPrompt: 0.000005,
    pricingCompletion: 0.000025,
    capabilities: ["chat", "vision", "function_calling", "tool_use", "adaptive_thinking", "streaming"],
    isFeatured: true,
  },
  {
    modelId: "claude-opus-4-7",
    displayName: "Claude Opus 4.7",
    description: "Previous Opus generation with strong analytical capabilities (legacy).",
    contextLength: 1000000,
    pricingPrompt: 0.000005,
    pricingCompletion: 0.000025,
    capabilities: ["chat", "vision", "function_calling", "tool_use", "adaptive_thinking", "streaming"],
    isFeatured: false,
  },
  {
    modelId: "claude-opus-4-6",
    displayName: "Claude Opus 4.6",
    description: "Earlier Opus model for complex problem-solving with extended thinking support (legacy).",
    contextLength: 200000,
    pricingPrompt: 0.000005,
    pricingCompletion: 0.000025,
    capabilities: ["chat", "vision", "function_calling", "tool_use", "extended_thinking", "adaptive_thinking", "streaming"],
    isFeatured: false,
  },
  {
    modelId: "claude-opus-4-5-20251101",
    displayName: "Claude Opus 4.5",
    description: "Dated snapshot of Claude Opus 4.5 (legacy).",
    contextLength: 200000,
    pricingPrompt: 0.000005,
    pricingCompletion: 0.000025,
    capabilities: ["chat", "vision", "function_calling", "tool_use", "extended_thinking", "streaming"],
    isFeatured: false,
  },
  {
    modelId: "claude-opus-4-5",
    displayName: "Claude Opus 4.5",
    description: "Alias for Claude Opus 4.5 dated snapshot (legacy).",
    contextLength: 200000,
    pricingPrompt: 0.000005,
    pricingCompletion: 0.000025,
    capabilities: ["chat", "vision", "function_calling", "tool_use", "extended_thinking", "streaming"],
    isFeatured: false,
  },
  {
    modelId: "claude-haiku-4-5-20251001",
    displayName: "Claude Haiku 4.5",
    description: "The fastest model with near-frontier intelligence. Ideal for high-throughput, everyday tasks.",
    contextLength: 200000,
    pricingPrompt: 0.000001,
    pricingCompletion: 0.000005,
    capabilities: ["chat", "vision", "function_calling", "tool_use", "extended_thinking", "streaming"],
    isFeatured: true,
  },
  {
    modelId: "claude-haiku-4-5",
    displayName: "Claude Haiku 4.5",
    description: "Alias for Claude Haiku 4.5 dated snapshot.",
    contextLength: 200000,
    pricingPrompt: 0.000001,
    pricingCompletion: 0.000005,
    capabilities: ["chat", "vision", "function_calling", "tool_use", "extended_thinking", "streaming"],
    isFeatured: false,
  },
];

const MISTRAL_MODELS: ModelDef[] = [
  {
    modelId: "mistral-large-latest",
    displayName: "Mistral Large",
    description: "Mistral's flagship model with top-tier reasoning",
    contextLength: 128000,
    pricingPrompt: 0.000002,
    pricingCompletion: 0.000006,
    capabilities: ["chat", "function_calling", "json_mode", "streaming"],
    isFeatured: true,
  },
  {
    modelId: "mistral-small-latest",
    displayName: "Mistral Small",
    description: "Cost-efficient model for everyday tasks",
    contextLength: 32000,
    pricingPrompt: 0.0000005,
    pricingCompletion: 0.0000015,
    capabilities: ["chat", "function_calling", "json_mode", "streaming"],
    isFeatured: false,
  },
  {
    modelId: "open-mistral-nemo",
    displayName: "Mistral Nemo",
    description: "Open-weight model with 12B parameters, developed with NVIDIA",
    contextLength: 128000,
    pricingPrompt: 0.0000003,
    pricingCompletion: 0.0000003,
    capabilities: ["chat", "function_calling", "streaming"],
    isFeatured: false,
  },
  {
    modelId: "codestral-latest",
    displayName: "Codestral",
    description: "Code-specialized model with 256K context",
    contextLength: 256000,
    pricingPrompt: 0.000001,
    pricingCompletion: 0.000003,
    capabilities: ["chat", "function_calling", "streaming"],
    isFeatured: false,
  },
  {
    modelId: "mistral-embed",
    displayName: "Mistral Embed",
    description: "Text embedding model for semantic search",
    contextLength: 8192,
    pricingPrompt: 0.0000001,
    pricingCompletion: 0,
    capabilities: ["embeddings"],
    isFeatured: false,
  },
  {
    modelId: "pixtral-large-latest",
    displayName: "Pixtral Large",
    description: "Multimodal model with vision understanding",
    contextLength: 128000,
    pricingPrompt: 0.000003,
    pricingCompletion: 0.000009,
    capabilities: ["chat", "vision", "function_calling", "streaming"],
    isFeatured: false,
  },
];

const XAI_MODELS: ModelDef[] = [
  {
    modelId: "grok-3",
    displayName: "Grok 3",
    description: "xAI's latest and most capable model",
    contextLength: 128000,
    pricingPrompt: 0.000003,
    pricingCompletion: 0.000015,
    capabilities: ["chat", "function_calling", "streaming"],
    isFeatured: true,
  },
  {
    modelId: "grok-3-vision",
    displayName: "Grok 3 Vision",
    description: "Grok 3 with vision capabilities",
    contextLength: 128000,
    pricingPrompt: 0.000003,
    pricingCompletion: 0.000015,
    capabilities: ["chat", "vision", "function_calling", "streaming"],
    isFeatured: false,
  },
  {
    modelId: "grok-2",
    displayName: "Grok 2",
    description: "Previous generation Grok model",
    contextLength: 128000,
    pricingPrompt: 0.000002,
    pricingCompletion: 0.00001,
    capabilities: ["chat", "function_calling", "streaming"],
    isFeatured: false,
  },
  {
    modelId: "grok-2-vision",
    displayName: "Grok 2 Vision",
    description: "Grok 2 with vision capabilities",
    contextLength: 128000,
    pricingPrompt: 0.000002,
    pricingCompletion: 0.00001,
    capabilities: ["chat", "vision", "function_calling", "streaming"],
    isFeatured: false,
  },
  {
    modelId: "grok-beta",
    displayName: "Grok Beta",
    description: "Beta version of xAI's model",
    contextLength: 128000,
    pricingPrompt: 0.000002,
    pricingCompletion: 0.00001,
    capabilities: ["chat", "function_calling", "streaming"],
    isFeatured: false,
  },
];

const DEEPSEEK_MODELS: ModelDef[] = [
  {
    modelId: "deepseek-chat",
    displayName: "DeepSeek V3",
    description: "Latest DeepSeek chat model with strong reasoning",
    contextLength: 64000,
    pricingPrompt: 0.00000027,
    pricingCompletion: 0.0000011,
    capabilities: ["chat", "function_calling", "streaming", "json_mode"],
    isFeatured: true,
  },
  {
    modelId: "deepseek-reasoner",
    displayName: "DeepSeek R1",
    description: "DeepSeek's reasoning model for complex problem-solving",
    contextLength: 64000,
    pricingPrompt: 0.00000055,
    pricingCompletion: 0.00000219,
    capabilities: ["chat", "reasoning", "function_calling", "streaming"],
    isFeatured: true,
  },
  {
    modelId: "deepseek-coder",
    displayName: "DeepSeek Coder",
    description: "Code-specialized model with 128K context",
    contextLength: 128000,
    pricingPrompt: 0.00000014,
    pricingCompletion: 0.00000028,
    capabilities: ["chat", "function_calling", "streaming"],
    isFeatured: false,
  },
];

const GLM_MODELS: ModelDef[] = [
  {
    modelId: "glm-4-plus",
    displayName: "GLM-4 Plus",
    description: "Zhipu AI's most capable model",
    contextLength: 128000,
    pricingPrompt: 0.0000005,
    pricingCompletion: 0.0000005,
    capabilities: ["chat", "function_calling", "streaming", "json_mode"],
    isFeatured: true,
  },
  {
    modelId: "glm-4",
    displayName: "GLM-4",
    description: "Standard GLM-4 model",
    contextLength: 128000,
    pricingPrompt: 0.0000001,
    pricingCompletion: 0.0000001,
    capabilities: ["chat", "function_calling", "streaming"],
    isFeatured: false,
  },
  {
    modelId: "glm-4-flash",
    displayName: "GLM-4 Flash",
    description: "Fast and cost-effective GLM-4 variant",
    contextLength: 128000,
    pricingPrompt: 0.00000005,
    pricingCompletion: 0.00000005,
    capabilities: ["chat", "function_calling", "streaming"],
    isFeatured: false,
  },
  {
    modelId: "glm-4v",
    displayName: "GLM-4V",
    description: "GLM-4 with vision understanding",
    contextLength: 128000,
    pricingPrompt: 0.0000005,
    pricingCompletion: 0.0000005,
    capabilities: ["chat", "vision", "streaming"],
    isFeatured: false,
  },
];

const GOOGLE_MODELS: ModelDef[] = [
  {
    modelId: "gemini-2.5-pro",
    displayName: "Gemini 2.5 Pro",
    description: "Google's most capable model with 1M context",
    contextLength: 1000000,
    pricingPrompt: 0.00000125,
    pricingCompletion: 0.00001,
    capabilities: ["chat", "vision", "function_calling", "streaming", "json_mode"],
    isFeatured: true,
  },
  {
    modelId: "gemini-2.5-flash",
    displayName: "Gemini 2.5 Flash",
    description: "Fast and efficient Gemini model",
    contextLength: 1000000,
    pricingPrompt: 0.00000015,
    pricingCompletion: 0.0000006,
    capabilities: ["chat", "vision", "function_calling", "streaming", "json_mode"],
    isFeatured: true,
  },
  {
    modelId: "gemini-2.0-flash",
    displayName: "Gemini 2.0 Flash",
    description: "Previous generation fast Gemini model",
    contextLength: 1000000,
    pricingPrompt: 0.0000001,
    pricingCompletion: 0.0000004,
    capabilities: ["chat", "vision", "function_calling", "streaming"],
    isFeatured: false,
  },
  {
    modelId: "gemini-1.5-pro",
    displayName: "Gemini 1.5 Pro",
    description: "Previous generation Pro model with 2M context",
    contextLength: 2000000,
    pricingPrompt: 0.0000035,
    pricingCompletion: 0.0000105,
    capabilities: ["chat", "vision", "function_calling", "streaming"],
    isFeatured: false,
  },
  {
    modelId: "gemini-1.5-flash",
    displayName: "Gemini 1.5 Flash",
    description: "Previous generation fast model",
    contextLength: 1000000,
    pricingPrompt: 0.000000075,
    pricingCompletion: 0.0000003,
    capabilities: ["chat", "vision", "function_calling", "streaming"],
    isFeatured: false,
  },
  {
    modelId: "text-embedding-004",
    displayName: "Text Embedding 004",
    description: "Google's text embedding model",
    contextLength: 2048,
    pricingPrompt: 0.00000002,
    pricingCompletion: 0,
    capabilities: ["embeddings"],
    isFeatured: false,
  },
];

const MIMO_MODELS: ModelDef[] = [
  {
    modelId: "mimo-chat",
    displayName: "Mimo Chat",
    description: "Mimo's general-purpose chat model",
    contextLength: 32000,
    pricingPrompt: 0.0000005,
    pricingCompletion: 0.0000015,
    capabilities: ["chat", "function_calling", "streaming"],
    isFeatured: true,
  },
  {
    modelId: "mimo-chat-pro",
    displayName: "Mimo Chat Pro",
    description: "Mimo's premium high-capability model",
    contextLength: 128000,
    pricingPrompt: 0.000002,
    pricingCompletion: 0.000006,
    capabilities: ["chat", "function_calling", "streaming"],
    isFeatured: false,
  },
];

// Aggregator-provider model lists (OpenRouter, Novita, Poe) intentionally removed.
// They can be re-added when third-party aggregator support is reintroduced.

const PROVIDER_MODELS: Record<string, ModelDef[]> = {
  openai: OPENAI_MODELS,
  anthropic: ANTHROPIC_MODELS,
  mistral: MISTRAL_MODELS,
  xai: XAI_MODELS,
  deepseek: DEEPSEEK_MODELS,
  glm: GLM_MODELS,
  google: GOOGLE_MODELS,
  mimo: MIMO_MODELS,
};

async function upsertProvider(provider: ProviderDef): Promise<string> {
  const existing = await db
    .select({ id: providers.id })
    .from(providers)
    .where(eq(providers.name, provider.name))
    .limit(1);

  if (existing.length > 0) {
    const [updated] = await db
      .update(providers)
      .set({
        displayName: provider.displayName,
        baseUrl: provider.baseUrl,
      })
      .where(eq(providers.id, existing[0].id))
      .returning({ id: providers.id });
    console.log(`  Updated provider: ${provider.name}`);
    return updated.id;
  }

  const [created] = await db
    .insert(providers)
    .values({
      name: provider.name,
      displayName: provider.displayName,
      baseUrl: provider.baseUrl,
      apiKey: `your_${provider.name}_api_key_here`,
      isEnabled: true,
    })
    .returning({ id: providers.id });
  console.log(`  Created provider: ${provider.name}`);
  return created.id;
}

async function upsertModel(
  providerId: string,
  model: ModelDef,
): Promise<void> {
  const existing = await db
    .select({ id: models.id })
    .from(models)
    .where(
      and(eq(models.providerId, providerId), eq(models.modelId, model.modelId)),
    )
    .limit(1);

  if (existing.length > 0) {
    await db
      .update(models)
      .set({
        displayName: model.displayName,
        description: model.description,
        contextLength: model.contextLength,
        pricingPrompt: model.pricingPrompt,
        pricingCompletion: model.pricingCompletion,
        capabilities: model.capabilities,
        isFeatured: model.isFeatured,
        isEnabled: true,
      })
      .where(eq(models.id, existing[0].id));
    return;
  }

  await db.insert(models).values({
    providerId,
    modelId: model.modelId,
    displayName: model.displayName,
    description: model.description,
    contextLength: model.contextLength,
    pricingPrompt: model.pricingPrompt,
    pricingCompletion: model.pricingCompletion,
    capabilities: model.capabilities,
    isFeatured: model.isFeatured,
    isEnabled: true,
  });
}

async function cleanupRemovedProviders() {
  const activeNames = DIRECT_PROVIDERS.map((p) => p.name);
  const existing = await db.select({ id: providers.id, name: providers.name }).from(providers);
  for (const p of existing) {
    if (!activeNames.includes(p.name)) {
      console.log(`  Deleting removed provider and its models: ${p.name}`);
      await db.delete(models).where(eq(models.providerId, p.id));
      await db.delete(providers).where(eq(providers.id, p.id));
    }
  }
}

async function main() {
  console.log("Seeding providers and models...\n");

  await cleanupRemovedProviders();

  const allProviders = [...DIRECT_PROVIDERS, ...AGGREGATOR_PROVIDERS];

  for (const provider of allProviders) {
    const providerId = await upsertProvider(provider);
    const models_defs = PROVIDER_MODELS[provider.name] ?? [];
    if (models_defs.length === 0) {
      console.log(`  No models defined for: ${provider.name}`);
      continue;
    }

    let modelCount = 0;
    for (const model of models_defs) {
      await upsertModel(providerId, model);
      modelCount++;
    }
    console.log(`  Added ${modelCount} models for ${provider.name}`);
  }

  console.log("\nDone! Providers and models have been seeded.");
  console.log(
    "\nIMPORTANT: Update the api_key for each provider in the database with your actual API keys.",
  );
}

main().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
