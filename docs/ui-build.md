# UI Build Procedure: Phase 1 Screen Shells (Apple-style, Token-based)

> **Superseded in part (2026-12-12):** the owner decisions in
> `docs/decisions.md` replace the five-item tab bar and the standalone
> Kitchen/Pantry shells below. Primary navigation is Kitchen and Pantry only,
> and both storefronts open as dashboard modals (deep-linked as
> `/dashboard#kitchen` and `/dashboard#pantry`). Treat the screen inventory
> below as historical until this file is rewritten.

Owner: product owner. Executor: coding agent (Antigravity).
Purpose: build every Phase 1 screen as a professional, finished-looking shell. Logic, data, and real copy come later. Text and logos are placeholders that the owner can replace in one place.

Read this whole file before you start. Then read AGENTS.md, `PRD_v0.3_Household_Food_Pantry_App.md`, and every file in `docs/.agents/rules/`. Do not start C0 until the P0 and P1 items in the audit fix brief are merged.

---

## 0. Why this procedure looks like this

The research behind it:

- **Scope creep and destructive reverts are a known failure.** One coding agent exceeded its scope and then ran a revert that wiped uncommitted work, including its own AGENTS.md changes. This procedure bans destructive git commands and keeps each change small (see G1 to G4).
- **"Done" claims without evidence are the most common silent failure.** Agents say tests pass when they were never run. This procedure requires pasted gate output and screenshots for every checkpoint (see Section 10).
- **Small, verifiable steps with an explicit plan beat one large prompt.** Each checkpoint has a file allow-list, a gate, and a stop condition (see Section 7).
- **Apple's Human Interface Guidelines** set the rules for this look. The points we use: establish hierarchy, align elements and use indentation to show structure, use standard controls, support larger text sizes, keep tap targets large, and meet accessibility standards (developer.apple.com/design/human-interface-guidelines). Apple's system font, SF Pro, is proprietary, so we keep Fraunces and Nunito Sans from the token file. The Apple feel comes from spacing, hierarchy, restraint, and standard patterns, not from the typeface.
- **Food-delivery UI patterns that recur across the design community** (checked by searching Dribbble shot titles, not by reading full specs): onboarding flows, empty-state screens, order history, cart and checkout summaries, and dashboard cards and tables. Use these as pattern references only. Do not copy any specific shot.

If a source disagrees with the PRD or AGENTS.md, the PRD and AGENTS.md win.

---

## 1. Guardrails (apply at every checkpoint)

- **G1.** Work in the checkpoints in Section 7, in order. Do not start a checkpoint until the previous one passes its gate.
- **G2.** Commit at the end of each checkpoint on the branch `ui/phase-1-shells`. Never commit to `main` (GIT-01).
- **G3.** Never run `git reset --hard`, `git checkout --`, `git clean`, `git stash drop`, or any command that discards uncommitted work. If the tree is dirty and you do not know why, stop and ask (AGENTS 7).
- **G4.** Touch only the files listed for the current checkpoint. Anything else needs a stop-and-ask.
- **G5.** Do not add dependencies. Icon libraries, UI kits, animation libraries, and font packages are forbidden. Icons are hand-written inline SVG (Section 3.6). Only the allowed list in AGENTS.md Section 2 is permitted.
- **G6.** Do not invent copy, prices, counts, testimonials, statistics, sample orders, sample dishes, zones, or images. Empty states and placeholders only (CS-20, DS-20, R47, R49).
- **G7.** Do not add a form that submits. A form in a shell has its inputs disabled and its submit button disabled, with the reason shown.
- **G8.** Do not add server actions, route handlers, or database reads for a feature. Shells read only the session that already exists.
- **G9.** Use design tokens only. No hex values, no primitive variables, no raw pixel fonts in components (DS-02, DS-26). Use the role names mapped in `tailwind.config.ts`.
- **G10.** Show no placeholder price to a customer (DS-20, MON-14).
- **G11.** Show no AI score, band, or flag anywhere (DS-18, R23).
- **G12.** Every new route is protected by default. Customer routes inherit the guard in `src/app/(customer)/layout.tsx`. Admin and rider routes use the role guard (R30, CS-18).

---

## 2. Visual system (Apple-style, mapped to our tokens)

