import "./build.mjs";
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(fileURLToPath(new URL("./public", import.meta.url)));
const PORT = Number(process.env.PORT || 5190);

const TYPES = {
  ".pdf": "application/pdf",
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".webp": "image/webp",
  ".ico": "image/x-icon",
  ".txt": "text/plain; charset=utf-8",
  ".xml": "application/xml; charset=utf-8",
  ".json": "application/json; charset=utf-8",
};

const REDIRECTS = new Map([
  ["/tos", "/terms/"],
  ["/tos/", "/terms/"],
  ["/terms", "/terms/"],
  ["/privacy", "/privacy/"],
  ["/privacy-policy", "/privacy/"],
]);

const SECURITY = {
  "Content-Security-Policy":
    "default-src 'self'; base-uri 'self'; form-action 'none'; frame-ancestors 'self' https://whalenet.asia https://*.whalenet.asia https://l333.net https://*.l333.net; img-src 'self' data:; style-src 'self'; script-src 'self' https://static.cloudflareinsights.com; font-src 'self'; connect-src 'self' https://cloudflareinsights.com; object-src 'none'",
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "Cache-Control": "no-store",
};

function safePath(urlPath) {
  let decoded;
  try {
    decoded = decodeURIComponent(urlPath.split("?")[0]);
  } catch {
    return null;
  }
  const target = resolve(join(ROOT, decoded));
  if (target !== ROOT && !target.startsWith(ROOT + sep)) return null;
  return target;
}

async function send(res, status, filePath, extraHeaders = {}) {
  try {
    const body = await readFile(filePath);
    res.writeHead(status, {
      ...SECURITY,
      "Content-Type": TYPES[extname(filePath).toLowerCase()] || "application/octet-stream",
      ...extraHeaders,
    });
    res.end(body);
  } catch {
    const notFound = await readFile(join(ROOT, "404.html")).catch(() => Buffer.from("Not found"));
    res.writeHead(404, { ...SECURITY, "Content-Type": "text/html; charset=utf-8" });
    res.end(notFound);
  }
}

const server = createServer(async (req, res) => {
  const url = req.url || "/";
  const pathname = url.split("?")[0];

  if (REDIRECTS.has(pathname)) {
    res.writeHead(301, { Location: REDIRECTS.get(pathname), ...SECURITY });
    res.end();
    return;
  }

  const target = safePath(pathname);
  if (!target) {
    res.writeHead(400, { ...SECURITY, "Content-Type": "text/plain; charset=utf-8" });
    res.end("Bad request");
    return;
  }

  const candidates = pathname.endsWith("/")
    ? [join(target, "index.html")]
    : [target, `${target}.html`, join(target, "index.html")];

  for (const candidate of candidates) {
    try {
      const body = await readFile(candidate);
      res.writeHead(200, {
        ...SECURITY,
        "Content-Type": TYPES[extname(candidate).toLowerCase()] || "application/octet-stream",
      });
      res.end(body);
      return;
    } catch {
      /* try the next candidate */
    }
  }

  await send(res, 404, join(ROOT, "404.html"));
});

server.listen(PORT, "127.0.0.1", () => {
  console.log(`Whale Network legal site: http://127.0.0.1:${PORT}`);
});
