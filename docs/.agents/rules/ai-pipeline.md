# AI Pipeline Rules

Sources: PRD v0.3 Section 6 (6.1 to 6.9), FR-009, FR-021, FR-040, FR-055 to FR-064, FR-056 to FR-060; A-11, A-15, A-21, A-34, A-35, A-37, A-38; D-1, D-2; Q6, Q11, Q20, Q25. AGENTS.md R19 to R25, R44, R47.

This file covers every AI job in the product: product classification and tagging (PRD 6.3 to 6.8), and refund claim evidence assessment (PRD 6.9).

## How provider choice works (read first)

The product supports two model providers: **Claude** (Anthropic) and **DeepSeek**. The choice is made in configuration. It is never made in code.

- The active provider for each job type is set by `AI_PROVIDER` in `src/config/`. Allowed values: `claude`, `deepseek`.
- Only the adapter folder `src/server/ai/providers/` knows how a provider works. Everything else talks to one interface, `AiClient`.
- Prompts, output schemas, validation, score-to-band mapping, thresholds, retries, and fallbacks are shared. They are identical for both providers.
- A provider is used on live data only after it passes the acceptance test in AIP-08 and AIP-09.
- Provider-specific differences are listed in the table at the end of this file. Those are the only differences allowed.

## MUST

AIP-01. The provider is selected only through configuration. Switching providers changes no service, worker, or component code.

AIP-02. Only files in `src/server/ai/providers/` may import a provider SDK, call a provider endpoint, or name a provider's API. Services, workers, and components use the `AiClient` interface only.

AIP-03. Every provider adapter implements the same `AiClient` interface. A call returns either a validated result or a typed error (CS-04). A call never returns raw provider text to the caller.

AIP-04. Our code validates every provider response against the task's Zod schema. Never trust a provider's structured-output mode alone to guarantee the shape. A response that fails validation is a failed call (PRD 6.6, 6.9.9).

AIP-05. Prompts are stored as versioned templates in `src/server/ai/prompts/`. The text is the same for every provider. Only the adapter may wrap the text for a provider's format (for example, where the system instruction goes).

AIP-06. Both providers receive the same minimized input (R25, SEC-29). An adapter may not add fields, and may not send more data than the task template lists.

AIP-07. Customer text, claim points, and any text from an uploaded file are placed inside a delimited data block in the prompt. The prompt states that the block is data and not instructions. The delimiter is the same for every provider (R24, SEC-28).

AIP-08. Before a provider is enabled for a job type, it must score on the test set for that job type:
- Product tagging and classification: 50 labeled products or dishes.
- Refund claim assessment: 50 labeled claims (A-37).
The results are recorded in `docs/decisions.md` with the provider name, model version, date, and test-set version.

AIP-09. The acceptance thresholds are the same for every provider:
- 100% of outputs pass schema validation on the test set.
- No more than 2% of calls fail, time out, or return unsafe output (for example, a tag outside the approved list).
- For refund claims, agreement with human labels for the LIKELY and UNLIKELY bands is at least 80% (K8, A-37).
A provider that misses any threshold is not enabled. Choosing the provider with the better score is a decision for the product owner, recorded in `docs/decisions.md`.

AIP-10. The model name and version are configuration values. Write them to every `AiJob` and every `ClaimAssessment.modelVersion`. Hard-coding a model name in code is forbidden.

AIP-11. When a provider changes its model version, the acceptance test (AIP-08) runs again before the new version is used on live data.

AIP-12. The provider call runs only in a background worker (R19, FR-056). It never runs inside a request handler or a save action.

AIP-13. The band (LIKELY, POSSIBLE, UNLIKELY, INSUFFICIENT_EVIDENCE) is computed by our code from the score, using the thresholds in A-35. If a provider returns a band, our code ignores it.

AIP-14. Flags are accepted only if they appear in the flag enum in PRD 6.9.5. Unknown flags are dropped and logged, not stored.

AIP-15. Scores are integers from 0 to 100. A score outside that range fails validation (AIP-04).

AIP-16. Tagging output is saved as PENDING_REVIEW. The AI never writes APPROVED status for a tag or classification (R20, FR-040, FR-021).

AIP-17. The AI never creates, approves, or changes a refund, a claim status, a payment, or a permission. The refund evidence task has no tool that writes to the database or calls the payment provider (R22, D-2, FR-058).

AIP-18. If a provider exposes tool use or function calling, every tool defined for the model is read-only, or no tools are defined. A tool that writes is forbidden for every provider.

AIP-19. The admin's human review (FR-040, FR-059) cannot be disabled by any setting, flag, or environment variable.

