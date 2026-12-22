/* =========================================================
   Apple Liquid Glass Portfolio Interactions & JSON Renderer
   Single Source of Truth: data/resume.json
========================================================= */

(function () {
  "use strict";

  const DATA_URL = "data/resume.json";
  const root = document.documentElement;
  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const canHoverFine = window.matchMedia("(hover: hover) and (pointer: fine)");

  let resumeData = null;
  let dataLoadPromise = null;

  /* -------------------------------------------------------
     DOM Helpers
  ------------------------------------------------------- */
  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined && text !== null) node.textContent = text;
    return node;
  }

  function iconEl(classes) {
    const i = document.createElement("i");
    i.className = classes;
    i.setAttribute("aria-hidden", "true");
    return i;
  }

  function attachLightFollow(container) {
    if (!canHoverFine.matches || prefersReducedMotion.matches) return;
    const scope = container || document;
    const cards = scope.querySelectorAll(".glass-interactive");
    cards.forEach((card) => {
      if (card.dataset.lightBound === "true") return;
      card.dataset.lightBound = "true";
      card.addEventListener(
        "pointermove",
        (e) => {
          const rect = card.getBoundingClientRect();
          card.style.setProperty("--mx", `${e.clientX - rect.left}px`);
          card.style.setProperty("--my", `${e.clientY - rect.top}px`);
        },
        { passive: true }
      );
    });
  }

  /* -------------------------------------------------------
     1. LIGHT / DARK THEME TOGGLE (with system sync)
  ------------------------------------------------------- */
  const themeToggle = document.getElementById("themeToggle");

  function applyTheme(theme, persist) {
    root.setAttribute("data-theme", theme);
    if (persist) {
      try {
        localStorage.setItem("portfolio-theme", theme);
      } catch (e) {
        // Ignore storage errors in restricted contexts
      }
    }

    if (themeToggle) {
      const isDark = theme === "dark";
      themeToggle.setAttribute("aria-pressed", String(isDark));
      themeToggle.setAttribute(
        "aria-label",
        isDark ? "Switch to light mode" : "Switch to dark mode"
      );
      const icon = themeToggle.querySelector("i");
      if (icon) {
        icon.classList.toggle("fa-sun", isDark);
        icon.classList.toggle("fa-moon", !isDark);
      }
    }
  }

  const initialTheme = root.getAttribute("data-theme") === "dark" ? "dark" : "light";
  applyTheme(initialTheme, false);

  if (themeToggle) {
    themeToggle.addEventListener("click", () => {
      const next = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
      applyTheme(next, true);
    });
  }

  if (window.matchMedia) {
    const colorSchemeQuery = window.matchMedia("(prefers-color-scheme: dark)");
    const handleSystemTheme = (e) => {
      try {
        if (!localStorage.getItem("portfolio-theme")) {
          applyTheme(e.matches ? "dark" : "light", false);
        }
      } catch (err) {
        applyTheme(e.matches ? "dark" : "light", false);
      }
    };
    if (colorSchemeQuery.addEventListener) {
      colorSchemeQuery.addEventListener("change", handleSystemTheme);
    }
  }

  /* -------------------------------------------------------
     2. MOBILE MENU (Accessible Sheet + Escape / Outside)
  ------------------------------------------------------- */
  const menuToggle = document.getElementById("menuToggle");
  const mobileMenu = document.getElementById("mobileMenu");
  const menuIcon = menuToggle ? menuToggle.querySelector("i") : null;

  let isMenuOpen = false;
  let menuRafId = null;
  let menuCloseTimer = null;

  function setMenuOpen(open) {
    if (!menuToggle || !mobileMenu) return;

    isMenuOpen = Boolean(open);

    if (menuRafId !== null) {
      cancelAnimationFrame(menuRafId);
      menuRafId = null;
    }
    if (menuCloseTimer !== null) {
      clearTimeout(menuCloseTimer);
      menuCloseTimer = null;
    }

    menuToggle.setAttribute("aria-expanded", String(isMenuOpen));
    menuToggle.setAttribute(
      "aria-label",
      isMenuOpen ? "Close navigation menu" : "Open navigation menu"
    );

    if (menuIcon) {
      menuIcon.classList.toggle("fa-xmark", isMenuOpen);
      menuIcon.classList.toggle("fa-bars", !isMenuOpen);
    }

    if (isMenuOpen) {
      mobileMenu.hidden = false;
      menuRafId = requestAnimationFrame(() => {
        menuRafId = null;
        if (isMenuOpen) {
          mobileMenu.classList.add("is-open");
        }
      });
    } else {
      mobileMenu.classList.remove("is-open");
      if (prefersReducedMotion.matches) {
        mobileMenu.hidden = true;
      } else {
        menuCloseTimer = window.setTimeout(() => {
          menuCloseTimer = null;
          if (!isMenuOpen) {
            mobileMenu.hidden = true;
          }
        }, 240);
      }
    }
  }

  if (menuToggle && mobileMenu) {
    menuToggle.addEventListener("click", (e) => {
      e.stopPropagation();
      setMenuOpen(!isMenuOpen);
    });

    const handleOutsideInteraction = (e) => {
      if (!isMenuOpen) return;
      if (!mobileMenu.contains(e.target) && !menuToggle.contains(e.target)) {
        setMenuOpen(false);
      }
    };

    document.addEventListener("pointerdown", handleOutsideInteraction);
    document.addEventListener("click", handleOutsideInteraction);

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && isMenuOpen) {
        setMenuOpen(false);
        menuToggle.focus();
      }
    });

    window.addEventListener("resize", () => {
      if (window.innerWidth > 860 && isMenuOpen) {
        setMenuOpen(false);
      }
    });
  }

  /* -------------------------------------------------------
     3. SMOOTH NAVIGATION & ACTIVE SECTION HIGHLIGHT
  ------------------------------------------------------- */
  const allNavLinks = document.querySelectorAll(
    '.nav-links a, .mobile-nav-links a, .hero-cta a[href^="#"], .nav-brand'
  );

  allNavLinks.forEach((link) => {
    const href = link.getAttribute("href");
    if (!href || !href.startsWith("#")) return;

    link.addEventListener("click", (e) => {
      const target = document.querySelector(href);
      if (!target) return;
      e.preventDefault();

      if (isMenuOpen) {
        setMenuOpen(false);
      }

      const navBar = document.querySelector(".nav-bar");
      const offset = href === "#top" ? 0 : navBar ? navBar.offsetHeight + 28 : 88;
      const top = Math.max(0, target.getBoundingClientRect().top + window.scrollY - offset);

      window.scrollTo({
        top,
        behavior: prefersReducedMotion.matches ? "auto" : "smooth",
      });
    });
  });

  const sections = Array.from(document.querySelectorAll("main section[id]"));
  const navAnchors = document.querySelectorAll(".nav-links a, .mobile-nav-links a");
  const backToTopBtn = document.getElementById("backToTop");

  function setActiveNav(id) {
    navAnchors.forEach((a) => {
      const match = a.getAttribute("href") === `#${id}`;
      a.classList.toggle("active", match);
      if (match) {
        a.setAttribute("aria-current", "location");
      } else {
        a.removeAttribute("aria-current");
      }
    });
  }

  function updateActiveSectionOnScroll() {
    const scrollMarker = window.scrollY + 140;
    let currentId = "";

    for (const section of sections) {
      if (section.offsetTop <= scrollMarker) {
        currentId = section.id;
      }
    }

    if (
      window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 24 &&
      sections.length
    ) {
      currentId = sections[sections.length - 1].id;
    }

    if (currentId) {
      setActiveNav(currentId);
    } else {
      navAnchors.forEach((a) => {
        a.classList.remove("active");
        a.removeAttribute("aria-current");
      });
    }
  }

  function updateBackToTop() {
    if (!backToTopBtn) return;
    backToTopBtn.classList.toggle("show", window.scrollY > 360);
  }

  let scrollTicking = false;
  window.addEventListener(
    "scroll",
    () => {
      if (!scrollTicking) {
        requestAnimationFrame(() => {
          updateActiveSectionOnScroll();
          updateBackToTop();
          scrollTicking = false;
        });
        scrollTicking = true;
      }
    },
    { passive: true }
  );

  if (backToTopBtn) {
    backToTopBtn.addEventListener("click", () => {
      window.scrollTo({
        top: 0,
        behavior: prefersReducedMotion.matches ? "auto" : "smooth",
      });
    });
    updateBackToTop();
  }

  /* -------------------------------------------------------
     4. PORTFOLIO FILTER STATE
  ------------------------------------------------------- */
  const filterBtns = document.querySelectorAll(".filter-btn");
  const featuredGroup = document.getElementById("featuredGroup");
  const featuredGrid = document.getElementById("featuredGrid");
  const moreGroup = document.getElementById("moreGroup");
  const moreGrid = document.getElementById("moreGrid");
  const filterStatus = document.getElementById("filterStatus");

  const filterLabels = {
    all: "projects",
    freelance: "Freelance projects",
    m3: "M3 Technologies projects",
    evolutionwing: "EvolutionWing projects",
    opensource: "Open Source projects",
  };

  function applyFilter(filter) {
    const featuredItems = featuredGrid ? Array.from(featuredGrid.querySelectorAll("li")) : [];
    const moreItems = moreGrid ? Array.from(moreGrid.querySelectorAll("li")) : [];
    let visibleFeatured = 0;
    let visibleMore = 0;

    featuredItems.forEach((item) => {
      const match = filter === "all" || item.dataset.category === filter;
      item.hidden = !match;
      if (match) visibleFeatured++;
    });

    moreItems.forEach((item) => {
      const match = filter === "all" || item.dataset.category === filter;
      item.hidden = !match;
      if (match) visibleMore++;
    });

    if (featuredGroup) {
      featuredGroup.hidden = visibleFeatured === 0;
    }

    if (featuredGrid) {
      featuredGrid.classList.remove("count-1", "count-2");
      if (visibleFeatured === 1) featuredGrid.classList.add("count-1");
      if (visibleFeatured === 2) featuredGrid.classList.add("count-2");
    }

    if (moreGroup) {
      moreGroup.hidden = visibleMore === 0;
    }

    if (filterStatus) {
      const total = visibleFeatured + visibleMore;
      const label = filterLabels[filter] || "projects";
      filterStatus.textContent = `Showing ${total} ${label}`;
    }

    filterBtns.forEach((btn) => {
      const active = btn.dataset.filter === filter;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-pressed", String(active));
    });
  }

  filterBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      applyFilter(btn.dataset.filter || "all");
    });
  });

  /* -------------------------------------------------------
     5. RENDER PORTFOLIO FROM data/resume.json
  ------------------------------------------------------- */
  function createProjectCardItem(item, isFeatured) {
    const li = document.createElement("li");
    li.dataset.category = item.employerId || "opensource";
    if (isFeatured) li.dataset.featured = "true";

    const article = el(
      "article",
      isFeatured
        ? "project-card glass-card featured-card glass-interactive"
        : "project-card glass-card glass-interactive"
    );

    const tags = el("div", "project-tags");
    if (isFeatured) {
      tags.appendChild(el("span", "pill pill-accent", "Featured"));
    }
    if (item.platformLabel) {
      tags.appendChild(el("span", "pill", item.platformLabel));
    }
    const metaLabel = item.period
      ? `${item.categoryLabel} · ${item.period}`
      : item.categoryLabel;
    if (metaLabel) {
      tags.appendChild(el("span", "pill pill-muted", metaLabel));
    }

    article.appendChild(tags);
    article.appendChild(el("h4", "", item.name));
    article.appendChild(el("p", "card-desc", item.description));

    if (item.url) {
      const actions = el("div", "project-actions");
      const link = document.createElement("a");
      link.href = item.url;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.className = isFeatured ? "btn btn-primary btn-sm" : "btn btn-glass btn-sm";
      if (item.ctaIcon) link.appendChild(iconEl(item.ctaIcon));
      link.appendChild(el("span", "", item.ctaLabel || "Open"));
      actions.appendChild(link);
      article.appendChild(actions);
    }

    li.appendChild(article);
    return li;
  }

  function renderPortfolioData(data) {
    const profile = data.profile || {};
    const contact = data.contact || {};

    // Document metadata
    if (profile.name && profile.headline) {
      document.title = `${profile.name} – ${profile.headline}`;
    }
    const metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc && profile.summary) {
      metaDesc.setAttribute("content", profile.summary);
    }

    // Brand, Hero & Footer
    const navBrand = document.getElementById("navBrand");
    if (navBrand) navBrand.textContent = profile.name || "";

    const heroAvatar = document.getElementById("heroAvatar");
    if (heroAvatar) {
      if (profile.avatar) heroAvatar.src = profile.avatar;
      heroAvatar.alt = profile.name || "";
    }

    const heroName = document.getElementById("heroName");
    if (heroName) heroName.textContent = profile.name || "";

    const heroHeadline = document.getElementById("heroHeadline");
    if (heroHeadline) heroHeadline.textContent = profile.headline || "";

    const heroValue = document.getElementById("heroValue");
    if (heroValue) heroValue.textContent = profile.valueStatement || "";

    const heroSocials = document.getElementById("heroSocials");
    if (heroSocials) {
      heroSocials.innerHTML = "";
      (contact.socials || []).forEach((s) => {
        const a = document.createElement("a");
        a.href = s.url;
        a.target = "_blank";
        a.rel = "noopener noreferrer";
        a.className = "social-btn";
        a.setAttribute("aria-label", s.label);
        a.appendChild(iconEl(s.icon));
        heroSocials.appendChild(a);
      });
    }

    const footerName = document.getElementById("footerName");
    if (footerName) footerName.textContent = profile.name || "";

    // About
    const aboutText = document.getElementById("aboutText");
    if (aboutText) aboutText.textContent = profile.summary || "";

    // Skills
    const skillsGrid = document.getElementById("skillsGrid");
    if (skillsGrid) {
      skillsGrid.innerHTML = "";
      (data.skills || []).forEach((group) => {
        const card = el("article", "skill-group glass-card glass-interactive");
        const header = el("div", "skill-group-header");
        const iconWrap = el("span", "skill-icon");
        iconWrap.setAttribute("aria-hidden", "true");
        iconWrap.appendChild(iconEl(group.icon || "fas fa-code"));
        header.appendChild(iconWrap);
        header.appendChild(el("h3", "", group.category));
        card.appendChild(header);

        const list = el("ul", "chip-list");
        (group.items || []).forEach((skill) => {
          list.appendChild(el("li", "chip", skill));
        });
        card.appendChild(list);
        skillsGrid.appendChild(card);
      });
    }

    // Experience
    const experienceTimeline = document.getElementById("experienceTimeline");
    if (experienceTimeline) {
      experienceTimeline.innerHTML = "";
      (data.experience || []).forEach((role) => {
        const item = el("article", "timeline-item");
        const card = el("div", "timeline-card glass-card glass-interactive");

        const header = el("div", "job-header");
        const titleWrap = document.createElement("div");
        titleWrap.appendChild(el("h3", "", role.role));
        titleWrap.appendChild(el("p", "company", role.company));
        header.appendChild(titleWrap);
        header.appendChild(el("span", "date-pill", role.period));
        card.appendChild(header);

        const details = el("ul", "job-details");
        (role.highlights || []).forEach((h) => {
          const text = typeof h === "string" ? h : h.text;
          if (text) details.appendChild(el("li", "", text));
        });
        card.appendChild(details);

        item.appendChild(card);
        experienceTimeline.appendChild(item);
      });
    }

    // Portfolio (Featured + More + Open Source)
    const portfolioSubtitle = document.getElementById("portfolioSubtitle");
    if (portfolioSubtitle) portfolioSubtitle.textContent = profile.portfolioSubtitle || "";

    if (featuredGrid && moreGrid) {
      featuredGrid.innerHTML = "";
      moreGrid.innerHTML = "";

      const featuredProjects = (data.projects || []).filter((p) => p.featured);
      const otherProjects = (data.projects || []).filter((p) => !p.featured);
      const openSourceItems = (data.openSource || []).map((os) => ({
        ...os,
        employerId: "opensource",
      }));

      featuredProjects.forEach((proj) => {
        featuredGrid.appendChild(createProjectCardItem(proj, true));
      });

      otherProjects.forEach((proj) => {
        moreGrid.appendChild(createProjectCardItem(proj, false));
      });

      openSourceItems.forEach((os) => {
        moreGrid.appendChild(createProjectCardItem(os, false));
      });

      applyFilter("all");
    }

    // Education
    const educationTimeline = document.getElementById("educationTimeline");
    if (educationTimeline) {
      educationTimeline.innerHTML = "";
      (data.education || []).forEach((edu) => {
        const item = el("article", "timeline-item");
        const card = el("div", "timeline-card glass-card glass-interactive");
        const header = el("div", "job-header");
        const titleWrap = document.createElement("div");
        titleWrap.appendChild(el("h3", "", edu.degree));
        titleWrap.appendChild(el("p", "company", edu.institution));
        header.appendChild(titleWrap);
        header.appendChild(el("span", "date-pill", edu.period));
        card.appendChild(header);
        item.appendChild(card);
        educationTimeline.appendChild(item);
      });
    }

    // Technical Writing
    const articlesGrid = document.getElementById("articlesGrid");
    if (articlesGrid) {
      articlesGrid.innerHTML = "";
      (data.articles || []).forEach((article) => {
        const li = document.createElement("li");
        const link = document.createElement("a");
        link.href = article.url;
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        link.className = "article-card glass-card glass-interactive";

        const top = el("div", "article-top");
        const iconWrap = el("span", "article-icon");
        iconWrap.setAttribute("aria-hidden", "true");
        iconWrap.appendChild(iconEl("fas fa-book-open"));
        top.appendChild(iconWrap);
        top.appendChild(iconEl("fas fa-arrow-up-right-from-square external-cue"));

        link.appendChild(top);
        link.appendChild(el("h3", "", article.title));
        link.appendChild(el("p", "card-desc", article.description));
        li.appendChild(link);
        articlesGrid.appendChild(li);
      });
    }

    // Contact
    const contactGrid = document.getElementById("contactGrid");
    if (contactGrid) {
      contactGrid.innerHTML = "";

      if (contact.email) {
        const a = document.createElement("a");
        a.href = `mailto:${contact.email}`;
        a.className = "contact-item glass-card glass-interactive";
        const iconWrap = el("span", "contact-icon");
        iconWrap.setAttribute("aria-hidden", "true");
        iconWrap.appendChild(iconEl("fas fa-envelope"));
        const body = document.createElement("div");
        body.appendChild(el("span", "contact-label", "Email"));
        body.appendChild(el("span", "contact-value", contact.email));
        a.appendChild(iconWrap);
        a.appendChild(body);
        contactGrid.appendChild(a);
      }

      if (contact.phone) {
        const a = document.createElement("a");
        a.href = `tel:${contact.phoneHref || contact.phone}`;
        a.className = "contact-item glass-card glass-interactive";
        const iconWrap = el("span", "contact-icon");
        iconWrap.setAttribute("aria-hidden", "true");
        iconWrap.appendChild(iconEl("fas fa-phone"));
        const body = document.createElement("div");
        body.appendChild(el("span", "contact-label", "Phone"));
        body.appendChild(el("span", "contact-value", contact.phone));
        a.appendChild(iconWrap);
        a.appendChild(body);
        contactGrid.appendChild(a);
      }

      (contact.socials || [])
        .filter((s) => s.showInContact)
        .forEach((s) => {
          const a = document.createElement("a");
          a.href = s.url;
          a.target = "_blank";
          a.rel = "noopener noreferrer";
          a.className = "contact-item glass-card glass-interactive";
          const iconWrap = el("span", "contact-icon");
          iconWrap.setAttribute("aria-hidden", "true");
          iconWrap.appendChild(iconEl(s.icon));
          const body = document.createElement("div");
          body.appendChild(el("span", "contact-label", s.label));
          body.appendChild(el("span", "contact-value", s.display || s.url));
          a.appendChild(iconWrap);
          a.appendChild(body);
          contactGrid.appendChild(a);
        });

      if (contact.location) {
        const div = el("div", "contact-item glass-card");
        const iconWrap = el("span", "contact-icon");
        iconWrap.setAttribute("aria-hidden", "true");
        iconWrap.appendChild(iconEl("fas fa-location-dot"));
        const body = document.createElement("div");
        body.appendChild(el("span", "contact-label", "Location"));
        body.appendChild(el("span", "contact-value", contact.location));
        div.appendChild(iconWrap);
        div.appendChild(body);
        contactGrid.appendChild(div);
      }
    }

    attachLightFollow(document);
    updateActiveSectionOnScroll();
  }

  function fetchResumeData() {
    if (resumeData) return Promise.resolve(resumeData);
    if (!dataLoadPromise) {
      dataLoadPromise = fetch(DATA_URL, { cache: "no-cache" })
        .then((res) => {
          if (!res.ok) {
            throw new Error(`HTTP ${res.status}`);
          }
          return res.json();
        })
        .then((json) => {
          resumeData = json;
          return json;
        })
        .catch((err) => {
          dataLoadPromise = null;
          throw err;
        });
    }
    return dataLoadPromise;
  }

  /* -------------------------------------------------------
     6. DOWNLOAD RESUME BUTTON (On-Demand PDF Generation)
  ------------------------------------------------------- */
  const downloadBtn = document.getElementById("downloadResumeBtn");
  const resumeStatus = document.getElementById("resumeStatus");

  function setStatus(message, opts) {
    if (!resumeStatus) return;
    const options = opts || {};
    resumeStatus.hidden = !message;
    resumeStatus.classList.toggle("is-error", Boolean(options.isError));
    resumeStatus.textContent = "";

    if (!message) return;

    resumeStatus.appendChild(document.createTextNode(message));
    if (options.linkHref && options.linkText) {
      resumeStatus.appendChild(document.createTextNode(" "));
      const a = document.createElement("a");
      a.href = options.linkHref;
      a.target = "_blank";
      a.rel = "noopener";
      if (options.downloadName) a.download = options.downloadName;
      a.textContent = options.linkText;
      resumeStatus.appendChild(a);
    }
  }

  function setButtonLoading(loading) {
    if (!downloadBtn) return;
    downloadBtn.disabled = loading;
    downloadBtn.classList.toggle("is-loading", loading);
    downloadBtn.setAttribute("aria-busy", String(loading));
    const icon = downloadBtn.querySelector("i");
    const label = downloadBtn.querySelector("span");
    if (icon) {
      icon.className = loading ? "fas fa-spinner fa-spin" : "fas fa-download";
    }
    if (label) {
      label.textContent = loading ? "Generating PDF..." : "Download Resume";
    }
  }

  if (downloadBtn) {
    downloadBtn.addEventListener("click", async () => {
      if (downloadBtn.disabled) return;
      setButtonLoading(true);
      setStatus("Generating ATS-friendly PDF...");

      try {
        if (!window.ResumePDF) {
          throw new Error("PDF generator module is unavailable.");
        }
        const data = await fetchResumeData();
        const result = await window.ResumePDF.generateAndDownloadResume(data);

        if (result.isIOS) {
          setStatus("Your resume PDF is ready.", {
            linkHref: result.blobUrl,
            linkText: `Open / Save ${result.filename}`,
            downloadName: result.filename,
          });
        } else {
          setStatus(`Downloaded ${result.filename}.`, {
            linkHref: result.blobUrl,
            linkText: "Open PDF",
            downloadName: result.filename,
          });
        }
      } catch (err) {
        setStatus(
          "Could not generate the resume PDF right now. Please check your connection and try again.",
          { isError: true }
        );
      } finally {
        setButtonLoading(false);
      }
    });
  }

  /* -------------------------------------------------------
     7. GENTLE SCROLL REVEALS
  ------------------------------------------------------- */
  const revealEls = document.querySelectorAll(".reveal");

  if (!prefersReducedMotion.matches && "IntersectionObserver" in window) {
    root.classList.add("js-ready");

    const revealObserver = new IntersectionObserver(
      (entries, observer) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-revealed");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.01, rootMargin: "0px 0px -24px 0px" }
    );

    revealEls.forEach((elNode) => revealObserver.observe(elNode));
  } else {
    revealEls.forEach((elNode) => elNode.classList.add("is-revealed"));
  }

  /* -------------------------------------------------------
     8. INITIALIZE PAGE DATA
  ------------------------------------------------------- */
  attachLightFollow(document);

  fetchResumeData()
    .then((data) => {
      renderPortfolioData(data);
    })
    .catch(() => {
      const errBox = document.getElementById("loadError");
      if (errBox) {
        errBox.textContent =
          "Unable to load portfolio data (data/resume.json). If opening directly from disk, please run via a local web server.";
        errBox.hidden = false;
      }
    });
})();
