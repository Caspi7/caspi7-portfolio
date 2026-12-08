import type { FilterState, RepoItem, SortColumn, SortDirection, ThemeMode } from '../types'

const themeKey = 'caspi7-portfolio-theme'
const themes: readonly ThemeMode[] = ['system', 'light', 'dark', 'dark-blue']
const relativeTime = new Intl.RelativeTimeFormat('en', { numeric: 'auto' })
const relativeUnits = [
  ['year', 365 * 86400],
  ['month', 30 * 86400],
  ['week', 7 * 86400],
  ['day', 86400],
  ['hour', 3600],
  ['minute', 60],
  ['second', 1],
] as const

export function getSavedTheme(): ThemeMode {
  try {
    const saved = localStorage.getItem(themeKey)
    return themes.find((theme) => theme === saved) ?? 'system'
  } catch {
    return 'system'
  }
}

export function applyTheme(theme: ThemeMode): void {
  document.documentElement.dataset.theme = theme
  try {
    localStorage.setItem(themeKey, theme)
  } catch {
    // The theme still applies when storage is disabled.
  }
}

export function cycleTheme(current: ThemeMode): ThemeMode {
  return themes[themes.indexOf(current) + 1] ?? 'system'
}

export function filterRepos(repos: RepoItem[], filter: FilterState): RepoItem[] {
  const query = filter.query.trim().toLowerCase()

  return repos.filter((repo) => {
    if (filter.scope === 'featured' && !repo.topics.includes('plauncher') && repo.latestRelease === null) return false
    if (filter.scope === 'archived' && !repo.archived) return false
    if (filter.scope === 'language' && repo.language === null) return false
    if (filter.language !== null && repo.language !== filter.language) return false
    if (filter.topic !== null && !repo.topics.includes(filter.topic)) return false
    if (filter.onlyWithReleases && repo.latestRelease === null) return false

    return query === '' || [repo.name, repo.description, ...repo.topics, repo.readmeExcerpt, repo.language]
      .some((value) => value?.toLowerCase().includes(query))
  })
}

const sortValues: Record<SortColumn, (repo: RepoItem) => string | number | null> = {
  name: (repo) => repo.name,
  language: (repo) => repo.language,
  release: (repo) => repo.latestRelease === null ? null : Date.parse(repo.latestRelease.published_at),
  stars: (repo) => repo.stargazers_count,
  updated: (repo) => Date.parse(repo.updated_at),
}

export function sortRepos(repos: RepoItem[], column: SortColumn, direction: SortDirection): RepoItem[] {
  const getValue = sortValues[column]
  const multiplier = direction === 'asc' ? 1 : -1

  return [...repos].sort((a, b) => {
    const left = getValue(a)
    const right = getValue(b)
    if (left === null || right === null) return Number(left === null) - Number(right === null)
    const comparison = typeof left === 'number' && typeof right === 'number'
      ? left - right
      : String(left).localeCompare(String(right))
    return multiplier * comparison
  })
}

export function getLanguageCounts(repos: RepoItem[]): Array<{ language: string; count: number }> {
  const counts = new Map<string, number>()
  for (const { language } of repos) {
    if (language !== null) counts.set(language, (counts.get(language) ?? 0) + 1)
  }

  return Array.from(counts, ([language, count]) => ({ language, count }))
    .sort((a, b) => b.count - a.count || a.language.localeCompare(b.language))
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B'

  const units = ['B', 'KiB', 'MiB', 'GiB', 'TiB', 'PiB']
  let unitIndex = 0
  while (bytes >= 1024 && unitIndex < units.length - 1) {
    bytes /= 1024
    unitIndex += 1
  }
  const amount = unitIndex === 0 ? Math.round(bytes) : Number(bytes.toFixed(1))
  return `${amount} ${units[unitIndex]}`
}

export function formatRelativeDate(iso: string): string {
  const seconds = (Date.parse(iso) - Date.now()) / 1000
  if (!Number.isFinite(seconds)) return '—'
  const [unit, scale] = relativeUnits.find(([, size]) => Math.abs(seconds) >= size) ?? ['second', 1]
  return relativeTime.format(Math.trunc(seconds / scale), unit)
}
