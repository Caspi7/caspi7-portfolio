import type { FilterState, RepoItem } from '../types'
import { el, replaceChildren } from '../utils/dom'
import { createIcon, type IconName } from './Icons'
import { createSemanticPill, isFeaturedRepo, type PillTone } from './SemanticPill'

export type StackFilterKey = 'rust' | 'csharp' | 'plauncher' | 'releases'

export interface StackEcosystemCallbacks {
  onToggleStack: (key: StackFilterKey) => void
}

export interface StackEcosystemState {
  repos: RepoItem[]
  filter: FilterState
}

export interface StackEcosystemView {
  element: HTMLElement
  update: (state: StackEcosystemState) => void
}

interface StackCardDef {
  key: StackFilterKey
  title: string
  subtitle: string
  icon: IconName
  folderIcon?: boolean
  tone: PillTone
  count: (repos: RepoItem[]) => number
  isActive: (filter: FilterState) => boolean
}

const STACK_CARDS: readonly StackCardDef[] = [
  {
    key: 'rust',
    title: 'Rust',
    subtitle: 'Native Windows utilities & Slint GUIs',
    icon: 'code',
    tone: 'warning',
    count: (repos) => repos.filter((repo) => repo.language === 'Rust').length,
    isActive: (filter) => filter.language === 'Rust',
  },
  {
    key: 'csharp',
    title: 'C#',
    subtitle: '.NET WinForms catalogs & dashboards',
    icon: 'layers',
    tone: 'imported',
    count: (repos) => repos.filter((repo) => repo.language === 'C#').length,
    isActive: (filter) => filter.language === 'C#',
  },
  {
    key: 'plauncher',
    title: 'Plauncher Ecosystem',
    subtitle: 'Discoverable desktop apps tagged #plauncher',
    icon: 'folder',
    folderIcon: true,
    tone: 'drive',
    count: (repos) => repos.filter(isFeaturedRepo).length,
    isActive: (filter) => filter.scope === 'featured' || filter.topic === 'plauncher',
  },
  {
    key: 'releases',
    title: 'With Releases',
    subtitle: 'Projects shipping downloadable binaries',
    icon: 'release',
    tone: 'success',
    count: (repos) => repos.filter((repo) => repo.latestRelease !== null).length,
    isActive: (filter) => filter.onlyWithReleases,
  },
]

export function createStackEcosystem(callbacks: StackEcosystemCallbacks): StackEcosystemView {
  const gridEl = el('div', { className: 'stack-grid' })

  const section = el(
    'section',
    {
      id: 'stack',
      className: 'section',
      attrs: { 'aria-labelledby': 'stack-heading' },
    },
    el(
      'div',
      { className: 'section-header' },
      el(
        'div',
        { className: 'section-header__copy' },
        createSemanticPill('Stack & Ecosystem', { tone: 'imported' }),
        el('h2', { id: 'stack-heading', className: 'section-title', text: 'Languages, Frameworks & Distribution' }),
        el('p', {
          className: 'section-subtitle',
          text: 'Click any card to filter the Repository Showcase below and jump straight to matching projects.',
        }),
      ),
    ),
    gridEl,
  )

  function update(state: StackEcosystemState): void {
    replaceChildren(
      gridEl,
      ...STACK_CARDS.map((card) => {
        const active = card.isActive(state.filter)
        const count = card.count(state.repos)
        const repoWord = count === 1 ? 'repo' : 'repos'

        return el(
          'button',
          {
            type: 'button',
            className: active ? 'stack-card stack-card--active' : 'stack-card',
            attrs: { 'aria-pressed': String(active) },
            dataset: { stack: card.key, tone: card.tone },
            on: { click: () => callbacks.onToggleStack(card.key) },
          },
          el(
            'div',
            { className: 'stack-card__head' },
            createIcon(card.icon, {
              folder: card.folderIcon,
              className: card.folderIcon ? undefined : `icon-tint--${card.tone}`,
            }),
            createSemanticPill(`${count} ${repoWord}`, { tone: card.tone }),
          ),
          el('div', { className: 'stack-card__title', text: card.title }),
          el('div', { className: 'stack-card__desc', text: card.subtitle }),
        )
      }),
    )
  }

  return { element: section, update }
}
