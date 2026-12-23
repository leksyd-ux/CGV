**Version 0.3, Draft**

# Product Requirements Document: Household Food and Pantry Web App (MVP)

**Working name:** TBD [ASSUMPTION A-26: name not chosen yet]

**Owner:** Product owner (student developer)

**Launch city:** Lagos, Nigeria

**Revision:** v0.3 adds the refund claim evidence pipeline (Sections 5.9, 6.9, 10, and 11) and keeps every v0.2 change. Appendix A lists each change.

---

# 1. Product Summary

The app serves households in Lagos with two services in one responsive web app. The Kitchen sells healthy, homemade cooked food in 1 kg and 2 kg bowls, delivered by in-house riders within one fixed window per order. The Pantry sells a curated range of foreign and trusted local products and snacks, each classified as Dry (raw packaged goods) or Wet (cooked, finished goods). Built with Next.js, TypeScript, Prisma, PostgreSQL on Supabase, and Vercel, it lets customers sign up and sign in with email and password through Supabase Auth (no SSO), verify a Nigerian phone number (+234) with an OTP before completing a purchase, and pay through Flutterwave. Cash on delivery is available for Kitchen-only orders. Admins manage menus, the catalog, and dispatch.

# 2. Problem Statement

**Who has the problem:** Working professionals, parents, and families in Lagos who want healthier, convenient meals and a wider choice of packaged foods than local shops offer.

**How they solve it today:**

- Cook at home, which costs time and energy after work.

- Buy cooked food from roadside or local vendors, where hygiene, portion consistency, and ingredient quality vary.

- Buy packaged goods from neighborhood shops or open markets, where stock is limited, storage is uneven, and foreign products are scarce or expensive.

- Travel to supermarkets across the city, which costs transport time and fuel.

**What it costs them:**

- Time: [ASSUMPTION A-01: an estimated 1 to 2 hours per day on cooking, shopping, and travel for a working household]

- Money: [ASSUMPTION: a household spends NGN X per week on local vendors and transport; replace with interview data before Phase 0 ends (Q21)]

- Health: reliance on high-oil, high-salt, or low-variety meals because they are convenient

- Trust: uncertainty about sourcing, storage, and authenticity of packaged goods

# 3. Goals and Non-Goals

## 3.1 Goals

| # | Goal | Measure | Target | Window |
| --- | --- | --- | --- | --- |
| G1 | Deliver cooked bowls on time | Share of paid orders delivered within the window, in launch zones only (zones defined in Q13) | 90% or more | First 60 days of live operation |
| G2 | Validate repeat demand for cooked food | Customers who order again within 14 days of a first paid order. Baseline: not yet measured. | 30% or more | First 90 days |
| G3 | Offer a curated pantry catalog that customers buy from | Pantry sub-orders as a share of all sub-orders. Baseline: not yet measured. | 25% or more | First 90 days |
| G4 | Ship a working, tested MVP | Core flows pass end-to-end tests (sign up, order, pay, deliver, refund) | 100% of Must requirements | End of Phase 1 |

## 3.2 Non-Goals

The MVP explicitly does not include the following:

- No marketplace for third-party cooks or vendors. The MVP has one kitchen.

- No native iOS or Android app. The MVP is responsive web only.

- No seller or vendor upload portal. The admin manages all listings.

- No third-party logistics integration. Dispatch uses in-house riders.

- No recommendation engine, personalized search, or demand forecasting.

- No automated NAFDAC or import permit verification.

- No cities outside Lagos.

- No subscriptions or meal plans. Orders are one-time.

- No loyalty program or referral system.

- No inventory sync with external warehouse or ERP systems.

- No nutrient-content claims (for example: low sodium, high protein). These come in Phase 2.

# 4. User Personas

### Persona 1: Adaeze, the working parent

- **Role:** Mid-level professional and parent of two children

- **Context:** Lives in Surulere, works in Victoria Island, commutes 90 minutes a day

- **Goal:** Feed her family healthy dinners without cooking every night, and buy packaged goods without visiting several shops

- **Pain point:** Takeaway food is oily and inconsistent. Supermarket trips take a full evening.

- **Key behavior:** Orders on her phone during the commute, usually 2 kg bowls for dinner, and adds pantry items to the same order. Pays by card or bank transfer. Mixed orders cannot use cash on delivery.

### Persona 2: Tunde, the single professional

- **Role:** Software developer, single, lives alone

- **Context:** Lives in Yaba, works from home, eats irregularly

- **Goal:** Get reliable, healthy 1 kg bowls for lunch and dinner, and keep a few imported snacks at home

- **Pain point:** Local vendors are unreliable on timing and portion size. Imported snacks are hard to find in his area.

- **Key behavior:** Places orders at or above the NGN 4,500 cooked minimum (one 1 kg bowl). Pays by card. Expects clear status updates.

### Persona 3: Mrs. Okonkwo, the household purchaser

- **Role:** Homemaker who manages the household food budget for an extended family

- **Context:** Lives in Ikeja with a household of six. Buys in bulk from local markets.

- **Goal:** Buy packaged staples in bulk at fair prices, with reliable quality, and order cooked food for family events

- **Pain point:** Price changes are unpredictable. Quality of some local packaged goods is uneven. Bulk cooked orders often arrive late or in wrong quantities.

- **Key behavior:** Places larger orders (2 kg bowls and multiple pantry items). Pays by bank transfer. Uses cash on delivery only for cooked-only orders. Checks order details before confirming.

# 5. Functional Requirements

**Priority key:** Must = required for launch. Should = needed soon after launch. Could = nice to have if time allows. The Must list is frozen at the start of Phase 1 (see Section 13).

## 5.1 Accounts and Auth

| ID | Requirement | Priority | Acceptance Criteria |
| --- | --- | --- | --- |
| FR-001 | The system lets a user register and sign in with email and password through Supabase Auth (no SSO). | Must | Valid email and strong password (8 to 128 characters) start Supabase Auth email/password sign-up or sign-in. Invalid credentials return a clear generic error. If a signed-in session has no `email_confirmed_at`, customer screens remain usable but order creation is rejected on the server until the email is verified. |
| FR-002 | The system requires a verified Nigerian mobile number (+234 format) via a 6-digit SMS OTP through Supabase Auth before completing a purchase. | Must | Numbers not starting with +234 are rejected with a clear error. Checkout gates purchase completion behind a verify-phone CTA until `User.phoneVerifiedAt` is set. OTP expires after 5 minutes. SMS delivery speed is tracked as measure M1 in Section 11, not as an acceptance test. |
| FR-003 | The system locks login and OTP verification attempts after repeated failures. | Must | 5 failed login or OTP entries within 15 minutes block the account/number for 30 minutes. Counters are kept in the RateLimit table. |
| FR-004 | The system lets a user add, edit, and delete delivery addresses. | Must | Up to 5 addresses per user. Each stores label, area, street, landmark (optional), phone, and delivery zone. |
| FR-005 | The system lets a user mark one address as default. | Should | One default per user. Default is pre-selected at checkout. |
| FR-006 | The system lets a user update name and email. | Should | Email is optional. Email format is validated. |
| FR-007 | The system lets a user sign out from all devices. | Could | Existing sessions are invalidated within 1 minute. |

## 5.2 Cooked Food Ordering

| ID | Requirement | Priority | Acceptance Criteria |
| --- | --- | --- | --- |
| FR-008 | The system shows the kitchen menu with dish name, description, ingredients, and both portion prices. | Must | Each dish shows 1 kg and 2 kg prices. A menu of 100 dishes loads in under 2 seconds on 4G. |
| FR-009 | The system shows dietary and allergen tags on each dish. | Must | Tags come only from the ApprovedTag list: vegetarian, vegan, contains nuts, contains gluten, contains dairy, contains egg. Only admin-approved tags are shown. Dishes with none show "not tagged". |
| FR-010 | The system lets a user select a portion (1 kg or 2 kg) and a quantity per dish. | Must | Quantity is 1 to 10 per dish per order. Price updates within 200 ms of a change. |
| FR-011 | The system lets a user choose a delivery window for a chosen date. | Must | Only windows with remaining capacity for that date are shown (capacity minus reserved in DeliveryWindowCapacity). A window closes 2 hours before its start [A-16]. |
| FR-012 | The system enforces a cooked minimum order equal to the price of one 1 kg bowl. | Must | Default NGN 4,500 [ASSUMPTION A-02], set by admin. The check runs on the server. Checkout is blocked below the minimum with a clear message. |
| FR-013 | The admin can mark a dish as sold out. | Must | Sold-out dishes cannot be added to the cart. The check repeats at order confirmation. |
| FR-014 | The system lets a user add a note to a cooked order (for example: less pepper). | Should | Note is limited to 200 characters. Note appears on the kitchen ticket. |
| FR-015 | The system lets a user reorder a previous cooked order. | Should | Reorder copies items and portions. Current prices and availability apply. |

## 5.3 Warehouse Catalog

| ID | Requirement | Priority | Acceptance Criteria |
| --- | --- | --- | --- |
| FR-016 | The system shows the pantry catalog with name, brand, origin, size, price, image, and alt text. | Must | Each product page shows all fields. 50 products load in under 2 seconds on 4G. |
| FR-017 | Every product is classified as Dry or Wet. The admin sets the value. The AI suggests it, and the admin confirms it before publishing. | Must | Publishing is blocked without a classification. A WET product also needs a shelfLifeNote. Routing rules are listed below this table. A filter by Dry or Wet works in one tap. |
| FR-018 | The system lets a user filter products by category, origin (local or imported), and price range. | Must | Filters combine. Results update within 300 ms. Empty results show a clear message. |
| FR-019 | The system tracks stock as a quantity and derives the status from it. | Must | stockQuantity decrements in one database transaction when an order is CONFIRMED. Status is OUT_OF_STOCK at 0, LOW_STOCK at or below lowStockThreshold (default 5), and IN_STOCK otherwise. Two orders for the last unit: only one confirms. |
| FR-020 | The system shows a sourcing note for each product. | Should | Admin enters a note of up to 300 characters. The note appears on the product page. |
| FR-021 | The system shows AI-suggested tags on products only after admin approval. | Must | Unapproved tags are never shown to customers. Approved tags are shown. |

