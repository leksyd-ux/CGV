"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, type FormEvent } from "react";
import { OnboardingAddressStep } from "@/components/onboarding/onboarding-address-step";
import { OnboardingMarketingStep } from "@/components/onboarding/onboarding-marketing-step";
import { OnboardingNameStep } from "@/components/onboarding/onboarding-name-step";
import { OnboardingSidebar } from "@/components/onboarding/onboarding-sidebar";
import type {
  DeliveryAreaOption,
  DeliveryZoneOption,
} from "@/components/onboarding/types";
import { Card } from "@/components/ui/card";
import { shakeInvalidFields } from "@/components/ui/invalid-feedback";
import {
  completeOnboardingAction,
  saveMarketingChoiceAction,
  saveOnboardingAddressAction,
  saveProfileNameAction,
} from "@/features/onboarding/actions";
import {
  onboardingAddressSchema,
  profileNameSchema,
} from "@/features/onboarding/schemas";
import {
  DEFAULT_MARKETING_OPT_IN,
  type OnboardingStep,
} from "@/features/onboarding/service";
import { collectFieldErrors, type FieldErrors } from "@/lib/validation";

type OnboardingWizardProps = {
  initialName: string | null;
  initialMarketingOptIn: boolean;
  zones: DeliveryZoneOption[];
  areas?: DeliveryAreaOption[];
  phoneVerified?: boolean;
};

const PREVIOUS_STEP: Record<OnboardingStep, OnboardingStep | null> = {
  1: null,
  2: 1,
  3: 2,
};

const NEXT_STEP: Record<OnboardingStep, OnboardingStep> = {
  1: 2,
  2: 3,
  3: 3,
};

function firstAreaForZone(
  zoneId: string,
  areas: DeliveryAreaOption[],
): DeliveryAreaOption | undefined {
  return areas.find((area) => area.zoneId === zoneId);
}

