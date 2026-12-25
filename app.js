(() => {
  "use strict";

  const projects = validateProjects(Array.isArray(window.PROJECTS) ? window.PROJECTS : []);
  const app = document.getElementById("app");
  const homeUrl = new URL("./", window.location.href);
  const projectId = new URLSearchParams(window.location.search).get("project");
  let selectedCategory = "All";
  let searchTerm = "";
  let filterContainer;
  let search;

  document.getElementById("copyright-year").textContent = new Date().getFullYear();
  document.getElementById("total-projects").textContent = String(projects.length);
  document.getElementById("nav-project-count").textContent = String(projects.length);
  document.getElementById("section-project-count").textContent = String(projects.length).padStart(2, "0");
  document.getElementById("filter-all-count").textContent = String(projects.length);
  const menuToggle = document.getElementById("menu-toggle");
  const navLinks = document.querySelector(".nav-links");
  menuToggle.addEventListener("click", () => {
    const isOpen = menuToggle.getAttribute("aria-expanded") === "true";
    menuToggle.setAttribute("aria-expanded", String(!isOpen));
    menuToggle.setAttribute("aria-label", isOpen ? "Open navigation menu" : "Close navigation menu");
    navLinks.classList.toggle("is-open", !isOpen);
  });
  navLinks.addEventListener("click", (event) => {
    if (event.target.closest("a")) {
      menuToggle.setAttribute("aria-expanded", "false");
      menuToggle.setAttribute("aria-label", "Open navigation menu");
      navLinks.classList.remove("is-open");
    }
  });

  if (projectId) {
    const aboutNavigation = document.getElementById("nav-about");
    const projectsNavigation = document.getElementById("nav-projects");
    if (aboutNavigation) aboutNavigation.href = new URL("#about", homeUrl).href;
    if (projectsNavigation) projectsNavigation.href = new URL("#projects", homeUrl).href;
    const project = projects.find((item) => item.slug === projectId);
    if (project) {
      renderDetails(project);
    } else {
      renderNotFound();
    }
  } else {
    initHome();
    startTyping();
  }

  function validateProjects(entries) {
    const slugs = new Set();
    return entries.filter((project, index) => {
      const valid =
        project &&
        typeof project.slug === "string" &&
        /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(project.slug) &&
        typeof project.name === "string" &&
        project.name.trim().length > 0 &&
        typeof project.summary === "string" &&
        project.summary.trim().length > 0 &&
        typeof project.description === "string" &&
        project.description.trim().length > 0 &&
        typeof project.category === "string" &&
        project.category.trim().length > 0 &&
        ["live", "in progress", "archived"].includes(String(project.status).toLowerCase()) &&
        isGithubRepoUrl(project.repoUrl) &&
        (!project.apk || isGithubReleaseAssetUrl(project.apk.url));

      if (!valid || slugs.has(project.slug)) {
        console.warn(`AJEET NOVA: skipped invalid or duplicate project entry at index ${index}.`);
        return false;
      }

      slugs.add(project.slug);
      return true;
    });
  }

  function isHttpUrl(value) {
    try {
      const url = new URL(value);
      return (url.protocol === "https:" || url.protocol === "http:") && !url.username && !url.password;
    } catch {
      return false;
    }
  }

  function isGithubRepoUrl(value) {
    try {
      const url = new URL(value);
      const parts = url.pathname.split("/").filter(Boolean);
      return url.protocol === "https:" && url.hostname === "github.com" &&
        !url.username && !url.password && parts.length === 2;
    } catch {
      return false;
    }
  }

  function isGithubReleaseAssetUrl(value) {
    try {
      const url = new URL(value);
      const parts = url.pathname.split("/").filter(Boolean);
      return url.protocol === "https:" &&
        url.hostname === "github.com" &&
        !url.username &&
        !url.password &&
        parts.length >= 6 &&
        parts[2] === "releases" &&
        parts[3] === "download";
    } catch {
      return false;
    }
  }

  function isGithubReleasesUrl(value) {
    try {
      const url = new URL(value);
      const parts = url.pathname.split("/").filter(Boolean);
      return url.protocol === "https:" &&
        url.hostname === "github.com" &&
        !url.username &&
        !url.password &&
        parts.length >= 3 &&
        parts[2] === "releases";
    } catch {
      return false;
    }
  }

  function safeAssetUrl(value) {
    if (typeof value !== "string" || value.trim() === "") return "";
    try {
      const url = new URL(value, document.baseURI);
      if (url.protocol !== "https:" && url.protocol !== "http:") return "";
      if (value.startsWith("//")) return "";
      return url.href;
    } catch {
      return "";
    }
  }

  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, (character) => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    })[character]);
  }

  function externalLink(url, label, className, extra = "") {
    if (!isHttpUrl(url)) return "";
    return `<a class="${className}" href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer" ${extra}>${label}</a>`;
  }

  function initHome() {
    const categories = [...new Set(projects.map((project) => project.category.trim()))]
      .filter((category) => category.toLocaleLowerCase() !== "all")
      .sort((a, b) => a.localeCompare(b));
    filterContainer = document.getElementById("category-filters");
    filterContainer.innerHTML =
      `<button class="filter-chip is-active" type="button" data-category="All" aria-pressed="true">All <span>${projects.length}</span></button>` +
      categories.map((category) => {
        const count = projects.filter((project) => project.category.trim() === category).length;
        return `<button class="filter-chip" type="button" data-category="${escapeHtml(category)}" aria-pressed="false">${escapeHtml(category)} <span>${count}</span></button>`;
      }).join("");

    filterContainer.addEventListener("click", (event) => {
      const button = event.target.closest("button[data-category]");
      if (!button) return;
      selectedCategory = button.dataset.category;
      filterContainer.querySelectorAll("button[data-category]").forEach((filter) => {
        const active = filter === button;
        filter.classList.toggle("is-active", active);
        filter.setAttribute("aria-pressed", String(active));
      });
      renderCatalog();
    });

    search = document.getElementById("project-search");
    search.addEventListener("input", () => {
      searchTerm = search.value.trim().toLocaleLowerCase();
      renderCatalog();
    });
    document.addEventListener("keydown", (event) => {
      if (event.key === "/" && !event.ctrlKey && !event.metaKey && !isTypingTarget(event.target)) {
        event.preventDefault();
        search.focus();
      }
      if (event.key === "Escape" && document.activeElement === search && search.value) {
        search.value = "";
        searchTerm = "";
        renderCatalog();
      }
    });

    renderCatalog();
  }

  function isTypingTarget(target) {
    return target instanceof HTMLElement &&
      (target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName));
  }

  function renderCatalog() {
    const grid = document.getElementById("project-grid");
    const visible = [...projects]
      .filter((project) => selectedCategory === "All" || project.category.trim() === selectedCategory)
      .filter((project) => {
        if (!searchTerm) return true;
        const searchable = [
          project.name,
          project.summary,
          project.description,
          project.category,
          ...(Array.isArray(project.technologies) ? project.technologies : [])
        ].join(" ").toLocaleLowerCase();
        return searchable.includes(searchTerm);
      })
      .sort((a, b) => Number(Boolean(b.featured)) - Number(Boolean(a.featured)) ||
        dateValue(b.dateAdded) - dateValue(a.dateAdded));

    document.getElementById("catalog-status").textContent =
      projects.length ? "LIVE CATALOG" : "READY FOR YOUR FIRST BUILD";

    if (!visible.length) {
      const hasProjects = projects.length > 0;
      grid.innerHTML = `
        <div class="empty-state">
          <div>
            <div class="empty-mark" aria-hidden="true">${hasProjects ? "⌕" : "N."}</div>
            <h3>${hasProjects ? "No matching projects" : "Your project shelf starts here."}</h3>
            <p>${hasProjects
              ? "Try another search or category. New projects will appear here automatically."
              : "Add your first real project to projects.js. Its card and preview page will be generated automatically."}</p>
            ${hasProjects ? `<button class="empty-reset" id="clear-filters" type="button">Clear search and filters</button>` : ""}
          </div>
        </div>`;
      document.getElementById("results-note").textContent = "";
      const clearButton = document.getElementById("clear-filters");
      if (clearButton) {
        clearButton.addEventListener("click", () => {
          selectedCategory = "All";
          searchTerm = "";
          search.value = "";
          filterContainer.querySelectorAll("button[data-category]").forEach((filter) => {
            const active = filter.dataset.category === "All";
            filter.classList.toggle("is-active", active);
            filter.setAttribute("aria-pressed", String(active));
          });
          renderCatalog();
        });
      }
      return;
    }

    grid.innerHTML = visible.map((project, index) => projectCard(project, index)).join("");
    document.getElementById("results-note").textContent =
      searchTerm || selectedCategory !== "All"
        ? `Showing ${visible.length} of ${projects.length} project${projects.length === 1 ? "" : "s"}`
        : "";
    grid.querySelectorAll("img").forEach((image) => image.addEventListener("error", () => handleImageFailure(image), { once: true }));
  }

  function projectCard(project, index) {
    const technologies = Array.isArray(project.technologies) ? project.technologies.filter((item) => typeof item === "string") : [];
    const thumbnail = safeAssetUrl(project.thumbnail);
    const logo = safeAssetUrl(project.logo);
    const status = statusInfo(project.status);
    const detailUrl = new URL(homeUrl.href);
    detailUrl.searchParams.set("project", project.slug);

    return `
      <article class="project-card" style="animation-delay:${Math.min(index * 55, 275)}ms">
        <div class="project-art">
          ${thumbnail ? `<img src="${escapeHtml(thumbnail)}" alt="" loading="lazy" />` : ""}
          <span class="project-logo">${logo ? `<img class="logo-image" data-fallback="${escapeHtml(initials(project.name))}" src="${escapeHtml(logo)}" alt="" loading="lazy" />` : escapeHtml(initials(project.name))}</span>
          <div class="project-tags">
            <span class="tag">${escapeHtml(project.category)}</span>
            ${project.featured ? `<span class="tag tag-featured">FEATURED</span>` : ""}
          </div>
        </div>
        <div class="project-body">
          <div class="project-card-title-row">
            <h3 title="${escapeHtml(project.name)}">${escapeHtml(project.name)}</h3>
            <span class="project-status ${status.className}">${escapeHtml(status.label)}</span>
          </div>
          <p class="project-summary">${escapeHtml(project.summary)}</p>
          <div class="technology-list">
            ${technologies.slice(0, 3).map((item) => `<span class="technology-pill">${escapeHtml(item)}</span>`).join("")}
            ${technologies.length > 3 ? `<span class="technology-more">+${technologies.length - 3}</span>` : ""}
          </div>
          <div class="card-actions">
            <a class="card-button card-button-demo" href="${escapeHtml(detailUrl.href)}" aria-label="Open ${escapeHtml(project.name)} demo and details">DEMO <span aria-hidden="true">↗</span></a>
            ${externalLink(project.repoUrl, `CODE <span aria-hidden="true">↗</span>`, "card-button", `aria-label="Open ${escapeHtml(project.name)} GitHub repository"`)}
          </div>
        </div>
      </article>`;
  }

  function renderDetails(project) {
    const status = statusInfo(project.status);
    const technologies = listOfStrings(project.technologies);
    const features = listOfStrings(project.features);
    const screenshots = listOfStrings(project.screenshots).map(safeAssetUrl).filter(Boolean);
    const thumbnail = safeAssetUrl(project.thumbnail);
    const logo = safeAssetUrl(project.logo);
    const liveDemo = isHttpUrl(project.demoUrl) ? project.demoUrl : "";
    const release = isGithubReleasesUrl(project.releaseUrl) ? project.releaseUrl : "";
    const apk = project.apk && isGithubReleaseAssetUrl(project.apk.url) ? project.apk : null;
    const detailTitle = `${project.name} | AJEET NOVA`;
    const canonicalUrl = new URL(window.location.href);

    document.title = detailTitle;
    document.querySelector('link[rel="canonical"]').href = canonicalUrl.href;
    document.querySelector('meta[name="description"]').content = project.summary.slice(0, 155);
    document.querySelector('meta[property="og:title"]').content = detailTitle;
    document.querySelector('meta[property="og:url"]').content = canonicalUrl.href;
    document.querySelector('meta[property="og:description"]').content = project.summary.slice(0, 200);
    if (thumbnail) document.querySelector('meta[property="og:image"]').content = thumbnail;

    app.innerHTML = `
      <section class="details-page">
        <nav class="breadcrumbs" aria-label="Breadcrumb">
          <a href="${escapeHtml(homeUrl.href)}">Home</a><span aria-hidden="true">/</span><a href="${escapeHtml(homeUrl.href)}#projects">Projects</a><span aria-hidden="true">/</span><span>${escapeHtml(project.name)}</span>
        </nav>
        <div class="details-cover">
          ${thumbnail ? `<img src="${escapeHtml(thumbnail)}" alt="${escapeHtml(project.name)} project preview" />` : ""}
          ${logo ? `<span class="details-cover-logo"><img class="logo-image" data-fallback="${escapeHtml(initials(project.name))}" src="${escapeHtml(logo)}" alt="${escapeHtml(project.name)} logo" /></span>` : `<span class="details-cover-logo" aria-hidden="true">${escapeHtml(initials(project.name))}</span>`}
        </div>
        <div class="details-main">
          <article class="details-content">
            <div class="details-title-row">
              <h1>${escapeHtml(project.name)}</h1>
              <span class="project-status ${status.className}">${escapeHtml(status.label)}</span>
            </div>
            <div class="interest-list"><span>${escapeHtml(project.category)}</span>${technologies.slice(0, 5).map((item) => `<span>${escapeHtml(item)}</span>`).join("")}</div>
            <p class="details-description">${escapeHtml(project.description)}</p>
            ${features.length ? `
              <section class="details-section">
                <h2>What it does</h2>
                <ul class="feature-list">${features.map((feature) => `<li>${escapeHtml(feature)}</li>`).join("")}</ul>
              </section>` : ""}
            ${technologies.length ? `
              <section class="details-section">
                <h2>Built with</h2>
                <div class="interest-list">${technologies.map((item) => `<span>${escapeHtml(item)}</span>`).join("")}</div>
              </section>` : ""}
            ${screenshots.length ? `
              <section class="details-section">
                <h2>Screenshots</h2>
                <div class="screenshot-grid">${screenshots.map((src, index) => `
                  <a href="${escapeHtml(src)}" target="_blank" rel="noopener noreferrer" aria-label="Open screenshot ${index + 1} in a new tab">
                    <img src="${escapeHtml(src)}" alt="${escapeHtml(project.name)} screenshot ${index + 1}" loading="lazy" />
                  </a>`).join("")}
                </div>
              </section>` : ""}
          </article>
          <aside class="details-sidebar" aria-label="Project links and information">
            <section class="side-panel">
              <h2>Project links</h2>
              <div class="details-actions">
                ${liveDemo ? externalLink(liveDemo, `Live demo <span aria-hidden="true">↗</span>`, "button button-primary") : ""}
                ${externalLink(project.repoUrl, `GitHub code <span aria-hidden="true">↗</span>`, "button button-secondary")}
                ${release ? externalLink(release, `GitHub releases <span aria-hidden="true">↗</span>`, "button button-secondary") : ""}
                ${apk ? externalLink(apk.url, `Install APK <span aria-hidden="true">↓</span>`, "button button-download", "download") : ""}
                ${project.pwaSupported === true && liveDemo
                  ? `${externalLink(liveDemo, `Install app <span aria-hidden="true">↗</span>`, "button button-secondary", `aria-label="Open ${escapeHtml(project.name)} PWA to install it"`)}<p class="install-note">Opens the installable app. Complete installation from your browser’s install control.</p>`
                  : ""}
              </div>
            </section>
            ${apk ? `
              <section class="side-panel">
                <h2>Android download</h2>
                <div class="project-meta">
                  ${apk.version ? `<div class="meta-item"><span class="meta-label">Version</span><span class="meta-value">${escapeHtml(apk.version)}</span></div>` : ""}
                  ${apk.size ? `<div class="meta-item"><span class="meta-label">File size</span><span class="meta-value">${escapeHtml(apk.size)}</span></div>` : ""}
                  <div class="meta-item"><span class="meta-label">Source</span><span class="meta-value">Project-provided APK link</span></div>
                </div>
              </section>` : ""}
            <section class="side-panel">
              <h2>At a glance</h2>
              <div class="project-meta">
                <div class="meta-item"><span class="meta-label">Category</span><span class="meta-value">${escapeHtml(project.category)}</span></div>
                <div class="meta-item"><span class="meta-label">Status</span><span class="meta-value">${escapeHtml(status.label)}</span></div>
                ${project.dateAdded ? `<div class="meta-item"><span class="meta-label">Added</span><span class="meta-value">${escapeHtml(formatDate(project.dateAdded))}</span></div>` : ""}
              </div>
            </section>
          </aside>
        </div>
      </section>`;
    app.focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: "smooth" });
    app.querySelectorAll("img").forEach((image) => image.addEventListener("error", () => handleImageFailure(image), { once: true }));
  }

  function renderNotFound() {
    document.title = "Project not found | AJEET NOVA";
    app.innerHTML = `
      <section class="not-found">
        <div>
          <p class="eyebrow">PROJECT NOT FOUND</p>
          <h1>Lost in the <span class="gradient-text">wrong branch?</span></h1>
          <p>This project link may be outdated or the project has not been added yet.</p>
          <a class="button button-primary" href="${escapeHtml(homeUrl.href)}#projects">Back to all projects <span aria-hidden="true">↗</span></a>
        </div>
      </section>`;
  }

  function statusInfo(value) {
    const normalized = typeof value === "string" ? value.toLowerCase() : "";
    if (normalized === "in progress") return { label: "In progress", className: "status-progress" };
    if (normalized === "archived") return { label: "Archived", className: "status-archived" };
    return { label: "Live", className: "" };
  }

  function handleImageFailure(image) {
    const fallback = image.dataset.fallback;
    if (fallback && image.parentElement) {
      image.parentElement.textContent = fallback;
    } else {
      image.remove();
    }
  }

  function listOfStrings(value) {
    return Array.isArray(value) ? value.filter((item) => typeof item === "string" && item.trim()).map((item) => item.trim()) : [];
  }

  function initials(name) {
    return name.trim().split(/\s+/).slice(0, 2).map((word) => word[0].toUpperCase()).join("");
  }

  function dateValue(value) {
    const date = Date.parse(value);
    return Number.isNaN(date) ? 0 : date;
  }

  function formatDate(value) {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? "" : new Intl.DateTimeFormat("en", { year: "numeric", month: "short", day: "numeric" }).format(date);
  }

  function startTyping() {
    const output = document.getElementById("typing-text");
    const phrases = [
      "Hi, I'm Ajeet Vishwakarma",
      "Class 9 Student",
      "Aspiring Software Developer",
      "Future AI Developer",
      "Building Amazing Projects",
      "Exploring Artificial Intelligence"
    ];
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let phraseIndex = 0;
    let characterIndex = phrases[0].length;
    let deleting = true;
    const tick = () => {
      const phrase = phrases[phraseIndex];
      output.textContent = phrase.slice(0, characterIndex);
      let delay = deleting ? 34 : 62;
      if (deleting) {
        characterIndex--;
        if (characterIndex <= 0) {
          deleting = false;
          phraseIndex = (phraseIndex + 1) % phrases.length;
          delay = 330;
        }
      } else {
        characterIndex++;
        if (characterIndex > phrases[phraseIndex].length) {
          characterIndex = phrases[phraseIndex].length;
          deleting = true;
          delay = 1700;
        }
      }
      window.setTimeout(tick, delay);
    };
    window.setTimeout(tick, 1700);
  }
})();
