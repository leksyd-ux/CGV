export function isEmailVerified(
  emailVerifiedAt: Date | string | null | undefined,
): boolean {
  return Boolean(emailVerifiedAt);
}