Build every shell from these rules. They are the only visual decisions the agent makes. If a screen needs something not listed here, stop and ask.

### 2.1 Surfaces and colour

| Use | Role name (Tailwind) | Token source |
|---|---|---|
| Page background | `bg-background` | beige-50 |
| Cards and grouped lists | `bg-surface` | beige-100 |
| Secondary fills (icon circles, chips) | `bg-surface-variant` | beige-200 |
| Primary action | `bg-primary`, text `text-on-primary` | yellow-400, ink-900 text |
| Body text | `text-text` | ink-900 |
| Muted text | `text-text-muted` | ink-600 (never ink-500 or lighter) |
| Dividers and card borders | `border-outline-variant` | beige-300 |
| Focus ring | `ring-focus` (2px, offset 2px) | ink-900 |
| Error text | `text-error` | error-600 |

Rules:
- Yellow is the main accent. One primary (yellow) action per screen. Everything else is outlined or text-only.
- Never use yellow as text on beige (DS-05).
- Never use ink-500 for text (DS-07).

### 2.2 Type

| Use | Token style |
|---|---|
| Screen title | `display-small` on mobile, `headline-large` on desktop |
| Section label (small caps feel) | `label-medium` in uppercase |
| Section heading | `headline-small` |
| Row title | `title-medium` |
| Body | `body-large` for empty-state copy, `body-medium` for lists |
| Prices | `price-small` or `price-large` (tabular numerals) |
| Captions | `body-small` (never below 12px, DS-28) |

Rules:
- Size text in rem, not fixed pixels, so larger text settings work (Dynamic Type principle).
- Do not set a fixed height on any element that holds text.
- Body text on ordering screens is at least 15px (DS-28).

### 2.3 Spacing and layout

- Side padding: `spacing-base-spacing` (16px) on mobile, `spacing-very-large-spacing` (32px) on desktop.
- Vertical gap between sections: `spacing-very-large-spacing` (32px).
- Gap inside a card: `spacing-large-spacing` (20px).
- Maximum content width on desktop: 1120px, centered.
- Align all text to one left edge per screen. Use indentation for sub-items (Apple layout guidance).
- Mobile: one column. Desktop: two columns only where a screen has two parts (for example checkout summary beside the form).

### 2.4 Shapes and depth

- Cards: `bg-surface`, `rounded-large` (20px), 1px `border-outline-variant`, `shadow` from `elevation-level-1`.
- Buttons: primary is `rounded-full`, minimum height 44px. Secondary is outlined with `border-outline`.
- Tap targets: at least 44 by 44 px (DS-11).
- Glass effect: only on the top bar and the bottom tab bar. Use a translucent `bg-background` at 80% with `backdrop-blur`. Labels must still meet 4.5:1 (check with the contrast test in C1).

### 2.5 Navigation

- **Mobile (below 768px):** bottom tab bar with five items: Kitchen, Pantry, Cart, Orders, Account. Each item has an icon and a label. Tab bar height is at least 56px. Respect the bottom safe area with `env(safe-area-inset-bottom)`.
- **Desktop (768px and up):** top bar with the same five items and the logo placeholder on the left.
- Current tab shows `text-text` and a filled icon. Other tabs show `text-text-muted`.
- Admin and rider use their own navigation (C4).

### 2.6 Icons

- Hand-written inline SVG in `src/components/ui/icons.tsx`. One file.
- 24 by 24 viewBox, stroke width 1.75, round caps and joins, `currentColor`.
- Only the icons the shells need: kitchen, pantry, cart, orders, account, chevron-right, plus, close, check, alert, and lock. Add nothing else.
- Icons are decorative (`aria-hidden="true"`) unless a label is missing. Then the icon needs an `aria-label`.

### 2.7 Empty states

Every empty state uses one component, `EmptyState`. It has:
1. An icon in a circle on `bg-surface-variant` (optional).
2. A title from `copy` (headline-small).
3. One line of body text from `copy` (text-muted).
4. At most one action. If the action is not ready, show it disabled, with the reason from `copy`.

No illustrations. No stock photos. No invented numbers.

### 2.8 Motion

- Page transitions and hover changes: 200ms, ease-out, opacity or translate only.
- Wrap every animation in `@media (prefers-reduced-motion: no-preference)`. Under reduced motion, turn animations off.
- No looping animations.

