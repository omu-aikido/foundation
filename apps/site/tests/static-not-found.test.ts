import { describe, expect, it } from "bun:test";

import { securityHeaders } from "../security-headers";
import { isServerRoute, respondStaticNotFound } from "../server/utils/static-not-found";

const shell = "<!DOCTYPE html><title>shell</title>";

function assetsServing404() {
  const requested: string[] = [];
  return {
    requested,
    fetch: async (request: Request) => {
      requested.push(new URL(request.url).pathname);
      return new Response(shell, { headers: { "Content-Type": "text/html" } });
    },
  };
}

describe("Worker が自前で応答するパス", () => {
  it.each([
    "/__calendar",
    "/sitemap.xml",
    "/sitemap-index.xml",
    "/api",
    "/api/contact",
    "/api/contact/anything",
  ])("%s は許可する", (path) => {
    expect(isServerRoute(path)).toBe(true);
  });

  it.each(["/register", "/admin", "/.svn/entries", "/apiary", "/API/contact", "/__calendar/x"])(
    "%s は許可しない",
    (path) => {
      expect(isServerRoute(path)).toBe(false);
    },
  );
});

describe("存在しないパス", () => {
  it("静的な 404 を、セキュリティヘッダー付きで Nuxt を通さずに返す", async () => {
    const assets = assetsServing404();
    const response = await respondStaticNotFound(
      new Request("https://example.com/register"),
      assets,
    );

    expect(response?.status).toBe(404);
    expect(await response?.text()).toBe(shell);
    expect(response?.headers.get("Content-Type")).toBe("text/html; charset=utf-8");
    for (const [name, value] of Object.entries(securityHeaders)) {
      expect(response?.headers.get(name)).toBe(value);
    }
    expect(assets.requested).toEqual(["/404"]);
  });

  it("メソッドに関わらず 404 を返し、HEAD には本文を付けない", async () => {
    const post = await respondStaticNotFound(
      new Request("https://example.com/admin", { method: "POST", body: "x" }),
      assetsServing404(),
    );
    const head = await respondStaticNotFound(
      new Request("https://example.com/admin", { method: "HEAD" }),
      assetsServing404(),
    );

    expect(post?.status).toBe(404);
    expect(head?.status).toBe(404);
    expect(await head?.text()).toBe("");
  });

  it("404 ページのアセットを読めなくても、そのエラー本文は返さず 404 を返す", async () => {
    const response = await respondStaticNotFound(new Request("https://example.com/register"), {
      fetch: async () => new Response("asset error", { status: 500 }),
    });

    expect(response?.status).toBe(404);
    expect(await response?.text()).toBe("Not Found");
  });
});

describe("サーバールート", () => {
  it("アセットを読まず、後続のハンドラーへ処理を渡す", async () => {
    const assets = assetsServing404();
    const response = await respondStaticNotFound(
      new Request("https://example.com/api/contact", { method: "POST" }),
      assets,
    );

    expect(response).toBeUndefined();
    expect(assets.requested).toEqual([]);
  });
});
