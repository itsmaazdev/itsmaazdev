import fs from "node:fs";
import jpeg from "jpeg-js";
import { PNG } from "pngjs";
import type { AsciiPortraitGrid } from "./types.js";

const DENSITY_CHARS = " .'`^\",:;Il!i><~+_-?][}{1)(|/tfjrxnuvczXYUJCLQ0OZmwqpdbkhao*#MW&8%B@$";

interface RawImage {
  width: number;
  height: number;
  data: Uint8Array;
}

function decodeAvatar(filePath: string): RawImage {
  const buf = fs.readFileSync(filePath);
  const isPng =
    buf.length > 8 &&
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47;

  if (isPng) {
    const parsed = PNG.sync.read(buf);
    return {
      width: parsed.width,
      height: parsed.height,
      data: new Uint8Array(parsed.data),
    };
  }

  const decoded = jpeg.decode(buf, { useTArray: true, formatAsRGBA: true });
  return {
    width: decoded.width,
    height: decoded.height,
    data: decoded.data,
  };
}

function toHex(r: number, g: number, b: number): string {
  const clamp = (n: number) => Math.max(0, Math.min(255, Math.round(n)));
  return (
    "#" +
    [clamp(r), clamp(g), clamp(b)]
      .map((c) => c.toString(16).padStart(2, "0"))
      .join("")
  );
}

function colorDist(
  a: [number, number, number],
  b: [number, number, number]
): number {
  return Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2]);
}

export function generateAsciiPortrait(
  avatarPath: string,
  cols = 84,
  rows = 42
): AsciiPortraitGrid {
  const img = decodeAvatar(avatarPath);
  const lines: AsciiPortraitGrid["lines"] = [];

  for (let row = 0; row < rows; row++) {
    const y0 = Math.floor((row / rows) * img.height);
    const y1 = Math.max(y0 + 1, Math.floor(((row + 1) / rows) * img.height));

    const rawCells: Array<{
      ch: string;
      darkRgb: [number, number, number];
      lightRgb: [number, number, number];
    }> = [];

    for (let col = 0; col < cols; col++) {
      const x0 = Math.floor((col / cols) * img.width);
      const x1 = Math.max(x0 + 1, Math.floor(((col + 1) / cols) * img.width));

      let rSum = 0;
      let gSum = 0;
      let bSum = 0;
      let count = 0;

      for (let y = y0; y < y1; y++) {
        for (let x = x0; x < x1; x++) {
          const idx = (y * img.width + x) * 4;
          rSum += img.data[idx];
          gSum += img.data[idx + 1];
          bSum += img.data[idx + 2];
          count++;
        }
      }

      const r = rSum / count;
      const g = gSum / count;
      const b = bSum / count;
      const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;

      // Boost dark-mode midtones slightly while preserving crisp portrait contrast
      const charIdx = Math.min(
        DENSITY_CHARS.length - 1,
        Math.max(1, Math.floor(lum * (DENSITY_CHARS.length - 1)))
      );
      const ch = lum < 0.04 ? "." : DENSITY_CHARS[charIdx];

      const darkRgb: [number, number, number] = [
        Math.min(255, r * 1.15 + 18),
        Math.min(255, g * 1.15 + 18),
        Math.min(255, b * 1.15 + 22),
      ];
      const lightRgb: [number, number, number] = [
        Math.max(10, r * 0.72),
        Math.max(12, g * 0.72),
        Math.max(16, b * 0.74),
      ];

      rawCells.push({ ch, darkRgb, lightRgb });
    }

    // Merge consecutive runs with close RGB values to keep SVG crisp and compact
    const merged: AsciiPortraitGrid["lines"][number] = [];
    for (const cell of rawCells) {
      const prev = merged[merged.length - 1];
      if (
        prev &&
        colorDist(
          [
            parseInt(prev.darkColor.slice(1, 3), 16),
            parseInt(prev.darkColor.slice(3, 5), 16),
            parseInt(prev.darkColor.slice(5, 7), 16),
          ],
          cell.darkRgb
        ) < 28
      ) {
        prev.text += cell.ch;
      } else {
        merged.push({
          text: cell.ch,
          darkColor: toHex(...cell.darkRgb),
          lightColor: toHex(...cell.lightRgb),
        });
      }
    }

    lines.push(merged);
  }

  return { cols, rows, lines };
}

