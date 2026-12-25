export type HostKey = 'van' | 'charles' | 'jomi' | 'steve'

export type CoreScores = Record<HostKey, number | null>

export interface GuestScore {
  name: string
  score: number
}

export type RatingFormat = 'film' | 'series'

export interface Rating {
  id: string
  title: string
  format: RatingFormat
  ratedAt: string
  scores: CoreScores
  guests: GuestScore[]
  rawText: string
  archiveUrl: string | null
  note: string | null
}

/** The podcast episode where a rating was given, kept apart from the ratings so
    the X importer can rebuild its file without losing them. */
export interface EpisodeLink {
  ratingId: string
  episodeTitle: string
  url: string
  /** Where the scoring starts, as h:mm:ss; null when the exact spot is unconfirmed. */
  timestamp: string | null
}

export interface ScoreChange {
  from: number | null
  to: number | null
}

export interface Mulligan {
  ratingId: string
  revisedAt: string
  sourceUrl: string
  sourceLabel: string
  timestamp: string | null
  changes: Partial<Record<HostKey, ScoreChange>>
  note: string | null
}

export interface HostStats {
  host: HostKey
  count: number
  average: number
  high: { rating: Rating; score: number }
  low: { rating: Rating; score: number }
  perfect: number
  harsh: number
  /** One entry per whole score, from the lowest anyone has given up to 12. */
  distribution: { score: number; count: number }[]
  peak: number
}

export interface ArchiveSummary {
  total: number
  hosts: number
  gameChangers: number
  films: number
  series: number
  average: number
  firstYear: number
  lastYear: number
  highest: Rating
  lowest: Rating
  mostDebated: Rating
}

/** What the visitor has done to the homepage list, saved across navigation. */
export interface ArchiveView {
  query: string
  format: FormatFilter
  sort: SortMode
  openId: string | null
  scrollY: number
}

export interface ArchiveModel {
  ratings: Rating[]
  hostStats: HostStats[]
  summary: ArchiveSummary
  rankById: Map<string, number>
  careerAverage: Map<HostKey, number>
}

export type SortMode = 'newest' | 'oldest' | 'highest' | 'lowest' | 'debated'
export type FormatFilter = 'all' | RatingFormat
