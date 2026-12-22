/* =========================================================
   ATS-Friendly A4 Resume PDF Generator (pdfmake@0.2.15)
   Single column • Black text • Built-in Helvetica (no ligatures)
   Real selectable text & clickable full URLs • Lazy-loaded on click
========================================================= */

(function (global) {
  "use strict";

  const PDFMAKE_VERSION = "0.2.15";
  const PDFMAKE_SCRIPT = `https://cdn.jsdelivr.net/npm/pdfmake@${PDFMAKE_VERSION}/build/pdfmake.min.js`;

  // Built-in standard PDF Type1 Helvetica (WinAnsiEncoding) has no OpenType ligatures (fi, fl, ff)
  const PDF_FONTS = {
    Helvetica: {
      normal: "Helvetica",
      bold: "Helvetica-Bold",
      italics: "Helvetica-Oblique",
      bolditalics: "Helvetica-BoldOblique",
    },
  };

  // A4 width = 595.28pt, 0.75 in margins = 54pt => 487.28pt printable width
  const MARGIN_X_PT = 54;
  const MARGIN_Y_PT = 54;
  const CONTENT_WIDTH_PT = 595.28 - MARGIN_X_PT * 2;

  let pdfMakeLoadPromise = null;

  function isIncluded(item) {
    return item && item.showInResume !== false;
  }

  function getResumeText(item, fallbackField) {
    if (typeof item === "string") return item;
    if (item && typeof item.resumeText === "string" && item.resumeText.trim()) {
      return item.resumeText.trim();
    }
    return item && item[fallbackField] ? String(item[fallbackField]) : "";
  }

  function sectionHeader(title) {
    return {
      stack: [
        {
          text: title.toUpperCase(),
          style: "sectionHeading",
          margin: [0, 8, 0, 2],
        },
        {
          canvas: [
            {
              type: "line",
              x1: 0,
              y1: 0,
              x2: CONTENT_WIDTH_PT,
              y2: 0,
              lineWidth: 0.6,
              lineColor: "#000000",
            },
          ],
          margin: [0, 0, 0, 4],
        },
      ],
    };
  }

  function buildSectionWithItems(title, items) {
    if (!items || !items.length) return [];
    // Glue section heading to its first item so headings never orphan at page bottom
    return [
      {
        stack: [sectionHeader(title), items[0]],
        unbreakable: true,
      },
      ...items.slice(1),
    ];
  }

  function buildResumeDocDefinition(data) {
    const profile = data.profile || {};
    const contact = data.contact || {};
    const skills = (data.skills || []).filter(isIncluded);
    const experience = (data.experience || []).filter(isIncluded);
    const projects = (data.projects || []).filter(isIncluded);
    const openSource = (data.openSource || []).filter(isIncluded);
    const articles = (data.articles || []).filter(isIncluded);
    const education = (data.education || []).filter(isIncluded);
    const socials = (contact.socials || []).filter(isIncluded);

    const content = [];

    // 1. Name and Headline
    content.push({
      text: profile.name || "",
      style: "name",
      margin: [0, 0, 0, 2],
    });
    content.push({
      text: profile.headline || "",
      style: "headline",
      margin: [0, 0, 0, 4],
    });

    // 2. Contact (single column, full clickable URLs)
    const primaryContactParts = [];
    if (contact.email) {
      primaryContactParts.push({
        text: contact.email,
        link: `mailto:${contact.email}`,
        decoration: "underline",
      });
    }
    if (contact.phone) {
      if (primaryContactParts.length) primaryContactParts.push("  |  ");
      primaryContactParts.push(contact.phone);
    }
    if (contact.location) {
      if (primaryContactParts.length) primaryContactParts.push("  |  ");
      primaryContactParts.push(contact.location);
    }
    if (primaryContactParts.length) {
      content.push({
        text: primaryContactParts,
        style: "contactLine",
        margin: [0, 0, 0, 2],
      });
    }

    if (socials.length) {
      for (let i = 0; i < socials.length; i += 2) {
        const pair = socials.slice(i, i + 2);
        const lineParts = [];
        pair.forEach((s, idx) => {
          if (idx > 0) lineParts.push("  |  ");
          lineParts.push({ text: `${s.label}: `, bold: true });
          lineParts.push({
            text: s.url,
            link: s.url,
            decoration: "underline",
          });
        });
        content.push({
          text: lineParts,
          style: "contactLine",
          margin: [0, 0, 0, i + 2 >= socials.length ? 3 : 2],
        });
      }
    }

    // 3. Professional Summary
    const summaryText = getResumeText(profile, "summary");
    if (summaryText) {
      content.push(
        ...buildSectionWithItems("Professional Summary", [
          {
            text: summaryText,
            margin: [0, 0, 0, 2],
          },
        ])
      );
    }

    // 4. Technical Skills
    if (skills.length) {
      const skillLines = skills.map((group) => {
        const value =
          typeof group.resumeText === "string" && group.resumeText.trim()
            ? group.resumeText.trim()
            : (group.items || []).join(", ");
        return {
          text: [
            { text: `${group.category}: `, bold: true },
            value,
          ],
          margin: [0, 0, 0, 2],
        };
      });
      content.push(...buildSectionWithItems("Technical Skills", skillLines));
    }

    // 5. Professional Experience (projects described once as bullets under each employer)
    if (experience.length) {
      const expBlocks = [];

      experience.forEach((role, roleIdx) => {
        const roleHeader = {
          text: [
            { text: role.role, bold: true },
            ` — ${role.company}  (${role.period})`,
          ],
          style: "roleHeading",
          margin: [0, roleIdx === 0 ? 0 : 6, 0, 2.5],
        };

        const bulletNodes = [];

        // Non-project role highlights
        (role.highlights || [])
          .filter((h) => (typeof h === "string" ? true : isIncluded(h)))
          .map((h) => getResumeText(h, "text"))
          .filter(Boolean)
          .forEach((bulletText) => {
            bulletNodes.push({
              text: `•  ${bulletText}`,
              margin: [8, 0, 0, 2],
            });
          });

        // Employer projects directly as bullets (no separate "Projects:" subheading)
        projects
          .filter((p) => p.employerId === role.id)
          .forEach((proj) => {
            const desc = getResumeText(proj, "description");
            const periodSuffix = proj.period ? ` (${proj.period})` : "";
            const parts = [
              "•  ",
              { text: `${proj.name}${periodSuffix}: `, bold: true },
              desc,
            ];
            if (proj.url) {
              parts.push(" ");
              parts.push({
                text: proj.url,
                link: proj.url,
                decoration: "underline",
              });
            }
            bulletNodes.push({
              text: parts,
              margin: [8, 0, 0, 2],
            });
          });

        if (bulletNodes.length) {
          // Glue role heading to its first bullet across page breaks
          expBlocks.push({
            stack: [roleHeader, bulletNodes[0]],
            unbreakable: true,
          });
          bulletNodes.slice(1).forEach((node) => {
            expBlocks.push({
              stack: [node],
              unbreakable: true,
            });
          });
        } else {
          expBlocks.push(roleHeader);
        }
      });

      content.push(...buildSectionWithItems("Professional Experience", expBlocks));
    }

    // 6. Open Source
    if (openSource.length) {
      const osBlocks = openSource.map((item) => {
        const desc = getResumeText(item, "description");
        const parts = [{ text: `${item.name}: `, bold: true }, desc];
        if (item.url) {
          parts.push(" ");
          parts.push({
            text: item.url,
            link: item.url,
            decoration: "underline",
          });
        }
        return {
          stack: [
            {
              text: parts,
              margin: [0, 0, 0, 2.5],
            },
          ],
          unbreakable: true,
        };
      });
      content.push(...buildSectionWithItems("Open Source", osBlocks));
    }

    // 7. Technical Articles
    if (articles.length) {
      const articleBlocks = articles.map((article) => {
        const desc = getResumeText(article, "description");
        const parts = [{ text: `${article.title}: `, bold: true }, desc];
        if (article.url) {
          parts.push(" ");
          parts.push({
            text: article.url,
            link: article.url,
            decoration: "underline",
          });
        }
        return {
          stack: [
            {
              text: parts,
              margin: [0, 0, 0, 2.5],
            },
          ],
          unbreakable: true,
        };
      });
      content.push(...buildSectionWithItems("Technical Articles", articleBlocks));
    }

    // 8. Education and Certifications
    if (education.length) {
      const eduBlocks = education.map((edu) => ({
        stack: [
          {
            text: [
              { text: edu.degree, bold: true },
              ` — ${edu.institution} (${edu.period})`,
            ],
            margin: [0, 0, 0, 2],
          },
        ],
        unbreakable: true,
      }));
      content.push(
        ...buildSectionWithItems("Education and Certifications", eduBlocks)
      );
    }

    return {
      pageSize: "A4",
      pageMargins: [MARGIN_X_PT, MARGIN_Y_PT, MARGIN_X_PT, MARGIN_Y_PT],
      info: {
        title: `${profile.name || "Resume"} - Resume`,
        author: profile.name || "",
        subject: profile.headline || "",
      },
      defaultStyle: {
        font: "Helvetica",
        fontSize: 10.5,
        lineHeight: 1.2,
        color: "#000000",
      },
      styles: {
        name: {
          fontSize: 16.5,
          bold: true,
          color: "#000000",
        },
        headline: {
          fontSize: 10.5,
          bold: true,
          color: "#000000",
        },
        contactLine: {
          fontSize: 9.8,
          color: "#000000",
        },
        sectionHeading: {
          fontSize: 10.5,
          bold: true,
          color: "#000000",
        },
        roleHeading: {
          fontSize: 10.5,
          color: "#000000",
        },
      },
      content,
    };
  }

  function loadScript(src) {
    return new Promise((resolve, reject) => {
      const existing = document.querySelector(`script[src="${src}"]`);
      if (existing) {
        if (existing.dataset.loaded === "true") {
          resolve();
          return;
        }
        existing.addEventListener("load", () => resolve(), { once: true });
        existing.addEventListener(
          "error",
          () => reject(new Error(`Failed to load ${src}`)),
          { once: true }
        );
        return;
      }

      const script = document.createElement("script");
      script.src = src;
      script.async = true;
      script.crossOrigin = "anonymous";
      script.addEventListener(
        "load",
        () => {
          script.dataset.loaded = "true";
          resolve();
        },
        { once: true }
      );
      script.addEventListener(
        "error",
        () => reject(new Error(`Failed to load ${src}`)),
        { once: true }
      );
      document.head.appendChild(script);
    });
  }

  function loadPdfMake() {
    if (global.pdfMake && typeof global.pdfMake.createPdf === "function") {
      global.pdfMake.fonts = PDF_FONTS;
      return Promise.resolve(global.pdfMake);
    }

    if (!pdfMakeLoadPromise) {
      pdfMakeLoadPromise = loadScript(PDFMAKE_SCRIPT)
        .then(() => {
          if (!global.pdfMake || typeof global.pdfMake.createPdf !== "function") {
            throw new Error("pdfmake did not initialize properly.");
          }
          global.pdfMake.fonts = PDF_FONTS;
          return global.pdfMake;
        })
        .catch((err) => {
          pdfMakeLoadPromise = null;
          throw err;
        });
    }

    return pdfMakeLoadPromise;
  }

  function isIOSSafari() {
    const ua = navigator.userAgent || "";
    const isIOSDevice =
      /iPad|iPhone|iPod/.test(ua) ||
      (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    const isSafari = /Safari/.test(ua) && !/CriOS|FxiOS|OPiOS|EdgiOS/.test(ua);
    return isIOSDevice && isSafari;
  }

  let activeBlobUrl = null;

  function triggerBlobDownload(blob, filename) {
    if (activeBlobUrl) {
      URL.revokeObjectURL(activeBlobUrl);
      activeBlobUrl = null;
    }

    const blobUrl = URL.createObjectURL(blob);
    activeBlobUrl = blobUrl;

    const link = document.createElement("a");
    link.href = blobUrl;
    link.download = filename;
    link.rel = "noopener";
    link.style.display = "none";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    return blobUrl;
  }

  async function generateAndDownloadResume(data) {
    const filename =
      (data && data.profile && data.profile.resumeFilename) ||
      "Izaan_Saleem_Resume.pdf";
    const pdfMake = await loadPdfMake();
    const docDefinition = buildResumeDocDefinition(data);

    const blob = await new Promise((resolve, reject) => {
      try {
        pdfMake.createPdf(docDefinition, null, PDF_FONTS).getBlob((result) => {
          if (result) resolve(result);
          else reject(new Error("Empty PDF output."));
        });
      } catch (err) {
        reject(err);
      }
    });

    const blobUrl = triggerBlobDownload(blob, filename);

    return {
      filename,
      blobUrl,
      isIOS: isIOSSafari(),
    };
  }

  const api = {
    PDFMAKE_VERSION,
    PDF_FONTS,
    buildResumeDocDefinition,
    loadPdfMake,
    generateAndDownloadResume,
  };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  } else {
    global.ResumePDF = api;
  }
})(typeof window !== "undefined" ? window : globalThis);
