export interface PIIMatch {
  type: "email" | "ssn" | "credit_card" | "api_key" | "phone" | "ip_address" | "aws_key";
  matched: string;
  severity: "low" | "medium" | "high" | "critical";
  start: number;
  end: number;
}

function luhnCheck(digits: string): boolean {
  let sum = 0;
  let alternate = false;
  for (let i = digits.length - 1; i >= 0; i--) {
    let n = parseInt(digits[i], 10);
    if (alternate) {
      n *= 2;
      if (n > 9) n -= 9;
    }
    sum += n;
    alternate = !alternate;
  }
  return sum % 10 === 0;
}

function shannonEntropy(s: string): number {
  const freq: Record<string, number> = {};
  for (const ch of s) freq[ch] = (freq[ch] || 0) + 1;
  let entropy = 0;
  const len = s.length;
  for (const count of Object.values(freq)) {
    const p = count / len;
    if (p > 0) entropy -= p * Math.log2(p);
  }
  return entropy;
}

function isHighEntropy(s: string): boolean {
  return shannonEntropy(s) > 4.2;
}

// Known API key prefixes for common providers
const API_KEY_PATTERNS: { prefix: string; name: string }[] = [
  { prefix: "sk-", name: "OpenAI" },
  { prefix: "ag_", name: "Artificial Gateway" },
  { prefix: "AKIA", name: "AWS Access Key" },
  { prefix: "ghp_", name: "GitHub Personal Access" },
  { prefix: "gho_", name: "GitHub OAuth" },
  { prefix: "ghu_", name: "GitHub User-to-Server" },
  { prefix: "ghb_", name: "GitHub App" },
  { prefix: "github_pat_", name: "GitHub Fine-grained PAT" },
  { prefix: "xoxb-", name: "Slack Bot" },
  { prefix: "xoxa-", name: "Slack App" },
  { prefix: "xoxp-", name: "Slack User" },
  { prefix: "xoxr-", name: "Slack Legacy" },
  { prefix: "pk_live_", name: "Stripe Live" },
  { prefix: "sk_live_", name: "Stripe Secret Live" },
  { prefix: "rk_live_", name: "Stripe Restricted Live" },
];

const TLD_LIST = new Set([
  "com","org","net","edu","gov","mil","io","ai","co","uk","de","jp","fr","au","ca",
  "cn","in","ru","br","it","nl","kr","es","mx","za","se","no","fi","dk","pl","at",
  "ch","be","ie","nz","sg","hk","tw","il","pt","gr","cz","hu","ro","ua","tr","th",
  "vn","my","ph","id","pk","bd","ng","ke","eg","sa","ae","ar","cl","pe",
]);

function extractCardNumber(text: string, startIdx: number): string {
  const digits: string[] = [];
  let i = startIdx;
  while (i < text.length && digits.length < 19) {
    const ch = text[i];
    if (/\d/.test(ch)) digits.push(ch);
    else if (ch === " " || ch === "-") { /* skip separator */ }
    else break;
    i++;
  }
  return digits.join("");
}

function validateEmailLocalPart(local: string): boolean {
  if (local.length > 64) return false;
  if (local.startsWith(".") || local.endsWith(".")) return false;
  if (/\.\./.test(local)) return false;
  return /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+$/.test(local);
}

