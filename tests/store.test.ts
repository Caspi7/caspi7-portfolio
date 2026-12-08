import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type {} from 'vitest/jsdom'
import {
  applyTheme,
  cycleTheme,
  filterRepos,
  formatBytes,
  formatRelativeDate,
  getLanguageCounts,
  getSavedTheme,
  sortRepos,
} from '../src/state/store'
import type { FilterState, LatestRelease, RepoItem, SortColumn } from '../src/types'

function makeRepo(name: string, overrides: Partial<RepoItem> = {}): RepoItem {
  return {
    name,
    description: null,
    html_url: `https://github.com/Caspi7/${name}`,
    homepage: null,
    language: null,
    stargazers_count: 0,
    forks_count: 0,
    fork: false,
    archived: false,
    topics: [],
    updated_at: '2025-01-01T00:00:00Z',
    pushed_at: '2025-01-01T00:00:00Z',
    default_branch: 'main',
    license: null,
    latestRelease: null,
    readmeExcerpt: null,
    ...overrides,
  }
}

function makeRelease(published_at: string): LatestRelease {
  return {
    tag_name: 'v1.0.0',
    name: null,
    html_url: 'https://github.com/Caspi7/example/releases/tag/v1.0.0',
    published_at,
    assets: [],
  }
}

describe('themes', () => {
  const themeKey = 'caspi7-portfolio-theme'

  beforeEach(() => {
    // Node can expose its own localStorage global, so use the browser storage from jsdom.
    vi.stubGlobal('localStorage', jsdom.window.localStorage)
  })

  afterEach(() => {
    vi.restoreAllMocks()
    localStorage.removeItem(themeKey)
    vi.unstubAllGlobals()
    delete document.documentElement.dataset.theme
  })

  it('uses the system theme when the saved theme is missing or invalid', () => {
    expect(getSavedTheme()).toBe('system')
    localStorage.setItem(themeKey, 'invalid')
    expect(getSavedTheme()).toBe('system')
  })

  it.each(['system', 'light', 'dark', 'dark-blue'] as const)('reads the saved %s theme', (theme) => {
    localStorage.setItem(themeKey, theme)
    expect(getSavedTheme()).toBe(theme)
  })

  it('uses the system theme when storage cannot be read', () => {
    vi.spyOn(jsdom.window.Storage.prototype, 'getItem').mockImplementation(() => {
      throw new DOMException('Storage is disabled', 'SecurityError')
    })
    expect(getSavedTheme()).toBe('system')
  })

  it.each(['system', 'light', 'dark', 'dark-blue'] as const)('applies and persists the %s theme', (theme) => {
    document.documentElement.dataset.theme = theme === 'dark' ? 'light' : 'dark'
    localStorage.setItem(themeKey, document.documentElement.dataset.theme)

    applyTheme(theme)

    expect(document.documentElement.dataset.theme).toBe(theme)
    expect(localStorage.getItem(themeKey)).toBe(theme)
  })

  it('applies the theme when storage cannot be written', () => {
    vi.spyOn(jsdom.window.Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('Storage is disabled', 'SecurityError')
    })

    applyTheme('dark-blue')

    expect(document.documentElement.dataset.theme).toBe('dark-blue')
  })

  it.each([
    ['system', 'light'],
    ['light', 'dark'],
    ['dark', 'dark-blue'],
    ['dark-blue', 'system'],
  ] as const)('cycles from %s to %s', (current, next) => {
    expect(cycleTheme(current)).toBe(next)
  })
})

describe('filterRepos', () => {
  const repos = [
    makeRepo('launcher', { description: 'Game manager', language: 'TypeScript', topics: ['plauncher'] }),
    makeRepo('toolkit', {
      language: 'Rust',
      topics: ['cli'],
      latestRelease: makeRelease('2025-02-01T00:00:00Z'),
    }),
    makeRepo('legacy', { language: 'Rust', topics: ['cli'], archived: true, readmeExcerpt: 'Migration guide' }),
    makeRepo('notes'),
  ]
  const defaults: FilterState = {
    query: '',
    scope: 'all',
    language: null,
    topic: null,
    onlyWithReleases: false,
  }

  function matchingNames(overrides: Partial<FilterState>): string[] {
    return filterRepos(repos, { ...defaults, ...overrides }).map(({ name }) => name)
  }

  it.each([
    ['  ToOlKiT  ', ['toolkit']],
    ['manager', ['launcher']],
    ['plauncher', ['launcher']],
    ['migration', ['legacy']],
    ['SCRIPT', ['launcher']],
    ['missing', []],
    ['   ', ['launcher', 'toolkit', 'legacy', 'notes']],
  ] as const)('matches query %j against searchable fields', (query, expected) => {
    expect(matchingNames({ query })).toEqual(expected)
  })

  it('includes featured repositories with the plauncher topic or a release', () => {
    expect(matchingNames({ scope: 'featured' })).toEqual(['launcher', 'toolkit'])
  })

  it('filters to archived repositories', () => {
    expect(matchingNames({ scope: 'archived' })).toEqual(['legacy'])
  })

  it('filters to repositories with a language or with a specific language', () => {
    expect(matchingNames({ scope: 'language' })).toEqual(['launcher', 'toolkit', 'legacy'])
    expect(matchingNames({ language: 'Rust' })).toEqual(['toolkit', 'legacy'])
  })

  it('filters by topic', () => {
    expect(matchingNames({ topic: 'cli' })).toEqual(['toolkit', 'legacy'])
  })

  it('filters to repositories with releases', () => {
    expect(matchingNames({ onlyWithReleases: true })).toEqual(['toolkit'])
  })

  it('requires all active filters to match', () => {
    const filter = { scope: 'featured', language: 'Rust', topic: 'cli', onlyWithReleases: true } as const
    expect(matchingNames({ ...filter, query: 'kit' })).toEqual(['toolkit'])
    expect(matchingNames({ ...filter, query: 'legacy' })).toEqual([])
  })
})