### 2.9 Forms (in shells)

- Every field has a visible label. Placeholder text is not a label (DS-13).
- Inputs and buttons are disabled in shells (G7). The disabled reason is shown as text under the form.
- Errors use `text-error` and name the problem. Colour is never the only signal (DS-13).

---

## 3. Copy and brand: where text and logos live

The owner must be able to change text and the logo without touching layout code. So:

### 3.1 `src/config/copy.ts`

One object. Keys grouped by screen. Every user-visible string on every screen comes from here. Example:

```ts
export const copy = {
  kitchen: {
    title: "Kitchen",
    emptyTitle: "The menu is not published yet.",
    emptyBody: "Check back soon.",
    emptyAction: null,
  },
  // ... one block per screen
} as const;
```

Rules for values:
- Use text the PRD supports. Where the PRD gives no text, use `PLACEHOLDER(copy:<screen>.<key>)`.
- Never write marketing claims. Never write a number that is not in the PRD.
- The launch gate (not this phase) fails the build if any value starts with `PLACEHOLDER(`.

### 3.2 `src/config/brand.ts`

```ts
export const brand = {
  productName: "PLACEHOLDER(name)", // A-26: name not chosen
  tagline: "PLACEHOLDER(tagline)",
  logo: null, // set to an SVG component or image path when the owner supplies one
} as const;
```

- If `logo` is null, render `LogoPlaceholder`: a 40px square with a dashed `border-outline` and the text "Logo". Nothing else.
- Palette approval: approved by the owner on 2026-12-12 (DS-03); the file-header marker is retired.

### 3.3 Where copy is not allowed

- No string literal in JSX that a customer or admin reads. Use `copy.<screen>.<key>`.
- Exceptions: `aria-label` values for icons (use `copy` too), and developer-only error messages in logs.

---

## 4. Screen inventory

Every route below gets a shell in its checkpoint. "Shows" is the only content allowed.

### 4.1 Customer (C2 and C3)

| Route | PRD refs | Shows (until data exists) | Allowed controls |
|---|---|---|---|
| `/` | PRD Section 1 copy | One screen: logo placeholder, product name placeholder, the two services in one line each, one "Sign in" button | Sign in (link to `/sign-in`) |
| `/sign-in` | FR-001, FR-002, R32 | Sign-in form layout | Disabled form (G7). Link to sign up. Link to forgot password |
| `/sign-up` | FR-001, R32 | Sign-up form layout | Disabled form |
| `/forgot-password`, `/reset-password` | FR-001 | Form layout | Disabled form |
| `/verify-phone` | FR-002, Q8 | "Phone verification is not set up yet." | None active |
| `/onboarding` | FR-004, R39, PRD 7.5 | Four step layout: privacy notice, marketing choice (off by default), name, address. Only the step layout, no real steps logic | Disabled controls |
| `/dashboard` | FR-030 is admin only, so use the customer home shell | Welcome shell with the five section cards | Section cards (links) |
| `/kitchen` | FR-008, FR-009, FR-010, FR-013 | "The menu is not published yet." | None |
| `/pantry` | FR-016, FR-017, FR-018, FR-019 | "The catalog is not published yet." Filter bar layout (Dry, Wet, origin, price) disabled | Disabled filter chips |
| `/cart` | FR-022, R16 | "Your cart is empty." | Link to Kitchen and Pantry |
| `/checkout` | FR-023 to FR-029 | Layout only: order summary card (items, delivery fee, total, payment method), each with an empty value | Pay button disabled with reason "Checkout is not available yet." |
| `/orders` | FR-034 | "You have no orders yet." | None |
| `/orders/[id]` | FR-034, FR-035 | Layout only: status timeline placeholder, order summary placeholder | None |
| `/addresses` | FR-004, FR-005, A-25 | "No saved addresses." | Add address (disabled, reason: "Delivery areas are not set up yet.") |
| `/account` | FR-006, FR-007, R39 | Name and phone rows, marketing choice row (off) | Rows disabled |
| `/orders/[id]/claim` | FR-055 to FR-060 | Claim layout only: reason list, text box, photo slots (max 4), submit disabled | Submit disabled |

Do not build: reorder (FR-015), order notes (FR-014), live tracking (FR-034 beyond layout), email preferences (FR-046), or any Should or Could item beyond the layout.

