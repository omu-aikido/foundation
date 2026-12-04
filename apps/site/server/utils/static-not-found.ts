import { securityHeaders } from "../../security-headers";

// Paths the Worker answers itself. Everything else is a prerendered asset (served before the
// Worker runs) or a 404. An allowlist is used because a denylist would let any unlisted scanner
// path reach the Nuxt renderer, which is the cost this middleware exists to avoid.
const serverRoutePaths = new Set(["/__calendar", "/sitemap.xml", "/sitemap-index.xml"]);
const serverRoutePrefixes = ["/api"];

// Prerendered by nitro.prerender.routes. The page is a client-rendered shell, so error.vue
// draws the 404 in the browser and the Worker never loads the Nuxt renderer.
const NOT_FOUND_ASSET_PATH = "/404";

export function isServerRoute(pathname: string): boolean {
  return (
    serverRoutePaths.has(pathname) ||
    serverRoutePrefixes.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`))
  );
}

/** Returns the static 404 response, or undefined when the path belongs to a server route. */
export async function respondStaticNotFound(
  request: Request,
  assets: Pick<Fetcher, "fetch">,
): Promise<Response | undefined> {
  const url = new URL(request.url);
  if (isServerRoute(url.pathname)) return undefined;

  const page = await assets.fetch(
    new Request(new URL(NOT_FOUND_ASSET_PATH, url), { method: "GET" }),
  );
  const headers = new Headers(securityHeaders);
  headers.set("Content-Type", "text/html; charset=utf-8");
  return new Response(request.method === "HEAD" ? null : page.body, { status: 404, headers });
}