**Wet and Dry routing rules (apply under FR-017):**

- WET products are sold only in COOKED sub-orders. They follow the Kitchen's delivery windows and COD rules.

- DRY products are sold only in PANTRY sub-orders.

- The admin cannot publish a WET product without a shelfLifeNote.

- Open question Q22 asks whether any Pantry item will be WET, and if so, who delivers it.

## 5.4 Cart and Checkout

| ID | Requirement | Priority | Acceptance Criteria |
| --- | --- | --- | --- |
| FR-022 | The system keeps one cart per user that holds cooked and pantry items. | Must | The cart persists for 30 days [A-30]. Totals update within 200 ms. |
| FR-023 | At checkout, the system splits the order into a COOKED sub-order and a PANTRY sub-order. | Must | Each sub-order has its own window, date, and status. Both sit under one Order. |
| FR-024 | The customer pays with one Flutterwave charge per checkout (card, bank transfer, USSD, or bank account). | Must | The Payment attaches to the Order. The order is marked paid only after server-side verification of the transaction reference and amount. Refunds can target the whole order or one sub-order. |
| FR-025 | Cash on delivery is offered only when every item is in a COOKED sub-order. | Must | COD is hidden for any checkout that contains a PANTRY item. COD is blocked above NGN 50,000 [A-03]. |
| FR-026 | The system shows a full order summary with items, delivery fee, and total before payment. | Must | All money is stored in kobo. The summary total equals the amount charged to the kobo. |
| FR-027 | The system applies a delivery fee based on zone. | Must | Zones and fees are set by admin (Q13). The fee is shown before payment. |
| FR-028 | Checkout creates an Order with status PENDING_PAYMENT and holds the requested stock and window capacity for 15 minutes [A-24]. | Must | The Order becomes CONFIRMED only after server-side verification of the Flutterwave reference and amount, or after COD is accepted. Stock decrements on confirmation. Expired holds release stock and capacity. An expired hold cannot be confirmed, and the customer sees a clear message. |
| FR-029 | The system sends an order confirmation by SMS after the order is CONFIRMED. | Must | Sent within 60 seconds of confirmation. One SMS per order, enforced by an idempotency key. |

## 5.5 Delivery Dispatch

| ID | Requirement | Priority | Acceptance Criteria |
| --- | --- | --- | --- |
| FR-030 | The system shows the admin a dispatch board of the day's orders, grouped by window. | Must | The board refreshes every 30 seconds. Each order shows status and address. |
| FR-031 | The admin assigns an order to an in-house rider. | Must | A rider holds up to 8 active deliveries [A-18]. The rider is notified within 10 seconds. |
| FR-032 | The rider sees a delivery view with address, items, and customer phone. | Must | The rider marks each stage: picked up, out for delivery, delivered, or failed. |
| FR-033 | The system records proof of delivery. Proof is Must for COD and Should for photos. | Must (COD)<br>Should (photo) | A COD delivery cannot be marked delivered without the recipient name and the cash collected. The cash amount must equal the COD amount. Photos are under 2 MB after compression. |
| FR-034 | The customer sees order status in near real time. | Should | Status updates appear within 10 seconds of a rider action. |
| FR-035 | The system records failed deliveries with a reason code. | Must | Codes: CUSTOMER_UNREACHABLE, WRONG_ADDRESS, REFUSED, OTHER (note required for OTHER). |
| FR-036 | The system flags late deliveries. | Must | An order still undelivered 15 minutes after its window ends is flagged to admin [A-17]. |
| FR-054 | The system flags orders not dispatched on time after packing. | Must | An order not dispatched within 2 hours of packing is flagged to admin [A-23]. The 2-hour value is a food safety limit and must be confirmed with the kitchen. |

## 5.6 Admin Operations

| ID | Requirement | Priority | Acceptance Criteria |
| --- | --- | --- | --- |
| FR-037 | The admin creates, edits, publishes, and unpublishes dishes. | Must | Changes reach the customer menu within 60 seconds. Dishes are unpublished, never deleted, once they appear in any order or cart. |
| FR-038 | The admin creates, edits, publishes, and unpublishes pantry products. | Must | A product needs a Dry or Wet classification before publishing. A WET product also needs a shelfLifeNote. |
| FR-039 | The admin sets daily capacity for each delivery window and date. | Must | Capacity is a whole number. Reserved counts rise on checkout holds and fall on expiry or cancellation. Windows at capacity stop accepting orders. |
| FR-040 | The admin reviews and approves AI-suggested tags and classifications. | Must | Each approval is logged with admin ID and timestamp. |
| FR-041 | The admin views, searches, and filters all orders by status, date, and customer phone. | Must | Search returns in under 1 second for 10,000 orders. |
| FR-042 | The admin issues full or partial refunds through Flutterwave, for a whole order or a sub-order. | Must | A reason is required. The refund cannot exceed the amount paid for that order or sub-order. Every refund is logged. |
| FR-043 | The admin manages user roles (customer, rider, admin). | Should | Only SUPER_ADMIN can grant the ADMIN role. |
| FR-044 | All admin actions are written to an audit log. | Must | Each entry stores actor type (USER, SYSTEM, or WEBHOOK), actor ID when there is one, action, target, timestamp, and before and after values. |
| FR-050 | The admin records food safety incidents. | Must | Each incident stores the description, affected sub-orders, and action taken. Visible to admin only. |
| FR-053 | The admin can set a window's capacity to zero in one action during an outage. | Should | The change takes effect for new checkouts immediately and is logged. |

## 5.7 Notifications

| ID | Requirement | Priority | Acceptance Criteria |
| --- | --- | --- | --- |
| FR-045 | The system sends SMS notifications for order confirmation, rider assignment, out for delivery, and delivered. (OTP SMS is sent by Supabase Auth, not this system.) | Must | Each event sends one SMS. An idempotency key blocks duplicates. |
| FR-046 | The system sends email for order confirmation and receipt, if the user has an email. | Should | Sent within 60 seconds. Failures retry up to 3 times. |
| FR-047 | The system sends a web push or in-app notification for order status changes. | Could | Only where the browser supports web push. |
| FR-048 | The system alerts admin to late deliveries and failed payments. | Must | Alert reaches admin email or dashboard within 2 minutes. |

## 5.8 Privacy, Fraud, and Authentication Safeguards

| ID | Requirement | Priority | Acceptance Criteria |
| --- | --- | --- | --- |
| FR-049 | Users can request access to, correction of, or deletion of their personal data. | Must | Each request is logged and closed within 30 days under the NDPA 2023. |
| FR-051 | Orders over NGN 50,000 go to a fraud review queue before dispatch. | Should | The order is flagged (requiresFraudReview). Admin clears it before dispatch. Clearance is logged. |
| FR-052 | Voice OTP is available when the SMS OTP is not delivered within 60 seconds. | Could | Configured in Supabase Auth. Each voice OTP use is logged. |

## 5.9 Refund Claims and Evidence

The AI collects and rates evidence. A human makes every refund decision (see Section 6.9).

| ID | Requirement | Priority | Acceptance Criteria |
| --- | --- | --- | --- |
| FR-055 | The customer submits a refund claim on a sub-order within the claim window after delivery [A-32]. The claim has one reason code, up to 5 short explanation points (up to 100 characters each), and up to 4 photos [A-33]. | Must | One open claim per sub-order. The claim is saved as SUBMITTED and the customer sees a confirmation. Claims outside the window, above the amount paid, or on a second open sub-order claim are rejected at intake with a clear message. |
| FR-056 | The system runs the AI evidence assessment on every submitted claim. | Must | 95% of assessments complete within 60 seconds [A-34]. A failed assessment routes the claim to human review with flag MODEL_UNAVAILABLE and no score. |
| FR-057 | Each assessment outputs a likelihood band, a score from 0 to 100, evidence for and missing, flags, and a short rationale (schema in 6.9.5). | Must | Output validates against the schema. Every flag cites an evidence item. Output never contains a refund decision or amount. |
| FR-058 | Every claim goes to the human review queue, whatever its score. | Must | No code path issues a refund from an AI output. Refunds are created only by an admin decision (FR-059) through FR-042. |
| FR-059 | The admin judgment panel shows the claim, customer points, photos, order and delivery records, the AI assessment, and the customer's prior claim outcomes. The admin records APPROVE_FULL, APPROVE_PARTIAL (with amount), REJECT, or REQUEST_MORE_EVIDENCE, with a written reason. | Must | The decision is logged with admin ID and timestamp. The AI score is shown labeled as advisory. Each decision that approves money creates a Refund through FR-042. |
| FR-060 | The customer is told each status change and, for decisions, the reason. | Must | Notification within 2 minutes of the decision. The AI score and flags are never shown to the customer. |
| FR-061 | The admin can mark each assessment AGREE or DISAGREE, with an optional reason, to measure calibration. | Should | Feedback is stored per assessment and reported monthly against K8. |
| FR-062 | Evidence photos are stored privately, shown only to admin, and deleted under the retention rule. | Must | Photos are served through signed URLs that expire after 15 minutes. No public URL works. Each photo access is written to AuditLog. Location and device metadata (EXIF) is removed on upload. Retention per A-38. |
| FR-063 | The system compares each new photo with past claim photos using a perceptual hash. | Should | A match above the set threshold adds flag DUPLICATE_IMAGE and shows the earlier claim to the admin. |
| FR-064 | The agent asks up to 2 short follow-up questions in the app when a claim has too little evidence. | Should | Triggered when there are fewer than 2 evidence points, or when a spoilage, damage, or wrong-item claim has no photo. Follow-up answers are added to the evidence pack before assessment. |

# 6. AI Processing Pipeline

## 6.1 Scope

