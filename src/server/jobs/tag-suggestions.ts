import type { AiJobStatus, ItemType } from "@prisma/client";
import { createComplaintAiClient } from "@/server/ai/complaints/http-client";
import { loadAiComplaintsConfig } from "@/server/ai/complaints/client";
import { buildTagSuggestionPrompt } from "@/server/ai/tagging/prompt";
import {
  DEFAULT_APPROVED_TAGS,
  tagSuggestionOutputSchema,
  type MinimizedTagInput,
} from "@/server/ai/tagging/schema";
import { db } from "@/server/db/client";
import { logger } from "@/server/logger";

type AiTextClient = {
  modelVersion: string;
  complete: (req: { systemPrompt: string; userPayload: string; signal: AbortSignal }) => Promise<
    | { ok: true; rawJson: unknown; modelVersion: string }
    | { ok: false; modelVersion: string; errorType: string }
  >;
};

// Reuse the complaint HTTP client transport shape by calling assessComplaint and reading rawJson.
function asTextClient(config: ReturnType<typeof loadAiComplaintsConfig>): AiTextClient | null {
  const client = createComplaintAiClient(config);
  if (!client) return null;
  return {
    modelVersion: client.modelVersion,
    async complete(req) {
      const res = await client.assessComplaint({
        promptVersion: "tag-suggestion.v1",
        systemPrompt: req.systemPrompt,
        userPayload: req.userPayload,
        imageCount: 0,
        strictRetry: false,
        signal: req.signal,
      });
      if (!res.ok) return { ok: false, modelVersion: res.modelVersion, errorType: res.errorType };
      return { ok: true, rawJson: res.rawJson, modelVersion: res.modelVersion };
    },
  };
}

const DEFAULT_TAG_KIND: Record<(typeof DEFAULT_APPROVED_TAGS)[number], "DIETARY" | "ALLERGEN"> = {
  vegetarian: "DIETARY",
  vegan: "DIETARY",
  "contains nuts": "ALLERGEN",
  "contains gluten": "ALLERGEN",
  "contains dairy": "ALLERGEN",
  "contains egg": "ALLERGEN",
};

async function ensureApprovedTags() {
  // R20: only admin-approved tags from ApprovedTag table may reach customers.
  for (const name of DEFAULT_APPROVED_TAGS) {
    const kind = DEFAULT_TAG_KIND[name];
    await db.approvedTag.upsert({
      where: { name },
      update: { kind, isActive: true },
      create: { name, kind, isActive: true },
    });
  }
  return db.approvedTag.findMany({
    where: { isActive: true },
    select: { id: true, name: true },
    orderBy: { name: "asc" },
  });
}

function normalizeName(name: string): string {
  return name.trim().toLowerCase().replace(/\s+/g, " ");
}

