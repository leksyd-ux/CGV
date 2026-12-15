"use client";

import { useEffect, useRef } from "react";
import type { ReactNode } from "react";

type RevealProps = {
  children: ReactNode;
  className?: string;
  delay?: 0 | 1 | 2 | 3;
  y?: 10 | 16 | 24;
};

const DELAY_CLASS: Record<NonNullable<RevealProps["delay"]>, string> = {
  0: "",
  1: "delay-75",
  2: "delay-150",
  3: "delay-200",
};

const Y_CLASS: Record<NonNullable<RevealProps["y"]>, string> = {
  10: "translate-y-2.5",
  16: "translate-y-4",
  24: "translate-y-6",
};

export function Reveal({
  children,
  className = "",
  delay = 0,
  y = 16,
}: RevealProps) {
  const ref = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (reduced.matches) return;

    const rect = node.getBoundingClientRect();
    const inView = rect.top < window.innerHeight && rect.bottom > 0;
    if (inView) return;

    node.dataset.reveal = "hidden";
    node.classList.add("opacity-0", Y_CLASS[y]);
    node.classList.remove("opacity-100", "translate-y-0");
    node.classList.add(
      "motion-safe:transition-all",
      "motion-safe:duration-500",
      "motion-safe:ease-out",
    );

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry?.isIntersecting) {
          node.dataset.reveal = "shown";
          node.classList.remove("opacity-0", Y_CLASS[y]);
          node.classList.add("opacity-100", "translate-y-0");
          observer.disconnect();
        }
      },
      { threshold: 0.15, rootMargin: "0px 0px -40px 0px" },
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [y]);

  return (
    <div
      ref={ref}
      className={`opacity-100 translate-y-0 motion-reduce:transform-none motion-reduce:opacity-100 ${DELAY_CLASS[delay]} ${className}`.trim()}
    >
      {children}
    </div>
  );
}
