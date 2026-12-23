import { logger } from "@/server/logger";
import type {
  CreateChargeInput,
  FlutterwaveGateway,
  VerifiedTransaction,
} from "@/server/payments/flutterwave/gateway";

const DEFAULT_BASE = "https://api.flutterwave.com/v3";
const TIMEOUT_MS = 15_000;

type JsonRecord = Record<string, unknown>;

function isRecord(value: unknown): value is JsonRecord {
  return typeof value === "object" && value !== null;
}

function readString(record: JsonRecord, key: string): string | null {
  const value = record[key];
  return typeof value === "string" && value.length > 0 ? value : null;
}

function readNumber(record: JsonRecord, key: string): number | null {
  const value = record[key];
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim() !== "") {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
}

function readData(payload: unknown): JsonRecord | null {
  if (!isRecord(payload) || !isRecord(payload.data)) return null;
  return payload.data;
}

export function createFlutterwaveGateway(): FlutterwaveGateway {
  const secret = process.env.FLUTTERWAVE_SECRET_KEY;
  const base = (process.env.FLUTTERWAVE_API_BASE || DEFAULT_BASE).replace(
    /\/$/,
    "",
  );

  return {
    async createCharge(input: CreateChargeInput) {
      if (!secret) {
        return {
          ok: false,
          error: "Flutterwave is not configured yet.",
        };
      }

      try {
        const response = await fetch(`${base}/payments`, {
          method: "POST",
          headers: {
            Authorization: `Bearer ${secret}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            tx_ref: input.txRef,
            // Flutterwave expects the currency unit; store internally in kobo.
            amount: input.amountKobo / 100,
            currency: input.currency,
            redirect_url: input.redirectUrl,
            customer: {
              email: input.customerEmail,
              name: input.customerName,
            },
            customizations: { title: "K&P" },
          }),
          signal: AbortSignal.timeout(TIMEOUT_MS),
        });

        const payload: unknown = await response.json().catch(() => null);
        const link = readData(payload)?.link;
        if (!response.ok || typeof link !== "string") {
          logger.warn("flutterwave.charge.failed", { status: response.status });
          return {
            ok: false,
            error: "Could not start the payment. Please try again.",
          };
        }

        return { ok: true, data: { paymentLink: link } };
      } catch (error) {
        logger.warn("flutterwave.charge.failed", {
          reason: error instanceof Error ? error.name : "unknown",
        });
        return {
          ok: false,
          error: "Could not reach the payment provider. Please try again.",
        };
      }
    },

    async verifyTransactionByReference(txRef: string) {
      if (!secret) {
        return { ok: false, error: "Flutterwave is not configured yet." };
      }

      try {
        const response = await fetch(
          `${base}/transactions/verify_by_reference?tx_ref=${encodeURIComponent(txRef)}`,
          {
            headers: { Authorization: `Bearer ${secret}` },
            signal: AbortSignal.timeout(TIMEOUT_MS),
          },
        );

        const payload: unknown = await response.json().catch(() => null);
        const data = readData(payload);
        const status = data ? readString(data, "status") : null;
        const returnedTxRef = data ? readString(data, "tx_ref") : null;
        const amount = data ? readNumber(data, "amount") : null;
        const id = data ? readNumber(data, "id") : null;

        if (
          !response.ok ||
          !status ||
          !returnedTxRef ||
          amount === null ||
          id === null
        ) {
          logger.warn("flutterwave.verify_by_reference.failed", {
            status: response.status,
          });
          return { ok: false, error: "Could not verify the payment." };
        }

        const normalized: VerifiedTransaction["status"] =
          status === "successful"
            ? "successful"
            : status === "failed"
              ? "failed"
              : "pending";

        return {
          ok: true,
          data: {
            status: normalized,
            txRef: returnedTxRef,
            amountKobo: Math.round(amount * 100),
            transactionId: String(id),
          },
        };
      } catch (error) {
        logger.warn("flutterwave.verify_by_reference.failed", {
          reason: error instanceof Error ? error.name : "unknown",
        });
        return { ok: false, error: "Could not reach the payment provider." };
      }
    },

    async verifyTransaction(transactionId: string) {
      if (!secret) {
        return { ok: false, error: "Flutterwave is not configured yet." };
      }

      try {
        const response = await fetch(
          `${base}/transactions/${encodeURIComponent(transactionId)}/verify`,
          {
            headers: { Authorization: `Bearer ${secret}` },
            signal: AbortSignal.timeout(TIMEOUT_MS),
          },
        );

        const payload: unknown = await response.json().catch(() => null);
        const data = readData(payload);
        const status = data ? readString(data, "status") : null;
        const txRef = data ? readString(data, "tx_ref") : null;
        const amount = data ? readNumber(data, "amount") : null;
        const id = data ? readNumber(data, "id") : null;

        if (
          !response.ok ||
          !status ||
          !txRef ||
          amount === null ||
          id === null
        ) {
          logger.warn("flutterwave.verify.failed", { status: response.status });
          return { ok: false, error: "Could not verify the payment." };
        }

        const normalized: VerifiedTransaction["status"] =
          status === "successful"
            ? "successful"
            : status === "failed"
              ? "failed"
              : "pending";

        return {
          ok: true,
          data: {
            status: normalized,
            txRef,
            amountKobo: Math.round(amount * 100),
            transactionId: String(id),
          },
        };
      } catch (error) {
        logger.warn("flutterwave.verify.failed", {
          reason: error instanceof Error ? error.name : "unknown",
        });
        return {
          ok: false,
          error: "Could not reach the payment provider.",
        };
      }
    },
  };
}
