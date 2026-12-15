/**
 * Shakes every field currently marked invalid. Uses the Web Animations API so
 * the motion can replay on each failed submit without remounting the inputs.
 */
export function shakeInvalidFields(root: ParentNode | null): void {
  if (!root) return;

  if (
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  ) {
    return;
  }

  root
    .querySelectorAll<HTMLElement>('[aria-invalid="true"]')
    .forEach((field) => {
      field.animate(
        [
          { transform: "translateX(0)" },
          { transform: "translateX(-6px)" },
          { transform: "translateX(6px)" },
          { transform: "translateX(-4px)" },
          { transform: "translateX(4px)" },
          { transform: "translateX(0)" },
        ],
        { duration: 320, easing: "ease-in-out" },
      );
    });
}
