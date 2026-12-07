const MAX_PROFILE_IMAGE_SIZE = 2 * 1024 * 1024;
const PROFILE_IMAGE_TYPES = new Set(["image/png", "image/jpeg", "image/webp"]);

export function validateProfileImage(file: File): string | null {
  if (!PROFILE_IMAGE_TYPES.has(file.type)) {
    return "プロフィール画像は PNG・JPEG・WebP 形式を選択してください";
  }

  if (file.size > MAX_PROFILE_IMAGE_SIZE) {
    return "プロフィール画像は 2 MiB 以下にしてください";
  }

  return null;
}

/** Asks Clerk's image CDN for a square avatar at twice the displayed size instead of the original. */
export function avatarSrc(imageUrl: string, displaySize: number): string {
  let url: URL;
  try {
    url = new URL(imageUrl);
  } catch {
    return imageUrl;
  }
  if (url.hostname !== "img.clerk.com") return imageUrl;
  const size = String(displaySize * 2);
  url.searchParams.set("width", size);
  url.searchParams.set("height", size);
  url.searchParams.set("fit", "crop");
  return url.toString();
}
