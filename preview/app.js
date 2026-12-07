(() => {
  const htmlEl = document.documentElement;
  const themeToggle = document.getElementById("themeToggle");
  const themeLabel = document.getElementById("themeLabel");
  const profileImg = document.getElementById("profileSvgImg");
  const snakeImg = document.getElementById("snakeSvgImg");
  const copyEmbedBtn = document.getElementById("copyEmbedBtn");
  const toastEl = document.getElementById("toast");

  const views = {
    profile: document.getElementById("viewProfile"),
    snake: document.getElementById("viewSnake"),
    telemetry: document.getElementById("viewTelemetry"),
  };

  let activeTheme = "dark";
  let toastTimer = null;

  function showToast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add("visible");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove("visible"), 2400);
  }

  const CARD_SLUGS = {
    IamMak: "portfolio",
    TabTrail: "tabtrail",
    scamshield: "scamshield",
    KubeAgent: "kubeagent",
    "gst-recon-agent": "recon-agent",
    "b2b-vendor-onboarding-compliance-ojt-sem1-pst": "vendor-ojt",
  };

  function renderProjectCards(theme) {
    const projectsGrid = document.getElementById("projectsLinksGrid");
    const cfg = window.__PROFILE_PREVIEW_DATA__?.config;
    if (!projectsGrid || !cfg || !Array.isArray(cfg.featuredProjects)) return;
    projectsGrid.innerHTML = cfg.featuredProjects
      .map((p) => {
        const slug = CARD_SLUGS[p.id];
        if (slug) {
          return `<a class="project-card-link" href="${p.url}" target="_blank" rel="noreferrer"><img src="../dist/cards/${slug}-${theme}.svg" alt="${p.name}" /></a>`;
        }
        return `<a class="project-pill" href="${p.url}" target="_blank" rel="noreferrer"><strong>${p.name}</strong><span>${p.tagline}</span></a>`;
      })
      .join("");
  }

  function renderSocialCards(theme) {
    const socialsRow = document.getElementById("socialLinksRow");
    const cfg = window.__PROFILE_PREVIEW_DATA__?.config;
    if (!socialsRow || !cfg || !Array.isArray(cfg.socials)) return;
    const groups = new Map();
    for (const s of cfg.socials) {
      const g = s.group || "Other";
      if (!groups.has(g)) groups.set(g, []);
      groups.get(g).push(s);
    }
    socialsRow.innerHTML = Array.from(groups.entries())
      .map(
        ([groupName, items]) => `
        <div class="social-group">
          <div class="social-group-title">${groupName}</div>
          <div class="social-group-items">
            ${items
              .map(
                (s) =>
                  `<a class="social-svg-link" href="${s.url}" target="_blank" rel="noreferrer"><img src="../dist/socials/${s.id}-${theme}.svg" alt="${s.label} — ${s.handle}" /></a>`
              )
              .join("")}
          </div>
        </div>`
      )
      .join("");
  }

  function applyTheme(nextTheme) {
    activeTheme = nextTheme;
    htmlEl.setAttribute("data-theme", nextTheme);
    if (themeLabel) {
      themeLabel.textContent = `Theme: ${nextTheme === "dark" ? "Dark" : "Light"}`;
    }
    if (profileImg) {
      profileImg.src = `../dist/profile-${nextTheme}.svg?t=${Date.now()}`;
    }
    if (snakeImg) {
      snakeImg.src = `../dist/snake-${nextTheme}.svg?t=${Date.now()}`;
    }
    renderProjectCards(nextTheme);
    renderSocialCards(nextTheme);
  }

  function switchView(target) {
    Object.entries(views).forEach(([key, el]) => {
      if (el) el.classList.toggle("hidden", key !== target);
    });
    document.querySelectorAll(".seg-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.view === target);
    });
  }

  if (themeToggle) {
    themeToggle.addEventListener("click", () => {
      applyTheme(activeTheme === "dark" ? "light" : "dark");
    });
  }

  document.querySelectorAll(".seg-btn").forEach((btn) => {
    btn.addEventListener("click", () => switchView(btn.dataset.view));
  });

  document.addEventListener("keydown", (e) => {
    if (
      e.key.toLowerCase() === "t" &&
      !["INPUT", "TEXTAREA"].includes(document.activeElement?.tagName || "")
    ) {
      applyTheme(activeTheme === "dark" ? "light" : "dark");
    }
  });

  if (copyEmbedBtn) {
    copyEmbedBtn.addEventListener("click", async () => {
      const snippet = `<picture>\n  <source media="(prefers-color-scheme: dark)" srcset="./dist/profile-dark.svg" />\n  <source media="(prefers-color-scheme: light)" srcset="./dist/profile-light.svg" />\n  <img alt="@itsmaazdev GitHub Terminal Profile" src="./dist/profile-dark.svg" width="100%" />\n</picture>`;
      try {
        await navigator.clipboard.writeText(snippet);
        showToast("Copied GitHub README <picture> snippet!");
      } catch {
        showToast("Copy blocked by browser permissions.");
      }
    });
  }

  const data = window.__PROFILE_PREVIEW_DATA__;
  if (data) {
    const { config, snapshot, analytics } = data;
    const setText = (id, value) => {
      const el = document.getElementById(id);
      if (el && value !== undefined && value !== null) el.textContent = String(value);
    };

    setText("profileName", snapshot?.user?.name || config.displayName);
    setText("profileHandle", `@${config.username}`);
    const rawBio = snapshot?.user?.bio || "";
    const cleanBio = rawBio.endsWith("contribute")
      ? "CS undergrad at Polaris School of Technology, Bengaluru. Building AI-native tools, cloud systems, and scalable web apps."
      : rawBio || config.subheadline;
    setText("profileBio", cleanBio);
    setText("sidebarStatus", config.statusPill);
    setText("statFollowers", snapshot?.user?.followers ?? 4);
    setText("statFollowing", snapshot?.user?.following ?? 17);
    setText("statRepos", snapshot?.user?.publicRepos ?? 30);
    setText(
      "renderMeta",
      `Source: ${snapshot?.source || "snapshot"} · Generated ${(data.generatedAt || "").slice(0, 10)}`
    );

    const quickMetrics = document.getElementById("quickMetrics");
    if (quickMetrics && analytics) {
      quickMetrics.innerHTML = [
        ["Contribs (1y)", analytics.totalContributions],
        ["Scorecard", `${analytics.scorecard.rank} (${analytics.scorecard.total})`],
        ["Best Day", `${analytics.bestDayCount}/day`],
        ["Longest Streak", `${analytics.longestStreak} days`],
      ]
        .map(
          ([k, v]) =>
            `<div class="metric-cell"><span>${k}</span><strong>${v}</strong></div>`
        )
        .join("");
    }

    renderProjectCards(activeTheme);
    renderSocialCards(activeTheme);

    const telemetryJson = document.getElementById("telemetryJson");
    if (telemetryJson) {
      telemetryJson.textContent = JSON.stringify(data, null, 2);
    }
  }
})();
