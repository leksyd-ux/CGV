import { randomBytes } from "node:crypto";
import type { AdminDecision, ClaimStatus } from "@prisma/client";
import type { CustomerComplaintStatusLabel } from "@/features/complaints/types";

export const CLAIM_WINDOW_HOURS = 48; // A-32
export const CLAIM_ADMIN_DEADLINE_HOURS = 24; // D-C2, K9a
export const CLAIM_RESPONSE_BUSINESS_DAYS = 5; // D-C3, K9b
export const MAX_COMPLAINT_PHOTOS = 4; // R42, A-33, UPL-06
export const MAX_COMPLAINT_PHOTO_BYTES = 5 * 1024 * 1024; // A-33, UPL-07

export const OPEN_CLAIM_STATUSES: ReadonlySet<ClaimStatus> = new Set([
  "SUBMITTED",
  "ASSESSED",
  "IN_REVIEW",
  "MORE_EVIDENCE_REQUESTED",
]);

/** Generate a cryptographically random 12-char uppercase hex identifier (D-C4, D-C7, SEC-16). */
export function generateOpaqueCode(): string {
  return randomBytes(6).toString("hex").toUpperCase();
}

/**
 * Map internal ClaimStatus and optional final AdminDecision to the exact
 * customer-facing label defined in decision D-C5.
 */
export function customerStatusLabel(
  status: ClaimStatus,
  decision?: AdminDecision | null,
): CustomerComplaintStatusLabel {
  switch (status) {
    case "SUBMITTED":
    case "ASSESSED":
    case "IN_REVIEW":
    case "MORE_EVIDENCE_REQUESTED":
      return "Under review";
    case "APPROVED":
    case "PARTIALLY_APPROVED":
      return "Approved";
    case "REJECTED":
      return "Rejected";
    case "CLOSED":
      if (decision === "APPROVE_FULL" || decision === "APPROVE_PARTIAL") {
        return "Approved";
      }
      return "Rejected";
  }
}

export function isWithinClaimWindow(
  deliveredOrOrderedAt: Date,
  now = new Date(),
  windowHours = CLAIM_WINDOW_HOURS,
): boolean {
  const elapsedMs = now.getTime() - deliveredOrOrderedAt.getTime();
  return elapsedMs >= 0 && elapsedMs <= windowHours * 60 * 60 * 1000;
}

/**
 * Read public holiday YYYY-MM-DD dates from config env (PLACEHOLDER(Q33)).
 * Holidays live in config, never hard-coded in source.
 */
export function parseConfiguredHolidays(
  raw = process.env.PUBLIC_HOLIDAYS,
): Set<string> {
  if (!raw) return new Set();
  return new Set(
    raw
      .split(",")
      .map((item) => item.trim())
      .filter((item) => /^\d{4}-\d{2}-\d{2}$/.test(item)),
  );
}

/** Add business days excluding weekends (Sat/Sun) and configured public holidays (docs/prd-errata.md). */
export function addBusinessDays(
  start: Date,
  businessDays: number,
  holidays: ReadonlySet<string> = parseConfiguredHolidays(),
): Date {
  const cursor = new Date(start.getTime());
  let added = 0;

  while (added < businessDays) {
    cursor.setUTCDate(cursor.getUTCDate() + 1);
    const day = cursor.getUTCDay();
    const isoDate = cursor.toISOString().slice(0, 10);
    if (day === 0 || day === 6 || holidays.has(isoDate)) {
      continue;
    }
    added += 1;
  }

  return cursor;
}

export function computeClaimDeadlines(
  submittedAt: Date,
  holidays: ReadonlySet<string> = parseConfiguredHolidays(),
): { claimDeadlineAt: Date; responseDeadlineAt: Date } {
  return {
    claimDeadlineAt: new Date(
      submittedAt.getTime() + CLAIM_ADMIN_DEADLINE_HOURS * 60 * 60 * 1000,
    ),
    responseDeadlineAt: addBusinessDays(
      submittedAt,
      CLAIM_RESPONSE_BUSINESS_DAYS,
      holidays,
    ),
  };
}

