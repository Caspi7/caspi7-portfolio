import { formatRelativeDate } from '../state/store'
import type { FilterState, RepoItem, SortColumn, SortDirection } from '../types'
import { el, replaceChildren } from '../utils/dom'
import { createIcon } from './Icons'
import {
  createChipPill,
  createSemanticPill,
  getLanguageTone,
  isFeaturedRepo,
} from './SemanticPill'
import { getRepoDescriptionInfo } from './repoHelpers'

export type GalleryViewMode = 'cards' | 'compact'

export interface RepoGalleryCallbacks {
  onQueryChange: (query: string) => void
  onToggleReleases: () => void
  onSortColumnChange: (column: SortColumn) => void
  onToggleSortDirection: () => void
  onViewModeChange: (mode: GalleryViewMode) => void
  onClearOrigin: () => void
  onClearLanguage: () => void
  onClearTopic: () => void
  onClearAll: () => void
  onInspectRepo: (repo: RepoItem) => void
}

export interface RepoGalleryState {
  repos: RepoItem[]
  totalCount: number
  filter: FilterState
  sortColumn: SortColumn
  sortDirection: SortDirection
  viewMode: GalleryViewMode
}

export interface RepoGalleryView {
  element: HTMLElement
  focusSearch: () => void
  update: (state: RepoGalleryState) => void
}

const SORT_OPTIONS: ReadonlyArray<{ value: SortColumn; label: string }> = [
  { value: 'updated', label: 'Sort: Updated' },
  { value: 'name', label: 'Sort: Name' },
  { value: 'stars', label: 'Sort: Stars' },
  { value: 'release', label: 'Sort: Release' },
]

