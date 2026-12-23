import { Logo } from "@/components/brand/logo";
import { BackLink } from "@/components/ui/back-link";

type CustomerPageHeaderProps = {
  backHref?: string;
  backLabel?: string;
};

export function CustomerPageHeader({
  backHref = "/dashboard",
  backLabel = "Back to dashboard",
}: CustomerPageHeaderProps) {
  return (
    <header className="flex flex-wrap items-center justify-between gap-small-spacing border-b border-outline-variant pb-base-spacing">
      <Logo href="/dashboard" />
      <BackLink href={backHref} label={backLabel} />
    </header>
  );
}
