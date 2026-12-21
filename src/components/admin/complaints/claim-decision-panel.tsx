"use client";

import type { AdminDecision } from "@prisma/client";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Heading } from "@/components/ui/heading";
import { Text } from "@/components/ui/text";
import { COMPLAINT_COPY } from "@/config/copy";
import {
  claimComplaintAction,
  decideComplaintAction,
} from "@/features/complaints/actions";
import { formatKoboAsNaira } from "@/lib/money";

type ClaimDecisionPanelProps = {
  claimId: string;
  currentAdminId: string;
  claimedById: string | null;
  maxRefundKobo: number;
};

const DECISION_ENTRIES = Object.entries(COMPLAINT_COPY.decisions) as Array<
  [AdminDecision, string]
>;

export function ClaimDecisionPanel({
  claimId,
  currentAdminId,
  claimedById,
  maxRefundKobo,
}: ClaimDecisionPanelProps) {
  const router = useRouter();
  const [decision, setDecision] = useState<AdminDecision>("APPROVE_FULL");
  const [partialNaira, setPartialNaira] = useState("");
  const [reason, setReason] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const isClaimedByMe = claimedById === currentAdminId;
  const isClaimedByOther =
    claimedById !== null && claimedById !== currentAdminId;

  async function handleClaim() {
    if (pending) return;
    setError(null);
    setSuccess(null);
    setPending(true);
    try {
      const result = await claimComplaintAction({ claimId });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setSuccess("Complaint claimed. You can now record a decision.");
      router.refresh();
    } finally {
      setPending(false);
    }
  }

  async function handleDecide(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    setError(null);
    setSuccess(null);

    const amountKobo =
      decision === "APPROVE_PARTIAL"
        ? Math.round(Number(partialNaira) * 100)
        : undefined;

    if (
      decision === "APPROVE_PARTIAL" &&
      (!Number.isFinite(amountKobo) || (amountKobo ?? 0) <= 0)
    ) {
      setError("Enter a valid partial refund amount.");
      return;
    }

    setPending(true);
    try {
      const result = await decideComplaintAction({
        claimId,
        decision,
        amountKobo,
        reason,
      });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setSuccess("Decision recorded.");
      setReason("");
      router.refresh();
    } finally {
      setPending(false);
    }
  }

  return (
    <Card>
      <div className="flex flex-col gap-large-spacing">
        <Heading as="h2" size="title-large">
          Admin review
        </Heading>

        {error ? (
          <div
            role="alert"
            className="rounded-medium border border-error bg-error-container px-medium-spacing py-small-spacing"
          >
            <Text variant="body-small" className="text-on-error-container">
              {error}
            </Text>
          </div>
        ) : null}

        {success ? (
          <div
            role="status"
            className="rounded-medium border border-outline-variant bg-success-container px-medium-spacing py-small-spacing"
          >
            <Text variant="body-small" tone="success">
              {success}
            </Text>
          </div>
        ) : null}

        {!claimedById ? (
          <div className="flex flex-col gap-small-spacing">
            <Text variant="body-medium" tone="muted">
              Claim this complaint before recording a decision.
            </Text>
            <Button
              type="button"
              variant="primary"
              disabled={pending}
              onClick={() => void handleClaim()}
              className="w-fit"
            >
              {pending ? "Claiming..." : "Claim complaint"}
            </Button>
          </div>
        ) : isClaimedByOther ? (
          <Text variant="body-medium" tone="muted">
            Claimed by another admin.
          </Text>
        ) : isClaimedByMe ? (
          <form
            onSubmit={handleDecide}
            className="flex flex-col gap-base-spacing"
            noValidate
          >
            <div className="flex flex-col gap-extra-small-spacing">
              <label
                htmlFor="admin-decision"
                className="font-body text-label-large text-text"
              >
                Decision
              </label>
              <select
                id="admin-decision"
                value={decision}
                onChange={(event) =>
                  setDecision(event.target.value as AdminDecision)
                }
                className="min-h-[44px] w-full rounded-medium border border-outline bg-background px-medium-spacing py-small-spacing font-body text-body-medium text-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
              >
                {DECISION_ENTRIES.map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </div>

            {decision === "APPROVE_PARTIAL" ? (
              <div className="flex flex-col gap-extra-small-spacing">
                <label
                  htmlFor="partial-amount"
                  className="font-body text-label-large text-text"
                >
                  Partial refund amount (NGN) — max{" "}
                  {formatKoboAsNaira(maxRefundKobo)}
                </label>
                <input
                  id="partial-amount"
                  type="number"
                  min="1"
                  step="1"
                  value={partialNaira}
                  onChange={(event) => setPartialNaira(event.target.value)}
                  className="min-h-[44px] w-full rounded-medium border border-outline bg-background px-medium-spacing py-small-spacing font-body text-body-medium text-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
                />
              </div>
            ) : null}

            <div className="flex flex-col gap-extra-small-spacing">
              <label
                htmlFor="decision-reason"
                className="font-body text-label-large text-text"
              >
                Written reason (shown to customer after final decision)
              </label>
              <textarea
                id="decision-reason"
                rows={4}
                maxLength={500}
                value={reason}
                onChange={(event) => setReason(event.target.value)}
                required
                className="w-full rounded-medium border border-outline bg-background px-medium-spacing py-small-spacing font-body text-body-medium text-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
              />
              <span className="font-body text-label-small text-text-muted">
                {reason.length}/500 characters
              </span>
            </div>

            <Button
              type="submit"
              variant="primary"
              disabled={pending}
              className="w-fit"
            >
              {pending ? "Saving..." : "Record decision"}
            </Button>
          </form>
        ) : null}
      </div>
    </Card>
  );
}
