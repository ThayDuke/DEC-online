// Cloudflare Pages Function: Serve clean short lesson URLs at /b/<group>/<slug>
// Keeps the short URL in the browser address bar (HTTP 200 via ASSETS.fetch)
// while preserving all original /CONTENT/levels/... URLs for backward compatibility.

import { LESSON_ROUTES } from "./_lesson_routes.js";

export async function onRequestGet(context) {
  const pathParam = context.params && context.params.path;
  const parts = Array.isArray(pathParam)
    ? pathParam
    : (pathParam ? [String(pathParam)] : []);

  const routeKey = parts
    .map(p => {
      const raw = String(p || "");
      try {
        return decodeURIComponent(raw).trim().toLowerCase();
      } catch {
        return raw.trim().toLowerCase();
      }
    })
    .filter(Boolean)
    .join("/");

  const assetPath = Object.prototype.hasOwnProperty.call(LESSON_ROUTES, routeKey)
    ? LESSON_ROUTES[routeKey]
    : null;
  if (!assetPath) {
    return new Response("Không tìm thấy bài học.", {
      status: 404,
      headers: { "Content-Type": "text/plain; charset=utf-8" }
    });
  }

  const reqUrl = new URL(context.request.url);
  let assetUrl = new URL(assetPath, reqUrl.origin);
  let assetRes = await context.env.ASSETS.fetch(new Request(assetUrl.toString(), {
    method: "GET",
    headers: context.request.headers
  }));

  if (assetRes.status === 301 || assetRes.status === 302 || assetRes.status === 307 || assetRes.status === 308) {
    const location = assetRes.headers.get("Location");
    if (location) {
      assetUrl = new URL(location, reqUrl.origin);
      assetRes = await context.env.ASSETS.fetch(new Request(assetUrl.toString(), {
        method: "GET",
        headers: context.request.headers
      }));
    }
  }

  if (!assetRes.ok) {
    return assetRes;
  }

  const headers = new Headers(assetRes.headers);
  if (!headers.get("Content-Type")) {
    headers.set("Content-Type", "text/html; charset=utf-8");
  }
  return new Response(assetRes.body, {
    status: 200,
    headers
  });
}
