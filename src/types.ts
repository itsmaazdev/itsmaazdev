export type ThemeMode = "dark" | "light";

export interface ContributionDay {
  date: string;
  level: number;
  count: number;
}

export interface GitHubRepoSummary {
  name: string;
  description: string;
  language: string | null;
  stars: number;
  forks: number;
  isFork: boolean;
  url: string;
}

export interface GitHubUserSummary {
  login: string;
  name: string;
  bio: string;
  company: string | null;
  location: string | null;
  avatarUrl: string;
  publicRepos: number;
  originalRepos: number;
  followers: number;
  following: number;
  totalStars: number;
  totalForks: number;
  createdAt: string;
}

export interface GitHubSnapshot {
  fetchedAt: string;
  source: "github-graphql" | "github-public" | "github-snapshot";
  user: GitHubUserSummary;
  languages: Record<string, number>;
  repos: GitHubRepoSummary[];
  contributions: {
    total: number;
    days: ContributionDay[];
  };
}

export interface ComputedAnalytics {
  totalContributions: number;
  currentStreak: number;
  currentStreakRange: string;
  longestStreak: number;
  longestStreakRange: string;
  bestDayCount: number;
  bestDayDate: string;
  topMonthLabel: string;
  topMonthCount: number;
  topWeekday: string;
  activeDaysCount: number;
  uptimeLabel: string;
  languageBreakdown: Array<{
    name: string;
    percent: number;
    color: string;
  }>;
  scorecard: {
    activity: number;
    velocity: number;
    polyglot: number;
    consistency: number;
    shipping: number;
    total: number;
    rank: string;
  };
  ovrRating: number;
}

export interface FeaturedProjectConfig {
  id: string;
  name: string;
  tagline: string;
  stack: string;
  category: string;
  url: string;
  stars?: number;
}

export interface SocialLinkConfig {
  id: "github" | "portfolio" | "linkedin" | "x" | "instagram" | "discord" | "email";
  group: "Code & Work" | "Professional" | "Social & Community";
  label: string;
  handle: string;
  url: string;
}

export interface TechBadgeConfig {
  id: string;
  label: string;
  short: string;
  color: string;
}

export interface ProfileConfig {
  username: string;
  displayName: string;
  monogram: string;
  asciiBannerText: string;
  headline: string;
  subheadline: string;
  school: string;
  degree: string;
  batch: string;
  location: string;
  careerTarget: string;
  statusPill: string;
  avatarPath: string;
  fallbackSnapshotPath: string;
  theme: {
    dark: {
      canvasBg: string;
      cardBg: string;
      panelBg: string;
      border: string;
      textPrimary: string;
      textSecondary: string;
      textMuted: string;
      accentPrimary: string;
      accentSecondary: string;
      accentWarm: string;
      heatLevels: [string, string, string, string, string];
    };
    light: {
      canvasBg: string;
      cardBg: string;
      panelBg: string;
      border: string;
      textPrimary: string;
      textSecondary: string;
      textMuted: string;
      accentPrimary: string;
      accentSecondary: string;
      accentWarm: string;
      heatLevels: [string, string, string, string, string];
    };
  };
  featuredProjects: FeaturedProjectConfig[];
  techStack: TechBadgeConfig[];
  marqueeItems: string[];
  socials: SocialLinkConfig[];
}

export interface AsciiPortraitGrid {
  cols: number;
  rows: number;
  lines: Array<
    Array<{
      text: string;
      darkColor: string;
      lightColor: string;
    }>
  >;
}
