import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { CopyButton } from "@/components/ui/copy-button";

describe("FR-055 copy button for reference codes", () => {
  it("renders accessible copy button for a complaint reference code", () => {
    const html = renderToStaticMarkup(
      <CopyButton value="CLM-1234ABCD" label="Copy reference" />,
    );
    expect(html).toContain("Copy reference CLM-1234ABCD");
    expect(html).toContain("Copy reference");
  });
});