The MVP uses AI for two product jobs and one advisory claims job: (1) suggesting a Dry or Wet classification and a category for each product, and (2) suggesting dietary and allergen tags for each product or dish, chosen from the approved list. Nutrient-content claims are out of scope for the MVP and move to Phase 2. Search and recommendations are out of scope. The refund claim job (6.9) produces advisory output only and never decides a refund.

## 6.2 Input

- Product: name, brand, description, ingredient list (if provided), and origin

- Dish: name, description, and ingredient list

- Admin free text, up to 1,000 characters per item

## 6.3 Processing Steps

Tagging runs in a background worker. Saving an item never waits for the model.

- 1. The admin saves a product or dish. The system writes an AiJob row with status PENDING and returns to the admin at once.

- 2. A worker picks up PENDING jobs, sets them to RUNNING, and records the attempt. [ASSUMPTION A-28: the worker runs at least once a minute. Vercel Hobby cron runs once a day, so the build needs a paid plan or an external scheduler. Verify before Phase 1.]

- 3. The worker sends the input to the model with a fixed prompt that asks for JSON output only.

- 4. The worker validates the JSON against the output schema (6.4). Unknown categories and unapproved tags are dropped and logged.

- 5. Valid suggestions are saved as ItemTag rows with status PENDING_REVIEW. The AiJob is set to DONE.

- 6. The admin approves, edits, or rejects each suggestion in the admin panel. Only approved tags reach customers.

## 6.4 Output Schema

```
{
  "item_id": "string (uuid)",
  "item_type": "enum: PRODUCT | DISH",
  "suggested_product_type": "enum: DRY | WET | null (null for dishes)",
  "suggested_category": "string (must match a Category name, or null)",
  "suggested_tags": ["string (must match an ApprovedTag name, max 5)"],
  "confidence": "number (0.0 to 1.0)",
  "reasoning_short": "string (max 200 characters)"
}
```

## 6.5 Model or Method Choice

- **Primary:** A hosted LLM API with structured JSON output. [ASSUMPTION: a low-cost model suited to short classification tasks, chosen at build time after a cost comparison]

- **Fallback:** A keyword rules map for Dry or Wet classification and for the approved tags. Used when the LLM is unavailable or returns invalid output.

- **Approved tag list:** Stored in the ApprovedTag table and maintained by admin. The MVP list is: vegetarian, vegan, contains nuts, contains gluten, contains dairy, contains egg. The model may pick only from this list.

- **Design decision D-1:** One LLM provider, with the keyword fallback. This is an architecture choice, not an assumption.

## 6.6 Failure Handling

| Failure | Handling |
| --- | --- |
| Model API timeout (over 10 seconds) | Retry once. Then use the keyword fallback. If the fallback fails, set the job to MANUAL. The full failure path finishes within 30 seconds. |
| Invalid JSON or schema mismatch | Retry once with a stricter prompt. Then set the job to MANUAL. |
| Confidence below 0.7 [A-21] | Save as PENDING_REVIEW with a low-confidence flag. The admin must review. |
| Tag or category not in the approved list | Drop the value and log it. Never show it to customers. |
| Worker crash (job stuck in RUNNING for over 5 minutes) | Reset to PENDING. Stop after 3 attempts and set to MANUAL. |
| Any failure | Saving the item is never blocked. The admin sees the job status in the panel. |

## 6.7 Human Review Step

- Every AI suggestion is approved by admin before it goes live. There are no exceptions in the MVP.

- The admin sees reasoning_short and the confidence score for each suggestion.

- Rejected suggestions are logged. The log is used to review the approved list over time.

## 6.8 Cost and Latency Targets

- Latency: 95% of successful tagging calls return within 15 seconds of the job starting.

- Failure path: the timeout, retry, and keyword fallback finish within 30 seconds and never block saving the item.

- Cost: under NGN 5 per item tagged [ASSUMPTION: confirm with current model pricing].

- Monthly AI budget cap: NGN 20,000 [ASSUMPTION A-11]. When the cap is reached, jobs pause and the admin is alerted.

## 6.9 Refund Claim Evidence Pipeline (added in v0.3)

### 6.9.1 Purpose

The AI agent collects, organizes, and rates evidence for each refund claim. A human makes every refund decision. The agent's rating is advisory. It never approves, rejects, or pays a refund.

### 6.9.2 Evidence Collection (agent intake)

- The customer chooses a reason code, writes up to 5 short points, and attaches up to 4 photos (FR-055).

- If evidence is thin, the agent asks up to 2 follow-up questions in the app (FR-064).

- The app asks the customer to photograph the item and its packaging. It asks the customer not to photograph people or the inside of the home.

- The agent never asks for bank details, card details, or national ID numbers.

- Each photo gets a SHA-256 hash and a perceptual hash, and location and device metadata is removed (FR-062, FR-063).

### 6.9.3 Inputs to the Assessment

- Order and sub-order records: items, portions, quantities, prices, window, and sub-order type.

- Delivery record: timestamps, window end, proof of delivery, failure code, rider notes, and cash collected for COD.

- Customer points and photos, including any follow-up answers.

- Customer claim history as counts only: claims in the last 90 days and their outcomes.

- The matching refund policy rule (RefundPolicyRule, from Q23).

- Excluded from the model input: customer name, phone number, address, location, and payment details.

### 6.9.4 Processing Steps

- 1. Validate the claim: the customer owns the sub-order, the claim is inside the window, no other claim is open on this sub-order, and the amount does not exceed the amount paid.

- 2. Build the evidence pack and check photos for duplicates against past claims (FR-063).

- 3. Run deterministic checks: late delivery recorded, proof missing, failure code present, policy rule matched. These checks add flags and can lower the band. They never raise it.

- 4. Send the evidence pack to a multimodal model with a fixed prompt. The model returns JSON only. Customer text is treated as data, never as instructions.

- 5. Validate the output and map the score to a band (6.9.6).

- 6. Set priority. HIGH if the reason is SPOILED_OR_OFF or the requested amount is at least NGN 20,000 [A-36]. NORMAL otherwise.

- 7. Save the ClaimAssessment, move the claim to IN_REVIEW, and place it in the admin queue.

- 8. The admin decides (FR-059). The customer is notified (FR-060).

### 6.9.5 Output Schema

```
{
  "claim_id": "string (uuid)",
  "likelihood_band": "enum: LIKELY | POSSIBLE | UNLIKELY | INSUFFICIENT_EVIDENCE",
  "score": "integer 0 to 100, or null when INSUFFICIENT_EVIDENCE",
  "evidence_for": ["string (max 5 short points, each cites an evidence item)"],
  "evidence_missing": ["string (max 5 short points)"],
  "flags": ["enum: DUPLICATE_IMAGE | PHOTO_ITEM_MISMATCH | TEXT_PHOTO_CONFLICT | LATE_DELIVERY_RECORDED | NO_PHOTO | PHOTO_UNREADABLE | HIGH_PRIOR_CLAIMS | POLICY_NOT_MATCHED | MODEL_UNCERTAIN"],
  "policy_rule_id": "string (uuid) or null",
  "rationale": "string (max 300 characters)",
  "model_version": "string"
}
```

### 6.9.6 Bands and Thresholds

| Band | Rule [A-35] | Meaning |
| --- | --- | --- |
| LIKELY | Score 70 to 100 | The evidence strongly supports the claim. |
| POSSIBLE | Score 40 to 69 | The evidence partly supports the claim. Details are missing or conflict. |
| UNLIKELY | Score 0 to 39 | The evidence weakly supports the claim or contradicts it. |
| INSUFFICIENT_EVIDENCE | Fewer than 2 evidence points, or no usable photo where the reason needs one. Score is null. | The admin should request more evidence or decide on the record. |

### 6.9.7 Model and Method

- **Primary:** A multimodal LLM with structured JSON output. [ASSUMPTION: chosen at build time after testing accuracy and cost on 50 labeled sample claims]

- **Fallback:** None for scoring. If the model is unavailable, the claim goes to human review with flag MODEL_UNAVAILABLE and no score.

- **Design decision D-2:** The score is advisory. It orders the human queue and informs the admin. It is never a refund decision.

### 6.9.8 Calibration and Quality

- Before the score orders the queue, test the model on 50 past or staged claims with known outcomes [A-37].

- After launch, K8 tracks agreement between the AI band and the human decision for the LIKELY and UNLIKELY bands. Target: 80% or more after 100 decisions.

- Review DISAGREE feedback (FR-061) monthly. Change prompts or thresholds only through a logged change.

### 6.9.9 Failure Handling

| Failure | Handling |
| --- | --- |
| Model timeout over 30 seconds | Retry once. Then route to human review with flag MODEL_UNAVAILABLE and no score. |
| Invalid output (schema mismatch) | Retry once with a stricter prompt. Then route to human review without a score. |
| Photo missing or unreadable | Band INSUFFICIENT_EVIDENCE with flag NO_PHOTO or PHOTO_UNREADABLE. Route to human review. |
| Customer text tries to give instructions (for example: approve this refund) | The text is treated as data. Flag MODEL_UNCERTAIN. The model has no tool that can change a claim or issue a refund, and the output is validated. |
| Requested amount above amount paid | Rejected at intake (FR-055). Never sent to the model. |

### 6.9.10 Privacy and Fairness

- The model input excludes names, phone numbers, addresses, location, and payment details.

- Claims are not scored using neighborhood, customer demographics, or payment method.

- Photos are deleted after the decision plus the retention window (A-38), unless a dispute is open.

- A data protection impact assessment is completed before launch (Q25).

- The appeal route for rejected claims is open (Q26).

# 7. Technical Requirements

## 7.1 Performance

- Largest Contentful Paint under 2.5 seconds on a 4G connection (mid-range Android device).

- Time to interactive under 3.5 seconds on the same profile.

- API response time (p95) under 500 ms for read endpoints and under 800 ms for write endpoints.

- Support 200 concurrent users at launch [A-20], with headroom to 1,000.

- Initial JavaScript bundle under 250 KB gzipped for the customer app.

## 7.2 Security

- All traffic over HTTPS only. HSTS enabled.

