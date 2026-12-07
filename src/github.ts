import fs from "node:fs";
import path from "node:path";
import type {
  ContributionDay,
  GitHubRepoSummary,
  GitHubSnapshot,
} from "./types.js";

const LEVEL_MAP: Record<string, number> = {
  NONE: 0,
  FIRST_QUARTILE: 1,
  SECOND_QUARTILE: 2,
  THIRD_QUARTILE: 3,
  FOURTH_QUARTILE: 4,
};

const GRAPHQL_QUERY = `
query($login: String!) {
  user(login: $login) {
    login
    name
    bio
    company
    location
    avatarUrl(size: 400)
    createdAt
    followers { totalCount }
    following { totalCount }
    repositories(first: 100, ownerAffiliations: OWNER, privacy: PUBLIC, orderBy: { field: UPDATED_AT, direction: DESC }) {
      nodes {
        name
        description
        stargazerCount
        forkCount
        isFork
        url
        primaryLanguage { name }
        languages(first: 10, orderBy: { field: SIZE, direction: DESC }) {
          edges {
            size
            node { name }
          }
        }
      }
    }
    contributionsCollection {
      contributionCalendar {
        totalContributions
        weeks {
          contributionDays {
            date
            contributionCount
            contributionLevel
          }
        }
      }
    }
  }
}
`;

async function fetchViaGraphQL(
  username: string,
  token: string
): Promise<GitHubSnapshot> {
  const res = await fetch("https://api.github.com/graphql", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      "User-Agent": "itsmaazdev-profile-generator",
    },
    body: JSON.stringify({
      query: GRAPHQL_QUERY,
      variables: { login: username },
    }),
  });

  if (!res.ok) {
    throw new Error(`GraphQL HTTP ${res.status}`);
  }

  const payload = (await res.json()) as {
    data?: { user?: any };
    errors?: Array<{ message: string }>;
  };

  if (payload.errors?.length || !payload.data?.user) {
    throw new Error(
      payload.errors?.map((e) => e.message).join("; ") || "Empty GraphQL user"
    );
  }

  const u = payload.data.user;
  const repoNodes: any[] = u.repositories?.nodes || [];
  const repos: GitHubRepoSummary[] = repoNodes.map((r) => ({
    name: r.name,
    description: r.description || "",
    language: r.primaryLanguage?.name || null,
    stars: Number(r.stargazerCount) || 0,
    forks: Number(r.forkCount) || 0,
    isFork: Boolean(r.isFork),
    url: r.url,
  }));

  const languageBytes: Record<string, number> = {};
  const sourceRepos = repoNodes.some((r) => !r.isFork)
    ? repoNodes.filter((r) => !r.isFork)
    : repoNodes;
  for (const r of sourceRepos) {
    for (const edge of r.languages?.edges || []) {
      const lang = edge?.node?.name;
      const size = Number(edge?.size) || 0;
      if (lang && size > 0) {
        languageBytes[lang] = (languageBytes[lang] || 0) + size;
      }
    }
  }

  const days: ContributionDay[] = [];
  for (const w of u.contributionsCollection?.contributionCalendar?.weeks || []) {
    for (const d of w.contributionDays || []) {
      days.push({
        date: d.date,
        count: Number(d.contributionCount) || 0,
        level: LEVEL_MAP[d.contributionLevel] ?? 0,
      });
    }
  }
  days.sort((a, b) => a.date.localeCompare(b.date));

  return {
    fetchedAt: new Date().toISOString(),
    source: "github-graphql",
    user: {
      login: u.login,
      name: u.name || u.login,
      bio: u.bio || "",
      company: u.company || null,
      location: u.location || null,
      avatarUrl: u.avatarUrl || "",
      publicRepos: repos.length,
      originalRepos: repos.filter((r) => !r.isFork).length,
      followers: Number(u.followers?.totalCount) || 0,
      following: Number(u.following?.totalCount) || 0,
      totalStars: repos.reduce((acc, r) => acc + r.stars, 0),
      totalForks: repos.reduce((acc, r) => acc + r.forks, 0),
      createdAt: u.createdAt || new Date().toISOString(),
    },
    languages: languageBytes,
    repos,
    contributions: {
      total:
        Number(u.contributionsCollection?.contributionCalendar?.totalContributions) ||
        days.reduce((sum, d) => sum + d.count, 0),
      days,
    },
  };
}

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, " ");
}

