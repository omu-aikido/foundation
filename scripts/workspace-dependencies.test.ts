/// <reference types="bun" />

import { describe, expect, test } from "bun:test";

const root = new URL("..", import.meta.url).pathname;
const rootManifest = await Bun.file(`${root}package.json`).json();
const workspaceManifests = await Promise.all(
  (rootManifest.workspaces as string[]).flatMap((pattern) =>
    [...new Bun.Glob(`${pattern}/package.json`).scanSync({ cwd: root, onlyFiles: true })].map(
      async (path) => ({ path, manifest: await Bun.file(`${root}${path}`).json() }),
    ),
  ),
);
const manifests = [{ path: "package.json", manifest: rootManifest }, ...workspaceManifests];

const exactSpecifier =
  /^(?:\d+\.\d+\.\d+(?:-[\w.]+)?|workspace:\*|catalog:|file:.+|npm:.+@\d+\.\d+\.\d+(?:-[\w.]+)?)$/;
const dependencyFields = ["dependencies", "devDependencies", "optionalDependencies"] as const;

describe("workspace dependencies", () => {
  test.each(manifests.map(({ path }) => path))("%s pins every dependency exactly", (path) => {
    const { manifest } = manifests.find((entry) => entry.path === path)!;
    const ranged = dependencyFields.flatMap((field) =>
      Object.entries((manifest[field] ?? {}) as Record<string, string>)
        .filter(([, specifier]) => !exactSpecifier.test(specifier))
        .map(([name, specifier]) => `${field}.${name}: ${specifier}`),
    );

    expect(ranged).toEqual([]);
  });

  test("every workspace pattern resolves to a package", () => {
    expect(workspaceManifests.length).toBeGreaterThanOrEqual(rootManifest.workspaces.length);
  });
});
