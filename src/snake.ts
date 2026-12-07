import type { ContributionDay, ThemeMode } from "./types.js";

export interface GridPoint {
  col: number;
  row: number;
  level: number;
  date: string;
}

export interface SnakeSimulation {
  cols: number;
  rows: number;
  cells: GridPoint[];
  path: Array<{ col: number; row: number }>;
  eatenAtStep: Map<string, number>;
}

/**
 * Builds a deterministic 53x7 contribution grid (columns = weeks, rows = Sun..Sat)
 * and computes a smooth Manhattan snake path that visits every active contribution cell.
 */
export function simulateContributionSnake(
  days: ContributionDay[]
): SnakeSimulation {
  const padded = days.slice(-371); // up to 53 weeks
  const cells: GridPoint[] = [];

  // Align start column so each column is 7 days (Sun..Sat)
  const firstDate = padded[0]?.date ? new Date(`${padded[0].date}T00:00:00Z`) : new Date();
  const startDow = Number.isNaN(firstDate.getTime()) ? 0 : firstDate.getUTCDay();

  let index = 0;
  for (let col = 0; col < 53; col++) {
    for (let row = 0; row < 7; row++) {
      if (col === 0 && row < startDow) {
        cells.push({ col, row, level: 0, date: "" });
        continue;
      }
      const d = padded[index++];
      cells.push({
        col,
        row,
        level: d ? d.level : 0,
        date: d ? d.date : "",
      });
    }
  }

  const remaining = new Set(
    cells.filter((c) => c.level > 0).map((c) => `${c.col},${c.row}`)
  );

  const path: Array<{ col: number; row: number }> = [{ col: 0, row: 0 }];
  const eatenAtStep = new Map<string, number>();

  let cur = { col: 0, row: 0 };
  if (remaining.has("0,0")) {
    remaining.delete("0,0");
    eatenAtStep.set("0,0", 0);
  }

  // Sweep greedily toward the nearest active cell, stepping 1 square at a time
  const maxSteps = 750;
  while (remaining.size > 0 && path.length < maxSteps) {
    let bestKey = "";
    let bestDist = Infinity;
    for (const key of remaining) {
      const [tc, tr] = key.split(",").map(Number);
      // Slight horizontal preference keeps sweep visually smooth left-to-right
      const dist = Math.abs(tc - cur.col) * 1.1 + Math.abs(tr - cur.row);
      if (dist < bestDist) {
        bestDist = dist;
        bestKey = key;
      }
    }
    if (!bestKey) break;
    const [tc, tr] = bestKey.split(",").map(Number);

    while ((cur.col !== tc || cur.row !== tr) && path.length < maxSteps) {
      if (cur.col < tc) cur = { col: cur.col + 1, row: cur.row };
      else if (cur.col > tc) cur = { col: cur.col - 1, row: cur.row };
      else if (cur.row < tr) cur = { col: cur.col, row: cur.row + 1 };
      else if (cur.row > tr) cur = { col: cur.col, row: cur.row - 1 };

      path.push(cur);
      const k = `${cur.col},${cur.row}`;
      if (remaining.has(k)) {
        remaining.delete(k);
        eatenAtStep.set(k, path.length - 1);
      }
    }
  }

  // Exit off right edge cleanly
  while (cur.col < 53 && path.length < maxSteps) {
    cur = { col: cur.col + 1, row: cur.row };
    path.push(cur);
  }

  return { cols: 53, rows: 7, cells, path, eatenAtStep };
}

