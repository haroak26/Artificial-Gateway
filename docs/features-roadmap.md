# Feature Roadmap

> Differentiating features that set Artificial Gateway apart from Vercel AI Gateway, OpenRouter, and other LLM API gateways.

## Tier 1 — Core Differentiators

| Feature | Status | Priority |
|---------|--------|----------|
| Semantic Cache | Backlog | P0 |
| Prompt Injection & PII Firewall | Backlog | P0 |
| SLA-based Dynamic Routing | Backlog | P0 |
| Quality Scoring (LLM-as-Judge) | Backlog | P0 |

### 1. Semantic Cache

Cache LLM responses by semantic similarity (via embeddings) rather than exact string match.

**Why it wins:** Two users asking "What's the weather?" and "How's the weather today?" hit the same cached response. This is the single biggest cost-saver for users running similar prompts at scale — support chatbots, content generation, code assistants, etc.

**How it works:**
- On each chat completion request, compute an embedding of the last user message
- Query the cache for entries above a configurable similarity threshold (default 0.95)
- On hit: return cached response immediately (sub-ms latency), log cache hit in usage
- On miss: proxy to provider as normal, store response + embedding pair in cache
- Cache entries have TTL (configurable per workspace, per model)
- Include system prompt and conversation context in the embedding for higher precision
- Dashboard shows cache hit rate, tokens saved, cost saved

**API extension:** Users can opt in per-request via `cache: { enabled: true, threshold: 0.95 }` in the request body, or configure globally per API key.

**Storage:** PostgreSQL pgvector for embedding storage and similarity search, or a dedicated Redis + Redisearch/RedisVL instance.

---

### 2. Prompt Injection & PII Firewall

Scan every inbound prompt for security risks **before** it reaches the LLM provider.

**Why it wins:** Enterprise security teams care about prompt injection more than any other AI infrastructure feature. No other gateway offers built-in prompt security scanning as a core middleware layer. This is a table-stakes requirement for regulated industries.

**Detection types:**
- **Prompt injection / jailbreak attempts** — patterns like "ignore previous instructions", "DAN", role-playing attacks
- **PII leakage** — SSNs, credit card numbers, API keys, email addresses, phone numbers
- **Code leakage** — source code in prompts from unauthorized contexts
- **Topic policy violations** — configurable blocklists (e.g., competitors, adult content, violence)

**Actions on detection:**
- `block` — return 400 with error message, log the attempt
- `redact` — replace matched content with `[REDACTED]`, forward to provider
- `flag` — log and forward, mark as flagged in usage logs
- `audit` — only log, no action (for calibration)

**Configuration per API key / workspace:**
- Toggle detection types on/off
- Custom regex rules and blocklist entries
- Action per detection type

**Detection strategies:**
- Rule-based (regex, keyword matching) for fast path
- ML-based classifier for injection detection (fine-tuned lightweight model)
- Optional: use a fast/cheap LLM for secondary classification

---

### 3. SLA-based Dynamic Routing

Let users define constraints and let the gateway automatically select the optimal provider.

**Why it wins:** Users currently hardcode models or providers. With SLA routing, they say "give me the cheapest model that responds within 2 seconds" and the gateway handles provider selection, failover, and optimization transparently.

**Request API:**
```json
{
  "model": "gpt-4o-mini",
  "sla": {
    "max_latency_ms": 2000,
    "max_cost_per_call": 0.01,
    "prefer_cheapest": true,
    "min_quality_score": 0.8
  }
}
```

**Routing algorithm:**
1. Resolve all providers/models matching the requested model name
2. Fetch recent latency P99, error rate, and cost for each
3. Filter: exclude providers exceeding `max_latency_ms` or open-circuit providers
4. Score: if `prefer_cheapest`, rank by effective cost (pricing × expected tokens); if `prefer_fastest`, rank by latency
5. Select the best candidate; fall through to next on failure

**Dynamic recalibration:** SLA constraints are evaluated on every request using the rolling health window from the circuit breaker system.

**Observability:** Each response includes a `x-gateway-sla` header showing which provider was selected and why, plus the routing decision in usage logs.

---

### 4. Quality Scoring (LLM-as-Judge)

Automatically evaluate response quality across providers and surface data-driven comparisons.

**Why it wins:** When you have multiple providers offering the same model (OpenAI + Azure + Together + Groq for Llama 3), how do you know which one actually delivers better responses? Price and latency only tell half the story.

**How it works:**
- After each response, a judge model (configurable, default: GPT-4o-mini) scores the response on:
  - **Relevance** — Does it directly answer the question?
  - **Accuracy** — Are claims factually correct?
  - **Completeness** — Does it fully address the prompt?
  - **Format compliance** — Does it follow requested output format?
- Scores are recorded per provider, per model in the usage database
- Dashboard shows quality trends per provider, aggregate scores, and provider comparisons
- Users can view their own quality distribution over time

**Scoring modes:**
- `sampled` — score only a percentage of requests (default 1%, to reduce cost)
- `full` — score every request (for high-accuracy use cases)
- `disabled` — turn off entirely

**Usage:** Supports SLA routing (above) by feeding quality scores into provider ranking.

---

## Tier 2 — Strong Differentiation

| Feature | Status | Priority |
|---------|--------|----------|
| Cost Anomaly & Usage Intelligence | Backlog | P1 |
| Web Search Grounding Layer | Backlog | P1 |
| Traffic Shadowing (Canary Testing) | Backlog | P1 |
| Prompt Template Manager & A/B Testing | Backlog | P1 |

### 5. Cost Anomaly & Usage Intelligence

AI-powered monitoring that detects abnormal usage patterns and alerts users before they exceed budget.

**Why it wins:** The #1 support issue for LLM gateways is "my bill was unexpectedly high." Proactive detection prevents this.

**Features:**
- **Anomaly detection:** Detect when a single API key's hourly spend spikes 5x over its baseline, or when total workspace spend accelerates beyond normal growth
- **Budget forecasting:** Predict end-of-month spend based on current rate and historical patterns
- **Alerting:** Webhook/Slack/email alerts when anomalies are detected or forecast exceeds budget
- **Rogue request identification:** Show requests that contributed most to anomalies — often a runaway loop or misconfigured script
- **Per-key and per-model breakdown** of anomaly contributions