describe('sortRepos', () => {
  const repos = [
    makeRepo('beta', { stargazers_count: 2, updated_at: '2025-04-01T00:00:00Z' }),
    makeRepo('charlie', {
      language: 'Go',
      latestRelease: makeRelease('2025-06-01T00:00:00Z'),
      stargazers_count: 12,
      updated_at: '2025-03-01T00:00:00Z',
    }),
    makeRepo('alpha', {
      language: 'Rust',
      latestRelease: makeRelease('2025-05-01T00:00:00Z'),
      stargazers_count: 7,
      updated_at: '2025-05-01T00:00:00Z',
    }),
  ]

  const cases: Array<[SortColumn, string[], string[]]> = [
    ['name', ['alpha', 'beta', 'charlie'], ['charlie', 'beta', 'alpha']],
    ['language', ['charlie', 'alpha', 'beta'], ['alpha', 'charlie', 'beta']],
    ['release', ['alpha', 'charlie', 'beta'], ['charlie', 'alpha', 'beta']],
    ['stars', ['beta', 'alpha', 'charlie'], ['charlie', 'alpha', 'beta']],
    ['updated', ['charlie', 'beta', 'alpha'], ['alpha', 'beta', 'charlie']],
  ]

  it.each(cases)('sorts by %s in both directions while preserving input order', (column, asc, desc) => {
    const input = [...repos]
    Object.freeze(input)

    const ascending = sortRepos(input, column, 'asc')
    const descending = sortRepos(input, column, 'desc')

    expect(ascending.map(({ name }) => name)).toEqual(asc)
    expect(descending.map(({ name }) => name)).toEqual(desc)
    expect(ascending).not.toBe(input)
    expect(descending).not.toBe(input)
    expect(input.map(({ name }) => name)).toEqual(['beta', 'charlie', 'alpha'])
  })
})

describe('getLanguageCounts', () => {
  it('ignores missing languages and sorts by descending count, then by language', () => {
    const repos = [
      makeRepo('first', { language: 'TypeScript' }),
      makeRepo('second', { language: 'Rust' }),
      makeRepo('third', { language: 'Go' }),
      makeRepo('fourth', { language: 'Rust' }),
      makeRepo('fifth'),
    ]

    expect(getLanguageCounts(repos)).toEqual([
      { language: 'Rust', count: 2 },
      { language: 'Go', count: 1 },
      { language: 'TypeScript', count: 1 },
    ])
    expect(getLanguageCounts([])).toEqual([])
  })
})

describe('formatBytes', () => {
  it.each([
    [0, '0 B'],
    [-1, '0 B'],
    [NaN, '0 B'],
    [Infinity, '0 B'],
    [42.6, '43 B'],
    [1023, '1023 B'],
    [1024, '1 KiB'],
    [1536, '1.5 KiB'],
    [1_300_000, '1.2 MiB'],
    [1024 ** 3, '1 GiB'],
    [1024 ** 4, '1 TiB'],
    [1024 ** 5, '1 PiB'],
    [1024 ** 6, '1024 PiB'],
  ])('formats %s bytes as %s', (bytes, expected) => {
    expect(formatBytes(bytes)).toBe(expected)
  })
})

describe('formatRelativeDate', () => {
  afterEach(() => vi.useRealTimers())

  it.each([
    ['2025-01-01T00:00:00Z', 'last year'],
    ['2025-12-01T00:00:00Z', 'last month'],
    ['2025-12-25T00:00:00Z', 'last week'],
    ['2025-12-31T00:00:00Z', 'yesterday'],
    ['2025-12-31T21:30:00Z', '2 hours ago'],
    ['2025-12-31T23:57:30Z', '2 minutes ago'],
    ['2025-12-31T23:59:30Z', '30 seconds ago'],
    ['2026-01-01T00:00:00Z', 'now'],
    ['2026-01-01T00:02:30Z', 'in 2 minutes'],
    ['invalid', '\u2014'],
  ])('formats %s as %s', (iso, expected) => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-01-01T00:00:00Z'))

    expect(formatRelativeDate(iso)).toBe(expected)
  })
})
