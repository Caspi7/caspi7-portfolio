import { formatRelativeDate, getLanguageCounts } from '../state/store'
import type { GitHubProfile, RepoItem } from '../types'
import { el, replaceChildren, safeExternalUrl } from '../utils/dom'
import { createIcon } from './Icons'
import { createSemanticPill, getLanguageTone, isFeaturedRepo } from './SemanticPill'
import {
  getReleaseDownloadInfo,
  getRepoDescriptionInfo,
  getRepoExcerptInfo,
  getSpotlightRepo,
  scrollToSection,
} from './repoHelpers'

export interface HeroSectionCallbacks {
  onInspectRepo: (repo: RepoItem) => void
}

export interface HeroSectionState {
  profile: GitHubProfile | null
  repos: RepoItem[]
}

export interface HeroSectionView {
  element: HTMLElement
  update: (state: HeroSectionState) => void
}

const DEFAULT_BIO =
  'Crafting fast, native Windows utilities, SQLite-backed catalog tools, and Fluent UI software in Rust, C#, and TypeScript.'

export function createHeroSection(callbacks: HeroSectionCallbacks): HeroSectionView {
  const subtitleEl = el('p', { className: 'hero-subtitle', text: DEFAULT_BIO })
  const profileLinkEl = el(
    'a',
    {
      className: 'btn',
      href: 'https://github.com/Caspi7',
      target: '_blank',
      rel: 'noopener noreferrer',
    },
    createIcon('external'),
    'GitHub Profile ↗',
  )

  const statsEl = el('div', { className: 'hero-stats', attrs: { 'aria-label': 'Portfolio highlights' } })
  const spotlightEl = el('aside', {
    className: 'hero-spotlight',
    attrs: { 'aria-label': 'Flagship project spotlight' },
  })

  const heroCopy = el(
    'div',
    { className: 'hero-copy' },
    el(
      'div',
      { className: 'hero-eyebrow' },
      createSemanticPill('Windows Utilities & Developer Tools', { tone: 'drive', dot: true }),
    ),
    el('h1', {
      className: 'hero-title',
      text: 'Building fast, native tools with Rust, C# & TypeScript.',
    }),
    subtitleEl,
    el(
      'div',
      { className: 'hero-cta' },
      el(
        'button',
        {
          type: 'button',
          className: 'btn btn--primary',
          on: { click: () => scrollToSection('featured') },
        },
        createIcon('arrowDown'),
        'Explore Featured Work',
      ),
      profileLinkEl,
    ),
    statsEl,
  )

  const heroGrid = el('div', { className: 'hero-grid' }, heroCopy, spotlightEl)
  const root = el('section', { id: 'top', className: 'hero' }, heroGrid)

  function createStatTile(label: string, value: string, detail?: string): HTMLElement {
    return el(
      'div',
      { className: 'hero-stat' },
      el('div', { className: 'hero-stat__value', text: value }),
      el('div', { className: 'hero-stat__label', text: label }),
      detail ? el('div', { className: 'hero-stat__detail', text: detail }) : null,
    )
  }

  function renderSpotlight(repo: RepoItem | null): void {
    if (!repo) {
      replaceChildren(
        spotlightEl,
        el(
          'div',
          { className: 'hero-spotlight__head' },
          createSemanticPill('Flagship Spotlight', { tone: 'drive' }),
        ),
        el('h2', { className: 'hero-spotlight__title', text: 'Loading portfolio snapshot…' }),
        el('p', {
          className: 'hero-spotlight__desc',
          text: 'Fetching flagship repository metadata and release assets.',
        }),
      )
      return
    }

    const featured = isFeaturedRepo(repo)
    const descInfo = getRepoDescriptionInfo(repo)
    const excerptInfo = getRepoExcerptInfo(repo)
    const downloadInfo = getReleaseDownloadInfo(repo)
    const repoHref = safeExternalUrl(repo.html_url)

    const releasePill = repo.latestRelease
      ? createSemanticPill(repo.latestRelease.tag_name, {
          tone: 'success',
          dot: true,
          title: repo.latestRelease.name ?? repo.latestRelease.tag_name,
        })
      : createSemanticPill('In Development', { tone: 'neutral' })

    const actions = el(
      'div',
      { className: 'hero-spotlight__actions' },
      el(
        'button',
        {
          type: 'button',
          className: 'btn btn--primary',
          on: { click: () => callbacks.onInspectRepo(repo) },
        },
        createIcon('info'),
        'Inspect Project',
      ),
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
            'Download Release',
          )
        : repoHref
          ? el(
              'a',
              {
                className: 'btn',
                href: repoHref,
                target: '_blank',
                rel: 'noopener noreferrer',
              },
              createIcon('external'),
              'Source ↗',
            )
          : null,
    )

    replaceChildren(
      spotlightEl,
      el(
        'div',
        { className: 'hero-spotlight__head' },
        el(
          'div',
          { className: 'hero-spotlight__eyebrow' },
          createIcon(featured ? 'folder' : 'repo', {
            folder: featured,
            className: featured ? undefined : 'icon-tint--drive',
          }),
          el('span', { text: 'Flagship Spotlight' }),
        ),
        el(
          'div',
          { className: 'hero-spotlight__pills' },
          releasePill,
          repo.language
            ? createSemanticPill(repo.language, { tone: getLanguageTone(repo.language) })
            : null,
        ),
      ),
      el('h2', { className: 'hero-spotlight__title', text: repo.name }),
      el('p', {
        className: descInfo.muted ? 'hero-spotlight__desc hero-spotlight__desc--muted' : 'hero-spotlight__desc',
        text: descInfo.text,
      }),
      el(
        'div',
        { className: 'bento-card__excerpt' },
        el('div', { className: 'bento-card__excerpt-label', text: 'README Excerpt' }),
        el('p', {
          className: excerptInfo.muted ? 'bento-card__excerpt-text is-muted' : 'bento-card__excerpt-text',
          text: excerptInfo.text,
        }),
      ),
      el(
        'div',
        { className: 'hero-spotlight__footer' },
        repo.latestRelease
          ? el('span', {
              className: 'hero-spotlight__meta',
              text: `Released ${formatRelativeDate(repo.latestRelease.published_at)}`,
            })
          : el('span', {
              className: 'hero-spotlight__meta',
              text: `Updated ${formatRelativeDate(repo.updated_at)}`,
            }),
        actions,
      ),
    )
  }

  function update(state: HeroSectionState): void {
    const bio = state.profile?.bio?.trim()
    subtitleEl.textContent = bio && bio.length > 0 ? bio : DEFAULT_BIO

    const safeProfileUrl = safeExternalUrl(state.profile?.html_url ?? 'https://github.com/Caspi7')
    if (safeProfileUrl) {
      profileLinkEl.href = safeProfileUrl
    }

    const totalRepos = state.profile?.public_repos ?? state.repos.length
    const releasedCount = state.repos.filter((repo) => repo.latestRelease !== null).length
    const languages = getLanguageCounts(state.repos)
    const langNames = languages.map((entry) => entry.language).join(' · ')

    replaceChildren(
      statsEl,
      createStatTile('Public Repositories', String(totalRepos)),
      createStatTile('Shipped Releases', String(releasedCount)),
      createStatTile('Core Languages', String(languages.length), langNames || undefined),
    )

    renderSpotlight(getSpotlightRepo(state.repos))
  }

  return { element: root, update }
}
