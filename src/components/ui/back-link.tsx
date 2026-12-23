import Link from "next/link";
import { ArrowLeftIcon } from "@/components/ui/icons";

type BackLinkProps = {
  href: string;
  label?: string;
  className?: string;
};

export function BackLink({
  href,
  label = "Back to dashboard",
  className = "",
}: BackLinkProps) {
  return (
    <Link
      href={href}
      className={`inline-flex min-h-[44px] w-fit items-center gap-small-spacing rounded-full border border-outline-variant bg-surface px-base-spacing py-small-spacing font-body text-label-large text-text shadow-level-1 transition-colors hover:border-outline hover:bg-surface-variant focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2 focus-visible:ring-offset-background ${className}`.trim()}
    >
      <ArrowLeftIcon className="h-4 w-4 shrink-0 text-text-muted" />
      <span>{label}</span>
    </Link>
  );
}
