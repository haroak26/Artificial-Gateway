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

const AGGREGATOR_PROVIDERS: ProviderDef[] = [
  {
    name: "openrouter",
    displayName: "OpenRouter",
    baseUrl: "https://openrouter.ai/api/v1",
  },
  {
    name: "novita",
    displayName: "Novita AI",
    baseUrl: "https://api.novita.ai/v3/openai",
  },
  {
    name: "poe",
    displayName: "Poe (Quora)",
    baseUrl: "https://api.poe.com/v1",
  },
];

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

const ANTHROPIC_MODELS: ModelDef[] = [
  {
    modelId: "claude-fable-5",
    displayName: "Claude Fable 5",
    description: "Anthropic's most intelligent model with best-in-class coding and reasoning",
    contextLength: 200000,
    pricingPrompt: 0.000003,
    pricingCompletion: 0.000015,
    capabilities: ["chat", "vision", "function_calling", "tool_use", "streaming"],
    isFeatured: true,
  },
  {
    modelId: "claude-mythos-5",
    displayName: "Claude Mythos 5",
    description: "Anthropic's most powerful model for complex tasks, limited access",
    contextLength: 200000,
    pricingPrompt: 0.000015,
    pricingCompletion: 0.000075,
    capabilities: ["chat", "vision", "function_calling", "tool_use", "streaming"],
    isFeatured: true,
  },
  {
    modelId: "claude-mythos-preview",
    displayName: "Claude Mythos Preview",
    description: "Invitation-only research preview of next-gen Claude",
    contextLength: 200000,
    pricingPrompt: 0.000015,
    pricingCompletion: 0.000075,
    capabilities: ["chat", "vision", "function_calling", "tool_use", "streaming"],
    isFeatured: false,
  },
  {
    modelId: "claude-opus-4-8",
    displayName: "Claude Opus 4.8",
    description: "Latest Opus model with advanced reasoning and coding",
    contextLength: 200000,
    pricingPrompt: 0.000015,
    pricingCompletion: 0.000075,
    capabilities: ["chat", "vision", "function_calling", "tool_use", "streaming"],
    isFeatured: true,
  },
  {
    modelId: "claude-opus-4-7",
    displayName: "Claude Opus 4.7",
    description: "Previous Opus generation with strong analytical capabilities",
    contextLength: 200000,
    pricingPrompt: 0.000015,
    pricingCompletion: 0.000075,
    capabilities: ["chat", "vision", "function_calling", "tool_use", "streaming"],
    isFeatured: false,
  },
  {
    modelId: "claude-opus-4-6",
    displayName: "Claude Opus 4.6",
    description: "Earlier Opus model for complex problem-solving",
    contextLength: 200000,
    pricingPrompt: 0.000015,
    pricingCompletion: 0.000075,
    capabilities: ["chat", "vision", "function_calling", "tool_use", "streaming"],
    isFeatured: false,
  },
  {
    modelId: "claude-opus-4-5",
    displayName: "Claude Opus 4.5",
    description: "Established Opus model for high-complexity tasks",
    contextLength: 200000,
    pricingPrompt: 0.000015,
    pricingCompletion: 0.000075,
    capabilities: ["chat", "vision", "function_calling", "tool_use", "streaming"],
    isFeatured: false,
  },
  {
    modelId: "claude-sonnet-4-6",
    displayName: "Claude Sonnet 4.6",
    description: "Balanced model with strong coding and reasoning abilities",
    contextLength: 200000,
    pricingPrompt: 0.000003,
    pricingCompletion: 0.000015,
    capabilities: ["chat", "vision", "function_calling", "tool_use", "streaming"],
    isFeatured: true,
  },
  {
    modelId: "claude-haiku-4-5-20251001",
    displayName: "Claude Haiku 4.5",
    description: "Fast and affordable model for everyday tasks",
    contextLength: 200000,
    pricingPrompt: 0.0000008,
    pricingCompletion: 0.000004,
    capabilities: ["chat", "vision", "function_calling", "tool_use", "streaming"],
    isFeatured: false,
  },
  {
    modelId: "claude-haiku-4-5",
    displayName: "Claude Haiku 4.5",
    description: "Fast and affordable model for everyday tasks (alias)",
    contextLength: 200000,
    pricingPrompt: 0.0000008,
    pricingCompletion: 0.000004,
    capabilities: ["chat", "vision", "function_calling", "tool_use", "streaming"],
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

const OPENROUTER_MODELS: ModelDef[] = [
  {
    modelId: "openai/gpt-4o",
    displayName: "OpenAI GPT-4o (via OpenRouter)",
    description: "GPT-4o routed through OpenRouter",
    contextLength: 128000,
    pricingPrompt: 0.000003,
    pricingCompletion: 0.000012,
    capabilities: ["chat", "vision", "function_calling", "streaming"],
    isFeatured: true,
  },
  {
    modelId: "openai/gpt-4o-mini",
    displayName: "OpenAI GPT-4o Mini (via OpenRouter)",
    description: "GPT-4o Mini routed through OpenRouter",
    contextLength: 128000,
    pricingPrompt: 0.0000002,
    pricingCompletion: 0.0000008,
    capabilities: ["chat", "vision", "function_calling", "streaming"],
    isFeatured: true,
  },
  {
    modelId: "openai/o3-mini",
    displayName: "OpenAI O3 Mini (via OpenRouter)",
    description: "O3 Mini routed through OpenRouter",
    contextLength: 200000,
    pricingPrompt: 0.0000011,
    pricingCompletion: 0.0000044,
    capabilities: ["chat", "reasoning", "function_calling", "streaming"],
    isFeatured: false,
  },
  {
    modelId: "anthropic/claude-sonnet-4",
    displayName: "Claude Sonnet 4 (via OpenRouter)",
    description: "Claude Sonnet 4 routed through OpenRouter",
    contextLength: 200000,
    pricingPrompt: 0.000004,
    pricingCompletion: 0.00002,
    capabilities: ["chat", "vision", "function_calling", "tool_use", "streaming"],
    isFeatured: true,
  },
  {
    modelId: "anthropic/claude-3.5-haiku",
    displayName: "Claude 3.5 Haiku (via OpenRouter)",
    description: "Claude 3.5 Haiku routed through OpenRouter",
    contextLength: 200000,
    pricingPrompt: 0.000001,
    pricingCompletion: 0.000005,
    capabilities: ["chat", "vision", "tool_use", "streaming"],
    isFeatured: false,
  },
  {
    modelId: "google/gemini-2.5-pro",
    displayName: "Gemini 2.5 Pro (via OpenRouter)",
    description: "Gemini 2.5 Pro routed through OpenRouter",
    contextLength: 1000000,
    pricingPrompt: 0.0000015,
    pricingCompletion: 0.000012,
    capabilities: ["chat", "vision", "function_calling", "streaming"],
    isFeatured: false,
  },
  {
    modelId: "google/gemini-2.5-flash",
    displayName: "Gemini 2.5 Flash (via OpenRouter)",
    description: "Gemini 2.5 Flash routed through OpenRouter",
    contextLength: 1000000,
    pricingPrompt: 0.0000002,
    pricingCompletion: 0.0000008,
    capabilities: ["chat", "vision", "function_calling", "streaming"],
    isFeatured: false,
  },
  {
    modelId: "deepseek/deepseek-chat",
    displayName: "DeepSeek V3 (via OpenRouter)",
    description: "DeepSeek V3 routed through OpenRouter",
    contextLength: 64000,
    pricingPrompt: 0.0000003,
    pricingCompletion: 0.0000012,
    capabilities: ["chat", "function_calling", "streaming", "json_mode"],
    isFeatured: false,
  },
  {
    modelId: "deepseek/deepseek-reasoner",
    displayName: "DeepSeek R1 (via OpenRouter)",
    description: "DeepSeek R1 routed through OpenRouter",
    contextLength: 64000,
    pricingPrompt: 0.0000006,
    pricingCompletion: 0.0000025,
    capabilities: ["chat", "reasoning", "streaming"],
    isFeatured: false,
  },
  {
    modelId: "meta-llama/llama-3.3-70b-instruct",
    displayName: "Llama 3.3 70B (via OpenRouter)",
    description: "Meta's Llama 3.3 70B routed through OpenRouter",
    contextLength: 128000,
    pricingPrompt: 0.00000012,
    pricingCompletion: 0.00000035,
    capabilities: ["chat", "function_calling", "streaming"],
    isFeatured: true,
  },
  {
    modelId: "meta-llama/llama-4-maverick",
    displayName: "Llama 4 Maverick (via OpenRouter)",
    description: "Meta's Llama 4 Maverick routed through OpenRouter",
    contextLength: 1000000,
    pricingPrompt: 0.0000002,
    pricingCompletion: 0.0000007,
    capabilities: ["chat", "vision", "streaming"],
    isFeatured: false,
  },
  {
    modelId: "mistralai/mistral-large",
    displayName: "Mistral Large (via OpenRouter)",
    description: "Mistral Large routed through OpenRouter",
    contextLength: 128000,
    pricingPrompt: 0.0000025,
    pricingCompletion: 0.0000075,
    capabilities: ["chat", "function_calling", "json_mode", "streaming"],
    isFeatured: false,
  },
  {
    modelId: "x-ai/grok-3",
    displayName: "Grok 3 (via OpenRouter)",
    description: "xAI Grok 3 routed through OpenRouter",
    contextLength: 128000,
    pricingPrompt: 0.0000035,
    pricingCompletion: 0.0000175,
    capabilities: ["chat", "function_calling", "streaming"],
    isFeatured: false,
  },
  {
    modelId: "qwen/qwen-2.5-72b-instruct",
    displayName: "Qwen 2.5 72B (via OpenRouter)",
    description: "Alibaba's Qwen 2.5 72B routed through OpenRouter",
    contextLength: 128000,
    pricingPrompt: 0.0000004,
    pricingCompletion: 0.0000012,
    capabilities: ["chat", "function_calling", "streaming"],
    isFeatured: false,
  },
  {
    modelId: "cohere/command-r-plus",
    displayName: "Command R+ (via OpenRouter)",
    description: "Cohere's Command R+ routed through OpenRouter",
    contextLength: 128000,
    pricingPrompt: 0.000003,
    pricingCompletion: 0.000015,
    capabilities: ["chat", "function_calling", "streaming"],
    isFeatured: false,
  },
  {
    modelId: "nousresearch/hermes-3-llama-3.1-405b",
    displayName: "Hermes 3 405B (via OpenRouter)",
    description: "Nous Research Hermes 3 405B routed through OpenRouter",
    contextLength: 131072,
    pricingPrompt: 0.00000045,
    pricingCompletion: 0.00000135,
    capabilities: ["chat", "function_calling", "streaming"],
    isFeatured: false,
  },
];

const NOVITA_MODELS: ModelDef[] = [
  {
    modelId: "deepseek/deepseek-v3",
    displayName: "DeepSeek V3 (via Novita)",
    description: "DeepSeek V3 routed through Novita AI",
    contextLength: 64000,
    pricingPrompt: 0.00000033,
    pricingCompletion: 0.00000033,
    capabilities: ["chat", "function_calling", "streaming"],
    isFeatured: true,
  },
  {
    modelId: "deepseek/deepseek-r1",
    displayName: "DeepSeek R1 (via Novita)",
    description: "DeepSeek R1 routed through Novita AI",
    contextLength: 64000,
    pricingPrompt: 0.00000036,
    pricingCompletion: 0.00000036,
    capabilities: ["chat", "reasoning", "streaming"],
    isFeatured: false,
  },
  {
    modelId: "qwen/qwen-max",
    displayName: "Qwen Max (via Novita)",
    description: "Alibaba Qwen Max routed through Novita AI",
    contextLength: 32000,
    pricingPrompt: 0.0000006,
    pricingCompletion: 0.0000006,
    capabilities: ["chat", "function_calling", "streaming"],
    isFeatured: false,
  },
  {
    modelId: "meta-llama/llama-3.3-70b-instruct",
    displayName: "Llama 3.3 70B (via Novita)",
    description: "Meta Llama 3.3 70B routed through Novita AI",
    contextLength: 128000,
    pricingPrompt: 0.000000135,
    pricingCompletion: 0.0000004,
    capabilities: ["chat", "function_calling", "streaming"],
    isFeatured: false,
  },
  {
    modelId: "mistralai/mistral-7b-instruct",
    displayName: "Mistral 7B (via Novita)",
    description: "Mistral 7B Instruct routed through Novita AI",
    contextLength: 32000,
    pricingPrompt: 0.00000006,
    pricingCompletion: 0.00000006,
    capabilities: ["chat", "streaming"],
    isFeatured: false,
  },
  {
    modelId: "google/gemma-2-27b-it",
    displayName: "Gemma 2 27B (via Novita)",
    description: "Google Gemma 2 27B routed through Novita AI",
    contextLength: 8192,
    pricingPrompt: 0.00000012,
    pricingCompletion: 0.00000035,
    capabilities: ["chat", "streaming"],
    isFeatured: false,
  },
  {
    modelId: "qwen/qwen2-vl-72b-instruct",
    displayName: "Qwen2-VL 72B (via Novita)",
    description: "Qwen2 Vision-Language 72B routed through Novita AI",
    contextLength: 32768,
    pricingPrompt: 0.00000038,
    pricingCompletion: 0.00000155,
    capabilities: ["chat", "vision", "streaming"],
    isFeatured: false,
  },
];

const POE_MODELS: ModelDef[] = [
  {
    modelId: "gpt-5.4",
    displayName: "GPT-5.4 (via Poe)",
    description: "GPT-5.4 accessible through Poe subscription",
    contextLength: 128000,
    pricingPrompt: 0.000004,
    pricingCompletion: 0.000016,
    capabilities: ["chat", "vision", "function_calling", "streaming"],
    isFeatured: true,
  },
  {
    modelId: "gpt-4o-mini",
    displayName: "GPT-4o Mini (via Poe)",
    description: "GPT-4o Mini accessible through Poe subscription",
    contextLength: 128000,
    pricingPrompt: 0.0000003,
    pricingCompletion: 0.0000012,
    capabilities: ["chat", "vision", "function_calling", "streaming"],
    isFeatured: false,
  },
  {
    modelId: "claude-sonnet-4-6",
    displayName: "Claude Sonnet 4.6 (via Poe)",
    description: "Claude Sonnet 4.6 accessible through Poe subscription",
    contextLength: 200000,
    pricingPrompt: 0.000005,
    pricingCompletion: 0.000025,
    capabilities: ["chat", "vision", "tool_use", "streaming"],
    isFeatured: true,
  },
  {
    modelId: "claude-haiku-4-5",
    displayName: "Claude Haiku 4.5 (via Poe)",
    description: "Claude 3.5 Haiku accessible through Poe subscription",
    contextLength: 200000,
    pricingPrompt: 0.0000012,
    pricingCompletion: 0.000006,
    capabilities: ["chat", "vision", "tool_use", "streaming"],
    isFeatured: false,
  },
  {
    modelId: "gemini-2.5-pro",
    displayName: "Gemini 2.5 Pro (via Poe)",
    description: "Gemini 2.5 Pro accessible through Poe subscription",
    contextLength: 1000000,
    pricingPrompt: 0.000002,
    pricingCompletion: 0.000015,
    capabilities: ["chat", "vision", "function_calling", "streaming"],
    isFeatured: false,
  },
  {
    modelId: "deepseek-chat",
    displayName: "DeepSeek V3 (via Poe)",
    description: "DeepSeek V3 accessible through Poe subscription",
    contextLength: 64000,
    pricingPrompt: 0.0000004,
    pricingCompletion: 0.0000015,
    capabilities: ["chat", "function_calling", "streaming"],
    isFeatured: false,
  },
  {
    modelId: "mistral-large-latest",
    displayName: "Mistral Large (via Poe)",
    description: "Mistral Large accessible through Poe subscription",
    contextLength: 128000,
    pricingPrompt: 0.000003,
    pricingCompletion: 0.000009,
    capabilities: ["chat", "function_calling", "streaming"],
    isFeatured: false,
  },
];

const PROVIDER_MODELS: Record<string, ModelDef[]> = {
  openai: OPENAI_MODELS,
  anthropic: ANTHROPIC_MODELS,
  mistral: MISTRAL_MODELS,
  xai: XAI_MODELS,
  deepseek: DEEPSEEK_MODELS,
  glm: GLM_MODELS,
  google: GOOGLE_MODELS,
  mimo: MIMO_MODELS,
  openrouter: OPENROUTER_MODELS,
  novita: NOVITA_MODELS,
  poe: POE_MODELS,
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

async function main() {
  console.log("Seeding providers and models...\n");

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
