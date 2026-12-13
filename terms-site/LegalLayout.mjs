import { readFileSync } from "node:fs";
import { languages } from "./documents.mjs";

export const origin = "https://terms.shenzhenluluuniversity.tech";
const home = readFileSync(new URL("public/index.html", import.meta.url), "utf8");
const header = home.match(/<header class="site-header">[\s\S]*?<\/header>/)[0];
const footer = home.match(/<footer class="site-footer">[\s\S]*?<\/dialog>/)[0];
const icon = name => `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><use href="/assets/icons.svg?v=2.0.0#${name}"/></svg>`;

const englishChrome = {
  "法律中心首页": "Legal Centre home", "主要导航": "Main navigation", "用户服务协议": "User Service Agreement",
  "隐私政策": "Privacy Policy", "公平使用原则": "Fair Use Policy", "适用站点": "Sites",
  "搜索法律文件": "Search documents", "切换外观": "Change appearance", "保留所有权利": "All rights reserved",
  "页脚导航": "Footer navigation", "客户端下载": "Download the app", "搜索章节或关键词": "Search by section or keyword",
  "关闭搜索": "Close search", "匹配的文档与章节": "Matching documents and sections", "选择": "Select", "打开": "Open", "关闭": "Close",
};

function outline(content) {
  // Fail the build rather than silently omitting a section when the authoring format changes.
  const headings = [...content.matchAll(/<section class="section" id="([a-z-]+)">\s*<h2><span class="num">(\d+)<\/span>([^<]+)<\/h2>/g)];
  if (!headings.length || headings.length !== content.match(/<h2\b/g)?.length ||
      headings.length !== content.match(/<section\b/g)?.length) {
    throw new Error("Each legal section needs an id and a numbered h2");
  }
  return headings.map(([, id, number, title]) =>
    `<li><a href="#${id}"><span aria-hidden="true">${number}</span>${title}</a></li>`
  ).join("\n              ");
}

export function LegalLayout(doc, content) {
  const { slug, path, title, description, ogDescription, lede, dates, contact, next, lang, prefix, pdf } = doc;
  const t = (zh, en) => doc.isEnglish ? en : doc.localise(zh);
  const centre = t("法律中心", "Legal Centre");
  const crossLinks = html => html.replace(/href="\/(terms|privacy|fair-use)\//g, `href="${prefix}/$1/`);
  function chrome(html) {
    const local = crossLinks(html);
    if (!doc.isEnglish) return doc.localise(local);
    return local.replace(/[㐀-鿿]+/g, label => englishChrome[label] || label);
  }
  const navigation = chrome(header).replace(`href="${path}"`, `href="${path}" aria-current="page"`);
  const article = crossLinks(content).replace(/<a href="(\/[^"\s]*)"/g, `<a href="$1" data-print-url="${origin}$1"`);
  const variants = languages.map(locale => ({ ...locale, url: `${locale.prefix}/${slug}/` }));
  const alternates = variants.map(v => `<link rel="alternate" hreflang="${v.lang}" href="${origin}${v.url}">`).join("\n  ");
  const languageLinks = variants.map(v =>
    `<a href="${v.url}" hreflang="${v.lang}" lang="${v.lang}"${v.lang === lang ? ' aria-current="page"' : ""}>${v.label}</a>`
  ).join("\n            ");
  const time = date => `<time datetime="${date}">${date}</time>`;
  const meta = dates ? `<dl class="doc-meta">
          <div><dt>${t("版本", "Version")}</dt><dd>${dates.version}</dd></div>
          <div><dt>${t("生效日期", "Effective")}</dt><dd>${time(dates.effective)}</dd></div>
          <div><dt>${t("最后更新", "Last updated")}</dt><dd>${time(dates.updated)}</dd></div>
        </dl>` : "";
  const ribbon = dates ? `<div class="version-bar">
    <a href="/#versions"><span>${t("当前文档版本", "Current version")} ${dates.version}</span><span class="version-date">${doc.isEnglish ? `Effective ${time(dates.effective)}` : `${time(dates.effective)} 生效`}</span>${icon("chevron")}</a>
  </div>` : "";
  return `<!doctype html>
<html lang="${lang}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${title} · Whale Network ${centre}</title>
  <meta name="description" content="${description}">
  <meta name="theme-color" content="#ffffff" media="(prefers-color-scheme: light)">
  <meta name="theme-color" content="#0c0a09" media="(prefers-color-scheme: dark)">
  <link rel="canonical" href="${origin}${path}">
  ${alternates}
  <link rel="alternate" type="application/pdf" href="${origin}${pdf}">
  <link rel="icon" href="/assets/whale-logo.svg" type="image/svg+xml">
  <script src="/assets/theme.js?v=2.0.0"></script>
  <link rel="stylesheet" href="/assets/styles.css?v=2.1.0">
  <meta property="og:type" content="article">
  <meta property="og:site_name" content="Whale Network ${centre}">
  <meta property="og:title" content="${title} · Whale Network">
  <meta property="og:description" content="${ogDescription}">
  <meta property="og:url" content="${origin}${path}">
  <script src="/assets/app.js?v=2.1.0" defer></script>
</head>
<body class="document-page" id="top">
  <a class="skip-link" href="#main">${t("跳到正文", "Skip to content")}</a>
  ${ribbon}
  ${navigation}
  <main id="main" tabindex="-1">
    <div class="wrap doc-layout">
      <header class="doc-head">
        <nav class="breadcrumb" aria-label="${t("面包屑导航", "Breadcrumb")}">
          <a href="/">${centre}</a>${icon("chevron")}<span aria-current="page">${title}</span>
        </nav>
        <h1 id="doc-title">${title}</h1>
        <p class="lede">${lede}</p>
        ${meta}
        <div class="doc-actions">
          <nav class="languages" aria-label="${t("文档语言", "Document language")}">
            ${languageLinks}
          </nav>
          <a class="download" href="${pdf}" download>${icon("file")}${t("下载 PDF", "Download PDF")}</a>
        </div>
      </header>
      <aside class="toc" aria-label="${t("本页目录", "Contents")}">
        <details data-outline>
          <summary>${icon("list")}${t("本页目录", "Contents")}${icon("down")}</summary>
          <nav aria-label="${t("章节跳转", "Jump to a section")}">
            <ol>
              ${outline(content)}
            </ol>
          </nav>
          <div class="toc-tools">
            <a href="#${contact}">${icon("info")}${t("联系方式", "Contact us")}</a>
            <button type="button" data-print hidden>${icon("print")}${t("打印或另存 PDF", "Print or save as PDF")}</button>
          </div>
        </details>
      </aside>
      <article class="doc-body" aria-labelledby="doc-title">
${article}
        <nav class="doc-next" aria-label="${t("接下来阅读", "Read next")}">
          <a href="${next.path}"><span>${t("另一份法律文件", "Read next")}</span><strong>${next.title} ${icon("arrow")}</strong></a>
        </nav>
      </article>
    </div>
    <a class="back-top" href="#top" aria-label="${t("回到顶部", "Back to top")}" title="${t("回到顶部", "Back to top")}" hidden>${icon("up")}</a>
    <div class="copy-status" role="status"></div>
    <template id="copy-link">
      <button type="button" class="copy-link"><svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="m10 14 4-4m-6 1-2 2a4 4 0 0 0 6 6l3-3a4 4 0 0 0 0-6m1 3 2-2a4 4 0 0 0-6-6L9 8a4 4 0 0 0 0 6"/></svg></button>
    </template>
  </main>
  ${chrome(footer)}
</body>
</html>
`;
}
