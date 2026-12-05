# Uploads and Storage Rules

Sources: PRD v0.3 Sections 5.9 (FR-055 to FR-064), 6.9, 7.5; FR-016, FR-049, FR-062; A-32, A-33, A-38; Q23, Q25. AGENTS.md R41, R42.

## Two kinds of files, kept apart

| Kind | Who uploads | Bucket | Who can see it |
|---|---|---|---|
| Claim evidence photos | Customer, for their own claim | Private | Admin only, through signed URLs |
| Catalog images (product photos) | Admin | Public | Everyone |

Catalog images contain no customer data. The PRD does not say where catalog images are stored. Using a separate public bucket is a design decision, **D-3**, and must be logged in `docs/decisions.md` before Phase 1 starts.

## MUST

UPL-01. Claim photos and catalog images never share a bucket or a path prefix.

UPL-02. Claim photos are stored only in the private bucket (FR-062).

UPL-03. Claim photos are served only through signed URLs that expire after 15 minutes. No public URL and no permanent URL exists for a claim photo (R41).

UPL-04. A signed URL for a claim photo is created only after the server confirms the requester is an admin (FR-062, SEC-22).

UPL-05. Every signed URL creation and every photo view is written to `AuditLog` (FR-062, SEC-21).

UPL-06. A claim has at most 4 photos (FR-055, A-33, R42).

UPL-07. The server rejects any photo over 5 MB and stores nothing from a rejected upload (A-33).

UPL-08. Accepted photo formats are JPEG, PNG, and WebP. This list is decision **D-4**, flagged for confirmation, because the PRD does not name formats. The server checks the real file type from the file's content. It never trusts the file name or the type the browser declares.

UPL-09. Before a claim photo is stored, the server removes all EXIF metadata, including GPS location, camera serial, and device data (FR-062, R41).

UPL-10. Each stored claim photo gets a SHA-256 hash for exact duplicates and a perceptual hash for near duplicates. Both are stored in `ClaimEvidence` (FR-063).

UPL-11. A photo that matches an earlier photo above the set threshold gets the flag `DUPLICATE_IMAGE`. The earlier claim is shown to the admin (FR-063).

UPL-12. Claim photos are deleted 90 days after the claim decision, unless a dispute is open (A-38). An open dispute blocks deletion until the dispute closes.

UPL-13. When an account is deleted under FR-049, its claim photos follow UPL-12. Records the law requires are kept, as confirmed under Q25.

UPL-14. Storage paths use random IDs. Never use a customer's name, phone number, or original file name in a storage path.

UPL-15. Storage paths are never shown to customers and never written to logs (SEC-16).

UPL-16. Only an authenticated customer who owns the claim can upload a photo to it (SEC-04).

UPL-17. The server decides the bucket, the storage path, and the stored metadata. The browser never writes to a bucket directly.

UPL-18. Catalog images accept the same formats as UPL-08 and are checked the same way. Each product needs alt text before it can be published (FR-016, DS-09).

UPL-19. Catalog images contain no customer data. Only admins upload them.

UPL-20. Uploaded files are never executed, rendered as HTML, or embedded as code. Files are served as images only.

## GUIDE

G-01. Compress catalog images on upload to keep pages within the 2-second load target (PRD 7.1).

G-02. Cache public catalog images through a CDN.

G-03. Name stored files by content hash, so caches are safe when a file changes.

G-04. Show the customer a simple photo guide that asks for the item and its packaging, not for people or the inside of the home (PRD 6.9.2).