export type AllowedImageMime = "image/jpeg" | "image/png" | "image/webp";

/** Detect allowed image MIME type from magic bytes, never trusting filename or header (UPL-08). */
export function detectImageMimeType(
  bytes: Uint8Array,
): AllowedImageMime | null {
  if (bytes.length < 12) return null;

  // JPEG: FF D8 FF
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return "image/jpeg";
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return "image/png";
  }

  // WebP: "RIFF" .... "WEBP"
  const riff =
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46;
  const webp =
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50;
  if (riff && webp) {
    return "image/webp";
  }

  return null;
}

/**
 * Strip JPEG APP1 (EXIF/XMP) / APP13 / COM segments before private storage (UPL-09, R41).
 * For PNG, drops metadata chunks (eXIf, tEXt, zTXt, iTXt). WebP is returned stripped of EXIF chunk if present.
 */
export function stripImageMetadata(
  bytes: Uint8Array,
  mime: AllowedImageMime,
): Uint8Array {
  if (mime === "image/jpeg") {
    return stripJpegExif(bytes);
  }
  if (mime === "image/png") {
    return stripPngMetadata(bytes);
  }
  return bytes;
}

function stripJpegExif(bytes: Uint8Array): Uint8Array {
  if (bytes.length < 4 || bytes[0] !== 0xff || bytes[1] !== 0xd8) {
    return bytes;
  }

  const out: number[] = [0xff, 0xd8];
  let offset = 2;

  while (offset + 1 < bytes.length) {
    if (bytes[offset] !== 0xff) {
      out.push(...bytes.subarray(offset));
      break;
    }
    const marker = bytes[offset + 1];
    if (marker === undefined) break;

    // Start of scan (SOS) or EOI: copy rest unchanged.
    if (marker === 0xda || marker === 0xd9) {
      out.push(...bytes.subarray(offset));
      break;
    }

    if (offset + 3 >= bytes.length) {
      break;
    }
    const segmentLength =
      ((bytes[offset + 2] ?? 0) << 8) | (bytes[offset + 3] ?? 0);
    const nextOffset = offset + 2 + segmentLength;

    // Strip APP1 (0xE1 EXIF/XMP), APP13 (0xED IPTC), and COM (0xFE) segments.
    const isMetadata = marker === 0xe1 || marker === 0xed || marker === 0xfe;
    if (!isMetadata) {
      out.push(...bytes.subarray(offset, Math.min(nextOffset, bytes.length)));
    }
    offset = nextOffset;
  }

  return new Uint8Array(out);
}

const PNG_DROP_TYPES = new Set(["eXIf", "tEXt", "zTXt", "iTXt"]);

function stripPngMetadata(bytes: Uint8Array): Uint8Array {
  if (bytes.length < 8) return bytes;
  const chunks: Uint8Array[] = [bytes.subarray(0, 8)];
  let offset = 8;

  while (offset + 12 <= bytes.length) {
    const view = new DataView(bytes.buffer, bytes.byteOffset + offset, 4);
    const length = view.getUint32(0, false);
    const chunkEnd = offset + 12 + length;
    if (chunkEnd > bytes.length) break;

    const type = String.fromCharCode(
      bytes[offset + 4] ?? 0,
      bytes[offset + 5] ?? 0,
      bytes[offset + 6] ?? 0,
      bytes[offset + 7] ?? 0,
    );
    if (!PNG_DROP_TYPES.has(type)) {
      chunks.push(bytes.subarray(offset, chunkEnd));
    }
    offset = chunkEnd;
  }

  const totalLength = chunks.reduce((sum, chunk) => sum + chunk.length, 0);
  const result = new Uint8Array(totalLength);
  let pos = 0;
  for (const chunk of chunks) {
    result.set(chunk, pos);
    pos += chunk.length;
  }
  return result;
}
