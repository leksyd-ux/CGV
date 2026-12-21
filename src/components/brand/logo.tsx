import Image from "next/image";
import Link from "next/link";

type LogoProps = {
  href?: string | null;
  showWordmark?: boolean;
  size?: "default" | "compact";
  className?: string;
};

const LAYOUT_CLASSES =
  "inline-flex min-h-[44px] min-w-[44px] items-center gap-small-spacing rounded-medium px-extra-small-spacing";

const COMPACT_LAYOUT_CLASSES =
  "inline-flex min-h-[44px] min-w-[44px] items-center gap-small-spacing rounded-medium px-extra-small-spacing";

const LINK_CLASSES =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2 focus-visible:ring-offset-background";

export function Logo({
  href = "/",
  showWordmark = true,
  size = "default",
  className = "",
}: LogoProps) {
  const isCompact = size === "compact";
  const layoutClasses = isCompact ? COMPACT_LAYOUT_CLASSES : LAYOUT_CLASSES;
  const content = (
    <>
      <span
        className={`relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-medium ${
          isCompact ? "h-10 w-10" : "h-11 w-11"
        }`}
      >
        <Image
          src="/logo.png"
          alt={showWordmark ? "" : "K&P - Kitchen & Pantry"}
          width={145}
          height={150}
          priority
          className="h-full w-full object-contain"
        />
      </span>
      {showWordmark ? (
        <span className="flex flex-col">
          <span
            className={`font-display text-on-surface ${
              isCompact ? "text-title-small" : "text-title-medium"
            }`}
          >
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
      <span className={`${layoutClasses} ${className}`.trim()}>{content}</span>
    );
  }

  return (
    <Link
      href={href}
      aria-label="K&P home"
      className={`${layoutClasses} ${LINK_CLASSES} ${className}`.trim()}
    >
      {content}
    </Link>
  );
}
