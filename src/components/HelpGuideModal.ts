import { el, replaceChildren } from '../utils/dom'
import { createModal, type ModalInstance } from './Modal'
import { createSemanticPill, type PillTone } from './SemanticPill'

type GuideSectionId = 'overview' | 'filtering' | 'themes'

interface GuideCardData {
  title: string
  badge: string
  tone: PillTone
  body: string
  example?: string
}

interface GuideSectionData {
  id: GuideSectionId
  tabLabel: string
  subtitle: string
  cards: GuideCardData[]
}

const GUIDE_SECTIONS: readonly GuideSectionData[] = [
  {
    id: 'overview',
    tabLabel: 'Portfolio & Sync',
    subtitle: 'Caspi7 Showcase, Releases & Live GitHub Sync',
    cards: [
      {
        title: 'Bundled Snapshot & Live GitHub Sync',
        badge: 'Live Sync',
        tone: 'drive',
        body: 'The showcase starts immediately from a pre-synced GitHub snapshot so spotlight stats, README excerpts, and release assets appear without delay. Click "Sync GitHub" in the sticky header at any time to fetch live repository and release data from GitHub.',
        example: 'During live sync, the button displays inline % progress and reveals a Cancel button to abort safely.',
      },
      {
        title: 'Featured Bento Grid & Flagship Spotlight',
        badge: 'Shipped Apps',
        tone: 'success',
        body: 'The hero spotlight highlights the flagship release (File Inventory), while the Featured Bento Grid showcases shipped Windows utilities with direct installer downloads, source links, and README previews.',
        example: 'Click "Details" on any featured card or "Inspect Project" in the hero to view full release assets and file sizes.',
      },
      {
        title: 'Project Detail Modal & Clone URLs',
        badge: 'Single Click',
        tone: 'teal',
        body: 'Every project card opens a Fluent modal dialog with license info, default branch, full release asset downloads formatted in KiB/MiB, and a one-click Copy git clone URL action.',
        example: 'Click any #topic pill inside a modal or Bento card to filter the repository gallery below by that topic.',
      },
    ],
  },
  {
    id: 'filtering',
    tabLabel: 'Stack & Filtering',
    subtitle: 'Interactive Stack Lenses, Search & Gallery Views',
    cards: [
      {
        title: 'Tech Stack & Ecosystem Lenses',
        badge: 'Stack Cards',
        tone: 'imported',
        body: 'Click Rust, C#, Plauncher Ecosystem, or With Releases in the Stack & Ecosystem section to filter the All Repositories gallery and jump smoothly to matching work. Clicking an active card again clears that filter.',
        example: 'Plauncher Ecosystem highlights discoverable Windows desktop tools tagged #plauncher.',
      },
      {
        title: 'Search, Sort & View Modes',
        badge: 'Gallery Toolbar',
        tone: 'warning',
        body: 'Filter repositories in real time across names, descriptions, topics, languages, and README excerpts. Switch between Updated, Name, Stars, and Release sorting, or toggle between spacious Cards and high-density Compact mode.',
        example: 'Active constraints appear as dismissible ChipPills — click any chip or "Clear all" to reset.',
      },
    ],
  },
  {
    id: 'themes',
    tabLabel: 'Themes & Shortcuts',
    subtitle: '4-Mode Fluent Themes & Keyboard Navigation',
    cards: [
      {
        title: 'Four Persisted Fluent Themes',
        badge: 'Appearance',
        tone: 'warning',
        body: 'Cycle between System, Light, Dark, and Dark Blue using the Theme button in the header (or footer). Your chosen palette uses File Inventory’s semantic color tokens and persists across visits in browser storage.',
        example: 'System tracks your OS preference automatically; Dark Blue uses a deep slate-navy palette.',
      },
      {
        title: 'Keyboard Shortcuts',
        badge: 'Accessibility',
        tone: 'accent',
        body: 'Press F1 anywhere on the page to open this Portfolio Guide, and press Esc (or click the top-right × button or backdrop) to dismiss any modal.',
        example: 'Shortcuts: F1 = Portfolio Guide · Esc = Close Modal · Enter / Space on card = Inspect Project',
      },
    ],
  },
]

export function openHelpGuideModal(onClose: () => void): ModalInstance {
  let activeId: GuideSectionId = 'overview'

  const tabsRow = el('div', {
    className: 'guide-tabs',
    role: 'tablist',
    attrs: { 'aria-label': 'Portfolio Guide Sections' },
  })
  const panelEl = el('div', { className: 'guide-panel', role: 'tabpanel' })

  function render(): void {
    const activeSection = GUIDE_SECTIONS.find((section) => section.id === activeId) ?? GUIDE_SECTIONS[0]
    if (!activeSection) return

    replaceChildren(
      tabsRow,
      ...GUIDE_SECTIONS.map((section) => {
        const isActive = section.id === activeSection.id
        return el('button', {
          type: 'button',
          role: 'tab',
          className: isActive ? 'btn btn--primary' : 'btn',
          text: section.tabLabel,
          attrs: { 'aria-selected': String(isActive) },
          on: {
            click: () => {
              activeId = section.id
              render()
            },
          },
        })
      }),
    )

    replaceChildren(
      panelEl,
      el('h3', { className: 'guide-panel__subtitle', text: activeSection.subtitle }),
      el(
        'div',
        { className: 'guide-cards' },
        ...activeSection.cards.map((card) =>
          el(
            'article',
            { className: 'guide-card' },
            el(
              'div',
              { className: 'guide-card__head' },
              el('h4', { className: 'guide-card__title', text: card.title }),
              createSemanticPill(card.badge, { tone: card.tone }),
            ),
            el('p', { className: 'guide-card__body', text: card.body }),
            card.example ? el('p', { className: 'guide-card__example', text: card.example }) : null,
          ),
        ),
      ),
    )
  }

  render()

  return createModal({
    title: 'Portfolio Guide',
    size: 'standard',
    onClose,
    content: [tabsRow, panelEl],
  })
}
