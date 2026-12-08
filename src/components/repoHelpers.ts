import { formatBytes } from '../state/store'
import type { ReleaseAsset, RepoItem } from '../types'
import { safeExternalUrl } from '../utils/dom'
import { isFeaturedRepo } from './SemanticPill'

/**
 * Selects the primary downloadable asset for a release, preferring installers/binaries over checksums.
 */
export function pickPrimaryAsset(assets: ReleaseAsset[]): ReleaseAsset | null {
  if (assets.length === 0) return null
  const primary = assets.find((asset) => {
    const lower = asset.name.toLowerCase()
    return !lower.endsWith('.sha256') && !lower.endsWith('.txt') && !lower.includes('checksum')
  })
  return primary ?? assets[0] ?? null
}

export interface ReleaseDownloadInfo {
  url: string
  asset: ReleaseAsset | null
  title: string
}

/**
 * Resolves the safest direct download URL for a repository's latest release.
 */
export function getReleaseDownloadInfo(repo: RepoItem): ReleaseDownloadInfo | null {
  if (!repo.latestRelease) return null
  const asset = pickPrimaryAsset(repo.latestRelease.assets)
  const url = safeExternalUrl(asset?.browser_download_url ?? repo.latestRelease.html_url)
  if (!url) return null

  const title = asset
    ? `Download ${asset.name} (${formatBytes(asset.size)})`
    : `Open release ${repo.latestRelease.tag_name}`

  return { url, asset, title }
}

/**
 * Picks the flagship repository for the Hero spotlight card (file-inventory, else latest release).
 */
export function getSpotlightRepo(repos: RepoItem[]): RepoItem | null {
  if (repos.length === 0) return null

  const flagship = repos.find((repo) => repo.name.toLowerCase() === 'file-inventory')
  if (flagship) return flagship

  const released = repos
    .filter((repo) => repo.latestRelease !== null)
    .sort((a, b) => Date.parse(b.latestRelease!.published_at) - Date.parse(a.latestRelease!.published_at))
  if (released[0]) return released[0]

  const byUpdated = [...repos].sort((a, b) => Date.parse(b.updated_at) - Date.parse(a.updated_at))
  return byUpdated[0] ?? null
}

/**
 * Orders shipped / Plauncher-tagged projects for the Featured Bento Grid.
 */
export function getFeaturedRepos(repos: RepoItem[]): RepoItem[] {
  const candidates = repos.filter(
    (repo) => repo.latestRelease !== null || isFeaturedRepo(repo),
  )
  const source = candidates.length > 0 ? candidates : repos.slice(0, 3)

  const priorityOrder = ['file-inventory', 'plauncher', 'antigravity-sync', 'llm-usage-board']

  return [...source].sort((a, b) => {
    const aIdx = priorityOrder.indexOf(a.name.toLowerCase())
    const bIdx = priorityOrder.indexOf(b.name.toLowerCase())
    if (aIdx !== -1 || bIdx !== -1) {
      if (aIdx === -1) return 1
      if (bIdx === -1) return -1
      return aIdx - bIdx
    }

    const aFeatured = Number(isFeaturedRepo(a))
    const bFeatured = Number(isFeaturedRepo(b))
    if (aFeatured !== bFeatured) return bFeatured - aFeatured

    const aRelease = a.latestRelease ? Date.parse(a.latestRelease.published_at) : 0
    const bRelease = b.latestRelease ? Date.parse(b.latestRelease.published_at) : 0
    if (aRelease !== bRelease) return bRelease - aRelease

    return Date.parse(b.updated_at) - Date.parse(a.updated_at)
  })
}

/**
 * Builds a concise truthful fallback description or excerpt text without inventing details.
 */
export function getRepoDescriptionInfo(repo: RepoItem): { text: string; muted: boolean } {
  const desc = repo.description?.trim()
  if (desc) return { text: desc, muted: false }
  if (repo.latestRelease?.name && repo.latestRelease.name !== repo.latestRelease.tag_name) {
    return { text: repo.latestRelease.name, muted: false }
  }
  return { text: 'Open-source repository on GitHub.', muted: true }
}

export function getRepoExcerptInfo(repo: RepoItem): { text: string; muted: boolean } {
  const excerpt = repo.readmeExcerpt?.trim()
  if (excerpt) return { text: excerpt, muted: false }

  if (repo.latestRelease) {
    const primaryAsset = pickPrimaryAsset(repo.latestRelease.assets)
    if (primaryAsset) {
      return {
        text: `Latest release ${repo.latestRelease.tag_name} ships ${primaryAsset.name} (${formatBytes(primaryAsset.size)}). Open Details to inspect assets or clone.`,
        muted: true,
      }
    }
    return {
      text: `Published release ${repo.latestRelease.tag_name} on GitHub. Open Details or Source to read full documentation.`,
      muted: true,
    }
  }

  return {
    text: 'No README excerpt cached in snapshot. Click Source ↗ to view full repository documentation.',
    muted: true,
  }
}

/**
 * Copies text to the system clipboard with an off-screen textarea fallback.
 */
export async function copyTextToClipboard(text: string): Promise<boolean> {
  if (navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text)
      return true
    } catch {
      // Fallback below
    }
  }

  try {
    const textarea = document.createElement('textarea')
    textarea.value = text
    textarea.setAttribute('readonly', '')
    textarea.style.position = 'fixed'
    textarea.style.opacity = '0'
    document.body.appendChild(textarea)
    textarea.select()
    const ok = document.execCommand('copy')
    textarea.remove()
    return ok
  } catch {
    return false
  }
}

export function scrollToSection(sectionId: string): void {
  const target = document.getElementById(sectionId)
  if (target && typeof target.scrollIntoView === 'function') {
    target.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }
}
