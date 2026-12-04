import { describe, expect, test } from "bun:test";

import { type GitHubRelease, toReleaseNotes } from "../releaseNotes";

function release(overrides: Partial<GitHubRelease>): GitHubRelease {
  return {
    tag_name: "v2026.12.05",
    name: "サインアップを改善",
    body: "- 次へ進めるようになりました。",
    draft: false,
    prerelease: false,
    published_at: "2026-12-05T03:00:00Z",
    ...overrides,
  };
}

describe("toReleaseNotes", () => {
  test("shows only list items before the first heading, so generated PR lists stay out", () => {
    const body = [
      "- 次へ進めるようになりました。",
      "* 配色を直しました。",
      "",
      "## What's Changed",
      "- feat: something by someone in #33",
    ].join("\r\n");

    expect(toReleaseNotes([release({ body })])).toEqual([
      {
        date: "2026-12-05",
        title: "サインアップを改善",
        changes: ["次へ進めるようになりました。", "配色を直しました。"],
      },
    ]);
  });

  test("dates each release by its publication day in Japan", () => {
    const [note] = toReleaseNotes([release({ published_at: "2026-12-05T15:30:00Z" })]);

    expect(note?.date).toBe("2026-12-06");
  });

  test("falls back to the tag when the release has no title", () => {
    const [note] = toReleaseNotes([release({ name: " " })]);

    expect(note?.title).toBe("v2026.12.05");
  });

  test("leaves out prereleases, drafts and releases without user-facing changes", () => {
    expect(
      toReleaseNotes([
        release({ prerelease: true }),
        release({ draft: true, published_at: null }),
        release({ body: "## What's Changed\n- chore: bump deps" }),
        release({ body: null }),
      ]),
    ).toEqual([]);
  });

  test("lists the newest release first", () => {
    const notes = toReleaseNotes([
      release({ name: "古い", published_at: "2026-12-01T00:00:00Z" }),
      release({ name: "新しい", published_at: "2026-12-05T00:00:00Z" }),
    ]);

    expect(notes.map((note) => note.title)).toEqual(["新しい", "古い"]);
  });
});
