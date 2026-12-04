import { defineEventHandler, toWebRequest } from "h3";

import { getCloudflareRuntime } from "../utils/cloudflare";
import { respondStaticNotFound } from "../utils/static-not-found";

// Dev and prerendering render pages through the Nuxt renderer itself, and neither has an ASSETS
// binding, so only the deployed Worker short-circuits to the prerendered 404.
export default defineEventHandler((event) => {
  if (import.meta.dev || import.meta.prerender) return;
  const { env } = getCloudflareRuntime(event.context);
  return respondStaticNotFound(toWebRequest(event), (env as unknown as { ASSETS: Fetcher }).ASSETS);
});