- **Authentication:** Email and password sign-up/sign-in (no SSO) and deferred +234 phone OTP verification (at purchase completion) are issued and verified by Supabase Auth. The OtpRequest model is removed. Session cookies are HTTP-only, secure, and same-site.

- **Authorization:** Enforced in Next.js route handlers and server actions. Every admin and rider endpoint checks the role on the server.

- **Row-level security:** Supabase RLS is a second layer for any table the Supabase client reads directly. RLS does not protect queries made through the Prisma connection, so the server checks in 7.2 carry the real load.

- **Rate limits:** OTP requests limited to 3 per number per hour. Login attempts limited to 10 per IP per minute. Counters live in the RateLimit table, which is shared across serverless instances.

- **Payments:** Verify every Flutterwave transaction server-side (reference and amount) before marking an order paid. Validate every webhook signature. Reject unsigned or mismatched webhooks. Record every webhook event ID in WebhookEvent and skip duplicates.

- Never trust client-side payment status.

- Secrets stored in Vercel and Supabase environment settings only. Never committed to the repository.

- Dependency scan on every pull request. No known critical vulnerabilities at release.

## 7.3 Availability

- Target uptime of 99.5% per month for the customer app and checkout [A-27].

- Recovery time objective of 4 hours and recovery point objective of 24 hours [A-27].

- Daily database backups with 7-day retention require a Supabase paid plan. [VERIFY before Phase 0 exit]

- Scheduled maintenance announced 48 hours ahead, outside 7 AM to 10 PM Lagos time.

## 7.4 Accessibility

- WCAG 2.1 Level AA for all customer-facing pages.

- All interactive elements reachable by keyboard.

- Body text contrast ratio of at least 4.5:1.

- Images have alt text. Admin enters alt text for products.

- Form errors are announced to screen readers.

- Tap targets at least 44 by 44 pixels.

## 7.5 Data Privacy (Nigeria Data Protection Act 2023)

- Lawful basis documented for each data type: contract for orders, consent for marketing, legitimate interest for fraud prevention.

- Whether the business must register as a Data Controller of Major Importance is open (Q16). If it must, audit duties apply.

- A privacy notice is shown at sign-up in plain language.

- Explicit consent is required for marketing SMS and email. Opt-out is available in one tap.

- Personal data is limited to what the service needs: email, phone (verified before completing a purchase), name, delivery address, order history, and payment reference. Card data is never stored by the app.

- Access, correction, and deletion requests follow FR-049 and close within 30 days.

- Retention: order records kept for 6 years [ASSUMPTION A-07: confirm with a Nigerian accountant]. Account data is deleted within 30 days of a deletion request, except records the law requires us to keep.

- Data processing agreements in place with Supabase, Vercel, Flutterwave, and the SMS provider.

- Breach response plan documented. Breaches are reported to the Nigeria Data Protection Commission within 72 hours of awareness.

- **Database region:** A Supabase region chosen after checking current options and NDPA transfer rules with counsel. [VERIFY]

## 7.6 Browser and Device Support

- Chrome, Edge, Firefox, and Safari (latest two major versions).

- Android Chrome 100 and above. iOS Safari 15 and above.

- Responsive layouts for screen widths from 360 px to 1440 px.

- Works on low-end Android devices with 2 GB RAM. Tested on at least 3 real devices before launch.

- Offline: shows the last cached menu and a clear offline message.

## 7.7 Observability

- Error tracking for frontend and backend (for example: Sentry).

- Structured logs for all API routes, webhooks, payment events, and AI jobs.

- Uptime monitoring with an alert to admin within 5 minutes of downtime.

- Dashboard showing orders per hour, payment success rate, late deliveries, refund rate, webhook failures, and AI job failures.

- Alert if the first-attempt payment success rate falls below 85% over 30 minutes (K3).

# 8. Business Model

## 8.1 Revenue Streams

- **Cooked food margin:** Sale price of 1 kg and 2 kg bowls, minus ingredients, packaging, and kitchen labor.

- **Pantry product margin:** Sale price of packaged goods, minus landed cost (purchase, import duty where applicable, shipping, storage).

- **Delivery fees:** A fee per zone, charged to the customer and shown at checkout. Delivery fee revenue is shown as a line in both unit tables below.

No commission model in the MVP.

## 8.2 Unit Economics: One 1 kg Bowl

All figures are planning placeholders [ASSUMPTION A-09] until real kitchen costs are confirmed. Replace them before launch.

| Line item | Amount (NGN) |
| --- | --- |
| Selling price (1 kg bowl) | 4,500 |
| Ingredients | (1,800) |
| Packaging | (350) |
| Kitchen labor (allocated) | (500) |
| Gross product margin before fees | 1,850 |
| Flutterwave fee (planning rate 1.4% card, blended rate to verify) [A-10] | (63) |
| Rider cost per drop [A-31 cost rule] | (600) |
| Delivery fee charged to customer (set per zone, Q13; placeholder) | 0 |
| Contribution per bowl | 1,187 (about 26.4%) |

## 8.3 Unit Economics: One Pantry Pack

Example: one 400 g imported snack pack. Figures are placeholders [ASSUMPTION A-09].

| Line item | Amount (NGN) |
| --- | --- |
| Selling price | 3,000 |
| Landed cost (purchase, shipping, duty allocation) | (2,000) |
| Storage and handling (allocated) | (100) |
| Gross product margin before fees | 900 |
| Flutterwave fee (planning rate 1.4%, blended rate to verify) [A-10] | (42) |
| Rider cost per drop (same cost as a cooked drop) | (600) |
| Delivery fee charged to customer (set per zone, Q13; placeholder) | 0 |
| Contribution per pack | 258 (about 8.6%) |

**Finding:** One pack does not cover a rider drop. The pantry model works only with a minimum basket. See the basket example below.

## 8.3a Unit Economics: Pantry Basket at the NGN 10,000 Minimum

This example holds the pack cost ratio from 8.3 constant [A-29].

| Line item | Amount (NGN) |
| --- | --- |
| Basket selling price (pantry minimum) | 10,000 |
| Landed cost (66.7% of price, as in 8.3) | (6,667) |
| Storage and handling (3.3% of price) | (333) |
| Gross product margin before fees | 3,000 |
| Flutterwave fee (planning rate 1.4%) | (140) |
| Rider cost per drop | (600) |
| Delivery fee charged to customer (placeholder) | 0 |
| Contribution per basket | 2,260 (about 22.6%) |

## 8.4 Pricing Rules

- 1. **Bulk pricing:** The 2 kg price equals 2 times the 1 kg price, minus a 5% bulk discount, rounded to the nearest NGN 50 [ASSUMPTION A-04]. Example: 1 kg at NGN 4,500 gives 2 kg at NGN 8,550.

- 2. **Pantry prices:** Set by admin in NGN. An import cost change triggers a price review within 7 days.

- 3. **Final price:** The price shown at checkout is final. Prices do not change after payment.

- 4. **Cooked minimum:** The price of one 1 kg bowl, default NGN 4,500 [ASSUMPTION A-02].

- 5. **Pantry minimum:** NGN 10,000 [ASSUMPTION A-29]. Set by admin, alongside the flat pantry fee question (Q19).

- 6. **Free delivery:** Free delivery above NGN 25,000 combined order value [A-05].

- 7. **Payment fees:** Flutterwave fees are absorbed in margin. The MVP does not add a payment fee for the customer [A-06]. The planning rate is 1.4% for card. Use the blended rate from the Flutterwave dashboard before pricing is final (Q10).

- 8. **Dispatch cost:** One drop costs NGN 600 in every sub-order type [A-31].

# 9. Risks

Each mitigation is labeled **Process** (the kitchen operator or admin owns it, no build work) or **Feature** (a functional requirement builds it).

| Risk | Likelihood | Impact | Mitigation |
| --- | --- | --- | --- |
| Food safety incident (spoilage, contamination) | Medium | High | Process: cold chain steps, recall procedure, and kitchen power plan owned by the kitchen operator.<br>Feature: FR-050 incident log; FR-054 dispatch timer (2 hours from packing). |
| Late or failed deliveries damage trust | High | High | Feature: FR-011 fixed windows with capacity (FR-039); FR-036 late flag; FR-033 proof; FR-035 failure codes.<br>Process: refund policy (Q12). |
| Traffic and fuel costs in Lagos exceed budget | High | Medium | Feature: FR-027 zone-based fees; launch zones only (Q13).<br>Process: admin batches routes. |
| Exchange rate changes raise imported product costs | High | Medium | Process: weekly price review for imported items.<br>Phase 2 feature: price change alerts (Section 13). |
| Payment fraud or failed verification | Medium | High | Feature: server-side verification (FR-024); webhook signature checks and WebhookEvent dedupe (Section 7.2); FR-051 fraud review above NGN 50,000. |
| OTP delivery failures on SMS | Medium | High | Feature: FR-052 voice OTP fallback (Could); RateLimit table.<br>Process: choose an SMS route with Nigerian delivery (Q8). |
| Data breach or privacy complaint under NDPA 2023 | Low | High | Feature: FR-049 data requests; RLS as a second layer (Section 7.2).<br>Process: breach plan, data processing agreements, DCMI check (Q16). |
| Single developer capacity limits delivery | High | High | Process: the Must list is frozen at the start of Phase 1. Should and Could items move to Phase 2 without debate. |
| AI tags or classifications are wrong and mislead customers | Medium | Medium | Feature: FR-040 admin approval; FR-021 approved-only display; restricted tag list (6.5).<br>Process: weekly review of rejected suggestions. |
| Low demand for pantry imports | Medium | Medium | Process: start with 30 to 50 curated products. Track K5 (pantry share) per product. |
| Power outage affects kitchen operations | High | Medium | Feature: FR-053 outage capacity cap.<br>Process: backup power plan owned by the kitchen operator. |
| AI score anchors reviewers into approving or rejecting | Medium | High | Process: reviewers are trained that the score is advisory.<br>Feature: FR-061 feedback; K8 measures agreement. |
| Recycled or fraudulent photos used for refund claims | High | Medium | Feature: FR-063 duplicate check; DUPLICATE_IMAGE flag.<br>Process: admin spot checks on high-value claims. |
| Customer photos expose private homes or people (NDPA) | Medium | High | Feature: FR-062 private storage, signed URLs, EXIF removal, and retention.<br>Process: photo guidance in app; data protection impact assessment (Q25). |
| Refund payouts exceed product margin | Medium | High | Feature: FR-055 claim window and amount cap per policy rule.<br>Process: policy rules set by Q23. |
| Human review backlog delays refunds | High | Medium | Feature: FR-059 priority queue (HIGH and NORMAL); K9 turnaround target.<br>Process: named reviewer and hours (Q24). |
| Prompt injection through customer text | Medium | Medium | Feature: customer text treated as data; output schema validation; model has no tool to change claims or issue refunds. |

