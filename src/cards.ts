import type {
  FeaturedProjectConfig,
  ProfileConfig,
  SocialLinkConfig,
  ThemeMode,
} from "./types.js";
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

const SOCIAL_ICON_PATHS: Record<SocialLinkConfig["id"], { color: string; svg: string }> = {
  github: {
    color: "#e2e8f0",
    svg: `<path fill-rule="evenodd" clip-rule="evenodd" d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z"/>`,
  },
  portfolio: {
    color: "#00d9ff",
    svg: `<path d="M8 0a8 8 0 100 16A8 8 0 008 0zm5.93 7h-2.54a12.3 12.3 0 00-1.15-4.38A6.02 6.02 0 0113.93 7zM8 1.5c.86 1.04 1.66 2.9 1.93 5.5H6.07C6.34 4.4 7.14 2.54 8 1.5zM2.07 9h2.54c.19 1.62.6 3.12 1.15 4.38A6.02 6.02 0 012.07 9zm2.54-2H2.07a6.02 6.02 0 013.69-4.38A12.3 12.3 0 004.61 7zM8 14.5c-.86-1.04-1.66-2.9-1.93-5.5h3.86C9.66 11.6 8.86 13.46 8 14.5zm2.24-1.12c.55-1.26.96-2.76 1.15-4.38h2.54a6.02 6.02 0 01-3.69 4.38z"/>`,
  },
  linkedin: {
    color: "#0a66c2",
    svg: `<path d="M14.2 0H1.8C.8 0 0 .8 0 1.8v12.4c0 1 .8 1.8 1.8 1.8h12.4c1 0 1.8-.8 1.8-1.8V1.8c0-1-.8-1.8-1.8-1.8zM4.8 13.5H2.4V6h2.4v7.5zM3.6 5c-.8 0-1.4-.6-1.4-1.4 0-.8.6-1.4 1.4-1.4.8 0 1.4.6 1.4 1.4 0 .8-.6 1.4-1.4 1.4zm10 8.5h-2.4V9.8c0-.9 0-2-1.2-2s-1.4 1-1.4 2v3.7H6.2V6h2.3v1h.1c.3-.6 1.1-1.2 2.2-1.2 2.4 0 2.8 1.6 2.8 3.6v4.1z"/>`,
  },
  email: {
    color: "#10b981",
    svg: `<path d="M1.6 2h12.8c.88 0 1.6.72 1.6 1.6v8.8c0 .88-.72 1.6-1.6 1.6H1.6C.72 14 0 13.28 0 12.4V3.6C0 2.72.72 2 1.6 2zm0 1.6v.5l6.4 4.1 6.4-4.1v-.5H1.6zm12.8 8.8V5.9l-5.97 3.83a.8.8 0 01-.86 0L1.6 5.9v6.5h12.8z"/>`,
  },
  x: {
    color: "#e2e8f0",
    svg: `<path d="M12.6.75h2.454l-5.36 6.142L16 15.25h-4.937l-3.867-5.07-4.425 5.07H.316l5.733-6.57L0 .75h5.063l3.495 4.633L12.601.75zm-.86 13.028h1.36L4.323 2.145H2.865l8.875 11.633z"/>`,
  },
  instagram: {
    color: "#e4405f",
    svg: `<path d="M8 1.44c2.14 0 2.39.01 3.23.05.78.04 1.2.17 1.49.28.37.14.64.32.92.6.28.28.46.55.6.92.11.29.24.71.28 1.49.04.84.05 1.09.05 3.23s-.01 2.39-.05 3.23c-.04.78-.17 1.2-.28 1.49a2.5 2.5 0 01-.6.92c-.28.28-.55.46-.92.6-.29.11-.71.24-1.49.28-.84.04-1.09.05-3.23.05s-2.39-.01-3.23-.05c-.78-.04-1.2-.17-1.49-.28a2.5 2.5 0 01-.92-.6 2.5 2.5 0 01-.6-.92c-.11-.29-.24-.71-.28-1.49-.04-.84-.05-1.09-.05-3.23s.01-2.39.05-3.23c.04-.78.17-1.2.28-1.49.14-.37.32-.64.6-.92.28-.28.55-.46.92-.6.29-.11.71-.24 1.49-.28.84-.04 1.09-.05 3.23-.05zM8 0C5.83 0 5.55.01 4.7.05 3.85.09 3.27.22 2.76.42c-.53.2-.97.48-1.42.92-.44.45-.72.89-.92 1.42-.2.51-.33 1.09-.37 1.94C.01 5.55 0 5.83 0 8s.01 2.45.05 3.3c.04.85.17 1.43.37 1.94.2.53.48.97.92 1.42.45.44.89.72 1.42.92.51.2 1.09.33 1.94.37.85.04 1.13.05 3.3.05s2.45-.01 3.3-.05c.85-.04 1.43-.17 1.94-.37.53-.2.97-.48 1.42-.92.44-.45.72-.89.92-1.42.2-.51.33-1.09.37-1.94.04-.85.05-1.13.05-3.3s-.01-2.45-.05-3.3c-.04-.85-.17-1.43-.37-1.94a3.9 3.9 0 00-.92-1.42A3.9 3.9 0 0013.24.42c-.51-.2-1.09-.33-1.94-.37C10.45.01 10.17 0 8 0zm0 3.89a4.11 4.11 0 100 8.22 4.11 4.11 0 000-8.22zM8 10.67a2.67 2.67 0 110-5.34 2.67 2.67 0 010 5.34zm5.23-6.94a.96.96 0 11-1.92 0 .96.96 0 011.92 0z"/>`,
  },
  discord: {
    color: "#5865f2",
    svg: `<path d="M13.55 3.34A13.1 13.1 0 0010.28 2.3a.05.05 0 00-.05.02c-.14.25-.3.58-.41.84a12.1 12.1 0 00-3.64 0 8.6 8.6 0 00-.42-.84.05.05 0 00-.05-.02 13.1 13.1 0 00-3.27 1.04.04.04 0 00-.02.02C.33 6.53-.24 9.62.04 12.67c0 .01.01.03.02.04a13.2 13.2 0 004 2.02.05.05 0 00.06-.02c.31-.42.58-.86.82-1.33a.05.05 0 00-.03-.07 8.7 8.7 0 01-1.24-.59.05.05 0 010-.08c.08-.06.17-.13.25-.19a.05.05 0 01.05-.01c2.6 1.19 5.42 1.19 7.99 0a.05.05 0 01.05.01c.08.06.17.13.25.19a.05.05 0 010 .08c-.4.23-.81.43-1.24.59a.05.05 0 00-.03.07c.24.47.51.91.82 1.33a.05.05 0 00.06.02 13.2 13.2 0 004-2.02.05.05 0 00.02-.04c.34-3.52-.57-6.58-2.4-9.31a.04.04 0 00-.02-.02zM5.34 10.81c-.79 0-1.44-.73-1.44-1.62 0-.89.64-1.62 1.44-1.62.81 0 1.45.73 1.44 1.62 0 .89-.64 1.62-1.44 1.62zm5.32 0c-.79 0-1.44-.73-1.44-1.62 0-.89.64-1.62 1.44-1.62.81 0 1.45.73 1.44 1.62 0 .89-.63 1.62-1.44 1.62z"/>`,
  },
};

