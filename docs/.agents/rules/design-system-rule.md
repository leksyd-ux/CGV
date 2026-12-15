# Design System Rules

Sources: PRD v0.3 Sections 7.4 (accessibility), 7.6 (devices), 8.4 (pricing), FR-016, FR-018, FR-023, FR-026, FR-059, FR-060. PRD v0.4 Membership Pass addendum (FR-065 to FR-076, Phase 2 pilot only). AGENTS.md Section 2 (Tailwind is locked) and R23, R52. Token file: `design-tokens.css` (version 1.1, owner-approved 2026-12-12). Typography: Fraunces for headings, Nunito Sans for body.

**Change from the previous version:** The brand placeholder (old DS-03) is resolved. Brand values now come from `design-tokens.css`: beige surfaces, yellow as the main accent. The owner approved the palette on 2026-12-12 (`docs/decisions.md`).

## MUST

DS-01. Styling uses Tailwind CSS utility classes only. No CSS-in-JS, no second UI styling library, and no inline `style` props except for values that are truly dynamic.

DS-02. All colours, spacing, radius, elevation, and type styles come from `design-tokens.css`. The file is loaded once, in the root layout. Tailwind maps these variables in `tailwind.config.ts` under `theme.extend`. Components use the mapped class names (for example `bg-primary`, `text-muted`, `bg-surface`). Components never use a raw hex value or a primitive colour variable.

DS-03. The brand palette in `design-tokens.css` is final. The owner approved it on 2026-12-12 (`docs/decisions.md`), and the `PLACEHOLDER(brand-approval)` file-header marker is retired. A future palette change is a logged decision under this rule, not a silent edit.

DS-04. Yellow is the main accent: primary buttons, the active state of navigation, and key highlights. Beige is the main surface: page background and cards.

DS-05. Yellow is never used as text on a beige or white background. Its contrast is about 1.5:1, far below the 4.5:1 requirement (PRD 7.4). Yellow text is allowed only on a dark fill, and only when the contrast is verified.

DS-06. Text on the primary (yellow) fill uses the `on-primary` role, which is ink-900 (about 10.6:1). Do not place white text on yellow.

DS-07. Muted or secondary text uses the `text-muted` role, which is ink-600 (about 7:1 on beige-100). Do not use ink-500 or lighter for any text that must be read.

DS-08. Focus rings use the `focus` role (ink-900, 2px, with a 2px offset). Never use yellow for the focus ring, because yellow does not meet the 3:1 non-text contrast needed against beige.

DS-09. Body text contrast is at least 4.5:1. Large text (24px and above, or 18.66px bold) is at least 3:1 (PRD 7.4).

DS-10. Every customer-facing page works from 360 px to 1440 px wide. No horizontal scrolling at 360 px (PRD 7.6).

DS-11. Every tap target is at least 44 by 44 pixels (PRD 7.4).

DS-12. Every interactive element is reachable by keyboard and shows the focus ring from DS-08.

DS-13. Form fields have a visible label. Placeholder text never replaces a label. Errors are linked to their field and announced to screen readers (PRD 7.4). Error colour is the `error` role, and the error text always names the problem. Colour is never the only signal.

DS-14. Every product image has alt text. The admin enters it before the product can be published (FR-016).

DS-15. Every price shows the currency and the final amount in naira. Prices come from the server. The client never computes or displays a price the server did not produce (R2).

DS-16. The checkout summary shows items, delivery fee, total, and payment method before the customer pays (FR-026). The total shown is the total charged, to the kobo.

DS-17. Each order status has one plain-language label, used the same way on every screen.

DS-18. Customers never see the AI score, band, or flags in any view (R23, FR-060).

DS-19. Every admin screen that shows AI output labels it "advisory" (FR-059).

DS-20. A placeholder value (for example a price marked `PLACEHOLDER(Q4)`) is never shown to a customer. A dish or product whose price is still a placeholder cannot be published (MON-14).

DS-21. Every error message says what went wrong in plain words and what the user can do next. Never show a stack trace or internal code (CS-06).

DS-22. Every empty state says what is missing and what to do next. This includes an empty result from the catalog filters (FR-018).

DS-23. Any button that submits an order, a payment, a claim, or a refund is disabled while its request is in flight. This prevents double submission and double charges (MON-13).

DS-24. Any action that takes longer than one second shows a loading state.

DS-25. Both brand fonts load through `next/font/google`: Fraunces for headings (`--font-family-display`) and Nunito Sans for body text (`--font-family-body`). Keep the fallback stacks from the token file. Do not load either font through a `<link>` tag or a stylesheet import. Fraunces may use its soft and optical-size axes through the `axes` option, but only the values in the token file.

DS-26. Type styles use only the typography tokens. Do not hard-code a font size, weight, or line height in a component. Letter spacing is defined in em or set to 0 in the tokens and must not be overridden.

DS-28. Body text on mobile ordering flows (menu, cart, checkout, order status) is at least 15px. No text on any screen is smaller than 12px. Labels at 12px use the uppercase token only where the label is short.

DS-29. Every price (menu, cart, checkout, order summary, receipts, admin tables) uses a price token, which applies tabular figures. Prices in the same column must align. Never display a price in a body style.

DS-30. Headings use Fraunces. Body text, labels, buttons, and form text use Nunito Sans. Do not use Fraunces for body text, and do not use a third font.

DS-27. Only properties that exist in CSS may be tokenized. Do not add a token for a non-CSS value (for example a paragraph indent). Text case uses `text-transform`.

DS-31. Show identical prices. A price component must not show a member label, a discount tag, or a strike-through price for members. Free users and members see the same number.

DS-32. "Available from" wording. Before a member window closes, show free users "Available from [date and time]". Use the same wording on every screen. Never hide the item.

DS-33. No pressure tactics. Do not show countdown timers that reset, fake scarcity such as "only 2 left" unless stock is real, or invented vote counts. Pass purchase has one clear button and one clear price. Cancel and "does not renew" text must be visible on the pass page.

DS-34. Radius hierarchy. Containers (page cards, modals, popovers, sheets) use `rounded-large` (20 px). Controls (buttons, inputs, selects, nav pills) and inline notices use `rounded-medium` (12 px). Tags and compact badges use `rounded-small` (8 px). Avatars and icon-only circular buttons use `rounded-full`. Do not mix these roles; nested cards step down one level. Keep tiles in one grid equal height with `items-stretch`/`auto-rows-fr` and `h-full` cards.

## GUIDE

G-01. Keep presentational components in `src/components/ui/`. They take data as props and do not fetch it.

G-02. Use spacing and radius values from the token scale. Avoid one-off pixel values.

G-03. Use the same button and field components on customer and admin screens.

G-04. Keep motion minimal. Respect `prefers-reduced-motion`.

G-05. Prefer clear copy over clever copy.

G-06. Use beige-50 for the page background and beige-100 for cards. Use yellow-400 for one primary action per screen where possible, so the main action stands out.

G-07. Use the success and error roles for status badges. Pair each badge with text, not colour alone.

G-08. Dark mode is not part of version 1.1. Do not add dark-mode variables until the owner asks for them.

G-09. If a new colour is needed, add it to the primitives first, check its contrast against every role it will sit next to, and record the change in `docs/decisions.md` with the contrast results.

G-10. When the owner approves the palette, remove `PLACEHOLDER(brand-approval)` from the file headers and log the approval date.