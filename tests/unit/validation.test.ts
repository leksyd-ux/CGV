import { describe, expect, it } from "vitest";
import { collectFieldErrors } from "@/lib/validation";

describe("collectFieldErrors", () => {
  it("keeps the first message for each top-level field", () => {
    const result = collectFieldErrors([
      { path: ["email"], message: "Enter a valid email address." },
      { path: ["email"], message: "Duplicate message." },
      {
        path: ["password"],
        message: "Password must be at least 8 characters.",
      },
    ]);

    expect(result.fieldErrors).toEqual({
      email: "Enter a valid email address.",
      password: "Password must be at least 8 characters.",
    });
    expect(result.formError).toBe("Enter a valid email address.");
  });

  it("ignores root-level and non-string paths", () => {
    const result = collectFieldErrors([
      { path: [], message: "Passwords do not match." },
      { path: [0], message: "Invalid item." },
    ]);

    expect(result.fieldErrors).toEqual({});
    expect(result.formError).toBe("Passwords do not match.");
  });

  it("falls back to a generic message when there are no issues", () => {
    expect(collectFieldErrors([])).toEqual({
      fieldErrors: {},
      formError: "Check the highlighted fields.",
    });
  });
});
