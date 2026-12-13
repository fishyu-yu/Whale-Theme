import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const publicRoot = new URL("public/", import.meta.url);
const origin = "https://terms.shenzhenluluuniversity.tech";
const read = file => readFileSync(new URL(file, publicRoot), "utf8");
const pages = {
  "/": read("index.html"),
  "/terms/": read("terms/index.html"),
  "/privacy/": read("privacy/index.html"),
  "/404.html": read("404.html"),
};
const sections = {
  "/terms/": "definitions acceptance accounts kyc subscription billing refunds aup ip third-party availability liability termination law notices general",
  "/privacy/": "scope data purposes sharing transfers retention security rights cookies minors third-party changes contact",
};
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
    const toc = html.match(/<nav aria-label="章节跳转">([\s\S]+?)<\/nav>/)?.[1] || "";
    const outline = [...toc.matchAll(/href="#([^"]+)"/g)].map(match => match[1]);
    assert.deepEqual(names, expected.split(" "));
    assert.deepEqual(outline, names);
    assert.match(html, /<time datetime="\d{4}-\d{2}-\d{2}">/);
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

test("every page references the same versioned local styles, scripts and symbols", () => {
  const revisions = new Set();
  for (const html of Object.values(pages)) {
    for (const name of ["styles.css", "theme.js", "app.js", "icons.svg"]) {
      const url = [...html.matchAll(/(?:href|src)="(\/assets\/[^"]+)"/g)].map(match => new URL(match[1], origin));
      const resource = url.find(asset => asset.pathname === `/assets/${name}`);
      const rev = resource?.searchParams.get("v");
      assert.match(rev || "", /^\d+\.\d+\.\d+$/);
      revisions.add(rev);
    }
  }
  assert.equal(revisions.size, 1);
  const [rev] = revisions;
  assert.ok(read("assets/styles.css").includes(`/assets/grid.svg?v=${rev}`));
});