export function OnboardingWizard({
  initialName,
  initialMarketingOptIn,
  zones,
  areas = [],
}: OnboardingWizardProps) {
  const router = useRouter();
  const formRef = useRef<HTMLDivElement>(null);
  const [step, setStep] = useState<OnboardingStep>(1);
  const [marketingOptIn, setMarketingOptIn] = useState(
    initialMarketingOptIn ?? DEFAULT_MARKETING_OPT_IN,
  );
  const [name, setName] = useState(initialName ?? "");
  const [label, setLabel] = useState("");
  const [area, setArea] = useState("");
  const [street, setStreet] = useState("");
  const [landmark, setLandmark] = useState("");
  const [phone, setPhone] = useState("");
  const [zoneId, setZoneId] = useState(zones[0]?.id ?? "");
  const [areaId, setAreaId] = useState(
    firstAreaForZone(zones[0]?.id ?? "", areas)?.id ?? "",
  );
  const [isPending, setIsPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});

  function clearFieldError(field: string) {
    setError(null);
    setFieldErrors((previous) => {
      if (!previous[field]) return previous;
      const next = { ...previous };
      delete next[field];
      return next;
    });
  }

  function goToDashboard() {
    router.push("/dashboard");
    router.refresh();
  }


  function handleBack() {
    if (isPending) return;
    setError(null);
    setFieldErrors({});
    const previous = PREVIOUS_STEP[step];
    if (!previous) {
      goToDashboard();
      return;
    }
    setStep(previous);
  }

  function handleSkipStep() {
    if (isPending) return;
    setError(null);
    setFieldErrors({});
    if (step === 3) {
      void handleFinishWithoutAddress();
      return;
    }
    setStep(NEXT_STEP[step]);
  }


  async function handleStep1Submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setIsPending(true);
    try {
      const res = await saveMarketingChoiceAction({ marketingOptIn });
      if (!res.ok) {
        setError(res.error);
        return;
      }
      setStep(2);
    } finally {
      setIsPending(false);
    }
  }

  async function handleStep2Submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    const parsed = profileNameSchema.safeParse({ name });
    if (!parsed.success) {
      const { fieldErrors: errors, formError } = collectFieldErrors(
        parsed.error.issues,
      );
      setFieldErrors(errors);
      setError(formError);
      requestAnimationFrame(() => shakeInvalidFields(formRef.current));
      return;
    }
    setFieldErrors({});

    setIsPending(true);
    try {
      const res = await saveProfileNameAction(parsed.data);
      if (!res.ok) {
        setError(res.error);
        return;
      }
      setStep(3);
    } finally {
      setIsPending(false);
    }
  }

  async function handleStep3Submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    const parsed = onboardingAddressSchema.safeParse({
      label,
      area,
      areaId,
      street,
      landmark,
      phone,
      zoneId,
    });
    if (!parsed.success) {
      const { fieldErrors: errors, formError } = collectFieldErrors(
        parsed.error.issues,
      );
      setFieldErrors(errors);
      setError(formError);
      requestAnimationFrame(() => shakeInvalidFields(formRef.current));
      return;
    }
    setFieldErrors({});

    setIsPending(true);
    try {
      const res = await saveOnboardingAddressAction(parsed.data);
      if (!res.ok) {
        setError(res.error);
        return;
      }
      goToDashboard();
    } finally {
      setIsPending(false);
    }
  }

  async function handleFinishWithoutAddress() {
    if (isPending) return;
    setError(null);
    setIsPending(true);
    try {
      const res = await completeOnboardingAction();
      if (!res.ok) {
        setError(res.error);
        return;
      }
      goToDashboard();
    } finally {
      setIsPending(false);
    }
  }

  return (
    <div className="grid w-full max-w-5xl gap-base-spacing lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] lg:items-stretch">
      <OnboardingSidebar step={step} />

      <Card className="h-full max-w-none">
        <div ref={formRef} className="flex flex-col gap-base-spacing">
          {step === 1 ? (
            <OnboardingMarketingStep
              marketingOptIn={marketingOptIn}
              onMarketingOptInChange={setMarketingOptIn}
              error={error}
              isPending={isPending}
              onSubmit={handleStep1Submit}
              onBack={handleBack}
              onSkip={handleSkipStep}
            />
          ) : null}

          {step === 2 ? (
            <OnboardingNameStep
              name={name}
              onNameChange={(value) => {
                setName(value);
                clearFieldError("name");
              }}
              fieldError={fieldErrors.name}
              error={error}
              isPending={isPending}
              onSubmit={handleStep2Submit}
              onBack={handleBack}
              onSkip={handleSkipStep}
            />
          ) : null}

          {step === 3 ? (
            <OnboardingAddressStep
              zones={zones}
              areas={areas}
              zoneId={zoneId}
              onZoneChange={(value) => {
                setZoneId(value);
                const first = firstAreaForZone(value, areas);
                setAreaId(first?.id ?? "");
                setArea(first?.name ?? "");
                clearFieldError("zoneId");
                clearFieldError("areaId");
                clearFieldError("area");
              }}
              areaId={areaId}
              onAreaSelectionChange={(value) => {
                setAreaId(value);
                const selected = areas.find((item) => item.id === value);
                if (selected) setArea(selected.name);
                clearFieldError("areaId");
              }}
              label={label}
              onLabelChange={(value) => {
                setLabel(value);
                clearFieldError("label");
              }}
              area={area}
              onAreaChange={(value) => {
                setArea(value);
                clearFieldError("area");
              }}
              street={street}
              onStreetChange={(value) => {
                setStreet(value);
                clearFieldError("street");
              }}
              landmark={landmark}
              onLandmarkChange={(value) => {
                setLandmark(value);
                clearFieldError("landmark");
              }}
              phone={phone}
              onPhoneChange={(value) => {
                setPhone(value);
                clearFieldError("phone");
              }}
              fieldErrors={fieldErrors}
              error={error}
              isPending={isPending}
              onSubmit={handleStep3Submit}
              onFinishWithoutAddress={handleFinishWithoutAddress}
              onBack={handleBack}
            />
          ) : null}
        </div>
      </Card>
    </div>
  );
}
