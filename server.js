// Palm — lightweight web proxy server.
// Static files + Ultraviolet/bare-mux/epoxy client files + a Wisp websocket endpoint.
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import { fileURLToPath } from "node:url";
import { server as wisp, logging } from "@mercuryworkshop/wisp-js/server";

const here = path.dirname(fileURLToPath(import.meta.url));
const pkgDist = (name, sub = "dist") => path.join(here, "node_modules", name, sub);

// URL prefix -> folder on disk. Our own /uv/uv.config.js in public/ overrides the stock one.
const mounts = [
  ["/uv/uv.config.js", path.join(here, "public/uv/uv.config.js")],
  ["/favicon.ico", path.join(here, "public/assets/favicon.svg")],
  ["/uv/", pkgDist("@titaniumnetwork-dev/ultraviolet")],
  ["/baremux/", pkgDist("@mercuryworkshop/bare-mux")],
  ["/epoxy/", pkgDist("@mercuryworkshop/epoxy-transport")],
  ["/", path.join(here, "public")],
];

const types = {
  ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8",
  ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png",
  ".ico": "image/x-icon", ".wasm": "application/wasm", ".map": "application/json",
  ".webmanifest": "application/manifest+json",
};
const compressible = /\.(html|m?js|css|json|svg|map|webmanifest)$/;
const cache = new Map(); // in-memory cache of compressed files, keyed by path+encoding

function resolveFile(urlPath) {
  for (const [prefix, target] of mounts) {
    if (!prefix.endsWith("/")) { if (urlPath === prefix) return target; continue; }
    if (urlPath.startsWith(prefix)) {
      const rel = decodeURIComponent(urlPath.slice(prefix.length));
      const full = path.normalize(path.join(target, rel));
      if (!full.startsWith(target)) return null; // no path traversal
      try {
        const st = fs.statSync(full);
        if (st.isDirectory()) {
          const idx = path.join(full, "index.html");
          if (fs.existsSync(idx)) return idx;
          continue;
        }
        return full;
      } catch { continue; }
    }
  }
  return null;
}

function send(req, res, file) {
  const ext = path.extname(file);
  const headers = {
    "Content-Type": types[ext] || "application/octet-stream",
    // HTML revalidates; everything else caches for a day (fast reloads on slow PCs).
    "Cache-Control": ext === ".html" ? "no-cache" : "public, max-age=86400",
  };
  if (file.endsWith("sw.js")) headers["Service-Worker-Allowed"] = "/";
  const ae = req.headers["accept-encoding"] || "";
  const enc = compressible.test(file) ? (ae.includes("br") ? "br" : ae.includes("gzip") ? "gzip" : null) : null;
  const mtime = fs.statSync(file).mtimeMs;
  const key = file + ":" + enc;
  let hit = cache.get(key);
  if (!hit || hit.mtime !== mtime) {
    let body = fs.readFileSync(file);
    if (enc === "br") body = zlib.brotliCompressSync(body, { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 9 } });
    else if (enc === "gzip") body = zlib.gzipSync(body, { level: 9 });
    hit = { body, mtime };
    cache.set(key, hit);
  }
  if (enc) { headers["Content-Encoding"] = enc; headers["Vary"] = "Accept-Encoding"; }
  headers["Content-Length"] = hit.body.length;
  res.writeHead(200, headers);
  res.end(req.method === "HEAD" ? undefined : hit.body);
}

const server = http.createServer((req, res) => {
  const urlPath = new URL(req.url, "http://x").pathname;
  try {
    const file = resolveFile(urlPath);
    if (file) return send(req, res, file);
  } catch {
    res.writeHead(400);
    return res.end();
  }
  // Unknown paths (e.g. a proxied page before the service worker is ready) go home.
  const notFound = path.join(here, "public/404.html");
  res.writeHead(404, { "Content-Type": "text/html; charset=utf-8" });
  res.end(fs.readFileSync(notFound));
});

server.on("upgrade", (req, socket, head) => {
  if (req.url.startsWith("/wisp/")) wisp.routeRequest(req, socket, head);
  else socket.end();
});

logging.set_level(logging.WARN);
// Local/private addresses stay blocked unless you opt in (only for testing on your own machine).
if (process.env.PALM_ALLOW_LOCAL === "1") {
  wisp.options.allow_loopback_ips = true;
  wisp.options.allow_private_ips = true;
}
const port = Number(process.env.PORT) || 8080;
server.listen(port, "0.0.0.0", () => console.log(`🌴 Palm is running at http://localhost:${port}`));

for (const sig of ["SIGINT", "SIGTERM"]) process.on(sig, () => { server.close(); process.exit(0); });