export function renderSnakeOverlay(opts: {
  idPrefix: string;
  sim: SnakeSimulation;
  cellSize: number;
  cellGap: number;
  originX: number;
  originY: number;
  heatLevels: [string, string, string, string, string];
  snakeColor: string;
  strokeColor: string;
  durationMs?: number;
}): { style: string; markup: string } {
  const {
    idPrefix,
    sim,
    cellSize,
    cellGap,
    originX,
    originY,
    heatLevels,
    snakeColor,
    strokeColor,
    durationMs = 16000,
  } = opts;

  const stepUnit = cellSize + cellGap;
  const totalSteps = Math.max(1, sim.path.length - 1);

  // Sample path keyframes (~55 keyframes max to keep CSS small & buttery smooth)
  const sampleEvery = Math.max(1, Math.floor(sim.path.length / 55));
  const indices: number[] = [];
  for (let i = 0; i < sim.path.length; i += sampleEvery) {
    indices.push(i);
  }
  if (indices[indices.length - 1] !== sim.path.length - 1) {
    indices.push(sim.path.length - 1);
  }

  const segmentOffsets = [0, 2, 4, 6];
  const segmentSizes = [cellSize, cellSize * 0.84, cellSize * 0.7, cellSize * 0.56];
  const segmentOpacities = [1, 0.78, 0.56, 0.36];

  const cssRules: string[] = [];

  segmentOffsets.forEach((lag, segIdx) => {
    const frames: string[] = [];
    for (const idx of indices) {
      const pct = ((idx / totalSteps) * 100).toFixed(2);
      const pt = sim.path[Math.max(0, idx - lag)] || sim.path[0];
      const tx = (originX + pt.col * stepUnit + (cellSize - segmentSizes[segIdx]) / 2).toFixed(1);
      const ty = (originY + pt.row * stepUnit + (cellSize - segmentSizes[segIdx]) / 2).toFixed(1);
      frames.push(`${pct}%{transform:translate(${tx}px,${ty}px)}`);
    }
    cssRules.push(
      `@keyframes ${idPrefix}-s${segIdx}{${frames.join("")}}` +
        `.${idPrefix}-s${segIdx}{animation:${idPrefix}-s${segIdx} ${durationMs}ms linear infinite;}`
    );
  });

  // Group cells eaten by similar % timestamps into ~20 animation buckets
  const bucketMap = new Map<string, number>();
  const cellRects: string[] = [];

  for (const c of sim.cells) {
    const cx = (originX + c.col * stepUnit).toFixed(1);
    const cy = (originY + c.row * stepUnit).toFixed(1);
    const key = `${c.col},${c.row}`;
    const eatenStep = sim.eatenAtStep.get(key);
    const baseFill = heatLevels[Math.min(4, Math.max(0, c.level))];

    if (eatenStep !== undefined && c.level > 0) {
      const pctNum = Math.min(97, Math.max(1, Math.round((eatenStep / totalSteps) * 100)));
      const bucketKey = `${c.level}-${pctNum}`;
      if (!bucketMap.has(bucketKey)) {
        bucketMap.set(bucketKey, bucketMap.size);
        const bid = bucketMap.get(bucketKey)!;
        cssRules.push(
          `@keyframes ${idPrefix}-c${bid}{0%,${Math.max(0, pctNum - 1)}%{fill:${baseFill}}${pctNum}%,98%{fill:${heatLevels[0]}}100%{fill:${baseFill}}}` +
            `.${idPrefix}-c${bid}{animation:${idPrefix}-c${bid} ${durationMs}ms linear infinite;}`
        );
      }
      const bid = bucketMap.get(bucketKey)!;
      cellRects.push(
        `<rect class="${idPrefix}-c${bid}" x="${cx}" y="${cy}" width="${cellSize}" height="${cellSize}" rx="2.5" fill="${baseFill}" stroke="${strokeColor}" stroke-width="0.6"/>`
      );
    } else {
      cellRects.push(
        `<rect x="${cx}" y="${cy}" width="${cellSize}" height="${cellSize}" rx="2.5" fill="${baseFill}" stroke="${strokeColor}" stroke-width="0.6"/>`
      );
    }
  }

  const snakeRects = segmentOffsets.map(
    (_, idx) =>
      `<rect class="${idPrefix}-s${idx}" width="${segmentSizes[idx].toFixed(1)}" height="${segmentSizes[idx].toFixed(1)}" rx="3.5" fill="${snakeColor}" opacity="${segmentOpacities[idx]}"/>`
  );

  return {
    style: cssRules.join("\n"),
    markup: `${cellRects.join("\n")}\n${snakeRects.join("\n")}`,
  };
}

export function renderStandaloneSnakeSvg(
  days: ContributionDay[],
  theme: ThemeMode,
  username: string
): string {
  const sim = simulateContributionSnake(days);
  const isDark = theme === "dark";
  const bg = isDark ? "#05070b" : "#ffffff";
  const border = isDark ? "#1e293b" : "#cbd5e1";
  const heatLevels: [string, string, string, string, string] = isDark
    ? ["#111827", "#0c4a6e", "#0284c7", "#00b4d8", "#22d3ee"]
    : ["#e2e8f0", "#bae6fd", "#38bdf8", "#0284c7", "#0369a1"];
  const snakeColor = isDark ? "#10b981" : "#059669";

  const { style, markup } = renderSnakeOverlay({
    idPrefix: `snk_${theme}`,
    sim,
    cellSize: 12,
    cellGap: 3,
    originX: 22,
    originY: 40,
    heatLevels,
    snakeColor,
    strokeColor: isDark ? "#0b1120" : "#f8fafc",
  });

  const width = 836;
  const height = 166;
  const textFill = isDark ? "#94a3b8" : "#475569";
  const accentFill = isDark ? "#00d9ff" : "#0284c7";

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img">
  <title>@${username} — Contribution Snake</title>
  <style>
    text { font-family: 'JetBrains Mono', 'Fira Code', 'SFMono-Regular', Menlo, Consolas, monospace; }
    ${style}
    @media (prefers-reduced-motion: reduce) { * { animation: none !important; } }
  </style>
  <rect x="0.5" y="0.5" width="${width - 1}" height="${height - 1}" rx="8" fill="${bg}" stroke="${border}"/>
  <text x="22" y="25" font-size="11" font-weight="600" fill="${accentFill}">@${username} // contribution-snake</text>
  <text x="${width - 22}" y="25" font-size="10.5" text-anchor="end" fill="${textFill}">53 weeks · live graph path</text>
  ${markup}
</svg>`;
}
