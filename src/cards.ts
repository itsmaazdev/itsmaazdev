import type { FeaturedProjectConfig, ProfileConfig, ThemeMode } from "./types.js";
import { esc } from "./widgets.js";

const MONO =
  "'JetBrains Mono', 'Fira Code', 'SFMono-Regular', Menlo, Consolas, monospace";

function renderCardArtwork(
  projectId: string,
  accent: string,
  accent2: string,
  panelBg: string,
  border: string,
  muted: string
): string {
  if (projectId === "IamMak") {
    // Mini editorial bento / hero wireframe illustration
    return `
      <g transform="translate(274, 18)">
        <rect x="0" y="0" width="102" height="72" rx="5" fill="${panelBg}" stroke="${border}" />
        <circle cx="10" cy="10" r="2.2" fill="#ff5f56" />
        <circle cx="17" cy="10" r="2.2" fill="#ffbd2e" />
        <circle cx="24" cy="10" r="2.2" fill="#27c93f" />
        <rect x="8" y="18" width="54" height="18" rx="3" fill="${accent}" opacity="0.22" stroke="${accent}" stroke-width="0.8" />
        <rect x="66" y="18" width="28" height="18" rx="3" fill="${accent2}" opacity="0.22" stroke="${accent2}" stroke-width="0.8" />
        <rect x="8" y="40" width="38" height="24" rx="3" fill="${border}" opacity="0.55" />
        <rect x="50" y="40" width="44" height="10" rx="2" fill="${muted}" opacity="0.35" />
        <rect x="50" y="54" width="32" height="10" rx="2" fill="${accent}" opacity="0.45" />
      </g>`;
  }

  if (projectId === "TabTrail") {
    // Tab-branching & back/forward history graph illustration
    return `
      <g transform="translate(274, 18)">
        <rect x="0" y="0" width="102" height="72" rx="5" fill="${panelBg}" stroke="${border}" />
        <line x1="16" y1="26" x2="84" y2="26" stroke="${accent}" stroke-width="1.6" />
        <path d="M 42 26 C 52 26, 54 50, 66 50 L 84 50" fill="none" stroke="${accent2}" stroke-width="1.6" stroke-dasharray="3 2" />
        <circle cx="16" cy="26" r="5" fill="${accent}" />
        <circle cx="42" cy="26" r="5" fill="${accent}" />
        <circle cx="68" cy="26" r="4.5" fill="${panelBg}" stroke="${accent}" stroke-width="1.5" />
        <circle cx="84" cy="26" r="4" fill="${muted}" />
        <circle cx="66" cy="50" r="5" fill="${accent2}" />
        <circle cx="84" cy="50" r="4.5" fill="${panelBg}" stroke="${accent2}" stroke-width="1.5" />
        <text x="12" y="56" font-family="${MONO}" font-size="8" fill="${muted}">HEAD ⇄ BRANCH</text>
      </g>`;
  }

  return "";
}

export function renderProjectCardSvg(
  project: FeaturedProjectConfig,
  config: ProfileConfig,
  theme: ThemeMode,
  isHero = false
): string {
  const pal = config.theme[theme];
  const w = 392;
  const h = isHero ? 132 : 104;
  const hasArt = project.id === "IamMak" || project.id === "TabTrail";
  const textMaxX = hasArt ? 260 : 368;

  const badgeW = Math.max(66, project.category.length * 7 + 18);

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img">
  <title>${esc(project.name)} — ${esc(project.tagline)}</title>
  <style>
    * { box-sizing: border-box; }
    text { user-select: none; }
    @keyframes trace {
      0% { stroke-dashoffset: 240; }
      100% { stroke-dashoffset: 0; }
    }
    .sweep { animation: trace 5s linear infinite; }
    @media (prefers-reduced-motion: reduce) {
      .sweep { animation: none !important; }
    }
  </style>
  <rect x="0.5" y="0.5" width="${w - 1}" height="${h - 1}" rx="8" fill="${pal.cardBg}" stroke="${pal.border}" />
  <line x1="12" y1="${h - 1}" x2="${w - 12}" y2="${h - 1}" stroke="${pal.accentPrimary}" stroke-width="1.5" stroke-dasharray="60 180" class="sweep" opacity="0.8" />

  <rect x="16" y="16" width="${badgeW}" height="18" rx="4" fill="${pal.accentPrimary}" opacity="0.16" />
  <text x="${16 + badgeW / 2}" y="28.5" font-family="${MONO}" font-size="9.5" font-weight="700" text-anchor="middle" fill="${pal.accentPrimary}">${esc(project.category.toUpperCase())}</text>

  <text x="16" y="55" font-family="${MONO}" font-size="16" font-weight="700" fill="${pal.textPrimary}">${esc(project.name)}</text>
  <text x="16" y="75" font-family="${MONO}" font-size="10.5" fill="${pal.textSecondary}">${esc(project.tagline.slice(0, Math.floor(textMaxX / 6.3)))}</text>

  <text x="16" y="${h - 16}" font-family="${MONO}" font-size="10" fill="${pal.accentSecondary}">${esc(project.stack)}</text>
  <text x="${w - 16}" y="${h - 16}" font-family="${MONO}" font-size="10" font-weight="600" text-anchor="end" fill="${pal.accentPrimary}">Open Repo ↗</text>

  ${hasArt ? renderCardArtwork(project.id, pal.accentPrimary, pal.accentSecondary, pal.panelBg, pal.border, pal.textMuted) : ""}
</svg>`;
}
