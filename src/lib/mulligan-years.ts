import { HOSTS, MULLIGANS, ORIGINAL_RATINGS, getAverage } from '$lib/data'
import type { HostKey, Mulligan, Rating } from '$lib/types'

/* Everything a /mulligans/[year] page shows, worked out from
   data/mulligans.json. A year's page appears with its first entry, and leaves
   its pre-episode state with the first entry labelled "<year> Midnight
   Mulligans". Any other label is a one-off revision made earlier that year. */

const YEAR_END_LABEL = /^(\d{4}) Midnight Mulligans$/

export interface Swing {
  host: HostKey
  rating: Rating
  from: number
  to: number
  delta: number
  source: Mulligan
}

export interface BoardRow {
  /** Scores as they stood before and after this year's revisions. */
  before: Rating
  after: Rating
  averageBefore: number
  averageAfter: number
  rankBefore: number
  rankAfter: number
  sources: Mulligan[]
}

export interface HostYear {
  host: HostKey
  up: number
  down: number
  /** Total points moved in either direction. */
  points: number
  net: number
  /** Scores given to a title that had none on file. Not counted as changes. */
  added: number
  biggest: Swing | null
}

export interface MulliganYear {
  year: number
  /** The year-end episode, or null while the page is waiting for it. */
  episode: { url: string; date: string } | null
  /** Rating dates of the first and last title compared. */
  from: string
  to: string
  updatedAt: string
  /** Best to worst, after the revisions. */
  board: BoardRow[]
  revised: number
  /** Compared titles from before this year's window, reopened by the hosts. */
  reopened: number
  swings: Swing[]
  hosts: HostYear[]
}

export const isYearEnd = (mulligan: Mulligan): boolean => YEAR_END_LABEL.test(mulligan.sourceLabel)

/* The label wins over the date, so an episode released in the first days of
   January still lands on the year it covers. */
const yearOf = (mulligan: Mulligan): number =>
  Number(YEAR_END_LABEL.exec(mulligan.sourceLabel)?.[1] ?? mulligan.revisedAt.slice(0, 4))

function revise(rating: Rating, mulligans: Mulligan[]): Rating {
  const scores = { ...rating.scores }
  for (const mulligan of mulligans) {
    for (const { key, short } of HOSTS) {
      const change = mulligan.changes[key]
      if (!change) continue
      if (change.from !== scores[key]) {
        throw new Error(`data/mulligans.json: ${mulligan.sourceLabel} revises ${short} on "${rating.title}" from ${change.from}, but the score on file is ${scores[key]}`)
      }
      scores[key] = change.to
    }
  }
  return { ...rating, scores }
}

/** Equal averages share a rank and the next one skips ahead: 1, 1, 3. */
function ranks(averages: number[]): number[] {
  return averages.map((average) => 1 + averages.filter((other) => other > average).length)
}

