"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Text } from "@/components/ui/text";
import { reviewSuggestedTagAction } from "@/features/admin/tag-actions";

export type PendingTag = {
  id: string;
  suggestedName: string;
  confidence: number;
  reasoningShort: string | null;
};

export function TagReview({ tags }: { tags: PendingTag[] }) {
  const [items, setItems] = useState(tags);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function review(tagId: string, decision: "APPROVE" | "REJECT") {
    setBusyId(tagId);
    setError(null);
    const res = await reviewSuggestedTagAction({ tagId, decision });
    setBusyId(null);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setItems((prev) => prev.filter((t) => t.id !== tagId));
  }

  if (items.length === 0) {
    return (
      <Text variant="body-small" tone="muted">
        No pending K&amp;P Assistant tag suggestions.
      </Text>
    );
  }

  return (
    <div className="flex flex-col gap-small-spacing">
      {error ? (
        <Text variant="body-small" tone="error">
          {error}
        </Text>
      ) : null}
      <ul className="flex flex-col gap-small-spacing">
        {items.map((tag) => (
          <li
            key={tag.id}
            className="flex flex-wrap items-center justify-between gap-small-spacing rounded-medium border border-outline-variant bg-background px-base-spacing py-small-spacing"
          >
            <div className="min-w-0">
              <p className="font-body text-label-medium text-text">
                {tag.suggestedName}{" "}
                <span className="text-text-muted">
                  ({Math.round(tag.confidence * 100)}%)
                </span>
              </p>
              {tag.reasoningShort ? (
                <p className="font-body text-body-small text-text-muted">
                  {tag.reasoningShort}
                </p>
              ) : null}
            </div>
            <div className="flex gap-small-spacing">
              <Button
                type="button"
                variant="secondary"
                disabled={busyId === tag.id}
                onClick={() => review(tag.id, "APPROVE")}
              >
                Approve
              </Button>
              <Button
                type="button"
                variant="secondary"
                disabled={busyId === tag.id}
                onClick={() => review(tag.id, "REJECT")}
              >
                Reject
              </Button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
