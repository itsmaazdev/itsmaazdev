import {
  esc,
  renderAsciiBanner,
  renderAsciiPortrait,
  renderDomainShowcaseCards,
  renderDualShowcaseCards,
  renderHeader,
  renderHeatmapWithSnake,
  renderLanguagesAndStack,
  renderMarqueeAndTrophies,
  renderNeofetch,
  renderScorecardAndStreak,
  renderTerminalProfileCard,
  type RenderContext,
} from "./widgets.js";

export const CANVAS_WIDTH = 800;
export const CANVAS_HEIGHT = 2204;

export function renderProfileSvg(ctx: RenderContext): string {
  const pal = ctx.config.theme[ctx.theme];
  const padX = 12;

  const headerSvg = renderHeader(ctx, padX, 12);
  const portraitSvg = renderAsciiPortrait(ctx, padX, 120);
  const neofetchSvg = renderNeofetch(ctx, 304, 120);
  const langsStackSvg = renderLanguagesAndStack(ctx, padX, 412);
  const asciiBannerSvg = renderAsciiBanner(ctx, padX, 608);
  const showcaseCardsSvg = renderDualShowcaseCards(ctx, padX, 736);
  const terminalCardSvg = renderTerminalProfileCard(ctx, padX, 1036);
  const scorecardStreakSvg = renderScorecardAndStreak(ctx, padX, 1360);
  const heatmap = renderHeatmapWithSnake(ctx, padX, 1624);
  const domainShowcaseSvg = renderDomainShowcaseCards(ctx, padX, 1862);
  const marqueeAndTrophiesSvg = renderMarqueeAndTrophies(
    ctx,
    1982,
    2050,
    padX
  );

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg width="${CANVAS_WIDTH}" height="${CANVAS_HEIGHT}" viewBox="0 0 ${CANVAS_WIDTH} ${CANVAS_HEIGHT}" fill="none" xmlns="http://www.w3.org/2000/svg" role="img">
  <title>${esc(ctx.config.displayName)} (@${esc(ctx.config.username)}) — GitHub Terminal Profile</title>
  <style>
    * { box-sizing: border-box; }
    text { user-select: none; }

    @keyframes sweepTrace {
      0% { stroke-dashoffset: 310; }
      100% { stroke-dashoffset: 0; }
    }
    .sweep-line {
      animation: sweepTrace 5.5s linear infinite;
    }

    @keyframes pulseDot {
      0%, 100% { opacity: 1; transform: scale(1); }
      50% { opacity: 0.45; transform: scale(0.85); }
    }
    .pulse-dot {
      transform-box: fill-box;
      transform-origin: center;
      animation: pulseDot 2s ease-in-out infinite;
    }

    @keyframes asciiReveal {
      from { opacity: 0; }
      to { opacity: 1; }
    }
    .ascii-row {
      opacity: 0;
      animation: asciiReveal 80ms ease-out forwards;
    }

    @keyframes barGrow {
      from { transform: scaleX(0); opacity: 0.3; }
      to { transform: scaleX(1); opacity: 1; }
    }
    .bar-grow {
      transform-box: fill-box;
      transform-origin: left center;
      animation: barGrow 450ms cubic-bezier(0.22, 1, 0.36, 1) both;
    }

    @keyframes fadeItem {
      from { opacity: 0; }
      to { opacity: 1; }
    }
    .fade-item {
      animation: fadeItem 380ms ease-out both;
    }

    @keyframes blinkCursor {
      0%, 49% { opacity: 1; }
      50%, 100% { opacity: 0; }
    }
    .blink-cursor {
      animation: blinkCursor 1.1s step-end infinite;
    }

    @keyframes holoSheen {
      0%, 100% { opacity: 0.25; }
      50% { opacity: 0.8; }
    }
    .holo-sheen {
      animation: holoSheen 4.5s ease-in-out infinite;
    }

    ${heatmap.style}

    @media (prefers-reduced-motion: reduce) {
      *, *::before, *::after {
        animation: none !important;
        transition: none !important;
      }
      .ascii-row { opacity: 1 !important; }
    }
  </style>

  <rect width="${CANVAS_WIDTH}" height="${CANVAS_HEIGHT}" fill="${pal.canvasBg}" />
  ${headerSvg}
  ${portraitSvg}
  ${neofetchSvg}
  ${langsStackSvg}
  ${asciiBannerSvg}
  ${showcaseCardsSvg}
  ${terminalCardSvg}
  ${scorecardStreakSvg}
  ${heatmap.markup}
  ${domainShowcaseSvg}
  ${marqueeAndTrophiesSvg}
</svg>
`;
}
