// PLACEHOLDER(brand-approval): brand palette in design-tokens.css is pending owner approval (DS-03)
import type { ReactNode } from "react";

type CardProps = {
  children: ReactNode;
  className?: string;
};

export function Card({ children, className = "" }: CardProps) {
  return (
    <section
      className={`w-full rounded-large border border-outline-variant bg-surface p-extra-large-spacing shadow-level-1 ${className}`.trim()}
    >
      {children}
    </section>
  );
}
