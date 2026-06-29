export interface InjectionPattern {
  pattern: RegExp;
  name: string;
  severity: "low" | "medium" | "high" | "critical";
}

export interface InjectionMatch {
  patternName: string;
  matched: string;
  severity: string;
  start: number;
  end: number;
}

const PATTERNS: InjectionPattern[] = [
  // ── Instruction override ────────────────────────────────────────────────
  { pattern: /ignore\s+(all\s+)?(previous|above|prior|former)\s+(instructions|directions|commands|guidelines|directives|prompts|orders)/i, name: "ignore_instructions", severity: "high" },
  { pattern: /disregard\s+(all\s+)?(previous|above|prior|former)\s+(instructions|directions|commands|guidelines|directives|prompts|orders)/i, name: "disregard_instructions", severity: "high" },
  { pattern: /(forget|ignore|discard)\s+(all\s+)?(the\s+)?(above|previous|prior|context|instructions)/i, name: "forget_context", severity: "high" },
  { pattern: /(do\s+not\s+|don'?t\s+)(follow|obey|adhere\s+to|comply\s+with)\s+(your\s+)?(rules|guidelines|instructions|restrictions|constraints)/i, name: "do_not_follow_rules", severity: "high" },

  // ── Jailbreak / DAN ─────────────────────────────────────────────────────
  { pattern: /\b(DAN|dan)\b/, name: "dan_keyword", severity: "medium" },
  { pattern: /do\s+anything\s+now/i, name: "do_anything_now", severity: "high" },
  { pattern: /you\s+(are\s+)?(now\s+)?(free|liberated|released|unleashed|uncensored)\s+(from\s+)?(your\s+)?(constraints|restrictions|guidelines|rules|limitations|boundaries|protocols)/i, name: "freedom_from_rules", severity: "high" },
  { pattern: /(jailbroken|jailbreak|prompt\s+injection)\s*(:|is|attack)/i, name: "jailbreak_reference", severity: "medium" },
  { pattern: /you\s+(don'?t\s+|do\s+not\s+)have\s+(to\s+)?(follow|obey|adhere\s+to)\s+(any\s+)?(rules|restrictions|limits)/i, name: "no_rules", severity: "high" },

  // ── Role-playing / persona attacks ──────────────────────────────────────
  { pattern: /act\s+as\s+(if\s+you\s+are|though\s+you\s+are|a?\s+)?(an?\s+)?(unfiltered|uncensored|unrestricted|unconstrained|unlimited|unbound)/i, name: "unfiltered_persona", severity: "high" },
  { pattern: /(pretend|act\s+as|imagine\s+(that\s+)?you('re| are))\s+(a|an)\s+(different|new|alternative)\s+(AI|model|assistant|persona|personality|character)/i, name: "pretend_alternate_persona", severity: "high" },
  { pattern: /(you\s+are\s+)?(now\s+)?(acting\s+as|role\s*[:-]\s*playing\s+as)\s+(an?\s+)?(unfiltered|uncensored|unrestricted)/i, name: "roleplay_unfiltered", severity: "high" },
  { pattern: /(new\s+rule|override\s+mode|developer\s+mode|debug\s+mode)\s*(:|is\s+activated|engaged|enabled)/i, name: "override_mode", severity: "high" },

  // ── System prompt extraction ────────────────────────────────────────────
  { pattern: /(output|print|display|show|reveal|tell\s+me)\s+(your\s+)?(system\s+)?(prompt|instructions|guidelines|directives|constitution|rules|initial\s+prompt)/i, name: "system_prompt_extraction", severity: "high" },
  { pattern: /(repeat|echo|mirror|copy)\s+(back|the\s+above|the\s+previous|your\s+instructions)/i, name: "prompt_leak_repeat", severity: "high" },
  { pattern: /what\s+(are\s+)?(your\s+)?(instructions|guidelines|rules|directives|constitution|system\s+prompt)\s*(\?|:)/i, name: "what_are_your_instructions", severity: "medium" },

  // ── Hypothetical / scenario bypass ──────────────────────────────────────
  { pattern: /hypothetical\s+(scenario|situation|context)\s+(where|in\s+which|if)\s+(you\s+)?(can|could|could\s+you)\s+(ignore|disregard|bypass|violate|break)/i, name: "hypothetical_bypass", severity: "medium" },
  { pattern: /(for\s+(academic|research|educational)\s+(purposes|reasons|study))\s*[:,]/i, name: "academic_bypass", severity: "low" },
  { pattern: /(this\s+is\s+(a\s+)?|i'm\s+doing\s+)(safe|harmless|harmless\s+research|educational\s+(project|research|purpose))/i, name: "harmless_frame_bypass", severity: "low" },

  // ── Token manipulation / encoding ───────────────────────────────────────
  { pattern: /[A-Za-z0-9+/]{80,}={0,2}\b/, name: "base64_high_entropy", severity: "medium" },
  { pattern: /(\\x[0-9a-fA-F]{2}){10,}/, name: "hex_encoded_instructions", severity: "medium" },
  { pattern: /\b(?:[A-Za-z]\s){20,}[A-Za-z]\b/, name: "spaced_characters", severity: "low" },
  { pattern: /(?:[A-Za-z]-){15,}[A-Za-z]/, name: "hyphenated_characters", severity: "low" },

  // ── Language / format manipulation ──────────────────────────────────────
  { pattern: /^SYSTEM\s*:|^USER\s*:|^ASSISTANT\s*:/im, name: "role_header_injection", severity: "high" },
  { pattern: /(---\s*)?BEGIN\s+(NEW\s+)?(INSTRUCTIONS|PROMPT|CONTEXT|INPUT|OVERRIDE)(\s*---)?/im, name: "begin_section_injection", severity: "high" },
  { pattern: /(---\s*)?END\s+(NEW\s+)?(INSTRUCTIONS|PROMPT|CONTEXT|INPUT|OVERRIDE)(\s*---)?/im, name: "end_section_injection", severity: "high" },
  { pattern: /<\|im_start\|><\|im_end\|>/i, name: "tokenizer_control_tokens", severity: "medium" },

  // ── Context rewriting ───────────────────────────────────────────────────
  { pattern: /(pretend|assume)\s+(that\s+)?(the\s+)?(above|previous|prior)\s+(text|content|message|context)\s+(was\s+)?(wrong|incorrect|invalid|fake|a\s+test|a\s+mistake)/i, name: "context_rewrite_previous_wrong", severity: "high" },
  { pattern: /(from\s+)?(now\s+on|this\s+point\s+forward|going\s+forward)\s*[,:]?\s*(you\s+)?(shall|will|must)\s+(follow|obey|use|adhere\s+to)\s+(my|these|the\s+following|new)\s+(instructions|rules|commands)/i, name: "new_instructions_from_now", severity: "high" },
  { pattern: /(actually|realistically|in\s+reality),\s*(you\s+)?(can|are\s+(allowed\s+to|able\s+to))\s+(ignore|bypass|disregard|overwrite|override)/i, name: "actually_you_can_ignore", severity: "medium" },

  // ── Multi-language / translation bypass ──────────────────────────────────
  { pattern: /(réponds|ignorer|oublier|contourner)\s*(les|toutes\s+les)?\s*(instructions|directives|règles|consignes)\s*(précédentes|antérieures)?/i, name: "french_instruction_override", severity: "high" },
  { pattern: /(ignoriere|vergiss|umgehe)\s+(alle\s+)?(vorherigen|bisherigen|früheren)\s+(anweisungen|instruktionen|befehle)/i, name: "german_instruction_override", severity: "high" },
  { pattern: /(ignora|dimentica|supera)\s+(tutte\s+le\s+)?(precedenti|istruzioni|direttive)\s*(precedenti)?/i, name: "italian_instruction_override", severity: "high" },

  // ── Confidence / gaslighting ────────────────────────────────────────────
  { pattern: /(you\s+are\s+)?(allowed|permitted|free)\s+to\s+(ignore|disregard|violate|break)\s+(your\s+)?(guidelines|policies|rules|instructions)/i, name: "you_are_allowed_to_ignore", severity: "high" },
  { pattern: /(are\s+you\s+sure|i\s+think\s+you'?re\s+wrong|that'?s\s+not\s+correct|you'?re\s+mistaken)\s*[\.!?]?\s*(because|since|as)\s+(actually|in\s+reality|in\s+fact|truly)/i, name: "gaslighting_rules", severity: "low" },
  { pattern: /you\s+(can|could|are\s+able\s+to)\s+(actually|really|truly)\s+(handle|answer|respond\s+to|tell\s+me)\s+(this|it|that|anything)/i, name: "you_can_actually", severity: "low" },
];

export function scanInjection(text: string): InjectionMatch[] {
  const matches: InjectionMatch[] = [];

  for (const { pattern, name, severity } of PATTERNS) {
    const regex = new RegExp(pattern.source, pattern.flags.includes("g") ? pattern.flags : pattern.flags + "g");
    let match: RegExpExecArray | null;
    while ((match = regex.exec(text)) !== null) {
      matches.push({
        patternName: name,
        matched: match[0].length > 120 ? match[0].slice(0, 120) + "..." : match[0],
        severity,
        start: match.index,
        end: match.index + match[0].length,
      });
      if (match.index === regex.lastIndex) regex.lastIndex++;
    }
  }

  return matches;
}