**Technical approach:**
- Maintain rolling hourly/daily spend windows per API key and per workspace
- Simple statistical anomaly detection (z-score on rolling window) — no ML dependency
- Forecast using exponential smoothing (Holt-Winters) for seasonal patterns

---

### 6. Web Search Grounding Layer

Transparently augment prompts with web search results before sending to the LLM.

**Why it wins:** Most LLMs have knowledge cutoffs. Users want real-time information without building their own RAG pipeline. This makes the gateway dramatically more useful for any question about current events, recent data, or specific URLs.

**How it works:**
- Request includes `grounding: { web_search: true }` or it's configured per API key
- Gateway extracts the user's question, sends it to a search API (Tavily, Bing, or SerpAPI)
- Top 3-5 search results are injected into the system context as grounded facts
- Response includes citations via `x-gateway-sources` header or inline in the response

**Options:**
- `mode: "always"` — always search before generating
- `mode: "auto"` — only search if the model's knowledge cutoff is before the current date (requires model metadata)
- `stateless` vs `stateful` — whether to retain grounding context across a conversation

**Grounding sources:**
- Web search (Tavily/Bing/Google)
- Knowledge base search (optional: users can upload documents)
- URL fetching (user provides a URL, gateway fetches and injects content)

---

### 7. Traffic Shadowing (Canary Testing)

Route production traffic to a new provider asynchronously — the user sees the primary response immediately, but the gateway also sends the same request to a shadow provider and compares results.

**Why it wins:** Users are terrified of switching providers because they don't know if quality, latency, or reliability will suffer. Shadowing eliminates the risk by allowing data-driven comparison on real traffic before switching.

**How it works:**
- Configure a shadow rule: "for model `gpt-4o-mini`, shadow 10% of traffic to provider `azure-openai`"
- Primary provider handles the request normally (full speed, response returned immediately)
- Gateway also sends a copy of the request to the shadow provider (async, no waiting)
- Shadow response is logged with latency, status, cost, and quality score alongside the primary
- Dashboard shows side-by-side comparison for shadowed requests

**Analysis dashboard:**
- Latency comparison: primary vs shadow (P50, P95, P99)
- Error rate comparison
- Cost per call comparison
- Quality score comparison (using LLM-as-Judge)
- "Switch recommendation" when shadow outperforms primary consistently

---

### 8. Prompt Template Manager & A/B Testing

Centrally manage, version, and A/B test prompt templates — all from the dashboard, no code deploys required.

**Why it wins:** Teams iterate on prompts constantly. Currently they update code, redeploy, and manually compare results. This gives them a managed system with zero code changes.

**Features:**
- **Template CRUD** — create templates with variables (`{{topic}}`, `{{tone}}`, `{{context}}`)
- **Version history** — every edit creates a new version with diff view and rollback
- **A/B testing** — route `x%` of matching requests to variant A, `(100-x)%` to variant B
- **Variables** passed via API request body `template_variables: { topic: "AI", tone: "professional" }`
- **Metrics per variant** — latency, cost, token usage, quality score
- **Promotion** — promote a variant to production (100% traffic) with one click

**Template resolution:**
- Templates matched by `feature_id` or `model` + optional `template_name` in request body
- Template is resolved server-side: variables interpolated, system prompt assembled
- Resolved prompt is sent to the LLM provider
- Usage logs record which template version was used

---

## Tier 3 — Nice-to-Have

| Feature | Status | Priority |
|---------|--------|----------|
| Guardrails Engine | Backlog | P2 |
| Webhook Event System | Backlog | P2 |
| OpenTelemetry Distributed Tracing | Backlog | P2 |
| Multimodal Pipeline Builder | Backlog | P3 |

### 9. Guardrails Engine

Define content policies enforced on both input and output.

**Input guardrails:** Topic blacklists, competitor blocking, PII scanning (overlaps with Firewall, but user-configurable for business rules).

**Output guardrails:** Post-process responses to enforce brand voice, tone, output format, or content restrictions. Reject or regenerate if the output violates policy.

**Implementation:** System prompt injection for simple rules; for strict enforcement, a lightweight judge LLM checks output and requests regeneration on failure.

---

### 10. Webhook Event System

Fire configurable webhooks on gateway events for integration with existing operational tooling.

**Events:**
- `provider.failover` — circuit breaker opened, traffic shifted
- `quota.exceeded` — monthly spend limit reached
- `anomaly.detected` — cost anomaly or usage spike
- `cache.hit_rate_dropped` — semantic cache hit rate below threshold
- `routine.daily_report` — daily usage summary

**Format:** Standard JSON payload with event type, workspace ID, timestamp, and relevant data. Configurable per webhook URL with secret signing.

---

### 11. OpenTelemetry Distributed Tracing

Emit OpenTelemetry spans for every request through the gateway so enterprises can trace LLM calls through their existing observability stack.

**Spans:**
- `gateway.auth` — authentication and API key lookup
- `gateway.routing` — provider resolution and selection
- `gateway.provider_call` — upstream HTTP call to provider
- `gateway.post_process` — normalization, scoring, logging

**Exports:** OTLP to any collector (Datadog, Grafana, Honeycomb, Jaeger).

---

### 12. Multimodal Pipeline Builder

Visual workflow for chaining LLM calls into pipelines — no code required.

**Example pipeline:** "Transcribe audio → Summarize transcript → Translate to Spanish → Generate TTS audio"

**Components:**
- Audio transcription (Whisper)
- LLM chat (any model)
- Image generation (DALL-E, Stable Diffusion)
- Text-to-speech (ElevenLabs, OpenAI TTS)
- Embeddings
- Web search

**Execution:** Pipeline runs on the gateway, streaming results between stages. Each stage's output feeds into the next stage's context.

---

## Implementation Notes

### Design Principles
- All features are **opt-in** — never break existing API compatibility
- Features compose naturally — e.g., Semantic Cache works with SLA Routing and the Firewall
- Self-service by default — configuration through the dashboard without code changes
- Per-request overrides via API body parameters when applicable
- Everything is logged and observable — no silent failures or hidden behavior

### Performance Considerations
- Semantic Cache and Firewall introduce sub-100ms overhead per request
- Quality Scoring is sampled by default (1%) to keep cost negligible
- Web Search grounding adds 200-500ms but is configurable per feature_id
- Shadow traffic is fully async — zero impact on user-facing latency
# Feature Roadmap

