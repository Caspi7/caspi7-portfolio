import { formatRelativeDate } from '../state/store'
import type { GitHubProfile, ThemeMode } from '../types'
import { el, replaceChildren, safeExternalUrl } from '../utils/dom'
import { createIcon } from './Icons'
import { createSemanticPill, getThemeLabel } from './SemanticPill'

export interface SiteFooterCallbacks {
  onCycleTheme: () => void
}

export interface SiteFooterState {
  profile: GitHubProfile | null
  generatedAt: string | null
  sourceKind: 'snapshot' | 'live'
  theme: ThemeMode
}

export interface SiteFooterView {
  element: HTMLElement
  update: (state: SiteFooterState) => void
}

function formatSyncLabel(generatedAt: string | null, sourceKind: 'snapshot' | 'live'): { text: string; title?: string } {
  const prefix = sourceKind === 'live' ? 'Live GitHub sync' : 'Snapshot updated'
  if (!generatedAt) return { text: `${prefix}: pending` }

  const parsed = Date.parse(generatedAt)
  if (!Number.isFinite(parsed)) return { text: `${prefix}: —` }

  return {
    text: `${prefix} ${formatRelativeDate(generatedAt)}`,
    title: new Date(parsed).toLocaleString(),
  }
}

export function createSiteFooter(callbacks: SiteFooterCallbacks): SiteFooterView {
  const githubLink = el(
    'a',
    {
      className: 'site-footer__link',
      href: 'https://github.com/Caspi7',
      target: '_blank',
      rel: 'noopener noreferrer',
    },
    createIcon('external'),
    el('span', { text: 'github.com/Caspi7' }),
  )

  const syncEl = el('span', { className: 'site-footer__sync' })

  const themeBtn = el(
    'button',
    {
      type: 'button',
      className: 'btn btn--compact',
      title: 'Cycle theme: System → Light → Dark → Dark Blue',
      on: { click: callbacks.onCycleTheme },
    },
    createIcon('theme', { className: 'icon-tint--folder' }),
    el('span', { text: 'Theme: System' }),
  )

  const inner = el(
    'div',
    { className: 'container' },
    el(
      'div',
      { className: 'site-footer__brand' },
      el('strong', { text: 'Caspi7 Portfolio v1.1.0' }),
      githubLink,
    ),
    el(
      'div',
      { className: 'site-footer__meta' },
      syncEl,
      themeBtn,
    ),
  )

  const footer = el('footer', { className: 'site-footer' }, inner)

  function update(state: SiteFooterState): void {
    const login = state.profile?.login ?? 'Caspi7'
    const profileHref = safeExternalUrl(state.profile?.html_url ?? 'https://github.com/Caspi7')
    if (profileHref) {
      githubLink.href = profileHref
    }
    const labelSpan = githubLink.querySelector('span')
    if (labelSpan) {
      labelSpan.textContent = `github.com/${login}`
    }

    const syncInfo = formatSyncLabel(state.generatedAt, state.sourceKind)
    replaceChildren(
      syncEl,
      createSemanticPill(state.sourceKind === 'live' ? 'Live' : 'Snapshot', {
        tone: state.sourceKind === 'live' ? 'success' : 'drive',
        dot: state.sourceKind === 'live',
      }),
      el('span', {
        className: 'site-footer__timestamp',
        text: syncInfo.text,
        title: syncInfo.title,
      }),
    )

    replaceChildren(
      themeBtn,
      createIcon('theme', { className: 'icon-tint--folder' }),
      el('span', { text: `Theme: ${getThemeLabel(state.theme)}` }),
    )
  }

  return { element: footer, update }
}