### 4.2 Admin (C4, only after the owner approves)

| Route | PRD refs | Shows |
|---|---|---|
| `/admin` | FR-037 to FR-044 | Dashboard shell: cards for orders, stock, capacity, claims, tags |
| `/admin/dishes` | FR-037, FR-013 | Empty list |
| `/admin/products` | FR-038, FR-017 | Empty list |
| `/admin/windows` | FR-039, FR-053 | Empty capacity grid layout |
| `/admin/orders` | FR-041 | Empty table layout with filters (disabled) |
| `/admin/refunds` | FR-042, FR-059 | Empty claim queue layout |
| `/admin/tags` | FR-040 | Empty review queue layout |
| `/admin/audit` | FR-044 | Empty log layout |
| `/admin/incidents` | FR-050 | Empty layout |

Every admin route calls the role guard before rendering (R30).

### 4.3 Rider (C4, only after the owner approves)

| Route | PRD refs | Shows |
|---|---|---|
| `/rider` | FR-030, FR-031, FR-032 | Empty dispatch list: "No deliveries assigned." |
| `/rider/deliveries/[id]` | FR-032, FR-033, FR-035 | Layout only: address, items, phone, stage buttons (disabled), COD proof fields (disabled) |

Every rider route calls the role guard before rendering (R30).

---

## 5. Screen spec template

The agent fills this in for every screen before it writes JSX. Save it in `docs/ui/<route-name>.md`. Do not skip any field.

```markdown
# Screen: <route>

Purpose (one sentence, from the PRD):
PRD refs:
Role and guard:
States to build: empty / loading / error / success (shell state shown first)
Copy keys used (copy.ts):
Components used (from src/components/ui):
Controls, and why each is disabled:
Navigation in and out:
Non-goals (what this screen must not do):
Tokens used (role names only):
Breakpoints checked: 360px, 768px, 1440px
Tests to write:
Screenshot names:
```

---

## 6. Components to build (C1)

Build these in `src/components/ui/`. Each one is presentational only, takes props, and does no data access (G8, DS-01, G-01).

| Component | Purpose | Notes |
|---|---|---|
| `Page` | Page wrapper with max width and side padding | Props: `title`, `children` |
| `Section` | Section label plus content | Label is `label-medium`, uppercase |
| `Card` | Surface card | Radius, border, shadow per 2.4 |
| `ListGroup` and `ListRow` | Grouped list (Apple style) | Row min height 56px; separators; optional chevron; optional disabled state |
| `Button` | Variants: primary, secondary, text | Min 44px tall; focus ring; disabled state shows the reason beside it |
| `Badge` | Status label | Uses success or error containers; text always present |
| `EmptyState` | Section 2.7 | Props: `title`, `body`, `action?` |
| `TextInput` | Labelled input | Error message linked with `aria-describedby` |
| `SegmentedControl` | Two or three options | Used for Kitchen and Pantry filters later |
| `TabBar` | Mobile bottom navigation | Safe-area padding; `aria-current` on the active item |
| `TopNav` | Desktop navigation | Same five items |
| `LogoPlaceholder` | Section 3.2 | Dashed square |
| `Icon` | Icons from `icons.tsx` | `aria-hidden` by default |

Do not build a component the screens above do not use.

---

## 7. Checkpoints

Every checkpoint ends with the same gate:

```
npm run typecheck
npm run lint
npm run test
npm run build
npm run test:e2e
```

Plus the screenshot step in Section 8. Paste the real output into the report. A checkpoint is done only when every command passes.

### C0. Baseline (no product code changes)

Allowed files: `docs/ui-audit.md`, `docs/ui-baseline/`, `tests/e2e/screenshots.spec.ts`.

1. Run the gate. Record the output.
2. Write `tests/e2e/screenshots.spec.ts`. It visits every route that exists today at 360px and 1440px and saves a screenshot to `docs/ui-baseline/`.
3. Write `docs/ui-audit.md`. For each existing page, note: what it shows, what is wrong against this procedure, and which checkpoint fixes it.
4. Commit: `ui: checkpoint C0, baseline`.

Stop if the baseline gate fails. Do not fix anything in C0.

### C1. Tokens and primitives

