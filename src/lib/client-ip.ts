export type HeaderReader = {
  get(name: string): string | null;
};

/**
 * Resolve the client IP for rate limiting.
 *
 * SEC-09: A client can set `x-forwarded-for` themselves, so its left-most value
 * is untrusted. Prefer the platform-set `x-real-ip` (Vercel). When only
 * `x-forwarded-for` is present, use the right-most hop, which is the one added
 * by the trusted proxy closest to this server.
 */
export function resolveClientIp(hdrs: HeaderReader): string {
  const realIp = hdrs.get("x-real-ip")?.trim();
  if (realIp) {
    return realIp;
  }

  const forwarded = hdrs.get("x-forwarded-for");
  if (forwarded) {
    const hops = forwarded
      .split(",")
      .map((part) => part.trim())
      .filter(Boolean);
    const nearestProxy = hops.at(-1);
    if (nearestProxy) {
      return nearestProxy;
    }
  }

  return "unknown";
}
