import { access, copyFile, cp, mkdir, rm, stat, writeFile } from "node:fs/promises";
import { isAbsolute, join, relative, resolve, sep } from "node:path";

import type CFType from "../cloudflare.config";

type SiteCloudflareConfig = typeof CFType;
type CloudflareBuildConfig = Omit<SiteCloudflareConfig, "worker"> & {
  worker: Omit<SiteCloudflareConfig["worker"], "entrypoint"> & { entrypoint: string };
};

type BuildOutputOptions = {
  preset: string;
  rootDir: string;
  buildDir: string;
  serverDir: string;
  publicDir: string;
  config: CloudflareBuildConfig;
  assetHeaders: Record<string, string>;
};

export async function writeCloudflareBuildOutput({
  preset,
  rootDir,
  buildDir,
  serverDir,
  publicDir,
  config,
  assetHeaders,
}: BuildOutputOptions): Promise<void> {
  if (preset !== "cloudflare_module" && preset !== "cloudflare-module") return;

  const { worker, ...settings } = config;
  const { entrypoint, ...workerConfig } = worker;
  const absoluteRoot = resolve(rootDir);
  const absoluteServerDir = resolve(serverDir);
  const absolutePublicDir = resolve(publicDir);
  const entrypointPath = resolve(absoluteRoot, entrypoint);
  const mainModule = relative(absoluteServerDir, entrypointPath);

  if (
    !mainModule ||
    isAbsolute(mainModule) ||
    mainModule === ".." ||
    mainModule.startsWith(`..${sep}`)
  ) {
    throw new Error(
      `Cloudflare worker entrypoint must be inside Nitro's server output: ${entrypoint} (resolved to ${entrypointPath}; server output: ${absoluteServerDir})`,
    );
  }

  try {
    await access(entrypointPath);
    await access(absolutePublicDir);
  } catch {
    throw new Error(
      "Nitro server entrypoint and public assets must exist before writing Cloudflare Build Output",
    );
  }

  // Nuxt publishes dist/client/_nuxt only. The Cloudflare asset directory is a
  // snapshot of publicDir, so the license report has to be copied before that.
  await publishClientLicenseReport(buildDir, absolutePublicDir);
  await publishNotFoundPage(absolutePublicDir);

  const outputDir = join(absoluteRoot, ".cloudflare/output/v1");
  const workerDir = join(outputDir, "workers/default");
  const bundleDir = join(workerDir, "bundle");
  const assetsDir = join(workerDir, "assets");

  await rm(outputDir, { recursive: true, force: true });
  await Promise.all([mkdir(bundleDir, { recursive: true }), mkdir(assetsDir, { recursive: true })]);

  const headersFile = [
    "/*",
    ...Object.entries(assetHeaders).map(([name, value]) => `  ${name}: ${value}`),
    "",
    "/llms*.txt",
    "  Content-Type: text/plain; charset=utf-8",
    "",
    "/licenses.txt",
    "  Content-Type: text/plain; charset=utf-8",
    "",
    "/_nuxt/*",
    "  Cache-Control: public, max-age=31536000, immutable",
    "",
    "/images/*",
    "  Cache-Control: public, max-age=86400, stale-while-revalidate=604800",
    "",
  ].join("\n");

  await writeFile(join(absolutePublicDir, "_headers"), headersFile);

  await Promise.all([
    cp(absoluteServerDir, bundleDir, { recursive: true }),
    cp(absolutePublicDir, assetsDir, { recursive: true }),
  ]);
  await Promise.all([
    writeFile(
      join(outputDir, "config.json"),
      JSON.stringify({ ...settings, buildContext: { isPreview: false } }),
    ),
    writeFile(
      join(workerDir, "worker.config.json"),
      JSON.stringify({
        ...workerConfig,
        manifest: { type: "partial", mainModule, modules: {} },
      }),
    ),
  ]);
}

async function publishClientLicenseReport(buildDir: string, publicDir: string): Promise<void> {
  const source = join(buildDir, "dist/client/licenses.txt");
  let size = 0;
  try {
    const info = await stat(source);
    if (info.isFile()) size = info.size;
  } catch (error) {
    if (!isMissingFile(error)) throw error;
  }
  if (size === 0) throw new Error("Client license report not found");
  await copyFile(source, join(publicDir, "licenses.txt"));
}

// Nitro prerenders /404 as 404/index.html, but the asset layer's 404-page handling looks for
// 404.html. Prerendering "/404.html" directly yields Nuxt's client-only SPA shell instead.
async function publishNotFoundPage(publicDir: string): Promise<void> {
  try {
    await copyFile(join(publicDir, "404/index.html"), join(publicDir, "404.html"));
  } catch (error) {
    if (isMissingFile(error)) throw new Error("Prerendered 404 page not found");
    throw error;
  }
}

function isMissingFile(error: unknown): boolean {
  return error instanceof Error && "code" in error && error.code === "ENOENT";
}
