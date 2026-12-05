import { timingSafeEqual } from "crypto";
import { NextResponse } from "next/server";
import { logger } from "@/server/logger";

function verifyWebhookSignature(
  signature: string | null,
  expectedHash: string | undefined,
): boolean {
  if (!signature || !expectedHash) {
    return false;
  }
  const actualBuf = Buffer.from(signature, "utf8");
  const expectedBuf = Buffer.from(expectedHash, "utf8");
  if (actualBuf.length !== expectedBuf.length) {
    return false;
  }
  return timingSafeEqual(actualBuf, expectedBuf);
}

export async function POST(request: Request): Promise<NextResponse> {
  // R9, SEC-11: Read raw body and validate signature before any parsing or state change.
  await request.text();
  const signature = request.headers.get("verif-hash");
  const expectedHash = process.env.FLUTTERWAVE_WEBHOOK_HASH;

  if (!verifyWebhookSignature(signature, expectedHash)) {
    logger.warn("flutterwave.webhook.rejected", {
      reason: "invalid_or_missing_signature",
    });
    return NextResponse.json(
      { ok: false, error: "Unauthorized" },
      { status: 401 },
    );
  }

  return NextResponse.json(
    { ok: false, error: "Webhook processing is not enabled in Phase 0." },
    { status: 501 },
  );
}
