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

const renderProfile = (profile) => {
  document.title = `${profile.name || "Academic"} - Homepage`;
  byId("profile-name").textContent = profile.name || "";
  byId("profile-role").textContent = profile.role || "";
  byId("profile-department").textContent = profile.department || "";
  byId("profile-university").textContent = profile.university || "";
  byId("profile-location").textContent = profile.location || "";
  byId("profile-email").textContent = profile.email || "";

  const photo = byId("profile-photo");
  photo.src = assetPath(profile.photo, "assets/portrait-placeholder.png");
  photo.alt = `Portrait of ${profile.name || "profile owner"}`;

  byId("profile-links").innerHTML = asArray(profile.links)
    .map(linkHtml)
    .join('<span>|</span>');

  const scholar = asArray(profile.links).find((link) => /scholar/i.test(link.label || ""));
  if (scholar) byId("scholar-link").href = scholar.url;

  byId("about-content").innerHTML = asArray(profile.about)
    .map((paragraph) => `<p>${escapeHtml(paragraph)}</p>`)
    .join("");
};

const renderNews = (items) => {
  byId("news-list").innerHTML = asArray(items)
    .map(
      (item) => `<li><time>${escapeHtml(item.date)}</time><span>${escapeHtml(item.text)}</span></li>`
    )
    .join("");
};

const renderTutorials = (items) => {
  byId("tutorial-list").innerHTML = asArray(items)
    .map(
      (item) => `
        <div class="tutorial-item">
          <img src="${escapeHtml(assetPath(item.thumbnail, "assets/research-visual.png"))}" alt="Tutorial thumbnail" width="120" height="82" />
          <div>
            <p><a href="${escapeHtml(item.links?.[0]?.url || "#")}">${escapeHtml(item.title)}</a></p>
            <p class="venue">${escapeHtml(item.venue)}</p>
            <p>${(item.links || []).map(linkHtml).join('<span class="sep">|</span>')}</p>
          </div>
        </div>`
    )
    .join("");
};

const renderPublications = (items) => {
  const papers = asArray(items);
  const categories = [...new Set(papers.map((item) => item.category || "Publications"))];

  byId("publication-list").innerHTML = categories
    .map((category) => {
      const categoryPapers = papers.filter((item) => (item.category || "Publications") === category);
      return `
        <h3>${escapeHtml(category)}</h3>
        <ul class="paper-list">
          ${categoryPapers.map(renderPaper).join("")}
        </ul>`;
    })
    .join("");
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
  const extra = extraLinks.map(linkHtml).join('<span>|</span>');

  return `
    <li class="paper-item">
      <a class="paper-pdf" href="${escapeHtml(pdfUrl)}" aria-label="PDF for ${escapeHtml(paper.title)}">
        <img src="assets/pdf.png" alt="" width="30" height="38" onerror="this.hidden=true;" />
        <span>pdf</span>
      </a>
      <span class="paper-body">
        <a class="paper-title" href="${escapeHtml(articleUrl)}">${escapeHtml(paper.title)}</a>
        <br />
        <span class="paper-authors">${escapeHtml(paper.authors)}</span>
        <br />
        <span class="paper-venue">${escapeHtml(paper.venue)} (${escapeHtml(paper.year)})</span>
        ${extra ? `<br />${extra}` : ""}
      </span>
    </li>`;
};

const renderServices = (items) => {
  byId("service-list").innerHTML = asArray(items)
    .map((item) => `<li>${escapeHtml(item.text || item)}</li>`)
    .join("");
};

const renderEducation = (items) => {
  byId("education-list").innerHTML = asArray(items)
    .map(
      (item) => `
        <p>
          <strong>${escapeHtml(item.institution)}</strong>
          <br />
          ${escapeHtml(item.degree)}, ${escapeHtml(item.period)}
          ${item.extra ? `<br />${escapeHtml(item.extra)}` : ""}
        </p>`
    )
    .join("");
};

const renderLinks = (items) => {
  byId("useful-links").innerHTML = asArray(items)
    .map((item) => `<li>${linkHtml(item)}</li>`)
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
