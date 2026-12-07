import { generateBlockAscii } from "./ascii.js";
import { renderSnakeOverlay, simulateContributionSnake } from "./snake.js";
import type {
  AsciiPortraitGrid,
  ComputedAnalytics,
  GitHubSnapshot,
  ProfileConfig,
  ThemeMode,
} from "./types.js";

const MONO =
  "'JetBrains Mono', 'Fira Code', 'SFMono-Regular', Menlo, Consolas, 'Liberation Mono', monospace";
const SANS =
  "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif";

export function esc(val: string | number | null | undefined): string {
  return String(val ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function truncate(str: string, maxLen: number): string {
  if (str.length <= maxLen) return str;
  return str.slice(0, Math.max(1, maxLen - 1)) + "…";
}

function dotRow(
  key: string,
  val: string,
  width: number,
  keyColor: string,
  dotColor: string,
  valColor: string
): string {
  const safeVal = truncate(val, Math.max(8, width - key.length - 4));
  const dotsLen = Math.max(2, width - key.length - safeVal.length - 2);
  const dots = ".".repeat(dotsLen);
  return `<tspan fill="${keyColor}">${esc(key)}</tspan> <tspan fill="${dotColor}">${dots}</tspan> <tspan fill="${valColor}">${esc(safeVal)}</tspan>`;
}

export interface RenderContext {
  config: ProfileConfig;
  snapshot: GitHubSnapshot;
  analytics: ComputedAnalytics;
  portrait: AsciiPortraitGrid;
  theme: ThemeMode;
}

export function renderHeader(ctx: RenderContext, x: number, y: number): string {
  const pal = ctx.config.theme[ctx.theme];
  const w = 776;
  const h = 92;

  return `
  <g transform="translate(${x}, ${y})" id="widget-header">
    <rect x="0.5" y="0.5" width="${w - 1}" height="${h - 1}" rx="0" fill="${pal.cardBg}" stroke="${pal.border}" />
    <line x1="0" y1="${h - 1}" x2="${w}" y2="${h - 1}" stroke="${pal.accentPrimary}" stroke-width="1.5" stroke-dasharray="90 220" class="sweep-line" opacity="0.85" />
    <text x="22" y="39" font-family="${MONO}" font-size="25" font-weight="700" fill="${pal.textPrimary}" letter-spacing="0.5">${esc(ctx.config.displayName)}</text>
    <text x="22" y="65" font-family="${MONO}" font-size="12.5" font-weight="500" fill="${pal.accentPrimary}">@${esc(ctx.config.username)}</text>
    <text x="114" y="65" font-family="${MONO}" font-size="12" fill="${pal.textSecondary}">·  Applied AI @ Polaris School of Tech</text>

    <rect x="${w - 262}" y="18" width="242" height="26" rx="2" fill="${pal.panelBg}" stroke="${pal.border}" />
    <circle cx="${w - 244}" cy="31" r="4" fill="${pal.accentSecondary}" class="pulse-dot" />
    <text x="${w - 232}" y="34.5" font-family="${MONO}" font-size="10.2" font-weight="600" fill="${pal.textPrimary}" letter-spacing="0.4">${esc(ctx.config.statusPill)}</text>
    <text x="${w - 20}" y="66" font-family="${MONO}" font-size="11" text-anchor="end" fill="${pal.textMuted}">[ ${esc(ctx.config.batch)} · ${esc(ctx.config.location)} ]</text>
  </g>`;
}

export function renderAsciiPortrait(
  ctx: RenderContext,
  x: number,
  y: number
): string {
  const pal = ctx.config.theme[ctx.theme];
  const w = 276;
  const h = 276;
  const { lines } = ctx.portrait;
  const isDark = ctx.theme === "dark";

  const rowsMarkup = lines
    .map((spans, idx) => {
      const py = 24 + idx * 5.75;
      const delayMs = idx * 8;
      const tspans = spans
        .map(
          (s) =>
            `<tspan fill="${isDark ? s.darkColor : s.lightColor}">${esc(s.text)}</tspan>`
        )
        .join("");
      return `<text x="14" y="${py.toFixed(1)}" font-family="${MONO}" font-size="4.85" xml:space="preserve" class="ascii-row" style="animation-delay:${delayMs}ms">${tspans}</text>`;
    })
    .join("\n      ");

  return `
  <g transform="translate(${x}, ${y})" id="widget-ascii-portrait">
    <defs>
      <clipPath id="portrait-clip-${ctx.theme}">
        <rect x="6" y="6" width="${w - 12}" height="${h - 12}" rx="4" />
      </clipPath>
    </defs>
    <rect x="0.5" y="0.5" width="${w - 1}" height="${h - 1}" rx="6" fill="${pal.cardBg}" stroke="${pal.border}" />
    <g clip-path="url(#portrait-clip-${ctx.theme})">
      ${rowsMarkup}
    </g>
    <rect x="6" y="6" width="84" height="16" rx="3" fill="${pal.panelBg}" opacity="0.88" stroke="${pal.border}" stroke-width="0.6" />
    <text x="13" y="17" font-family="${MONO}" font-size="8.5" font-weight="600" fill="${pal.accentPrimary}">AVATAR.ASCII</text>
  </g>`;
}

export function renderNeofetch(
  ctx: RenderContext,
  x: number,
  y: number
): string {
  const pal = ctx.config.theme[ctx.theme];
  const w = 484;
  const h = 276;
  const cols = 54;
  const u = ctx.snapshot.user;
  const a = ctx.analytics;
  const topLangNames = a.languageBreakdown
    .slice(0, 4)
    .map((l) => l.name)
    .join(", ");

  const rows: Array<{ y: number; content: string }> = [
    {
      y: 34,
      content: `<tspan fill="${pal.border}">─</tspan> <tspan fill="${pal.accentPrimary}" font-weight="700">${esc(ctx.config.username)}@github</tspan> <tspan fill="${pal.border}">${"─".repeat(33)}</tspan>`,
    },
    {
      y: 58,
      content: dotRow(
        ". Role:",
        ctx.config.headline,
        cols,
        pal.accentWarm,
        pal.textMuted,
        pal.textPrimary
      ),
    },
    {
      y: 78,
      content: dotRow(
        ". Institute:",
        ctx.config.school,
        cols,
        pal.accentWarm,
        pal.textMuted,
        pal.textPrimary
      ),
    },
    {
      y: 98,
      content: dotRow(
        ". Location:",
        ctx.config.location,
        cols,
        pal.accentWarm,
        pal.textMuted,
        pal.textPrimary
      ),
    },
    {
      y: 118,
      content: dotRow(
        ". Languages:",
        topLangNames || "TypeScript, Python, JavaScript",
        cols,
        pal.accentWarm,
        pal.textMuted,
        pal.textPrimary
      ),
    },
    {
      y: 146,
      content: `<tspan fill="${pal.border}">─</tspan> <tspan fill="${pal.accentSecondary}" font-weight="700">Social Groups</tspan> <tspan fill="${pal.border}">${"─".repeat(36)}</tspan>`,
    },
    {
      y: 170,
      content: dotRow(
        ". Work:",
        "GitHub @itsmaazdev · Portfolio (IamMak)",
        cols,
        pal.accentPrimary,
        pal.textMuted,
        pal.textPrimary
      ),
    },
    {
      y: 190,
      content: dotRow(
        ". Pro/Social:",
        "in/maaz-khan · X @maazasifkhan5 · IG",
        cols,
        pal.accentPrimary,
        pal.textMuted,
        pal.textPrimary
      ),
    },
    {
      y: 218,
      content: `<tspan fill="${pal.border}">─</tspan> <tspan fill="${pal.accentPrimary}" font-weight="700">Live Telemetry</tspan> <tspan fill="${pal.border}">${"─".repeat(35)}</tspan>`,
    },
    {
      y: 242,
      content: `<tspan fill="${pal.accentWarm}">. Repos:</tspan> <tspan fill="${pal.textMuted}">.....</tspan> <tspan fill="${pal.accentSecondary}" font-weight="700">${u.publicRepos}</tspan> <tspan fill="${pal.textSecondary}">(${u.originalRepos} orig)</tspan>  <tspan fill="${pal.border}">|</tspan>  <tspan fill="${pal.accentWarm}">. Followers:</tspan> <tspan fill="${pal.textMuted}">...</tspan> <tspan fill="${pal.accentSecondary}" font-weight="700">${u.followers}</tspan>`,
    },
    {
      y: 262,
      content: `<tspan fill="${pal.accentWarm}">. Contribs:</tspan> <tspan fill="${pal.textMuted}">..</tspan> <tspan fill="${pal.accentSecondary}" font-weight="700">${a.totalContributions}</tspan> <tspan fill="${pal.textSecondary}">(1y)</tspan>      <tspan fill="${pal.border}">|</tspan>  <tspan fill="${pal.accentWarm}">. Best Day:</tspan> <tspan fill="${pal.textMuted}">....</tspan> <tspan fill="${pal.accentSecondary}" font-weight="700">${a.bestDayCount}</tspan>`,
    },
  ];

  return `
  <g transform="translate(${x}, ${y})" id="widget-neofetch">
    <rect x="0.5" y="0.5" width="${w - 1}" height="${h - 1}" rx="6" fill="${pal.cardBg}" stroke="${pal.border}" />
    ${rows
      .map(
        (r) =>
          `<text x="18" y="${r.y}" font-family="${MONO}" font-size="12.2" xml:space="preserve">${r.content}</text>`
      )
      .join("\n    ")}
  </g>`;
}

export function renderLanguagesAndStack(
  ctx: RenderContext,
  x: number,
  y: number
): string {
  const pal = ctx.config.theme[ctx.theme];
  const leftW = 456;
  const rightX = 472;
  const rightW = 304;
  const h = 180;

  const langs = ctx.analytics.languageBreakdown;
  const langBars = langs
    .map((l, idx) => {
      const ly = 50 + idx * 25;
      const barMaxW = 246;
      const barW = Math.max(10, Math.round((l.percent / 100) * barMaxW));
      return `
      <circle cx="24" cy="${ly - 4}" r="4" fill="${l.color}" />
      <text x="36" y="${ly}" font-family="${MONO}" font-size="11.5" fill="${pal.textPrimary}">${esc(truncate(l.name, 14))}</text>
      <rect x="148" y="${ly - 10}" width="${barMaxW}" height="10" rx="5" fill="${pal.panelBg}" />
      <rect x="148" y="${ly - 10}" width="${barW}" height="10" rx="5" fill="${l.color}" class="bar-grow" style="animation-delay:${idx * 60}ms" />
      <text x="${leftW - 18}" y="${ly}" font-family="${MONO}" font-size="11" font-weight="600" text-anchor="end" fill="${pal.textSecondary}">${l.percent}%</text>`;
    })
    .join("");

  const stackTiles = ctx.config.techStack
    .slice(0, 8)
    .map((tech, idx) => {
      const col = idx % 4;
      const row = Math.floor(idx / 4);
      const tx = 14 + col * 70;
      const ty = 44 + row * 62;
      return `
      <g transform="translate(${tx}, ${ty})">
        <g class="fade-item" style="animation-delay:${idx * 55}ms">
          <rect x="0" y="0" width="64" height="54" rx="5" fill="${pal.panelBg}" stroke="${pal.border}" />
          <rect x="16" y="8" width="32" height="22" rx="4" fill="${tech.color}" opacity="0.2" stroke="${tech.color}" stroke-width="1" />
          <text x="32" y="23" font-family="${MONO}" font-size="10.5" font-weight="700" text-anchor="middle" fill="${tech.color}">${esc(tech.short)}</text>
          <text x="32" y="45" font-family="${MONO}" font-size="8.2" text-anchor="middle" fill="${pal.textSecondary}">${esc(truncate(tech.label, 10))}</text>
        </g>
      </g>`;
    })
    .join("");

  return `
  <g transform="translate(${x}, ${y})" id="widget-langs-stack">
    <rect x="0.5" y="0.5" width="${leftW - 1}" height="${h - 1}" rx="0" fill="${pal.cardBg}" stroke="${pal.border}" />
    <text x="18" y="25" font-family="${MONO}" font-size="10.5" font-weight="600" fill="${pal.textMuted}" letter-spacing="1.6">[ TOP LANGUAGES ]</text>
    ${langBars}

    <g transform="translate(${rightX}, 0)">
      <rect x="0.5" y="0.5" width="${rightW - 1}" height="${h - 1}" rx="0" fill="${pal.cardBg}" stroke="${pal.border}" />
      <text x="16" y="25" font-family="${MONO}" font-size="10.5" font-weight="600" fill="${pal.textMuted}" letter-spacing="1.6">[ TECH ARSENAL ]</text>
      ${stackTiles}
    </g>
  </g>`;
}

export function renderAsciiBanner(
  ctx: RenderContext,
  x: number,
  y: number
): string {
  const pal = ctx.config.theme[ctx.theme];
  const w = 776;
  const h = 112;
  const lines = generateBlockAscii(ctx.config.asciiBannerText);

  const linesSvg = lines
    .map((line, i) => {
      const ly = 34 + i * 13.5;
      const color =
        i < 2
          ? pal.accentPrimary
          : i === 2
            ? pal.textPrimary
            : pal.accentSecondary;
      return `<text x="${w / 2}" y="${ly}" font-family="${MONO}" font-size="11.2" font-weight="700" text-anchor="middle" xml:space="preserve" fill="${color}">${esc(line)}</text>`;
    })
    .join("\n    ");

  return `
  <g transform="translate(${x}, ${y})" id="widget-ascii-banner">
    <rect x="0.5" y="0.5" width="${w - 1}" height="${h - 1}" rx="6" fill="${pal.cardBg}" stroke="${pal.border}" />
    ${linesSvg}
    <text x="${w / 2}" y="102" font-family="${MONO}" font-size="9.5" text-anchor="middle" fill="${pal.textMuted}" letter-spacing="2.2">APPLIED AI  ·  CLOUD SYSTEMS  ·  FULL-STACK ENGINEERING</text>
  </g>`;
}

export function renderDualShowcaseCards(
  ctx: RenderContext,
  x: number,
  y: number
): string {
  const pal = ctx.config.theme[ctx.theme];
  const cardW = 380;
  const rightX = 396;
  const h = 284;
  const a = ctx.analytics;
  const u = ctx.snapshot.user;

  const statsGrid = [
    { label: "CONTRIBS", val: String(a.totalContributions) },
    { label: "BEST DAY", val: `${a.bestDayCount}/d` },
    { label: "STREAK", val: `${a.longestStreak}d` },
    { label: "REPOS", val: String(u.publicRepos) },
    { label: "ORIGINAL", val: String(u.originalRepos) },
    { label: "TARGET", val: "SWE'30" },
  ];

  const futStats = statsGrid
    .map((s, idx) => {
      const col = idx % 3;
      const row = Math.floor(idx / 3);
      const sx = 24 + col * 114;
      const sy = 194 + row * 40;
      return `
      <rect x="${sx}" y="${sy}" width="104" height="32" rx="4" fill="${pal.panelBg}" stroke="${pal.border}" />
      <text x="${sx + 10}" y="${sy + 14}" font-family="${MONO}" font-size="8.5" fill="${pal.textMuted}">${s.label}</text>
      <text x="${sx + 10}" y="${sy + 27}" font-family="${MONO}" font-size="12" font-weight="700" fill="${pal.accentPrimary}">${esc(s.val)}</text>`;
    })
    .join("");

  const projectsMarkup = ctx.config.featuredProjects
    .slice(0, 4)
    .map((p, idx) => {
      const py = 50 + idx * 55;
      return `
      <g transform="translate(18, ${py})">
        <rect x="0" y="0" width="${cardW - 36}" height="47" rx="5" fill="${pal.panelBg}" stroke="${pal.border}" />
        <text x="12" y="18" font-family="${MONO}" font-size="12" font-weight="700" fill="${pal.textPrimary}">0${idx + 1} // ${esc(p.name)}</text>
        <rect x="${cardW - 118}" y="7" width="70" height="16" rx="3" fill="${pal.accentPrimary}" opacity="0.16" />
        <text x="${cardW - 83}" y="18" font-family="${MONO}" font-size="8.5" font-weight="600" text-anchor="middle" fill="${pal.accentPrimary}">${esc(p.category)}</text>
        <text x="12" y="36" font-family="${MONO}" font-size="9.5" fill="${pal.textSecondary}">${esc(truncate(p.tagline, 46))}</text>
      </g>`;
    })
    .join("");

  return `
  <g transform="translate(${x}, ${y})" id="widget-showcase-cards">
    <defs>
      <linearGradient id="card-grad-${ctx.theme}" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="${pal.accentPrimary}" stop-opacity="0.14" />
        <stop offset="50%" stop-color="${pal.cardBg}" stop-opacity="0.02" />
        <stop offset="100%" stop-color="${pal.accentSecondary}" stop-opacity="0.14" />
      </linearGradient>
      <linearGradient id="holo-${ctx.theme}" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#ffffff" stop-opacity="0" />
        <stop offset="45%" stop-color="#ffffff" stop-opacity="0.07" />
        <stop offset="55%" stop-color="${pal.accentPrimary}" stop-opacity="0.14" />
        <stop offset="100%" stop-color="#ffffff" stop-opacity="0" />
      </linearGradient>
    </defs>

    <!-- Left: Developer Rating Collector Card -->
    <rect x="0.5" y="0.5" width="${cardW - 1}" height="${h - 1}" rx="8" fill="${pal.cardBg}" stroke="${pal.accentPrimary}" stroke-opacity="0.55" />
    <rect x="6" y="6" width="${cardW - 12}" height="${h - 12}" rx="6" fill="url(#card-grad-${ctx.theme})" stroke="${pal.border}" />
    <rect x="6" y="6" width="${cardW - 12}" height="${h - 12}" rx="6" fill="url(#holo-${ctx.theme})" class="holo-sheen" />

    <text x="26" y="48" font-family="${MONO}" font-size="34" font-weight="800" fill="${pal.accentPrimary}">${a.ovrRating}</text>
    <text x="26" y="65" font-family="${MONO}" font-size="11" font-weight="700" fill="${pal.accentSecondary}">AI · SYS</text>
    <text x="26" y="81" font-family="${MONO}" font-size="9.5" fill="${pal.textMuted}">BLR · IN</text>

    <circle cx="212" cy="86" r="40" fill="${pal.panelBg}" stroke="${pal.accentPrimary}" stroke-width="2" />
    <text x="212" y="94" font-family="${MONO}" font-size="22" font-weight="800" text-anchor="middle" fill="${pal.textPrimary}">${esc(ctx.config.monogram)}</text>

    <text x="${cardW - 24}" y="38" font-family="${MONO}" font-size="9.5" font-weight="600" text-anchor="end" fill="${pal.textMuted}">EDITION 2026</text>
    <rect x="${cardW - 88}" y="46" width="64" height="18" rx="4" fill="${pal.accentSecondary}" opacity="0.16" />
    <text x="${cardW - 56}" y="58.5" font-family="${MONO}" font-size="9" font-weight="700" text-anchor="middle" fill="${pal.accentSecondary}">RANK ${esc(a.scorecard.rank)}</text>

    <text x="${cardW / 2}" y="150" font-family="${MONO}" font-size="16" font-weight="700" text-anchor="middle" fill="${pal.textPrimary}">${esc(ctx.config.displayName)}</text>
    <text x="${cardW / 2}" y="168" font-family="${MONO}" font-size="10.5" text-anchor="middle" fill="${pal.textSecondary}">@${esc(ctx.config.username)}  ·  ${esc(ctx.config.school)}</text>
    <line x1="24" y1="181" x2="${cardW - 24}" y2="181" stroke="${pal.border}" />
    ${futStats}

    <!-- Right: Flagship Systems Card -->
    <g transform="translate(${rightX}, 0)">
      <rect x="0.5" y="0.5" width="${cardW - 1}" height="${h - 1}" rx="8" fill="${pal.cardBg}" stroke="${pal.border}" />
      <text x="18" y="27" font-family="${MONO}" font-size="10.5" font-weight="600" fill="${pal.textMuted}" letter-spacing="1.4">[ SHIPPED SYSTEMS ]</text>
      <text x="${cardW - 18}" y="27" font-family="${MONO}" font-size="10" font-weight="600" text-anchor="end" fill="${pal.accentSecondary}">4 ACTIVE BUILDS</text>
      ${projectsMarkup}
    </g>
  </g>`;
}

export function renderTerminalProfileCard(
  ctx: RenderContext,
  x: number,
  y: number
): string {
  const pal = ctx.config.theme[ctx.theme];
  const w = 776;
  const h = 308;
  const u = ctx.snapshot.user;
  const a = ctx.analytics;

  const topRepos = ctx.config.featuredProjects.slice(0, 4);

  return `
  <g transform="translate(${x}, ${y})" id="widget-terminal-profile">
    <rect x="0.5" y="0.5" width="${w - 1}" height="${h - 1}" rx="0" fill="${pal.cardBg}" stroke="${pal.border}" />
    <rect x="1" y="1" width="${w - 2}" height="32" rx="0" fill="${pal.panelBg}" />
    <line x1="0" y1="33" x2="${w}" y2="33" stroke="${pal.border}" />

    <circle cx="22" cy="17" r="5" fill="#ff5f56" />
    <circle cx="38" cy="17" r="5" fill="#ffbd2e" />
    <circle cx="54" cy="17" r="5" fill="#27c93f" />
    <text x="${w / 2}" y="21" font-family="${MONO}" font-size="11" text-anchor="middle" fill="${pal.textSecondary}">${esc(ctx.config.username)}@polaris: ~/profile --live</text>

    <!-- Left Shell Session -->
    <text x="24" y="60" font-family="${MONO}" font-size="11.5"><tspan fill="${pal.accentSecondary}" font-weight="700">$ </tspan><tspan fill="${pal.textPrimary}">whoami</tspan></text>
    <text x="24" y="78" font-family="${MONO}" font-size="11.5" font-weight="700" fill="${pal.accentPrimary}">Maaz Khan (MAK) — Applied AI &amp; Systems</text>
    <text x="24" y="95" font-family="${MONO}" font-size="10.8" fill="${pal.textSecondary}">${esc(truncate(ctx.config.subheadline, 54))}</text>

    <text x="24" y="122" font-family="${MONO}" font-size="11.5"><tspan fill="${pal.accentSecondary}" font-weight="700">$ </tspan><tspan fill="${pal.textPrimary}">tree pinned/ -L 1</tspan></text>
    ${topRepos
      .map((r, i) => {
        const prefix = i === topRepos.length - 1 ? "└──" : "├──";
        return `<text x="24" y="${142 + i * 20}" font-family="${MONO}" font-size="11"><tspan fill="${pal.textMuted}">${prefix} </tspan><tspan fill="${pal.textPrimary}" font-weight="600">${esc(r.name)}/</tspan><tspan fill="${pal.textSecondary}">  [${esc(r.stack)}]</tspan></text>`;
      })
      .join("\n    ")}

    <text x="24" y="236" font-family="${MONO}" font-size="11.5"><tspan fill="${pal.accentSecondary}" font-weight="700">$ </tspan><tspan fill="${pal.textPrimary}">echo $TARGET</tspan></text>
    <text x="24" y="254" font-family="${MONO}" font-size="11" fill="${pal.accentWarm}">${esc(ctx.config.careerTarget)}</text>

    <text x="24" y="286" font-family="${MONO}" font-size="11.5"><tspan fill="${pal.accentSecondary}" font-weight="700">@${esc(ctx.config.username)}:~$</tspan> <tspan fill="${pal.accentPrimary}" class="blink-cursor">█</tspan></text>

    <!-- Vertical Divider -->
    <line x1="418" y1="48" x2="418" y2="${h - 18}" stroke="${pal.border}" stroke-dasharray="4 4" />

    <!-- Right Live Telemetry Pane -->
    <text x="438" y="60" font-family="${MONO}" font-size="10.5" font-weight="600" fill="${pal.textMuted}" letter-spacing="1.4">[ LIVE GITHUB SNAPSHOT ]</text>

    <rect x="438" y="72" width="154" height="50" rx="5" fill="${pal.panelBg}" stroke="${pal.border}" />
    <text x="450" y="90" font-family="${MONO}" font-size="9.5" fill="${pal.textMuted}">TOTAL CONTRIBS</text>
    <text x="450" y="111" font-family="${MONO}" font-size="18" font-weight="700" fill="${pal.accentPrimary}">${a.totalContributions}</text>

    <rect x="602" y="72" width="150" height="50" rx="5" fill="${pal.panelBg}" stroke="${pal.border}" />
    <text x="614" y="90" font-family="${MONO}" font-size="9.5" fill="${pal.textMuted}">REPOSITORIES</text>
    <text x="614" y="111" font-family="${MONO}" font-size="18" font-weight="700" fill="${pal.accentSecondary}">${u.publicRepos} <tspan font-size="11" fill="${pal.textSecondary}">(${u.originalRepos} orig)</tspan></text>

    <rect x="438" y="130" width="154" height="50" rx="5" fill="${pal.panelBg}" stroke="${pal.border}" />
    <text x="450" y="148" font-family="${MONO}" font-size="9.5" fill="${pal.textMuted}">PEAK SPRINT</text>
    <text x="450" y="169" font-family="${MONO}" font-size="18" font-weight="700" fill="${pal.accentWarm}">${a.bestDayCount}/day</text>

    <rect x="602" y="130" width="150" height="50" rx="5" fill="${pal.panelBg}" stroke="${pal.border}" />
    <text x="614" y="148" font-family="${MONO}" font-size="9.5" fill="${pal.textMuted}">FOLLOWERS</text>
    <text x="614" y="169" font-family="${MONO}" font-size="18" font-weight="700" fill="${pal.textPrimary}">${u.followers}</text>

    <text x="438" y="206" font-family="${MONO}" font-size="10.5" font-weight="600" fill="${pal.textMuted}" letter-spacing="1.4">[ LANGUAGE MIX ]</text>
    ${a.languageBreakdown
      .slice(0, 4)
      .map((l, idx) => {
        const ly = 226 + idx * 19;
        const blocks = Math.max(1, Math.round((l.percent / 100) * 14));
        const bar = "█".repeat(blocks) + "░".repeat(14 - blocks);
        return `<text x="438" y="${ly}" font-family="${MONO}" font-size="10.5" xml:space="preserve"><tspan fill="${pal.textPrimary}">${esc(l.name.padEnd(11, " "))}</tspan> <tspan fill="${l.color}">${bar}</tspan> <tspan fill="${pal.textSecondary}">${String(l.percent).padStart(3, " ")}%</tspan></text>`;
      })
      .join("\n    ")}
  </g>`;
}

export function renderScorecardAndStreak(
  ctx: RenderContext,
  x: number,
  y: number
): string {
  const pal = ctx.config.theme[ctx.theme];
  const cardW = 380;
  const rightX = 396;
  const h = 248;
  const s = ctx.analytics.scorecard;
  const a = ctx.analytics;

  const metrics = [
    { label: "Activity", val: s.activity, color: pal.accentPrimary },
    { label: "Velocity", val: s.velocity, color: pal.accentSecondary },
    { label: "Polyglot", val: s.polyglot, color: "#818cf8" },
    { label: "Consistency", val: s.consistency, color: pal.accentWarm },
    { label: "Shipping", val: s.shipping, color: pal.accentPrimary },
  ];

  const rowsMarkup = metrics
    .map((m, idx) => {
      const my = 56 + idx * 27;
      const barW = Math.round((m.val / 100) * 170);
      return `
      <text x="20" y="${my}" font-family="${MONO}" font-size="11.5" fill="${pal.textPrimary}">${m.label}</text>
      <rect x="122" y="${my - 10}" width="170" height="9" rx="4.5" fill="${pal.panelBg}" />
      <rect x="122" y="${my - 10}" width="${barW}" height="9" rx="4.5" fill="${m.color}" class="bar-grow" style="animation-delay:${idx * 100}ms" />
      <text x="${cardW - 20}" y="${my}" font-family="${MONO}" font-size="11" font-weight="600" text-anchor="end" fill="${pal.textSecondary}">${m.val}/100</text>`;
    })
    .join("");

  return `
  <g transform="translate(${x}, ${y})" id="widget-analytics">
    <!-- Left: Scorecard -->
    <rect x="0.5" y="0.5" width="${cardW - 1}" height="${h - 1}" rx="6" fill="${pal.cardBg}" stroke="${pal.border}" />
    <text x="20" y="28" font-family="${MONO}" font-size="10.5" font-weight="600" fill="${pal.textMuted}" letter-spacing="1.5">[ DEVELOPER SCORECARD ]</text>
    ${rowsMarkup}
    <line x1="20" y1="192" x2="${cardW - 20}" y2="192" stroke="${pal.border}" />
    <rect x="20" y="204" width="66" height="28" rx="4" fill="${pal.accentPrimary}" opacity="0.16" stroke="${pal.accentPrimary}" stroke-width="1" />
    <text x="53" y="222" font-family="${MONO}" font-size="13" font-weight="800" text-anchor="middle" fill="${pal.accentPrimary}">${esc(s.rank)} RANK</text>
    <text x="${cardW - 20}" y="222" font-family="${MONO}" font-size="13" font-weight="700" text-anchor="end" fill="${pal.textPrimary}">TOTAL SCORE: <tspan fill="${pal.accentSecondary}">${s.total}/100</tspan></text>

    <!-- Right: Streak & Coding Insights -->
    <g transform="translate(${rightX}, 0)">
      <rect x="0.5" y="0.5" width="${cardW - 1}" height="${h - 1}" rx="6" fill="${pal.cardBg}" stroke="${pal.border}" />
      <text x="20" y="28" font-family="${MONO}" font-size="10.5" font-weight="600" fill="${pal.textMuted}" letter-spacing="1.5">[ STREAK &amp; INSIGHTS ]</text>

      <!-- 3 Streak Columns -->
      <rect x="18" y="42" width="108" height="72" rx="5" fill="${pal.panelBg}" stroke="${pal.border}" />
      <text x="72" y="72" font-family="${MONO}" font-size="22" font-weight="800" text-anchor="middle" fill="${pal.textPrimary}">${a.totalContributions}</text>
      <text x="72" y="90" font-family="${MONO}" font-size="9" text-anchor="middle" fill="${pal.textSecondary}">TOTAL CONTRIBS</text>
      <text x="72" y="104" font-family="${MONO}" font-size="8" text-anchor="middle" fill="${pal.textMuted}">Last 12 Months</text>

      <rect x="136" y="42" width="108" height="72" rx="5" fill="${pal.panelBg}" stroke="${pal.accentPrimary}" stroke-opacity="0.7" />
      <text x="190" y="72" font-family="${MONO}" font-size="22" font-weight="800" text-anchor="middle" fill="${pal.accentPrimary}">${a.currentStreak}d</text>
      <text x="190" y="90" font-family="${MONO}" font-size="9" text-anchor="middle" fill="${pal.textPrimary}">CURRENT STREAK</text>
      <text x="190" y="104" font-family="${MONO}" font-size="8" text-anchor="middle" fill="${pal.textMuted}">${esc(truncate(a.currentStreakRange, 16))}</text>

      <rect x="254" y="42" width="108" height="72" rx="5" fill="${pal.panelBg}" stroke="${pal.border}" />
      <text x="308" y="72" font-family="${MONO}" font-size="22" font-weight="800" text-anchor="middle" fill="${pal.accentSecondary}">${a.longestStreak}d</text>
      <text x="308" y="90" font-family="${MONO}" font-size="9" text-anchor="middle" fill="${pal.textSecondary}">LONGEST STREAK</text>
      <text x="308" y="104" font-family="${MONO}" font-size="8" text-anchor="middle" fill="${pal.textMuted}">${esc(truncate(a.longestStreakRange, 16))}</text>

      <!-- Insights Lines -->
      <text x="20" y="140" font-family="${MONO}" font-size="11"><tspan fill="${pal.accentPrimary}">▸ </tspan><tspan fill="${pal.textSecondary}">Peak Sprint:</tspan> <tspan fill="${pal.textPrimary}" font-weight="600">${a.bestDayCount} contribs</tspan> <tspan fill="${pal.textMuted}">(${esc(a.bestDayDate)})</tspan></text>
      <text x="20" y="164" font-family="${MONO}" font-size="11"><tspan fill="${pal.accentSecondary}">▸ </tspan><tspan fill="${pal.textSecondary}">Top Month:</tspan> <tspan fill="${pal.textPrimary}" font-weight="600">${esc(a.topMonthLabel)}</tspan> <tspan fill="${pal.textMuted}">(${a.topMonthCount} commits)</tspan></text>
      <text x="20" y="188" font-family="${MONO}" font-size="11"><tspan fill="${pal.accentWarm}">▸ </tspan><tspan fill="${pal.textSecondary}">Peak Weekday:</tspan> <tspan fill="${pal.textPrimary}" font-weight="600">${esc(a.topWeekday)}</tspan></text>
      <text x="20" y="212" font-family="${MONO}" font-size="11"><tspan fill="${pal.accentPrimary}">▸ </tspan><tspan fill="${pal.textSecondary}">Active Coding Days:</tspan> <tspan fill="${pal.textPrimary}" font-weight="600">${a.activeDaysCount} days</tspan></text>
      <text x="20" y="232" font-family="${MONO}" font-size="9.5" fill="${pal.textMuted}">Updated: ${esc(ctx.snapshot.fetchedAt.slice(0, 10))} · Source: ${esc(ctx.snapshot.source)}</text>
    </g>
  </g>`;
}

export function renderHeatmapWithSnake(
  ctx: RenderContext,
  x: number,
  y: number
): { style: string; markup: string } {
  const pal = ctx.config.theme[ctx.theme];
  const w = 776;
  const h = 222;
  const sim = simulateContributionSnake(ctx.snapshot.contributions.days);

  const cellSize = 11;
  const cellGap = 2.5;
  const originX = 44;
  const originY = 66;

  const { style, markup } = renderSnakeOverlay({
    idPrefix: `hm_${ctx.theme}`,
    sim,
    cellSize,
    cellGap,
    originX,
    originY,
    heatLevels: pal.heatLevels,
    snakeColor: pal.accentSecondary,
    strokeColor: pal.cardBg,
    durationMs: 16500,
  });

  // Compute non-overlapping month labels across the 53 columns
  const monthsShort = [
    "Jan",
    "Feb",
    "Mar",
    "Apr",
    "May",
    "Jun",
    "Jul",
    "Aug",
    "Sep",
    "Oct",
    "Nov",
    "Dec",
  ];
  const monthLabels: string[] = [];
  let lastMonth = -1;
  let lastLabelX = -100;
  for (let col = 0; col < 53; col++) {
    const firstCell = sim.cells.find((c) => c.col === col && c.date);
    if (!firstCell) continue;
    const mIdx = Number(firstCell.date.split("-")[1]) - 1;
    if (mIdx >= 0 && mIdx !== lastMonth) {
      const lx = originX + col * (cellSize + cellGap);
      if (lx - lastLabelX >= 34) {
        monthLabels.push(
          `<text x="${lx.toFixed(1)}" y="56" font-family="${MONO}" font-size="9.5" fill="${pal.textMuted}">${monthsShort[mIdx]}</text>`
        );
        lastLabelX = lx;
      }
      lastMonth = mIdx;
    }
  }

  const legend = pal.heatLevels
    .map(
      (clr, i) =>
        `<rect x="${w - 118 + i * 14}" y="182" width="10" height="10" rx="2" fill="${clr}" />`
    )
    .join("");

  const fullMarkup = `
  <g transform="translate(${x}, ${y})" id="widget-heatmap-snake">
    <rect x="0.5" y="0.5" width="${w - 1}" height="${h - 1}" rx="6" fill="${pal.cardBg}" stroke="${pal.border}" />
    <text x="20" y="28" font-family="${MONO}" font-size="11.5" font-weight="600" fill="${pal.accentPrimary}">${esc(ctx.config.username)}@github: ~/contributions --snake</text>
    <text x="${w - 20}" y="28" font-family="${MONO}" font-size="10.5" text-anchor="end" fill="${pal.textSecondary}">${ctx.analytics.totalContributions} contributions in the last year</text>

    ${monthLabels.join("\n    ")}
    <text x="16" y="${originY + 1 * (cellSize + cellGap) + 9}" font-family="${MONO}" font-size="9" fill="${pal.textMuted}">Mon</text>
    <text x="16" y="${originY + 3 * (cellSize + cellGap) + 9}" font-family="${MONO}" font-size="9" fill="${pal.textMuted}">Wed</text>
    <text x="16" y="${originY + 5 * (cellSize + cellGap) + 9}" font-family="${MONO}" font-size="9" fill="${pal.textMuted}">Fri</text>

    ${markup}

    <text x="20" y="191" font-family="${MONO}" font-size="10" fill="${pal.textSecondary}">Longest streak: <tspan fill="${pal.accentSecondary}" font-weight="700">${ctx.analytics.longestStreak}d</tspan>  ·  Best day: <tspan fill="${pal.accentPrimary}" font-weight="700">${ctx.analytics.bestDayCount}</tspan> (${esc(ctx.analytics.bestDayDate)})</text>
    <text x="${w - 126}" y="191" font-family="${MONO}" font-size="9.5" text-anchor="end" fill="${pal.textMuted}">Less</text>
    ${legend}
    <text x="${w - 20}" y="191" font-family="${MONO}" font-size="9.5" text-anchor="end" fill="${pal.textMuted}">More</text>
  </g>`;

  return { style, markup: fullMarkup };
}

export function renderDomainShowcaseCards(
  ctx: RenderContext,
  x: number,
  y: number
): string {
  const pal = ctx.config.theme[ctx.theme];
  const w = 776;
  const h = 104;
  const cardW = 380;

  return `
  <g transform="translate(${x}, ${y})" id="widget-domain-showcase">
    <rect x="0.5" y="0.5" width="${cardW - 1}" height="${h - 1}" rx="0" fill="${pal.cardBg}" stroke="${pal.border}" />
    <rect x="1" y="1" width="3" height="${h - 2}" fill="${pal.accentPrimary}" />
    <text x="20" y="28" font-family="${MONO}" font-size="9.5" font-weight="600" fill="${pal.textMuted}" letter-spacing="1.5">[ PORTFOLIO // LIVE ]</text>
    <text x="20" y="58" font-family="${MONO}" font-size="21" font-weight="700" fill="${pal.textPrimary}">maazkhan.pp.ua</text>
    <text x="20" y="82" font-family="${MONO}" font-size="10.5" fill="${pal.accentPrimary}">Next.js 16 · Applied AI · Interactive Bento ↗</text>

    <g transform="translate(${w - cardW}, 0)">
      <rect x="0.5" y="0.5" width="${cardW - 1}" height="${h - 1}" rx="0" fill="${pal.cardBg}" stroke="${pal.border}" />
      <rect x="1" y="1" width="3" height="${h - 2}" fill="${pal.accentSecondary}" />
      <text x="20" y="28" font-family="${MONO}" font-size="9.5" font-weight="600" fill="${pal.textMuted}" letter-spacing="1.5">[ DSA ENGINE // LIVE ]</text>
      <text x="20" y="58" font-family="${MONO}" font-size="21" font-weight="700" fill="${pal.textPrimary}">tabtrail.maazkhan.pp.ua</text>
      <text x="20" y="82" font-family="${MONO}" font-size="10.5" fill="${pal.accentSecondary}">Browser History &amp; Tab Branching Engine ↗</text>
    </g>
  </g>`;
}

export function renderMarqueeAndTrophies(
  ctx: RenderContext,
  marqueeY: number,
  trophiesY: number,
  x: number
): string {
  const pal = ctx.config.theme[ctx.theme];
  const w = 776;

  // Build seamless duplicated marquee track
  const items = ctx.config.marqueeItems;
  let cursorX = 0;
  const pillNodes: string[] = [];
  const buildPass = (offsetX: number) => {
    let cx = offsetX;
    for (const label of items) {
      const pillW = label.length * 7.2 + 24;
      pillNodes.push(
        `<rect x="${cx.toFixed(1)}" y="11" width="${pillW.toFixed(1)}" height="28" rx="14" fill="${pal.panelBg}" stroke="${pal.border}" />` +
          `<text x="${(cx + pillW / 2).toFixed(1)}" y="29" font-family="${MONO}" font-size="10.5" font-weight="600" text-anchor="middle" fill="${pal.textPrimary}">${esc(label)}</text>`
      );
      cx += pillW + 10;
    }
    return cx - offsetX;
  };
  const passWidth = buildPass(0);
  buildPass(passWidth);
  cursorX = passWidth;

  const a = ctx.analytics;
  const u = ctx.snapshot.user;
  const trophies = [
    {
      title: "Polyglot",
      rank: a.languageBreakdown.length >= 4 ? "S" : "A",
      sub: `${Object.keys(ctx.snapshot.languages).length} Languages`,
      color: pal.accentPrimary,
    },
    {
      title: "Velocity",
      rank: a.bestDayCount >= 50 ? "S" : "A+",
      sub: `${a.bestDayCount}/day Peak`,
      color: pal.accentSecondary,
    },
    {
      title: "Shipped",
      rank: u.originalRepos >= 5 ? "A+" : "A",
      sub: `${u.originalRepos} Original`,
      color: pal.accentWarm,
    },
    {
      title: "OSS Hubs",
      rank: u.publicRepos >= 20 ? "S" : "A",
      sub: `${u.publicRepos} Public Repos`,
      color: "#818cf8",
    },
    {
      title: "Streak",
      rank: a.longestStreak >= 7 ? "A+" : "B+",
      sub: `${a.longestStreak}d Best Run`,
      color: pal.accentSecondary,
    },
    {
      title: "Applied AI",
      rank: "S",
      sub: "Polaris PST '30",
      color: pal.accentPrimary,
    },
  ];

  const trophyCards = trophies
    .map((t, idx) => {
      const tx = 14 + idx * 126;
      return `
      <g transform="translate(${tx}, 44)">
        <rect x="0" y="0" width="118" height="82" rx="6" fill="${pal.panelBg}" stroke="${pal.border}" />
        <polygon points="59,10 66,22 79,24 69,33 72,46 59,39 46,46 49,33 39,24 52,22" fill="${t.color}" opacity="0.2" stroke="${t.color}" stroke-width="1.2" />
        <text x="59" y="34" font-family="${SANS}" font-size="11" font-weight="800" text-anchor="middle" fill="${t.color}">${esc(t.rank)}</text>
        <text x="59" y="61" font-family="${MONO}" font-size="10.5" font-weight="700" text-anchor="middle" fill="${pal.textPrimary}">${esc(t.title)}</text>
        <text x="59" y="75" font-family="${MONO}" font-size="8.8" text-anchor="middle" fill="${pal.textMuted}">${esc(t.sub)}</text>
      </g>`;
    })
    .join("");

  return `
  <g transform="translate(${x}, ${marqueeY})" id="widget-marquee">
    <defs>
      <clipPath id="marquee-clip-${ctx.theme}">
        <rect x="10" y="2" width="${w - 20}" height="46" rx="4" />
      </clipPath>
    </defs>
    <rect x="0.5" y="0.5" width="${w - 1}" height="50" rx="6" fill="${pal.cardBg}" stroke="${pal.border}" />
    <g clip-path="url(#marquee-clip-${ctx.theme})">
      <g class="marquee-track-${ctx.theme}">
        ${pillNodes.join("\n        ")}
      </g>
    </g>
    <style>
      @keyframes marqueeAnim_${ctx.theme} {
        0% { transform: translateX(0px); }
        100% { transform: translateX(-${cursorX.toFixed(1)}px); }
      }
      .marquee-track-${ctx.theme} {
        animation: marqueeAnim_${ctx.theme} 26s linear infinite;
      }
    </style>
  </g>

  <g transform="translate(${x}, ${trophiesY})" id="widget-trophies">
    <rect x="0.5" y="0.5" width="${w - 1}" height="140" rx="6" fill="${pal.cardBg}" stroke="${pal.border}" />
    <text x="20" y="27" font-family="${MONO}" font-size="10.5" font-weight="600" fill="${pal.textMuted}" letter-spacing="1.5">[ ACHIEVEMENTS &amp; MILESTONES ]</text>
    <text x="${w - 20}" y="27" font-family="${MONO}" font-size="10" text-anchor="end" fill="${pal.accentPrimary}">@${esc(ctx.config.username)}</text>
    ${trophyCards}
  </g>`;
}
