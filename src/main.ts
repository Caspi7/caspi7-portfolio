import './styles/tokens.css'
import './styles/app.css'

import { createFeaturedBento } from './components/FeaturedBento'
import { openHelpGuideModal } from './components/HelpGuideModal'
import { createHeroSection } from './components/HeroSection'
import type { ModalInstance } from './components/Modal'
import { openProjectDetailModal } from './components/ProjectDetailModal'
import { createRepoGallery, type GalleryViewMode } from './components/RepoGallery'
import { createSiteFooter } from './components/SiteFooter'
import { createSiteHeader } from './components/SiteHeader'
import { createStackEcosystem, type StackFilterKey } from './components/StackEcosystem'
import { scrollToSection } from './components/repoHelpers'
import { loadSnapshot, refreshFromGitHub } from './services/github'
import {
  applyTheme,
  cycleTheme,
  filterRepos,
  getSavedTheme,
  sortRepos,
} from './state/store'
import type {
  FilterState,
  PortfolioSnapshot,
  RepoItem,
  SortColumn,
  SortDirection,
  ThemeMode,
} from './types'
import { el, replaceChildren } from './utils/dom'

interface AppState {
  theme: ThemeMode
  snapshot: PortfolioSnapshot | null
  sourceKind: 'snapshot' | 'live'
  filter: FilterState
  sortColumn: SortColumn
  sortDirection: SortDirection
  viewMode: GalleryViewMode
  refreshController: AbortController | null
  progressPercent: number
  progressMessage: string
  etaSeconds: number | null
  errorMessage: string | null
  activeModal:
    | { kind: 'help'; instance: ModalInstance }
    | { kind: 'project'; repoName: string; instance: ModalInstance }
    | null
}

function createDefaultFilter(): FilterState {
  return {
    query: '',
    scope: 'all',
    language: null,
    topic: null,
    onlyWithReleases: false,
  }
}

