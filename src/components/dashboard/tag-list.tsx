import { Text } from "@/components/ui/text";

export function TagList({ tags }: { tags: string[] }) {
  if (tags.length === 0) {
    return (
      <Text variant="body-small" tone="muted">
        Not tagged
      </Text>
    );
  }

  return (
    <ul className="flex flex-wrap gap-extra-small-spacing" aria-label="Tags">
      {tags.map((tag) => (
        <li
          key={tag}
          className="inline-flex items-center rounded-full bg-secondary-container px-medium-spacing py-extra-small-spacing font-body text-label-small capitalize text-on-secondary-container"
        >
          {tag}
        </li>
      ))}
    </ul>
  );
}
