import { el } from '../utils/dom'
import type { FilterState, RepoItem, ThemeMode } from '../types'

export type PillTone =
  | 'neutral'
  | 'success'
  | 'warning'
  | 'danger'
  | 'drive'
  | 'info'
  | 'accent'
  | 'teal'
  | 'imported'

export type ChipTone = 'accent' | 'imported' | 'teal' | 'warning' | 'success' | 'danger'

export type QuickOriginKey = 'all' | 'featured' | 'releases' | 'custom'

export function createSemanticPill(
  text: string,
  options?: {
    tone?: PillTone
    dot?: boolean
    title?: string
    onClick?: () => void
  },
): HTMLElement {
  const tone = options?.tone ?? 'neutral'
  const classes = ['semantic-pill']
  if (tone !== 'neutral') classes.push(`semantic-pill--${tone}`)
  if (options?.dot) classes.push('semantic-pill--dot')
  if (options?.onClick) classes.push('semantic-pill--interactive')

  const tag = options?.onClick ? 'button' : 'span'
  return el(
    tag,
    {
      className: classes.join(' '),
      type: options?.onClick ? 'button' : undefined,
      title: options?.title,
      on: options?.onClick ? { click: options.onClick } : undefined,
    },
    options?.dot ? el('span', { className: 'semantic-pill__dot', attrs: { 'aria-hidden': 'true' } }) : null,
    text,
  )
}

export function createChipPill(
  label: string,
  tone: ChipTone,
  onRemove: () => void,
  title?: string,
): HTMLButtonElement {
  return el(
    'button',
    {
      type: 'button',
      className: `chip-pill chip-pill--${tone}`,
      title: title ?? `Remove filter: ${label}`,
      attrs: { 'aria-label': `Remove filter ${label}` },
      on: { click: onRemove },
    },
    label,
    el('span', { className: 'chip-pill__close', text: '×', attrs: { 'aria-hidden': 'true' } }),
  )
}

export function getLanguageTone(language: string | null): PillTone {
  if (!language) return 'neutral'
  switch (language.toLowerCase()) {
    case 'rust':
      return 'warning'
    case 'c#':
      return 'imported'
    case 'typescript':
    case 'javascript':
      return 'drive'
    case 'python':
    case 'powershell':
    case 'shell':
      return 'teal'
    default:
      return 'info'
  }
}

export function getThemeLabel(theme: ThemeMode): string {
  switch (theme) {
    case 'system':
      return 'System'
    case 'light':
      return 'Light'
    case 'dark':
      return 'Dark'
    case 'dark-blue':
      return 'Dark Blue'
  }
}

export function isFeaturedRepo(repo: RepoItem): boolean {
  return repo.topics.includes('plauncher')
}

export function getActiveOriginKey(filter: FilterState): QuickOriginKey {
  if (filter.scope === 'all' && filter.topic === null && !filter.onlyWithReleases) {
    return 'all'
  }
  if (
    (filter.scope === 'featured' || filter.topic === 'plauncher') &&
    !filter.onlyWithReleases
  ) {
    return 'featured'
  }
  if (filter.scope === 'all' && filter.topic === null && filter.onlyWithReleases) {
    return 'releases'
  }
  return 'custom'
}
