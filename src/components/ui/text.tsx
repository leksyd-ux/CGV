import type { ReactNode } from "react";

type TextVariant =
  | "body-large"
  | "body-medium"
  | "body-small"
  | "label-large"
  | "label-medium"
  | "label-small"
  | "title-medium"
  | "title-small"
  | "price-large"
  | "price-small";

type TextTone = "default" | "muted" | "error" | "success";

type TextProps = {
  as?: "p" | "span" | "div";
  variant?: TextVariant;
  tone?: TextTone;
  children: ReactNode;
  className?: string;
  id?: string;
};

const VARIANT_CLASSES: Record<TextVariant, string> = {
  "body-large": "font-body text-body-large",
  "body-medium": "font-body text-body-medium",
  "body-small": "font-body text-body-small",
  "label-large": "font-body text-label-large",
  "label-medium": "font-body text-label-medium",
  "label-small": "font-body text-label-small uppercase",
  "title-medium": "font-body text-title-medium",
  "title-small": "font-body text-title-small",
  "price-large": "font-body text-price-large",
  "price-small": "font-body text-price-small",
};

const TONE_CLASSES: Record<TextTone, string> = {
  default: "text-text",
  muted: "text-text-muted",
  error: "text-error",
  success: "text-success",
};

export function Text({
  as: Tag = "p",
  variant = "body-medium",
  tone = "default",
  children,
  className = "",
  id,
}: TextProps) {
  return (
    <Tag
      id={id}
      className={`${VARIANT_CLASSES[variant]} ${TONE_CLASSES[tone]} ${className}`.trim()}
    >
      {children}
    </Tag>
  );
}