async function runOneTagJob(
  job: { id: string; itemType: ItemType; itemId: string; attempts: number },
  client: AiTextClient,
  allowed: Array<{ id: string; name: string }>,
): Promise<AiJobStatus> {
  const allowedByName = new Map(allowed.map((t) => [normalizeName(t.name), t]));
  const allowedNames = allowed.map((t) => t.name);

  let input: MinimizedTagInput | null = null;
  if (job.itemType === "DISH") {
    const dish = await db.dish.findUnique({
      where: { id: job.itemId },
      select: { id: true, name: true, description: true, ingredients: true },
    });
    if (!dish) return "FAILED";
    input = {
      itemId: dish.id,
      itemType: "DISH",
      name: dish.name,
      description: dish.description,
      ingredients: dish.ingredients,
      allowedTags: allowedNames,
    };
  } else {
    const product = await db.product.findUnique({
      where: { id: job.itemId },
      select: {
        id: true,
        name: true,
        brand: true,
        origin: true,
        productType: true,
        sourcingNote: true,
        shelfLifeNote: true,
        category: { select: { name: true } },
      },
    });
    if (!product) return "FAILED";
    input = {
      itemId: product.id,
      itemType: "PRODUCT",
      name: product.name,
      brand: product.brand,
      origin: product.origin,
      productType: product.productType,
      categoryName: product.category.name,
      sourcingNote: product.sourcingNote ?? undefined,
      shelfLifeNote: product.shelfLifeNote ?? undefined,
      allowedTags: allowedNames,
    };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 30_000);
  let raw: unknown = null;
  let modelVersion = client.modelVersion;
  try {
    const prompt = buildTagSuggestionPrompt(input);
    const res = await client.complete({
      systemPrompt: prompt.systemPrompt,
      userPayload: prompt.userPayload,
      signal: controller.signal,
    });
    modelVersion = res.modelVersion;
    if (!res.ok) {
      // one strict retry
      const strict = buildTagSuggestionPrompt(input, { strictRetry: true });
      const retry = await client.complete({
        systemPrompt: strict.systemPrompt,
        userPayload: strict.userPayload,
        signal: controller.signal,
      });
      modelVersion = retry.modelVersion;
      if (!retry.ok) throw new Error(res.errorType);
      raw = retry.rawJson;
    } else {
      raw = res.rawJson;
      const parsed = tagSuggestionOutputSchema.safeParse(raw);
      if (!parsed.success) {
        const strict = buildTagSuggestionPrompt(input, { strictRetry: true });
        const retry = await client.complete({
          systemPrompt: strict.systemPrompt,
          userPayload: strict.userPayload,
          signal: controller.signal,
        });
        modelVersion = retry.modelVersion;
        if (retry.ok) raw = retry.rawJson;
      }
    }
  } finally {
    clearTimeout(timer);
  }

  const parsed = tagSuggestionOutputSchema.safeParse(raw);
  if (!parsed.success) {
    throw new Error("schema_validation_failed");
  }

  // R20: keep only allowed approved tags; never store free-form tags as approved.
  const suggestions = parsed.data.suggestions
    .map((s) => {
      const match = allowedByName.get(normalizeName(s.name));
      if (!match) return null;
      return {
        approvedTagId: match.id,
        suggestedName: match.name,
        confidence: Math.max(0, Math.min(1, s.confidence)),
        reasoningShort: (s.reasoningShort || "").slice(0, 200) || null,
      };
    })
    .filter((s): s is NonNullable<typeof s> => s !== null);

  // dedupe by approvedTagId
  const deduped = Array.from(
    new Map(suggestions.map((s) => [s.approvedTagId, s])).values(),
  );

  await db.$transaction(async (tx) => {
    // Remove previous pending suggestions for this item (fresh re-run on edit).
    await tx.itemTag.deleteMany({
      where: {
        status: "PENDING_REVIEW",
        ...(job.itemType === "DISH" ? { dishId: job.itemId } : { productId: job.itemId }),
      },
    });

    // Do not re-create a suggestion for an already-approved/rejected tag.
    const existing = await tx.itemTag.findMany({
      where: job.itemType === "DISH" ? { dishId: job.itemId } : { productId: job.itemId },
      select: { approvedTagId: true },
    });
    const existingTagIds = new Set(existing.map((e) => e.approvedTagId).filter(Boolean) as string[]);

    const toCreate = deduped.filter((s) => !existingTagIds.has(s.approvedTagId));
    if (toCreate.length > 0) {
      await tx.itemTag.createMany({
        data: toCreate.map((s) => ({
          dishId: job.itemType === "DISH" ? job.itemId : null,
          productId: job.itemType === "PRODUCT" ? job.itemId : null,
          approvedTagId: s.approvedTagId,
          suggestedName: s.suggestedName,
          confidence: s.confidence,
          reasoningShort: s.reasoningShort,
          status: "PENDING_REVIEW" as const,
        })),
      });
    }

    await tx.aiJob.update({
      where: { id: job.id },
      data: { status: "DONE", attempts: { increment: 1 }, lastError: null },
    });
  });

  logger.info("ai.tag_suggestion.done", {
    jobId: job.id,
    itemType: job.itemType,
    itemId: job.itemId,
    count: deduped.length,
    modelVersion,
  });
  return "DONE";
}

export async function processPendingTagJobs(opts?: {
  limit?: number;
}): Promise<{ processed: number; failed: number; disabled: boolean }> {
  let config;
  try {
    config = loadAiComplaintsConfig();
  } catch (error) {
    logger.warn("ai.tag_suggestion.disabled", {
      reason: error instanceof Error ? error.message : "invalid_config",
    });
    return { processed: 0, failed: 0, disabled: true };
  }

  const client = asTextClient(config);
  if (!config.enabled || !client) {
    return { processed: 0, failed: 0, disabled: true };
  }

  const allowed = await ensureApprovedTags();
  const jobs = await db.aiJob.findMany({
    where: { status: "PENDING" },
    orderBy: { createdAt: "asc" },
    take: opts?.limit ?? 10,
    select: { id: true, itemType: true, itemId: true, attempts: true },
  });

  let processed = 0;
  let failed = 0;
  for (const job of jobs) {
    try {
      await runOneTagJob(job, client, allowed);
      processed += 1;
    } catch (error) {
      failed += 1;
      await db.aiJob.update({
        where: { id: job.id },
        data: {
          status: job.attempts + 1 >= 3 ? "FAILED" : "PENDING",
          attempts: { increment: 1 },
          lastError:
            error instanceof Error ? error.message.slice(0, 500) : "unknown",
        },
      }).catch(() => undefined);
      logger.error("ai.tag_suggestion.failed", {
        jobId: job.id,
        itemType: job.itemType,
        itemId: job.itemId,
        reason: error instanceof Error ? error.message : "unknown",
      });
    }
  }

  return { processed, failed, disabled: false };
}