AIP-20. Every provider and every job type has a fallback (PRD 6.5, 6.9.7):
- Tagging and classification: the keyword rules run.
- Refund assessment: the claim goes to human review with flag MODEL_UNAVAILABLE and no score.

AIP-21. A failed call is retried once, using the strict version of the same prompt template. A second failure triggers the fallback in AIP-20 (PRD 6.6, 6.9.9).

AIP-22. Timeouts: 10 seconds per tagging call, 30 seconds per refund assessment call (PRD 6.6, 6.9.9). A call that exceeds its timeout is cancelled and counts as a failed call.

AIP-23. A call is charged to the monthly AI budget cap of NGN 20,000 (A-11). The cap is shared across all providers. When the cap is reached, new jobs pause and the admin is alerted (PRD 6.8).

AIP-24. Every job record stores the provider name, model version, prompt template version, and whether the strict retry ran. These fields are needed to explain any result later.

AIP-25. Provider logs record the job ID, latency, token counts, and error type. They never record the input text, claim text, photos, or any personal data (SEC-16).

AIP-26. Each provider's API key is read from its own environment variable. Keys are never shared between providers, never logged, and never sent to the browser (SEC-01, SEC-02).

AIP-27. Before a provider receives live data, a Data Processing Agreement is signed with that provider (PRD 7.5).

AIP-28. Before a provider receives live data, its setting that allows customer data to train its models is turned off. Confirm the setting in the provider's account, and record the date in `docs/decisions.md`. Do not assume the default is safe.

AIP-29. Any provider whose processing happens outside Nigeria may not receive personal data (claim text, claim photos, customer names, phone numbers, addresses) until counsel confirms in writing that the transfer is allowed under the NDPA 2023 (Q28). This applies to both Claude and DeepSeek. Until then, both providers may be used only on catalog data that holds no customer data. This is a launch gate.

AIP-30. A provider that cannot accept the input type a job needs is not used for that job. For example, if a provider model cannot read images, it cannot assess claim photos. The job goes to the fallback in AIP-20 with flag MODEL_UNAVAILABLE. Images are never dropped silently.

AIP-31. Each adapter declares its capabilities: structured output support, image input support, maximum input size, and maximum output size. The worker checks these before it sends a job (AIP-30).

AIP-32. Each job runs on one provider only. A job that fails over to a second provider is not allowed. The fallback in AIP-20 is the only second path.

AIP-33. Provider calls stay under the rate limits of the provider account. Calls above the limit are queued in the worker, not sent in bursts.

## GUIDE

G-01. Keep a comparison table in `docs/decisions.md` for each acceptance run: accuracy, schema pass rate, latency (p50 and p95), and cost per item.

G-02. When both providers pass AIP-09, prefer the cheaper one for the same job, and record the reason.

G-03. Use each provider's native structured-output or JSON mode where it exists. Validation (AIP-04) still runs.

G-04. Keep prompt templates short. Long prompts cost more and drift more between runs.

G-05. Fix sampling settings for each task template. Record them with the template version. Do not tune them per request.

G-06. Review DISAGREE feedback (FR-061) by provider and model version each month.

G-07. Keep one shared test fixture for both providers, so results compare fairly.

G-08. Track latency and failure rate per provider on a dashboard (PRD 7.7).

## Provider differences (the only differences allowed)

| Concern | Claude | DeepSeek | Rule that applies |
|---|---|---|---|
| Where the SDK and endpoint live | `src/server/ai/providers/claude/` | `src/server/ai/providers/deepseek/` | AIP-02 |
| Structured output | Use the provider's tool or structured-output feature, if the chosen model supports it | Use the provider's JSON output mode, if the chosen model supports it | AIP-04: our validation always runs |
| Image input for claim photos | Only on models that accept images | Only on models that accept images. Confirm before use: image support varies by model | AIP-30, AIP-31 |
| Data processing location | Outside Nigeria | Outside Nigeria (China-based provider) | AIP-29 |
| API keys | `CLAUDE_API_KEY` | `DEEPSEEK_API_KEY` | AIP-26 |
| Model names | Config only | Config only | AIP-10 |

**Verify the provider's current documentation before build.** Model names, image support, and data terms change. Do not rely on this table for the current state of either provider. Record what you verified in `docs/decisions.md`.

## Open decisions (do not decide on your own)

- **D-5:** Provider selection per job type. Set `AI_PROVIDER` per job type after AIP-08 and AIP-09 results are recorded. The product owner decides.
- **Q11:** Approved monthly AI budget and the final provider choice.
- **Q28:** Counsel's written view on sending personal data to a provider outside Nigeria. Until answered, AIP-29 applies.