// ─── Types ─────────────────────────────────────────────────────────────────────

export interface ChatMessage {
  role: "system" | "user" | "assistant" | "tool";
  content?: string | null;
  name?: string;
  tool_call_id?: string;
  tool_calls?: Array<{
    id: string;
    type: "function";
    function: { name: string; arguments: string };
  }>;
}

export type ChatCompletionContentPart =
  | { type: "text"; text: string }
  | { type: "image_url"; image_url: { url: string; detail?: "auto" | "low" | "high" } }
  | { type: "input_audio"; input_audio: { data: string; format: "wav" | "mp3" | "flac" | "opus" } }
  | { type: "file"; file: { filename: string; data: string; format?: string } };

export interface ChatCompletionTool {
  type: "function";
  function: {
    name: string;
    description?: string;
    parameters: Record<string, unknown>;
  };
}

export interface ChatCompletionParams {
  model: string;
  messages: (ChatMessage | { role: "user"; content: string | ChatCompletionContentPart[] })[];
  stream?: boolean;
  max_tokens?: number;
  temperature?: number;
  top_p?: number;
  frequency_penalty?: number;
  presence_penalty?: number;
  stop?: string | string[];
  tools?: ChatCompletionTool[];
  tool_choice?: "none" | "auto" | "required" | { type: "function"; function: { name: string } };
  parallel_tool_calls?: boolean;
  response_format?: { type: "text" } | { type: "json_object" } | { type: "json_schema"; json_schema: { name: string; strict?: boolean; schema: Record<string, unknown> } };
  seed?: number;
  user?: string;
  n?: number;
  logprobs?: boolean;
  top_logprobs?: number;
  stream_options?: { include_usage?: boolean };
  max_completion_tokens?: number;
  modalities?: string[];
  audio?: { voice: "alloy" | "echo" | "fable" | "onyx" | "nova" | "shimmer"; format: "wav" | "mp3" | "flac" | "opus" };
  feature_id?: string;
  metadata?: Record<string, string>;
}

export interface LogprobContent {
  token: string;
  logprob: number;
  bytes: number[] | null;
  top_logprobs: Array<{ token: string; logprob: number; bytes: number[] | null }>;
}

export interface ChatCompletionChunk {
  id: string;
  object: "chat.completion.chunk";
  created: number;
  model: string;
  system_fingerprint?: string;
  choices: Array<{
    index: number;
    delta: { role?: string; content?: string | null; tool_calls?: Array<{ index: number; id: string; type: "function"; function: { name?: string; arguments?: string } }> };
    finish_reason?: string | null;
    logprobs?: { content: LogprobContent[] } | null;
  }>;
  usage?: {
    prompt_tokens: number;
    completion_tokens: number;
    total_tokens: number;
    completion_tokens_details?: { reasoning_tokens: number; accepted_prediction_tokens: number; rejected_prediction_tokens: number };
  };
}

export interface ChatCompletion {
  id: string;
  object: "chat.completion";
  created: number;
  model: string;
  system_fingerprint?: string;
  choices: Array<{
    index: number;
    message: { role: string; content?: string | null; tool_calls?: Array<{ id: string; type: "function"; function: { name: string; arguments: string } }> };
    finish_reason: string;
    logprobs?: { content: LogprobContent[] } | null;
  }>;
  usage: {
    prompt_tokens: number;
    completion_tokens: number;
    total_tokens: number;
    completion_tokens_details?: { reasoning_tokens: number; accepted_prediction_tokens: number; rejected_prediction_tokens: number };
  };
}

// ─── Image types ───────────────────────────────────────────────────────────────

export interface ImageGenerateParams {
  model?: string;
  prompt: string;
  n?: number;
  quality?: "standard" | "hd";
  size?: "256x256" | "512x512" | "1024x1024" | "1792x1024" | "1024x1792";
  style?: "vivid" | "natural";
  response_format?: "url" | "b64_json";
  user?: string;
}

export interface ImageEditParams {
  model?: string;
  image: File | Blob;
  prompt: string;
  mask?: File | Blob;
  n?: number;
  size?: "256x256" | "512x512" | "1024x1024";
  response_format?: "url" | "b64_json";
  user?: string;
}

export interface ImageVariationParams {
  model?: string;
  image: File | Blob;
  n?: number;
  size?: "256x256" | "512x512" | "1024x1024";
  response_format?: "url" | "b64_json";
  user?: string;
}

