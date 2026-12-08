import type { ThemeMode } from '../types'
import { el, replaceChildren } from '../utils/dom'
import { createBrandLogoSvg, createIcon } from './Icons'
import { createSemanticPill, getThemeLabel } from './SemanticPill'
import { scrollToSection } from './repoHelpers'

export interface SiteHeaderCallbacks {
  onRefresh: () => void
  onCancelRefresh: () => void
  onCycleTheme: () => void
  onOpenHelp: () => void
  onDismissError: () => void
}

export interface SiteHeaderState {
  isRefreshing: boolean
  progressPercent: number
  progressMessage: string
  etaSeconds: number | null
  errorMessage: string | null
  theme: ThemeMode
}

export interface SiteHeaderView {
  element: HTMLElement
  update: (state: SiteHeaderState) => void
}

export function createSiteHeader(callbacks: SiteHeaderCallbacks): SiteHeaderView {
  const brand = el(
    'a',
    {
      className: 'nav-brand',
      href: '#top',
      title: 'Back to top',
      on: {
        click: (event) => {
          event.preventDefault()
          window.scrollTo({ top: 0, behavior: 'smooth' })
        },
      },
    },
    createBrandLogoSvg('nav-brand__logo'),
    el('span', { className: 'nav-brand__name', text: 'Caspi7' }),
    createSemanticPill('Portfolio', { tone: 'drive' }),
  )

  const navItems: Array<{ id: string; label: string }> = [
    { id: 'featured', label: 'Featured' },
    { id: 'stack', label: 'Stack & Ecosystem' },
    { id: 'repositories', label: 'All Repositories' },
  ]

  const navLinks = el(
    'nav',
    { className: 'nav-links', attrs: { 'aria-label': 'Portfolio sections' } },
    ...navItems.map((item) =>
      el('a', {
        className: 'nav-link',
        href: `#${item.id}`,
        text: item.label,
        on: {
          click: (event) => {
            event.preventDefault()
            scrollToSection(item.id)
          },
        },
      }),
    ),
  )

  const syncLabel = el('span', { text: 'Sync GitHub' })
  const syncBtn = el(
    'button',
    {
      type: 'button',
      className: 'btn btn--primary nav-sync',
      title: 'Fetch live public repositories and latest releases from GitHub',
      on: { click: callbacks.onRefresh },
    },
    createIcon('refresh'),
    syncLabel,
  )

  const cancelBtn = el(
    'button',
    {
      type: 'button',
      className: 'btn btn--danger nav-sync',
      hidden: true,
      disabled: true,
      title: 'Cancel active GitHub sync',
      on: { click: callbacks.onCancelRefresh },
    },
    createIcon('cancel'),
    'Cancel',
  )

  const themeBtn = el(
    'button',
    {
      type: 'button',
      className: 'btn nav-theme',
      title: 'Cycle theme: System → Light → Dark → Dark Blue',
      on: { click: callbacks.onCycleTheme },
    },
    createIcon('theme', { className: 'icon-tint--folder' }),
    el('span', { text: 'Theme: System' }),
  )

  const helpBtn = el(
    'button',
    {
      type: 'button',
      className: 'btn btn--icon',
      title: 'Open Portfolio Guide (F1)',
      attrs: { 'aria-label': 'Open Portfolio Guide (F1)' },
      on: { click: callbacks.onOpenHelp },
    },
    createIcon('help', { className: 'icon-tint--accent' }),
  )

  const actions = el(
    'div',
    { className: 'nav-actions' },
    syncBtn,
    cancelBtn,
    themeBtn,
    helpBtn,
  )

  const navInner = el('div', { className: 'container nav-inner' }, brand, navLinks, actions)

  const errorTextEl = el('span', { className: 'nav-notice__text' })
  const errorDismissBtn = el(
    'button',
    {
      type: 'button',
      className: 'btn btn--compact',
      title: 'Dismiss status message',
      on: { click: callbacks.onDismissError },
    },
    createIcon('clear'),
    'Dismiss',
  )
  const errorBanner = el(
    'div',
    {
      className: 'container nav-notice',
      hidden: true,
      role: 'status',
      attrs: { 'aria-live': 'polite' },
    },
    createIcon('info', { className: 'icon-tint--warning' }),
    errorTextEl,
    errorDismissBtn,
  )

  const header = el('header', { className: 'site-header' }, navInner, errorBanner)

  function update(state: SiteHeaderState): void {
    const clamped = Math.max(0, Math.min(100, Math.round(state.progressPercent)))

    syncBtn.disabled = state.isRefreshing
    if (state.isRefreshing) {
      const etaPart =
        state.etaSeconds !== null && Number.isFinite(state.etaSeconds) && state.etaSeconds > 0
          ? ` (~${Math.ceil(state.etaSeconds)}s)`
          : ''
      syncLabel.textContent = `Syncing ${clamped}%`
      syncBtn.title = `${state.progressMessage || 'Syncing with GitHub…'} ${clamped}%${etaPart}`
    } else {
      syncLabel.textContent = 'Sync GitHub'
      syncBtn.title = 'Fetch live public repositories and latest releases from GitHub'
    }

    cancelBtn.hidden = !state.isRefreshing
    cancelBtn.disabled = !state.isRefreshing

    replaceChildren(
      themeBtn,
      createIcon('theme', { className: 'icon-tint--folder' }),
      el('span', { text: `Theme: ${getThemeLabel(state.theme)}` }),
    )

    if (state.errorMessage && !state.isRefreshing) {
      errorBanner.hidden = false
      errorTextEl.textContent = state.errorMessage
    } else {
      errorBanner.hidden = true
      errorTextEl.textContent = ''
    }
  }

  return { element: header, update }
}