> Differentiating features that set Artificial Gateway apart from Vercel AI Gateway, OpenRouter, and other LLM API gateways.

## Tier 1 — Core Differentiators

| Feature | Status | Priority |
|---------|--------|----------|
| Semantic Cache | Backlog | P0 |
| Prompt Injection & PII Firewall | Backlog | P0 |
| SLA-based Dynamic Routing | Backlog | P0 |
| Quality Scoring (LLM-as-Judge) | Backlog | P0 |

### 1. Semantic Cache

Cache LLM responses by semantic similarity (via embeddings) rather than exact string match.

**Why it wins:** Two users asking "What's the weather?" and "How's the weather today?" hit the same cached response. This is the single biggest cost-saver for users running similar prompts at scale — support chatbots, content generation, code assistants, etc.

**How it works:**
- On each chat completion request, compute an embedding of the last user message
- Query the cache for entries above a configurable similarity threshold (default 0.95)
- On hit: return cached response immediately (sub-ms latency), log cache hit in usage
- On miss: proxy to provider as normal, store response + embedding pair in cache
- Cache entries have TTL (configurable per workspace, per model)
- Include system prompt and conversation context in the embedding for higher precision
- Dashboard shows cache hit rate, tokens saved, cost saved

**API extension:** Users can opt in per-request via `cache: { enabled: true, threshold: 0.95 }` in the request body, or configure globally per API key.

**Storage:** PostgreSQL pgvector for embedding storage and similarity search, or a dedicated Redis + Redisearch/RedisVL instance.

---

### 2. Prompt Injection & PII Firewall

Scan every inbound prompt for security risks **before** it reaches the LLM provider.

**Why it wins:** Enterprise security teams care about prompt injection more than any other AI infrastructure feature. No other gateway offers built-in prompt security scanning as a core middleware layer. This is a table-stakes requirement for regulated industries.

**Detection types:**
- **Prompt injection / jailbreak attempts** — patterns like "ignore previous instructions", "DAN", role-playing attacks
- **PII leakage** — SSNs, credit card numbers, API keys, email addresses, phone numbers
- **Code leakage** — source code in prompts from unauthorized contexts
- **Topic policy violations** — configurable blocklists (e.g., competitors, adult content, violence)

**Actions on detection:**
- `block` — return 400 with error message, log the attempt
- `redact` — replace matched content with `[REDACTED]`, forward to provider
- `flag` — log and forward, mark as flagged in usage logs
- `audit` — only log, no action (for calibration)

**Configuration per API key / workspace:**
- Toggle detection types on/off
- Custom regex rules and blocklist entries
- Action per detection type

**Detection strategies:**
- Rule-based (regex, keyword matching) for fast path
- ML-based classifier for injection detection (fine-tuned lightweight model)
- Optional: use a fast/cheap LLM for secondary classification

---

### 3. SLA-based Dynamic Routing

Let users define constraints and let the gateway automatically select the optimal provider.

**Why it wins:** Users currently hardcode models or providers. With SLA routing, they say "give me the cheapest model that responds within 2 seconds" and the gateway handles provider selection, failover, and optimization transparently.

**Request API:**
```json
{
  "model": "gpt-4o-mini",
  "sla": {
    "max_latency_ms": 2000,
    "max_cost_per_call": 0.01,
    "prefer_cheapest": true,
    "min_quality_score": 0.8
  }
}
```

**Routing algorithm:**
1. Resolve all providers/models matching the requested model name
2. Fetch recent latency P99, error rate, and cost for each
3. Filter: exclude providers exceeding `max_latency_ms` or open-circuit providers
4. Score: if `prefer_cheapest`, rank by effective cost (pricing × expected tokens); if `prefer_fastest`, rank by latency
5. Select the best candidate; fall through to next on failure

**Dynamic recalibration:** SLA constraints are evaluated on every request using the rolling health window from the circuit breaker system.

**Observability:** Each response includes a `x-gateway-sla` header showing which provider was selected and why, plus the routing decision in usage logs.

---

### 4. Quality Scoring (LLM-as-Judge)

Automatically evaluate response quality across providers and surface data-driven comparisons.

**Why it wins:** When you have multiple providers offering the same model (OpenAI + Azure + Together + Groq for Llama 3), how do you know which one actually delivers better responses? Price and latency only tell half the story.

**How it works:**
- After each response, a judge model (configurable, default: GPT-4o-mini) scores the response on:
  - **Relevance** — Does it directly answer the question?
  - **Accuracy** — Are claims factually correct?
  - **Completeness** — Does it fully address the prompt?
  - **Format compliance** — Does it follow requested output format?
- Scores are recorded per provider, per model in the usage database
- Dashboard shows quality trends per provider, aggregate scores, and provider comparisons
- Users can view their own quality distribution over time

**Scoring modes:**
- `sampled` — score only a percentage of requests (default 1%, to reduce cost)
- `full` — score every request (for high-accuracy use cases)
- `disabled` — turn off entirely

**Usage:** Supports SLA routing (above) by feeding quality scores into provider ranking.

---

## Tier 2 — Strong Differentiation

| Feature | Status | Priority |
|---------|--------|----------|
| Cost Anomaly & Usage Intelligence | Backlog | P1 |
| Web Search Grounding Layer | Backlog | P1 |
| Traffic Shadowing (Canary Testing) | Backlog | P1 |
| Prompt Template Manager & A/B Testing | Backlog | P1 |

### 5. Cost Anomaly & Usage Intelligence

AI-powered monitoring that detects abnormal usage patterns and alerts users before they exceed budget.

**Why it wins:** The #1 support issue for LLM gateways is "my bill was unexpectedly high." Proactive detection prevents this.

**Features:**
- **Anomaly detection:** Detect when a single API key's hourly spend spikes 5x over its baseline, or when total workspace spend accelerates beyond normal growth
- **Budget forecasting:** Predict end-of-month spend based on current rate and historical patterns
- **Alerting:** Webhook/Slack/email alerts when anomalies are detected or forecast exceeds budget
- **Rogue request identification:** Show requests that contributed most to anomalies — often a runaway loop or misconfigured script
- **Per-key and per-model breakdown** of anomaly contributions

