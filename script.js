const escapeHtml = (value) =>
  String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");

const linkHtml = (link) =>
  `<a href="${escapeHtml(link.url || "#")}">${escapeHtml(link.label || "link")}</a>`;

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

const setSectionVisible = (sectionId, visible) => {
  const section = byId(sectionId);
  if (section) section.hidden = !visible;
  const navItem = document.querySelector(`[data-nav="${sectionId}"]`);
  if (navItem) navItem.hidden = !visible;
};

const ICONS = {
  scholar: `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 3 1 9l11 6 9-4.91V17h2V9L12 3Zm0 14.2-7-3.82v3.72c0 2.38 3.13 4.4 7 4.4s7-2.02 7-4.4v-3.72l-7 3.82Z"/></svg>`,
  github: `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 0 0-3.16 19.49c.5.09.68-.22.68-.48v-1.7c-2.78.6-3.37-1.18-3.37-1.18-.45-1.16-1.11-1.47-1.11-1.47-.91-.62.07-.61.07-.61 1 .07 1.53 1.03 1.53 1.03.9 1.53 2.35 1.09 2.92.83.09-.65.35-1.09.63-1.34-2.22-.25-4.55-1.11-4.55-4.94 0-1.09.39-1.98 1.03-2.68-.1-.25-.45-1.27.1-2.64 0 0 .84-.27 2.75 1.02a9.58 9.58 0 0 1 5 0c1.91-1.29 2.75-1.02 2.75-1.02.55 1.37.2 2.39.1 2.64.64.7 1.03 1.59 1.03 2.68 0 3.84-2.34 4.68-4.57 4.93.36.31.68.92.68 1.85v2.75c0 .27.18.58.69.48A10 10 0 0 0 12 2Z"/></svg>`,
  orcid: `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20ZM8.4 16.7H6.9V9.5h1.5v7.2ZM7.65 8.4a.95.95 0 1 1 0-1.9.95.95 0 0 1 0 1.9Zm9.2 4.7c0 2.3-1.62 3.6-4.18 3.6h-2.5V9.5h2.65c2.44 0 4.03 1.27 4.03 3.6Zm-1.55 0c0-1.45-.97-2.3-2.55-2.3h-1.08v4.6h1.02c1.63 0 2.61-.83 2.61-2.3Z"/></svg>`,
  cv: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M8 13h8M8 17h5"/></svg>`,
  pdf: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/><path d="M9 15h6"/><path d="M9 11h2"/></svg>`,
  article: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><path d="M15 3h6v6"/><path d="M10 14 21 3"/></svg>`,
  link: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>`
};

const getProfileIcon = (label) => {
  const text = String(label || "").toLowerCase();
  if (text.includes("scholar")) return ICONS.scholar;
  if (text.includes("github")) return ICONS.github;
  if (text.includes("orcid")) return ICONS.orcid;
  if (text.includes("cv") || text.includes("resume")) return ICONS.cv;
  return ICONS.link;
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

const renderProfile = (profile) => {
  const { english, chinese } = parseDisplayName(profile.name);
  ownerEnglishName = english || "Ziqian Zhang";

  document.title = `${english} - Academic Homepage`;
  byId("topbar-name").textContent = english;
  byId("footer-owner").textContent = english;

  byId("profile-name").innerHTML = chinese
    ? `${escapeHtml(english)}<span class="name-cn">(${escapeHtml(chinese)})</span>`
    : escapeHtml(english);

  byId("profile-role").textContent = profile.role || "";
  byId("profile-department").textContent = profile.department || "";
  byId("profile-university").textContent = profile.university || "";
  byId("profile-location").textContent = profile.location || "";
  byId("profile-email").textContent = profile.email || "";

  byId("profile-location-wrap").hidden = !profile.location;
  byId("profile-email-wrap").hidden = !profile.email;

  const photo = byId("profile-photo");
  photo.src = assetPath(profile.photo, "assets/portrait-placeholder.png");
  photo.alt = `Portrait of ${english}`;

  const activeLinks = asArray(profile.links).filter((link) => {
    const url = String(link?.url || "").trim();
    return url && url !== "#";
  });

  byId("profile-links").innerHTML = activeLinks
    .map(
      (link) =>
        `<a class="profile-pill" href="${escapeHtml(link.url)}">${getProfileIcon(link.label)}<span>${escapeHtml(link.label)}</span></a>`
    )
    .join("");

  const scholar = activeLinks.find((link) => /scholar/i.test(link.label || ""));
  if (scholar) byId("scholar-link").href = scholar.url;

  const paragraphs = asArray(profile.about).filter((p) => String(p || "").trim());
  setSectionVisible("about", paragraphs.length > 0);
  byId("about-content").innerHTML = paragraphs
    .map((paragraph) => `<p>${escapeHtml(paragraph.trim())}</p>`)
    .join("");
};

const formatNewsText = (rawText) => {
  let html = escapeHtml(rawText);
  html = html.replace(
    /\b(IEEE Transactions on [A-Za-z &]+(?:\([A-Z]+\))?|IEEE Internet of Things Journal(?:\s*\(IoTJ\))?|Proceedings of the ACM on [A-Za-z, &]+(?:\s*\([^)]+\))?)/g,
    '<span class="news-venue">$1</span>'
  );
  return html;
};

const renderNews = (items) => {
  const list = asArray(items);
  setSectionVisible("news", list.length > 0);
  byId("news-list").innerHTML = list
    .map(
      (item) =>
        `<li><time class="news-date">${escapeHtml(item.date)}</time><span>${formatNewsText(item.text)}</span></li>`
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
          <img src="${escapeHtml(assetPath(item.thumbnail, "assets/research-visual.png"))}" alt="Tutorial thumbnail" width="160" height="104" />
          <div>
            <p><a class="paper-title" href="${escapeHtml(item.links?.[0]?.url || "#")}">${escapeHtml(item.title)}</a></p>
            <p class="paper-venue">${escapeHtml(item.venue)}</p>
            <div class="paper-actions">${asArray(item.links)
              .map(
                (l) =>
                  `<a class="paper-btn" href="${escapeHtml(l.url || "#")}">${ICONS.link}<span>${escapeHtml(l.label || "Link")}</span></a>`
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
    hasPdf: Boolean(pdfUrl || articleUrl),
    hasDistinctArticle: Boolean(articleUrl),
    extraLinks
  };
};

