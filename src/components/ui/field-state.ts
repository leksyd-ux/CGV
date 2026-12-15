export type FieldVisualState = "neutral" | "invalid" | "valid";

const FIELD_STATE_CLASSES: Record<FieldVisualState, string> = {
  neutral: "border-outline",
  invalid: "border-error",
  valid:
    "border-success shadow-[0_0_0_3px_var(--colour-roles-success-container)]",
};

export const FIELD_TRANSITION_CLASSES =
  "transition-[border-color,box-shadow] duration-200";

export function resolveFieldState(
  hasError: boolean,
  isValid: boolean,
): FieldVisualState {
  if (hasError) return "invalid";
  if (isValid) return "valid";
  return "neutral";
}

export function fieldStateClasses(state: FieldVisualState): string {
  return FIELD_STATE_CLASSES[state];
}
