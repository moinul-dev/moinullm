// Security headers + honest routing for static Pages site.
// Known routes: /, /demo, /model-lab (and their .html forms + real assets).
// Unknown paths return a REAL 404 — no soft-404 homepage fallback.
const HEADERS = {
  "content-security-policy": "default-src 'self'; base-uri 'self'; object-src 'none'; frame-ancestors 'self'; form-action 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com data:; img-src 'self' data: blob: https:; worker-src 'self' blob:; manifest-src 'self'; script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval' https://cdn.jsdelivr.net; connect-src 'self' https://cdn.jsdelivr.net; frame-src 'self' blob:",
  "strict-transport-security": "max-age=31536000; includeSubDomains",
  "x-content-type-options": "nosniff",
  "x-frame-options": "SAMEORIGIN",
  "referrer-policy": "strict-origin-when-cross-origin",
  "permissions-policy": "camera=(), microphone=(), geolocation=(), payment=()",
};

const NOT_FOUND_HTML = `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Page not found — Vorniq</title>
<style>body{margin:0;font-family:system-ui,sans-serif;background:#06231f;color:#e8f6f0;display:grid;place-items:center;min-height:100vh;text-align:center;padding:24px}main{max-width:520px}h1{font-size:2rem;margin:.2em 0}p{color:#9fc4b6;line-height:1.6}a{display:inline-block;margin:8px 6px;padding:12px 22px;border-radius:999px;background:#0e9f7a;color:#fff;text-decoration:none;font-weight:700}a.ghost{background:transparent;border:1px solid #175044;color:#e8f6f0}</style>
</head><body><main>
<h1>404 — page not found</h1>
<p>This page does not exist. / এই পেজটি নেই।<br>Vorniq is an offline Bangla tutor for Class 6–10.</p>
<a href="/demo">Open the Tutor</a><a class="ghost" href="/">Homepage</a>
</main></body></html>`;

function withHeaders(res) {
  const headers = new Headers(res.headers);
  for (const [k, v] of Object.entries(HEADERS)) headers.set(k, v);
  return new Response(res.body, { status: res.status, statusText: res.statusText, headers });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const reqPath = url.pathname.replace(/\/+$/, "") || "/";
    // Pages ASSETS has an SPA fallback (unknown -> 200 index.html), so
    // unknown extensionless paths must 404 BEFORE asking ASSETS.
    if (!/\.[a-z0-9]+$/i.test(reqPath) &&
        !["/", "/demo", "/model-lab"].includes(reqPath)) {
      return withHeaders(new Response(NOT_FOUND_HTML, {
        status: 404,
        headers: { "content-type": "text/html; charset=utf-8" },
      }));
    }
    const res = await env.ASSETS.fetch(request);
    // Missing asset served as HTML fallback = not found.
    if (res.status !== 404 && /\.[a-z0-9]+$/i.test(reqPath) &&
        !reqPath.endsWith(".html") &&
        (res.headers.get("content-type") || "").includes("text/html")) {
      return withHeaders(new Response("Not found", {
        status: 404,
        headers: { "content-type": "text/plain; charset=utf-8" },
      }));
    }
    if (res.status !== 404) return withHeaders(res);
    if (request.method !== "GET" && request.method !== "HEAD") return withHeaders(res);

    const path = url.pathname.replace(/\/+$/, "") || "/";
    // Missing asset (has an extension): real 404, never HTML-as-asset.
    if (/\.[a-z0-9]+$/i.test(path)) {
      return withHeaders(new Response("Not found", {
        status: 404,
        headers: { "content-type": "text/plain; charset=utf-8" },
      }));
    }
    // Extensionless known route: /demo -> /demo.html, /model-lab -> /model-lab.html
    if (path !== "/") {
      const page = await env.ASSETS.fetch(
        new Request(new URL(path + ".html", url), request)
      );
      if (page.status !== 404) return withHeaders(page);
    }
    // Unknown extensionless path: real 404 page linking to the tutor.
    return withHeaders(new Response(NOT_FOUND_HTML, {
      status: 404,
      headers: { "content-type": "text/html; charset=utf-8" },
    }));
  },
};