Allowed files: `src/components/ui/**`, `src/components/ui/icons.tsx`, `src/config/copy.ts` (new, with keys for components only), `src/config/brand.ts` (new), `tailwind.config.ts` (role mapping only), `tests/unit/ui-*.test.tsx`, `tests/unit/ui-contrast.test.ts`.

1. Create `src/config/brand.ts` and `src/config/copy.ts` using Section 3. Use only the keys the components need.
2. Build the components in Section 6. Use role names only (G9).
3. Build `icons.tsx` with the icons in 2.6 only.
4. Write `tests/unit/ui-contrast.test.ts`. It reads the token values from `src/config/design-tokens.json`, then checks these pairs and fails if any is below the minimum:
   - `text` on `background` and `surface`: at least 4.5:1
   - `text-muted` on `background`, `surface`, and `surface-variant`: at least 4.5:1
   - `on-primary` on `primary`: at least 4.5:1
   - `focus` on `background`: at least 3:1
   - `error` on `background`: at least 4.5:1
   - Yellow (`primary`) used as text on `background`: must fail (this test checks that the rule holds, DS-05).
5. Write one render test per component in `tests/unit/ui-*.test.tsx`. Each test checks the role, the label, and the disabled reason where one exists.
6. Commit: `ui: checkpoint C1, primitives`.

Stop if a component needs a dependency, or a token is missing from `design-tokens.json`.

### C2. Shell and navigation

Allowed files: `src/app/(customer)/layout.tsx`, `src/components/dashboard/**`, `src/config/navigation.ts` (new), `tests/e2e/shell.spec.ts`, `tests/unit/ui-shell.test.tsx`.

1. Add the session guard in `src/app/(customer)/layout.tsx` (P1-4 in the audit). Use `requireCustomerSession`. Do not guard the marketing page or the `(auth)` group.
2. Build the shell: `TabBar` on mobile, `TopNav` on desktop, `Page` wrapper.
3. Put the five navigation items in `src/config/navigation.ts`. Labels come from `copy`.
4. Test: an unauthenticated request to each customer route redirects to `/sign-in`. The active tab has `aria-current="page"`. The tab bar does not cover page content (add bottom padding equal to the bar height).
5. Commit: `ui: checkpoint C2, shell`.

### C3. Customer shells

Allowed files: `src/app/(customer)/**` (only the routes in Section 4.1), `src/app/(auth)/**` (visual only, no logic change), `src/app/page.tsx` (marketing rebuild to one screen), `src/features/**` (no changes), `tests/e2e/customer-shells.spec.ts`, `tests/unit/ui-customer-*.test.tsx`, `docs/ui/*.md`.

1. For each route in 4.1, fill in the spec template (Section 5) and save it in `docs/ui/`. Read the spec before writing JSX.
2. Build the marketing page as one screen at 100vh. No scroll sections, no testimonials, no step buttons. Copy from PRD Section 1 only. Use `LogoPlaceholder` and the placeholder product name. One yellow button: Sign in. This replaces the current hero and testimonial layout. (The audit found those sections, P1-7.)
3. Build the auth screens to match the system: `Page`, `Card`, `TextInput`, `Button`. Keep the existing server actions and logic. Only change layout and classes. Inputs stay disabled only where the page is a shell. Do not disable the real sign-in form if it already works (check with the owner first).
4. Build onboarding as four steps in one `Card` with a progress indicator. Steps and copy from the PRD. Do not change the saving logic that already exists (P2 items in the audit are separate).
5. Build each route in 4.1 as a shell, following its row in the table.
6. Test: every route renders at 360px and 1440px with no horizontal scroll. Every disabled control shows its reason. Every empty state renders its `EmptyState` with the copy key.
7. Commit: `ui: checkpoint C3, customer shells`.

Stop if a shell would need data, a form that submits, or a value not in the PRD.

### C4. Admin and rider shells (owner approval first)

Do not start C4 until the owner says yes in writing. Record the approval in `docs/decisions.md`.

Allowed files: `src/app/(admin)/**`, `src/app/(rider)/**`, `src/components/admin/**`, `src/components/rider/**`, `tests/e2e/admin-rider-shells.spec.ts`.