# 10. Prisma Data Model

Schema definitions only. PostgreSQL on Supabase. All money fields are stored in kobo as Int (NGN 4,500 is stored as 450000).

```
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider  = "postgresql"
  url       = env("DATABASE_URL")
  directUrl = env("DIRECT_URL")
}

enum Role {
  CUSTOMER
  RIDER
  ADMIN
  SUPER_ADMIN
}

enum ActorType {
  USER
  SYSTEM
  WEBHOOK
}

enum ProductType {
  DRY
  WET
}

enum ItemType {
  PRODUCT
  DISH
}

enum PortionSize {
  KG_1
  KG_2
}

enum SubOrderType {
  COOKED
  PANTRY
}

enum OrderStatus {
  PENDING_PAYMENT
  CONFIRMED
  CANCELLED
  EXPIRED
  PARTIALLY_REFUNDED
  REFUNDED
}

enum SubOrderStatus {
  PENDING
  PREPARING
  READY
  ASSIGNED
  PICKED_UP
  OUT_FOR_DELIVERY
  DELIVERED
  FAILED
  CANCELLED
}

enum PaymentMethod {
  FLUTTERWAVE_CARD
  FLUTTERWAVE_TRANSFER
  FLUTTERWAVE_USSD
  FLUTTERWAVE_BANK_ACCOUNT
  CASH_ON_DELIVERY
}

enum PaymentStatus {
  PENDING
  SUCCESSFUL
  FAILED
  REFUNDED_PARTIAL
  REFUNDED_FULL
}

enum TagStatus {
  PENDING_REVIEW
  APPROVED
  REJECTED
}

enum AiJobStatus {
  PENDING
  RUNNING
  DONE
  FAILED
  MANUAL
}

enum ApprovedTagKind {
  DIETARY
  ALLERGEN
}

enum FailureReason {
  CUSTOMER_UNREACHABLE
  WRONG_ADDRESS
  REFUSED
  OTHER
}

enum NotificationChannel {
  SMS
  EMAIL
  PUSH
  IN_APP
}

model User {
  id                String         @id @default(uuid()) @db.Uuid
  supabaseUid       String         @unique @db.Uuid
  phone             String?        @unique @db.VarChar(16)
  phoneVerifiedAt   DateTime?
  name              String?        @db.VarChar(100)
  email             String?        @unique @db.VarChar(255)
  role              Role           @default(CUSTOMER)
  marketingOptIn    Boolean        @default(false)
  createdAt         DateTime       @default(now())
  updatedAt         DateTime       @updatedAt
  deletedAt         DateTime?

  addresses         Address[]
  cart              Cart?
  orders            Order[]
  riderJobs         DeliveryJob[]
  refunds           Refund[]
  auditLogs         AuditLog[]
  notifications     Notification[]
  reviewedTags      ItemTag[]
  foodIncidents     FoodIncident[]
  customerClaims    RefundClaim[] @relation("ClaimCustomer")
  decidedClaims     RefundClaim[] @relation("ClaimDecider")
  claimDecisions    ClaimDecision[]
  feedback          ClaimFeedback[]

  @@index([role])
}

model RateLimit {
  id            String    @id @default(uuid()) @db.Uuid
  key           String    @unique @db.VarChar(200)
  count         Int       @default(0)
  windowStart   DateTime
  blockedUntil  DateTime?
  updatedAt     DateTime  @updatedAt
}

model Address {
  id          String       @id @default(uuid()) @db.Uuid
  userId      String       @db.Uuid
  label       String       @db.VarChar(50)
  area        String       @db.VarChar(100)
  street      String       @db.VarChar(200)
  landmark    String?      @db.VarChar(200)
  phone       String       @db.VarChar(16)
  isDefault   Boolean      @default(false)
  zoneId      String       @db.Uuid
  createdAt   DateTime     @default(now())

  user        User         @relation(fields: [userId], references: [id], onDelete: Cascade)
  zone        DeliveryZone @relation(fields: [zoneId], references: [id])
  orders      Order[]

  @@index([userId])
}

model DeliveryZone {
  id          String           @id @default(uuid()) @db.Uuid
  name        String           @db.VarChar(100)
  feeKobo     Int
  isActive    Boolean          @default(true)

  addresses   Address[]
  windows     DeliveryWindow[]
}

model DeliveryWindow {
  id          String                    @id @default(uuid()) @db.Uuid
  zoneId      String                    @db.Uuid
  label       String                    @db.VarChar(50)
  startTime   DateTime                  @db.Time
  endTime     DateTime                  @db.Time
  isActive    Boolean                   @default(true)

  zone        DeliveryZone              @relation(fields: [zoneId], references: [id])
  capacities  DeliveryWindowCapacity[]
  subOrders   SubOrder[]

  @@index([zoneId])
}

model DeliveryWindowCapacity {
  id          String         @id @default(uuid()) @db.Uuid
  windowId    String         @db.Uuid
  date        DateTime       @db.Date
  capacity    Int
  reserved    Int            @default(0)

  window      DeliveryWindow @relation(fields: [windowId], references: [id])

  @@unique([windowId, date])
}

model Category {
  id            String       @id @default(uuid()) @db.Uuid
  name          String       @unique @db.VarChar(100)
  productType   ProductType

  products      Product[]
}

model Dish {
  id            String         @id @default(uuid()) @db.Uuid
  name          String         @db.VarChar(150)
  description   String         @db.VarChar(1000)
  ingredients   String         @db.Text
  price1KgKobo  Int
  price2KgKobo  Int
  isPublished   Boolean        @default(false)
  isSoldOut     Boolean        @default(false)
  createdAt     DateTime       @default(now())
  updatedAt     DateTime       @updatedAt

  tags          ItemTag[]
  cartItems     CartItem[]
  orderItems    SubOrderItem[]

  @@index([isPublished, isSoldOut])
}

model Product {
  id                 String         @id @default(uuid()) @db.Uuid
  name               String         @db.VarChar(150)
  brand              String         @db.VarChar(100)
  origin             String         @db.VarChar(100)
  isImported         Boolean        @default(false)
  productType        ProductType
  categoryId         String         @db.Uuid
  sizeLabel          String         @db.VarChar(50)
  priceKobo          Int
  imageUrl           String         @db.VarChar(500)
  altText            String         @db.VarChar(300)
  sourcingNote       String?        @db.VarChar(300)
  shelfLifeNote      String?        @db.VarChar(300)
  stockQuantity      Int            @default(0)
  lowStockThreshold  Int            @default(5)
  isPublished        Boolean        @default(false)
  createdAt          DateTime       @default(now())
  updatedAt          DateTime       @updatedAt

  category           Category       @relation(fields: [categoryId], references: [id])
  tags               ItemTag[]
  cartItems          CartItem[]
  orderItems         SubOrderItem[]

  @@index([productType, isPublished])
  @@index([categoryId])
}

model ApprovedTag {
  id          String           @id @default(uuid()) @db.Uuid
  name        String           @unique @db.VarChar(50)
  kind        ApprovedTagKind
  isActive    Boolean          @default(true)

  itemTags    ItemTag[]
}

model ItemTag {
  id              String       @id @default(uuid()) @db.Uuid
  dishId          String?      @db.Uuid
  productId       String?      @db.Uuid
  approvedTagId   String?      @db.Uuid
  suggestedName   String       @db.VarChar(50)
  confidence      Float
  status          TagStatus    @default(PENDING_REVIEW)
  reasoningShort  String?      @db.VarChar(200)
  reviewedById    String?      @db.Uuid
  reviewedAt      DateTime?
  createdAt       DateTime     @default(now())

  dish            Dish?        @relation(fields: [dishId], references: [id], onDelete: Cascade)
  product         Product?     @relation(fields: [productId], references: [id], onDelete: Cascade)
  approvedTag     ApprovedTag? @relation(fields: [approvedTagId], references: [id])
  reviewedBy      User?        @relation(fields: [reviewedById], references: [id])

  @@index([status])
  @@index([dishId])
  @@index([productId])
}

model AiJob {
  id          String      @id @default(uuid()) @db.Uuid
  itemType    ItemType
  itemId      String      @db.Uuid
  status      AiJobStatus @default(PENDING)
  attempts    Int         @default(0)
  lastError   String?     @db.VarChar(500)
  createdAt   DateTime    @default(now())
  updatedAt   DateTime    @updatedAt

  @@index([status, createdAt])
  @@index([itemType, itemId])
}

model Cart {
  id          String     @id @default(uuid()) @db.Uuid
  userId      String     @unique @db.Uuid
  expiresAt   DateTime
  updatedAt   DateTime   @updatedAt

  user        User       @relation(fields: [userId], references: [id], onDelete: Cascade)
  items       CartItem[]
}

model CartItem {
  id           String       @id @default(uuid()) @db.Uuid
  cartId       String       @db.Uuid
  dishId       String?      @db.Uuid
  productId    String?      @db.Uuid
  portionSize  PortionSize?
  quantity     Int          @default(1)
  note         String?      @db.VarChar(200)

  cart         Cart         @relation(fields: [cartId], references: [id], onDelete: Cascade)
  dish         Dish?        @relation(fields: [dishId], references: [id])
  product      Product?     @relation(fields: [productId], references: [id])

  @@index([cartId])
}

model Order {
  id                    String       @id @default(uuid()) @db.Uuid
  orderNumber           String       @unique @db.VarChar(20)
  userId                String       @db.Uuid
  addressId             String       @db.Uuid
  status                OrderStatus  @default(PENDING_PAYMENT)
  subtotalKobo          Int
  deliveryFeeKobo       Int
  totalKobo             Int
  holdExpiresAt         DateTime?
  requiresFraudReview   Boolean      @default(false)
  fraudClearedAt        DateTime?
  createdAt             DateTime     @default(now())
  updatedAt             DateTime     @updatedAt

  user                  User         @relation(fields: [userId], references: [id])
  address               Address      @relation(fields: [addressId], references: [id])
  subOrders             SubOrder[]
  payment               Payment?

  @@index([userId, createdAt])
  @@index([status, holdExpiresAt])
}

model SubOrder {
  id              String          @id @default(uuid()) @db.Uuid
  orderId         String          @db.Uuid
  type            SubOrderType
  status          SubOrderStatus  @default(PENDING)
  windowId        String          @db.Uuid
  scheduledDate   DateTime        @db.Date
  subtotalKobo    Int
  notes           String?         @db.VarChar(200)
  createdAt       DateTime        @default(now())
  updatedAt       DateTime        @updatedAt

  order           Order           @relation(fields: [orderId], references: [id], onDelete: Cascade)
  window          DeliveryWindow  @relation(fields: [windowId], references: [id])
  items           SubOrderItem[]
  deliveryJob     DeliveryJob?
  refunds         Refund[]
  incidents       FoodIncident[]
  claims          RefundClaim[]

  @@index([status, scheduledDate])
  @@index([windowId, scheduledDate])
}

model SubOrderItem {
  id              String       @id @default(uuid()) @db.Uuid
  subOrderId      String       @db.Uuid
  dishId          String?      @db.Uuid
  productId       String?      @db.Uuid
  portionSize     PortionSize?
  quantity        Int
  unitPriceKobo   Int
  lineTotalKobo   Int

  subOrder        SubOrder     @relation(fields: [subOrderId], references: [id], onDelete: Cascade)
  dish            Dish?        @relation(fields: [dishId], references: [id])
  product         Product?     @relation(fields: [productId], references: [id])

  @@index([subOrderId])
}

model Payment {
  id                  String        @id @default(uuid()) @db.Uuid
  orderId             String        @unique @db.Uuid
  method              PaymentMethod
  status              PaymentStatus @default(PENDING)
  amountKobo          Int
  flutterwaveTxRef    String?       @unique @db.VarChar(100)
  flutterwaveTxId     String?       @unique @db.VarChar(100)
  verifiedAt          DateTime?
  createdAt           DateTime      @default(now())
  updatedAt           DateTime      @updatedAt

  order               Order         @relation(fields: [orderId], references: [id])
  refunds             Refund[]

  @@index([status])
}

model Refund {
  id                    String     @id @default(uuid()) @db.Uuid
  paymentId             String     @db.Uuid
  subOrderId            String?    @db.Uuid
  amountKobo            Int
  reason                String     @db.VarChar(300)
  issuedById            String     @db.Uuid
  flutterwaveRefundId   String?    @db.VarChar(100)
  createdAt             DateTime   @default(now())

  payment               Payment    @relation(fields: [paymentId], references: [id])
  subOrder              SubOrder?  @relation(fields: [subOrderId], references: [id])
  issuedBy              User       @relation(fields: [issuedById], references: [id])

  @@index([paymentId])
}

model WebhookEvent {
  id            String    @id @default(uuid()) @db.Uuid
  provider      String    @db.VarChar(50)
  eventId       String    @unique @db.VarChar(150)
  payload       Json
  processedAt   DateTime?
  createdAt     DateTime  @default(now())
}

model DeliveryJob {
  id                    String          @id @default(uuid()) @db.Uuid
  subOrderId            String          @unique @db.Uuid
  riderId               String?         @db.Uuid
  assignedAt            DateTime?
  pickedUpAt            DateTime?
  outForDeliveryAt      DateTime?
  deliveredAt           DateTime?
  failedAt              DateTime?
  failureReason         FailureReason?
  failureNote           String?         @db.VarChar(300)
  proofPhotoUrl         String?         @db.VarChar(500)
  proofRecipientName    String?         @db.VarChar(100)
  cashCollectedKobo     Int?
  dispatchFlaggedAt     DateTime?
  lateFlaggedAt         DateTime?
  createdAt             DateTime        @default(now())

  subOrder              SubOrder        @relation(fields: [subOrderId], references: [id], onDelete: Cascade)
  rider                 User?           @relation(fields: [riderId], references: [id])

  @@index([riderId])
}

model FoodIncident {
  id              String      @id @default(uuid()) @db.Uuid
  reportedById    String      @db.Uuid
  occurredAt      DateTime
  description     String      @db.Text
  actionTaken     String      @db.Text
  createdAt       DateTime    @default(now())

  reportedBy      User        @relation(fields: [reportedById], references: [id])
  subOrders       SubOrder[]
}

model Notification {
  id              String              @id @default(uuid()) @db.Uuid
  userId          String              @db.Uuid
  channel         NotificationChannel
  template        String              @db.VarChar(100)
  payload         Json
  idempotencyKey  String              @unique @db.VarChar(150)
  sentAt          DateTime?
  failedCount     Int                 @default(0)
  createdAt       DateTime            @default(now())

  user            User                @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@index([userId, createdAt])
}

model AuditLog {
  id           String    @id @default(uuid()) @db.Uuid
  actorType    ActorType
  actorId      String?   @db.Uuid
  action       String    @db.VarChar(100)
  targetType   String    @db.VarChar(50)
  targetId     String    @db.VarChar(100)
  beforeJson   Json?
  afterJson    Json?
  createdAt    DateTime  @default(now())

  actor        User?     @relation(fields: [actorId], references: [id])

  @@index([actorId, createdAt])
  @@index([targetType, targetId])
}
```

