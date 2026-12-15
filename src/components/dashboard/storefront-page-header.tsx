import { Heading } from "@/components/ui/heading";
import { Text } from "@/components/ui/text";

type StorefrontPageHeaderProps = {
  eyebrow: string;
  title: string;
  description: string;
  facts?: string[];
};

export function StorefrontPageHeader({
  eyebrow,
  title,
  description,
  facts = [],
}: StorefrontPageHeaderProps) {
  return (
    <header className="flex max-w-3xl flex-col gap-small-spacing">
      <p className="font-body text-label-small uppercase text-secondary">
        {eyebrow}
      </p>
      <Heading as="h1" size="headline-large">
        {title}
      </Heading>
      <Text variant="body-large" tone="muted">
        {description}
      </Text>
      {facts.length > 0 ? (
        <ul className="flex flex-wrap gap-small-spacing pt-extra-small-spacing">
          {facts.map((fact) => (
            <li
              key={fact}
              className="rounded-small border border-outline-variant bg-surface px-small-spacing py-extra-small-spacing font-body text-label-small text-text-muted"
            >
              {fact}
            </li>
          ))}
        </ul>
      ) : null}
    </header>
  );
}
