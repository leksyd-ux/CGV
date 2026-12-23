import type {
  AiClient,
  AiClientRequest,
  AiClientResponse,
  AiComplaintsConfig,
} from "@/server/ai/complaints/client";

type JsonValue = unknown;

function asObject(value: JsonValue): Record<string, JsonValue> | null {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, JsonValue>)
    : null;
}

function extractTextFromOpenAiCompatible(payload: JsonValue): string | null {
  const root = asObject(payload);
  const choices = Array.isArray(root?.choices) ? root.choices : [];
  const first = asObject(choices[0]);
  const message = asObject(first?.message);
  const content = message?.content;
  if (typeof content === "string") return content;
  if (Array.isArray(content)) {
    const text = content
      .map((part) => {
        const obj = asObject(part);
        return obj?.type === "text" && typeof obj.text === "string"
          ? obj.text
          : "";
      })
      .join("")
      .trim();
    return text || null;
  }
  return null;
}

function extractTextFromAnthropic(payload: JsonValue): string | null {
  const root = asObject(payload);
  const content = Array.isArray(root?.content) ? root.content : [];
  const text = content
    .map((part) => {
      const obj = asObject(part);
      return obj?.type === "text" && typeof obj.text === "string"
        ? obj.text
        : "";
    })
    .join("")
    .trim();
  return text || null;
}

function parseJsonText(text: string): unknown {
  const trimmed = text.trim();
  try {
    return JSON.parse(trimmed);
  } catch {
    const start = trimmed.indexOf("{");
    const end = trimmed.lastIndexOf("}");
    if (start >= 0 && end > start) {
      return JSON.parse(trimmed.slice(start, end + 1));
    }
    throw new Error("invalid_json");
  }
}

async function postJson(
  url: string,
  headers: Record<string, string>,
  body: unknown,
  signal: AbortSignal,
): Promise<JsonValue> {
  const res = await fetch(url, {
    method: "POST",
    headers: { "content-type": "application/json", ...headers },
    body: JSON.stringify(body),
    signal,
  });
  const text = await res.text();
  if (!res.ok) {
    throw new Error(`provider_http_${res.status}:${text.slice(0, 200)}`);
  }
  return text ? (JSON.parse(text) as JsonValue) : null;
}

export function createComplaintAiClient(
  config: AiComplaintsConfig,
  env: Record<string, string | undefined> = process.env,
): AiClient | null {
  if (!config.enabled || !config.modelVersion) return null;

  const apiKey = env.AI_API_KEY?.trim();
  if (!apiKey) return null;

  if (config.provider === "claude") {
    return {
      provider: "claude",
      modelVersion: config.modelVersion,
      capabilities: {
        supportsStructuredOutput: false,
        supportsImages: false,
        maxInputBytes: 200_000,
        maxOutputTokens: 800,
      },
      async assessComplaint(request: AiClientRequest): Promise<AiClientResponse> {
        try {
          const payload = await postJson(
            env.AI_BASE_URL?.trim() || "https://api.anthropic.com/v1/messages",
            {
              "x-api-key": apiKey,
              "anthropic-version": "2023-06-01",
            },
            {
              model: config.modelVersion,
              max_tokens: 800,
              system: request.systemPrompt,
              messages: [{ role: "user", content: request.userPayload }],
            },
            request.signal,
          );
          const text = extractTextFromAnthropic(payload);
          if (!text) {
            return {
              ok: false,
              errorType: "provider_error",
              modelVersion: config.modelVersion,
            };
          }
          return {
            ok: true,
            provider: "claude",
            modelVersion: config.modelVersion,
            rawJson: parseJsonText(text),
          };
        } catch (error) {
          return {
            ok: false,
            errorType:
              error instanceof Error && error.name === "AbortError"
                ? "timeout"
                : "provider_error",
            modelVersion: config.modelVersion,
          };
        }
      },
    };
  }

  // openai-compatible (OpenAI / OpenRouter / Gemini OpenAI endpoint / local gateway)
  const baseUrl = (
    env.AI_BASE_URL?.trim() || "https://api.openai.com/v1"
  ).replace(/\/$/, "");
  return {
    provider: config.provider,
    modelVersion: config.modelVersion,
    capabilities: {
      supportsStructuredOutput: false,
      supportsImages: false,
      maxInputBytes: 200_000,
      maxOutputTokens: 800,
    },
    async assessComplaint(request: AiClientRequest): Promise<AiClientResponse> {
      try {
        const payload = await postJson(
          `${baseUrl}/chat/completions`,
          { authorization: `Bearer ${apiKey}` },
          {
            model: config.modelVersion,
            temperature: 0,
            response_format: { type: "json_object" },
            messages: [
              { role: "system", content: request.systemPrompt },
              { role: "user", content: request.userPayload },
            ],
          },
          request.signal,
        );
        const text = extractTextFromOpenAiCompatible(payload);
        if (!text) {
          return {
            ok: false,
            errorType: "provider_error",
            modelVersion: config.modelVersion,
          };
        }
        return {
          ok: true,
          provider: config.provider,
          modelVersion: config.modelVersion,
          rawJson: parseJsonText(text),
        };
      } catch (error) {
        return {
          ok: false,
          errorType:
            error instanceof Error && error.name === "AbortError"
              ? "timeout"
              : "provider_error",
          modelVersion: config.modelVersion,
        };
      }
    },
  };
}
