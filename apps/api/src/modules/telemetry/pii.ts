// PII masking for anything sent to PostHog (error events must never carry raw emails).
const EMAIL_PATTERN = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi;
const SENSITIVE_KEY_PATTERN = /pass(word)?|secret|token|api[-_]?key|authorization|cookie/i;
const MAX_DEPTH = 6;

// Keeps the first character and the domain so errors stay debuggable: "a***@example.com".
export function maskEmails(text: string): string {
  return text.replace(EMAIL_PATTERN, (email) => {
    const [local = "", domain = ""] = email.split("@");
    return `${local.slice(0, 1)}***@${domain}`;
  });
}

// Deep copy of a value with emails masked and secret-looking keys redacted.
export function maskPii(value: unknown, depth = 0): unknown {
  if (typeof value === "string") return maskEmails(value);
  if (value === null || typeof value !== "object") return value;
  if (depth >= MAX_DEPTH) return "[truncated]";
  if (value instanceof Date) return value.toISOString();
  if (Array.isArray(value)) return value.map((item) => maskPii(item, depth + 1));

  const result: Record<string, unknown> = {};
  for (const [key, inner] of Object.entries(value)) {
    result[key] = SENSITIVE_KEY_PATTERN.test(key) ? "[redacted]" : maskPii(inner, depth + 1);
  }
  return result;
}

// Returns an Error whose message and stack have emails masked; keeps the original name.
export function maskError(error: unknown): Error {
  if (error instanceof Error) {
    const masked = new Error(maskEmails(error.message));
    masked.name = error.name;
    if (error.stack) masked.stack = maskEmails(error.stack);
    return masked;
  }
  return new Error(maskEmails(typeof error === "string" ? error : safeStringify(error)));
}

function safeStringify(value: unknown): string {
  try {
    return JSON.stringify(value) ?? String(value);
  } catch {
    return String(value);
  }
}
