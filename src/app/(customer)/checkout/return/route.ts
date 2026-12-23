import { NextResponse } from "next/server";
import { getServerEnv } from "@/config/env";
import { resolveAppOrigin } from "@/lib/app-url";
import { writeAuditBestEffort } from "@/server/audit/write";
import { requireCustomerSession } from "@/server/auth/session";
import {
  confirmOrderPayment,
  findPaymentByTxRef,
  markPaymentFailed,
} from "@/server/db/order-repository";
import { createFlutterwaveGateway } from "@/server/payments/flutterwave/fetch-gateway";

function requestOrigin(request: Request): string {
  return resolveAppOrigin({
    configuredUrl: process.env.NEXT_PUBLIC_APP_URL,
    forwardedProto: request.headers.get("x-forwarded-proto"),
    forwardedHost: request.headers.get("x-forwarded-host"),
    host: request.headers.get("host"),
    origin: request.headers.get("origin"),
  });
}

function redirectTo(path: string, request: Request): NextResponse {
  return NextResponse.redirect(new URL(path, requestOrigin(request)), 303);
}

export async function GET(request: Request): Promise<NextResponse> {
  const user = await requireCustomerSession().catch(() => null);
  if (!user) {
    return redirectTo("/sign-in", request);
  }

  const url = new URL(request.url);
  const txRef = url.searchParams.get("tx_ref");
  const transactionId = url.searchParams.get("transaction_id");
  if (!txRef || !transactionId) {
    return redirectTo("/dashboard", request);
  }

  const payment = await findPaymentByTxRef(txRef);
  if (!payment || payment.userId !== user.id) {
    return redirectTo("/dashboard", request);
  }

  const gateway = createFlutterwaveGateway();
  const verified = await gateway.verifyTransaction(transactionId);
  if (!verified.ok) {
    await writeAuditBestEffort({
      actorType: "USER",
      actorId: user.id,
      action: "PAYMENT_VERIFY_FAILED",
      targetType: "Order",
      targetId: payment.orderId,
      after: { reason: verified.error, source: "return" },
    });
    return redirectTo(`/orders/${payment.orderId}?payment=verify_failed`, request);
  }
  if (verified.data.status !== "successful") {
    if (verified.data.status === "failed") {
      await markPaymentFailed({
        orderId: payment.orderId,
        reason: "provider_failed",
        action: "PAYMENT_FAILED",
      });
    } else {
      await writeAuditBestEffort({
        actorType: "USER",
        actorId: user.id,
        action: "PAYMENT_PENDING",
        targetType: "Order",
        targetId: payment.orderId,
        after: { status: verified.data.status, source: "return" },
      });
    }
    return redirectTo(`/orders/${payment.orderId}?payment=pending`, request);
  }
  if (
    verified.data.txRef !== txRef ||
    verified.data.amountKobo !== payment.amountKobo
  ) {
    await writeAuditBestEffort({
      actorType: "USER",
      actorId: user.id,
      action: "PAYMENT_AMOUNT_MISMATCH",
      targetType: "Order",
      targetId: payment.orderId,
      after: {
        expectedKobo: payment.amountKobo,
        actualKobo: verified.data.amountKobo,
        txRef,
      },
    });
    return redirectTo(`/orders/${payment.orderId}?payment=mismatch`, request);
  }

  const confirmed = await confirmOrderPayment({
    paymentId: payment.id,
    transactionId: verified.data.transactionId,
    now: new Date(),
  });

  if (!confirmed.ok && confirmed.reason !== "already_confirmed") {
    await writeAuditBestEffort({
      actorType: "USER",
      actorId: user.id,
      action:
        confirmed.reason === "out_of_stock"
          ? "STOCK_DECREMENT_FAILED"
          : "ORDER_HOLD_EXPIRED",
      targetType: "Order",
      targetId: payment.orderId,
      after: { reason: confirmed.reason, source: "return" },
    });
  }

  // Keep env access explicit so missing server config fails loudly in non-test.
  void getServerEnv().FLUTTERWAVE_SECRET_KEY;
  return redirectTo("/dashboard", request);
}
