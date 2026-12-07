import type { ComputedAnalytics, GitHubSnapshot } from "./types.js";

const LANGUAGE_COLORS: Record<string, string> = {
  TypeScript: "#3178c6",
  Python: "#3776ab",
  JavaScript: "#f1e05a",
  HTML: "#e34c26",
  CSS: "#563d7c",
  "C++": "#00599c",
  Go: "#00add8",
  Rust: "#dea584",
  Java: "#b07219",
  Haskell: "#5e5086",
  Shell: "#89e051",
  "Jupyter Notebook": "#da5b0b",
};

const MONTHS = [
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

const WEEKDAYS = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];

function formatShortDate(isoDate: string): string {
  if (!isoDate) return "—";
  const [y, m, d] = isoDate.split("-").map(Number);
  if (!y || !m || !d) return isoDate;
  return `${MONTHS[m - 1]} ${d}, ${y}`;
}

function formatCompactDate(isoDate: string): string {
  if (!isoDate) return "—";
  const [, m, d] = isoDate.split("-").map(Number);
  if (!m || !d) return isoDate;
  return `${MONTHS[m - 1]} ${d}`;
}

function formatMonthYear(ym: string): string {
  const [y, m] = ym.split("-").map(Number);
  if (!y || !m) return ym;
  return `${MONTHS[m - 1]} ${y}`;
}

function computeUptime(createdAt: string, firstActiveDate?: string): string {
  const refStr = firstActiveDate || createdAt;
  const start = new Date(refStr);
  const now = new Date();
  if (Number.isNaN(start.getTime())) return "Active";

  const diffDays = Math.max(
    1,
    Math.floor((now.getTime() - start.getTime()) / 86_400_000)
  );
  const years = Math.floor(diffDays / 365);
  const months = Math.floor((diffDays % 365) / 30);
  const days = diffDays % 30;
  if (years > 0) return `${years}y ${months}m`;
  if (months > 0) return `${months}m ${days}d`;
  return `${diffDays}d`;
}

export function computeAnalytics(snapshot: GitHubSnapshot): ComputedAnalytics {
  const days = [...snapshot.contributions.days].sort((a, b) =>
    a.date.localeCompare(b.date)
  );

  // Streaks & best day
  let longestStreak = 0;
  let longestStart = "";
  let longestEnd = "";
  let run = 0;
  let runStart = "";

  let bestDayCount = 0;
  let bestDayDate = "";
  let activeDaysCount = 0;

  const monthTotals = new Map<string, number>();
  const weekdayTotals = [0, 0, 0, 0, 0, 0, 0];

  for (const day of days) {
    if (day.count > 0) {
      activeDaysCount += 1;
      if (run === 0) runStart = day.date;
      run += 1;
      if (run >= longestStreak) {
        longestStreak = run;
        longestStart = runStart;
        longestEnd = day.date;
      }
      if (day.count > bestDayCount) {
        bestDayCount = day.count;
        bestDayDate = day.date;
      }
      const ym = day.date.slice(0, 7);
      monthTotals.set(ym, (monthTotals.get(ym) || 0) + day.count);

      const dt = new Date(`${day.date}T00:00:00Z`);
      if (!Number.isNaN(dt.getTime())) {
        weekdayTotals[dt.getUTCDay()] += day.count;
      }
    } else {
      run = 0;
    }
  }

  // Current streak (tolerates today having 0 yet if yesterday was active)
  let currentStreak = 0;
  let curStart = "";
  let curEnd = "";
  for (let i = days.length - 1; i >= 0; i--) {
    const d = days[i];
    if (d.count > 0) {
      if (!curEnd) curEnd = d.date;
      curStart = d.date;
      currentStreak += 1;
    } else if (i === days.length - 1) {
      continue;
    } else {
      break;
    }
  }

  let topMonthKey = "";
  let topMonthCount = 0;
  for (const [k, v] of monthTotals.entries()) {
    if (v > topMonthCount) {
      topMonthCount = v;
      topMonthKey = k;
    }
  }

  let topWdIdx = 0;
  for (let i = 1; i < weekdayTotals.length; i++) {
    if (weekdayTotals[i] > weekdayTotals[topWdIdx]) topWdIdx = i;
  }

  // Normalize top 5 languages
  const entries = Object.entries(snapshot.languages)
    .filter(([, val]) => val > 0)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5);

  const totalLang = entries.reduce((acc, [, v]) => acc + v, 0) || 1;
  const languageBreakdown = entries.map(([name, val], idx) => ({
    name,
    percent:
      idx === entries.length - 1
        ? Math.max(
            1,
            100 -
              entries
                .slice(0, -1)
                .reduce((s, [, v]) => s + Math.round((v / totalLang) * 100), 0)
          )
        : Math.max(1, Math.round((val / totalLang) * 100)),
    color: LANGUAGE_COLORS[name] || "#00d9ff",
  }));

  const totalContribs =
    snapshot.contributions.total || days.reduce((s, d) => s + d.count, 0);

  // Compute balanced developer scorecard (0-100 scales)
  const activity = Math.min(98, Math.max(45, Math.round(35 + (totalContribs / 450) * 60)));
  const velocity = Math.min(99, Math.max(55, Math.round(45 + (bestDayCount / 120) * 52)));
  const polyglot = Math.min(
    96,
    Math.max(50, 42 + Object.keys(snapshot.languages).length * 10)
  );
  const consistency = Math.min(
    95,
    Math.max(48, Math.round(38 + (longestStreak / 20) * 35 + (activeDaysCount / 60) * 20))
  );
  const shipping = Math.min(
    97,
    Math.max(
      52,
      Math.round(44 + snapshot.user.originalRepos * 6 + snapshot.user.publicRepos * 0.8)
    )
  );

  const totalScore = Math.round(
    (activity + velocity + polyglot + consistency + shipping) / 5
  );
  const rank =
    totalScore >= 90
      ? "S"
      : totalScore >= 82
        ? "A+"
        : totalScore >= 74
          ? "A"
          : totalScore >= 65
            ? "B+"
            : "B";

  const ovrRating = Math.min(96, Math.max(76, totalScore + 8));

  const firstActive = days.find((d) => d.count > 0)?.date;

  return {
    totalContributions: totalContribs,
    currentStreak,
    currentStreakRange:
      currentStreak > 0
        ? currentStreak === 1
          ? formatShortDate(curEnd)
          : `${formatCompactDate(curStart)} - ${formatCompactDate(curEnd)}`
        : "Ready to ignite",
    longestStreak,
    longestStreakRange:
      longestStreak > 0
        ? `${formatCompactDate(longestStart)} - ${formatCompactDate(longestEnd)}`
        : "—",
    bestDayCount,
    bestDayDate: bestDayDate ? formatShortDate(bestDayDate) : "—",
    topMonthLabel: topMonthKey ? formatMonthYear(topMonthKey) : "—",
    topMonthCount,
    topWeekday: weekdayTotals[topWdIdx] > 0 ? WEEKDAYS[topWdIdx] : "Thursday",
    activeDaysCount,
    uptimeLabel: computeUptime(snapshot.user.createdAt, firstActive),
    languageBreakdown,
    scorecard: {
      activity,
      velocity,
      polyglot,
      consistency,
      shipping,
      total: totalScore,
      rank,
    },
    ovrRating,
  };
}
