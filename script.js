/* =========================================================
   Apple Liquid Glass Portfolio Interactions
   Theme • Mobile Menu • Active Nav • Filters • Light Follow
========================================================= */

(function () {
  "use strict";

  const root = document.documentElement;
  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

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
      themeToggle.innerHTML = isDark
        ? '<i class="fas fa-sun" aria-hidden="true"></i>'
        : '<i class="fas fa-moon" aria-hidden="true"></i>';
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
  const navShell = document.querySelector(".nav-shell");

  function setMenuOpen(open) {
    if (!menuToggle || !mobileMenu) return;
    menuToggle.setAttribute("aria-expanded", String(open));
    menuToggle.setAttribute(
      "aria-label",
      open ? "Close navigation menu" : "Open navigation menu"
    );
    menuToggle.innerHTML = open
      ? '<i class="fas fa-xmark" aria-hidden="true"></i>'
      : '<i class="fas fa-bars" aria-hidden="true"></i>';

    if (open) {
      mobileMenu.hidden = false;
      requestAnimationFrame(() => mobileMenu.classList.add("is-open"));
    } else {
      mobileMenu.classList.remove("is-open");
      const finishClose = () => {
        if (!mobileMenu.classList.contains("is-open")) {
          mobileMenu.hidden = true;
        }
      };
      if (prefersReducedMotion.matches) {
        finishClose();
      } else {
        window.setTimeout(finishClose, 240);
      }
    }
  }

  if (menuToggle && mobileMenu) {
    menuToggle.addEventListener("click", () => {
      const isOpen = menuToggle.getAttribute("aria-expanded") === "true";
      setMenuOpen(!isOpen);
    });

    document.addEventListener("click", (e) => {
      if (
        menuToggle.getAttribute("aria-expanded") === "true" &&
        navShell &&
        !navShell.contains(e.target)
      ) {
        setMenuOpen(false);
      }
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && menuToggle.getAttribute("aria-expanded") === "true") {
        setMenuOpen(false);
        menuToggle.focus();
      }
    });

    window.addEventListener("resize", () => {
      if (window.innerWidth > 860 && menuToggle.getAttribute("aria-expanded") === "true") {
        setMenuOpen(false);
      }
    });
  }

  /* -------------------------------------------------------
     3. SMOOTH NAVIGATION & ACTIVE SECTION HIGHLIGHT
  ------------------------------------------------------- */
  const allNavLinks = document.querySelectorAll('.nav-links a, .mobile-nav-links a, .hero-cta a[href^="#"], .nav-brand');

  allNavLinks.forEach((link) => {
    const href = link.getAttribute("href");
    if (!href || !href.startsWith("#")) return;

    link.addEventListener("click", (e) => {
      const target = document.querySelector(href);
      if (!target) return;
      e.preventDefault();

      if (menuToggle && menuToggle.getAttribute("aria-expanded") === "true") {
        setMenuOpen(false);
      }

      const navBar = document.querySelector(".nav-bar");
      const offset = href === "#top" ? 0 : (navBar ? navBar.offsetHeight + 28 : 88);
      const top = Math.max(0, target.getBoundingClientRect().top + window.scrollY - offset);

      window.scrollTo({
        top,
        behavior: prefersReducedMotion.matches ? "auto" : "smooth",
      });
    });
  });

  const sections = Array.from(document.querySelectorAll("main section[id]"));
  const navAnchors = document.querySelectorAll(".nav-links a, .mobile-nav-links a");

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

    if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 24 && sections.length) {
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
  updateActiveSectionOnScroll();

  /* -------------------------------------------------------
     4. PORTFOLIO FILTERS (Featured First + Category Filter)
  ------------------------------------------------------- */
  const filterBtns = document.querySelectorAll(".filter-btn");
  const featuredGroup = document.getElementById("featuredGroup");
  const featuredGrid = document.getElementById("featuredGrid");
  const moreGroup = document.getElementById("moreGroup");
  const filterStatus = document.getElementById("filterStatus");

  const featuredItems = featuredGrid ? Array.from(featuredGrid.querySelectorAll("li")) : [];
  const moreItems = moreGroup ? Array.from(moreGroup.querySelectorAll("li")) : [];

  const filterLabels = {
    all: "projects",
    freelance: "Freelance projects",
    m3: "M3 Technologies projects",
    evolutionwing: "EvolutionWing projects",
    opensource: "Open Source projects",
  };

  function applyFilter(filter) {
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
     5. GENTLE SCROLL REVEALS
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

    revealEls.forEach((el) => revealObserver.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add("is-revealed"));
  }

  /* -------------------------------------------------------
     6. POINTER LIGHT-FOLLOW ON GLASS CARDS (Desktop only)
  ------------------------------------------------------- */
  const canHoverFine = window.matchMedia("(hover: hover) and (pointer: fine)");

  if (canHoverFine.matches && !prefersReducedMotion.matches) {
    const glassCards = document.querySelectorAll(".glass-interactive");

    glassCards.forEach((card) => {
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
     7. BACK TO TOP BUTTON
  ------------------------------------------------------- */
  const backToTopBtn = document.getElementById("backToTop");

  function updateBackToTop() {
    if (!backToTopBtn) return;
    backToTopBtn.classList.toggle("show", window.scrollY > 360);
  }

  if (backToTopBtn) {
    backToTopBtn.addEventListener("click", () => {
      window.scrollTo({
        top: 0,
        behavior: prefersReducedMotion.matches ? "auto" : "smooth",
      });
    });
    updateBackToTop();
  }
})();
