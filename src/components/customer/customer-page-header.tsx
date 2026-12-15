import Link from "next/link";
import { Logo } from "@/components/brand/logo";

const BACK_LINK_CLASSES =
  "inline-flex min-h-[44px] min-w-[44px] items-center rounded-medium px-small-spacing font-body text-label-large text-text-muted transition-colors hover:text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2 focus-visible:ring-offset-background";

type CustomerPageHeaderProps = {
  backHref?: string;
  backLabel?: string;
};

export function CustomerPageHeader({
  backHref = "/dashboard",
  backLabel = "Back to dashboard",
}: CustomerPageHeaderProps) {
  return (
    <header className="flex flex-wrap items-center justify-between gap-small-spacing border-b border-outline-variant pb-small-spacing">
      <Logo href="/dashboard" />
      <Link href={backHref} className={BACK_LINK_CLASSES}>
        {backLabel}
      </Link>
    </header>
  );
}
