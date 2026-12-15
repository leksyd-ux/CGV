type ProfileAvatarSize = "small" | "large";

const SIZE_CLASSES: Record<ProfileAvatarSize, string> = {
  small: "h-10 w-10 font-body text-label-large",
  large: "h-16 w-16 font-display text-title-large",
};

export function getProfileInitials(
  name: string | null,
  email: string | null,
): string {
  const trimmedName = name?.trim();
  if (trimmedName) {
    const initials = trimmedName
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0])
      .join("");
    if (initials) {
      return initials.toUpperCase();
    }
  }

  const emailInitial = email?.trim()[0];
  return emailInitial ? emailInitial.toUpperCase() : "?";
}

type ProfileAvatarProps = {
  name: string | null;
  email: string | null;
  size?: ProfileAvatarSize;
};

export function ProfileAvatar({
  name,
  email,
  size = "small",
}: ProfileAvatarProps) {
  return (
    <span
      aria-hidden="true"
      className={`inline-flex shrink-0 items-center justify-center rounded-full bg-primary-container text-on-primary-container ${SIZE_CLASSES[size]}`}
    >
      {getProfileInitials(name, email)}
    </span>
  );
}
