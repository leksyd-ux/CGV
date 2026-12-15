import { ButtonLink } from "@/components/ui/button";
import { Text } from "@/components/ui/text";

type PhoneVerificationCardProps = {
  phoneVerified: boolean;
};

export function PhoneVerificationCard({
  phoneVerified,
}: PhoneVerificationCardProps) {
  return (
    <section
      aria-labelledby="phone-verification-heading"
      className={`flex flex-col gap-small-spacing rounded-medium border p-medium-spacing ${
        phoneVerified
          ? "border-success bg-success-container"
          : "border-primary bg-primary-container"
      }`}
    >
      <div className="flex items-start gap-small-spacing">
        <span
          aria-hidden="true"
          className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full font-body text-label-large ${
            phoneVerified
              ? "bg-success text-on-success"
              : "bg-primary text-on-primary"
          }`}
        >
          {phoneVerified ? "✓" : "!"}
        </span>
        <div className="flex flex-col gap-extra-small-spacing">
          <h2
            id="phone-verification-heading"
            className={`font-body text-title-small ${
              phoneVerified ? "text-success" : "text-on-primary-container"
            }`}
          >
            {phoneVerified ? "Phone verified" : "Verify your phone"}
          </h2>
          <Text
            variant="body-small"
            className={
              phoneVerified ? "text-text" : "text-on-primary-container"
            }
          >
            {phoneVerified
              ? "Your number is confirmed. You are ready for checkout."
              : "A one-time code confirms your Nigerian number. It takes about a minute and is required before your first purchase."}
          </Text>
        </div>
      </div>

      {!phoneVerified ? (
        <ButtonLink href="/verify-phone" variant="secondary" className="w-full">
          Verify phone number
        </ButtonLink>
      ) : null}
    </section>
  );
}