const BLOCK_GLYPHS: Record<string, string[]> = {
  A: [
    " ▄████▄ ",
    "██    ██",
    "████████",
    "██    ██",
    "██    ██",
  ],
  B: [
    "███████▄",
    "██    ██",
    "███████ ",
    "██    ██",
    "███████▀",
  ],
  C: [
    " ▄█████▄",
    "██      ",
    "██      ",
    "██      ",
    " ▀█████▀",
  ],
  D: [
    "███████▄",
    "██    ██",
    "██    ██",
    "██    ██",
    "███████▀",
  ],
  E: [
    "████████",
    "██      ",
    "██████  ",
    "██      ",
    "████████",
  ],
  F: [
    "████████",
    "██      ",
    "██████  ",
    "██      ",
    "██      ",
  ],
  G: [
    " ▄█████▄",
    "██      ",
    "██  ████",
    "██    ██",
    " ▀█████▀",
  ],
  H: [
    "██    ██",
    "██    ██",
    "████████",
    "██    ██",
    "██    ██",
  ],
  I: [
    "████████",
    "   ██   ",
    "   ██   ",
    "   ██   ",
    "████████",
  ],
  J: [
    "████████",
    "     ██ ",
    "     ██ ",
    "██   ██ ",
    " ▀████  ",
  ],
  K: [
    "██   ██ ",
    "██  ██  ",
    "█████   ",
    "██  ██  ",
    "██   ██ ",
  ],
  L: [
    "██      ",
    "██      ",
    "██      ",
    "██      ",
    "████████",
  ],
  M: [
    "██▄  ▄██",
    "████████",
    "██ ██ ██",
    "██    ██",
    "██    ██",
  ],
  N: [
    "██▄   ██",
    "███▄  ██",
    "██▀█▄ ██",
    "██  ▀███",
    "██    ██",
  ],
  O: [
    " ▄████▄ ",
    "██    ██",
    "██    ██",
    "██    ██",
    " ▀████▀ ",
  ],
  P: [
    "███████▄",
    "██    ██",
    "███████▀",
    "██      ",
    "██      ",
  ],
  Q: [
    " ▄████▄ ",
    "██    ██",
    "██  ▄ ██",
    "██   ▀██",
    " ▀████▀▄",
  ],
  R: [
    "███████▄",
    "██    ██",
    "███████▀",
    "██  ▀██ ",
    "██    ██",
  ],
  S: [
    " ▄█████▄",
    "██      ",
    " ▀████▄ ",
    "      ██",
    "▀██████ ",
  ],
  T: [
    "████████",
    "   ██   ",
    "   ██   ",
    "   ██   ",
    "   ██   ",
  ],
  U: [
    "██    ██",
    "██    ██",
    "██    ██",
    "██    ██",
    " ▀████▀ ",
  ],
  V: [
    "██    ██",
    "██    ██",
    "██    ██",
    " ▀████▀ ",
    "   ▀▀   ",
  ],
  W: [
    "██    ██",
    "██    ██",
    "██ ██ ██",
    "████████",
    "▀██  ██▀",
  ],
  X: [
    "██    ██",
    " ▀████▀ ",
    "   ██   ",
    " ▄████▄ ",
    "██    ██",
  ],
  Y: [
    "██    ██",
    " ▀████▀ ",
    "   ██   ",
    "   ██   ",
    "   ██   ",
  ],
  Z: [
    "████████",
    "    ▄██▀",
    "  ▄██▀  ",
    "▄██▀    ",
    "████████",
  ],
  " ": [
    "    ",
    "    ",
    "    ",
    "    ",
    "    ",
  ],
};

export function generateBlockAscii(text: string): string[] {
  const upper = text.toUpperCase();
  const rows = ["", "", "", "", ""];

  for (let i = 0; i < upper.length; i++) {
    const ch = upper[i];
    const glyph = BLOCK_GLYPHS[ch] || BLOCK_GLYPHS[" "];
    const sep = i === 0 ? "" : " ";
    for (let r = 0; r < 5; r++) {
      rows[r] += sep + glyph[r];
    }
  }
  return rows;
}
