import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { loadSnapshot, refreshFromGitHub } from '../src/services/github'
import type { GitHubProfile, LatestRelease, PortfolioSnapshot, RepoItem } from '../src/types'

const api = 'https://api.github.com'
const profilePath = '/users/Caspi7'
const reposPath = `${profilePath}/repos?sort=updated&per_page=100`

const profile: GitHubProfile = {
  login: 'Caspi7',
  name: null,
  avatar_url: 'https://example.com/avatar.png',
  html_url: 'https://github.com/Caspi7',
  bio: null,
  public_repos: 2,
}

const firstRepo: Omit<RepoItem, 'latestRelease' | 'readmeExcerpt'> = {
  name: 'first.repo',
  description: 'First repository',
  html_url: 'https://github.com/Caspi7/first.repo',
  homepage: null,
  language: 'TypeScript',
  stargazers_count: 7,
  forks_count: 1,
  fork: false,
  archived: false,
  topics: ['portfolio'],
  updated_at: '2025-03-01T00:00:00Z',
  pushed_at: '2025-02-01T00:00:00Z',
  default_branch: 'main',
  license: null,
}

const secondRepo = { ...firstRepo, name: 'second-repo', html_url: 'https://github.com/Caspi7/second-repo', topics: [] }
const { topics: _topics, ...secondRepoWithoutTopics } = secondRepo
const firstReleasePath = '/repos/Caspi7/first.repo/releases/latest'
const secondReleasePath = '/repos/Caspi7/second-repo/releases/latest'

const release: LatestRelease = {
  tag_name: 'v1.0.0',
  name: 'First release',
  html_url: 'https://github.com/Caspi7/first.repo/releases/tag/v1.0.0',
  published_at: '2025-03-01T00:00:00Z',
  assets: [],
}

const fetchMock = vi.fn<typeof fetch>()

function mockGitHub(routes: Record<string, (init?: RequestInit) => Response | Promise<Response>>): void {
  fetchMock.mockImplementation(async (input, init) => {
    const url = String(input)
    const route = url.startsWith(api) ? routes[url.slice(api.length)] : undefined
    if (!route) throw new Error(`Unexpected fetch URL: ${url}`)
    return route(init)
  })
}

beforeEach(() => {
  fetchMock.mockReset()
  vi.stubGlobal('fetch', fetchMock)
})

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('loadSnapshot', () => {
  it('fetches and returns the bundled portfolio snapshot', async () => {
    const snapshot: PortfolioSnapshot = {
      profile,
      generatedAt: '2025-03-02T00:00:00Z',
      repos: [{ ...firstRepo, latestRelease: release, readmeExcerpt: 'Example README' }],
    }
    fetchMock.mockResolvedValueOnce(Response.json(snapshot))

    await expect(loadSnapshot()).resolves.toEqual(snapshot)
    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(fetchMock).toHaveBeenCalledWith('/data/repos.json')
  })

  it('reports the HTTP status when the snapshot cannot be loaded', async () => {
    fetchMock.mockResolvedValueOnce(new Response('Not found', { status: 404 }))

    await expect(loadSnapshot()).rejects.toThrow('Could not load the portfolio snapshot (HTTP 404).')
  })

  it('propagates a network failure', async () => {
    const error = new TypeError('Failed to fetch')
    fetchMock.mockRejectedValueOnce(error)

    await expect(loadSnapshot()).rejects.toBe(error)
  })
})

