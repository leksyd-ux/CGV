"use client";

import type { RefundReason } from "@prisma/client";
import { useState, type FormEvent } from "react";
import { Button, ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Heading } from "@/components/ui/heading";
import { Text } from "@/components/ui/text";
import { COMPLAINT_COPY } from "@/config/copy";
import { submitComplaintAction } from "@/features/complaints/actions";
import {
  MAX_COMPLAINT_PHOTO_BYTES,
  MAX_COMPLAINT_PHOTOS,
} from "@/features/complaints/status";
import { formatKoboAsNaira } from "@/lib/money";

export type ComplaintSubOrderOption = {
  id: string;
  label: string;
  subtotalKobo: number;
};

type ComplaintFormProps = {
  orderId: string;
  orderNumber: string;
  subOrders: ComplaintSubOrderOption[];
};

const REASON_ENTRIES = Object.entries(COMPLAINT_COPY.reasons) as Array<
  [RefundReason, string]
>;

export function ComplaintForm({
  orderId,
  orderNumber,
  subOrders,
}: ComplaintFormProps) {
  const [subOrderId, setSubOrderId] = useState(subOrders[0]?.id ?? "");
  const [reason, setReason] = useState<RefundReason>("WRONG_ITEM");
  const [points, setPoints] = useState<string[]>([""]);
  const [files, setFiles] = useState<File[]>([]);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submittedRef, setSubmittedRef] = useState<string | null>(null);

  const selectedSubOrder =
    subOrders.find((item) => item.id === subOrderId) ?? subOrders[0];

  function updatePoint(index: number, value: string) {
    setPoints((prev) =>
      prev.map((entry, idx) => (idx === index ? value.slice(0, 100) : entry)),
    );
  }

  function addPointField() {
    setPoints((prev) => (prev.length < 5 ? [...prev, ""] : prev));
  }

  function removePointField(index: number) {
    setPoints((prev) =>
      prev.length > 1 ? prev.filter((_, idx) => idx !== index) : [""],
    );
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending || !selectedSubOrder) return;
    setError(null);

    if (files.length > MAX_COMPLAINT_PHOTOS) {
      setError(`Upload up to ${MAX_COMPLAINT_PHOTOS} photos only.`);
      return;
    }

    const oversized = files.find(
      (file) => file.size > MAX_COMPLAINT_PHOTO_BYTES,
    );
    if (oversized) {
      setError("Each photo must be 5 MB or smaller.");
      return;
    }

    setPending(true);
    try {
      const formData = new FormData();
      formData.set("orderId", orderId);
      formData.set("subOrderId", selectedSubOrder.id);
      formData.set("reason", reason);
      formData.set(
        "requestedAmountKobo",
        String(selectedSubOrder.subtotalKobo),
      );
      for (const point of points) {
        const trimmed = point.trim();
        if (trimmed) formData.append("points", trimmed);
      }
      for (const file of files) {
        formData.append("photos", file);
      }

      const result = await submitComplaintAction(formData);
      if (!result.ok) {
        setError(result.error);
        return;
      }

      setSubmittedRef(result.data.referenceCode);
    } finally {
      setPending(false);
    }
  }

  if (submittedRef) {
    return (
      <Card>
        <div
          role="status"
          aria-live="polite"
          className="flex flex-col gap-base-spacing"
        >
          <Heading as="h2" size="headline-small">
            Complaint submitted
          </Heading>
          <Text variant="body-medium">
            Your complaint reference is{" "}
            <span className="font-bold tracking-wider">{submittedRef}</span>.
          </Text>
          <Text variant="body-medium" tone="muted">
            {COMPLAINT_COPY.responseWindow}
          </Text>
          <div className="flex flex-wrap gap-small-spacing pt-extra-small-spacing">
            <ButtonLink href={`/complaints/${submittedRef}`} variant="primary">
              View status
            </ButtonLink>
            <ButtonLink href="/orders" variant="secondary">
              Back to orders
            </ButtonLink>
          </div>
        </div>
      </Card>
    );
  }

  return (
    <Card>
      <form
        onSubmit={handleSubmit}
        className="flex flex-col gap-large-spacing"
        noValidate
      >
        <div className="flex flex-col gap-extra-small-spacing">
          <Heading as="h2" size="title-large">
            Report an issue with {orderNumber}
          </Heading>
          <Text variant="body-small" tone="muted">
            {COMPLAINT_COPY.responseWindow}
          </Text>
        </div>

        {subOrders.length > 1 ? (
          <div className="flex flex-col gap-extra-small-spacing">
            <label
              htmlFor="complaint-suborder"
              className="font-body text-label-large text-text"
            >
              Order section
            </label>
            <select
              id="complaint-suborder"
              value={subOrderId}
              onChange={(event) => setSubOrderId(event.target.value)}
              className="min-h-[44px] w-full rounded-medium border border-outline bg-background px-medium-spacing py-small-spacing font-body text-body-medium text-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
            >
              {subOrders.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.label} ({formatKoboAsNaira(item.subtotalKobo)})
                </option>
              ))}
            </select>
          </div>
        ) : null}

        <div className="flex flex-col gap-extra-small-spacing">
          <label
            htmlFor="complaint-reason"
            className="font-body text-label-large text-text"
          >
            Reason
          </label>
          <select
            id="complaint-reason"
            value={reason}
            onChange={(event) => setReason(event.target.value as RefundReason)}
            className="min-h-[44px] w-full rounded-medium border border-outline bg-background px-medium-spacing py-small-spacing font-body text-body-medium text-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
          >
            {REASON_ENTRIES.map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </div>

        <fieldset className="flex flex-col gap-small-spacing">
          <legend className="font-body text-label-large text-text">
            What happened? (up to 5 short points)
          </legend>
          {points.map((point, index) => (
            <div key={index} className="flex flex-col gap-extra-small-spacing">
              <div className="flex items-start gap-small-spacing">
                <input
                  type="text"
                  value={point}
                  maxLength={100}
                  onChange={(event) => updatePoint(index, event.target.value)}
                  placeholder={`Point ${index + 1}`}
                  aria-label={`Detail point ${index + 1}`}
                  className="min-h-[44px] flex-1 rounded-medium border border-outline bg-background px-medium-spacing py-small-spacing font-body text-body-medium text-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
                />
                {points.length > 1 ? (
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={() => removePointField(index)}
                  >
                    Remove
                  </Button>
                ) : null}
              </div>
              <span className="font-body text-label-small text-text-muted">
                {point.length}/100 characters
              </span>
            </div>
          ))}
          {points.length < 5 ? (
            <Button
              type="button"
              variant="secondary"
              onClick={addPointField}
              className="w-fit"
            >
              Add another point
            </Button>
          ) : null}
        </fieldset>

        <div className="flex flex-col gap-extra-small-spacing">
          <label
            htmlFor="complaint-photos"
            className="font-body text-label-large text-text"
          >
            Photos (optional, up to {MAX_COMPLAINT_PHOTOS}, max 5 MB each)
          </label>
          <Text variant="body-small" tone="muted">
            {COMPLAINT_COPY.photoGuide}
          </Text>
          <input
            id="complaint-photos"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            multiple
            onChange={(event) =>
              setFiles(
                Array.from(event.target.files ?? []).slice(
                  0,
                  MAX_COMPLAINT_PHOTOS,
                ),
              )
            }
            className="min-h-[44px] w-full rounded-medium border border-outline bg-background px-medium-spacing py-small-spacing font-body text-body-small text-text"
          />
          <span className="font-body text-label-small text-text-muted">
            {files.length} / {MAX_COMPLAINT_PHOTOS} selected (JPEG, PNG, WebP)
          </span>
        </div>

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

        <Button
          type="submit"
          variant="primary"
          disabled={pending || !selectedSubOrder}
          className="w-full sm:w-fit"
        >
          {pending ? "Submitting..." : "Submit complaint"}
        </Button>
      </form>
    </Card>
  );
}