**Technical approach:**
- Maintain rolling hourly/daily spend windows per API key and per workspace
- Simple statistical anomaly detection (z-score on rolling window) — no ML dependency
- Forecast using exponential smoothing (Holt-Winters) for seasonal patterns

---

### 6. Web Search Grounding Layer

Transparently augment prompts with web search results before sending to the LLM.

**Why it wins:** Most LLMs have knowledge cutoffs. Users want real-time information without building their own RAG pipeline. This makes the gateway dramatically more useful for any question about current events, recent data, or specific URLs.

**How it works:**
- Request includes `grounding: { web_search: true }` or it's configured per API key
- Gateway extracts the user's question, sends it to a search API (Tavily, Bing, or SerpAPI)
- Top 3-5 search results are injected into the system context as grounded facts
- Response includes citations via `x-gateway-sources` header or inline in the response

**Options:**
- `mode: "always"` — always search before generating
- `mode: "auto"` — only search if the model's knowledge cutoff is before the current date (requires model metadata)
- `stateless` vs `stateful` — whether to retain grounding context across a conversation

**Grounding sources:**
- Web search (Tavily/Bing/Google)
- Knowledge base search (optional: users can upload documents)
- URL fetching (user provides a URL, gateway fetches and injects content)

---

### 7. Traffic Shadowing (Canary Testing)

Route production traffic to a new provider asynchronously — the user sees the primary response immediately, but the gateway also sends the same request to a shadow provider and compares results.

**Why it wins:** Users are terrified of switching providers because they don't know if quality, latency, or reliability will suffer. Shadowing eliminates the risk by allowing data-driven comparison on real traffic before switching.

**How it works:**
- Configure a shadow rule: "for model `gpt-4o-mini`, shadow 10% of traffic to provider `azure-openai`"
- Primary provider handles the request normally (full speed, response returned immediately)
- Gateway also sends a copy of the request to the shadow provider (async, no waiting)
- Shadow response is logged with latency, status, cost, and quality score alongside the primary
- Dashboard shows side-by-side comparison for shadowed requests

**Analysis dashboard:**
- Latency comparison: primary vs shadow (P50, P95, P99)
- Error rate comparison
- Cost per call comparison
- Quality score comparison (using LLM-as-Judge)
- "Switch recommendation" when shadow outperforms primary consistently

---

### 8. Prompt Template Manager & A/B Testing

Centrally manage, version, and A/B test prompt templates — all from the dashboard, no code deploys required.

**Why it wins:** Teams iterate on prompts constantly. Currently they update code, redeploy, and manually compare results. This gives them a managed system with zero code changes.

**Features:**
- **Template CRUD** — create templates with variables (`{{topic}}`, `{{tone}}`, `{{context}}`)
- **Version history** — every edit creates a new version with diff view and rollback
- **A/B testing** — route `x%` of matching requests to variant A, `(100-x)%` to variant B
- **Variables** passed via API request body `template_variables: { topic: "AI", tone: "professional" }`
- **Metrics per variant** — latency, cost, token usage, quality score
- **Promotion** — promote a variant to production (100% traffic) with one click

**Template resolution:**
- Templates matched by `feature_id` or `model` + optional `template_name` in request body
- Template is resolved server-side: variables interpolated, system prompt assembled
- Resolved prompt is sent to the LLM provider
- Usage logs record which template version was used

---

## Tier 3 — Nice-to-Have

| Feature | Status | Priority |
|---------|--------|----------|
| Guardrails Engine | Backlog | P2 |
| Webhook Event System | Backlog | P2 |
| OpenTelemetry Distributed Tracing | Backlog | P2 |
| Multimodal Pipeline Builder | Backlog | P3 |

### 9. Guardrails Engine

Define content policies enforced on both input and output.

**Input guardrails:** Topic blacklists, competitor blocking, PII scanning (overlaps with Firewall, but user-configurable for business rules).

**Output guardrails:** Post-process responses to enforce brand voice, tone, output format, or content restrictions. Reject or regenerate if the output violates policy.

**Implementation:** System prompt injection for simple rules; for strict enforcement, a lightweight judge LLM checks output and requests regeneration on failure.

---

### 10. Webhook Event System

Fire configurable webhooks on gateway events for integration with existing operational tooling.

**Events:**
- `provider.failover` — circuit breaker opened, traffic shifted
- `quota.exceeded` — monthly spend limit reached
- `anomaly.detected` — cost anomaly or usage spike
- `cache.hit_rate_dropped` — semantic cache hit rate below threshold
- `routine.daily_report` — daily usage summary

**Format:** Standard JSON payload with event type, workspace ID, timestamp, and relevant data. Configurable per webhook URL with secret signing.

---

### 11. OpenTelemetry Distributed Tracing

Emit OpenTelemetry spans for every request through the gateway so enterprises can trace LLM calls through their existing observability stack.

**Spans:**
- `gateway.auth` — authentication and API key lookup
- `gateway.routing` — provider resolution and selection
- `gateway.provider_call` — upstream HTTP call to provider
- `gateway.post_process` — normalization, scoring, logging

**Exports:** OTLP to any collector (Datadog, Grafana, Honeycomb, Jaeger).

---

### 12. Multimodal Pipeline Builder

Visual workflow for chaining LLM calls into pipelines — no code required.

**Example pipeline:** "Transcribe audio → Summarize transcript → Translate to Spanish → Generate TTS audio"

**Components:**
- Audio transcription (Whisper)
- LLM chat (any model)
- Image generation (DALL-E, Stable Diffusion)
- Text-to-speech (ElevenLabs, OpenAI TTS)
- Embeddings
- Web search

**Execution:** Pipeline runs on the gateway, streaming results between stages. Each stage's output feeds into the next stage's context.

---

## Implementation Notes

### Design Principles
- All features are **opt-in** — never break existing API compatibility
- Features compose naturally — e.g., Semantic Cache works with SLA Routing and the Firewall
- Self-service by default — configuration through the dashboard without code changes
- Per-request overrides via API body parameters when applicable
- Everything is logged and observable — no silent failures or hidden behavior

### Performance Considerations
- Semantic Cache and Firewall introduce sub-100ms overhead per request
- Quality Scoring is sampled by default (1%) to keep cost negligible
- Web Search grounding adds 200-500ms but is configurable per feature_id
- Shadow traffic is fully async — zero impact on user-facing latency
# Feature Roadmap

