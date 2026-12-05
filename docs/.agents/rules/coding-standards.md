# Coding Standards

Sources: AGENTS.md Section 5 and R47. PRD v0.3.

**MUST rules:** breaking one means the task failed, even if the feature works.
**GUIDE rules:** preferences. Do not block a task on them. Mention them in review.

## MUST

CS-01. TypeScript runs in strict mode. `npx tsc --noEmit` reports zero errors.

CS-02. No `@ts-ignore` and no `@ts-expect-error` in any file. Fix the type instead.

CS-03. No `any` in money, payment, stock, capacity, refund, auth, or permission code. Use a real type, or `unknown` with narrowing.

CS-04. Expected business failures return a typed result: `{ ok: true, data } | { ok: false, error }`. Examples: out of stock, claim window closed, minimum not met, COD not allowed, hold expired. Do not use thrown exceptions for these.

CS-05. No error is swallowed silently. Every caught error is either logged on the server or returned as a typed error.

CS-06. Customers never see a raw error, stack trace, SQL text, or internal ID.

CS-07. No `console.log` in committed code. Use the server logger. The logger must redact phone numbers, card data, secrets, OTP codes, signed URLs, and photo storage paths (SEC-16).

CS-08. `npm run lint` and `npm run build` report zero errors.

CS-09. Every Must requirement has at least one test. Test names include the requirement ID, for example `FR-019 decrements stock once on confirmation`.

CS-10. Money, stock, capacity, and refund rules are tested against a real test database. Do not mock the database for these rules.

CS-11. Every concurrency rule (AGENTS R15) has a test that runs two competing requests.

CS-12. No dependency is added unless it is on the allowed list in AGENTS.md Section 2. Any other addition needs approval recorded in `docs/decisions.md` first.

CS-13. Node.js runs on the current LTS release. The version is pinned in `.nvmrc` and in `package.json` under `engines`.

CS-14. The lockfile is committed. Never delete it to fix an install problem. Report the problem.

CS-15. Components never import Prisma, and never import anything under `src/server/` (AGENTS 4.1).

CS-16. Services never import React or Next.js request objects.

CS-17. Business rules (pricing, stock, capacity, refunds, eligibility) live in service files. Never write them inside a component or a route file.

CS-18. Every route handler and server action checks the caller's role before any other logic runs (AGENTS R30).

CS-19. Every route handler and server action validates its input with Zod before use.

CS-20. Every placeholder value is marked with `// PLACEHOLDER(Qn): <what it is>`. A placeholder is never a silent default.

CS-21. No dead code, no commented-out code, and no unused imports or variables in committed code.

CS-22. Build only the Phase 1 Must list (AGENTS Section 1). Do not build Should or Could items, or any item in the out-of-scope list (AGENTS R47).

## GUIDE

G-01. Functions aim for under 40 lines. Split a function that does two jobs.

G-02. Files aim for under 300 lines. Split by responsibility when a file grows past that.

G-03. Use named exports. Use default exports only where Next.js requires them.

G-04. Prefer `type` for unions and object shapes. Use `interface` when a shape must be extended.

G-05. Comments explain why, not what. Name the requirement ID when the reason is not obvious.

G-06. Use Prettier's defaults unless the repo config says otherwise.

G-07. Prefer Tailwind utility classes. Avoid inline style props except for values that are truly dynamic.

G-08. Keep error and status strings in one module, so wording stays consistent.