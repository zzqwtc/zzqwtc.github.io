const escapeHtml = (value) =>
  String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");

const assetPath = (value, fallback = "") => {
  const path = String(value || fallback || "").trim();
  if (!path) return "";
  if (/^(https?:|data:|blob:)/i.test(path)) return path;

  let normalized = path.replace(/^\/+/, "");
  if (normalized.startsWith("profile/")) {
    normalized = normalized.slice("profile/".length);
  }
  return normalized;
};

const asArray = (value) => {
  if (Array.isArray(value)) return value;
  if (value !== undefined && value !== null && value !== "") return [value];
  return [];
};

const getJson = async (path, fallback) => {
  try {
    const response = await fetch(path);
    if (!response.ok) throw new Error(`Unable to load ${path}`);
    return response.json();
  } catch (error) {
    console.error(error);
    return fallback;
  }
};

const byId = (id) => document.getElementById(id);

const ARROW_SVG = `<svg class="m-arrow" viewBox="0 0 12 12" aria-hidden="true"><path d="M1.5 6h8.5M6.5 2.5 10 6l-3.5 3.5"/></svg>`;

const setSectionVisible = (sectionId, visible) => {
  const section = byId(sectionId);
  if (section) section.hidden = !visible;
  const navItem = document.querySelector(`[data-nav="${sectionId}"]`);
  if (navItem) navItem.hidden = !visible;
};

let ownerEnglishName = "Ziqian Zhang";

const parseDisplayName = (rawName) => {
  const full = String(rawName || "").trim();
  const match = full.match(/^([^(（]+?)\s*[（(]([^)）]+)[)）]$/);
  if (match) {
    return {
      english: match[1].trim(),
      chinese: match[2].trim()
    };
  }
  return { english: full || "Academic", chinese: "" };
};

const normalizeRealEmail = (rawEmail) =>
  String(rawEmail || "")
    .trim()
    .replace(/\s*\[\s*at\s*\]\s*/gi, "@")
    .replace(/\s+at\s+/gi, "@")
    .replace(/\s*\[\s*dot\s*\]\s*/gi, ".");

const initEmailCopy = (rawEmail) => {
  const btn = byId("copy-email-btn");
  const state = byId("copy-email-state");
  if (!btn || !state) return;

  const cleanEmail = normalizeRealEmail(rawEmail);
  let timer = null;

  btn.onclick = async () => {
    if (!cleanEmail) return;
    try {
      await navigator.clipboard.writeText(cleanEmail);
      btn.classList.add("is-copied");
      state.textContent = "Copied \u2713";
      clearTimeout(timer);
      timer = setTimeout(() => {
        btn.classList.remove("is-copied");
        state.textContent = "Copy";
      }, 1800);
    } catch {
      window.location.href = `mailto:${cleanEmail}`;
    }
  };
};

