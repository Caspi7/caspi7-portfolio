import type { GitHubProfile, LatestRelease, PortfolioSnapshot, RepoItem } from '../types'

const api = 'https://api.github.com'
const username = 'Caspi7'
const profilePath = `/users/${username}`
const reposPath = `${profilePath}/repos?sort=updated&per_page=100`

type GitHubRepo = Omit<RepoItem, 'latestRelease' | 'readmeExcerpt'>

async function requestGitHub(path: string, signal?: AbortSignal, allowNotFound = false): Promise<Response> {
  signal?.throwIfAborted()
  let response: Response
  try {
    response = await fetch(`${api}${path}`, {
      headers: { Accept: 'application/vnd.github+json' },
      signal: signal ?? null,
    })
  } catch (error) {
    signal?.throwIfAborted()
    throw new Error(`Network failure while contacting GitHub for ${path}.`, { cause: error })
  }

  signal?.throwIfAborted()
  if (response.ok || (allowNotFound && response.status === 404)) return response

  const isRateLimited = response.status === 429 || (response.status === 403 && (
    response.headers.get('x-ratelimit-remaining') === '0' ||
    response.headers.has('retry-after') ||
    /rate limit/i.test(await response.text().catch(() => ''))
  ))
  signal?.throwIfAborted()
  if (isRateLimited) throw new Error('GitHub API rate limit reached. Try again later.')
  throw new Error(`GitHub returned HTTP ${response.status} for ${path}.`)
}

async function readGitHubJson<T>(response: Response, path: string, signal?: AbortSignal): Promise<T> {
  try {
    const data: unknown = await response.json()
    signal?.throwIfAborted()
    return data as T
  } catch (error) {
    signal?.throwIfAborted()
    throw new Error(`Could not read the GitHub response for ${path}.`, { cause: error })
  }
}

async function getRepositories(signal?: AbortSignal): Promise<GitHubRepo[]> {
  const repos: GitHubRepo[] = []
  for (let page = 1; ; page += 1) {
    const path = page === 1 ? reposPath : `${reposPath}&page=${page}`
    const response = await requestGitHub(path, signal)
    repos.push(...await readGitHubJson<GitHubRepo[]>(response, path, signal))
    if (!/;\s*rel="next"/.test(response.headers.get('link') ?? '')) return repos
  }
}

export async function loadSnapshot(): Promise<PortfolioSnapshot> {
  const response = await fetch('/data/repos.json')
  if (!response.ok) throw new Error(`Could not load the portfolio snapshot (HTTP ${response.status}).`)
  const snapshot: unknown = await response.json()
  return snapshot as PortfolioSnapshot
}

export async function refreshFromGitHub(options?: {
  signal?: AbortSignal
  onProgress?: (percent: number, message: string, etaSeconds: number | null) => void
}): Promise<PortfolioSnapshot> {
  const { signal, onProgress } = options ?? {}
  signal?.throwIfAborted()
  onProgress?.(0, 'Fetching GitHub profile and repositories…', null)

  const [profile, repositories] = await Promise.all([
    requestGitHub(profilePath, signal).then((response) =>
      readGitHubJson<GitHubProfile>(response, profilePath, signal)),
    getRepositories(signal),
  ])
  signal?.throwIfAborted()

  const total = repositories.length + 2
  const repos: RepoItem[] = []
  const releaseStart = performance.now()
  if (repositories.length > 0) {
    onProgress?.(Math.round(200 / total), 'Checking latest releases…', null)
  }

  for (const repo of repositories) {
    const path = `/repos/${username}/${encodeURIComponent(repo.name)}/releases/latest`
    const response = await requestGitHub(path, signal, true)
    const latestRelease = response.status === 404 ? null : await readGitHubJson<LatestRelease>(response, path, signal)
    repos.push({ ...repo, topics: repo.topics ?? [], latestRelease, readmeExcerpt: null })

    const remaining = repositories.length - repos.length
    if (remaining > 0) {
      const secondsPerRepo = (performance.now() - releaseStart) / repos.length / 1000
      onProgress?.(
        Math.min(99, Math.round(100 * (repos.length + 2) / total)),
        `Checked latest release for ${repo.name}.`,
        Math.ceil(secondsPerRepo * remaining),
      )
    }
  }

  signal?.throwIfAborted()
  onProgress?.(100, 'GitHub refresh complete.', 0)
  signal?.throwIfAborted()
  return { profile, generatedAt: new Date().toISOString(), repos }
}