export interface ImageData {
  url?: string;
  b64_json?: string;
  revised_prompt?: string;
}

export interface ImagesResponse {
  created: number;
  data: ImageData[];
}

// ─── Audio types ───────────────────────────────────────────────────────────────

export interface AudioTranscriptionParams {
  file: File | Blob;
  model?: string;
  language?: string;
  prompt?: string;
  response_format?: "json" | "text" | "srt" | "verbose_json" | "vtt";
  temperature?: number;
  timestamp_granularities?: "word" | "segment";
}

export interface AudioTranslationParams {
  file: File | Blob;
  model?: string;
  prompt?: string;
  response_format?: "json" | "text" | "srt" | "verbose_json" | "vtt";
  temperature?: number;
}

export interface AudioSpeechParams {
  model?: string;
  input: string;
  voice: "alloy" | "echo" | "fable" | "onyx" | "nova" | "shimmer" | "ash" | "coral" | "sage";
  response_format?: "mp3" | "opus" | "aac" | "flac" | "wav" | "pcm";
  speed?: number;
}

export interface TranscriptionResponse {
  text: string;
}

export interface TranslationResponse {
  text: string;
}

// ─── Embedding types ──────────────────────────────────────────────────────────

export interface EmbeddingParams {
  model?: string;
  input: string | string[];
  encoding_format?: "float" | "base64";
  user?: string;
}

export interface EmbeddingData {
  index: number;
  object: "embedding";
  embedding: number[];
}

export interface EmbeddingResponse {
  object: "list";
  data: EmbeddingData[];
  model: string;
  usage: { prompt_tokens: number; total_tokens: number };
}

// ─── File types ───────────────────────────────────────────────────────────────

export interface FileCreateParams {
  file: File | Blob;
  purpose: "assistants" | "batch" | "fine-tune" | "vision";
}

export interface FileObject {
  id: string;
  object: "file";
  bytes: number;
  created_at: number;
  filename: string;
  purpose: string;
  status: string;
}

// ─── Model types ──────────────────────────────────────────────────────────────

export interface ModelInfo {
  id: string;
  object: string;
  created: number;
  owned_by: string;
  pricing: { prompt: number; completion: number };
  context_length: number;
  permission: any[];
}

export interface ModelListResponse {
  object: "list";
  data: ModelInfo[];
}

// ─── Moderation types ─────────────────────────────────────────────────────────

export interface ModerationParams {
  input: string | string[];
  model?: string;
}

export interface ModerationCategoryScores {
  hate: number;
  "hate/threatening": number;
  harassment: number;
  "harassment/threatening": number;
  self_harm: number;
  "self_harm/intent": number;
  "self_harm/instructions": number;
  sexual: number;
  "sexual/minors": number;
  violence: number;
  "violence/graphic": number;
  illicit: number;
  "illicit/violent": number;
}

export interface ModerationCategories {
  hate: boolean;
  "hate/threatening": boolean;
  harassment: boolean;
  "harassment/threatening": boolean;
  self_harm: boolean;
  "self_harm/intent": boolean;
  "self_harm/instructions": boolean;
  sexual: boolean;
  "sexual/minors": boolean;
  violence: boolean;
  "violence/graphic": boolean;
  illicit: boolean;
  "illicit/violent": boolean;
}

export interface ModerationResult {
  flagged: boolean;
  categories: ModerationCategories;
  category_scores: ModerationCategoryScores;
}

export interface ModerationResponse {
  id: string;
  model: string;
  results: ModerationResult[];
}

// ─── Error class ──────────────────────────────────────────────────────────────

export class ArtificialGatewayError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = "ArtificialGatewayError";
    this.status = status;
  }
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

async function* streamChunks(body: ReadableStream<Uint8Array>): AsyncIterable<ChatCompletionChunk> {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split("\n");
    buffer = lines.pop() || "";
    for (const line of lines) {
      if (line.startsWith("data: ")) {
        const data = line.slice(6).trim();
        if (data === "[DONE]") return;
        try {
          yield JSON.parse(data) as ChatCompletionChunk;
        } catch { }
      }
    }
  }
}

function toFormData(body: Record<string, any>, files?: Record<string, File | Blob>): FormData {
  const fd = new FormData();
  for (const [key, value] of Object.entries(body)) {
    if (value !== undefined && value !== null) {
      fd.append(key, String(value));
    }
  }
  if (files) {
    for (const [key, file] of Object.entries(files)) {
      fd.append(key, file);
    }
  }
  return fd;
}

