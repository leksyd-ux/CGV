import type { FormEvent } from "react";
import type {
  DeliveryAreaOption,
  DeliveryZoneOption,
} from "@/components/onboarding/types";
import {
  OnboardingErrorBanner,
  StepActions,
  StepHeading,
} from "@/components/onboarding/onboarding-step-parts";
import { Button } from "@/components/ui/button";
import { TextInput } from "@/components/ui/input";
import { EMPTY_ZONES_MESSAGE } from "@/features/onboarding/service";
import type { FieldErrors } from "@/lib/validation";

type OnboardingAddressStepProps = {
  zones: DeliveryZoneOption[];
  areas: DeliveryAreaOption[];
  zoneId: string;
  onZoneChange: (value: string) => void;
  areaId: string;
  onAreaSelectionChange: (value: string) => void;
  label: string;
  onLabelChange: (value: string) => void;
  area: string;
  onAreaChange: (value: string) => void;
  street: string;
  onStreetChange: (value: string) => void;
  landmark: string;
  onLandmarkChange: (value: string) => void;
  phone: string;
  onPhoneChange: (value: string) => void;
  fieldErrors: FieldErrors;
  error: string | null;
  isPending: boolean;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  onFinishWithoutAddress: () => void;
  onBack: () => void;
};

export function OnboardingAddressStep({
  zones,
  areas,
  zoneId,
  onZoneChange,
  areaId,
  onAreaSelectionChange,
  label,
  onLabelChange,
  area,
  onAreaChange,
  street,
  onStreetChange,
  landmark,
  onLandmarkChange,
  phone,
  onPhoneChange,
  fieldErrors,
  error,
  isPending,
  onSubmit,
  onFinishWithoutAddress,
  onBack,
}: OnboardingAddressStepProps) {
  const zoneAreas = areas.filter((area) => area.zoneId === zoneId);
  if (zones.length === 0) {
    return (
      <div className="flex flex-col gap-base-spacing">
        <StepHeading
          eyebrow="Step 4 of 4"
          title="Delivery address"
          description={`${EMPTY_ZONES_MESSAGE} You can skip this step and add an address later.`}
        />

        {error ? <OnboardingErrorBanner message={error} /> : null}

        <div className="flex flex-wrap items-center gap-small-spacing">
          <Button
            type="button"
            variant="secondary"
            disabled={isPending}
            onClick={onBack}
          >
            Back
          </Button>
          <Button
            type="button"
            variant="primary"
            disabled={isPending}
            onClick={onFinishWithoutAddress}
            className="ml-auto"
          >
            {isPending ? "Finishing..." : "Continue to dashboard"}
          </Button>
        </div>
      </div>
    );
  }

  return (
    <form
      onSubmit={onSubmit}
      className="flex flex-col gap-base-spacing"
      noValidate
    >
      <StepHeading
        eyebrow="Step 4 of 4"
        title="Delivery address"
        description="Save your first address now, or skip and add it before checkout."
      />

      <div className="flex flex-col gap-extra-small-spacing">
        <label
          htmlFor="address-zone"
          className="font-body text-label-large text-text"
        >
          Delivery area
        </label>
        <select
          id="address-zone"
          value={zoneId}
          onChange={(event) => onZoneChange(event.target.value)}
          aria-invalid={fieldErrors.zoneId ? true : undefined}
          aria-describedby={
            fieldErrors.zoneId ? "address-zone-error" : undefined
          }
          className={`min-h-[44px] w-full rounded-medium border bg-background px-medium-spacing py-small-spacing font-body text-body-medium text-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2 ${
            fieldErrors.zoneId ? "border-error" : "border-outline"
          }`}
        >
          {zones.map((zone) => (
            <option key={zone.id} value={zone.id}>
              {zone.name}
            </option>
          ))}
        </select>
        {fieldErrors.zoneId ? (
          <p
            id="address-zone-error"
            role="alert"
            className="font-body text-body-small text-error"
          >
            {fieldErrors.zoneId}
          </p>
        ) : null}
      </div>

      <TextInput
        id="address-label"
        label="Label"
        hint="For example: Home or Office"
        value={label}
        onChange={(event) => onLabelChange(event.target.value)}
        error={fieldErrors.label}
        required
      />

      {zoneAreas.length > 0 ? (
        <div className="flex flex-col gap-extra-small-spacing">
          <label
            htmlFor="address-area-select"
            className="font-body text-label-large text-text"
          >
            Local Government Area (LGA)
          </label>
          <select
            id="address-area-select"
            value={areaId}
            onChange={(event) =>
              onAreaSelectionChange(event.target.value)
            }
            aria-invalid={fieldErrors.areaId ? true : undefined}
            className={`min-h-[44px] w-full rounded-medium border bg-background px-medium-spacing py-small-spacing font-body text-body-medium text-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2 ${
              fieldErrors.areaId ? "border-error" : "border-outline"
            }`}
          >
            {zoneAreas.map((areaOption) => (
              <option key={areaOption.id} value={areaOption.id}>
                {areaOption.name}
              </option>
            ))}
          </select>
          {fieldErrors.areaId ? (
            <p
              role="alert"
              className="font-body text-body-small text-error"
            >
              {fieldErrors.areaId}
            </p>
          ) : null}
        </div>
      ) : (
        <TextInput
          id="address-area"
          name="area"
          autoComplete="address-level2"
          label="Local Government Area (LGA)"
          value={area}
          onChange={(event) => onAreaChange(event.target.value)}
          error={fieldErrors.area}
          required
        />
      )}

      <TextInput
        id="address-street"
        name="street"
        autoComplete="street-address"
        label="Street address"
        value={street}
        onChange={(event) => onStreetChange(event.target.value)}
        error={fieldErrors.street}
        required
      />

      <TextInput
        id="address-landmark"
        label="Landmark (optional)"
        value={landmark}
        onChange={(event) => onLandmarkChange(event.target.value)}
        error={fieldErrors.landmark}
      />

      <TextInput
        id="address-phone"
        name="phone"
        type="tel"
        inputMode="tel"
        autoComplete="tel"
        label="Delivery contact phone"
        hint="Nigerian number starting with +234"
        value={phone}
        onChange={(event) => onPhoneChange(event.target.value)}
        error={fieldErrors.phone}
        required
      />

      {error ? <OnboardingErrorBanner message={error} /> : null}

      <StepActions
        isPending={isPending}
        submitLabel="Save address"
        pendingLabel="Saving..."
        onBack={onBack}
        onSkip={onFinishWithoutAddress}
        skipLabel="Skip for now"
      />
    </form>
  );
}
