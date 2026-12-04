import { describe, expect, test } from "bun:test";

import { legacyReleases as releases } from "../../src/lib/legacyReleases";

describe("legacyReleases", () => {
  test("lists the deployment version release with user-facing changes", () => {
    const deploymentRelease = releases.find((release) =>
      release.changes.some((change) => change.includes("現在利用中のバージョン")),
    );

    expect(deploymentRelease).toMatchObject({
      date: "2026-07-15",
    });
    expect(deploymentRelease?.changes.length).toBeGreaterThan(0);
  });

  test("keeps one entry per date, newest first", () => {
    const dates = releases.map((release) => release.date);

    for (const date of dates) expect(date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(new Set(dates).size).toBe(dates.length);
    expect(dates).toEqual([...dates].sort().reverse());
  });

  test("gives every entry a title and sentences ending in 。", () => {
    for (const release of releases) {
      expect(release.title.length).toBeGreaterThan(0);
      expect(release.changes.length).toBeGreaterThan(0);
      for (const change of release.changes) expect(change).toEndWith("。");
    }
  });
});
