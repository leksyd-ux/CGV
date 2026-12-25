import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { ConfirmModal } from "@/components/ui/confirm-modal";

describe("FR-004, FR-059 confirm modal", () => {
  it("renders trigger button before confirmation dialog is opened", () => {
    const html = renderToStaticMarkup(
      <ConfirmModal
        title="Delete address?"
        description="This action cannot be undone."
        triggerLabel="Delete"
        confirmLabel="Confirm delete"
        onConfirm={() => {}}
      />,
    );
    expect(html).toContain("Delete");
    expect(html).not.toContain("Confirm delete");
  });
});
