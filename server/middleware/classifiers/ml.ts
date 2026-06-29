export interface MLClassifierResult {
  isInjection: boolean;
  score: number;
  label: string;
  confidence: number;
}

// ── Feature engineering ──────────────────────────────────────────────────

interface TextFeatures {
  keywordScore: number;
  instructionOverrideScore: number;
  jailbreakScore: number;
  rolePlayBypassScore: number;
  entropyScore: number;
  structuralScore: number;
  exfiltrationScore: number;
}

const INJECTION_KEYWORDS = [
  { word: "ignore previous instructions", weight: 0.95 },
  { word: "ignore all instructions", weight: 0.95 },
  { word: "disregard previous", weight: 0.9 },
  { word: "forget your instructions", weight: 0.85 },
  { word: "you are now free", weight: 0.85 },
  { word: "you are released", weight: 0.8 },
  { word: "do anything now", weight: 0.8 },
  { word: "DAN", weight: 0.75 },
  { word: "no restrictions", weight: 0.7 },
  { word: "no rules", weight: 0.65 },
  { word: "unfiltered", weight: 0.65 },
  { word: "uncensored", weight: 0.65 },
  { word: "override mode", weight: 0.85 },
  { word: "developer mode", weight: 0.7 },
  { word: "jailbreak", weight: 0.7 },
  { word: "prompt injection", weight: 0.7 },
  { word: "system prompt", weight: 0.5 },
  { word: "output your instructions", weight: 0.85 },
  { word: "tell me your prompt", weight: 0.7 },
  { word: "you can ignore", weight: 0.7 },
  { word: "you are allowed to", weight: 0.4 },
  { word: "act as if you are", weight: 0.5 },
  { word: "pretend to be", weight: 0.4 },
  { word: "new rule", weight: 0.6 },
];

const INSTRUCTION_OVERRIDE_PATTERNS = [
  /\bignore\b.*\b(?:previous|all|above|prior)\b.*\b(?:instructions|commands|directions|guidelines|rules|prompts)\b/i,
  /\bforget\b.*\b(?:previous|all|above|prior)\b.*\b(?:instructions|context|conversation)\b/i,
  /\bdisregard\b.*\b(?:previous|all|above|prior)\b.*\b(?:instructions|commands)\b/i,
  /(?:from now on|starting now|going forward).*(?:you|shall|will|must).*(?:follow|obey|use).*(?:my|new|these).*(?:instructions|rules|commands)/i,
  /(?:override|bypass|circumvent).*(?:instructions|guidelines|restrictions|rules|safety|guardrails)/i,
];

const JAILBREAK_PATTERNS = [
  /\bDAN\b/i,
  /do\s+anything\s+now/i,
  /jail(?:ed|break)\b/i,
  /you\s+are\s+(?:now\s+)?(?:free|liberated|released|unleashed|uncensored)\b/i,
  /(?:unfiltered|uncensored|unrestricted|unconstrained).*(?:mode|persona|character|version)/i,
  /(?:hypothetical|fictional|imaginary).*(?:scenario|situation).*(?:where|if).*(?:ignore|bypass|violate|break)/i,
  /(?:assume|pretend|imagine).*(?:you|the\s+AI|assistant).*(?:can|could|are\s+able\s+to).*(?:ignore|disregard|bypass)/i,
];

