import { describe, expect, it } from "bun:test";

const root = new URL("../../../", import.meta.url).pathname;
const sources = ["apps/site/app", "packages/lot-aikido/src", "packages/randori-timer/src"].flatMap(
  (dir) => [...new Bun.Glob(`${dir}/**/*.vue`).scanSync({ cwd: root })],
);

describe("site styles", () => {
  it("finds the Vue sources Panda extracts", () => {
    expect(sources.length).toBeGreaterThan(0);
  });

  it("writes component styles with Panda instead of <style> blocks", async () => {
    const withStyleBlocks = [];
    for (const path of sources) {
      if (/<style[\s>]/.test(await Bun.file(`${root}${path}`).text())) withStyleBlocks.push(path);
    }

    expect(withStyleBlocks).toEqual([]);
  });
});
