import "./build.mjs";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const publicRoot = new URL("public/", import.meta.url);
const origin = "https://terms.shenzhenluluuniversity.tech";
const read = file => readFileSync(new URL(file, publicRoot), "utf8");
const pages = {
  "/": read("index.html"),
  "/404.html": read("404.html"),
};
const outlines = {
  "/terms/": "definitions acceptance accounts kyc subscription billing refunds aup ip third-party availability liability termination law notices general",
  "/privacy/": "scope data purposes sharing transfers retention security rights cookies minors third-party changes contact",
};
const sections = {};
outlines["/fair-use/"] = "personal-use limits shared-capacity restrictions contact";
for (const prefix of ["", "/zh-hant", "/en-gb"]) {
  for (const [path, expected] of Object.entries(outlines)) {
    sections[prefix + path] = expected;
    pages[prefix + path] = read((prefix + path).slice(1) + "index.html");
  }
}
const ids = html => [...html.matchAll(/\sid="([^"]+)"/g)].map(match => match[1]);

for (const [path, html] of Object.entries(pages)) {
  test(`${path} has complete HTML and valid internal links`, () => {
    const pageIds = ids(html);
    assert.equal(new Set(pageIds).size, pageIds.length, "unique IDs");
    assert.equal((html.match(/<h1\b/g) || []).length, 1);
    assert.match(html, /<main id="main"[^>]*>/);
    assert.match(html, /href="#main"/);
    assert.doesNotMatch(html, /<script\b[^>]*>[^<\s]|\s(?:style|on\w+)="/i, "no inline code under CSP");
    if (path === "/404.html") assert.match(html, /<meta name="robots" content="noindex">/);
    else assert.ok(html.includes(`<link rel="canonical" href="${origin}${path}">`));

    for (const [, target] of html.matchAll(/(?:href|src)="(\/(?!\/)[^"]*|#[^"]+)"/g)) {
      const url = new URL(target, origin + path);
      if (Object.hasOwn(pages, url.pathname)) {
        if (url.hash) assert.ok(ids(pages[url.pathname]).includes(url.hash.slice(1)), `${target} must link to an existing ID`);
      } else if (url.pathname.startsWith("/pdf/")) {
        const pdf = readFileSync(new URL(url.pathname.slice(1), publicRoot));
        assert.equal(pdf.subarray(0, 5).toString(), "%PDF-");
        assert.ok(pdf.length > 10000 && pdf.subarray(-20).toString().includes("%%EOF"));
      } else {
        const asset = read(url.pathname.slice(1));
        assert.ok(asset.length > 0, `${target} must exist`);
        if (url.hash) assert.ok(ids(asset).includes(url.hash.slice(1)), `${target} must link to an existing SVG symbol`);
      }
    }
  });
}

for (const [path, expected] of Object.entries(sections)) {
  test(`${path} keeps its direct section links and matches the outline`, () => {
    const html = pages[path];
    const names = [...html.matchAll(/<section class="section" id="([^"]+)"/g)].map(match => match[1]);
    const toc = html.match(/<details data-outline>[\s\S]*?<nav aria-label="[^"]+">([\s\S]+?)<\/nav>/)?.[1] || "";
    const outline = [...toc.matchAll(/href="#([^"]+)"/g)].map(match => match[1]);
    assert.deepEqual(names, expected.split(" "));
    assert.deepEqual(outline, names);
    const lang = path.startsWith("/en-gb/") ? "en-GB" : path.startsWith("/zh-hant/") ? "zh-Hant" : "zh-CN";
    assert.ok(html.includes(`<html lang="${lang}">`));
    assert.equal((html.match(/rel="alternate" hreflang=/g) || []).length, 3);
    assert.ok(html.includes(`href="/pdf/Whale-Network-${path.split("/").at(-2)}-${lang}.pdf" download`));
    assert.doesNotMatch(html, /noindex/);
    if (!path.endsWith("/fair-use/")) {
      assert.match(html, /<time datetime="2026-11-14">/);
      assert.equal((html.match(/class="product-note"/g) || []).length, 2);
    } else assert.doesNotMatch(html, /class="doc-meta"/);
    const original = pages[path.replace(/^\/(en-gb|zh-hant)/, "")];
    const structure = page => [...page.matchAll(/<(h2|li|th|td|p|strong|table|tr|code|ul)\b/g)].map(m => m[1]);
    assert.deepEqual(structure(html), structure(original));
    const links = page => [...page.matchAll(/<a href="(https?:[^"\s]+)"/g)].map(m => m[1]);
    assert.deepEqual(links(html), links(original));
    const numbers = page => [...page.match(/<article\b[\s\S]*?<\/article>/)[0].replace(/<[^>]+>/g, "").matchAll(/\d+(?:\.\d+)?/g)].map(m => m[0]);
    assert.deepEqual(numbers(html), numbers(original), "clause numbers, amounts and time limits");
    assert.ok(html.includes("鲸鱼网络科技(香港)有限公司"));
    if (lang === "zh-Hant") assert.doesNotMatch(html, /麵板/);
  });
}

test("the landing page exposes both direct links and the established sites anchor", () => {
  const home = pages["/"];
  const actions = home.match(/<div class="hero-actions">([\s\S]+?)<\/div>/)?.[1] || "";
  assert.match(actions, /href="\/terms\/"/);
  assert.match(actions, /href="\/privacy\/"/);
  assert.ok(ids(home).includes("sites"));
});

test("Cloudflare redirects keep all compatibility aliases", () => {
  const redirect = read("_redirects").split(/\r?\n/).filter(line => line && !line.startsWith("#"));
  assert.deepEqual(Object.fromEntries(redirect.map(line => {
    const [from, to, status] = line.split(/\s+/);
    assert.equal(status, "301");
    return [from, to];
  })), {
    "/tos": "/terms/", "/tos/": "/terms/", "/terms": "/terms/",
    "/privacy": "/privacy/", "/privacy-policy": "/privacy/",
  });
});

test("all pages request the current version of each resource", () => {
  for (const [path, html] of Object.entries(pages)) {
    const reader = "2.1.0";
    for (const [name, rev] of Object.entries({ "styles.css": reader, "app.js": reader, "theme.js": "2.0.0", "icons.svg": "2.0.0" })) {
      assert.ok(html.includes(`/assets/${name}?v=${rev}`), `${path}: ${name}`);
    }
  }
  assert.ok(read("assets/styles.css").includes("/assets/grid.svg?v=2.0.0"));
});

const originalText = {
  "/privacy/": "9d1692aa31948b75b8e196a5bd6ef186230bc46196fd1f5b4d651786cef3570c",
  "/terms/": "2d5da54d35626b791e3a1c81422b9f14d92ae0ca13641028fb0718e0e6d359f5",
};
for (const [path, digest] of Object.entries(originalText)) {
  test(`${path} preserves the published 1.0 text and heading labels`, () => {
    const html = pages[path];
    const head = html.match(/<header class="doc-head">([\s\S]*?)<\/header>/)[1];
    const body = html.match(/<article\b[^>]*>([\s\S]*?)<nav class="doc-next"/)[1];
    const text = [...(head + body).matchAll(/<(h1|h2|dt|dd|p|li|th|td)\b[^>]*>([\s\S]*?)<\/\1>/g)]
      .map(([, , inner]) => inner.replace(/<[^>]+>/g, "")).join("\n");
    assert.equal(createHash("sha256").update(text).digest("hex"), digest);
    const headings = [...body.matchAll(/<h2>(.*?)<\/h2>/g)].map(m => m[1].replace(/<[^>]+>/g, ""));
    const entries = [...html.matchAll(/<li><a href="#[^"]+">(.*?)<\/a><\/li>/g)].map(m => m[1].replace(/<[^>]+>/g, ""));
    assert.deepEqual(entries, headings);
    const siteLinks = ["https://www.whalenet.asia", "https://www.l333.net"];
    const originalBody = body.replace(/<aside class="product-note">[\s\S]*?<\/aside>/g, "");
    const links = [...originalBody.matchAll(/<a href="([^"]+)"/g)].map(m => m[1]);
    assert.deepEqual(links, path === "/privacy/"
      ? ["/terms/", ...siteLinks, "https://didit.me/terms/privacy-policy/", "https://stripe.com/privacy", "https://www.paypal.com/privacy", ...siteLinks]
      : ["/privacy/", ...siteLinks, "/privacy/", "/privacy/", ...siteLinks]);
    assert.doesNotMatch(html, /noindex/);
  });
}
