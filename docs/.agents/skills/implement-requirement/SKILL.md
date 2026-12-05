---
name: implement-requirement
description: Use for any task that names an FR-### ID or a requirement from the Phase 1 Must list. Trigger words: implement, build, FR-, requirement, acceptance criteria, feature task, Must requirement, Phase 1. Load at the start of every feature task, before any code is written.
---

# Implement a Requirement

This skill teaches the loop for building one requirement from the PRD. The laws live in AGENTS.md (Sections 2, 3, 4, 6, 7) and in the rules files: coding-standards.md (CS), database-schema.md (DB), security.md (SEC), money-and-billing.md (MON), uploads-and-storage.md (UPL), ai-pipeline.md (AIP), design-system-rule.md (DS), git-conventions.md (GIT).

## Steps

1. Read the requirement. Open PRD v0.3 Section 5 and find the FR ID. Copy its text, priority, and acceptance criteria into your task notes.
2. Check the phase. If the priority is Should or Could, or the ID is not in the Phase 1 list in AGENTS.md Section 1, stop. Report it. Do not build it (CS-22, R47).
3. List the rules. Find every rule ID in AGENTS.md Section 3 that the requirement touches. Then open the matching rules file for that domain. Write the list in your task notes.
4. Check placeholders and open questions. Search AGENTS.md Section 7 for each open question the requirement depends on. If one applies, use the placeholder value and mark it `PLACEHOLDER(Qn)` (CS-20, R49).
5. Pick the layers. Decide the feature folder under `src/features/<feature>/` and the repository functions under `src/server/db/` (AGENTS 4.1, 4.3). Keep business rules in `service.ts`.
6. Write the tests first. Turn each acceptance criterion into one test. Name each test with the FR ID (CS-09). Add concurrency and money tests where the rules require them (CS-10, CS-11).
7. Write the service. Put the business rule in `service.ts`. Return a typed result for expected failures (CS-04).
8. Write the repository. Use Prisma in `src/server/db/` only (CS-15). Put money in kobo (MON-01).
9. Write the route handler or server action. Check the role first (CS-18). Validate input with Zod (CS-19). Call the service. Return the typed result.
10. Write the UI last. Follow `customer-screen-build` or `admin-data-change` when the requirement has a screen.
11. Run the gates in this order: `npx prisma validate`, `npx tsc --noEmit`, `npm run lint`, `npm run test`, `npm run build` (AGENTS 6).
12. Work through the done checklist in AGENTS 6. Fill in the report format. Do not mark the task done if any gate fails.

## Code skeleton

```ts
// src/features/cart/service.ts
export type Result<T> = { ok: true; data: T } | { ok: false; error: string };

export async function addToCart(input: AddToCartInput, ctx: Ctx): Promise<Result<CartItem>> {
  // FR-013: sold-out dishes cannot be added.
  const dish = await repo.findPublishedDish(input.dishId);
  if (!dish) return { ok: false, error: "This dish is not available." };
  if (dish.isSoldOut) return { ok: false, error: "This dish is sold out." };
  return { ok: true, data: await repo.addCartItem(ctx.userId, input) };
}
```

```ts
// src/features/cart/actions.ts
"use server";
export async function addToCartAction(raw: unknown) {
  const ctx = await requireRole(["CUSTOMER"]); // CS-18
  const input = addToCartSchema.parse(raw);    // CS-19
  return addToCart(input, ctx);
}
```

## Traps

- Building a Should or Could item because it looks easy (R47).
- Putting a business rule in a component or a route file (CS-17).
- Writing code before the tests exist.
- Trusting a price, total, role, or ID sent by the client (R2, SEC-04).
- Inventing a field, a limit, or a rule that the PRD does not state.
- Marking a task done with a failing gate.

## Verify before done

- [ ] Every acceptance criterion has a test. Test names include the FR ID.
- [ ] Each role-protected path has a test for a wrong role.
- [ ] Money tests check kobo values, not floats.
- [ ] Concurrency tests run two competing requests, if the requirement touches stock, capacity, or a job.
- [ ] No placeholder is shown to a customer.
- [ ] All five gates pass.
- [ ] The report lists the FR IDs, rule IDs, placeholders, and files changed.

Tests to write: one happy-path test per acceptance criterion, one invalid-input test (Zod), one wrong-role test, and one test per touched rule ID.