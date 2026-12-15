// CS-07, SEC-16: Structured server logger that redacts secrets, tokens,
// full phone numbers, card data, OTP codes, signed URLs, and photo paths.

type LogLevel = "info" | "warn" | "error";

const REDACTED_KEYS = new Set([
  "password",
  "secret",
  "token",
  "apikey",
  "api_key",
  "authorization",
  "cookie",
  "otp",
  "card",
  "cvv",
  "pan",
  "email",
  "signedurl",
  "photopath",
  "storagepath",
  "database_url",
  "direct_url",
  "service_role_key",
  "flutterwave_secret_key",
  "flutterwave_webhook_hash",
]);

function maskPhone(value: string): string {
  const digits = value.replace(/\D/g, "");
  if (digits.length <= 4) {
    return "****";
  }
  return `***${digits.slice(-4)}`;
}

function sanitizeValue(key: string, value: unknown): unknown {
  const normalized = key.toLowerCase();
  if (REDACTED_KEYS.has(normalized)) {
    return "[REDACTED]";
  }
  if (normalized.includes("phone") && typeof value === "string") {
    return maskPhone(value);
  }
  if (Array.isArray(value)) {
    return value.map((item) => sanitizeValue(key, item));
  }
  if (value !== null && typeof value === "object") {
    return sanitizeMeta(value as Record<string, unknown>);
  }
  return value;
}

function sanitizeMeta(meta: Record<string, unknown>): Record<string, unknown> {
  const clean: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(meta)) {
    clean[key] = sanitizeValue(key, value);
  }
  return clean;
}

function writeLog(
  level: LogLevel,
  event: string,
  meta?: Record<string, unknown>,
): void {
  const entry = {
    timestamp: new Date().toISOString(),
    level,
    event,
    ...(meta ? { meta: sanitizeMeta(meta) } : {}),
  };
  const line = `${JSON.stringify(entry)}\n`;
  if (level === "error") {
    process.stderr.write(line);
    return;
  }
  process.stdout.write(line);
}

export const logger = {
  info: (event: string, meta?: Record<string, unknown>) =>
    writeLog("info", event, meta),
  warn: (event: string, meta?: Record<string, unknown>) =>
    writeLog("warn", event, meta),
  error: (event: string, meta?: Record<string, unknown>) =>
    writeLog("error", event, meta),
};