### Model notes

- Dishes and products are unpublished, never deleted, once they appear in a cart or order. This keeps foreign keys intact.

- Refunds target a sub-order through Refund.subOrderId. Payment stays one charge per order. This refines v0.1 and matches FR-024 and FR-042.

- Stock holds: an expired hold (Order.holdExpiresAt passed while PENDING_PAYMENT) releases stock and window reservations through a scheduled job.

- Cart expiry is stored on Cart.expiresAt (30 days, A-30).

- Supabase Auth owns the sign-in session. User.supabaseUid links each app user to that identity.

### Refund claim models (added in v0.3)

These models extend Section 10. The User and SubOrder models gain the matching back-relations listed in the notes below.

```
enum RefundReason {
  WRONG_ITEM
  MISSING_ITEM
  SPOILED_OR_OFF
  DAMAGED_PACK
  WRONG_PORTION
  LATE_DELIVERY
  NOT_RECEIVED
  OTHER
}

enum ClaimStatus {
  SUBMITTED
  ASSESSED
  IN_REVIEW
  MORE_EVIDENCE_REQUESTED
  APPROVED
  PARTIALLY_APPROVED
  REJECTED
  CLOSED
}

enum LikelihoodBand {
  LIKELY
  POSSIBLE
  UNLIKELY
  INSUFFICIENT_EVIDENCE
}

enum ReviewPriority {
  HIGH
  NORMAL
}

enum AdminDecision {
  APPROVE_FULL
  APPROVE_PARTIAL
  REJECT
  REQUEST_MORE_EVIDENCE
}

enum FeedbackVerdict {
  AGREE
  DISAGREE
}

enum EvidenceKind {
  TEXT_POINT
  PHOTO
}

model RefundPolicyRule {
  id                String            @id @default(uuid()) @db.Uuid
  reason            RefundReason
  claimWindowHours  Int
  maxAmountKobo     Int?
  conditions        Json
  isActive          Boolean           @default(true)
  updatedAt         DateTime          @updatedAt

  assessments       ClaimAssessment[]
}

model RefundClaim {
  id                    String          @id @default(uuid()) @db.Uuid
  subOrderId            String          @db.Uuid
  customerId            String          @db.Uuid
  reason                RefundReason
  requestedAmountKobo   Int
  status                ClaimStatus     @default(SUBMITTED)
  priority              ReviewPriority  @default(NORMAL)
  submittedAt           DateTime        @default(now())
  decidedAt             DateTime?
  decidedById           String?         @db.Uuid

  subOrder              SubOrder        @relation(fields: [subOrderId], references: [id])
  customer              User            @relation("ClaimCustomer", fields: [customerId], references: [id])
  decidedBy             User?           @relation("ClaimDecider", fields: [decidedById], references: [id])
  evidence              ClaimEvidence[]
  assessments           ClaimAssessment[]
  decisions             ClaimDecision[]

  @@index([subOrderId, status])
  @@index([status, priority, submittedAt])
}

model ClaimEvidence {
  id              String       @id @default(uuid()) @db.Uuid
  claimId         String       @db.Uuid
  kind            EvidenceKind
  text            String?      @db.VarChar(100)
  photoPath       String?      @db.VarChar(500)
  sha256          String?      @db.VarChar(64)
  perceptualHash  String?      @db.VarChar(64)
  createdAt       DateTime     @default(now())

  claim           RefundClaim  @relation(fields: [claimId], references: [id], onDelete: Cascade)

  @@index([claimId])
  @@index([perceptualHash])
}

model ClaimAssessment {
  id                String            @id @default(uuid()) @db.Uuid
  claimId           String            @db.Uuid
  modelVersion      String            @db.VarChar(100)
  band              LikelihoodBand?
  score             Int?
  evidenceFor       Json
  evidenceMissing   Json
  flags             Json
  policyRuleId      String?           @db.Uuid
  rationale         String?           @db.VarChar(300)
  status            AiJobStatus       @default(PENDING)
  createdAt         DateTime          @default(now())

  claim             RefundClaim       @relation(fields: [claimId], references: [id], onDelete: Cascade)
  policyRule        RefundPolicyRule? @relation(fields: [policyRuleId], references: [id])
  feedback          ClaimFeedback[]

  @@index([claimId, createdAt])
}

model ClaimFeedback {
  id              String          @id @default(uuid()) @db.Uuid
  assessmentId    String          @db.Uuid
  adminId         String          @db.Uuid
  verdict         FeedbackVerdict
  reason          String?         @db.VarChar(300)
  createdAt       DateTime        @default(now())

  assessment      ClaimAssessment @relation(fields: [assessmentId], references: [id], onDelete: Cascade)
  admin           User            @relation(fields: [adminId], references: [id])
}

model ClaimDecision {
  id            String         @id @default(uuid()) @db.Uuid
  claimId       String         @db.Uuid
  adminId       String         @db.Uuid
  decision      AdminDecision
  amountKobo    Int?
  reason        String         @db.VarChar(500)
  refundId      String?        @unique @db.Uuid
  createdAt     DateTime       @default(now())

  claim         RefundClaim    @relation(fields: [claimId], references: [id])
  admin         User           @relation(fields: [adminId], references: [id])
}
```