const renderPaper = (paper) => {
  const { articleUrl, pdfUrl, extraLinks } = resolvePaperLinks(paper);
  const badge = getVenueBadge(paper.venue);
  const thumbPath = assetPath(paper.thumbnail);
  const fallbackLabel = badge || paper.category || "Paper";

  const thumbInner = thumbPath
    ? `<img src="${escapeHtml(thumbPath)}" alt="System overview for ${escapeHtml(paper.title)}" loading="lazy" onerror="this.parentElement.innerHTML='<div class=&quot;paper-thumb-fallback&quot;><strong>${escapeHtml(fallbackLabel)}</strong><span>${escapeHtml(paper.year || "")}</span></div>';" />`
    : `<div class="paper-thumb-fallback"><strong>${escapeHtml(fallbackLabel)}</strong><span>${escapeHtml(paper.year || "")}</span></div>`;

  const actionButtons = [];
  if (pdfUrl && pdfUrl !== "#") {
    actionButtons.push(
      `<a class="paper-btn paper-btn-pdf" href="${escapeHtml(pdfUrl)}" aria-label="PDF for ${escapeHtml(paper.title)}">${ICONS.pdf}<span>PDF</span></a>`
    );
  }
  if (articleUrl && articleUrl !== "#" && articleUrl !== pdfUrl) {
    actionButtons.push(
      `<a class="paper-btn" href="${escapeHtml(articleUrl)}" aria-label="Article page for ${escapeHtml(paper.title)}">${ICONS.article}<span>Article</span></a>`
    );
  }
  for (const link of extraLinks) {
    if (!link?.url) continue;
    actionButtons.push(
      `<a class="paper-btn" href="${escapeHtml(link.url)}">${ICONS.link}<span>${escapeHtml(link.label || "Link")}</span></a>`
    );
  }

  return `
    <li class="paper-card">
      <a class="paper-thumb" href="${escapeHtml(articleUrl)}" tabindex="-1" aria-hidden="true">
        ${thumbInner}
      </a>
      <div class="paper-body">
        <a class="paper-title" href="${escapeHtml(articleUrl)}">${escapeHtml(paper.title)}</a>
        <p class="paper-authors">${formatAuthors(paper.authors)}</p>
        <div class="paper-venue-row">
          ${badge ? `<span class="venue-badge">${escapeHtml(badge)}</span>` : ""}
          <span class="paper-venue">${escapeHtml(paper.venue)} <span class="paper-year">(${escapeHtml(paper.year)})</span></span>
        </div>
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
        `<button type="button" class="filter-btn${opt.key === activePubFilter ? " is-active" : ""}" data-filter="${escapeHtml(opt.key)}">${escapeHtml(opt.label)}</button>`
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
  activePubFilter = "All";
  renderPublicationFilters();
  renderPublicationGroups();
};

const renderServices = (items) => {
  const list = asArray(items);
  setSectionVisible("services", list.length > 0);
  byId("service-list").innerHTML = list
    .map((item) => `<li>${escapeHtml(item.text || item)}</li>`)
    .join("");
};

const renderEducation = (items) => {
  const list = asArray(items);
  setSectionVisible("education", list.length > 0);
  byId("education-list").innerHTML = list
    .map(
      (item) => `
        <div class="edu-item">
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
        `<a class="useful-link-pill" href="${escapeHtml(item.url)}">${ICONS.link}<span>${escapeHtml(item.label || "Link")}</span></a>`
    )
    .join("");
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

  renderProfile(profile);
  renderNews(news);
  renderTutorials(tutorials);
  renderPublications(publications);
  renderServices(services);
  renderEducation(education);
  renderLinks(links);
};

main();
