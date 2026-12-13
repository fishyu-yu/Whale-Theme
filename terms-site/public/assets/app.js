(() => {
  "use strict";

  const root = document.documentElement;
  const t = (zh, hant, en) => root.lang === "en-GB" ? en : root.lang === "zh-Hant" ? hant : zh;
  const scheme = window.matchMedia("(prefers-color-scheme: dark)");
  const themeButton = document.querySelector("[data-theme-toggle]");
  const currentTheme = () => root.dataset.theme || (scheme.matches ? "dark" : "light");

  if (themeButton) {
    const labelTheme = () => {
      const current = currentTheme();
      themeButton.dataset.theme = current;
      const label = current === "dark" ? t("切换到浅色外观", "切換到淺色外觀", "Use light mode") : t("切换到深色外观", "切換到深色外觀", "Use dark mode");
      themeButton.setAttribute("aria-label", label);
      themeButton.title = label;
    };
    labelTheme();
    themeButton.hidden = false;
    themeButton.addEventListener("click", () => {
      const next = currentTheme() === "dark" ? "light" : "dark";
      root.dataset.theme = next;
      try { localStorage.setItem("wn-legal-theme", next); } catch { /* The current tab still switches. */ }
      labelTheme();
    });
    if (scheme.addEventListener) scheme.addEventListener("change", labelTheme);
    else if (scheme.addListener) scheme.addListener(labelTheme);
  }

  function focusSection(section) {
    // Keep native fragment navigation while moving keyboard focus to the destination.
    section.tabIndex = -1;
    section.focus({ preventScroll: true });
  }

  function enableOutline() {
    const outline = document.querySelector("[data-outline]");
    if (!outline) return;
    const header = document.querySelector(".site-header");
    const compact = window.matchMedia("(max-width: 60rem)");
    const rail = outline.closest(".toc");
    const back = document.querySelector(".back-top");
    const entries = [...outline.querySelectorAll("nav a[href^='#']")].map(link => ({
      link, section: document.getElementById(link.hash.slice(1)),
    })).filter(entry => entry.section);
    if (!entries.length) return;

    let active;
    let frame = 0;
    const setActive = entry => {
      if (entry === active) return;
      active?.link.removeAttribute("aria-current");
      entry.link.setAttribute("aria-current", "location");
      active = entry;
      if (!compact.matches && outline.open) {
        const bounds = rail.getBoundingClientRect();
        const item = entry.link.getBoundingClientRect();
        if (item.top < bounds.top) rail.scrollTop += item.top - bounds.top;
        if (item.bottom > bounds.bottom) rail.scrollTop += item.bottom - bounds.bottom;
      }
    };
    const syncLocation = () => {
      frame = 0;
      back.hidden = window.scrollY <= window.innerHeight;
      const edge = header.getBoundingClientRect().bottom + 48;
      let current = entries[0];
      for (const entry of entries) {
        if (entry.section.getBoundingClientRect().top > edge) break;
        current = entry;
      }
      // Several short closing sections can share the same maximum scroll position.
      if (window.scrollY + window.innerHeight >= root.scrollHeight - 1) {
        const target = entries.find(entry => entry.link.hash === location.hash);
        current = target && target.section.getBoundingClientRect().top >= header.getBoundingClientRect().bottom
          ? target : entries[entries.length - 1];
      }
      setActive(current);
    };
    const queueSync = () => {
      if (!frame) frame = requestAnimationFrame(syncLocation);
    };
    const syncLayout = () => {
      outline.open = !compact.matches;
      queueSync();
    };
    syncLayout();
    if (compact.addEventListener) compact.addEventListener("change", syncLayout);
    else if (compact.addListener) compact.addListener(syncLayout);
    window.addEventListener("scroll", queueSync, { passive: true });
    window.addEventListener("resize", queueSync);
    window.addEventListener("hashchange", queueSync);
    outline.addEventListener("toggle", queueSync);
    const updateLanguageLinks = () => {
      const target = entries.find(entry => entry.link.hash === location.hash);
      document.querySelectorAll(".languages a").forEach(a => { a.hash = target?.link.hash || ""; });
    };
    updateLanguageLinks();
    window.addEventListener("hashchange", updateLanguageLinks);

    const template = document.getElementById("copy-link");
    const status = document.querySelector(".copy-status");
    let clearStatus;
    for (const { section } of entries) {
      const heading = section.querySelector("h2");
      const button = template.content.firstElementChild.cloneNode(true);
      button.title = t("复制章节链接", "複製章節連結", "Copy section link");
      button.setAttribute("aria-label", `${button.title}: ${heading.textContent}`);
      button.addEventListener("click", async () => {
        const url = new URL(location.pathname, location.origin);
        url.hash = section.id;
        try {
          await navigator.clipboard.writeText(url.href);
          clearTimeout(clearStatus);
          status.textContent = t("已复制", "已複製", "Copied");
          clearStatus = setTimeout(() => { status.textContent = ""; }, 1800);
        } catch {
          // Clipboard access can be denied when the document is embedded in a panel.
          window.prompt(t("请手动复制章节链接", "請手動複製章節連結", "Copy the section link manually"), url.href);
        }
      });
      heading.append(button);
    }
    outline.querySelectorAll('a[href^="#"]').forEach(link => link.addEventListener("click", event => {
      if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      focusSection(document.getElementById(link.hash.slice(1)));
      if (compact.matches) outline.open = false;
      queueSync();
    }));
  }

  function enableSearch() {
    const dialog = document.querySelector(".search-dialog");
    const trigger = document.querySelector("[data-search-trigger]");
    if (!trigger || !dialog || typeof dialog.showModal !== "function") return;

    const input = dialog.querySelector("input");
    const list = dialog.querySelector(".search-results");
    const status = dialog.querySelector(".search-status");
    const shortcut = document.querySelector("[data-search-shortcut]");
    const onApple = /Mac|iP(?:hone|ad|od)/i.test(navigator.userAgentData?.platform || navigator.platform || "");
    if (shortcut) shortcut.textContent = onApple ? "⌘ K" : "Ctrl K";
    trigger.setAttribute("aria-keyshortcuts", onApple ? "Meta+K" : "Control+K");

    const sources = [...document.querySelectorAll('.site-nav a:not(.nav-sites)')]
      .map(link => ({ title: link.textContent.trim(), path: link.pathname }));
    const byPath = new Map();
    let pending = null;
    const limit = 8;
    const normalize = value => value.normalize("NFKC").toLocaleLowerCase().trim();

    function getSections(page, source) {
      return [...page.querySelectorAll(".doc-body section[id]")].flatMap(section => {
        const heading = section.querySelector("h2");
        if (!heading || !/^[a-z-]+$/.test(section.id)) return [];
        const number = heading.querySelector(".num")?.textContent || "";
        const title = heading.textContent.slice(number.length).trim();
        const text = [...section.querySelectorAll("p, li, th, td, .product-note")].map(part => part.textContent).join(" ");
        return [{ title, path: `${source.path}#${section.id}`, group: source.title, text }];
      });
    }

    async function readSource(source) {
      if (location.pathname === source.path) {
        const sections = getSections(document, source);
        if (sections.length) return sections;
      }
      const controller = new AbortController();
      const deadline = setTimeout(() => controller.abort(), 6000);
      try {
        const response = await fetch(source.path, { signal: controller.signal });
        if (!response.ok) throw new Error("Document unavailable");
        const page = new DOMParser().parseFromString(await response.text(), "text/html");
        const sections = getSections(page, source);
        if (!sections.length) throw new Error("Document has no sections");
        return sections;
      } finally {
        clearTimeout(deadline);
      }
    }

    function loadSections() {
      if (pending || byPath.size === sources.length) return;
      pending = Promise.all(sources.filter(source => !byPath.has(source.path)).map(async source => {
        try { byPath.set(source.path, await readSource(source)); } catch { /* Keep document links available and retry next time. */ }
      })).finally(() => {
        pending = null;
        if (dialog.open) render();
      });
    }

    function render() {
      const query = normalize(input.value);
      const words = query ? query.split(/\s+/) : [];
      const matches = !words.length ? sources : sources.flatMap(source => [source, ...(byPath.get(source.path) || [])])
        .map(entry => {
          const title = normalize(entry.title);
          const body = normalize(entry.text || "");
          const rank = words.reduce((sum, word) => {
            if (sum < 0) return sum;
            if (title === word) return sum + 10;
            if (title.includes(word)) return sum + 5;
            return body.includes(word) ? sum + 1 : -1;
          }, 0);
          return { entry, rank };
        })
        .filter(({rank}) => rank > 0)
        .sort((a, b) => b.rank - a.rank)
        .map(({entry}) => entry);
      const focusedPath = list.contains(document.activeElement) ? document.activeElement.getAttribute("href") : null;
      let focusAgain;
      const fragment = document.createDocumentFragment();
      matches.slice(0, limit).forEach(entry => {
        const row = document.createElement("li");
        const link = document.createElement("a");
        link.href = entry.path;
        link.textContent = entry.title;
        if (entry.group) {
          const group = document.createElement("span");
          group.className = "search-group";
          group.textContent = entry.group;
          link.append(group);
        }
        if (entry.path === focusedPath) focusAgain = link;
        row.append(link);
        fragment.append(row);
      });
      list.replaceChildren(fragment);
      if (focusedPath) (focusAgain || input).focus();
      const unavailable = !pending && byPath.size !== sources.length;
      const total = matches.length;
      if (!query) status.textContent = t("选择文件，或输入关键词搜索章节。", "選擇文件，或輸入關鍵詞搜尋章節。", "Choose a document or search by keyword.");
      else if (total > limit) status.textContent = t(`找到 ${total} 项，显示前 ${limit} 项。`, `找到 ${total} 項，顯示前 ${limit} 項。`, `Showing ${limit} of ${total} results.`);
      else if (pending) status.textContent = t("正在加载文档章节…", "正在載入文件章節…", "Loading sections…");
      else if (unavailable) status.textContent = t("部分章节暂不可搜索。", "部分章節暫時無法搜尋。", "Some sections are unavailable.");
      else if (total) status.textContent = t(`找到 ${total} 项。`, `找到 ${total} 項。`, `Results: ${total}`);
      else status.textContent = t("没有找到匹配的章节。试试其他关键词。", "找不到符合的章節。請嘗試其他關鍵詞。", "No matching sections. Try another keyword.");
    }

    function open() {
      if (dialog.open) { input.focus(); input.select(); return; }
      input.value = "";
      render();
      dialog.showModal();
      input.focus();
      loadSections();
    }

    trigger.hidden = false;
    trigger.addEventListener("click", open);
    dialog.querySelector(".search-close").addEventListener("click", () => dialog.close());
    dialog.addEventListener("click", event => { if (event.target === dialog) dialog.close(); });
    input.addEventListener("input", render);
    document.addEventListener("keydown", event => {
      if (event.defaultPrevented || event.isComposing || event.repeat || event.shiftKey || event.altKey ||
          !(onApple ? event.metaKey && !event.ctrlKey : event.ctrlKey && !event.metaKey) || event.key.toLowerCase() !== "k") return;
      event.preventDefault();
      open();
    });
    dialog.addEventListener("keydown", event => {
      if (event.isComposing || event.keyCode === 229 || event.ctrlKey || event.metaKey || event.altKey) return;
      const links = [...list.querySelectorAll("a")];
      const index = links.indexOf(document.activeElement);
      if (!links.length || (index < 0 && event.target !== input)) return;
      if (event.key === "ArrowDown" || event.key === "ArrowUp") {
        event.preventDefault();
        const next = event.key === "ArrowDown" ? (index + 1) % links.length : index < 0 ? links.length - 1 : index - 1;
        (links[next] || input).focus();
      } else if (event.key === "Enter" && event.target === input) {
        event.preventDefault();
        links[0].click();
      }
    });
    list.addEventListener("click", event => {
      const link = event.target.closest("a");
      if (!link || event.defaultPrevented || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      dialog.close();
      if (link.pathname === location.pathname && link.hash) {
        const section = document.getElementById(link.hash.slice(1));
        if (section) focusSection(section);
      }
    });
  }

  enableOutline();
  enableSearch();
  document.querySelectorAll("[data-print]").forEach(button => {
    button.hidden = false;
    button.addEventListener("click", () => window.print());
  });
  document.querySelectorAll("[data-current-year]").forEach(year => { year.textContent = String(new Date().getFullYear()); });
})();
