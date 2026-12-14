/**
 * Application-layer security helpers (Defense-in-Depth):
 * - Strict email allowlist validation
 * - SQL Injection / XSS pattern detection for logging & early rejection
 * - In-memory sliding-window rate limiter for login brute-force protection (PRD T14)
 */

const STRICT_EMAIL_REGEX = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;

const SQLI_PATTERNS: { name: string; regex: RegExp }[] = [
  { name: "sql_tautology", regex: /('|"|\s)(or|and)\s+('?\d+'?\s*=\s*'?\d+'?|true|1)/i },
  { name: "sql_comment", regex: /(--|\/\*|\*\/|#\s)/ },
  { name: "sql_statement", regex: /;\s*(select|insert|update|delete|drop|alter|truncate|exec|execute|union)\b/i },
  { name: "sql_union_select", regex: /\bunion\s+(all\s+)?select\b/i },
  { name: "sql_keyword_probe", regex: /\b(drop\s+table|information_schema|pg_catalog|sleep\s*\(|benchmark\s*\(|waitfor\s+delay)\b/i },
  { name: "quote_injection", regex: /['"`\\;\x00]/ },
];

const XSS_PATTERNS: { name: string; regex: RegExp }[] = [
  { name: "script_tag", regex: /<\s*script\b/i },
  { name: "event_handler", regex: /\bon(error|load|click|mouseover)\s*=/i },
  { name: "js_uri", regex: /javascript\s*:/i },
];

export type SecurityScanResult = {
  safe: boolean;
  threatType: "sqli" | "xss" | null;
  matchedRule: string | null;
};

export function scanLoginInput(value: string): SecurityScanResult {
  for (const rule of SQLI_PATTERNS) {
    if (rule.regex.test(value)) {
      return { safe: false, threatType: "sqli", matchedRule: rule.name };
    }
  }
  for (const rule of XSS_PATTERNS) {
    if (rule.regex.test(value)) {
      return { safe: false, threatType: "xss", matchedRule: rule.name };
    }
  }
  return { safe: true, threatType: null, matchedRule: null };
}

export function isValidStrictEmail(email: string): boolean {
  const trimmed = email.trim();
  if (trimmed.length < 5 || trimmed.length > 254) return false;
  return STRICT_EMAIL_REGEX.test(trimmed);
}

export function sanitizeEmailForLog(email: string): string {
  return email.replace(/[\r\n\t]/g, " ").slice(0, 80);
}

// ---------------------------------------------------------------------------
// Sliding-window rate limiter (5 failed attempts per 5 minutes per key)
// ---------------------------------------------------------------------------

const WINDOW_MS = 5 * 60 * 1000;
const MAX_ATTEMPTS = 5;

const attemptStore = new Map<string, number[]>();

export function checkRateLimit(key: string): {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
} {
  const now = Date.now();
  const timestamps = (attemptStore.get(key) || []).filter((ts) => now - ts < WINDOW_MS);

  if (timestamps.length >= MAX_ATTEMPTS) {
    const oldest = timestamps[0];
    const retryAfterSeconds = Math.max(1, Math.ceil((WINDOW_MS - (now - oldest)) / 1000));
    attemptStore.set(key, timestamps);
    return { allowed: false, remaining: 0, retryAfterSeconds };
  }

  attemptStore.set(key, timestamps);
  return { allowed: true, remaining: MAX_ATTEMPTS - timestamps.length, retryAfterSeconds: 0 };
}

export function recordFailedAttempt(key: string): void {
  const now = Date.now();
  const timestamps = (attemptStore.get(key) || []).filter((ts) => now - ts < WINDOW_MS);
  timestamps.push(now);
  attemptStore.set(key, timestamps);
}

export function clearRateLimit(key: string): void {
  attemptStore.delete(key);
}

export function getClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0].trim();
  return request.headers.get("x-real-ip") || "unknown";
}