async function fetchViaPublicHtml(
  username: string,
  fallback: GitHubSnapshot
): Promise<GitHubSnapshot> {
  const headers = { "User-Agent": "Mozilla/5.0 (compatible; ProfileGen/1.0)" };
  const [profileRes, contribRes, reposRes] = await Promise.all([
    fetch(`https://github.com/${encodeURIComponent(username)}`, { headers }),
    fetch(`https://github.com/users/${encodeURIComponent(username)}/contributions`, {
      headers,
    }),
    fetch(`https://github.com/${encodeURIComponent(username)}?tab=repositories`, {
      headers,
    }),
  ]);

  if (!profileRes.ok || !contribRes.ok) {
    throw new Error(`Public HTML HTTP ${profileRes.status}/${contribRes.status}`);
  }

  const [profileHtml, contribHtml, reposHtml] = await Promise.all([
    profileRes.text(),
    contribRes.text(),
    reposRes.ok ? reposRes.text() : Promise.resolve(""),
  ]);

  // Parse tooltips and calendar days
  const tooltips = new Map<string, number>();
  for (const m of contribHtml.matchAll(
    /for="(contribution-day-component-[^"]+)"[^>]*>([^<]+)<\/tool-tip>/g
  )) {
    const cntMatch = m[2].trim().match(/^(\d+)\s+contribution/);
    tooltips.set(m[1], cntMatch ? Number(cntMatch[1]) : 0);
  }

  const days: ContributionDay[] = [];
  for (const m of contribHtml.matchAll(/<td([^>]*ContributionCalendar-day[^>]*)>/g)) {
    const attrs = m[1];
    const idM = attrs.match(/id="([^"]+)"/);
    const dateM = attrs.match(/data-date="(\d{4}-\d{2}-\d{2})"/);
    const levelM = attrs.match(/data-level="(\d)"/);
    if (dateM && levelM) {
      const count = idM ? tooltips.get(idM[1]) ?? 0 : 0;
      days.push({
        date: dateM[1],
        level: Number(levelM[1]),
        count,
      });
    }
  }
  days.sort((a, b) => a.date.localeCompare(b.date));

  const totalMatch = contribHtml.match(
    /([\d,]+)\s+contributions\s+in\s+the\s+last\s+year/
  );
  const parsedTotal = totalMatch
    ? Number(totalMatch[1].replace(/,/g, ""))
    : days.reduce((s, d) => s + d.count, 0);

  const followersMatch = profileHtml.match(
    /class="text-bold color-fg-default">([^<]+)<\/span>\s*followers/
  );
  const followingMatch = profileHtml.match(
    /class="text-bold color-fg-default">([^<]+)<\/span>\s*following/
  );
  const bioMatch = profileHtml.match(
    /class="p-note user-profile-bio[^"]*"[^>]*>([\s\S]*?)<\/div>/
  );
  const avatarMatch = profileHtml.match(
    /https:\/\/avatars\.githubusercontent\.com\/u\/\d+\?v=4/
  );

  const repos: GitHubRepoSummary[] = [];
  if (reposHtml) {
    for (const block of reposHtml.matchAll(
      /<li[^>]*itemprop="owns"[^>]*>([\s\S]*?)<\/li>/g
    )) {
      const body = block[1];
      const nameM = body.match(/itemprop="name codeRepository"[^>]*>\s*([^<\s]+)/);
      const langM = body.match(/itemprop="programmingLanguage"[^>]*>([^<]+)<\/span>/);
      const descM = body.match(/itemprop="description"[^>]*>([\s\S]*?)<\/p>/);
      const starsM = body.match(/stargazers"[^>]*>([\s\S]*?)<\/a>/);
      const forksM = body.match(/forks"[^>]*>([\s\S]*?)<\/a>/);
      if (nameM) {
        const cleanNum = (raw?: RegExpMatchArray | null) =>
          Number(
            (raw?.[1] || "0").replace(/<[^>]+>/g, "").replace(/[^\d]/g, "") || "0"
          );
        repos.push({
          name: nameM[1],
          description: descM
            ? decodeHtmlEntities(descM[1].replace(/<[^>]+>/g, "")).trim()
            : "",
          language: langM ? langM[1].trim() : null,
          stars: cleanNum(starsM),
          forks: cleanNum(forksM),
          isFork: body.includes("Forked from"),
          url: `https://github.com/${username}/${nameM[1]}`,
        });
      }
    }
  }

  const finalRepos = repos.length > 0 ? repos : fallback.repos;

  // Compute language mix emphasizing original repositories over OSS forks
  const langScore: Record<string, number> = {};
  for (const r of finalRepos) {
    if (!r.language) continue;
    langScore[r.language] = (langScore[r.language] || 0) + (r.isFork ? 0.5 : 12);
  }

  return {
    fetchedAt: new Date().toISOString(),
    source: "github-public",
    user: {
      ...fallback.user,
      bio: bioMatch
        ? decodeHtmlEntities(bioMatch[1].replace(/<[^>]+>/g, "")).trim() ||
          fallback.user.bio
        : fallback.user.bio,
      avatarUrl: avatarMatch ? avatarMatch[0] : fallback.user.avatarUrl,
      publicRepos: finalRepos.length,
      originalRepos: finalRepos.filter((r) => !r.isFork).length,
      followers: followersMatch
        ? Number(followersMatch[1].replace(/[^\d]/g, "")) || fallback.user.followers
        : fallback.user.followers,
      following: followingMatch
        ? Number(followingMatch[1].replace(/[^\d]/g, "")) || fallback.user.following
        : fallback.user.following,
      totalStars: finalRepos.reduce((acc, r) => acc + r.stars, 0),
      totalForks: finalRepos.reduce((acc, r) => acc + r.forks, 0),
    },
    languages: Object.keys(langScore).length > 0 ? langScore : fallback.languages,
    repos: finalRepos,
    contributions: {
      total: parsedTotal,
      days: days.length > 0 ? days : fallback.contributions.days,
    },
  };
}

export async function loadGitHubSnapshot(
  rootDir: string,
  username: string,
  fallbackRelativePath: string,
  avatarRelativePath: string
): Promise<GitHubSnapshot> {
  const fallbackAbs = path.join(rootDir, fallbackRelativePath);
  const fallback = JSON.parse(
    fs.readFileSync(fallbackAbs, "utf8")
  ) as GitHubSnapshot;

  const token = process.env.GITHUB_TOKEN?.trim();
  let live: GitHubSnapshot | null = null;

  if (token) {
    try {
      live = await fetchViaGraphQL(username, token);
      console.log(`[github] Loaded live GraphQL data for @${username}`);
    } catch (err) {
      console.warn(
        `[github] GraphQL fetch failed (${(err as Error).message}), trying public HTML...`
      );
    }
  }

  if (!live && process.env.OFFLINE_SNAPSHOT !== "1") {
    try {
      live = await fetchViaPublicHtml(username, fallback);
      console.log(`[github] Loaded live public profile HTML for @${username}`);
    } catch (err) {
      console.warn(
        `[github] Public HTML fetch failed (${(err as Error).message}), using fallback snapshot.`
      );
    }
  }

  const finalSnapshot = live ?? { ...fallback, source: "github-snapshot" as const };

  // Persist refreshed snapshot if live fetch succeeded
  if (live) {
    fs.writeFileSync(fallbackAbs, JSON.stringify(finalSnapshot, null, 2));

    // Refresh avatar if live URL is reachable
    if (finalSnapshot.user.avatarUrl) {
      try {
        const avRes = await fetch(
          `${finalSnapshot.user.avatarUrl}${
            finalSnapshot.user.avatarUrl.includes("?") ? "&" : "?"
          }s=400`
        );
        if (avRes.ok) {
          const buf = Buffer.from(await avRes.arrayBuffer());
          if (buf.length > 1024) {
            fs.writeFileSync(path.join(rootDir, avatarRelativePath), buf);
          }
        }
      } catch {
        // Keep bundled avatar if offline or blocked
      }
    }
  }

  return finalSnapshot;
}
