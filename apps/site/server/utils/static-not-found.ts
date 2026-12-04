import { securityHeaders } from "../../security-headers";

// Paths the Worker answers itself. Everything else is a prerendered asset (served before the
// Worker runs) or a 404. An allowlist is used because a denylist would let any unlisted scanner
// path reach the Nuxt renderer, which is the cost this middleware exists to avoid.
// `/sitemap.xml` is registered by @nuxtjs/sitemap, not by a file under server/routes.
// `/sitemap-index.xml` is prerendered too, but stays listed because its handler still exists.
const serverRoutePaths = new Set(["/__calendar", "/sitemap.xml", "/sitemap-index.xml"]);
const serverRoutePrefixes = ["/api"];

// Prerendered from app/pages/404.vue (nitro.prerender.routes). The HTML is complete and has no
// client script, so the Worker never loads the Nuxt renderer to draw it.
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
  // A missing or failing /404 asset must not leak its own error body; answer plainly instead.
  headers.set("Content-Type", page.ok ? "text/html; charset=utf-8" : "text/plain; charset=utf-8");
  const body = page.ok ? page.body : "Not Found";
  return new Response(request.method === "HEAD" ? null : body, { status: 404, headers });
}