### Back-relations and notes (added in v0.3)

- User gains: customerClaims RefundClaim[] (ClaimCustomer), decidedClaims RefundClaim[] (ClaimDecider), claimDecisions ClaimDecision[], feedback ClaimFeedback[].

- SubOrder gains: claims RefundClaim[].

- ClaimDecision.refundId holds the Refund created through FR-042. Refunds are never created directly from an assessment.

- Claim photos sit in a private storage bucket. photoPath holds the storage key, never a public URL.

# 11. Success Metrics

**North-star metric:** Weekly paid orders delivered within their window (cooked and pantry).

## 11.1 KPIs

| # | KPI | Target | Measurement Window |
| --- | --- | --- | --- |
| K1 | On-time delivery rate: paid sub-orders delivered within window, launch zones only | 90% or more | Rolling 7 days |
| K2 | 14-day repeat purchase rate: customers who order again within 14 days of a first paid order. Each monthly cohort is measured at its 14-day mark. | 30% or more | Monthly cohort, measured at day 14 |
| K3 | Payment success rate (Flutterwave, first attempt). Alert fires below 85% over 30 minutes. | 85% or more | Rolling 7 days |
| K4 | Average order value (cooked and pantry) | NGN 8,000 or more | Monthly |
| K5 | Pantry share of sub-orders | 25% or more | Monthly |
| K6 | Contribution per paid order, after ingredients, Flutterwave fees, and dispatch [A-09] | NGN 800 or more, blended [A-31] | Rolling 30 days |
| K7 | Refund rate: refunded orders as a share of paid orders | Under 3% | Monthly |
| K8 | Calibration: agreement between the AI band and the human decision, for LIKELY and UNLIKELY bands | 80% or more after 100 decisions | Rolling 30 days |
| K9 | Median hours from claim submission to human decision | 24 hours or less | Monthly |

## 11.2 Monitored Measures (not build tests)

- **M1: OTP SMS delivery.** 95% of OTP SMS delivered within 30 seconds, as reported by the SMS provider. This is monitored, not an acceptance test. Failures trigger FR-052 review.

- **M2: Food safety.** Zero food safety incidents that reach a customer, measured over each 60-day window. Incidents are recorded under FR-050.

## 11.3 Definitions

- **Active customer:** A customer with at least one paid order in the last 30 days.

- **Paid order:** An Order with status CONFIRMED and a Payment with status SUCCESSFUL, or a COD order whose cash was collected under FR-033.

## 11.4 Launch Targets (first 60 days)

- 50 active customers by day 30.

- 150 completed paid orders by day 60.

- Zero food safety incidents that reach a customer (M2).

# 12. Assumptions

Every item below is a flagged assumption or a documented design decision. Each has a one-line reason.

| ID | Assumption or Decision | Reason |
| --- | --- | --- |
| A-01 | A working household spends 1 to 2 hours a day on food tasks | Sizes the problem statement. Replace with interview data (Q21). |
| A-02 | Cooked minimum order is the price of one 1 kg bowl (default NGN 4,500) | A customer must be able to order one bowl. Set by admin. |
| A-03 | COD cap of NGN 50,000 | Limits rider cash exposure. |
| A-04 | 2 kg price equals 2 times the 1 kg price, minus 5%, rounded to NGN 50 | Gives a real bulk discount. Example: NGN 8,550 for 2 kg. |
| A-05 | Free delivery above NGN 25,000 combined order value | Rewards larger baskets. |
| A-06 | Payment fees absorbed in margin, not passed to customer | Keeps checkout simple at launch. |
| A-07 | Order records kept for 6 years | Common accounting retention. Confirm locally. |
| A-08 | Database region chosen after checking current Supabase options and NDPA transfer rules | Replaces the v0.1 claim of a region close to Lagos, which was not verified. See Section 7.5. |
| A-09 | Unit economics figures are placeholders | No real kitchen or import cost data yet. |
| A-10 | Flutterwave planning rate 1.4% for card, with a blended rate to verify | Card rate used as the planning figure. Verify on the dashboard (Q10). |
| A-11 | AI tagging cost under NGN 5 per item; NGN 20,000 monthly cap | Keeps AI spend predictable during the MVP. |
| A-12 | Voice OTP as a fallback for SMS failure | Reduces login failure risk on Nigerian networks (FR-052). |
| A-13 | Money stored in kobo as Int | Avoids rounding errors and matches FR-026. |
| D-1 | Design decision: one LLM provider, with keyword fallback (was A-14) | Architecture choice. Not an assumption. |
| A-15 | Approved tag list maintained by admin in the ApprovedTag table | Prevents unapproved or misleading tags from reaching customers. |
| A-16 | Window closes 2 hours before start (FR-011) | Gives the kitchen and dispatch time to prepare. |
| A-17 | Late flag 15 minutes after window end (FR-036) | Early enough to recover a delivery. |
| A-18 | Rider holds at most 8 active deliveries (FR-031) | Keeps one rider on a reachable route. |
| A-19 | OTP expires in 5 minutes; 5 failed attempts block for 30 minutes (FR-002, FR-003) | Balances security and user effort. |
| A-20 | Launch load of 200 concurrent users (7.1) | Enough for launch volume, with margin. |
| A-21 | AI confidence threshold of 0.7 (6.6) | Starting point for review. Tune after 100 items. |
| A-22 | Fraud review above NGN 50,000 (FR-051) | Matches the COD cap. |
| A-23 | Dispatch within 2 hours of packing (FR-054) | Food safety limit. Confirm with the kitchen. |
| A-24 | Stock and window hold of 15 minutes at checkout (FR-028) | Enough time to pay without locking stock too long. |
| A-25 | 5 saved addresses per user (FR-004) | Covers home, work, and family. |
| A-26 | Working name "TBD" | Name not chosen yet. |
| A-27 | 99.5% monthly uptime; RTO 4 hours; RPO 24 hours (7.3) | Realistic for a solo-built MVP. Revisit after Phase 2 data. |
| A-28 | A worker runs at least once a minute for AI jobs (6.3) | Vercel Hobby cron runs daily. Needs a paid plan or an external scheduler. Verify before Phase 1. |
| A-29 | Pantry minimum NGN 10,000; pack cost ratio held constant in the basket example (8.3a) | Gives a basket size that covers a rider drop. Replace with real landed costs. |
| A-30 | Cart kept 30 days; 10 units maximum per dish per order; photo proof under 2 MB | Standard limits to keep carts clean and storage small. |
| A-31 | One rider drop costs NGN 600 in every sub-order type | Same rider, same route. Replace with real rider cost. |
| A-32 | Refund claim window of 48 hours after delivery | Covers the time a customer needs to notice a problem. Pending the refund policy (Q23). |
| A-33 | Up to 4 photos per claim, each under 5 MB | Enough to show item and packaging. Limits storage and cost. |
| A-34 | 95% of AI assessments complete within 60 seconds | Keeps the customer waiting time short. Measured after build. |
| A-35 | Score bands: LIKELY 70 to 100; POSSIBLE 40 to 69; UNLIKELY 0 to 39; INSUFFICIENT_EVIDENCE under 2 evidence points or no usable photo | Starting thresholds. Tune after the 50-claim test and K8 results. |
| A-36 | HIGH review priority for spoilage claims or amounts of NGN 20,000 or more | Food safety and larger money first. |
| A-37 | Calibration test on 50 labeled claims; 80% agreement target after 100 decisions | Small enough to run in Phase 1, large enough to show a pattern. |
| A-38 | Claim photos deleted 90 days after the decision unless a dispute is open | Data minimization under the NDPA. Confirm with counsel (Q25). |

# 13. Phased Roadmap

## Phase 0: Setup (1 week)

**Scope:**

- Create the Next.js project (App Router, TypeScript strict) and configure Tailwind CSS.

- Create the Supabase project. Connect Prisma with the pooled and direct URLs. Enable Supabase Auth for phone OTP.

- Set up Vercel deployment with preview branches.

- Configure the Flutterwave sandbox, the webhook endpoint, and signature checks.

- Set up error tracking, logging, and uptime monitoring.

- Write the first Prisma migration from Section 10.

- Set up CI: lint, type check, tests, dependency scan.

**Exit criteria:**

- App deploys to Vercel from the main branch.

- Prisma migration applies cleanly to Supabase.

- Flutterwave sandbox payment completes and the webhook signature validates.

- Error tracking receives a test event.

- Supabase backup plan and database region verified (Section 7).

## Phase 1: MVP (10 to 12 weeks at 20 hours per week [ASSUMPTION: confirm weekly hours before Phase 0 ends])

**Scope:** The Must list in Section 5, frozen at the start of Phase 1. It includes:

- Email and password sign-up/sign-in through Supabase Auth, with deferred +234 phone OTP verification at checkout and the RateLimit table.

