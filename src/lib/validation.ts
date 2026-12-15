export type FieldErrors = Record<string, string>;

type ValidationIssue = {
  readonly path: readonly PropertyKey[];
  readonly message: string;
};

/**
 * Turns Zod issues into per-field messages for client forms. The server still
 * re-validates every payload; this only improves the pre-submit experience.
 */
export function collectFieldErrors(issues: readonly ValidationIssue[]): {
  fieldErrors: FieldErrors;
  formError: string;
} {
  const fieldErrors: FieldErrors = {};

  for (const issue of issues) {
    const key = issue.path[0];
    if (typeof key === "string" && fieldErrors[key] === undefined) {
      fieldErrors[key] = issue.message;
    }
  }

  return {
    fieldErrors,
    formError: issues[0]?.message ?? "Check the highlighted fields.",
  };
}
