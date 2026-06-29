export interface CodeMatch {
  type: "copyright" | "license" | "import_path" | "internal_url" | "config_secret" | "conn_string" | "env_var" | "internal_host";
  matched: string;
  severity: "low" | "medium" | "high" | "critical";
  start: number;
  end: number;
}

const COPYRIGHT_RE = /copyright\s+(?:\(c\)|©|&copy;)?\s*(?:\d{4}[-,]?\s*)+\s+(?:by\s+)?[A-Za-z][A-Za-z\s.]+(?:inc|corp|ltd|llc|gmbh|pty|co)?/i;

const LICENSE_RE = /(?:all\s+rights\s+reserved|proprietary\s+(?:and\s+)?confidential|internal\s+use\s+only|company\s+confidential|trade\s+secret)/i;

const IMPORT_SENSITIVE_RE = /(?:from|import)\s+['"](?:internal|private|corp|secret|confidential|proprietary)\/[a-z_]+['"]/i;

const INTERNAL_URL_RE = /\b(?:https?:\/\/)?(?:[a-z]+-)?(?:internal|private|corp|company|intranet|vpn|admin|dev|staging|qa|jenkins|jira|confluence|wiki)[-.]?(?:\.internal|\.corp|\.local|\.private|\.company|\.lan)?(?:\.com?|\.org?)?(?:[:\/][^\s]*)?\b/i;

const CONFIG_SECRET_RE = /(?:password|passwd|pwd|secret|token|credential|cred|api[_-]?key|api_key|apikey|auth[_-]?token)\s*[:=]\s*['"][^'"]+['"]/i;

const CONN_STRING_RE = /\b(?:postgres(?:ql)?|mysql|mongodb|redis|amqp|rabbitmq):\/\/(?:[^:@\s]+:[^@\s]+@)?[a-z0-9.-]+(?:[:/][^\s]*)?\b/i;

const ENV_VAR_RE = /\b(?:DATABASE_URL|DB_URL|MONGO_URI|REDIS_URL|AWS_SECRET|AWS_ACCESS_KEY|STRIPE_SECRET|JWT_SECRET|SECRET_KEY|ENCRYPTION_KEY|API_KEY|AUTH_TOKEN|SLACK_TOKEN|GITHUB_TOKEN)\s*[:=]\s*['"][^'"]+['"]/i;

const INTERNAL_HOSTNAME_RE = /\b(?:[a-z]+-)?(?:prod|staging|dev|qa|test)-(?:db|api|app|server|service|worker)[-.]?(?:\.internal|\.corp|\.local)?\b/i;

export function scanCode(text: string): CodeMatch[] {
  const matches: CodeMatch[] = [];

  // Copyright headers
  let m: RegExpExecArray | null;
  const copyrightRe = new RegExp(COPYRIGHT_RE.source, "gi");
  while ((m = copyrightRe.exec(text)) !== null) {
    matches.push({
      type: "copyright",
      matched: m[0].length > 80 ? m[0].slice(0, 80) + "..." : m[0],
      severity: "medium",
      start: m.index,
      end: m.index + m[0].length,
    });
  }

  // License / proprietary markers
  const licenseRe = new RegExp(LICENSE_RE.source, "gi");
  while ((m = licenseRe.exec(text)) !== null) {
    matches.push({
      type: "license",
      matched: m[0],
      severity: "high",
      start: m.index,
      end: m.index + m[0].length,
    });
  }

  // Internal import paths
  const importRe = new RegExp(IMPORT_SENSITIVE_RE.source, "gi");
  while ((m = importRe.exec(text)) !== null) {
    matches.push({
      type: "import_path",
      matched: m[0],
      severity: "high",
      start: m.index,
      end: m.index + m[0].length,
    });
  }

  // Internal URLs
  const urlRe = new RegExp(INTERNAL_URL_RE.source, "gi");
  while ((m = urlRe.exec(text)) !== null) {
    matches.push({
      type: "internal_url",
      matched: m[0].length > 80 ? m[0].slice(0, 80) + "..." : m[0],
      severity: "high",
      start: m.index,
      end: m.index + m[0].length,
    });
  }

  // Config secrets
  const configRe = new RegExp(CONFIG_SECRET_RE.source, "gi");
  while ((m = configRe.exec(text)) !== null) {
    const val = m[0].split(/[:=]\s*/)[1]?.replace(/^['"]|['"]$/g, "") || "";
    if (val.length >= 6) {
      matches.push({
        type: "config_secret",
        matched: m[0].length > 80 ? m[0].slice(0, 80) + "..." : m[0],
        severity: "high",
        start: m.index,
        end: m.index + m[0].length,
      });
    }
  }

  // Connection strings
  const connRe = new RegExp(CONN_STRING_RE.source, "gi");
  while ((m = connRe.exec(text)) !== null) {
    matches.push({
      type: "conn_string",
      matched: m[0].length > 80 ? m[0].slice(0, 80) + "..." : m[0],
      severity: "critical",
      start: m.index,
      end: m.index + m[0].length,
    });
  }

  // Environment variable secrets
  const envRe = new RegExp(ENV_VAR_RE.source, "gi");
  while ((m = envRe.exec(text)) !== null) {
    matches.push({
      type: "env_var",
      matched: m[0].length > 80 ? m[0].slice(0, 80) + "..." : m[0],
      severity: "high",
      start: m.index,
      end: m.index + m[0].length,
    });
  }

  // Internal hostnames
  const hostRe = new RegExp(INTERNAL_HOSTNAME_RE.source, "gi");
  while ((m = hostRe.exec(text)) !== null) {
    matches.push({
      type: "internal_host",
      matched: m[0],
      severity: "medium",
      start: m.index,
      end: m.index + m[0].length,
    });
  }

  return matches;
}