export function createRepoGallery(callbacks: RepoGalleryCallbacks): RepoGalleryView {
  const countPill = createSemanticPill('0 repositories', { tone: 'drive' })

  const searchInput = el('input', {
    type: 'search',
    className: 'input',
    placeholder: 'Search repositories, descriptions, topics, or README…',
    attrs: { 'aria-label': 'Search repositories' },
    on: {
      input: () => callbacks.onQueryChange(searchInput.value),
    },
  })

  const clearSearchBtn = el(
    'button',
    {
      type: 'button',
      className: 'search-box__clear',
      title: 'Clear search text',
      hidden: true,
      attrs: { 'aria-label': 'Clear search text' },
      on: {
        click: () => {
          callbacks.onQueryChange('')
          searchInput.focus()
        },
      },
    },
    createIcon('clear'),
  )

  const searchBox = el(
    'div',
    { className: 'search-box' },
    createIcon('search', { className: 'search-box__icon' }),
    searchInput,
    clearSearchBtn,
  )

  const releasesBtn = el(
    'button',
    {
      type: 'button',
      className: 'btn',
      title: 'Show only repositories with published GitHub releases',
      attrs: { 'aria-pressed': 'false' },
      on: { click: callbacks.onToggleReleases },
    },
    createIcon('release', { className: 'icon-tint--success' }),
    'Only with Releases',
  )

  const sortSelect = el(
    'select',
    {
      className: 'select',
      attrs: { 'aria-label': 'Sort repositories by' },
      on: {
        change: () => {
          const val = sortSelect.value as SortColumn
          callbacks.onSortColumnChange(val)
        },
      },
    },
    ...SORT_OPTIONS.map((opt) =>
      el('option', {
        text: opt.label,
        attrs: { value: opt.value },
      }),
    ),
  )

  const sortDirBtn = el(
    'button',
    {
      type: 'button',
      className: 'btn btn--icon',
      title: 'Toggle sort direction',
      attrs: { 'aria-label': 'Toggle sort direction' },
      on: { click: callbacks.onToggleSortDirection },
    },
    createIcon('arrowDown'),
  )

  const cardsModeBtn = el(
    'button',
    {
      type: 'button',
      className: 'view-switch__btn',
      title: 'Card grid view',
      attrs: { 'aria-pressed': 'true' },
      on: { click: () => callbacks.onViewModeChange('cards') },
    },
    createIcon('grid'),
    'Cards',
  )

  const compactModeBtn = el(
    'button',
    {
      type: 'button',
      className: 'view-switch__btn',
      title: 'Compact gallery view',
      attrs: { 'aria-pressed': 'false' },
      on: { click: () => callbacks.onViewModeChange('compact') },
    },
    createIcon('list'),
    'Compact',
  )

  const viewToggleGroup = el(
    'div',
    { className: 'view-switch', role: 'group', attrs: { 'aria-label': 'Gallery view mode' } },
    cardsModeBtn,
    compactModeBtn,
  )

  const toolbar = el(
    'div',
    { className: 'gallery-toolbar' },
    searchBox,
    releasesBtn,
    el('div', { className: 'gallery-toolbar__sort' }, sortSelect, sortDirBtn),
    viewToggleGroup,
  )

  const chipRow = el('div', {
    className: 'chip-row',
    hidden: true,
    attrs: { 'aria-label': 'Active filters' },
  })

  const cardsContainer = el('div', { className: 'repo-cards' })

  const section = el(
    'section',
    {
      id: 'repositories',
      className: 'section',
      attrs: { 'aria-labelledby': 'repositories-heading' },
    },
    el(
      'div',
      { className: 'section-header' },
      el(
        'div',
        { className: 'section-header__copy' },
        createSemanticPill('Repository Catalog', { tone: 'teal' }),
        el('h2', { id: 'repositories-heading', className: 'section-title', text: 'All Repositories' }),
        el('p', {
          className: 'section-subtitle',
          text: 'Browse every public repository. Click any card to inspect its README excerpt, clone URL, and release installers.',
        }),
      ),
      countPill,
    ),
    toolbar,
    chipRow,
    cardsContainer,
  )

  function createRepoCard(repo: RepoItem): HTMLElement {
    const featured = isFeaturedRepo(repo)
    const descInfo = getRepoDescriptionInfo(repo)
    const updatedIso = repo.pushed_at || repo.updated_at

    const openDetails = () => callbacks.onInspectRepo(repo)

    const releasePill = repo.latestRelease
      ? createSemanticPill(repo.latestRelease.tag_name, {
          tone: 'success',
          dot: true,
          title: repo.latestRelease.name ?? repo.latestRelease.tag_name,
        })
      : createSemanticPill('No release', { tone: 'neutral' })

    return el(
      'article',
      {
        className: 'repo-card',
        role: 'button',
        tabIndex: 0,
        dataset: { repo: repo.name },
        attrs: { 'aria-label': `Inspect ${repo.name}` },
        on: {
          click: openDetails,
          keydown: (event) => {
            if (event.key === 'Enter' || event.key === ' ') {
              event.preventDefault()
              openDetails()
            }
          },
        },
      },
      el(
        'div',
        { className: 'repo-card__top' },
        el(
          'div',
          { className: 'repo-card__title-wrap' },
          createIcon(featured ? 'folder' : 'repo', {
            folder: featured,
            className: featured ? undefined : 'icon-tint--drive',
          }),
          el('h3', { className: 'repo-card__title', text: repo.name }),
        ),
        releasePill,
      ),
      el('p', {
        className: descInfo.muted ? 'repo-card__desc is-muted' : 'repo-card__desc',
        text: descInfo.text,
      }),
      el(
        'div',
        { className: 'repo-card__meta' },
        repo.language
          ? createSemanticPill(repo.language, { tone: getLanguageTone(repo.language) })
          : createSemanticPill('Docs / Config', { tone: 'neutral' }),
        ...repo.topics.slice(0, 3).map((topic) =>
          createSemanticPill(`#${topic}`, {
            tone: topic === 'plauncher' ? 'warning' : 'teal',
          }),
        ),
        repo.archived ? createSemanticPill('Archived', { tone: 'danger' }) : null,
      ),
      el(
        'div',
        { className: 'repo-card__foot' },
        el(
          'div',
          { className: 'repo-card__stats' },
          el(
            'span',
            { className: 'repo-card__stat', title: `${repo.stargazers_count} stars` },
            createIcon('star', { row: true, className: 'icon-tint--folder' }),
            el('span', { className: 'mono', text: String(repo.stargazers_count) }),
          ),
          el('span', {
            className: 'repo-card__updated',
            text: `Updated ${formatRelativeDate(updatedIso)}`,
            title: Number.isFinite(Date.parse(updatedIso)) ? new Date(updatedIso).toLocaleString() : updatedIso,
          }),
        ),
        el('span', { className: 'repo-card__inspect', text: 'Details →' }),
      ),
    )
  }

  function update(state: RepoGalleryState): void {
    const { repos, totalCount, filter, sortColumn, sortDirection, viewMode } = state

    const totalWord = totalCount === 1 ? 'repository' : 'repositories'
    countPill.textContent =
      repos.length === totalCount
        ? `${totalCount} ${totalWord}`
        : `${repos.length} of ${totalCount} ${totalWord}`

    if (searchInput.value !== filter.query) {
      searchInput.value = filter.query
    }
    const trimmedQuery = filter.query.trim()
    clearSearchBtn.hidden = filter.query.length === 0

    releasesBtn.classList.toggle('btn--success', filter.onlyWithReleases)
    releasesBtn.setAttribute('aria-pressed', String(filter.onlyWithReleases))

    if (sortSelect.value !== sortColumn) {
      sortSelect.value = sortColumn
    }
    replaceChildren(
      sortDirBtn,
      createIcon(sortDirection === 'asc' ? 'arrowUp' : 'arrowDown'),
    )
    sortDirBtn.title = sortDirection === 'asc' ? 'Ascending (click to reverse)' : 'Descending (click to reverse)'

    cardsModeBtn.setAttribute('aria-pressed', String(viewMode === 'cards'))
    compactModeBtn.setAttribute('aria-pressed', String(viewMode === 'compact'))

    const chips: HTMLElement[] = []
    if (filter.scope === 'featured' || filter.topic === 'plauncher') {
      chips.push(createChipPill('Plauncher Ecosystem', 'warning', callbacks.onClearOrigin))
    } else if (filter.scope !== 'all') {
      chips.push(createChipPill(`Scope: ${filter.scope}`, 'accent', callbacks.onClearOrigin))
    }

    if (filter.topic && filter.topic !== 'plauncher') {
      chips.push(createChipPill(`Topic: #${filter.topic}`, 'teal', callbacks.onClearTopic))
    }

    if (filter.language) {
      chips.push(createChipPill(`Language: ${filter.language}`, 'imported', callbacks.onClearLanguage))
    }

    if (filter.onlyWithReleases) {
      chips.push(createChipPill('Only with Releases', 'success', callbacks.onToggleReleases))
    }

    if (trimmedQuery.length > 0) {
      chips.push(createChipPill(`Search: "${trimmedQuery}"`, 'accent', () => callbacks.onQueryChange('')))
    }

    chipRow.hidden = chips.length === 0
    if (chips.length > 0) {
      replaceChildren(
        chipRow,
        ...chips,
        el(
          'button',
          {
            type: 'button',
            className: 'btn btn--compact',
            on: { click: callbacks.onClearAll },
          },
          createIcon('clear'),
          'Clear all',
        ),
      )
    } else {
      replaceChildren(chipRow)
    }

    cardsContainer.className =
      viewMode === 'compact' ? 'repo-cards repo-cards--compact' : 'repo-cards'

    if (repos.length === 0) {
      replaceChildren(
        cardsContainer,
        el(
          'div',
          { className: 'repo-card repo-card--empty' },
          el('p', {
            className: 'repo-card__desc is-muted',
            text: totalCount === 0
              ? 'Loading repositories from GitHub snapshot…'
              : 'No repositories match the current filters.',
          }),
          totalCount > 0
            ? el(
                'button',
                {
                  type: 'button',
                  className: 'btn',
                  on: { click: callbacks.onClearAll },
                },
                createIcon('clear'),
                'Clear all filters',
              )
            : null,
        ),
      )
      return
    }

    replaceChildren(cardsContainer, ...repos.map((repo) => createRepoCard(repo)))
  }

  function focusSearch(): void {
    searchInput.focus()
    searchInput.select()
  }

  return { element: section, focusSearch, update }
}
