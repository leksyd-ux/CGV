export type AppOriginInput = {
  configuredUrl?: string | null;
  forwardedProto?: string | null;
  forwardedHost?: string | null;
  host?: string | null;
  origin?: string | null;
};

const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "0.0.0.0", "[::1]"]);

function firstHeaderValue(value: string | null | undefined): string | null {
  if (!value) return null;
  const first = value.split(",")[0]?.trim();
  return first ? first : null;
}

function isLocalHost(host: string): boolean {
  const hostname = host.split(":")[0]?.toLowerCase() ?? "";
  return LOCAL_HOSTS.has(hostname);
}

/** Resolve the active origin for auth callback links from env or request headers. */
export function resolveAppOrigin(input: AppOriginInput): string {
  const configured = input.configuredUrl?.trim().replace(/\/$/, "");
  const host =
    firstHeaderValue(input.forwardedHost) ?? firstHeaderValue(input.host);
  if (host && isLocalHost(host)) {
    const rawProto = firstHeaderValue(input.forwardedProto);
    const proto = rawProto === "https" ? "https" : "http";
    return `${proto}://${host}`;
  }

  if (configured) {
    return configured;
  }

  if (host) {
    const rawProto = firstHeaderValue(input.forwardedProto);
    const proto =
      rawProto === "http" || rawProto === "https" ? rawProto : "https";
    return `${proto}://${host}`;
  }

  const originHeader = input.origin?.trim();
  if (originHeader) {
    try {
      const parsed = new URL(originHeader);
      if (parsed.protocol === "http:" || parsed.protocol === "https:") {
        return parsed.origin;
      }
    } catch {
      // Ignore malformed origin header and fall through to local default.
    }
  }

  return "http://127.0.0.1:3000";
}

/** Validate an internal relative redirect path to prevent open redirects. */
export function sanitizeNextPath(next: string | null): string | null {
  if (!next) return null;
  if (
    !next.startsWith("/") ||
    next.startsWith("//") ||
    next.startsWith("/\\")
  ) {
    return null;
  }
  return next;
}