export function mountPortfolioApp(mountTarget: HTMLElement): () => void {
  const cachedReadmes = new Map<string, string>()

  const state: AppState = {
    theme: getSavedTheme(),
    snapshot: null,
    sourceKind: 'snapshot',
    filter: createDefaultFilter(),
    sortColumn: 'updated',
    sortDirection: 'desc',
    viewMode: 'cards',
    refreshController: null,
    progressPercent: 0,
    progressMessage: '',
    etaSeconds: null,
    errorMessage: null,
    activeModal: null,
  }

  applyTheme(state.theme)

  function getVisibleRepos(): RepoItem[] {
    const allRepos = state.snapshot?.repos ?? []
    const filtered = filterRepos(allRepos, state.filter)
    return sortRepos(filtered, state.sortColumn, state.sortDirection)
  }

  function closeActiveModal(): void {
    if (!state.activeModal) return
    const current = state.activeModal
    state.activeModal = null
    current.instance.close()
    render()
  }

  function openHelpModal(): void {
    if (state.activeModal?.kind === 'help') return
    if (state.activeModal) {
      state.activeModal.instance.close()
      state.activeModal = null
    }
    const instance = openHelpGuideModal(() => {
      if (state.activeModal?.kind === 'help') {
        state.activeModal = null
        render()
      }
    })
    state.activeModal = { kind: 'help', instance }
    document.body.appendChild(instance.element)
    render()
  }

  function openProjectModal(repo: RepoItem): void {
    if (state.activeModal?.kind === 'project' && state.activeModal.repoName === repo.name) {
      return
    }
    if (state.activeModal) {
      state.activeModal.instance.close()
      state.activeModal = null
    }
    const instance = openProjectDetailModal(repo, {
      onSelectTopic: (topic) => {
        applyTopicFilter(topic)
      },
      onClose: () => {
        if (state.activeModal?.kind === 'project' && state.activeModal.repoName === repo.name) {
          state.activeModal = null
          render()
        }
      },
    })
    state.activeModal = { kind: 'project', repoName: repo.name, instance }
    document.body.appendChild(instance.element)
    render()
  }

  function applyTopicFilter(topic: string): void {
    state.filter = {
      ...createDefaultFilter(),
      query: state.filter.query,
      scope: topic === 'plauncher' ? 'featured' : 'all',
      topic,
    }
    render()
    scrollToSection('repositories')
  }

  function toggleStackFilter(key: StackFilterKey): void {
    let activated = false

    switch (key) {
      case 'rust':
        if (state.filter.language === 'Rust') {
          state.filter = { ...state.filter, language: null }
        } else {
          state.filter = { ...createDefaultFilter(), query: state.filter.query, language: 'Rust' }
          activated = true
        }
        break
      case 'csharp':
        if (state.filter.language === 'C#') {
          state.filter = { ...state.filter, language: null }
        } else {
          state.filter = { ...createDefaultFilter(), query: state.filter.query, language: 'C#' }
          activated = true
        }
        break
      case 'plauncher':
        if (state.filter.scope === 'featured' || state.filter.topic === 'plauncher') {
          state.filter = {
            ...state.filter,
            scope: 'all',
            topic: state.filter.topic === 'plauncher' ? null : state.filter.topic,
          }
        } else {
          state.filter = {
            ...createDefaultFilter(),
            query: state.filter.query,
            scope: 'featured',
            topic: 'plauncher',
          }
          activated = true
        }
        break
      case 'releases':
        if (state.filter.onlyWithReleases) {
          state.filter = { ...state.filter, onlyWithReleases: false }
        } else {
          state.filter = {
            ...createDefaultFilter(),
            query: state.filter.query,
            onlyWithReleases: true,
          }
          activated = true
        }
        break
    }

    render()
    if (activated) {
      scrollToSection('repositories')
    }
  }

  function clearAllFilters(): void {
    state.filter = createDefaultFilter()
    render()
  }

  function handleSortColumnChange(column: SortColumn): void {
    state.sortColumn = column
    state.sortDirection = column === 'name' || column === 'language' ? 'asc' : 'desc'
    render()
  }

  function handleToggleSortDirection(): void {
    state.sortDirection = state.sortDirection === 'asc' ? 'desc' : 'asc'
    render()
  }

  function handleCycleTheme(): void {
    state.theme = cycleTheme(state.theme)
    applyTheme(state.theme)
    render()
  }

  function cancelRefresh(): void {
    state.refreshController?.abort()
  }

  async function startLiveRefresh(): Promise<void> {
    if (state.refreshController) return

    const controller = new AbortController()
    state.refreshController = controller
    state.progressPercent = 0
    state.progressMessage = 'Fetching GitHub profile and repositories…'
    state.etaSeconds = null
    state.errorMessage = null
    render()

    try {
      const liveSnapshot = await refreshFromGitHub({
        signal: controller.signal,
        onProgress: (percent, message, etaSeconds) => {
          if (state.refreshController !== controller) return
          state.progressPercent = percent
          state.progressMessage = message
          state.etaSeconds = etaSeconds
          render()
        },
      })

      if (controller.signal.aborted) return

      const mergedRepos = liveSnapshot.repos.map((repo) => ({
        ...repo,
        readmeExcerpt: repo.readmeExcerpt ?? cachedReadmes.get(repo.name) ?? null,
      }))

      state.snapshot = {
        ...liveSnapshot,
        repos: mergedRepos,
      }
      state.sourceKind = 'live'
      state.errorMessage = null
    } catch (error) {
      if (controller.signal.aborted || (error instanceof Error && error.name === 'AbortError')) {
        state.errorMessage = 'GitHub sync cancelled.'
      } else {
        state.errorMessage =
          error instanceof Error ? error.message : 'GitHub sync failed.'
      }
    } finally {
      if (state.refreshController === controller) {
        state.refreshController = null
      }
      render()
    }
  }

  const siteHeader = createSiteHeader({
    onRefresh: () => {
      void startLiveRefresh()
    },
    onCancelRefresh: cancelRefresh,
    onCycleTheme: handleCycleTheme,
    onOpenHelp: openHelpModal,
    onDismissError: () => {
      state.errorMessage = null
      render()
    },
  })

  const heroSection = createHeroSection({
    onInspectRepo: openProjectModal,
  })

  const featuredBento = createFeaturedBento({
    onInspectRepo: openProjectModal,
    onSelectTopic: applyTopicFilter,
  })

  const stackEcosystem = createStackEcosystem({
    onToggleStack: toggleStackFilter,
  })

  const repoGallery = createRepoGallery({
    onQueryChange: (query) => {
      state.filter = { ...state.filter, query }
      render()
    },
    onToggleReleases: () => {
      state.filter = {
        ...state.filter,
        onlyWithReleases: !state.filter.onlyWithReleases,
      }
      render()
    },
    onSortColumnChange: handleSortColumnChange,
    onToggleSortDirection: handleToggleSortDirection,
    onViewModeChange: (viewMode) => {
      state.viewMode = viewMode
      render()
    },
    onClearOrigin: () => {
      state.filter = {
        ...state.filter,
        scope: 'all',
        topic: state.filter.topic === 'plauncher' ? null : state.filter.topic,
      }
      render()
    },
    onClearLanguage: () => {
      state.filter = { ...state.filter, language: null }
      render()
    },
    onClearTopic: () => {
      state.filter = { ...state.filter, topic: null }
      render()
    },
    onClearAll: clearAllFilters,
    onInspectRepo: openProjectModal,
  })

  const siteFooter = createSiteFooter({
    onCycleTheme: handleCycleTheme,
  })

  const mainContent = el(
    'main',
    { className: 'container portfolio-main' },
    heroSection.element,
    featuredBento.element,
    stackEcosystem.element,
    repoGallery.element,
  )

  const shell = el(
    'div',
    { className: 'site-shell' },
    siteHeader.element,
    mainContent,
    siteFooter.element,
  )

  replaceChildren(mountTarget, shell)

  function render(): void {
    const allRepos = state.snapshot?.repos ?? []
    const visibleRepos = getVisibleRepos()

    siteHeader.update({
      isRefreshing: state.refreshController !== null,
      progressPercent: state.progressPercent,
      progressMessage: state.progressMessage,
      etaSeconds: state.etaSeconds,
      errorMessage: state.errorMessage,
      theme: state.theme,
    })

    heroSection.update({
      profile: state.snapshot?.profile ?? null,
      repos: allRepos,
    })

    featuredBento.update(allRepos)

    stackEcosystem.update({
      repos: allRepos,
      filter: state.filter,
    })

    repoGallery.update({
      repos: visibleRepos,
      totalCount: allRepos.length,
      filter: state.filter,
      sortColumn: state.sortColumn,
      sortDirection: state.sortDirection,
      viewMode: state.viewMode,
    })

    siteFooter.update({
      profile: state.snapshot?.profile ?? null,
      generatedAt: state.snapshot?.generatedAt ?? null,
      sourceKind: state.sourceKind,
      theme: state.theme,
    })
  }

  function handleGlobalKeyDown(event: KeyboardEvent): void {
    if (event.key === 'F1') {
      event.preventDefault()
      openHelpModal()
    }
  }

  window.addEventListener('keydown', handleGlobalKeyDown)
  render()

  void loadSnapshot()
    .then((snapshot) => {
      for (const repo of snapshot.repos) {
        if (repo.readmeExcerpt) {
          cachedReadmes.set(repo.name, repo.readmeExcerpt)
        }
      }
      if (!state.snapshot) {
        state.snapshot = snapshot
        state.sourceKind = 'snapshot'
        state.errorMessage = null
        render()
      }
    })
    .catch((error) => {
      if (!state.snapshot) {
        state.errorMessage =
          error instanceof Error ? error.message : 'Failed to load portfolio snapshot.'
        render()
      }
    })

  return () => {
    window.removeEventListener('keydown', handleGlobalKeyDown)
    cancelRefresh()
    closeActiveModal()
  }
}

const appRoot = document.getElementById('app')
if (appRoot) {
  mountPortfolioApp(appRoot)
}
