import type { Result } from "@/lib/result";
import type { OnboardingAddressInput } from "@/features/onboarding/schemas";
import {
  countUserAddresses,
  createUserAddress,
  findActiveZoneById,
  updateUserMarketingOptIn,
  updateUserName,
  type UserProfileSummary,
} from "@/server/db/user-repository";

export const DEFAULT_MARKETING_OPT_IN = false;
export const MAX_ADDRESSES_PER_USER = 5; // FR-004, A-25
export const EMPTY_ZONES_MESSAGE = "Delivery areas are not set up yet.";

export type OnboardingStep = 1 | 2 | 3 | 4;

export type OnboardingProgressState = {
  privacyAcknowledged: boolean;
  marketingOptIn: boolean;
  step: OnboardingStep;
};

export function createInitialOnboardingState(): OnboardingProgressState {
  return {
    privacyAcknowledged: false,
    // R39, SEC-18: Marketing opt-in is always off by default.
    marketingOptIn: DEFAULT_MARKETING_OPT_IN,
    step: 1,
  };
}

export function canOpenOnboardingStep(
  targetStep: OnboardingStep,
  state: OnboardingProgressState,
): boolean {
  if (targetStep === 1) {
    return true;
  }
  return state.privacyAcknowledged;
}

export function advanceOnboardingStep(
  state: OnboardingProgressState,
  targetStep: OnboardingStep,
): Result<OnboardingProgressState> {
  if (!canOpenOnboardingStep(targetStep, state)) {
    return {
      ok: false,
      error: "Please acknowledge the privacy notice before continuing.",
    };
  }
  return { ok: true, data: { ...state, step: targetStep } };
}

export type OnboardingStore = {
  updateMarketingOptIn: (
    userId: string,
    marketingOptIn: boolean,
  ) => Promise<UserProfileSummary>;
  updateName: (userId: string, name: string) => Promise<UserProfileSummary>;
  findActiveZoneById: (
    zoneId: string,
  ) => Promise<{ id: string; name: string } | null>;
  countAddresses: (userId: string) => Promise<number>;
  createAddress: (
    input: OnboardingAddressInput & { userId: string },
  ) => Promise<{ id: string }>;
};

const defaultStore: OnboardingStore = {
  updateMarketingOptIn: updateUserMarketingOptIn,
  updateName: updateUserName,
  findActiveZoneById,
  countAddresses: countUserAddresses,
  createAddress: createUserAddress,
};

export async function saveMarketingChoice(
  input: {
    userId: string;
    privacyAcknowledged: boolean;
    marketingOptIn: boolean;
  },
  store = defaultStore,
): Promise<Result<UserProfileSummary>> {
  if (!input.privacyAcknowledged) {
    return {
      ok: false,
      error: "Please acknowledge the privacy notice before continuing.",
    };
  }

  const user = await store.updateMarketingOptIn(
    input.userId,
    input.marketingOptIn,
  );
  return { ok: true, data: user };
}

export async function saveProfileName(
  input: { userId: string; privacyAcknowledged: boolean; name: string | null },
  store = defaultStore,
): Promise<Result<{ skipped: boolean; name: string | null }>> {
  if (!input.privacyAcknowledged) {
    return {
      ok: false,
      error: "Please acknowledge the privacy notice before continuing.",
    };
  }

  if (!input.name) {
    return { ok: true, data: { skipped: true, name: null } };
  }

  const user = await store.updateName(input.userId, input.name);
  return { ok: true, data: { skipped: false, name: user.name } };
}

export async function saveOnboardingAddress(
  input: {
    userId: string;
    privacyAcknowledged: boolean;
    address: OnboardingAddressInput;
  },
  store = defaultStore,
): Promise<Result<{ addressId: string }>> {
  if (!input.privacyAcknowledged) {
    return {
      ok: false,
      error: "Please acknowledge the privacy notice before continuing.",
    };
  }

  const zone = await store.findActiveZoneById(input.address.zoneId);
  if (!zone) {
    return { ok: false, error: EMPTY_ZONES_MESSAGE };
  }

  const existingCount = await store.countAddresses(input.userId);
  if (existingCount >= MAX_ADDRESSES_PER_USER) {
    return { ok: false, error: "You can save up to 5 delivery addresses." };
  }

  const created = await store.createAddress({
    userId: input.userId,
    ...input.address,
  });

  return { ok: true, data: { addressId: created.id } };
}
