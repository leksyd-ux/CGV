import type { Result } from "@/lib/result";

export type CreateChargeInput = {
  txRef: string;
  amountKobo: number;
  currency: "NGN";
  customerEmail: string;
  customerName?: string;
  redirectUrl: string;
};

export type VerifiedTransaction = {
  status: "successful" | "failed" | "pending";
  txRef: string;
  amountKobo: number;
  transactionId: string;
};

export type FlutterwaveGateway = {
  createCharge: (
    input: CreateChargeInput,
  ) => Promise<Result<{ paymentLink: string }>>;
  verifyTransaction: (
    transactionId: string,
  ) => Promise<Result<VerifiedTransaction>>;
  verifyTransactionByReference?: (
    txRef: string,
  ) => Promise<Result<VerifiedTransaction>>;
};
