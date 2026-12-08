export type ThemeMode = 'system' | 'light' | 'dark' | 'dark-blue'
export type SortColumn = 'name' | 'language' | 'release' | 'stars' | 'updated'
export type SortDirection = 'asc' | 'desc'
export type OriginScope = 'all' | 'featured' | 'language' | 'archived'

export interface ReleaseAsset {
  name: string
  browser_download_url: string
  content_type: string
  size: number
}

export interface LatestRelease {
  tag_name: string
  name: string | null
  html_url: string
  published_at: string
  assets: ReleaseAsset[]
}

export interface RepoLicense {
  key: string
  name: string
  spdx_id: string | null
  url: string | null
}

export interface RepoItem {
  name: string
  description: string | null
  html_url: string
  homepage: string | null
  language: string | null
  stargazers_count: number
  forks_count: number
  fork: boolean
  archived: boolean
  topics: string[]
  updated_at: string
  pushed_at: string
  default_branch: string
  license: RepoLicense | null
  latestRelease: LatestRelease | null
  readmeExcerpt: string | null
}

export interface GitHubProfile {
  login: string
  name: string | null
  avatar_url: string
  html_url: string
  bio: string | null
  public_repos: number
}

export interface PortfolioSnapshot {
  profile: GitHubProfile
  generatedAt: string
  repos: RepoItem[]
}

export interface FilterState {
  query: string
  scope: OriginScope
  language: string | null
  topic: string | null
  onlyWithReleases: boolean
}
