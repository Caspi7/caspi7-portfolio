import type { RepoItem } from '../types'
import { el, replaceChildren, safeExternalUrl } from '../utils/dom'
import { createIcon } from './Icons'
import { createSemanticPill, getLanguageTone, isFeaturedRepo } from './SemanticPill'
import {
  getFeaturedRepos,
  getReleaseDownloadInfo,
  getRepoDescriptionInfo,
  getRepoExcerptInfo,
} from './repoHelpers'

export interface FeaturedBentoCallbacks {
  onInspectRepo: (repo: RepoItem) => void
  onSelectTopic: (topic: string) => void
}

export interface FeaturedBentoView {
  element: HTMLElement
  update: (repos: RepoItem[]) => void
}

const ACCENT_CYCLE = ['drive', 'imported', 'teal'] as const
type BentoAccent = (typeof ACCENT_CYCLE)[number]

export function createFeaturedBento(callbacks: FeaturedBentoCallbacks): FeaturedBentoView {
  const gridEl = el('div', { className: 'bento-grid' })

  const section = el(
    'section',
    {
      id: 'featured',
      className: 'section',
      attrs: { 'aria-labelledby': 'featured-heading' },
    },
    el(
      'div',
      { className: 'section-header' },
      el(
        'div',
        { className: 'section-header__copy' },
        createSemanticPill('Featured Work', { tone: 'drive' }),
        el('h2', { id: 'featured-heading', className: 'section-title', text: 'Shipped Desktop Utilities & Tools' }),
        el('p', {
          className: 'section-subtitle',
          text: 'Production Windows desktop apps and utilities with compiled installers, release notes, and Plauncher integration.',
        }),
      ),
    ),
    gridEl,
  )

  function createBentoCard(repo: RepoItem, index: number): HTMLElement {
    const isLead = repo.name.toLowerCase() === 'file-inventory' || index === 0
    const accent: BentoAccent = ACCENT_CYCLE[index % ACCENT_CYCLE.length] ?? 'drive'
    const featured = isFeaturedRepo(repo)
    const descInfo = getRepoDescriptionInfo(repo)
    const excerptInfo = getRepoExcerptInfo(repo)
    const downloadInfo = getReleaseDownloadInfo(repo)
    const sourceHref = safeExternalUrl(repo.html_url)

    const cardClasses = ['bento-card', `bento-card--${accent}`]
    if (isLead) cardClasses.push('bento-card--featured')

    const topEl = el(
      'div',
      { className: 'bento-card__top' },
      el(
        'div',
        { className: 'bento-card__title-wrap' },
        createIcon(featured ? 'folder' : 'repo', {
          folder: featured,
          className: featured ? undefined : `icon-tint--${accent}`,
        }),
        el('h3', { className: 'bento-card__title', text: repo.name }),
      ),
      el(
        'div',
        { className: 'bento-card__badges' },
        repo.latestRelease
          ? createSemanticPill(repo.latestRelease.tag_name, {
              tone: 'success',
              dot: true,
              title: repo.latestRelease.name ?? repo.latestRelease.tag_name,
            })
          : createSemanticPill('Preview', { tone: 'neutral' }),
        repo.language
          ? createSemanticPill(repo.language, { tone: getLanguageTone(repo.language) })
          : null,
      ),
    )

    const descEl = el('p', {
      className: descInfo.muted ? 'bento-card__desc is-muted' : 'bento-card__desc',
      text: descInfo.text,
    })

    const excerptEl = el(
      'div',
      { className: 'bento-card__excerpt' },
      el('p', {
        className: excerptInfo.muted ? 'bento-card__excerpt-text is-muted' : 'bento-card__excerpt-text',
        text: excerptInfo.text,
      }),
    )

    const tagsEl = el(
      'div',
      { className: 'bento-card__tags' },
      ...repo.topics.map((topic) =>
        createSemanticPill(`#${topic}`, {
          tone: topic === 'plauncher' ? 'warning' : 'teal',
          title: `Filter repositories by #${topic}`,
          onClick: () => callbacks.onSelectTopic(topic),
        }),
      ),
      repo.license
        ? createSemanticPill(
            repo.license.spdx_id && repo.license.spdx_id !== 'NOASSERTION'
              ? repo.license.spdx_id
              : repo.license.name,
            { tone: 'neutral' },
          )
        : null,
    )

    const actionsEl = el(
      'div',
      { className: 'bento-card__actions' },
      el(
        'button',
        {
          type: 'button',
          className: 'btn btn--primary',
          on: { click: () => callbacks.onInspectRepo(repo) },
        },
        createIcon('info'),
        'Details',
      ),
      sourceHref
        ? el(
            'a',
            {
              className: 'btn',
              href: sourceHref,
              target: '_blank',
              rel: 'noopener noreferrer',
            },
            createIcon('external'),
            'Source ↗',
          )
        : null,
      downloadInfo
        ? el(
            'a',
            {
              className: 'btn btn--success',
              href: downloadInfo.url,
              target: '_blank',
              rel: 'noopener noreferrer',
              title: downloadInfo.title,
            },
            createIcon('download'),
            'Download',
          )
        : null,
    )

    return el(
      'article',
      {
        className: cardClasses.join(' '),
        dataset: { accent, repo: repo.name },
      },
      topEl,
      descEl,
      excerptEl,
      tagsEl,
      actionsEl,
    )
  }

  function update(repos: RepoItem[]): void {
    const featuredRepos = getFeaturedRepos(repos)
    if (featuredRepos.length === 0) {
      replaceChildren(
        gridEl,
        el('div', {
          className: 'bento-card',
          text: 'Loading featured projects…',
        }),
      )
      return
    }

    replaceChildren(
      gridEl,
      ...featuredRepos.map((repo, index) => createBentoCard(repo, index)),
    )
  }

  return { element: section, update }
}
