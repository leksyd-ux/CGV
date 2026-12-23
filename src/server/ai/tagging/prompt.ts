import type { MinimizedTagInput } from "@/server/ai/tagging/schema";

export const TAG_SUGGESTION_PROMPT_VERSION = "tag-suggestion.v1";
const DATA_START = "<<<ITEM_DATA_START>>>";
const DATA_END = "<<<ITEM_DATA_END>>>";

const SYSTEM = [
  "You suggest food/product tags for a household grocery app.",
  "Only choose tags from allowedTags. Never invent tags.",
  "Never make nutrient-content or health claims (no low sodium/high protein/low sugar/high fiber).",
  "Return strict JSON only.",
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