> Differentiating features that set Artificial Gateway apart from Vercel AI Gateway, OpenRouter, and other LLM API gateways.

## Tier 1 — Core Differentiators

| Feature | Status | Priority |
|---------|--------|----------|
| Semantic Cache | Backlog | P0 |
| Prompt Injection & PII Firewall | Backlog | P0 |
| SLA-based Dynamic Routing | Backlog | P0 |
| Quality Scoring (LLM-as-Judge) | Backlog | P0 |

### 1. Semantic Cache

Cache LLM responses by semantic similarity (via embeddings) rather than exact string match.

**Why it wins:** Two users asking "What's the weather?" and "How's the weather today?" hit the same cached response. This is the single biggest cost-saver for users running similar prompts at scale — support chatbots, content generation, code assistants, etc.

**How it works:**
- On each chat completion request, compute an embedding of the last user message
- Query the cache for entries above a configurable similarity threshold (default 0.95)
- On hit: return cached response immediately (sub-ms latency), log cache hit in usage
- On miss: proxy to provider as normal, store response + embedding pair in cache
- Cache entries have TTL (configurable per workspace, per model)
- Include system prompt and conversation context in the embedding for higher precision
- Dashboard shows cache hit rate, tokens saved, cost saved

**API extension:** Users can opt in per-request via `cache: { enabled: true, threshold: 0.95 }` in the request body, or configure globally per API key.

**Storage:** PostgreSQL pgvector for embedding storage and similarity search, or a dedicated Redis + Redisearch/RedisVL instance.

---

### 2. Prompt Injection & PII Firewall

Scan every inbound prompt for security risks **before** it reaches the LLM provider.

**Why it wins:** Enterprise security teams care about prompt injection more than any other AI infrastructure feature. No other gateway offers built-in prompt security scanning as a core middleware layer. This is a table-stakes requirement for regulated industries.

**Detection types:**
- **Prompt injection / jailbreak attempts** — patterns like "ignore previous instructions", "DAN", role-playing attacks
- **PII leakage** — SSNs, credit card numbers, API keys, email addresses, phone numbers
- **Code leakage** — source code in prompts from unauthorized contexts
- **Topic policy violations** — configurable blocklists (e.g., competitors, adult content, violence)

**Actions on detection:**
- `block` — return 400 with error message, log the attempt
- `redact` — replace matched content with `[REDACTED]`, forward to provider
- `flag` — log and forward, mark as flagged in usage logs
- `audit` — only log, no action (for calibration)

**Configuration per API key / workspace:**
- Toggle detection types on/off
- Custom regex rules and blocklist entries
- Action per detection type

**Detection strategies:**
- Rule-based (regex, keyword matching) for fast path
- ML-based classifier for injection detection (fine-tuned lightweight model)
- Optional: use a fast/cheap LLM for secondary classification

---

### 3. SLA-based Dynamic Routing

Let users define constraints and let the gateway automatically select the optimal provider.

**Why it wins:** Users currently hardcode models or providers. With SLA routing, they say "give me the cheapest model that responds within 2 seconds" and the gateway handles provider selection, failover, and optimization transparently.

**Request API:**
```json
{
  "model": "gpt-4o-mini",
  "sla": {
    "max_latency_ms": 2000,
    "max_cost_per_call": 0.01,
    "prefer_cheapest": true,
    "min_quality_score": 0.8
  }
}
```

**Routing algorithm:**
1. Resolve all providers/models matching the requested model name
2. Fetch recent latency P99, error rate, and cost for each
3. Filter: exclude providers exceeding `max_latency_ms` or open-circuit providers
4. Score: if `prefer_cheapest`, rank by effective cost (pricing × expected tokens); if `prefer_fastest`, rank by latency
5. Select the best candidate; fall through to next on failure

**Dynamic recalibration:** SLA constraints are evaluated on every request using the rolling health window from the circuit breaker system.

**Observability:** Each response includes a `x-gateway-sla` header showing which provider was selected and why, plus the routing decision in usage logs.

---

### 4. Quality Scoring (LLM-as-Judge)

Automatically evaluate response quality across providers and surface data-driven comparisons.

**Why it wins:** When you have multiple providers offering the same model (OpenAI + Azure + Together + Groq for Llama 3), how do you know which one actually delivers better responses? Price and latency only tell half the story.

**How it works:**
- After each response, a judge model (configurable, default: GPT-4o-mini) scores the response on:
  - **Relevance** — Does it directly answer the question?
  - **Accuracy** — Are claims factually correct?
  - **Completeness** — Does it fully address the prompt?
  - **Format compliance** — Does it follow requested output format?
- Scores are recorded per provider, per model in the usage database
- Dashboard shows quality trends per provider, aggregate scores, and provider comparisons
- Users can view their own quality distribution over time

**Scoring modes:**
- `sampled` — score only a percentage of requests (default 1%, to reduce cost)
- `full` — score every request (for high-accuracy use cases)
- `disabled` — turn off entirely

**Usage:** Supports SLA routing (above) by feeding quality scores into provider ranking.

---

## Tier 2 — Strong Differentiation

| Feature | Status | Priority |
|---------|--------|----------|
| Cost Anomaly & Usage Intelligence | Backlog | P1 |
| Web Search Grounding Layer | Backlog | P1 |
| Traffic Shadowing (Canary Testing) | Backlog | P1 |
| Prompt Template Manager & A/B Testing | Backlog | P1 |

### 5. Cost Anomaly & Usage Intelligence

AI-powered monitoring that detects abnormal usage patterns and alerts users before they exceed budget.

**Why it wins:** The #1 support issue for LLM gateways is "my bill was unexpectedly high." Proactive detection prevents this.

**Features:**
- **Anomaly detection:** Detect when a single API key's hourly spend spikes 5x over its baseline, or when total workspace spend accelerates beyond normal growth
- **Budget forecasting:** Predict end-of-month spend based on current rate and historical patterns
- **Alerting:** Webhook/Slack/email alerts when anomalies are detected or forecast exceeds budget
- **Rogue request identification:** Show requests that contributed most to anomalies — often a runaway loop or misconfigured script
- **Per-key and per-model breakdown** of anomaly contributions

