import { timingSafeEqual } from "crypto";
import { NextResponse } from "next/server";
import { getServerEnv } from "@/config/env";
import { logger } from "@/server/logger";
import { createFlutterwaveGateway } from "@/server/payments/flutterwave/fetch-gateway";
import { processFlutterwaveWebhook } from "@/server/payments/flutterwave/process-webhook";

export function verifyWebhookSignature(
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

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

export function GET(): NextResponse {
  return NextResponse.json({ ok: true });
}

export async function POST(request: Request): Promise<NextResponse> {
  // R9, SEC-11: validate the signature before any parsing or state change.
  const rawBody = await request.text();
  const signature = request.headers.get("verif-hash");
  const expectedHash = getServerEnv().FLUTTERWAVE_WEBHOOK_HASH;

  if (!verifyWebhookSignature(signature, expectedHash)) {
    logger.warn("flutterwave.webhook.rejected", {
      reason: "invalid_or_missing_signature",
    });
    return NextResponse.json(
      { ok: false, error: "Unauthorized" },
      { status: 401 },
    );
  }

  let body: unknown;
  try {
    body = JSON.parse(rawBody);
  } catch {
    return NextResponse.json(
      { ok: false, error: "Invalid payload" },
      { status: 400 },
    );
  }

  if (!isRecord(body)) {
    return NextResponse.json(
      { ok: false, error: "Invalid payload" },
      { status: 400 },
    );
  }

  try {
    const result = await processFlutterwaveWebhook({
      body,
      gateway: createFlutterwaveGateway(),
    });
    return NextResponse.json(
      { ok: result.status === 200 },
      { status: result.status },
    );
  } catch (error) {
    logger.error("flutterwave.webhook.failed", {
      reason: error instanceof Error ? error.message : "unknown",
    });
    return NextResponse.json(
      { ok: false, error: "Webhook processing failed." },
      { status: 500 },
    );
  }
}
