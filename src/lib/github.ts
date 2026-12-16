import { profile, hidden, featured, contributions as contribConfig } from '../config';
import fallback from '../data/fallback.json';

export interface Repo {
  name: string;
  description: string | null;
  url: string;
  language: string | null;
  stars: number;
  pushedAt: string;
  license: string | null;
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
/** One merged pull request or one release of mine, for the changelog. */
export interface LogEntry extends PR {
  kind: 'pr' | 'release';
  repo: string; // short name
  own: boolean;
}
export interface Contribution {
  repo: string; // owner/name
  owner: string;
  name: string;
  description: string | null;
  language: string | null;
  stars: number;
  url: string;
  merged: number; // merged PRs authored by me
  first: string | null; // date of first merged PR
  last: string | null; // date of latest merged PR
  prsUrl: string;
}
export interface Pulse {
  repos: Repo[];
  contributions: Contribution[];
  commits: Commit[]; // latest few, newest first
  log: LogEntry[] | null; // latest merged PRs and releases, newest first; null when GitHub couldn't be read
  builtAt: string;
}

const LOG_SIZE = 7;
const LOG_PER_REPO = 2; // so one busy project can't fill the changelog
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
  license: { spdx_id: string } | null;
  fork: boolean;
  archived: boolean;
  private: boolean;
}
interface ApiCommit {
  html_url: string;
  commit: { message: string; author?: { date: string }; committer?: { date: string } };
}
interface ApiRelease {
  name: string | null;
  tag_name: string;
  html_url: string;
  draft: boolean;
  published_at: string | null;
  created_at: string;
}
interface ApiSearch {
  total_count?: number;
  items?: {
    title: string;
    html_url: string;
    closed_at: string | null;
    created_at: string;
    repository_url: string;
    pull_request?: { merged_at: string | null };
  }[];
}

async function gh<T>(path: string): Promise<T> {
  const res = await fetch(`https://api.github.com${path}`, { headers });
  if (!res.ok) throw new Error(`${path} -> ${res.status}`);
  return res.json() as Promise<T>;
}

let cached: Promise<Pulse> | undefined;

/**
 * Both pages share one read of GitHub, and the dev server doesn't repeat it on every request.
 * A failed read isn't kept, so the next request tries again.
 */
export function getPulse(): Promise<Pulse> {
  cached ??= readPulse().then((pulse) => {
    if (!pulse.log) cached = undefined;
    return pulse;
  });
  return cached;
}

async function readPulse(): Promise<Pulse> {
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
        license: r.license && r.license.spdx_id !== 'NOASSERTION' ? r.license.spdx_id : null,
      }));
    sortRepos(repos);

    // Latest commits of mine, only from visible repos (a fork-based one also carries upstream authors).
    const commits: Commit[] = [];
    await Promise.all(
      repos.map(async (r) => {
        try {
          const list = await gh<ApiCommit[]>(
            `/repos/${profile.github}/${r.name}/commits?author=${profile.github}&per_page=3`,
          );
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

    const [contributions, log] = await Promise.all([getContributions(), getLog(repos)]);
    return { repos, contributions, commits: commits.slice(0, 3), log, builtAt };
  } catch (err) {
    console.warn('[github] falling back to static data:', (err as Error).message);
    const repos = (fallback.repos as Repo[]).filter((r) => isVisible(r.name));
    return { repos, contributions: contribConfig.map((c) => staticContribution(c)), commits: [], log: null, builtAt };
  }
}

const searchPrs = async (query: string) => {
  const q = encodeURIComponent(`is:pr is:merged author:${profile.github} ${query}`.trim());
  return gh<ApiSearch>(`/search/issues?q=${q}&sort=created&order=desc&per_page=100`);
};
const toPr = (i: NonNullable<ApiSearch['items']>[number]): PR => ({
  title: String(i.title).trim().slice(0, 120),
  url: i.html_url,
  date: i.pull_request?.merged_at ?? i.closed_at ?? i.created_at,
});
const newestFirst = (a: PR, b: PR) => +new Date(b.date) - +new Date(a.date);

/**
 * My latest merged PRs and releases. Only repos the site already shows are allowed through (visible
 * repos of mine plus the configured contributions), so hidden or unlisted repos can never leak into it.
 * Releases come only from my own repos: upstream releases are not mine.
 */
async function getLog(repos: Repo[]): Promise<LogEntry[] | null> {
  const allowed = new Map<string, { repo: string; own: boolean }>();
  for (const r of repos) allowed.set(`${profile.github}/${r.name}`.toLowerCase(), { repo: r.name, own: true });
  for (const c of contribConfig) allowed.set(c.repo.toLowerCase(), { repo: c.repo.split('/')[1], own: false });
  try {
    const res = await searchPrs('');
    const prs: LogEntry[] = (res.items ?? []).flatMap((i) => {
      const hit = allowed.get(i.repository_url.split('/repos/')[1]?.toLowerCase() ?? '');
      return hit ? [{ ...toPr(i), ...hit, kind: 'pr' as const }] : [];
    });
    const releases = (
      await Promise.all(
        repos.map(async (r): Promise<LogEntry[]> => {
          try {
            const list = await gh<ApiRelease[]>(`/repos/${profile.github}/${r.name}/releases?per_page=${LOG_PER_REPO}`);
            return list
              .filter((x) => !x.draft)
              .map((x) => ({
                kind: 'release' as const,
                repo: r.name,
                own: true,
                title: String(x.name?.trim() || x.tag_name).slice(0, 120),
                url: x.html_url,
                date: x.published_at ?? x.created_at,
              }));
          } catch {
            return []; // no releases or rate limit: skip
          }
        }),
      )
    ).flat();
    const seen = new Map<string, number>();
    return [...prs, ...releases]
      .sort(newestFirst)
      .filter((e) => {
        const n = (seen.get(e.repo) ?? 0) + 1;
        seen.set(e.repo, n);
        return n <= LOG_PER_REPO;
      })
      .slice(0, LOG_SIZE);
  } catch (err) {
    console.warn('[github] no changelog:', (err as Error).message);
    return null;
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
    language: null,
    stars: 0,
    url: `https://github.com/${c.repo}`,
    merged: 0,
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
        const res = await searchPrs(`repo:${c.repo}`);
        const items = (res.items ?? []).map(toPr).sort(newestFirst);
        out.merged = res.total_count ?? items.length;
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
