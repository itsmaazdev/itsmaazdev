import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { profileConfig } from "../config/profile.config.js";
import { computeAnalytics } from "./analytics.js";
import { generateAsciiPortrait } from "./ascii.js";
import { loadGitHubSnapshot } from "./github.js";
import { renderProfileSvg } from "./renderer.js";
import { renderStandaloneSnakeSvg } from "./snake.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");

async function main(): Promise<void> {
  const distDir = path.join(rootDir, "dist");
  const previewDir = path.join(rootDir, "preview");
  fs.mkdirSync(distDir, { recursive: true });
  fs.mkdirSync(previewDir, { recursive: true });

  console.log(`[generate] Building profile assets for @${profileConfig.username}...`);

  const snapshot = await loadGitHubSnapshot(
    rootDir,
    profileConfig.username,
    profileConfig.fallbackSnapshotPath,
    profileConfig.avatarPath
  );
  const analytics = computeAnalytics(snapshot);
  const portrait = generateAsciiPortrait(
    path.join(rootDir, profileConfig.avatarPath),
    84,
    42
  );

  const darkSvg = renderProfileSvg({
    config: profileConfig,
    snapshot,
    analytics,
    portrait,
    theme: "dark",
  });

  const lightSvg = renderProfileSvg({
    config: profileConfig,
    snapshot,
    analytics,
    portrait,
    theme: "light",
  });

  const snakeDark = renderStandaloneSnakeSvg(
    snapshot.contributions.days,
    "dark",
    profileConfig.username
  );
  const snakeLight = renderStandaloneSnakeSvg(
    snapshot.contributions.days,
    "light",
    profileConfig.username
  );

  fs.writeFileSync(path.join(distDir, "profile-dark.svg"), darkSvg, "utf8");
  fs.writeFileSync(path.join(distDir, "profile-light.svg"), lightSvg, "utf8");
  fs.writeFileSync(path.join(distDir, "snake-dark.svg"), snakeDark, "utf8");
  fs.writeFileSync(path.join(distDir, "snake-light.svg"), snakeLight, "utf8");

  // Emit preview metadata bundle so preview/index.html works directly over file:// or HTTP
  const previewPayload = {
    generatedAt: new Date().toISOString(),
    config: profileConfig,
    snapshot: {
      fetchedAt: snapshot.fetchedAt,
      source: snapshot.source,
      user: snapshot.user,
      reposCount: snapshot.repos.length,
    },
    analytics,
  };

  fs.writeFileSync(
    path.join(previewDir, "profile-data.js"),
    `window.__PROFILE_PREVIEW_DATA__ = ${JSON.stringify(previewPayload, null, 2)};\n`,
    "utf8"
  );

  console.log(
    `[generate] Done! Total contribs=${analytics.totalContributions}, rank=${analytics.scorecard.rank} (${analytics.scorecard.total}/100), OVR=${analytics.ovrRating}`
  );
  console.log(
    `[generate] Wrote dist/profile-dark.svg (${(darkSvg.length / 1024).toFixed(1)} KB), dist/profile-light.svg (${(lightSvg.length / 1024).toFixed(1)} KB)`
  );
}

main().catch((err) => {
  console.error("[generate] Fatal error:", err);
  process.exit(1);
});
