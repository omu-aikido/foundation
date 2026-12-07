import type { AccountMetadataType } from "./account";

export function isProfileComplete(profile: AccountMetadataType | null | undefined): boolean {
  if (!profile) return false;

  return (
    typeof profile.grade === "number" &&
    typeof profile.joinedAt === "number" &&
    typeof profile.year === "string" &&
    profile.year.length > 0 &&
    typeof profile.birthday === "string" &&
    profile.birthday.length > 0
  );
}

export function formatDateSlash(value: string | null | undefined): string {
  if (value === null || value === undefined) return "-";

  const datePart = value.trim().match(/^\d{4}-\d{2}-\d{2}/u)?.[0];
  if (datePart === null || datePart === undefined) return "-";

  return datePart.split("-").join("/");
}
