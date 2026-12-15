import {
  EMPTY_ZONES_MESSAGE,
  MAX_ADDRESSES_PER_USER,
} from "@/features/addresses/constants";
import type { Result } from "@/lib/result";
import type { OnboardingAddressInput } from "@/features/onboarding/schemas";
import {
  acknowledgeUserPrivacy,
  completeUserOnboarding,
  countUserAddresses,
  createUserAddress,
  findActiveZoneById,
  findActiveAreaById,
  updateUserMarketingOptIn,
  updateUserName,
  type UserProfileSummary,
} from "@/server/db/user-repository";

export const DEFAULT_MARKETING_OPT_IN = false;
export { EMPTY_ZONES_MESSAGE, MAX_ADDRESSES_PER_USER };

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
  acknowledgePrivacy: (
    userId: string,
    acknowledgedAt: Date,
  ) => Promise<UserProfileSummary>;
  completeOnboarding: (
    userId: string,
    completedAt: Date,
  ) => Promise<UserProfileSummary>;
  updateMarketingOptIn: (
    userId: string,
    marketingOptIn: boolean,
  ) => Promise<UserProfileSummary>;
  updateName: (userId: string, name: string) => Promise<UserProfileSummary>;
  findActiveZoneById: (
    zoneId: string,
  ) => Promise<{ id: string; name: string } | null>;
  findActiveArea?: (
    areaId: string,
  ) => Promise<{ id: string; zoneId: string; name: string } | null>;
  countAddresses: (userId: string) => Promise<number>;
  createAddress: (
    input: OnboardingAddressInput & { userId: string },
  ) => Promise<{ id: string }>;
};

const defaultStore: OnboardingStore = {
  acknowledgePrivacy: acknowledgeUserPrivacy,
  completeOnboarding: completeUserOnboarding,
  updateMarketingOptIn: updateUserMarketingOptIn,
  updateName: updateUserName,
  findActiveZoneById,
  findActiveArea: findActiveAreaById,
  countAddresses: countUserAddresses,
  createAddress: createUserAddress,
};

export async function acknowledgePrivacy(
  input: { userId: string },
  store = defaultStore,
  now = new Date(),
): Promise<Result<{ acknowledgedAt: Date }>> {
  // FR-049, R38: Persist the privacy acknowledgement on the server.
  const user = await store.acknowledgePrivacy(input.userId, now);
  return {
    ok: true,
    data: { acknowledgedAt: user.privacyAcknowledgedAt ?? now },
  };
}

export async function completeOnboarding(
  input: { userId: string },
  store = defaultStore,
  now = new Date(),
): Promise<Result<{ completedAt: Date }>> {
  // FR-004: Record completion in the database so routing never trusts
  // user-editable Supabase metadata.
  const user = await store.completeOnboarding(input.userId, now);
  return {
    ok: true,
    data: { completedAt: user.onboardingCompletedAt ?? now },
  };
}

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

  let address = input.address;
  if (input.address.areaId) {
    const area = store.findActiveArea
      ? await store.findActiveArea(input.address.areaId)
      : null;
    if (!area || area.zoneId !== input.address.zoneId) {
      return {
        ok: false,
        error: "Choose an area that belongs to this delivery zone.",
      };
    }
    address = { ...address, area: area.name };
  }

  const existingCount = await store.countAddresses(input.userId);
  if (existingCount >= MAX_ADDRESSES_PER_USER) {
    return { ok: false, error: "You can save up to 5 delivery addresses." };
  }

  const created = await store.createAddress({
    userId: input.userId,
    ...address,
  });

  return { ok: true, data: { addressId: created.id } };
}