// ─── Main Client ──────────────────────────────────────────────────────────────

export class ArtificialGateway {
  apiKey: string;
  baseUrl: string;

  constructor(config: string, baseUrl?: string);
  constructor(config: { apiKey: string; baseUrl?: string });
  constructor(config: string | { apiKey: string; baseUrl?: string }, baseUrl?: string) {
    if (typeof config === "string") {
      if (!config) throw new ArtificialGatewayError("API key is required", 0);
      this.apiKey = config;
      this.baseUrl = (baseUrl || "https://api.artificialgateway.com").replace(/\/+$/, "");
    } else {
      if (!config.apiKey) throw new ArtificialGatewayError("API key is required", 0);
      this.apiKey = config.apiKey;
      this.baseUrl = (config.baseUrl || "https://api.artificialgateway.com").replace(/\/+$/, "");
    }
  }

  private async request(path: string, options: { method?: string; body?: unknown; headers?: Record<string, string> } = {}): Promise<Response> {
    const url = `${this.baseUrl}${path}`;
    const res = await fetch(url, {
      method: options.method || "GET",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${this.apiKey}`,
        ...options.headers,
      },
      body: options.body ? JSON.stringify(options.body) : undefined,
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new ArtificialGatewayError(
        (err as any)?.error?.message || `HTTP ${res.status}`,
        res.status,
      );
    }
    return res;
  }

  private async requestForm(path: string, body: Record<string, any>, files?: Record<string, File | Blob>): Promise<Response> {
    const url = `${this.baseUrl}${path}`;
    const fd = toFormData(body, files);
    const res = await fetch(url, {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${this.apiKey}`,
      },
      body: fd,
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new ArtificialGatewayError(
        (err as any)?.error?.message || `HTTP ${res.status}`,
        res.status,
      );
    }
    return res;
  }

  // ── Chat Completions ─────────────────────────────────────────────────────

  async createChatCompletion(
    params: ChatCompletionParams & { stream: true },
  ): Promise<AsyncIterable<ChatCompletionChunk>>;
  async createChatCompletion(
    params: ChatCompletionParams & { stream?: false },
  ): Promise<ChatCompletion>;
  async createChatCompletion(
    params: ChatCompletionParams,
  ): Promise<ChatCompletion | AsyncIterable<ChatCompletionChunk>>;
  async createChatCompletion(
    params: ChatCompletionParams,
  ): Promise<ChatCompletion | AsyncIterable<ChatCompletionChunk>> {
    const res = await this.request("/v1/chat/completions", {
      method: "POST",
      body: params,
    });
    if (params.stream) {
      const body = res.body;
      if (!body) throw new ArtificialGatewayError("No response body", 0);
      return streamChunks(body as ReadableStream<Uint8Array>);
    }
    return res.json() as Promise<ChatCompletion>;
  }

  // ── Flat chat shorthand ──────────────────────────────────────────────────

  async ask(model: string, content: string, params?: Partial<ChatCompletionParams>): Promise<ChatCompletion> {
    return this.createChatCompletion({
      model,
      messages: [{ role: "user", content }],
      ...params,
    }) as Promise<ChatCompletion>;
  }

  // ── Images ───────────────────────────────────────────────────────────────

  async createImageGeneration(params: ImageGenerateParams): Promise<ImagesResponse> {
    const res = await this.request("/v1/images/generations", {
      method: "POST",
      body: params,
    });
    return res.json() as Promise<ImagesResponse>;
  }

  async createImageEdit(params: ImageEditParams): Promise<ImagesResponse> {
    const { image, mask, ...body } = params;
    const files: Record<string, File | Blob> = { image };
    if (mask) files.mask = mask;
    const res = await this.requestForm("/v1/images/edits", body, files);
    return res.json() as Promise<ImagesResponse>;
  }

  async createImageVariation(params: ImageVariationParams): Promise<ImagesResponse> {
    const { image, ...body } = params;
    const res = await this.requestForm("/v1/images/variations", body, { image });
    return res.json() as Promise<ImagesResponse>;
  }

  // ── Audio ────────────────────────────────────────────────────────────────

  async createAudioTranscription(params: AudioTranscriptionParams): Promise<TranscriptionResponse> {
    const { file, ...body } = params;
    const res = await this.requestForm("/v1/audio/transcriptions", body, { file });
    return res.json() as Promise<TranscriptionResponse>;
  }

