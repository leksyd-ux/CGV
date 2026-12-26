import { readFileSync } from "node:fs";
import path from "node:path";

export type AiProviderName = "claude" | "deepseek";

export type AiClientCapabilities = {
  supportsStructuredOutput: boolean;
  supportsImages: boolean;
  maxInputBytes: number;
  maxOutputTokens: number;
};

export type AiClientRequest = {
  promptVersion: string;
  systemPrompt: string;
  userPayload: string;
  imageCount: number;
  strictRetry: boolean;
  signal: AbortSignal;
};

export type AiClientResponse =
  | {
      ok: true;
      provider: AiProviderName;
      modelVersion: string;
      rawJson: unknown;
      inputTokens?: number;
      outputTokens?: number;
    }
  | {
      ok: false;
      errorType: "timeout" | "provider_error" | "unsupported_input";
      modelVersion: string;
    };

export type AiClient = {
  provider: AiProviderName;
  modelVersion: string;
  capabilities: AiClientCapabilities;
  assessComplaint: (request: AiClientRequest) => Promise<AiClientResponse>;
};

export type AiComplaintsConfig = {
  enabled: boolean;
  provider: AiProviderName;
  modelVersion: string;
};

/**
 * AIP-29, D-C6: Refuse to enable the AI complaints worker unless docs/decisions.md
 * records written approval for Q28.
 */
export function hasApprovedQ28InDecisions(decisionsMarkdown: string): boolean {
  const lines = decisionsMarkdown.split(/\r?\n/);
  return lines.some(
    (line) =>
      /\bQ28\b/.test(line) &&
      /\bapproved\b/i.test(line) &&
      !/not yet approved/i.test(line) &&
      !/PLACEHOLDER\(Q28\)/i.test(line),
  );
}

export function loadAiComplaintsConfig(
  env: Record<string, string | undefined> = process.env,
  decisionsContent?: string,
): AiComplaintsConfig {
  const enabled = env.AI_COMPLAINTS_ENABLED === "true";
  const rawProvider = env.AI_PROVIDER?.trim().toLowerCase();
  const provider: AiProviderName =
    rawProvider === "deepseek" || rawProvider === "openai-compatible"
      ? "deepseek"
      : "claude";
  const modelVersion = env.AI_MODEL?.trim() ?? "";

  if (enabled) {
    const markdown =
      decisionsContent ??
      readFileSync(path.join(process.cwd(), "docs", "decisions.md"), "utf8");
    if (!hasApprovedQ28InDecisions(markdown)) {
      throw new Error(
        "AI_COMPLAINTS_ENABLED=true requires written Q28 approval in docs/decisions.md (AIP-29, D-C6).",
      );
    }
    if (!modelVersion) {
      throw new Error(
        "AI_MODEL must be set in configuration when AI_COMPLAINTS_ENABLED=true (AIP-10).",
      );
    }
  }

  return { enabled, provider, modelVersion };
}