const renderProfile = (profile, usefulLinks) => {
  const { english, chinese } = parseDisplayName(profile.name);
  ownerEnglishName = english || "Ziqian Zhang";

  document.title = `${english}: Wireless Sensing & Edge Intelligence`;
  byId("topbar-name").textContent = english;
  byId("footer-title").textContent = english;
  byId("footer-owner").textContent = english;

  const affilParts = [profile.department, profile.university].filter(Boolean);
  if (affilParts.length) {
    byId("footer-affil").textContent = affilParts.join(", ");
  }

  byId("profile-name").innerHTML = chinese
    ? `${escapeHtml(english)}<span class="name-cn">${escapeHtml(chinese)}</span>`
    : escapeHtml(english);

  byId("profile-role").textContent = profile.role || "";
  byId("profile-department").textContent = profile.department || "";
  byId("profile-university").textContent = profile.university || "";
  byId("profile-location").textContent = profile.location || "";
  byId("profile-email").textContent = profile.email || "";

  byId("profile-location-wrap").hidden = !profile.location;
  byId("profile-email-wrap").hidden = !profile.email;
  initEmailCopy(profile.email);

  const photo = byId("profile-photo");
  photo.src = assetPath(profile.photo, "assets/portrait-placeholder.png");
  photo.alt = `Portrait of ${english}`;

  const activeLinks = asArray(profile.links).filter((link) => {
    const url = String(link?.url || "").trim();
    return url && url !== "#";
  });

  const scholar = activeLinks.find((link) => /scholar/i.test(link.label || ""));
  if (scholar) {
    byId("scholar-link").href = scholar.url;
    byId("nav-scholar-btn").href = scholar.url;
  }

  // Hero button row: strictly ONE primary button, the rest secondary (design-taste-frontend system.md)
  byId("profile-links").innerHTML = activeLinks
    .map((link, index) => {
      if (index === 0) {
        return `<a class="btn btn--primary" href="${escapeHtml(link.url)}"><span>${escapeHtml(link.label)}</span>${ARROW_SVG}</a>`;
      }
      return `<a class="btn btn--secondary" href="${escapeHtml(link.url)}"><span>${escapeHtml(link.label)}</span></a>`;
    })
    .join("");

  const footerItems = [
    ...activeLinks,
    ...asArray(usefulLinks).filter((l) => l?.url && l.url !== "#")
  ];
  byId("footer-links").innerHTML = footerItems
    .map((link) => `<a href="${escapeHtml(link.url)}">${escapeHtml(link.label)}</a>`)
    .join("");

  const paragraphs = asArray(profile.about).filter((p) => String(p || "").trim());
  byId("about-content").innerHTML = paragraphs
    .map((paragraph) => `<p>${escapeHtml(paragraph.trim())}</p>`)
    .join("");
};