function buildYear(year: number, all: Mulligan[]): MulliganYear {
  const mine = all.filter((mulligan) => yearOf(mulligan) === year)
  const earlier = all.filter((mulligan) => yearOf(mulligan) < year)
  const finale = mine.find(isYearEnd)
  const episode = finale ? { url: finale.sourceUrl, date: finale.revisedAt } : null

  /* The titles up for revision: everything rated since the last year-end
     episode, plus anything older the hosts chose to reopen. */
  const previous = earlier.filter(isYearEnd).at(-1)?.revisedAt ?? ''
  const inWindow = ({ ratedAt }: Rating) => ratedAt > previous && (!episode || ratedAt <= episode.date)
  const of = (list: Mulligan[], rating: Rating) => list.filter(({ ratingId }) => ratingId === rating.id)
  const titles = ORIGINAL_RATINGS.filter((rating) => inWindow(rating) || of(mine, rating).length > 0)
  const dates = titles.filter(inWindow).map(({ ratedAt }) => ratedAt).toSorted()

  const rows = titles.map((rating) => {
    const sources = of(mine, rating)
    const before = revise(rating, of(earlier, rating))
    const after = revise(before, sources)
    return { before, after, sources, averageBefore: getAverage(before), averageAfter: getAverage(after) }
  })
  const ranksBefore = ranks(rows.map((row) => row.averageBefore))
  const ranksAfter = ranks(rows.map((row) => row.averageAfter))
  const board = rows
    .map((row, index) => ({ ...row, rankBefore: ranksBefore[index], rankAfter: ranksAfter[index] }))
    .toSorted((a, b) => a.rankAfter - b.rankAfter || a.rankBefore - b.rankBefore)

  const swings: Swing[] = []
  const added = new Map<HostKey, number>()
  for (const { before, after, sources } of rows) {
    for (const { key } of HOSTS) {
      const from = before.scores[key]
      const to = after.scores[key]
      if (from === to || to === null) continue
      if (from === null) added.set(key, (added.get(key) ?? 0) + 1)
      else {
        const source = sources.findLast(({ changes }) => changes[key])!
        swings.push({ host: key, rating: after, from, to, delta: to - from, source })
      }
    }
  }
  /* Between equal swings, lead with the title the whole group moved on most,
     and show each title once before repeating any. */
  const groupMove = new Map<string, number>()
  for (const { rating, delta } of swings) {
    groupMove.set(rating.id, (groupMove.get(rating.id) ?? 0) + Math.abs(delta))
  }
  swings.sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta)
    || groupMove.get(b.rating.id)! - groupMove.get(a.rating.id)!)
  const seen = new Set<string>()
  const repeats = new Set(swings.filter(({ rating }) => seen.has(rating.id) || !seen.add(rating.id)))
  swings.sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta)
    || Number(repeats.has(a)) - Number(repeats.has(b)))

  const hosts = HOSTS.map(({ key }) => {
    const own = swings.filter(({ host }) => host === key)
    return {
      host: key,
      up: own.filter(({ delta }) => delta > 0).length,
      down: own.filter(({ delta }) => delta < 0).length,
      points: own.reduce((total, { delta }) => total + Math.abs(delta), 0),
      net: own.reduce((total, { delta }) => total + delta, 0),
      added: added.get(key) ?? 0,
      biggest: own[0] ?? null,
    }
  }).toSorted((a, b) => (b.up + b.down) - (a.up + a.down) || b.points - a.points)

  return {
    year,
    episode,
    from: dates[0],
    to: dates[dates.length - 1],
    updatedAt: [mine[mine.length - 1].revisedAt, episode ? '' : dates[dates.length - 1]].toSorted()[1],
    board,
    revised: board.filter(({ sources }) => sources.length > 0).length,
    reopened: titles.filter((rating) => !inWindow(rating)).length,
    swings,
    hosts,
  }
}

function buildYears(): MulliganYear[] {
  const known = new Set(ORIGINAL_RATINGS.map(({ id }) => id))
  const unknown = MULLIGANS.find(({ ratingId }) => !known.has(ratingId))
  if (unknown) throw new Error(`data/mulligans.json: no rating has the id "${unknown.ratingId}"`)

  const all = MULLIGANS.toSorted((a, b) => a.revisedAt.localeCompare(b.revisedAt))
  return [...new Set(all.map(yearOf))].toSorted((a, b) => b - a).map((year) => buildYear(year, all))
}

/** Newest first. */
export const MULLIGAN_YEARS = buildYears()

export const getMulliganYear = (year: string): MulliganYear | null =>
  MULLIGAN_YEARS.find((entry) => String(entry.year) === year) ?? null

/** Versioned by what the card shows, because link previews are cached for good. */
export function mulliganCardPath({ year, episode, revised, swings }: MulliganYear): string {
  const shown = JSON.stringify([!!episode, revised, swings.slice(0, 3).map(({ host, rating, from, to }) => [host, rating.title, from, to])])
  let hash = 0
  for (const char of shown) hash = (Math.imul(hash, 31) + char.codePointAt(0)!) >>> 0
  return `/mulligans/${year}/card.png?v=1-${hash.toString(36)}`
}
