export type PasswordRequirementKey =
  "uppercase" | "lowercase" | "number" | "special";

export type PasswordRequirement = {
  key: PasswordRequirementKey;
  label: string;
  message: string;
  test: (password: string) => boolean;
};

// FR-001: a strong password must contain all of these character groups.
export const PASSWORD_REQUIREMENTS: readonly PasswordRequirement[] = [
  {
    key: "uppercase",
    label: "Must include a capital letter",
    message: "Password must include a capital letter.",
    test: (password) => /[A-Z]/.test(password),
  },
  {
    key: "lowercase",
    label: "Must include a small letter",
    message: "Password must include a small letter.",
    test: (password) => /[a-z]/.test(password),
  },
  {
    key: "number",
    label: "Must include a number",
    message: "Password must include a number.",
    test: (password) => /[0-9]/.test(password),
  },
  {
    key: "special",
    label: "Must include a special character",
    message: "Password must include a special character.",
    test: (password) => /[^A-Za-z0-9\s]/.test(password),
  },
];

export type EvaluatedPasswordRequirement = PasswordRequirement & {
  met: boolean;
};

export function evaluatePasswordRequirements(
  password: string,
): EvaluatedPasswordRequirement[] {
  return PASSWORD_REQUIREMENTS.map((requirement) => ({
    ...requirement,
    met: requirement.test(password),
  }));
}