export function scanPII(text: string): PIIMatch[] {
  const matches: PIIMatch[] = [];

  // ── Email ───────────────────────────────────────────────────────────────
  const emailRe = /[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*\.[a-zA-Z]{2,}/g;
  let m: RegExpExecArray | null;
  while ((m = emailRe.exec(text)) !== null) {
    const parts = m[0].split("@");
    if (parts.length === 2) {
      const domainParts = parts[1].split(".");
      const tld = domainParts[domainParts.length - 1].toLowerCase();
      if (TLD_LIST.has(tld) && validateEmailLocalPart(parts[0])) {
        matches.push({
          type: "email",
          matched: m[0],
          severity: "high",
          start: m.index,
          end: m.index + m[0].length,
        });
      }
    }
  }

  // ── SSN ─────────────────────────────────────────────────────────────────
  const ssnRe = /\b(?!000|666|9\d{2})\d{3}-(?!00)\d{2}-(?!0000)\d{4}\b/g;
  while ((m = ssnRe.exec(text)) !== null) {
    matches.push({
      type: "ssn",
      matched: m[0],
      severity: "critical",
      start: m.index,
      end: m.index + m[0].length,
    });
  }

  // ── Credit Card ─────────────────────────────────────────────────────────
  const ccRe = /\b(?:\d{4}[- ]?){3}\d{4}\b/g;
  while ((m = ccRe.exec(text)) !== null) {
    const cardNum = extractCardNumber(text, m.index);
    const digits = cardNum.replace(/[\s-]/g, "");
    if (digits.length >= 13 && digits.length <= 19 && luhnCheck(digits)) {
      matches.push({
        type: "credit_card",
        matched: m[0],
        severity: "critical",
        start: m.index,
        end: m.index + m[0].length,
      });
    }
  }

  // ── API Keys (known patterns) ───────────────────────────────────────────
  for (const { prefix, name: keyName } of API_KEY_PATTERNS) {
    const escaped = prefix.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const re = new RegExp(`\\b${escaped}[A-Za-z0-9_-]{${Math.max(16, 32 - prefix.length)},}\\b`, "g");
    while ((m = re.exec(text)) !== null) {
      const key = m[0];
      const body = key.slice(prefix.length);
      if (body.length >= 16 && isHighEntropy(body)) {
        matches.push({
          type: "api_key",
          matched: key.length > 40 ? key.slice(0, 12) + "..." + key.slice(-8) : key,
          severity: "critical",
          start: m.index,
          end: m.index + key.length,
        });
      }
    }
  }

  // ── Generic high-entropy tokens (potential secrets) ─────────────────────
  const genericSecretRe = /\b[A-Za-z0-9_-]{24,}\b/g;
  while ((m = genericSecretRe.exec(text)) !== null) {
    const token = m[0];
    if (isHighEntropy(token)) {
      matches.push({
        type: "api_key",
        matched: token.slice(0, 8) + "..." + token.slice(-4),
        severity: "medium",
        start: m.index,
        end: m.index + token.length,
      });
    }
  }

  // ── AWS Access Key ID ───────────────────────────────────────────────────
  const awsKeyRe = /\b(AKIA|ASIA)[A-Z0-9]{16}\b/g;
  while ((m = awsKeyRe.exec(text)) !== null) {
    matches.push({
      type: "aws_key",
      matched: m[0].slice(0, 8) + "..." + m[0].slice(-4),
      severity: "critical",
      start: m.index,
      end: m.index + m[0].length,
    });
  }

  // ── Phone (E.164 + US) ──────────────────────────────────────────────────
  const phoneRe = /(?:\+?1[-\s.]?)?\(?\d{3}\)?[-\s.]?\d{3}[-\s.]?\d{4}\b/g;
  while ((m = phoneRe.exec(text)) !== null) {
    const digits = m[0].replace(/\D/g, "");
    if (digits.length >= 10 && digits.length <= 11) {
      matches.push({
        type: "phone",
        matched: m[0],
        severity: "medium",
        start: m.index,
        end: m.index + m[0].length,
      });
    }
  }

  // ── Private IP Addresses ────────────────────────────────────────────────
  const ipRanges = [
    /\b10\.\d{1,3}\.\d{1,3}\.\d{1,3}\b/g,
    /\b172\.(?:1[6-9]|2\d|3[01])\.\d{1,3}\.\d{1,3}\b/g,
    /\b192\.168\.\d{1,3}\.\d{1,3}\b/g,
    /\b127\.\d{1,3}\.\d{1,3}\.\d{1,3}\b/g,
  ];
  for (const ipRe of ipRanges) {
    while ((m = ipRe.exec(text)) !== null) {
      const octets = m[0].split(".").map(Number);
      if (octets.every((o) => o >= 0 && o <= 255)) {
        matches.push({
          type: "ip_address",
          matched: m[0],
          severity: "medium",
          start: m.index,
          end: m.index + m[0].length,
        });
      }
    }
  }

  return matches;
}