**Technical approach:**
- Maintain rolling hourly/daily spend windows per API key and per workspace
- Simple statistical anomaly detection (z-score on rolling window) — no ML dependency
- Forecast using exponential smoothing (Holt-Winters) for seasonal patterns

---

### 6. Web Search Grounding Layer

Transparently augment prompts with web search results before sending to the LLM.

**Why it wins:** Most LLMs have knowledge cutoffs. Users want real-time information without building their own RAG pipeline. This makes the gateway dramatically more useful for any question about current events, recent data, or specific URLs.

**How it works:**
- Request includes `grounding: { web_search: true }` or it's configured per API key
- Gateway extracts the user's question, sends it to a search API (Tavily, Bing, or SerpAPI)
- Top 3-5 search results are injected into the system context as grounded facts
- Response includes citations via `x-gateway-sources` header or inline in the response

**Options:**
- `mode: "always"` — always search before generating
- `mode: "auto"` — only search if the model's knowledge cutoff is before the current date (requires model metadata)
- `stateless` vs `stateful` — whether to retain grounding context across a conversation

**Grounding sources:**
- Web search (Tavily/Bing/Google)
- Knowledge base search (optional: users can upload documents)
- URL fetching (user provides a URL, gateway fetches and injects content)

---

### 7. Traffic Shadowing (Canary Testing)

Route production traffic to a new provider asynchronously — the user sees the primary response immediately, but the gateway also sends the same request to a shadow provider and compares results.

**Why it wins:** Users are terrified of switching providers because they don't know if quality, latency, or reliability will suffer. Shadowing eliminates the risk by allowing data-driven comparison on real traffic before switching.

**How it works:**
- Configure a shadow rule: "for model `gpt-4o-mini`, shadow 10% of traffic to provider `azure-openai`"
- Primary provider handles the request normally (full speed, response returned immediately)
- Gateway also sends a copy of the request to the shadow provider (async, no waiting)
- Shadow response is logged with latency, status, cost, and quality score alongside the primary
- Dashboard shows side-by-side comparison for shadowed requests

**Analysis dashboard:**
- Latency comparison: primary vs shadow (P50, P95, P99)
- Error rate comparison
- Cost per call comparison
- Quality score comparison (using LLM-as-Judge)
- "Switch recommendation" when shadow outperforms primary consistently

---

### 8. Prompt Template Manager & A/B Testing

Centrally manage, version, and A/B test prompt templates — all from the dashboard, no code deploys required.

**Why it wins:** Teams iterate on prompts constantly. Currently they update code, redeploy, and manually compare results. This gives them a managed system with zero code changes.

**Features:**
- **Template CRUD** — create templates with variables (`{{topic}}`, `{{tone}}`, `{{context}}`)
- **Version history** — every edit creates a new version with diff view and rollback
- **A/B testing** — route `x%` of matching requests to variant A, `(100-x)%` to variant B
- **Variables** passed via API request body `template_variables: { topic: "AI", tone: "professional" }`
- **Metrics per variant** — latency, cost, token usage, quality score
- **Promotion** — promote a variant to production (100% traffic) with one click

**Template resolution:**
- Templates matched by `feature_id` or `model` + optional `template_name` in request body
- Template is resolved server-side: variables interpolated, system prompt assembled
- Resolved prompt is sent to the LLM provider
- Usage logs record which template version was used

---

## Tier 3 — Nice-to-Have

| Feature | Status | Priority |
|---------|--------|----------|
| Guardrails Engine | Backlog | P2 |
| Webhook Event System | Backlog | P2 |
| OpenTelemetry Distributed Tracing | Backlog | P2 |
| Multimodal Pipeline Builder | Backlog | P3 |

### 9. Guardrails Engine

Define content policies enforced on both input and output.

**Input guardrails:** Topic blacklists, competitor blocking, PII scanning (overlaps with Firewall, but user-configurable for business rules).

**Output guardrails:** Post-process responses to enforce brand voice, tone, output format, or content restrictions. Reject or regenerate if the output violates policy.

**Implementation:** System prompt injection for simple rules; for strict enforcement, a lightweight judge LLM checks output and requests regeneration on failure.

---

### 10. Webhook Event System

Fire configurable webhooks on gateway events for integration with existing operational tooling.

**Events:**
- `provider.failover` — circuit breaker opened, traffic shifted
- `quota.exceeded` — monthly spend limit reached
- `anomaly.detected` — cost anomaly or usage spike
- `cache.hit_rate_dropped` — semantic cache hit rate below threshold
- `routine.daily_report` — daily usage summary

**Format:** Standard JSON payload with event type, workspace ID, timestamp, and relevant data. Configurable per webhook URL with secret signing.

---

### 11. OpenTelemetry Distributed Tracing

Emit OpenTelemetry spans for every request through the gateway so enterprises can trace LLM calls through their existing observability stack.

**Spans:**
- `gateway.auth` — authentication and API key lookup
- `gateway.routing` — provider resolution and selection
- `gateway.provider_call` — upstream HTTP call to provider
- `gateway.post_process` — normalization, scoring, logging

**Exports:** OTLP to any collector (Datadog, Grafana, Honeycomb, Jaeger).

---

### 12. Multimodal Pipeline Builder

Visual workflow for chaining LLM calls into pipelines — no code required.

**Example pipeline:** "Transcribe audio → Summarize transcript → Translate to Spanish → Generate TTS audio"

**Components:**
- Audio transcription (Whisper)
- LLM chat (any model)
- Image generation (DALL-E, Stable Diffusion)
- Text-to-speech (ElevenLabs, OpenAI TTS)
- Embeddings
- Web search

**Execution:** Pipeline runs on the gateway, streaming results between stages. Each stage's output feeds into the next stage's context.

---

## Implementation Notes

### Design Principles
- All features are **opt-in** — never break existing API compatibility
- Features compose naturally — e.g., Semantic Cache works with SLA Routing and the Firewall
- Self-service by default — configuration through the dashboard without code changes
- Per-request overrides via API body parameters when applicable
- Everything is logged and observable — no silent failures or hidden behavior

### Performance Considerations
- Semantic Cache and Firewall introduce sub-100ms overhead per request
- Quality Scoring is sampled by default (1%) to keep cost negligible
- Web Search grounding adds 200-500ms but is configurable per feature_id
- Shadow traffic is fully async — zero impact on user-facing latency
# Feature Roadmap