const VENUE_WITH_ABBR_RE =
  /\b((?:Proceedings of the ACM on|(?:IEEE|ACM|USENIX)\b)(?:\s+(?:[A-Z][A-Za-z0-9'-]*|on|of|for|in|and|the)|,)+)\s*\(([A-Z][A-Za-z0-9 /'&-]{1,24})\)(?:\.(?=\s*$))?/g;

const formatNewsText = (rawText) => {
  let html = escapeHtml(rawText);
  html = html.replace(VENUE_WITH_ABBR_RE, (_, venue, abbr) => {
    const cleanVenue = venue.trim();
    const pubMatch = cleanVenue.match(/\b(IEEE|ACM|USENIX)\b/i);
    const prefix = pubMatch ? pubMatch[1].toUpperCase() : "";
    const cleanAbbr = abbr.trim();
    const badgeLabel =
      prefix && !new RegExp(`^${prefix}\\b`, "i").test(cleanAbbr)
        ? `${prefix} ${cleanAbbr}`
        : cleanAbbr;
    return `<span class="news-venue">${cleanVenue}</span> <span class="venue-badge news-badge">${badgeLabel}</span>`;
  });
  html = html.replace(
    /\s*\(([A-Z][A-Za-z0-9 /'&-]{1,24})\)(?:\.(?=\s*$))?/g,
    ' <span class="venue-badge news-badge">$1</span>'
  );
  return html;
};

const renderNews = (items) => {
  const list = asArray(items);
  setSectionVisible("news", list.length > 0);
  byId("news-list").innerHTML = list
    .map(
      (item) => `
        <li class="news-row">
          <time class="news-date">${escapeHtml(item.date)}</time>
          <span class="news-text">${formatNewsText(item.text)}</span>
        </li>`
    )
    .join("");
};

const renderTutorials = (items) => {
  const list = asArray(items);
  setSectionVisible("tutorials", list.length > 0);
  byId("tutorial-list").innerHTML = list
    .map(
      (item) => `
        <div class="tutorial-item">
          <img src="${escapeHtml(assetPath(item.thumbnail, "assets/research-visual.png"))}" alt="Tutorial preview" width="180" height="114" />
          <div>
            <h3 class="paper-title-row"><a class="paper-title" href="${escapeHtml(item.links?.[0]?.url || "#")}">${escapeHtml(item.title)}</a></h3>
            <p class="paper-venue">${escapeHtml(item.venue)}</p>
            <div class="paper-actions">${asArray(item.links)
              .map(
                (l) =>
                  `<a class="btn btn--secondary btn--sm paper-btn" href="${escapeHtml(l.url || "#")}"><span>${escapeHtml(l.label || "Link")}</span></a>`
              )
              .join("")}</div>
          </div>
        </div>`
    )
    .join("");
};

const VENUE_BADGES = [
  [/IEEE Transactions on Mobile Computing/i, "IEEE TMC"],
  [/IEEE Internet of Things Journal/i, "IEEE IoTJ"],
  [/Interactive,\s*Mobile,\s*Wearable and Ubiquitous Technologies/i, "ACM IMWUT"],
  [/Mobile Computing and Networking|MobiCom/i, "ACM MobiCom"],
  [/Mobile Systems,\s*Applications,\s*and Services|MobiSys/i, "ACM MobiSys"],
  [/Embedded Networked Sensor Systems|SenSys/i, "ACM SenSys"],
  [/INFOCOM/i, "IEEE INFOCOM"],
  [/Networked Systems Design and Implementation|NSDI/i, "USENIX NSDI"],
  [/Selected Areas in Communications/i, "IEEE JSAC"],
  [/Transactions on Wireless Communications/i, "IEEE TWC"],
  [/Information Forensics and Security/i, "IEEE TIFS"],
  [/Dependable and Secure Computing/i, "IEEE TDSC"]
];

const getVenueBadge = (venue) => {
  const text = String(venue || "").trim();
  for (const [pattern, badge] of VENUE_BADGES) {
    if (pattern.test(text)) return badge;
  }
  const paren = text.match(/\(([A-Z0-9/-]{3,12})\)/);
  if (paren) return paren[1];
  return "";
};

const formatAuthors = (authors) => {
  const target = ownerEnglishName.toLowerCase();
  return String(authors || "")
    .split(",")
    .map((part) => {
      const trimmed = part.trim();
      const bare = trimmed.replace(/[*†‡]+$/g, "").trim();
      if (bare && bare.toLowerCase() === target) {
        return `<strong class="author-self">${escapeHtml(trimmed)}</strong>`;
      }
      return escapeHtml(trimmed);
    })
    .join(", ");
};

const resolvePaperLinks = (paper) => {
  const rawLinks = asArray(paper.links).filter((link) => link && (link.url || link.label));
  let articleUrl = String(paper.articleUrl || paper.url || "").trim();
  let pdfUrl = String(paper.pdfUrl || paper.pdf || "").trim();
  const extraLinks = [];

  for (const link of rawLinks) {
    const label = String(link.label || "").trim();
    const url = String(link.url || "").trim();
    if (!pdfUrl && /^pdf$/i.test(label) && url) {
      pdfUrl = url;
      continue;
    }
    if (!articleUrl && /^(article|paper|html|doi|url|link)$/i.test(label) && url) {
      articleUrl = url;
      continue;
    }
    extraLinks.push(link);
  }

  if (!articleUrl && !pdfUrl && extraLinks.length > 0) {
    const first = extraLinks.shift();
    articleUrl = String(first.url || "").trim();
    pdfUrl = articleUrl;
  }

  return {
    articleUrl: articleUrl || pdfUrl || "#",
    pdfUrl: pdfUrl || articleUrl || "#",
    extraLinks
  };
};

const renderPaper = (paper) => {
  const { articleUrl, pdfUrl, extraLinks } = resolvePaperLinks(paper);
  const badge = getVenueBadge(paper.venue);
  const thumbPath = assetPath(paper.thumbnail);
  const fallbackLabel = badge || paper.category || "Paper";

  const thumbInner = thumbPath
    ? `<img src="${escapeHtml(thumbPath)}" alt="System schematic for ${escapeHtml(paper.title)}" loading="lazy" onerror="this.parentElement.removeAttribute('data-zoom-src');this.parentElement.removeAttribute('role');this.parentElement.removeAttribute('tabindex');this.parentElement.innerHTML='<div class=&quot;paper-thumb-fallback&quot;><strong>${escapeHtml(fallbackLabel)}</strong><span>${escapeHtml(paper.year || "")}</span></div>';" />`
    : `<div class="paper-thumb-fallback"><strong>${escapeHtml(fallbackLabel)}</strong><span>${escapeHtml(paper.year || "")}</span></div>`;

  const thumbAttrs = thumbPath
    ? ` data-zoom-src="${escapeHtml(thumbPath)}" data-zoom-title="${escapeHtml(paper.title)}" role="button" tabindex="0" aria-label="Enlarge figure for ${escapeHtml(paper.title)}"`
    : "";

  const actionButtons = [];
  if (pdfUrl && pdfUrl !== "#") {
    actionButtons.push(
      `<a class="btn btn--primary btn--sm paper-btn" href="${escapeHtml(pdfUrl)}" aria-label="Open PDF for ${escapeHtml(paper.title)}"><span>PDF</span>${ARROW_SVG}</a>`
    );
  }
  if (articleUrl && articleUrl !== "#" && articleUrl !== pdfUrl) {
    actionButtons.push(
      `<a class="btn btn--secondary btn--sm paper-btn" href="${escapeHtml(articleUrl)}" aria-label="Open article page for ${escapeHtml(paper.title)}"><span>Article</span></a>`
    );
  }
  for (const link of extraLinks) {
    if (!link?.url) continue;
    actionButtons.push(
      `<a class="btn btn--secondary btn--sm paper-btn" href="${escapeHtml(link.url)}"><span>${escapeHtml(link.label || "Link")}</span></a>`
    );
  }

  return `
    <li class="paper-card">
      <div class="paper-thumb"${thumbAttrs}>
        ${thumbInner}
      </div>
      <div class="paper-body">
        <div class="paper-venue-row">
          ${badge ? `<span class="venue-badge">${escapeHtml(badge)}</span>` : ""}<span class="paper-venue">${escapeHtml(paper.venue)}</span> <span class="paper-year">(${escapeHtml(paper.year)})</span>
        </div>
        <h4 class="paper-title-row">
          <a class="paper-title" href="${escapeHtml(articleUrl)}">${escapeHtml(paper.title)}</a>
        </h4>
        <p class="paper-authors">${formatAuthors(paper.authors)}</p>
        ${actionButtons.length ? `<div class="paper-actions">${actionButtons.join("")}</div>` : ""}
      </div>
    </li>`;
};

let allPublications = [];
let activePubFilter = "All";

const renderPublicationGroups = () => {
  const categories = [...new Set(allPublications.map((item) => item.category || "Publications"))];
  const visibleCategories =
    activePubFilter === "All" ? categories : categories.filter((c) => c === activePubFilter);

  byId("publication-list").innerHTML = visibleCategories
    .map((category) => {
      const categoryPapers = allPublications.filter(
        (item) => (item.category || "Publications") === category
      );
      return `
        <div class="pub-group">
          <h3 class="pub-category-title">
            <span>${escapeHtml(category)}</span>
            <span class="pub-category-count">${categoryPapers.length}</span>
          </h3>
          <ul class="paper-list">
            ${categoryPapers.map(renderPaper).join("")}
          </ul>
        </div>`;
    })
    .join("");
};

const renderPublicationFilters = () => {
  const filterWrap = byId("pub-filters");
  const categories = [...new Set(allPublications.map((item) => item.category || "Publications"))];
  if (categories.length <= 1) {
    filterWrap.hidden = true;
    return;
  }

  filterWrap.hidden = false;
  const options = [
    { key: "All", label: `All (${allPublications.length})` },
    ...categories.map((cat) => ({
      key: cat,
      label: `${cat} (${allPublications.filter((p) => (p.category || "Publications") === cat).length})`
    }))
  ];

  filterWrap.innerHTML = options
    .map(
      (opt) =>
        `<button type="button" role="tab" aria-selected="${opt.key === activePubFilter}" class="filter-btn${opt.key === activePubFilter ? " is-active" : ""}" data-filter="${escapeHtml(opt.key)}">${escapeHtml(opt.label)}</button>`
    )
    .join("");

  filterWrap.querySelectorAll(".filter-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      activePubFilter = btn.dataset.filter || "All";
      renderPublicationFilters();
      renderPublicationGroups();
    });
  });
};

const renderPublications = (items) => {
  allPublications = asArray(items);
  setSectionVisible("publications", allPublications.length > 0);
  const pubCountEl = byId("hero-pub-count");
  if (pubCountEl) {
    pubCountEl.textContent = `${allPublications.length} peer-reviewed`;
  }
  activePubFilter = "All";
  renderPublicationFilters();
  renderPublicationGroups();
};

const renderServices = (items) => {
  const list = asArray(items);
  setSectionVisible("services", list.length > 0);
  byId("service-list").innerHTML = list
    .map((item) => `<li class="service-row">${escapeHtml(item.text || item)}</li>`)
    .join("");
};

const renderEducation = (items) => {
  const list = asArray(items);
  setSectionVisible("education", list.length > 0);
  byId("education-list").innerHTML = list
    .map(
      (item) => `
        <div class="edu-row">
          <div class="edu-main">
            <strong>${escapeHtml(item.institution)}</strong>
            <span class="edu-degree">${escapeHtml(item.degree)}</span>
            ${item.extra ? `<div class="edu-extra">${escapeHtml(item.extra)}</div>` : ""}
          </div>
          <span class="edu-period">${escapeHtml(item.period)}</span>
        </div>`
    )
    .join("");
};

const renderLinks = (items) => {
  const list = asArray(items).filter((item) => item?.url && item.url !== "#");
  setSectionVisible("links", list.length > 0);
  byId("useful-links").innerHTML = list
    .map(
      (item) =>
        `<a class="btn btn--secondary" href="${escapeHtml(item.url)}"><span>${escapeHtml(item.label || "Link")}</span>${ARROW_SVG}</a>`
    )
    .join("");
};

const initFigureLightbox = () => {
  const dialog = byId("figure-lightbox");
  const img = byId("lightbox-img");
  const title = byId("lightbox-title");
  const closeBtn = byId("lightbox-close");
  const pubList = byId("publication-list");
  if (!dialog || !img || !pubList) return;

  const openZoom = (thumb) => {
    const src = thumb.getAttribute("data-zoom-src");
    if (!src) return;
    img.src = src;
    img.alt = thumb.getAttribute("data-zoom-title") || "Paper figure";
    if (title) title.textContent = thumb.getAttribute("data-zoom-title") || "";
    if (typeof dialog.showModal === "function") {
      dialog.showModal();
    }
  };

  pubList.addEventListener("click", (event) => {
    const thumb = event.target.closest(".paper-thumb[data-zoom-src]");
    if (thumb) openZoom(thumb);
  });

  pubList.addEventListener("keydown", (event) => {
    if (event.key !== "Enter" && event.key !== " ") return;
    const thumb = event.target.closest(".paper-thumb[data-zoom-src]");
    if (thumb) {
      event.preventDefault();
      openZoom(thumb);
    }
  });

  if (closeBtn) {
    closeBtn.addEventListener("click", () => dialog.close());
  }

  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) dialog.close();
  });
};

const triggerHeroEntrance = () => {
  requestAnimationFrame(() => {
    document.documentElement.classList.add("m-enter-ready");
    setTimeout(() => {
      document.documentElement.classList.add("m-enter-done");
    }, 1100);
  });
};

const main = async () => {
  const [profile, news, tutorials, publications, services, education, links] = await Promise.all([
    getJson("content/profile.json", {}),
    getJson("content/news.json", []),
    getJson("content/tutorials.json", []),
    getJson("content/publications.json", []),
    getJson("content/services.json", []),
    getJson("content/education.json", []),
    getJson("content/links.json", [])
  ]);

  renderProfile(profile, links);
  renderNews(news);
  renderTutorials(tutorials);
  renderPublications(publications);
  renderServices(services);
  renderEducation(education);
  renderLinks(links);

  const hasCredentials =
    asArray(education).length > 0 ||
    asArray(services).length > 0 ||
    asArray(links).some((l) => l?.url && l.url !== "#");
  const credSection = byId("credentials");
  if (credSection) credSection.hidden = !hasCredentials;

  initFigureLightbox();
  triggerHeroEntrance();
};

main();
