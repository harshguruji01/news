/* GuruNEWS Static Client Engine */
(function () {
  "use strict";

  const THEME_KEY = "gurunews-theme";
  const API_BASE_KEY = "gurunews-api-base";
  const RECENT_SEARCH_KEY = "gurunews-recent-searches";

  function getApiBase() {
    const saved = localStorage.getItem(API_BASE_KEY);
    if (saved) return saved.replace(/\/+$/, "");
    if (window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1") {
      return "";
    }
    return "https://news.webguruji.online";
  }

  function applyTheme(theme) {
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem(THEME_KEY, theme);
    const btn = document.getElementById("theme-toggle-btn");
    if (btn) {
      btn.setAttribute("aria-label", theme === "dark" ? "Switch to light mode" : "Switch to dark mode");
      btn.textContent = theme === "dark" ? "☀" : "☾";
    }
  }

  function initTheme() {
    const saved = localStorage.getItem(THEME_KEY);
    const prefersDark = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
    applyTheme(saved === "dark" || saved === "light" ? saved : prefersDark ? "dark" : "light");

    const btn = document.getElementById("theme-toggle-btn");
    if (btn) {
      btn.addEventListener("click", function () {
        const current = document.documentElement.getAttribute("data-theme") || "light";
        applyTheme(current === "dark" ? "light" : "dark");
      });
    }
  }

  function initHeader() {
    const clock = document.getElementById("live-datetime");
    if (clock) {
      const update = () => {
        clock.textContent = new Date().toLocaleString("en-IN", {
          weekday: "short",
          day: "numeric",
          month: "short",
          year: "numeric",
          hour: "2-digit",
          minute: "2-digit",
        });
      };
      update();
      setInterval(update, 30000);
    }

    const menuBtn = document.getElementById("mobile-menu-btn");
    const drawer = document.getElementById("mobile-drawer");
    if (menuBtn && drawer) {
      menuBtn.addEventListener("click", function () {
        const open = drawer.classList.toggle("open");
        menuBtn.setAttribute("aria-expanded", String(open));
      });
    }

    const searchBtn = document.getElementById("search-toggle-btn");
    const searchDrawer = document.getElementById("search-drawer");
    if (searchBtn && searchDrawer) {
      searchBtn.addEventListener("click", function () {
        searchDrawer.classList.toggle("open");
      });
    }

    const headerSearchForm = document.getElementById("header-search-form");
    if (headerSearchForm) {
      headerSearchForm.addEventListener("submit", function (e) {
        e.preventDefault();
        const input = document.getElementById("header-search-input");
        const q = input ? input.value.trim() : "";
        if (q) {
          window.location.href = "search.html?q=" + encodeURIComponent(q);
        }
      });
    }

    const backTop = document.getElementById("back-to-top");
    if (backTop) {
      window.addEventListener("scroll", function () {
        backTop.classList.toggle("visible", window.scrollY > 400);
      }, { passive: true });
      backTop.addEventListener("click", function () {
        window.scrollTo({ top: 0, behavior: "smooth" });
      });
    }
  }

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function formatDate(iso) {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return "";
    return d.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
  }

  function renderCard(article) {
    const sectionLabel = article.primary_section === "national" ? "National" : "International";
    const imgHtml = article.image_url
      ? `<a href="article.html?slug=${encodeURIComponent(article.slug)}"><img class="card-img" loading="lazy" src="${escapeHtml(article.image_url)}" alt="${escapeHtml(article.image_alt || article.title)}"></a>`
      : `<a href="article.html?slug=${encodeURIComponent(article.slug)}" class="card-placeholder">GuruNEWS • ${sectionLabel}</a>`;

    return `
      <article class="card">
        ${imgHtml}
        <div class="card-body">
          <div>
            <div class="card-meta">
              <span class="badge-section">${sectionLabel}</span>
              ${article.category_name ? `<span>${escapeHtml(article.category_name)}</span>` : ""}
              ${article.country && article.primary_section === "international" ? `<span>• ${escapeHtml(article.country)}</span>` : ""}
            </div>
            <h3 class="card-title"><a href="article.html?slug=${encodeURIComponent(article.slug)}">${escapeHtml(article.title)}</a></h3>
            <p class="card-summary">${escapeHtml(article.summary)}</p>
          </div>
          <div class="card-footer">
            <span>${escapeHtml(article.source_name)}</span>
            <time datetime="${escapeHtml(article.published_at)}">${formatDate(article.published_at)}</time>
          </div>
        </div>
      </article>
    `;
  }

  function renderCompact(article) {
    const sectionLabel = article.primary_section === "national" ? "National" : "International";
    return `
      <article class="compact-item">
        <div class="card-meta">
          <span style="color: var(--accent-primary)">${escapeHtml(article.category_name || sectionLabel)}</span>
          <span>• ${escapeHtml(article.source_name)}</span>
        </div>
        <h3 class="card-title" style="font-size:1rem;margin:0.35rem 0;">
          <a href="article.html?slug=${encodeURIComponent(article.slug)}">${escapeHtml(article.title)}</a>
        </h3>
        <time style="font-size:0.75rem;color:var(--text-muted)">${formatDate(article.published_at)}</time>
      </article>
    `;
  }

  async function fetchArticles(params) {
    const qs = new URLSearchParams(params);
    const url = `${getApiBase()}/api/articles?${qs.toString()}`;
    const res = await fetch(url);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  }

  function renderUnconfiguredNotice(container, message) {
    container.innerHTML = `
      <div class="panel" style="text-align:center;padding:2.5rem;">
        <h2 class="font-editorial" style="margin:0 0 0.5rem;">${escapeHtml(message)}</h2>
        <p style="color:var(--text-secondary);font-size:0.9rem;max-width:40rem;margin:0 auto 1rem;">
          GuruNEWS never fabricates news headlines. Connect your GuruNEWS Node.js backend URL (<code>/api/articles</code>) to load live National and International news.
        </p>
        <div style="display:flex;justify-content:center;gap:0.5rem;flex-wrap:wrap;max-width:30rem;margin:0 auto;">
          <input id="api-base-input" class="input" type="url" placeholder="https://news.webguruji.online" value="${escapeHtml(localStorage.getItem(API_BASE_KEY) || "https://news.webguruji.online")}" style="flex:1;min-width:200px;">
          <button id="api-base-save" class="btn btn-primary" type="button">Connect API</button>
        </div>
      </div>
    `;
    const saveBtn = document.getElementById("api-base-save");
    if (saveBtn) {
      saveBtn.addEventListener("click", function () {
        const val = document.getElementById("api-base-input").value.trim();
        if (val) {
          localStorage.setItem(API_BASE_KEY, val);
          window.location.reload();
        }
      });
    }
  }

  async function initHomePage() {
    const root = document.getElementById("home-feed-root");
    if (!root) return;
    try {
      const [latestRes, nationalRes, intlRes, trendingRes] = await Promise.all([
        fetchArticles({ sort: "latest", limit: "6" }),
        fetchArticles({ section: "national", limit: "6" }),
        fetchArticles({ section: "international", limit: "6" }),
        fetchArticles({ sort: "trending", limit: "5" }),
      ]);

      if (!latestRes.articles || latestRes.articles.length === 0) {
        renderUnconfiguredNotice(root, "No published articles available yet");
        return;
      }

      const heroEl = document.getElementById("home-hero");
      const natEl = document.getElementById("home-national");
      const intlEl = document.getElementById("home-international");
      const trendEl = document.getElementById("home-trending");
      const latEl = document.getElementById("home-latest");

      if (heroEl) {
        const lead = latestRes.articles[0];
        const support = latestRes.articles.slice(1, 4);
        heroEl.innerHTML = `
          <div>${renderCard(lead)}</div>
          <div style="display:flex;flex-direction:column;gap:1rem;">
            ${support.map(renderCompact).join("")}
          </div>
        `;
      }
      if (natEl) natEl.innerHTML = nationalRes.articles.map(renderCard).join("") || `<p style="color:var(--text-muted)">No National stories yet.</p>`;
      if (intlEl) intlEl.innerHTML = intlRes.articles.map(renderCard).join("") || `<p style="color:var(--text-muted)">No International stories yet.</p>`;
      if (trendEl) trendEl.innerHTML = trendingRes.articles.map(renderCompact).join("");
      if (latEl) latEl.innerHTML = latestRes.articles.map(renderCompact).join("");
    } catch {
      renderUnconfiguredNotice(root, "Connect GuruNEWS Backend API");
    }
  }

  async function initListingPage() {
    const container = document.getElementById("listing-grid");
    if (!container) return;

    const section = container.dataset.section || "";
    const defaultSort = container.dataset.sort || "latest";
    const urlParams = new URLSearchParams(window.location.search);
    let page = Number.parseInt(urlParams.get("page") || "1", 10) || 1;

    const qInput = document.getElementById("filter-q");
    const catSelect = document.getElementById("filter-category");
    const sortSelect = document.getElementById("filter-sort");
    const loadMoreBtn = document.getElementById("load-more-btn");

    if (qInput && urlParams.get("q")) qInput.value = urlParams.get("q");
    if (catSelect && urlParams.get("category")) catSelect.value = urlParams.get("category");
    if (sortSelect) sortSelect.value = urlParams.get("sort") || defaultSort;

    async function load(append) {
      try {
        const params = {
          page: String(page),
          limit: "12",
          sort: sortSelect ? sortSelect.value : defaultSort,
        };
        if (section) params.section = section;
        if (qInput && qInput.value.trim()) params.q = qInput.value.trim();
        if (catSelect && catSelect.value) params.category = catSelect.value;

        const data = await fetchArticles(params);
        if (!append) container.innerHTML = "";
        if (data.articles.length === 0 && !append) {
          renderUnconfiguredNotice(container, "No published stories match this view");
        } else {
          container.insertAdjacentHTML("beforeend", data.articles.map(renderCard).join(""));
        }
        if (loadMoreBtn) {
          loadMoreBtn.style.display = data.page < data.totalPages ? "inline-flex" : "none";
        }
      } catch {
        if (!append) renderUnconfiguredNotice(container, "Connect GuruNEWS Backend API");
      }
    }

    const form = document.getElementById("listing-filter-form");
    if (form) {
      form.addEventListener("submit", function (e) {
        e.preventDefault();
        page = 1;
        load(false);
      });
    }
    if (catSelect) catSelect.addEventListener("change", () => { page = 1; load(false); });
    if (sortSelect) sortSelect.addEventListener("change", () => { page = 1; load(false); });
    if (loadMoreBtn) {
      loadMoreBtn.addEventListener("click", () => {
        page += 1;
        load(true);
      });
    }

    load(false);
  }

  async function initSearchPage() {
    const resultsEl = document.getElementById("search-results");
    if (!resultsEl) return;

    const params = new URLSearchParams(window.location.search);
    const qInput = document.getElementById("search-q");
    const secSelect = document.getElementById("search-section");
    const recentEl = document.getElementById("recent-searches");

    const q = params.get("q") || "";
    if (qInput) qInput.value = q;
    if (secSelect && params.get("section")) secSelect.value = params.get("section");

    if (q) {
      const prev = JSON.parse(localStorage.getItem(RECENT_SEARCH_KEY) || "[]");
      const next = [q, ...prev.filter((item) => item.toLowerCase() !== q.toLowerCase())].slice(0, 6);
      localStorage.setItem(RECENT_SEARCH_KEY, JSON.stringify(next));
    }

    if (recentEl) {
      const recent = JSON.parse(localStorage.getItem(RECENT_SEARCH_KEY) || "[]");
      recentEl.innerHTML = recent
        .map((term) => `<a class="pill" href="search.html?q=${encodeURIComponent(term)}">${escapeHtml(term)}</a>`)
        .join("");
    }

    const form = document.getElementById("search-page-form");
    if (form) {
      form.addEventListener("submit", function (e) {
        e.preventDefault();
        const next = new URLSearchParams();
        if (qInput && qInput.value.trim()) next.set("q", qInput.value.trim());
        if (secSelect && secSelect.value) next.set("section", secSelect.value);
        window.location.href = `search.html?${next.toString()}`;
      });
    }

    try {
      const apiParams = { limit: "15" };
      if (q) apiParams.q = q;
      if (secSelect && secSelect.value) apiParams.section = secSelect.value;
      const data = await fetchArticles(apiParams);
      if (data.articles.length === 0) {
        resultsEl.innerHTML = `<div class="panel"><h2 class="font-editorial">No matching articles</h2><p style="color:var(--text-secondary)">Try another keyword or clear filters.</p></div>`;
      } else {
        resultsEl.innerHTML = `<div class="grid-cards">${data.articles.map(renderCard).join("")}</div>`;
      }
    } catch {
      renderUnconfiguredNotice(resultsEl, "Connect GuruNEWS Backend API to Search");
    }
  }

  async function initArticlePage() {
    const root = document.getElementById("article-root");
    if (!root) return;
    const slug = new URLSearchParams(window.location.search).get("slug") || "";
    if (!slug) {
      root.innerHTML = `<div class="panel"><h1>No article specified</h1><p><a href="index.html">Return to Home</a></p></div>`;
      return;
    }

    try {
      const data = await fetchArticles({ q: slug.replace(/-/g, " "), limit: "1" });
      const article = data.articles && data.articles[0];
      if (!article) {
        root.innerHTML = `<div class="panel"><h1>Article not found</h1><p><a href="index.html">Return to Home</a></p></div>`;
        return;
      }

      document.title = `${article.title} | GuruNEWS`;
      const shareUrl = window.location.href;

      root.innerHTML = `
        <article class="article-prose">
          <div class="card-meta" style="margin-bottom:1rem;">
            <span class="badge-section">${article.primary_section === "national" ? "National" : "International"}</span>
            ${article.category_name ? `<span>${escapeHtml(article.category_name)}</span>` : ""}
          </div>
          <h1 class="font-editorial" style="font-size:2.25rem;line-height:1.2;margin:0 0 1rem;">${escapeHtml(article.title)}</h1>
          <p style="font-size:1.125rem;color:var(--text-secondary);margin-bottom:1.25rem;">${escapeHtml(article.summary)}</p>
          <div style="border-top:1px solid var(--border-color);border-bottom:1px solid var(--border-color);padding:0.875rem 0;margin-bottom:1.5rem;font-size:0.85rem;">
            <strong>Originally reported by ${escapeHtml(article.source_name)}</strong>
            ${article.author ? ` • By ${escapeHtml(article.author)}` : ""}
            <div style="color:var(--text-muted);margin-top:0.25rem;">Published: ${formatDate(article.published_at)}</div>
            <div style="display:flex;gap:0.5rem;flex-wrap:wrap;margin-top:0.75rem;">
              <button id="copy-link-btn" class="btn" type="button">Copy Link</button>
              <a class="btn" target="_blank" rel="noopener noreferrer" href="https://wa.me/?text=${encodeURIComponent(article.title + " " + shareUrl)}">WhatsApp</a>
              <a class="btn" target="_blank" rel="noopener noreferrer" href="https://twitter.com/intent/tweet?text=${encodeURIComponent(article.title)}&url=${encodeURIComponent(shareUrl)}">X / Twitter</a>
            </div>
          </div>
          ${article.image_url ? `<img src="${escapeHtml(article.image_url)}" alt="${escapeHtml(article.image_alt || article.title)}" style="width:100%;max-height:460px;object-fit:cover;border-radius:0.75rem;margin-bottom:1.5rem;">` : ""}
          <p>${escapeHtml(article.summary)}</p>
          <div class="panel" style="margin-top:2rem;">
            <p style="margin:0 0 0.75rem;font-weight:600;">Source Attribution: Originally reported by ${escapeHtml(article.source_name)}</p>
            <a class="btn btn-primary" href="${escapeHtml(article.original_url)}" target="_blank" rel="noopener noreferrer nofollow">Read Full Original Report</a>
          </div>
        </article>
      `;

      const copyBtn = document.getElementById("copy-link-btn");
      if (copyBtn) {
        copyBtn.addEventListener("click", async function () {
          await navigator.clipboard.writeText(shareUrl);
          copyBtn.textContent = "Copied!";
        });
      }
    } catch {
      renderUnconfiguredNotice(root, "Connect GuruNEWS Backend API to Read Article");
    }
  }

  document.addEventListener("DOMContentLoaded", function () {
    initTheme();
    initHeader();
    initHomePage();
    initListingPage();
    initSearchPage();
    initArticlePage();
  });
})();