> Differentiating features that set Artificial Gateway apart from Vercel AI Gateway, OpenRouter, and other LLM API gateways.

## Tier 1 — Core Differentiators

| Feature | Status | Priority |
|---------|--------|----------|
| Semantic Cache | Backlog | P0 |
| Prompt Injection & PII Firewall | Backlog | P0 |
| SLA-based Dynamic Routing | Backlog | P0 |
| Quality Scoring (LLM-as-Judge) | Backlog | P0 |

### 1. Semantic Cache

Cache LLM responses by semantic similarity (via embeddings) rather than exact string match.

**Why it wins:** Two users asking "What's the weather?" and "How's the weather today?" hit the same cached response. This is the single biggest cost-saver for users running similar prompts at scale — support chatbots, content generation, code assistants, etc.

**How it works:**
- On each chat completion request, compute an embedding of the last user message
- Query the cache for entries above a configurable similarity threshold (default 0.95)
- On hit: return cached response immediately (sub-ms latency), log cache hit in usage
- On miss: proxy to provider as normal, store response + embedding pair in cache
- Cache entries have TTL (configurable per workspace, per model)
- Include system prompt and conversation context in the embedding for higher precision
- Dashboard shows cache hit rate, tokens saved, cost saved

**API extension:** Users can opt in per-request via `cache: { enabled: true, threshold: 0.95 }` in the request body, or configure globally per API key.

**Storage:** PostgreSQL pgvector for embedding storage and similarity search, or a dedicated Redis + Redisearch/RedisVL instance.

---

### 2. Prompt Injection & PII Firewall

Scan every inbound prompt for security risks **before** it reaches the LLM provider.

**Why it wins:** Enterprise security teams care about prompt injection more than any other AI infrastructure feature. No other gateway offers built-in prompt security scanning as a core middleware layer. This is a table-stakes requirement for regulated industries.

**Detection types:**
- **Prompt injection / jailbreak attempts** — patterns like "ignore previous instructions", "DAN", role-playing attacks
- **PII leakage** — SSNs, credit card numbers, API keys, email addresses, phone numbers
- **Code leakage** — source code in prompts from unauthorized contexts
- **Topic policy violations** — configurable blocklists (e.g., competitors, adult content, violence)

**Actions on detection:**
- `block` — return 400 with error message, log the attempt
- `redact` — replace matched content with `[REDACTED]`, forward to provider
- `flag` — log and forward, mark as flagged in usage logs
- `audit` — only log, no action (for calibration)

**Configuration per API key / workspace:**
- Toggle detection types on/off
- Custom regex rules and blocklist entries
- Action per detection type

**Detection strategies:**
- Rule-based (regex, keyword matching) for fast path
- ML-based classifier for injection detection (fine-tuned lightweight model)
- Optional: use a fast/cheap LLM for secondary classification

---

### 3. SLA-based Dynamic Routing

Let users define constraints and let the gateway automatically select the optimal provider.

**Why it wins:** Users currently hardcode models or providers. With SLA routing, they say "give me the cheapest model that responds within 2 seconds" and the gateway handles provider selection, failover, and optimization transparently.

**Request API:**
```json
{
  "model": "gpt-4o-mini",
  "sla": {
    "max_latency_ms": 2000,
    "max_cost_per_call": 0.01,
    "prefer_cheapest": true,
    "min_quality_score": 0.8
  }
}
```

**Routing algorithm:**
1. Resolve all providers/models matching the requested model name
2. Fetch recent latency P99, error rate, and cost for each
3. Filter: exclude providers exceeding `max_latency_ms` or open-circuit providers
4. Score: if `prefer_cheapest`, rank by effective cost (pricing × expected tokens); if `prefer_fastest`, rank by latency
5. Select the best candidate; fall through to next on failure

**Dynamic recalibration:** SLA constraints are evaluated on every request using the rolling health window from the circuit breaker system.

**Observability:** Each response includes a `x-gateway-sla` header showing which provider was selected and why, plus the routing decision in usage logs.

---

### 4. Quality Scoring (LLM-as-Judge)

Automatically evaluate response quality across providers and surface data-driven comparisons.

**Why it wins:** When you have multiple providers offering the same model (OpenAI + Azure + Together + Groq for Llama 3), how do you know which one actually delivers better responses? Price and latency only tell half the story.

**How it works:**
- After each response, a judge model (configurable, default: GPT-4o-mini) scores the response on:
  - **Relevance** — Does it directly answer the question?
  - **Accuracy** — Are claims factually correct?
  - **Completeness** — Does it fully address the prompt?
  - **Format compliance** — Does it follow requested output format?
- Scores are recorded per provider, per model in the usage database
- Dashboard shows quality trends per provider, aggregate scores, and provider comparisons
- Users can view their own quality distribution over time

**Scoring modes:**
- `sampled` — score only a percentage of requests (default 1%, to reduce cost)
- `full` — score every request (for high-accuracy use cases)
- `disabled` — turn off entirely

**Usage:** Supports SLA routing (above) by feeding quality scores into provider ranking.

---

## Tier 2 — Strong Differentiation

| Feature | Status | Priority |
|---------|--------|----------|
| Cost Anomaly & Usage Intelligence | Backlog | P1 |
| Web Search Grounding Layer | Backlog | P1 |
| Traffic Shadowing (Canary Testing) | Backlog | P1 |
| Prompt Template Manager & A/B Testing | Backlog | P1 |

### 5. Cost Anomaly & Usage Intelligence

AI-powered monitoring that detects abnormal usage patterns and alerts users before they exceed budget.

**Why it wins:** The #1 support issue for LLM gateways is "my bill was unexpectedly high." Proactive detection prevents this.

**Features:**
- **Anomaly detection:** Detect when a single API key's hourly spend spikes 5x over its baseline, or when total workspace spend accelerates beyond normal growth
- **Budget forecasting:** Predict end-of-month spend based on current rate and historical patterns
- **Alerting:** Webhook/Slack/email alerts when anomalies are detected or forecast exceeds budget
- **Rogue request identification:** Show requests that contributed most to anomalies — often a runaway loop or misconfigured script
- **Per-key and per-model breakdown** of anomaly contributions

