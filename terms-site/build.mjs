import { mkdirSync, writeFileSync } from "node:fs";
import { documents } from "./documents.mjs";
import { LegalLayout, origin } from "./LegalLayout.mjs";
import { writeDownloads } from "./pdf.mjs";

const pages = new Map();
for (const { content, ...doc } of documents()) {
  const html = LegalLayout(doc, content);
  const output = new URL(`public${doc.path}`, import.meta.url);
  mkdirSync(output, { recursive: true });
  writeFileSync(new URL("index.html", output), html);
  pages.set(doc.path, { html, pdf: doc.pdf });
}
await writeDownloads(pages, origin);
