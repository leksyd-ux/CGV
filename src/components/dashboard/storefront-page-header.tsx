import { BackLink } from "@/components/ui/back-link";
import { Heading } from "@/components/ui/heading";
import { Text } from "@/components/ui/text";

type StorefrontPageHeaderProps = {
  eyebrow: string;
  title: string;
  description: string;
  facts?: string[];
  backHref?: string;
  backLabel?: string;
};

export function StorefrontPageHeader({
  eyebrow,
  title,
  description,
  facts = [],
  backHref,
  backLabel = "Back to dashboard",
}: StorefrontPageHeaderProps) {
  return (
    <header className="flex max-w-3xl flex-col gap-base-spacing">
      {backHref ? <BackLink href={backHref} label={backLabel} /> : null}
      <div className="flex flex-col gap-small-spacing">
        <p className="font-body text-label-small uppercase text-secondary">
          {eyebrow}
        </p>
        <Heading as="h1" size="headline-large">
          {title}
        </Heading>
        <Text variant="body-large" tone="muted">
          {description}
        </Text>
      </div>
      {facts.length > 0 ? (
        <ul className="flex flex-wrap gap-small-spacing">
          {facts.map((fact) => (
            <li
              key={fact}
              className="inline-flex items-center rounded-full border border-outline-variant bg-surface px-medium-spacing py-extra-small-spacing font-body text-label-small text-text-muted"
            >
              {fact}
            </li>
          ))}
        </ul>
      ) : null}
    </header>
  );
}
