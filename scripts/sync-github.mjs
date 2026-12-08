import { mkdir, writeFile } from 'node:fs/promises'

const username = 'Caspi7'
const api = 'https://api.github.com'
const profilePath = `/users/${username}`
const outputDirectory = new URL('../public/data/', import.meta.url)

async function request(path, { optional = false, html = false } = {}) {
  const response = await fetch(new URL(path, api), {
    headers: {
      Accept: html ? 'application/vnd.github.html+json' : 'application/vnd.github+json',
    },
  })
  if (optional && response.status === 404) return null
  if (!response.ok) {
    throw new Error(`GitHub returned HTTP ${response.status} for ${path}`)
  }
  return html ? response.text() : response.json()
}

function pick(object, fields) {
  return Object.fromEntries(fields.map((field) => [field, object[field] ?? null]))
}

function readmeExcerpt(html) {
  const entities = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' }
  const plainText = html
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<(svg|script|style)\b[^>]*>[\s\S]*?<\/\1>/gi, '')
    .replace(/<\/(?:p|div|h[1-6]|li|pre|tr|td|th|blockquote)>|<br\b[^>]*>/gi, ' ')
    .replace(/<[^>]*>/g, '')
    .replace(/&(#x[\da-f]+|#\d+|[a-z]+);/gi, (entity, value) => {
      if (!value.startsWith('#')) return Object.hasOwn(entities, value) ? entities[value] : entity
      const codePoint = /^#x/i.test(value)
        ? Number.parseInt(value.slice(2), 16)
        : Number(value.slice(1))
      return codePoint <= 0x10ffff ? String.fromCodePoint(codePoint) : entity
    })
    .replace(/\s+/gu, ' ')
    .trim()

  return Array.from(plainText).slice(0, 300).join('').trimEnd()
}

async function getPublicRepositories() {
  const repositories = []
  for (let page = 1; ; page++) {
    const batch = await request(`${profilePath}/repos?type=owner&per_page=100&page=${page}`)
    repositories.push(...batch.filter((repo) => repo.private === false && repo.visibility === 'public'))
    if (batch.length < 100) return repositories
  }
}

async function getRepositoryDetails(repo) {
  const path = `/repos/${username}/${encodeURIComponent(repo.name)}`
  const [release, readme] = await Promise.all([
    request(`${path}/releases/latest`, { optional: true }),
    request(`${path}/readme`, { optional: true, html: true }),
  ])
  return {
    ...pick(repo, [
      'name', 'description', 'html_url', 'homepage', 'language', 'stargazers_count',
      'forks_count', 'fork', 'archived', 'topics', 'updated_at', 'pushed_at', 'default_branch',
    ]),
    license: repo.license ? pick(repo.license, ['key', 'name', 'spdx_id', 'url']) : null,
    latestRelease: release ? {
      ...pick(release, ['tag_name', 'name', 'html_url', 'published_at']),
      assets: release.assets.map((asset) =>
        pick(asset, ['name', 'browser_download_url', 'content_type', 'size'])),
    } : null,
    readmeExcerpt: readme === null ? null : readmeExcerpt(readme),
  }
}

const [user, publicRepositories] = await Promise.all([
  request(profilePath),
  getPublicRepositories(),
])
const repos = []
for (const repo of publicRepositories) {
  repos.push(await getRepositoryDetails(repo))
}

const snapshot = {
  profile: pick(user, ['login', 'name', 'avatar_url', 'html_url', 'bio', 'public_repos']),
  generatedAt: new Date().toISOString(),
  repos,
}

await mkdir(outputDirectory, { recursive: true })
await writeFile(new URL('repos.json', outputDirectory), JSON.stringify(snapshot, null, 2) + '\n')
console.log(`Synced ${repos.length} public repositories for ${username}.`)
