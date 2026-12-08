import { formatBytes, formatRelativeDate } from '../state/store'
import type { RepoItem } from '../types'
import { el, replaceChildren, safeExternalUrl } from '../utils/dom'
import { createIcon } from './Icons'
import { createModal, type ModalInstance } from './Modal'
import { createSemanticPill, getLanguageTone, isFeaturedRepo } from './SemanticPill'
import {
  copyTextToClipboard,
  getReleaseDownloadInfo,
  getRepoDescriptionInfo,
  getRepoExcerptInfo,
} from './repoHelpers'

export interface ProjectDetailModalCallbacks {
  onSelectTopic?: (topic: string) => void
  onClose: () => void
}

export function openProjectDetailModal(
  repo: RepoItem,
  callbacks: ProjectDetailModalCallbacks,
): ModalInstance {
  let copyResetTimer: number | null = null

  function clearCopyTimer(): void {
    if (copyResetTimer !== null) {
      window.clearTimeout(copyResetTimer)
      copyResetTimer = null
    }
  }

  const featured = isFeaturedRepo(repo)
  const descInfo = getRepoDescriptionInfo(repo)
  const excerptInfo = getRepoExcerptInfo(repo)
  const downloadInfo = getReleaseDownloadInfo(repo)
  const repoHref = safeExternalUrl(repo.html_url)
  const homepageHref = safeExternalUrl(repo.homepage)
  const cloneUrl = `${repo.html_url.replace(/\/+$/, '')}.git`
  const updatedIso = repo.pushed_at || repo.updated_at

  const licenseLabel = repo.license
    ? repo.license.spdx_id && repo.license.spdx_id !== 'NOASSERTION'
      ? repo.license.spdx_id
      : repo.license.name
    : 'No license'

  const metaRow = el(
    'div',
    { className: 'detail-pane__meta' },
    repo.latestRelease
      ? createSemanticPill(repo.latestRelease.tag_name, {
          tone: 'success',
          dot: true,
          title: repo.latestRelease.name ?? repo.latestRelease.tag_name,
        })
      : createSemanticPill('No release', { tone: 'neutral' }),
    repo.language
      ? createSemanticPill(repo.language, { tone: getLanguageTone(repo.language) })
      : createSemanticPill('Unspecified language', { tone: 'neutral' }),
    featured ? createSemanticPill('Plauncher', { tone: 'warning' }) : null,
    repo.archived ? createSemanticPill('Archived', { tone: 'danger' }) : null,
    createSemanticPill(`License: ${licenseLabel}`, { tone: repo.license ? 'info' : 'neutral' }),
    createSemanticPill(`Branch: ${repo.default_branch}`, { tone: 'neutral' }),
    createSemanticPill(`★ ${repo.stargazers_count}`, { tone: 'neutral' }),
    createSemanticPill(`Forks: ${repo.forks_count}`, { tone: 'neutral' }),
    createSemanticPill(`Updated ${formatRelativeDate(updatedIso)}`, {
      tone: 'neutral',
      title: Number.isFinite(Date.parse(updatedIso)) ? new Date(updatedIso).toLocaleString() : updatedIso,
    }),
  )

  const copyLabel = el('span', { text: 'Copy git clone URL' })
  const copyBtn = el(
    'button',
    {
      type: 'button',
      className: 'btn',
      title: `Copy ${cloneUrl}`,
      on: {
        click: () => {
          void copyTextToClipboard(cloneUrl).then((copied) => {
            clearCopyTimer()
            if (!copied) return
            replaceChildren(
              copyBtn,
              createIcon('check', { className: 'icon-tint--success' }),
              el('span', { text: 'Copied!' }),
            )
            copyResetTimer = window.setTimeout(() => {
              replaceChildren(copyBtn, createIcon('copy'), copyLabel)
            }, 1800)
          })
        },
      },
    },
    createIcon('copy'),
    copyLabel,
  )

  const actionsRow = el(
    'div',
    { className: 'project-modal__actions' },
    repoHref
      ? el(
          'a',
          {
            className: 'btn btn--primary',
            href: repoHref,
            target: '_blank',
            rel: 'noopener noreferrer',
          },
          createIcon('external'),
          'Open on GitHub ↗',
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
          downloadInfo.asset ? `Download (${formatBytes(downloadInfo.asset.size)})` : 'View Release',
        )
      : null,
    homepageHref
      ? el(
          'a',
          {
            className: 'btn',
            href: homepageHref,
            target: '_blank',
            rel: 'noopener noreferrer',
          },
          createIcon('external'),
          'Homepage ↗',
        )
      : null,
    copyBtn,
  )

  const cloneBox = el(
    'div',
    { className: 'readonly-box' },
    el('div', { className: 'readonly-box__title', text: 'Git Clone URL' }),
    el('code', { className: 'mono project-modal__clone', text: `git clone ${cloneUrl}` }),
  )

  const readmeBox = el(
    'div',
    { className: 'detail-pane__readme' },
    el('div', { className: 'detail-pane__section-label', text: 'README Excerpt' }),
    el('p', {
      className: excerptInfo.muted
        ? 'detail-pane__readme-text detail-pane__desc--muted'
        : 'detail-pane__readme-text',
      text: excerptInfo.text,
    }),
  )

  let modalInstance: ModalInstance | null = null

  const topicsBox =
    repo.topics.length > 0
      ? el(
          'div',
          { className: 'detail-pane__meta' },
          el('span', { className: 'detail-pane__section-label', text: 'Topics:' }),
          ...repo.topics.map((topic) =>
            createSemanticPill(`#${topic}`, {
              tone: topic === 'plauncher' ? 'warning' : 'teal',
              title: callbacks.onSelectTopic ? `Filter repository showcase by #${topic}` : undefined,
              onClick: callbacks.onSelectTopic
                ? () => {
                    modalInstance?.close()
                    callbacks.onSelectTopic?.(topic)
                  }
                : undefined,
            }),
          ),
        )
      : null

  const bodyContent: HTMLElement[] = [
    el('p', {
      className: descInfo.muted ? 'detail-pane__desc detail-pane__desc--muted' : 'detail-pane__desc',
      text: descInfo.text,
    }),
    metaRow,
    actionsRow,
    cloneBox,
    readmeBox,
  ]

  if (topicsBox) {
    bodyContent.push(topicsBox)
  }

  if (repo.latestRelease) {
    const release = repo.latestRelease
    const releaseHref = safeExternalUrl(release.html_url)
    const releaseTitle =
      release.name && release.name !== release.tag_name
        ? `${release.tag_name} — ${release.name}`
        : release.tag_name

    const releaseHeader = el(
      'div',
      { className: 'detail-pane__release-head' },
      el(
        'div',
        { className: 'detail-pane__title-wrap' },
        createIcon('release', { className: 'icon-tint--success' }),
        el('strong', { text: releaseTitle }),
        el('span', {
          className: 'detail-pane__release-date',
          text: `Published ${formatRelativeDate(release.published_at)}`,
          title: new Date(release.published_at).toLocaleString(),
        }),
      ),
      releaseHref
        ? el(
            'a',
            {
              className: 'btn btn--compact',
              href: releaseHref,
              target: '_blank',
              rel: 'noopener noreferrer',
            },
            createIcon('external'),
            'Release Notes ↗',
          )
        : null,
    )

    const assetsList = el(
      'div',
      { className: 'detail-pane__assets' },
      ...(release.assets.length > 0
        ? release.assets.map((asset) => {
            const assetHref = safeExternalUrl(asset.browser_download_url)
            return el(
              'div',
              { className: 'asset-row' },
              createIcon('download', { row: true, className: 'icon-tint--drive' }),
              assetHref
                ? el('a', {
                    className: 'asset-row__name',
                    href: assetHref,
                    target: '_blank',
                    rel: 'noopener noreferrer',
                    text: asset.name,
                    title: `Download ${asset.name} (${formatBytes(asset.size)})`,
                  })
                : el('span', { className: 'asset-row__name', text: asset.name }),
              el('span', { className: 'asset-row__size mono', text: formatBytes(asset.size) }),
            )
          })
        : [
            el('div', {
              className: 'asset-row__empty',
              text: 'No binary assets attached to this release.',
            }),
          ]),
    )

    bodyContent.push(
      el('div', { className: 'detail-pane__releases' }, releaseHeader, assetsList),
    )
  }

  modalInstance = createModal({
    title: repo.name,
    size: 'standard',
    onClose: () => {
      clearCopyTimer()
      callbacks.onClose()
    },
    content: bodyContent,
  })

  return modalInstance
}
