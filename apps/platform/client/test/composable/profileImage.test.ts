import { describe, expect, test } from "bun:test";

import { avatarSrc, validateProfileImage } from "../../src/composable/profileImage";

describe("validateProfileImage", () => {
  test("accepts a 2 MiB PNG", () => {
    const file = new File([new Uint8Array(2 * 1024 * 1024)], "avatar.png", { type: "image/png" });

    expect(validateProfileImage(file)).toBeNull();
  });

  test("rejects an image larger than 2 MiB", () => {
    const file = new File([new Uint8Array(2 * 1024 * 1024 + 1)], "avatar.png", {
      type: "image/png",
    });

    expect(validateProfileImage(file)).toBe("プロフィール画像は 2 MiB 以下にしてください");
  });

  test("rejects unsupported MIME types", () => {
    const file = new File(["not an image"], "avatar.gif", { type: "image/gif" });

    expect(validateProfileImage(file)).toBe(
      "プロフィール画像は PNG・JPEG・WebP 形式を選択してください",
    );
  });
});

describe("avatarSrc", () => {
  test("requests a resized square from Clerk's image CDN", () => {
    expect(avatarSrc("https://img.clerk.com/abc", 40)).toBe(
      "https://img.clerk.com/abc?width=80&height=80&fit=crop",
    );
  });

  test("leaves other URLs untouched", () => {
    expect(avatarSrc("https://example.com/a.png", 40)).toBe("https://example.com/a.png");
    expect(avatarSrc("", 40)).toBe("");
  });
});