export function renderSocialCardSvg(
  social: SocialLinkConfig,
  config: ProfileConfig,
  theme: ThemeMode
): string {
  const pal = config.theme[theme];
  const w = 236;
  const h = 48;
  const icon = SOCIAL_ICON_PATHS[social.id];
  const iconColor =
    theme === "light" && (social.id === "github" || social.id === "x")
      ? "#0f172a"
      : icon.color;

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img">
  <title>${esc(social.label)} — ${esc(social.handle)}</title>
  <rect x="0.5" y="0.5" width="${w - 1}" height="${h - 1}" rx="7" fill="${pal.cardBg}" stroke="${pal.border}" />
  <rect x="8" y="8" width="32" height="32" rx="6" fill="${pal.panelBg}" stroke="${pal.border}" />
  <g transform="translate(16, 16)" fill="${iconColor}">
    ${icon.svg}
  </g>
  <text x="50" y="21" font-family="${MONO}" font-size="10.5" font-weight="700" fill="${pal.textPrimary}">${esc(social.label)}</text>
  <text x="50" y="36" font-family="${MONO}" font-size="9.5" fill="${pal.textSecondary}">${esc(social.handle.slice(0, 24))}</text>
  <text x="${w - 12}" y="28" font-family="${MONO}" font-size="11" font-weight="700" text-anchor="end" fill="${pal.accentPrimary}">↗</text>
</svg>`;
}
