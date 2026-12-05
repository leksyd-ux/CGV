---
name: customer-screen-build
description: Use for any customer-facing page or component, including menu, catalog, cart, checkout, order status, account, and refund claim screens. Trigger words: screen, page, component, UI, customer, menu, catalog, cart, checkout, form, button, price, loading, empty state, error state, mobile, 360px, focus, accessibility. Load before building any customer screen and before marking one done.
---

# Customer Screen Build

This skill teaches how to build a customer screen from the design tokens and check it against the required states and checks. The laws live in design-system-rule.md (DS-01 to DS-30), design-tokens.json and design-tokens.css, AGENTS.md (R2, R23, Section 5), coding-standards.md (CS-06, CS-15, CS-17), and PRD 7.4, 7.6, and FR-016 to FR-029.

## Steps

1. Read the requirement. Find the FR IDs for the screen in PRD Section 5. Use `implement-requirement` for the full loop.
2. Pick the component layers. Put presentational parts in `src/components/ui/`. They take data as props and do not fetch it (DS-01 to DS-02, G-01). Put the data loading in a server component or a server action (CS-15).
3. Use tokens only. Use the Tailwind names from the token mapping, such as `bg-primary`, `text-muted`, `bg-surface` (DS-02). Do not use hex values or primitive variables (DS-02).
4. Set the type. Use the heading and body styles from the tokens (DS-26, DS-30). Body text on ordering screens is at least 15px (DS-28).
5. Show prices from the server. Use the price style with tabular figures (DS-29). Display the value the server returned. Never recompute it on the client (DS-15, R2).
6. Show the checkout total. Show items, delivery fee, total, and payment method before the customer pays. The total matches the amount charged (DS-16).
7. Build the four states. Each data view has a loading state, an empty state, an error state, and a success state (DS-19, DS-22, DS-21).
8. Protect submit actions. Disable the button while the request is in flight (DS-23, MON-13). Show a loading state for any action over one second (DS-24).
9. Build the forms. Give each field a visible label. Link each error to its field. Announce errors to screen readers (DS-13).
10. Check focus and keys. Each control is reachable by keyboard. The focus ring uses the focus role (DS-08, DS-12).
11. Check tap targets. Each target is at least 44 by 44 pixels (DS-11).
12. Check the alt text. Each product image has alt text from the catalog (DS-14).
13. Check the color roles. Muted text uses `text-muted`. Yellow is never text on beige (DS-05 to DS-07).
14. Check the hidden fields. The screen never shows the AI score, band, or flags (DS-18, R23). It never shows a placeholder price (DS-20).
15. Check the width. Open the screen at 360 px and 1440 px. Confirm no horizontal scroll at 360 px (DS-10).

## Code skeleton

```tsx
// src/components/ui/PriceLabel.tsx (presentational, no data access)
type Props = { amountKobo: number; style?: "large" | "small" };
export function PriceLabel({ amountKobo, style = "small" }: Props) {
  const naira = (amountKobo / 100).toLocaleString("en-NG", { minimumFractionDigits: 2 });
  return (
    <span className={style === "large" ? "price-large text-on-background" : "price-small text-on-background"}>
      ₦{naira}
    </span>
  );
}
```

```tsx
// app/(customer)/checkout/page.tsx
export default async function CheckoutPage() {
  const summary = await getCheckoutSummary();        // server-computed (DS-15, R2)
  if (summary.state === "empty") return <EmptyCart />;
  return <CheckoutForm summary={summary} />;         // form disables its button while pending (DS-23)
}
```

## Traps

- Yellow text on beige (DS-05).
- Using ink-500 or lighter for body text (DS-07).
- Hard-coded hex values or font sizes in a component (DS-02, DS-26).
- Recomputing a total or price on the client (DS-15).
- Allowing a second submit while the first is in flight (DS-23, MON-13).
- A placeholder price on screen (DS-20).
- Showing the AI score or flags to a customer (DS-18).
- Missing the empty or error state.
- Using color alone to show an error (DS-13).
- Forgetting the 360 px check.

## Verify before done

- [ ] Every color, font size, and spacing comes from a token.
- [ ] Each data view has loading, empty, error, and success states.
- [ ] Prices come from the server and use the price style.
- [ ] Submit buttons disable while pending.
- [ ] Forms have labels and linked errors.
- [ ] Focus ring, tap targets, and alt text pass.
- [ ] No AI score, no placeholder price.
- [ ] No horizontal scroll at 360 px.

Tests to write: an accessibility test for labels and focus order, a test that the submit button is disabled during a request, a test that the empty and error states render, a test that the price text matches the server value, a test that AI fields are absent from the rendered page, and a visual check at 360 px and 1440 px.