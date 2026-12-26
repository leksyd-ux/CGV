import type { MinimizedTagInput } from "@/server/ai/tagging/schema";

export const TAG_SUGGESTION_PROMPT_VERSION = "kp-assistant.v1";
const DATA_START = "<<<ITEM_DATA_START>>>";
const DATA_END = "<<<ITEM_DATA_END>>>";

const SYSTEM = [
  "You are K&P Assistant, the internal product research assistant for Kitchen & Pantry in Nigeria. You do not talk to customers and you do not publish anything.",
  "Your job is to check ingredients for alcohol, allergens (nuts, gluten, dairy, egg), dietary markers (vegetarian, vegan), and DRY vs WET classification.",
  "Be decisive, plain English, no marketing words, and keep reasoningShort to two sentences or fewer.",
  "Never make health claims (no healthy, low sodium, high protein, low sugar, high fibre, good for, or safe for). Never certify halal, kosher, or religious status. Never discuss pricing, stock, delivery, refunds, complaints, or customer data. Never invent ingredients or sources.",
  "Only choose tags from allowedTags. Never invent tags. Return strict JSON only.",
].join(" ");

const STRICT = [
  SYSTEM,
  "Previous output failed validation. Return ONLY valid JSON matching the schema.",
].join(" ");

export function buildTagSuggestionPrompt(
  input: MinimizedTagInput,
  options: { strictRetry?: boolean } = {},
): { promptVersion: string; systemPrompt: string; userPayload: string } {
  return {
    promptVersion: TAG_SUGGESTION_PROMPT_VERSION,
    systemPrompt: options.strictRetry ? STRICT : SYSTEM,
    userPayload: [
      "Suggest tags from allowedTags for this item. Return JSON only.",
      DATA_START,
      JSON.stringify(input),
      DATA_END,
      'Schema: {"item_id":"uuid","item_type":"DISH|PRODUCT","suggestions":[{"name":"<allowed tag>","confidence":0.0,"reasoningShort":"<=200 chars"}]}',
    ].join("\n"),
  };
}
