// PLACEHOLDER(brand-approval): brand palette in design-tokens.css is pending owner approval (DS-03)
import type { ReactNode } from "react";

type HeadingLevel = "h1" | "h2" | "h3";
type HeadingSize =
  | "display-large"
  | "display-medium"
  | "display-small"
  | "headline-large"
  | "headline-medium"
  | "headline-small"
  | "title-large";

type HeadingProps = {
  as?: HeadingLevel;
  size?: HeadingSize;
  children: ReactNode;
  className?: string;
};

const SIZE_CLASSES: Record<HeadingSize, string> = {
  "display-large": "font-display text-display-large",
  "display-medium": "font-display text-display-medium",
  "display-small": "font-display text-display-small",
  "headline-large": "font-display text-headline-large",
  "headline-medium": "font-display text-headline-medium",
  "headline-small": "font-display text-headline-small",
  "title-large": "font-display text-title-large",
};

export function Heading({
  as: Tag = "h1",
  size = "headline-large",
  children,
  className = "",
}: HeadingProps) {
  return (
    <Tag
      className={`${SIZE_CLASSES[size]} text-on-background ${className}`.trim()}
    >
      {children}
    </Tag>
  );
}
