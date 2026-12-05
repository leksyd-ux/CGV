"use client";

// PLACEHOLDER(brand-approval): brand palette in design-tokens.css is pending owner approval (DS-03)
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Heading } from "@/components/ui/heading";
import { Text } from "@/components/ui/text";

type CustomerErrorProps = {
  reset: () => void;
};

export default function CustomerError({ reset }: CustomerErrorProps) {
  return (
    <main className="flex min-h-screen w-full items-center justify-center bg-background px-base-spacing py-large-spacing">
      <Card className="max-w-md">
        <div className="flex flex-col gap-base-spacing" role="alert">
          <Heading as="h1" size="headline-medium">
            Something went wrong
          </Heading>
          <Text variant="body-medium" tone="muted">
            We could not load this page right now. Please try again.
          </Text>
          <div>
            <Button type="button" variant="primary" onClick={reset}>
              Try again
            </Button>
          </div>
        </div>
      </Card>
    </main>
  );
}
