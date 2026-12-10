import { profile, hidden, featured, contributions as contribConfig } from '../config';
import fallback from '../data/fallback.json';

export interface Repo {
  name: string;
  description: string | null;
  url: string;
  language: string | null;
  stars: number;
  pushedAt: string;
  homepage: string | null;
}
export interface Commit {
  repo: string;
  message: string;
  date: string;
  url: string;
}
export interface PR {
  title: string;
  url: string;
  date: string;
}
export interface Contribution {
  repo: string; // owner/name
  owner: string;
  name: string;
  description: string | null;
  summary: string;
  language: string | null;
  stars: number;
  url: string;
  merged: number; // merged PRs authored by me
  prs: PR[]; // latest few merged PRs
  first: string | null; // date of first merged PR
  last: string | null; // date of latest merged PR
  prsUrl: string;
}
export interface Pulse {
  repos: Repo[];
  contributions: Contribution[];
  commits: Commit[];
  weeks: number[]; // commits per week, oldest -> newest (12 weeks)
  languages: { name: string; count: number }[];
  stars: number;
  builtAt: string;
  live: boolean;
}

const WEEKS = 12;
const hiddenSet = new Set(hidden.map((h) => h.toLowerCase()));
const isVisible = (name: string) => !hiddenSet.has(name.toLowerCase());

const headers: Record<string, string> = {
  Accept: 'application/vnd.github+json',
  'User-Agent': 'portfolio-build',
  'X-GitHub-Api-Version': '2022-11-28',
  ...(process.env.GITHUB_TOKEN ? { Authorization: `Bearer ${process.env.GITHUB_TOKEN}` } : {}),
};

/* only the fields of the GitHub REST responses that the site reads */
interface ApiRepo {
  name: string;
  description: string | null;
  html_url: string;
  language: string | null;
  stargazers_count: number;
  pushed_at: string;
  homepage: string | null;
  fork: boolean;
  archived: boolean;
  private: boolean;
}
interface ApiCommit {
  html_url: string;
  commit: { message: string; author?: { date: string }; committer?: { date: string } };
}
interface ApiSearch {
  total_count?: number;
  items?: {
    title: string;
    html_url: string;
    closed_at: string | null;
    created_at: string;
    pull_request?: { merged_at: string | null };
  }[];
}

async function gh<T>(path: string): Promise<T> {
  const res = await fetch(`https://api.github.com${path}`, { headers });
  if (!res.ok) throw new Error(`${path} -> ${res.status}`);
  return res.json() as Promise<T>;
}

export async function getPulse(): Promise<Pulse> {
  const builtAt = new Date().toISOString();
  try {
    const raw = await gh<ApiRepo[]>(`/users/${profile.github}/repos?per_page=100&sort=pushed&type=owner`);
    const repos: Repo[] = raw
      .filter((r) => !r.fork && !r.archived && !r.private && isVisible(r.name))
      .map((r) => ({
        name: r.name,
        description: r.description,
        url: r.html_url,
        language: r.language,
        stars: r.stargazers_count,
        pushedAt: r.pushed_at,
        homepage: r.homepage || null,
      }));
    sortRepos(repos);

    // Commits for the last 12 weeks — only from visible repos.
    const since = new Date(Date.now() - WEEKS * 7 * 864e5).toISOString();
    const commits: Commit[] = [];
    await Promise.all(
      repos.map(async (r) => {
        try {
          const list = await gh<ApiCommit[]>(`/repos/${profile.github}/${r.name}/commits?since=${since}&per_page=100`);
          for (const c of list) {
            commits.push({
              repo: r.name,
              message: String(c.commit.message).split('\n')[0].slice(0, 90),
              date: c.commit.author?.date ?? c.commit.committer?.date ?? builtAt,
              url: c.html_url,
            });
          }
        } catch {
          /* empty repo or rate limit: skip */
        }
      }),
    );
    commits.sort((a, b) => +new Date(b.date) - +new Date(a.date));

    return { ...summarize(repos, commits, builtAt, true), contributions: await getContributions() };
  } catch (err) {
    console.warn('[github] falling back to static data:', (err as Error).message);
    const repos = (fallback.repos as Repo[]).filter((r) => isVisible(r.name));
    return { ...summarize(repos, [], builtAt, false), contributions: contribConfig.map((c) => staticContribution(c)) };
  }
}

const prsUrl = (repo: string) =>
  `https://github.com/${repo}/pulls?q=${encodeURIComponent(`is:pr is:merged author:${profile.github}`)}`;

function staticContribution(c: (typeof contribConfig)[number]): Contribution {
  const [owner, name] = c.repo.split('/');
  return {
    repo: c.repo,
    owner,
    name,
    description: c.description,
    summary: c.summary,
    language: null,
    stars: 0,
    url: `https://github.com/${c.repo}`,
    merged: 0,
    prs: [],
    first: null,
    last: null,
    prsUrl: prsUrl(c.repo),
  };
}

/** Upstream contributions: repo metadata + my merged PRs, each fetched independently so one failure can't sink the rest. */
async function getContributions(): Promise<Contribution[]> {
  return Promise.all(
    contribConfig.map(async (c) => {
      const out = staticContribution(c);
      try {
        const r = await gh<ApiRepo>(`/repos/${c.repo}`);
        out.description = c.description || r.description; // my wording wins: these repos belong to other people
        out.language = r.language;
        out.stars = r.stargazers_count;
        out.url = r.html_url;
      } catch {
        /* keep config fallback */
      }
      try {
        const q = encodeURIComponent(`is:pr is:merged author:${profile.github} repo:${c.repo}`);
        const res = await gh<ApiSearch>(`/search/issues?q=${q}&sort=created&order=desc&per_page=100`);
        const items: PR[] = (res.items ?? []).map((i) => ({
          title: String(i.title).trim().slice(0, 90),
          url: i.html_url,
          date: i.pull_request?.merged_at ?? i.closed_at ?? i.created_at,
        }));
        items.sort((a, b) => +new Date(b.date) - +new Date(a.date));
        out.merged = res.total_count ?? items.length;
        out.prs = items.slice(0, 4);
        out.last = items[0]?.date ?? null;
        out.first = items.at(-1)?.date ?? null;
      } catch {
        /* search rate-limited: show the card without counts */
      }
      return out;
    }),
  );
}

function sortRepos(repos: Repo[]) {
  const rank = (n: string) => {
    const i = featured.findIndex((f) => f.toLowerCase() === n.toLowerCase());
    return i === -1 ? 999 : i;
  };
  repos.sort((a, b) => rank(a.name) - rank(b.name) || +new Date(b.pushedAt) - +new Date(a.pushedAt));
}

function summarize(repos: Repo[], commits: Commit[], builtAt: string, live: boolean): Omit<Pulse, 'contributions'> {
  const now = Date.now();
  const weeks = Array<number>(WEEKS).fill(0);
  for (const c of commits) {
    const age = Math.floor((now - +new Date(c.date)) / (7 * 864e5));
    if (age >= 0 && age < WEEKS) weeks[WEEKS - 1 - age]++;
  }
  const langs = new Map<string, number>();
  for (const r of repos) if (r.language) langs.set(r.language, (langs.get(r.language) ?? 0) + 1);
  return {
    repos,
    commits: commits.slice(0, 5),
    weeks,
    languages: [...langs].map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count),
    stars: repos.reduce((s, r) => s + r.stars, 0),
    builtAt,
    live,
  };
}