  async createAudioTranslation(params: AudioTranslationParams): Promise<TranslationResponse> {
    const { file, ...body } = params;
    const res = await this.requestForm("/v1/audio/translations", body, { file });
    return res.json() as Promise<TranslationResponse>;
  }

  async createAudioSpeech(params: AudioSpeechParams): Promise<Response> {
    return this.request("/v1/audio/speech", {
      method: "POST",
      body: params,
    });
  }

  // ── Embeddings ───────────────────────────────────────────────────────────

  async createEmbedding(params: EmbeddingParams): Promise<EmbeddingResponse> {
    const res = await this.request("/v1/embeddings", {
      method: "POST",
      body: params,
    });
    return res.json() as Promise<EmbeddingResponse>;
  }

  // ── Models ───────────────────────────────────────────────────────────────

  async listModels(): Promise<ModelInfo[]> {
    const res = await this.request("/v1/models");
    const data = (await res.json()) as ModelListResponse;
    return data.data;
  }

  // ── Files ────────────────────────────────────────────────────────────────

  async createFile(params: FileCreateParams): Promise<FileObject> {
    const { file, ...body } = params;
    const res = await this.requestForm("/v1/files", body, { file });
    return res.json() as Promise<FileObject>;
  }

  async listFiles(): Promise<FileObject[]> {
    const res = await this.request("/v1/files");
    const data = (await res.json()) as { data: FileObject[] };
    return data.data;
  }

  async retrieveFile(fileId: string): Promise<FileObject> {
    const res = await this.request(`/v1/files/${fileId}`);
    return res.json() as Promise<FileObject>;
  }

  async deleteFile(fileId: string): Promise<{ deleted: boolean; id: string }> {
    const res = await this.request(`/v1/files/${fileId}`, { method: "DELETE" });
    return res.json() as Promise<{ deleted: boolean; id: string }>;
  }

  async retrieveFileContent(fileId: string): Promise<Response> {
    return this.request(`/v1/files/${fileId}/content`);
  }

  // ── Moderations ──────────────────────────────────────────────────────────

  async createModeration(params: ModerationParams): Promise<ModerationResponse> {
    const res = await this.request("/v1/moderations", {
      method: "POST",
      body: params,
    });
    return res.json() as Promise<ModerationResponse>;
  }

  // ── Namespaced accessors ─────────────────────────────────────────────────

  readonly chat = {
    completions: {
      create: (
        params: ChatCompletionParams,
      ): Promise<ChatCompletion | AsyncIterable<ChatCompletionChunk>> =>
        this.createChatCompletion(params as any),
    },
  };

  readonly images = {
    generate: (params: ImageGenerateParams): Promise<ImagesResponse> =>
      this.createImageGeneration(params),
    edit: (params: ImageEditParams): Promise<ImagesResponse> =>
      this.createImageEdit(params),
    createVariation: (params: ImageVariationParams): Promise<ImagesResponse> =>
      this.createImageVariation(params),
  };

  readonly audio = {
    transcriptions: {
      create: (params: AudioTranscriptionParams): Promise<TranscriptionResponse> =>
        this.createAudioTranscription(params),
    },
    translations: {
      create: (params: AudioTranslationParams): Promise<TranslationResponse> =>
        this.createAudioTranslation(params),
    },
    speech: {
      create: (params: AudioSpeechParams): Promise<Response> =>
        this.createAudioSpeech(params),
    },
  };

  readonly embeddings = {
    create: (params: EmbeddingParams): Promise<EmbeddingResponse> =>
      this.createEmbedding(params),
  };

  readonly models = {
    list: (): Promise<ModelInfo[]> => this.listModels(),
  };

  readonly files = {
    create: (params: FileCreateParams): Promise<FileObject> =>
      this.createFile(params),
    list: (): Promise<FileObject[]> => this.listFiles(),
    retrieve: (fileId: string): Promise<FileObject> =>
      this.retrieveFile(fileId),
    del: (fileId: string): Promise<{ deleted: boolean; id: string }> =>
      this.deleteFile(fileId),
    retrieveContent: (fileId: string): Promise<Response> =>
      this.retrieveFileContent(fileId),
  };

  readonly moderations = {
    create: (params: ModerationParams): Promise<ModerationResponse> =>
      this.createModeration(params),
  };
}