- Kitchen menu, cart, and checkout with Flutterwave and COD (COOKED-only orders).

- Pantry catalog with Dry and Wet classification and the routing rules.

- Admin panel: dishes, products, capacity, tag approval, orders, refunds, audit log, incident log.

- Rider view and dispatch board with failure reasons and COD proof.

- SMS notifications for core events.

- AI tagging worker with keyword fallback and admin review.

- Privacy notice, consent, and data subject request handling (FR-049).

- Refund claims: intake, AI evidence assessment, and admin judgment panel (Must items in 5.9: FR-055 to FR-060, FR-062).

**Exit criteria:**

- End-to-end tests pass for: sign up, add to cart, pay by card, pay by bank transfer, COD order, rider delivery, failed delivery, refund.

- 5 real test orders completed in Lagos with a real kitchen and real riders.

- All Must acceptance criteria verified.

- Load test passes 200 concurrent users with p95 under the targets in Section 7.1.

- Privacy notice and data processing agreement checklist complete.

- No critical or high security findings open.

## Phase 2: Growth (4 to 5 weeks)

**Scope:**

- Should requirements: reorder, order notes, photo proof of delivery, live status, email notifications, marketing consent flows.

- Price change alerts for imported products (moved from Section 9).

- Nutrient-content claims, after the kitchen provides verified nutrition data and counsel reviews labeling rules.

- Improved admin reporting on on-time delivery, repeat rate, and contribution per order.

- Refund calibration feedback (FR-061), duplicate photo check (FR-063), and agent follow-up questions (FR-064).

**Exit criteria:**

- 50 active customers reached.

- On-time delivery rate at or above 90% for 2 consecutive weeks.

- Repeat purchase rate measured for 2 full cohorts.

## Phase 3: Scale (6 to 8 weeks)

**Scope:**

- Could requirements and performance improvements.

- Third-party delivery integration evaluation.

- Search and recommendation pilot using the AI pipeline output.

- Second delivery zone in Lagos.

- Decision on a native app, based on usage data.

**Exit criteria:**

- Two active delivery zones.

- Pipeline handles 1,000 items with a failure rate below 2%.

- Decisions on the native app and third-party logistics documented.

**Total: 21 to 26 weeks** for one student developer (Phase 0 at 1 week, Phase 1 at 10 to 12 weeks, Phase 2 at 4 to 5 weeks, Phase 3 at 6 to 8 weeks). Recheck after Phase 0 measures actual pace.

# 14. Open Questions

Do not invent answers to these. Each question has an owner and a deadline. Questions Q16, Q17, and Q18 need a qualified Nigerian lawyer. This document does not give legal advice.

| # | Question | Who Must Answer | By When |
| --- | --- | --- | --- |
| Q1 | Is the kitchen owned by you, or do you have a partner kitchen? Who signs the NAFDAC registration? | Product owner | Before Phase 0 ends |
| Q2a | Who sources the foreign and local packaged products? | Product owner and sourcing partner | Before Phase 1 starts |
| Q2b | What is the import route, the duty cost, and which permits apply to each imported product? | Product owner, customs broker, and lawyer | Before Phase 1 starts |
| Q3 | Which delivery model at launch: in-house riders or a third-party partner? How many riders? | Product owner | Before Phase 1 starts |
| Q4 | What is the target price for a 1 kg bowl, a 2 kg bowl, and a typical pantry item? | Product owner, after a kitchen cost review | Before Phase 1 starts |
| Q5 | What is the confirmed delivery window length for cooked food? | Product owner | Before Phase 1 starts |
| Q6 | Is Nigerian-specific nutrition data needed for the MVP, or are generic dietary tags enough? | Product owner and a nutrition advisor | Before Phase 1 starts |
| Q7 | What does success mean for your portfolio: a working demo, real paying users, or both? | Product owner | Before Phase 0 ends |
| Q8 | Which SMS provider and OTP route will be used for Nigerian numbers? | Product owner | Before Phase 0 ends |
| Q9 | Which Supabase region hosts the database, and does counsel approve the data transfer? | Product owner and legal advisor | Before Phase 0 ends |
| Q10 | What is the confirmed Flutterwave fee schedule for your account, including the blended rate? | Product owner, from the Flutterwave dashboard | Before Phase 1 starts |
| Q11 | Which LLM provider powers AI tagging, and what is the approved monthly budget? | Product owner | Before Phase 1 starts |
| Q12 | What is the refund and return policy for perishable cooked food? | Product owner and kitchen operator | Before Phase 1 exit |
| Q13 | Which delivery zones are live at launch, and what fee applies to each? | Product owner | Before Phase 1 starts |
| Q14 | What is the cancellation policy and cutoff time for same-day cooked orders? | Product owner | Before Phase 1 starts |
| Q15 | Which legal entity owns the business, and does it need a registered business name for payments? | Product owner and lawyer | Before Phase 1 exit |
| Q16 | Must the business register as a Data Controller of Major Importance under the NDPA 2023? If so, what audit duties apply? | Product owner and lawyer | Before Phase 0 ends |
| Q17 | Which state food business licence does the kitchen need, in addition to NAFDAC? | Product owner and lawyer | Before Phase 1 starts |
| Q18 | Do imported pantry products each need NAFDAC registration or an import permit? | Product owner and lawyer | Before Phase 1 starts |
| Q19 | What is the minimum pantry basket, and is there a flat pantry delivery fee? | Product owner | Before Phase 1 starts |
| Q20 | What is the policy for health and nutrition claims on dishes? | Product owner and a nutrition advisor | Before Phase 2 starts |
| Q21 | Have five customer interviews been run to test the problem, and what are the household spend figures in Section 2? | Product owner | Before Phase 0 ends |
| Q22 | Will any Pantry item be classified WET? If yes, who delivers it, given the routing rules in Section 5.3? (Added during v0.2 consolidation.) | Product owner | Before Phase 1 starts |
| Q23 | What are the refund rules per reason (claim window, amount cap, and which reasons need photos)? This extends Q12. | Product owner and kitchen operator | Before Phase 1 starts |
| Q24 | Who reviews refund claims, for how many hours a day, and with what turnaround target? | Product owner | Before Phase 1 starts |
| Q25 | Has a data protection impact assessment been done for customer photos, and is photo retention (A-38) lawful under the NDPA 2023? | Product owner and lawyer | Before Phase 1 starts |
| Q26 | Can customers appeal a rejected claim, and who reviews the appeal? | Product owner | Before Phase 1 exit |
| Q27 | Who bears the cost of a refund issued in error, a chargeback, or a fraudulent claim? | Product owner and lawyer | Before Phase 1 exit |

# Appendix A: Change Log (v0.1 to v0.3)

Each change traces to the live review. Items marked (added) were introduced while consolidating the review and are flagged for your confirmation.

| Section | Change |
| --- | --- |
| 1 Summary | Cut to under 120 words. Pantry described as Dry or Wet items, matching Section 5. |
| 2 Problem | Added a naira placeholder for household spend and the interview question (Q21). |
| 3 Goals | G1 limited to launch zones. G2 and G3 show baseline not yet measured. |
| 4 Personas | Cooked minimum now equals one 1 kg bowl. Persona 3 uses COD only for cooked-only orders. |
| 5 Functional | FR-012 minimum equals one bowl. FR-017 Wet routing and admin classification. FR-019 stock quantity. FR-011 and FR-039 per-date capacity. FR-024 one charge per checkout. FR-025 COD rule. FR-026 kobo. FR-028 PENDING_PAYMENT with 15-minute hold. FR-033 proof required for COD. FR-002 SMS timing moved to measure M1. New: FR-049 to FR-054. |
| 6 AI | AiJob worker, with saves never blocked. Latency split into success and failure paths. MVP tags limited to dietary and allergen claims. Nutrient claims moved to Phase 2. Category and ApprovedTag tables added. Worker schedule flagged (A-28). |
| 7 Technical | RLS wording corrected. Auth moved to Supabase Auth. OtpRequest removed. RateLimit table added. Backup plan and database region marked VERIFY. Data controller check added (Q16). |
| 8 Business | Dispatch cost NGN 600 everywhere. Pantry minimum NGN 10,000 with basket example. Delivery fee lines added. Blended Flutterwave rate. 2 kg rule replaced with a 5% bulk discount. |
| 9 Risks | Each mitigation labeled Process or Feature, with FR references. Must list frozen at Phase 1 start. |
| 10 Data model | Money in kobo. DeliveryWindowCapacity added, DeliveryWindow.capacity removed. Stock quantity fields added. AiJob, WebhookEvent, Category, ApprovedTag, RateLimit, FoodIncident added. OtpRequest removed. AuditLog actor made optional with actorType. CartItem relations added. Order status added. Refund relation added. Refund targets sub-order (refines the v0.1 review item on Payment). |
| 11 Metrics | K3 alert at 85%. K6 contribution and K7 refund rate added. Active customer defined. Food safety measured per 60-day window. K2 measured at day 14. SMS timing as monitored measure M1. |
| 12 Assumptions | A-16 to A-26 added. A-14 is now design decision D-1. A-27 to A-31 added for uptime, worker schedule, pantry basket, cart limits, and rider cost (added during v0.2 consolidation). |
| 13 Roadmap | Phase 1 set at 10 to 12 weeks at 20 hours per week. FR-049 in Phase 1 scope. Total 21 to 26 weeks. Phase 0 exit includes backup and region checks. |
| 14 Open questions | Q2 split into Q2a and Q2b. Q4 and Q10 moved earlier. Q16 to Q21 added. Q22 added during v0.2 consolidation: whether Pantry items can be WET. |
| v0.3 (added) | New Section 5.9 (FR-055 to FR-064) for refund claims and evidence. New Section 6.9 for the refund evidence pipeline, with advisory scoring only. New refund models in Section 10. K8 and K9 added. Risks, assumptions A-32 to A-38, and open questions Q23 to Q27 added. Design decision D-2 added: AI scores are advisory and never decide a refund. Version line updated. |
