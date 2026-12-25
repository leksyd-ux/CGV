# Website Feature Audit (Kitchen & Pantry)

Audit date: 2026-12-25

## Summary Table

| # | Feature | Outcome | Status | File paths | Gap |
|---|---|---|---|---|---|
| 1 | Site search | ASK | ABSENT | — | Not in PRD. Catalogue filters exist (`FR-018`). |
| 2 | Dark mode toggle | OUT OF SCOPE | ABSENT | — | Confirmed absent (`DS G-08`). |
| 3 | Contact button | ASK | ABSENT | — | Complaint form is the only support route (`FR-055`). |
| 4 | Loading animations | REQUIRED | PRESENT | `src/components/dashboard/storefront-loading.tsx`, `src/app/globals.css` | `animate-pulse` + `motion-reduce:animate-none` and `@media (prefers-reduced-motion: reduce)`. |
| 5 | Sticky headers | REQUIRED | PRESENT | `src/components/dashboard/dashboard-nav.tsx`, `src/components/marketing/site-header.tsx` | Sticky top bar on desktop; mobile nav bar present. |
| 6 | Cookie banner | ASK | ABSENT | — | Only needed if analytics or marketing cookies are added. |
| 7 | Hover states | REQUIRED | PRESENT | `src/components/ui/button.tsx`, `src/app/(customer)/orders/page.tsx` | Hover + `focus-visible:ring-2` on interactive elements. |
| 8 | Progress bars | REQUIRED | PRESENT | `src/components/onboarding/onboarding-progress.tsx` | Onboarding step progress indicator present. |
| 9 | Password toggle | REQUIRED | PRESENT | `src/components/auth/email-auth-form.tsx`, `src/components/auth/reset-password-form.tsx` | Accessible `Show password` / `Hide password` toggle (`DS-13`). |
| 10 | Mobile menus | REQUIRED | PRESENT | `src/components/dashboard/dashboard-nav.tsx`, `src/components/dashboard/account-menu.tsx`, `src/components/admin/admin-menu.tsx` | Mobile nav + profile drawer menus present. |
| 11 | Copy buttons | REQUIRED (ref codes only) | MISSING | `src/app/(customer)/orders/[id]/page.tsx`, `src/app/(customer)/complaints/[referenceCode]/page.tsx`, `src/components/complaints/complaint-form.tsx` | No copy button for order number or complaint reference code (`FR-055`). |
| 12 | FAQ sections | ASK | PRESENT (marketing) | `src/components/marketing/faq-section.tsx` | Present on marketing page; owner decision logged. |
| 13 | Back to top | ASK | ABSENT | — | Not in PRD. |
| 14 | Confirm modals | REQUIRED | PARTIAL | `src/components/dashboard/address-book.tsx`, `src/components/admin/complaints/claim-decision-panel.tsx`, `src/app/(admin)/admin/staff/page.tsx` | Delete address, admin claim decision, and role change execute without a confirmation modal. |
| 15 | Updated dates | REQUIRED (prices only) | PARTIAL | `src/components/dashboard/dish-card.tsx`, `src/components/dashboard/product-card.tsx`, `src/app/(customer)/orders/[id]/page.tsx` | Price snapshot date not explicitly labelled on product/order views (`FR-071` is Phase 2; note gap). |
| 16 | Print stylesheet | ASK | ABSENT | — | Not in PRD. |
| 17 | Skip to content | REQUIRED | PRESENT | `src/app/page.tsx`, `src/app/(customer)/layout.tsx`, `src/app/(admin)/admin/layout.tsx` | `Skip to content` -> `#main-content` present on all layouts. |
| 18 | UTM tracking | OUT OF SCOPE | ABSENT | — | Confirmed absent (`R38`, PRD 7.5). |
| 19 | Error state | REQUIRED | PRESENT | `src/components/dashboard/section-states.tsx`, `src/components/ui/input.tsx`, `src/components/complaints/complaint-form.tsx` | `role="alert"` error banners and field-level errors present (`DS-21`). |
| 20 | Success state | REQUIRED | PRESENT | `src/components/complaints/complaint-form.tsx`, `src/components/auth/email-auth-form.tsx` | `role="status"` / `aria-live="polite"` confirmation states present. |


## Security Audit (`agents/rules/security.md` SEC-01 to SEC-30)

- **PASS (27):** `SEC-01`–`SEC-18` (env secrets, Supabase Auth, rate limits in `RateLimit`, server-side role checks in `src/server/auth/session.ts` & `roles.ts`, anti-enumeration on `/complaints/[referenceCode]`, logger redaction in `src/server/logger.ts`), `SEC-21`–`SEC-26` (Flutterwave server-side verification, webhook signature & idempotency in `src/server/payments/flutterwave/`, append-only `AuditLog`), `SEC-28`–`SEC-30` (PII minimization in `src/server/ai/complaints/input-builder.ts`, private `claim-evidence` bucket, EXIF stripping).
- **NOT YET BUILT (3):** `SEC-19`–`SEC-20` (NDPA data-subject export automation), `SEC-27` (Phase 2 fraud-review hold `FR-051`).
- **FAIL (0):** None.
