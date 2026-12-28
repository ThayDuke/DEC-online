// Cloudflare Pages Function: Redirect legacy /CONTENT/levels/... HTML URLs (301)
// to clean short URLs /b/<group>/<slug>.
// Safe from redirect loops because functions/b/[[path]].js serves via ASSETS.fetch().

import { LESSON_ROUTES } from "../../b/_lesson_routes.js";

let reverseMapCache = null;

function normalizeAssetKey(pathname) {
  let decoded = String(pathname || "");
  try {
    decoded = decodeURIComponent(decoded);
  } catch {
    // Keep raw pathname if percent-encoding is malformed
  }
  return decoded.replace(/\/+$/, "");
}

function getReverseMap() {
  if (reverseMapCache) return reverseMapCache;
  const map = Object.create(null);
  for (const [routeKey, assetPath] of Object.entries(LESSON_ROUTES)) {
    const target = `/b/${routeKey}`;
    const exact = normalizeAssetKey(assetPath);
    map[exact] = target;
    if (exact.toLowerCase().endsWith(".html")) {
      map[exact.slice(0, -5)] = target;
    }
  }
  reverseMapCache = map;
  return map;
}

export async function onRequestGet(context) {
  const reqUrl = new URL(context.request.url);
  const key = normalizeAssetKey(reqUrl.pathname);

  // Let non-HTML static assets bypass immediately
  const lastSegment = key.split("/").pop() || "";
  if (lastSegment.includes(".") && !lastSegment.toLowerCase().endsWith(".html")) {
    return context.next();
  }

  const targetPath = getReverseMap()[key];
  if (!targetPath) {
    return context.next();
  }

  const targetUrl = new URL(targetPath + reqUrl.search, reqUrl.origin);
  return Response.redirect(targetUrl.toString(), 301);
}
