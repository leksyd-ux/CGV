// PLACEHOLDER(brand-approval): brand palette in design-tokens.css is pending owner approval (DS-03)
import { Text } from "@/components/ui/text";

export default function CustomerLoading() {
  return (
    <main className="flex min-h-screen w-full items-center justify-center bg-background px-base-spacing py-large-spacing">
      <div role="status" aria-live="polite">
        <Text variant="body-large" tone="muted">
          Loading...
        </Text>
      </div>
    </main>
  );
}