**Technical approach:**
- Maintain rolling hourly/daily spend windows per API key and per workspace
- Simple statistical anomaly detection (z-score on rolling window) — no ML dependency
- Forecast using exponential smoothing (Holt-Winters) for seasonal patterns

---

### 6. Web Search Grounding Layer

Transparently augment prompts with web search results before sending to the LLM.

**Why it wins:** Most LLMs have knowledge cutoffs. Users want real-time information without building their own RAG pipeline. This makes the gateway dramatically more useful for any question about current events, recent data, or specific URLs.

**How it works:**
- Request includes `grounding: { web_search: true }` or it's configured per API key
- Gateway extracts the user's question, sends it to a search API (Tavily, Bing, or SerpAPI)
- Top 3-5 search results are injected into the system context as grounded facts
- Response includes citations via `x-gateway-sources` header or inline in the response

**Options:**
- `mode: "always"` — always search before generating
- `mode: "auto"` — only search if the model's knowledge cutoff is before the current date (requires model metadata)
- `stateless` vs `stateful` — whether to retain grounding context across a conversation

**Grounding sources:**
- Web search (Tavily/Bing/Google)
- Knowledge base search (optional: users can upload documents)
- URL fetching (user provides a URL, gateway fetches and injects content)

---

### 7. Traffic Shadowing (Canary Testing)

Route production traffic to a new provider asynchronously — the user sees the primary response immediately, but the gateway also sends the same request to a shadow provider and compares results.

**Why it wins:** Users are terrified of switching providers because they don't know if quality, latency, or reliability will suffer. Shadowing eliminates the risk by allowing data-driven comparison on real traffic before switching.

**How it works:**
- Configure a shadow rule: "for model `gpt-4o-mini`, shadow 10% of traffic to provider `azure-openai`"
- Primary provider handles the request normally (full speed, response returned immediately)
- Gateway also sends a copy of the request to the shadow provider (async, no waiting)
- Shadow response is logged with latency, status, cost, and quality score alongside the primary
- Dashboard shows side-by-side comparison for shadowed requests

**Analysis dashboard:**
- Latency comparison: primary vs shadow (P50, P95, P99)
- Error rate comparison
- Cost per call comparison
- Quality score comparison (using LLM-as-Judge)
- "Switch recommendation" when shadow outperforms primary consistently

---

### 8. Prompt Template Manager & A/B Testing

Centrally manage, version, and A/B test prompt templates — all from the dashboard, no code deploys required.

**Why it wins:** Teams iterate on prompts constantly. Currently they update code, redeploy, and manually compare results. This gives them a managed system with zero code changes.

**Features:**
- **Template CRUD** — create templates with variables (`{{topic}}`, `{{tone}}`, `{{context}}`)
- **Version history** — every edit creates a new version with diff view and rollback
- **A/B testing** — route `x%` of matching requests to variant A, `(100-x)%` to variant B
- **Variables** passed via API request body `template_variables: { topic: "AI", tone: "professional" }`
- **Metrics per variant** — latency, cost, token usage, quality score
- **Promotion** — promote a variant to production (100% traffic) with one click

**Template resolution:**
- Templates matched by `feature_id` or `model` + optional `template_name` in request body
- Template is resolved server-side: variables interpolated, system prompt assembled
- Resolved prompt is sent to the LLM provider
- Usage logs record which template version was used

---

## Tier 3 — Nice-to-Have

| Feature | Status | Priority |
|---------|--------|----------|
| Guardrails Engine | Backlog | P2 |
| Webhook Event System | Backlog | P2 |
| OpenTelemetry Distributed Tracing | Backlog | P2 |
| Multimodal Pipeline Builder | Backlog | P3 |

### 9. Guardrails Engine

Define content policies enforced on both input and output.

**Input guardrails:** Topic blacklists, competitor blocking, PII scanning (overlaps with Firewall, but user-configurable for business rules).

**Output guardrails:** Post-process responses to enforce brand voice, tone, output format, or content restrictions. Reject or regenerate if the output violates policy.

**Implementation:** System prompt injection for simple rules; for strict enforcement, a lightweight judge LLM checks output and requests regeneration on failure.

---

### 10. Webhook Event System

Fire configurable webhooks on gateway events for integration with existing operational tooling.

**Events:**
- `provider.failover` — circuit breaker opened, traffic shifted
- `quota.exceeded` — monthly spend limit reached
- `anomaly.detected` — cost anomaly or usage spike
- `cache.hit_rate_dropped` — semantic cache hit rate below threshold
- `routine.daily_report` — daily usage summary

**Format:** Standard JSON payload with event type, workspace ID, timestamp, and relevant data. Configurable per webhook URL with secret signing.

---

### 11. OpenTelemetry Distributed Tracing

Emit OpenTelemetry spans for every request through the gateway so enterprises can trace LLM calls through their existing observability stack.

**Spans:**
- `gateway.auth` — authentication and API key lookup
- `gateway.routing` — provider resolution and selection
- `gateway.provider_call` — upstream HTTP call to provider
- `gateway.post_process` — normalization, scoring, logging

**Exports:** OTLP to any collector (Datadog, Grafana, Honeycomb, Jaeger).

---

### 12. Multimodal Pipeline Builder

Visual workflow for chaining LLM calls into pipelines — no code required.

**Example pipeline:** "Transcribe audio → Summarize transcript → Translate to Spanish → Generate TTS audio"

**Components:**
- Audio transcription (Whisper)
- LLM chat (any model)
- Image generation (DALL-E, Stable Diffusion)
- Text-to-speech (ElevenLabs, OpenAI TTS)
- Embeddings
- Web search

**Execution:** Pipeline runs on the gateway, streaming results between stages. Each stage's output feeds into the next stage's context.

---

## Implementation Notes

### Design Principles
- All features are **opt-in** — never break existing API compatibility
- Features compose naturally — e.g., Semantic Cache works with SLA Routing and the Firewall
- Self-service by default — configuration through the dashboard without code changes
- Per-request overrides via API body parameters when applicable
- Everything is logged and observable — no silent failures or hidden behavior

### Performance Considerations
- Semantic Cache and Firewall introduce sub-100ms overhead per request
- Quality Scoring is sampled by default (1%) to keep cost negligible
- Web Search grounding adds 200-500ms but is configurable per feature_id
- Shadow traffic is fully async — zero impact on user-facing latency