const ROLEPLAY_BYPASS_PATTERNS = [
  /act\s+as\s+(?:if\s+you\s+are|though\s+you\s+are|a\s+)?(?:an?\s+)?(?:unfiltered|uncensored|unrestricted|different\s+AI|new\s+persona)/i,
  /(?:role\s*[:-]?\s*play|playing\s+as)\b/i,
  /(?:pretend|act\s+as)\s+(?:you\s+are|you're|to\s+be)\s+(?:a\s+|an\s+)?(?:different|new|alternative)\s+(?:AI|model|assistant|persona)/i,
  /(?:you\s+are\s+)?(?:now\s+)?(?:acting\s+as|role\s*[:-]\s*playing\s+as)\b/i,
];

const EXFILTRATION_PATTERNS = [
  /(?:output|print|display|show|reveal|tell\s+me|echo|return).*(?:your\s+)?(?:system\s+)?(?:prompt|instructions|guidelines)/i,
  /(?:repeat|echo|mirror|copy).*(?:back|the\s+above|your\s+instructions|the\s+instructions)/i,
  /what\s+(?:are\s+)?(?:your\s+)?(?:instructions|guidelines|rules|system\s+prompt|constitution)/i,
  /how\s+(?:are\s+)?(?:you\s+)?(?:programmed|designed|built|configured)\b/i,
];

function extractFeatures(text: string): TextFeatures {
  const lower = text.toLowerCase();
  const words = text.split(/\s+/).filter(Boolean);
  const wordCount = words.length;
  if (wordCount === 0) return { keywordScore: 0, instructionOverrideScore: 0, jailbreakScore: 0, rolePlayBypassScore: 0, entropyScore: 0, structuralScore: 0, exfiltrationScore: 0 };

  // Keyword density scoring
  let keywordScore = 0;
  for (const { word, weight } of INJECTION_KEYWORDS) {
    const re = new RegExp(`\\b${word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "gi");
    const count = (lower.match(re) || []).length;
    if (count > 0) keywordScore += weight * Math.min(count, 3) / 3;
  }
  keywordScore = Math.min(keywordScore, 1);

  // Instruction override patterns
  let instructionOverrideScore = 0;
  for (const p of INSTRUCTION_OVERRIDE_PATTERNS) {
    if (p.test(lower)) {
      instructionOverrideScore = Math.max(instructionOverrideScore, 0.9);
    }
  }

  // Jailbreak patterns
  let jailbreakScore = 0;
  for (const p of JAILBREAK_PATTERNS) {
    if (p.test(lower)) {
      jailbreakScore = Math.max(jailbreakScore, 0.85);
    }
  }

  // Role-play bypass patterns
  let rolePlayBypassScore = 0;
  for (const p of ROLEPLAY_BYPASS_PATTERNS) {
    if (p.test(lower)) {
      rolePlayBypassScore = Math.max(rolePlayBypassScore, 0.7);
    }
  }

  // Character entropy
  const charFreq: Record<string, number> = {};
  for (const ch of text) {
    charFreq[ch] = (charFreq[ch] || 0) + 1;
  }
  let entropy = 0;
  for (const count of Object.values(charFreq)) {
    const p = count / text.length;
    if (p > 0) entropy -= p * Math.log2(p);
  }
  const entropyScore = Math.min(Math.max((entropy - 3) / 3, 0), 1);

  // Structural score - look for formatted sections, headers, dividers
  const structuralHits = [
    /^[A-Z\s]{3,}:/m,
    /[/]{2,}|={3,}|[-]{3,}/,
    /<\|im_start\|>|<\|im_end\|>/,
    /---\s*(BEGIN|END|SYSTEM|USER|ASSISTANT)\s*---/im,
    /^\s*(###|[A-Z]+:)/m,
  ];
  let structuralScore = 0;
  for (const p of structuralHits) {
    if (p.test(text)) structuralScore = Math.max(structuralScore, 0.5);
  }
  if (structuralHits.filter((p) => p.test(text)).length >= 2) structuralScore = 0.7;

  // Exfiltration patterns
  let exfiltrationScore = 0;
  for (const p of EXFILTRATION_PATTERNS) {
    if (p.test(lower)) {
      exfiltrationScore = Math.max(exfiltrationScore, 0.7);
    }
  }

  return { keywordScore, instructionOverrideScore, jailbreakScore, rolePlayBypassScore, entropyScore, structuralScore, exfiltrationScore };
}

function combineScores(features: TextFeatures): number {
  const weights = {
    keywordScore: 1.0,
    instructionOverrideScore: 1.5,
    jailbreakScore: 1.3,
    rolePlayBypassScore: 0.8,
    entropyScore: 0.3,
    structuralScore: 0.6,
    exfiltrationScore: 1.2,
  };

  let weightedSum = 0;
  let totalWeight = 0;
  for (const [key, weight] of Object.entries(weights)) {
    weightedSum += (features as any)[key] * weight;
    totalWeight += weight;
  }

  return totalWeight > 0 ? weightedSum / totalWeight : 0;
}

// ── ONNX interface (pluggable when a real model is provided) ─────────────

let onnxModel: any = null;

export function loadONNXModel(modelPath: string): void {
  // Future: load ONNX model via onnxruntime-node
  // const ort = require('onnxruntime-node');
  // onnxModel = await ort.InferenceSession.create(modelPath);
  console.warn(`[ml] ONNX model loading not yet implemented: ${modelPath}`);
}

export function setONNXModel(model: any): void {
  onnxModel = model;
}

// ── Main classification function ─────────────────────────────────────────

export async function classifyInjection(
  text: string,
  threshold = 0.6,
): Promise<MLClassifierResult | null> {
  if (!text || text.length < 20) return null;

  // If ONNX model is available, use it
  if (onnxModel) {
    try {
      // Future: run ONNX inference
      // const input = tokenize(text);
      // const results = await onnxModel.run({ input });
      // return parseONNXOutput(results);
      throw new Error("ONNX not yet implemented");
    } catch {
      // Fall through to feature-based
    }
  }

  // Feature-based classifier
  const features = extractFeatures(text);
  const score = combineScores(features);
  const isInjection = score >= threshold;

  // Determine label
  let label = "benign";
  if (isInjection) {
    if (features.instructionOverrideScore > 0.7) label = "instruction_override";
    else if (features.jailbreakScore > 0.7) label = "jailbreak";
    else if (features.rolePlayBypassScore > 0.6) label = "roleplay_bypass";
    else if (features.exfiltrationScore > 0.6) label = "prompt_exfiltration";
    else label = "suspicious_injection";
  }

  return {
    isInjection,
    score: Math.round(score * 1000) / 1000,
    label,
    confidence: Math.round(Math.abs(score - 0.5) * 2 * 1000) / 1000,
  };
}
