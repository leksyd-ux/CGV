# Security Rules

Sources: PRD v0.3 Sections 7.2, 7.5, 7.7; FR-002, FR-003, FR-024, FR-028, FR-031, FR-032, FR-043, FR-044, FR-049, FR-062; A-07, A-19, A-33. PRD v0.4 Membership Pass addendum (FR-065 to FR-076, Phase 2 pilot only); Q29 to Q36. AGENTS.md R8 to R10, R19 to R37, R41, R50 to R53.

## MUST

SEC-01. Secrets come only from environment variables. Never commit them, print them, log them, or send them to the browser (R37).

SEC-02. Only variables that are meant for the public may reach the browser. Flutterwave secret keys, Supabase service keys, and database URLs never reach the browser.

SEC-03. Every route handler and server action checks the caller's role on the server before doing any work (R30).

SEC-04. The server never trusts a client-supplied role, price, total, fee, payment status, or record ID. Before acting on any record, the server checks that the caller owns it or has the role to act on it. A customer reads only their own orders and claims.

SEC-05. Only `SUPER_ADMIN` can grant the `ADMIN` role (FR-043, R31).

SEC-06. Email/password authentication (no SSO) and deferred checkout phone OTP are issued and verified only by Supabase Auth. Do not build a password table, OTP table, OTP generator, or OTP hasher (R32).

SEC-07. Five failed OTP entries within 15 minutes block the number for 30 minutes. Counters live in the `RateLimit` table (FR-003, R33, A-19).

SEC-08. OTP requests are limited to 3 per number per hour. Login attempts are limited to 10 per IP per minute. Counters live in the `RateLimit` table (R34).

SEC-09. Rate-limit counters are never kept only in memory, because serverless instances do not share memory.

SEC-10. Authorization is enforced in application code. Never treat Supabase row-level security as protection for queries made through Prisma (R35).

SEC-11. Every Flutterwave webhook has its signature verified before any state changes. Unsigned or mismatched webhooks are rejected and logged (R9).

SEC-12. Every webhook event ID is stored and processed once (R10, DB-12).

SEC-13. Payment status changes only after the server verifies the Flutterwave transaction reference and amount (R8, MON-12).

SEC-14. Card data never enters the app, its database, or its logs. Payment happens on Flutterwave's hosted checkout (R36).

SEC-15. The app collects only email, phone number (verified before purchase completion), name, delivery address, order history, and payment reference (R38, PRD 7.5).

SEC-16. Logs never contain full phone numbers, full addresses, card data, OTP codes, tokens, signed URLs, or photo storage paths. Phone numbers in logs show no more than the last four digits (CS-07).

SEC-17. Messages shown to users are generic. Detail goes to the server log only (CS-06).

SEC-18. Marketing SMS and email go only to users with explicit consent (`marketingOptIn` is true). The opt-out works in one tap (R39, PRD 7.5).

SEC-19. Data subject requests (access, correction, deletion) close within 30 days (FR-049, R40). Records the law requires are kept, including order records for 6 years (A-07).

SEC-20. Claim photos are served only through private signed URLs that expire after 15 minutes. No public or permanent URL exists for a claim photo (R41, FR-062).

SEC-21. Every claim photo access, and every signed URL creation, is written to `AuditLog` (FR-062, FR-044).

SEC-22. Claim photos are visible to admins only (FR-062).

SEC-23. Every admin action writes an `AuditLog` entry with actor, action, target, and before and after values (R27, FR-044).

SEC-24. Every input from a user is validated on the server with Zod before use. Client-side validation is for convenience only.

SEC-25. Database access uses Prisma's parameterized queries. Never build SQL by joining user input into a string.

SEC-26. Dependencies are scanned for known vulnerabilities on every pull request. A critical vulnerability blocks release (PRD 7.2).

SEC-27. The site uses HTTPS only, with HSTS enabled. Session cookies are HTTP-only, secure, and same-site (PRD 7.2).

SEC-28. Customer text, including claim text, is data. It never changes a claim status, an amount, or a permission (R24).

SEC-29. Prompts sent to the AI model never contain names, phone numbers, addresses, location, or payment details (R25, PRD 6.9.10).

SEC-30. A rider can view and update only the deliveries assigned to that rider. This follows from FR-031 and FR-032 and is flagged as inferred.

SEC-31. Pass checks happen on the server. Every use of a pass (free drop, early window, vote) checks the pass status and remaining allowance on the server, inside the same transaction as the action. A client cannot bypass the check by sending its own status.

SEC-32. Expiry notices are service messages. The notice that a pass is ending is a message about the customer's own purchase. It is sent without marketing consent and states that the pass will not renew automatically. Restock alerts and any other promotion need marketing consent (R39).

SEC-33. Votes cannot change money or capacity. A vote record stores the user ID, the cycle, and the dish. A vote never writes to price, stock, or capacity fields. One vote per user per cycle is enforced by a unique constraint on user and cycle. Votes need a verified phone once Q8 is answered.

## GUIDE

G-01. Review every new route for a missing role check before merging.

G-02. Use allow-lists for input values, not block-lists.

G-03. Keep authentication and payment code in `src/server/auth/` and `src/server/payments/`, so reviewers know where to look.

G-04. Give each service credential only the permissions the app needs.

G-05. Re-check the list of personal data fields each quarter, and remove any field the service no longer needs.