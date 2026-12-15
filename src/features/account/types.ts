export type AccountProfile = {
  name: string | null;
  email: string | null;
  phone: string | null;
  phoneVerifiedAt: Date | null;
  marketingOptIn: boolean;
  privacyAcknowledgedAt: Date | null;
  createdAt: Date | null;
  emailVerifiedAt: Date | null;
};
