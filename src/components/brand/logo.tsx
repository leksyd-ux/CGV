import Link from "next/link";

type LogoProps = {
  href?: string | null;
  showWordmark?: boolean;
  className?: string;
};

const LAYOUT_CLASSES =
  "inline-flex min-h-[44px] min-w-[44px] items-center gap-medium-spacing rounded-medium px-extra-small-spacing";

const LINK_CLASSES =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2 focus-visible:ring-offset-background";

export function Logo({
  href = "/",
  showWordmark = true,
  className = "",
}: LogoProps) {
  const content = (
    <>
      <span
        aria-hidden="true"
        className="relative inline-flex h-10 w-10 items-center justify-center rounded-medium bg-primary text-on-primary shadow-level-1"
      >
        <span className="font-display text-label-large">K&amp;P</span>
        <span className="absolute -right-1 -top-1 h-2.5 w-2.5 rounded-full border-2 border-background bg-secondary" />
      </span>
      {showWordmark ? (
        <span className="flex flex-col">
          <span className="font-display text-title-medium text-on-surface">
            K&amp;P
          </span>
          <span className="font-body text-label-small text-text-muted">
            Kitchen &amp; Pantry
          </span>
        </span>
      ) : null}
    </>
  );

  if (href === null) {
    return (
      <span className={`${LAYOUT_CLASSES} ${className}`.trim()}>{content}</span>
    );
  }

  return (
    <Link
      href={href}
      aria-label="K&P home"
      className={`${LAYOUT_CLASSES} ${LINK_CLASSES} ${className}`.trim()}
    >
      {content}
    </Link>
  );
}