1. Add a role guard for admin and rider routes. Use the existing role logic. Test that a customer gets a redirect or a 403 page on every `/admin` and `/rider` route (R30).
2. Build the shells in Section 4.2 and 4.3 with the same components.
3. Admin and rider navigation is separate from customer navigation.
4. Commit: `ui: checkpoint C4, admin and rider shells`.

### C5. Copy and brand externalization

Allowed files: all files under `src/app/**` and `src/components/**` (text changes only), `src/config/copy.ts`, `src/config/brand.ts`.

1. Run this search and move every user-visible string into `copy.ts`:
   ```
   rg '>[^<{]*[A-Za-z][^<{]*<' src/app src/components
   ```
   Also check attribute text such as `placeholder=`, `title=`, and `alt=`.
2. Every remaining literal string must be an allowed exception from Section 3.3.
3. Run the search again and paste the output. The second run must show only exceptions.
4. Confirm every `PLACEHOLDER(` value in `copy.ts` and `brand.ts` is listed in `docs/ui-placeholders.md` with its key and the question it waits on.
5. Commit: `ui: checkpoint C5, copy externalized`.

### C6. Verification and handoff

Allowed files: `tests/e2e/**` (fixes only), `docs/ui-report.md` (new).

1. Run the full gate and the screenshot run at 360px, 768px, and 1440px for every route.
2. Check each screenshot against Section 2 by hand. Record any mismatch.
3. Run the keyboard check: Tab through each page once. Every control gets a visible focus ring.
4. Run the tap-target check: every interactive element is at least 44 by 44 px.
5. Write `docs/ui-report.md` using the format in Section 9.
6. Commit: `ui: checkpoint C6, verified shells`.

---

## 8. Screenshot and visual check

Run this at the end of each checkpoint and again at C6.

- Viewports: 360 by 740, 768 by 1024, 1440 by 900.
- Save to `docs/ui-screens/<checkpoint>/<route>-<viewport>.png`.
- For each screenshot, check by eye:
  - One primary yellow action at most.
  - No yellow text on beige.
  - Section gaps look even.
  - Text is left-aligned to one edge.
  - Nothing is cut off at 360px.
  - No placeholder price is visible.
  - No invented number is visible.
- Note each check in the report. "Looks fine" without a list is not evidence.

---

## 9. Stop conditions

Stop, write one question, and wait for an answer when:

- A screen needs a dependency, an icon library, or a UI kit.
- A screen needs data, a submitting form, or a server action that does not already exist.
- A value is needed that the PRD does not give. Use a placeholder and ask.
- A test fails and the fix would change business logic.
- A git command would discard uncommitted work (G3).
- A file outside the checkpoint's allow-list must change.
- Admin or rider work is about to start without owner approval (C4).
- The placeholder count in `docs/ui-placeholders.md` grows by more than the screens in the current checkpoint.

---

## 10. Report format

Every checkpoint ends with this report. Put it in `docs/ui-report.md` under a heading for the checkpoint.

```
Checkpoint: C_
Branch and commit:
Files changed (list):
Screens touched (routes):
Gate output (paste the summary line of each command):
Screenshots (paths):
Manual checks (list, from Section 8):
Placeholders added (keys):
Rule IDs touched:
Questions raised (or none):
Result: pass / fail (if fail, what failed and why)
```

A report with "all tests pass" and no pasted output is a failed report.

---

## 11. Kickoff prompt for the coding agent

Paste this into Antigravity after this file is in `docs/ui-build.md`.

```
Read these, in this order, before you write any code:
1. AGENTS.md
2. PRD_v0.3_Household_Food_Pantry_App.md
3. Every file in docs/.agents/rules/
4. docs/ui-build.md (this procedure)
5. The skills in docs/.agents/skills/, especially customer-screen-build and implement-requirement

Then reply with:
- The checkpoint you are starting (C0 to C6).
- The files you are allowed to change for that checkpoint.
- The R-numbers and rule IDs in scope.

Rules that override everything else:
- Follow the checkpoints in order. Stop at the end of each one until the gate passes and the report is written.
- Do not add dependencies. Icons are hand-written SVG.
- Do not invent copy, prices, counts, testimonials, or sample data. Use the copy keys and placeholders.
- Do not run any git command that discards uncommitted work.
- If something is unclear or missing from the PRD, stop and ask. Do not guess.

Start with C0.
```