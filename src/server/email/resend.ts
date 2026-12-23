import { getServerEnv } from "@/config/env";
import type { Result } from "@/lib/result";
import { logger } from "@/server/logger";

export type SendEmailInput = {
  to: string;
  subject: string;
  html: string;
  idempotencyKey: string;
};

export type EmailGateway = (
  input: SendEmailInput,
) => Promise<Result<{ id: string }>>;

type ResendResponse = { id?: unknown };

function isResendResponse(value: unknown): value is ResendResponse {
  return typeof value === "object" && value !== null;
}

export async function sendResendEmail(
  input: SendEmailInput,
): Promise<Result<{ id: string }>> {
  const env = getServerEnv();
  const apiKey = env.RESEND_API_KEY?.trim();
  const from = env.RESEND_FROM_EMAIL?.trim();
  if (!apiKey || !from) {
    return { ok: false, error: "Email delivery is not configured." };
  }

  let response: Response;
  try {
    response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
        "Idempotency-Key": input.idempotencyKey,
      },
      body: JSON.stringify({
        from,
        to: [input.to],
        subject: input.subject,
        html: input.html,
      }),
      cache: "no-store",
    });
  } catch (error) {
    logger.error("email.resend.request_failed", {
      reason: error instanceof Error ? error.message : "unknown",
    });
    return { ok: false, error: "Email provider request failed." };
  }

  if (!response.ok) {
    logger.error("email.resend.rejected", { status: response.status });
    return { ok: false, error: "Email provider rejected the message." };
  }

  const body: unknown = await response.json().catch(() => null);
  if (!isResendResponse(body) || typeof body.id !== "string") {
    logger.error("email.resend.invalid_response");
    return { ok: false, error: "Email provider response was invalid." };
  }

  return { ok: true, data: { id: body.id } };
}