describe('refreshFromGitHub', () => {
  it('follows repository pagination, hydrates releases, and reports progress with an ETA', async () => {
    const secondPage = `${reposPath}&page=2`
    mockGitHub({
      [profilePath]: () => Response.json(profile),
      [reposPath]: () => Response.json([firstRepo], {
        headers: { Link: `<${api}${secondPage}>; rel="next", <${api}${secondPage}>; rel="last"` },
      }),
      [secondPage]: () => Response.json([secondRepoWithoutTopics], {
        headers: { Link: `<${api}${reposPath}>; rel="prev"` },
      }),
      [firstReleasePath]: () => Response.json(release),
      [secondReleasePath]: () => new Response(null, { status: 404 }),
    })
    vi.spyOn(performance, 'now').mockReturnValueOnce(1_000).mockReturnValueOnce(3_100)
    const { signal } = new AbortController()
    const onProgress = vi.fn<(percent: number, message: string, etaSeconds: number | null) => void>()

    const snapshot = await refreshFromGitHub({ signal, onProgress })

    expect(snapshot).toEqual({
      profile,
      generatedAt: expect.any(String),
      repos: [
        { ...firstRepo, latestRelease: release, readmeExcerpt: null },
        { ...secondRepo, latestRelease: null, readmeExcerpt: null },
      ],
    })
    expect(new Date(snapshot.generatedAt).toISOString()).toBe(snapshot.generatedAt)
    const requestOptions = { headers: { Accept: 'application/vnd.github+json' }, signal }
    expect(fetchMock.mock.calls).toEqual(
      [profilePath, reposPath, secondPage, firstReleasePath, secondReleasePath]
        .map((path) => [`${api}${path}`, requestOptions]),
    )
    expect(onProgress.mock.calls).toEqual([
      [0, expect.stringMatching(/^Fetching GitHub profile and repositories/), null],
      [50, expect.stringMatching(/^Checking latest releases/), null],
      [75, 'Checked latest release for first.repo.', 3],
      [100, 'GitHub refresh complete.', 0],
    ])
  })

  it('completes without checking releases when the account has no repositories', async () => {
    const emptyProfile = { ...profile, public_repos: 0 }
    mockGitHub({
      [profilePath]: () => Response.json(emptyProfile),
      [reposPath]: () => Response.json([]),
    })
    const onProgress = vi.fn<(percent: number, message: string, etaSeconds: number | null) => void>()

    await expect(refreshFromGitHub({ onProgress })).resolves.toMatchObject({ profile: emptyProfile, repos: [] })
    expect(fetchMock).toHaveBeenCalledTimes(2)
    expect(onProgress.mock.calls.map(([percent, , eta]) => [percent, eta])).toEqual([[0, null], [100, 0]])
  })

  it('honors an already aborted signal before fetching or reporting progress', async () => {
    const controller = new AbortController()
    const onProgress = vi.fn()
    controller.abort()

    await expect(refreshFromGitHub({ signal: controller.signal, onProgress })).rejects.toBe(controller.signal.reason)
    expect(fetchMock).not.toHaveBeenCalled()
    expect(onProgress).not.toHaveBeenCalled()
  })

  it('propagates an abort during a release request and stops subsequent work', async () => {
    const controller = new AbortController()
    const reason = new DOMException('Refresh cancelled', 'AbortError')
    const onProgress = vi.fn()
    mockGitHub({
      [profilePath]: () => Response.json(profile),
      [reposPath]: () => Response.json([firstRepo, secondRepo]),
      [firstReleasePath]: (init) => {
        const signal = init?.signal
        if (signal !== controller.signal) throw new Error('Release request did not receive the supplied AbortSignal')

        return new Promise<Response>((_, reject) => {
          signal.addEventListener('abort', () => reject(signal.reason), { once: true })
          controller.abort(reason)
        })
      },
    })

    await expect(refreshFromGitHub({ signal: controller.signal, onProgress })).rejects.toBe(reason)
    expect(fetchMock.mock.calls.map(([url]) => url)).toEqual([
      `${api}${profilePath}`,
      `${api}${reposPath}`,
      `${api}${firstReleasePath}`,
    ])
    expect(onProgress.mock.calls.map(([percent]) => percent)).toEqual([0, 50])
  })

  it.each([
    { status: 429, headers: {}, body: 'Too many requests' },
    { status: 403, headers: { 'x-ratelimit-remaining': '0' }, body: 'Forbidden' },
    { status: 403, headers: { 'retry-after': '60' }, body: 'Forbidden' },
    { status: 403, headers: {}, body: 'API rate limit exceeded' },
  ])('reports rate limiting for HTTP $status with $headers and $body', async ({ status, headers, body }) => {
    mockGitHub({
      [profilePath]: () => Response.json(profile),
      [reposPath]: () => new Response(body, { status, headers: new Headers(Object.entries(headers)) }),
    })
    const onProgress = vi.fn()

    await expect(refreshFromGitHub({ onProgress })).rejects.toThrow('GitHub API rate limit reached. Try again later.')
    expect(onProgress).toHaveBeenCalledTimes(1)
  })

  it('reports an ordinary HTTP error even when GitHub returns 404 outside the release endpoint', async () => {
    mockGitHub({
      [profilePath]: () => new Response(null, { status: 404 }),
      [reposPath]: () => Response.json([]),
    })

    await expect(refreshFromGitHub()).rejects.toThrow(`GitHub returned HTTP 404 for ${profilePath}.`)
  })

  it('reports the failing release request and preserves the network error as its cause', async () => {
    const cause = new TypeError('Failed to fetch')
    mockGitHub({
      [profilePath]: () => Response.json(profile),
      [reposPath]: () => Response.json([firstRepo, secondRepo]),
      [firstReleasePath]: () => Promise.reject(cause),
    })
    const onProgress = vi.fn()

    await expect(refreshFromGitHub({ onProgress })).rejects.toMatchObject({
      message: `Network failure while contacting GitHub for ${firstReleasePath}.`,
      cause,
    })
    expect(fetchMock).toHaveBeenCalledTimes(3)
    expect(onProgress.mock.calls.map(([percent]) => percent)).toEqual([0, 50])
  })
})
