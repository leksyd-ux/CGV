import {
  loadAiComplaintsConfig,
  type AiClient,
  type AiComplaintsConfig,
} from "@/server/ai/complaints/client";
import { validateAssessmentOutput } from "@/server/ai/complaints/schema";
import { buildComplaintSummaryPrompt } from "@/server/ai/prompts/complaint-summary.v1";
import type { MinimizedClaimInput } from "@/server/ai/complaints/schema";
import { logger } from "@/server/logger";

const CALL_TIMEOUT_MS = 30_000; // AIP-22

export type AssessmentJobResult = {
  status: "DONE";
  modelVersion: string;
  band: "LIKELY" | "POSSIBLE" | "UNLIKELY" | "INSUFFICIENT_EVIDENCE" | null;
  score: number | null;
  evidenceFor: string[];
  evidenceMissing: string[];
  flags: string[];
  rationale: string | null;
  strictRetryRan: boolean;
  skippedByFlag?: boolean;
};

async function invokeWithTimeout(
  client: AiClient,
  input: MinimizedClaimInput,
  strictRetry: boolean,
) {
  const prompt = buildComplaintSummaryPrompt(input, { strictRetry });
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), CALL_TIMEOUT_MS);

  try {
    return await client.assessComplaint({
      ...prompt,
      imageCount: input.photoCount,
      strictRetry,
      signal: controller.signal,
    });
  } finally {
    clearTimeout(timer);
  }
}

function unavailableFallback(
  modelVersion: string,
  strictRetryRan: boolean,
): AssessmentJobResult {
  return {
    status: "DONE",
    modelVersion,
    band: null,
    score: null,
    evidenceFor: [],
    evidenceMissing: [],
    flags: ["MODEL_UNAVAILABLE"],
    rationale: null,
    strictRetryRan,
  };
}

/**
 * C5, AIP-01 to AIP-33: Run one complaint summary assessment job.
 * - Returns null (no-op) when AI_COMPLAINTS_ENABLED is not true (D-C6, AIP-29).
 * - Never writes claim status or creates a refund (R22, AIP-17).
 * - Retries once with strict prompt on malformed output (AIP-21).
 * - Falls back to MODEL_UNAVAILABLE with no score on failure or missing image support (AIP-20, AIP-30).
 */
export async function runComplaintSummaryJob(params: {
  input: MinimizedClaimInput;
  client: AiClient;
  config?: AiComplaintsConfig;
}): Promise<AssessmentJobResult | null> {
  const config = params.config ?? loadAiComplaintsConfig();
  if (!config.enabled) {
    return null;
  }

  // AIP-30: Never silently drop images if the model does not accept image input.
  if (
    params.input.photoCount > 0 &&
    !params.client.capabilities.supportsImages
  ) {
    logger.warn("ai.complaint_summary.fallback", {
      provider: params.client.provider,
      modelVersion: params.client.modelVersion,
      errorType: "unsupported_input",
    });
    return unavailableFallback(params.client.modelVersion, false);
  }

  const startedAt = Date.now();
  let strictRetryRan = false;

  for (let attempt = 0; attempt < 2; attempt += 1) {
    strictRetryRan = attempt === 1;
    const response = await invokeWithTimeout(
      params.client,
      params.input,
      strictRetryRan,
    );

    if (!response.ok) {
      logger.warn("ai.complaint_summary.call_failed", {
        provider: params.client.provider,
        modelVersion: response.modelVersion,
        errorType: response.errorType,
        latencyMs: Date.now() - startedAt,
        strictRetryRan,
      });
      continue;
    }

    const validated = validateAssessmentOutput(response.rawJson);
    if (!validated.ok) {
      logger.warn("ai.complaint_summary.schema_failed", {
        provider: response.provider,
        modelVersion: response.modelVersion,
        errorType: validated.error,
        latencyMs: Date.now() - startedAt,
        strictRetryRan,
      });
      continue;
    }

    if (validated.data.droppedFlags.length > 0) {
      logger.warn("ai.complaint_summary.flags_dropped", {
        provider: response.provider,
        modelVersion: response.modelVersion,
        droppedCount: validated.data.droppedFlags.length,
      });
    }

    logger.info("ai.complaint_summary.completed", {
      provider: response.provider,
      modelVersion: response.modelVersion,
      promptVersion: "complaint-summary.v1",
      latencyMs: Date.now() - startedAt,
      strictRetryRan,
    });

    return {
      status: "DONE",
      modelVersion: response.modelVersion,
      band: validated.data.band,
      score: validated.data.score,
      evidenceFor: validated.data.evidenceFor,
      evidenceMissing: validated.data.evidenceMissing,
      flags: validated.data.flags,
      rationale: validated.data.rationale,
      strictRetryRan,
    };
  }

  return unavailableFallback(params.client.modelVersion, strictRetryRan);
}
