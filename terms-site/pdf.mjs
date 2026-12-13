import { mkdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright-core";

export async function writeDownloads(pages, origin) {
  const root = new URL("public/", import.meta.url);
  mkdirSync(new URL("pdf/", root), { recursive: true });
  const browser = await chromium.launch(process.env.CHROME_PATH
    ? { executablePath: process.env.CHROME_PATH } : { channel: "chrome" });
  try {
    const page = await browser.newPage({ javaScriptEnabled: false });
    const css = readFileSync(new URL("assets/styles.css", root), "utf8");
    // Intercept locally so PDF annotations use production URLs even before publication.
    await page.route("**/*", route => {
      const url = new URL(route.request().url());
      if (url.origin !== origin) return route.abort();
      if (url.pathname === "/assets/styles.css") return route.fulfill({ contentType: "text/css", body: css });
      const doc = pages.get(url.pathname);
      if (doc) return route.fulfill({ contentType: "text/html; charset=utf-8", body: doc.html });
      return route.abort();
    });
    await page.emulateMedia({ media: "print" });
    for (const [path, { pdf, html }] of pages) {
      await page.goto(origin + path);
      const count = await page.locator("article h2").count();
      if (count !== html.match(/<section class="section"/g).length || await page.locator(".site-header").isVisible()) {
        throw new Error(`Print layout incomplete: ${path}`);
      }
      await page.pdf({
        path: fileURLToPath(new URL(pdf.slice(1), root)), format: "A4", tagged: true, outline: true,
        displayHeaderFooter: true, headerTemplate: "<span></span>",
        footerTemplate: `<div style="width:100%; padding:0 16mm; display:flex; justify-content:space-between; font:9px sans-serif; color:black"><span>Whale Network · ${path}</span><span><span class="pageNumber"></span> / <span class="totalPages"></span></span></div>`,
        margin: { top: "16mm", right: "16mm", bottom: "19mm", left: "16mm" },
      });
    }
  } finally {
    await browser.close();
  }
}
