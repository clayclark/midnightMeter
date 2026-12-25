import {
  HOSTS, MULLIGANS, MULLIGAN_MODEL, ORIGINAL_MODEL, ORIGINAL_RATINGS, formatShortDate,
} from '$lib/data'
import type { HostKey, Rating } from '$lib/types'

export type Host = (typeof HOSTS)[number]

export const ANSWERS = ['agree', 'outlier', 'disagreements', 'takebacks', 'trend'] as const
export type AnswerKey = (typeof ANSWERS)[number]

export const QUESTIONS: Record<AnswerKey, string> = {
  agree: 'Which hosts agree most?',
  outlier: "Who's usually the outlier?",
  disagreements: "What was each pair's biggest disagreement?",
  takebacks: 'Who takes back the most scores?',
  trend: 'Is anyone getting harsher or more generous?',
}

/** Averages closer than this are called a dead heat, not a win. */
const DEAD_HEAT = 0.1
/** A year needs this many scores from a host before it gets a point on the chart. */
const MIN_YEAR = 10
/** |t| needed to call a trend: 95% confidence shared across four hosts. */
const TREND_T = 2.5
/** |t| at which a drift from the other hosts is worth mentioning as a maybe. */
const HINT_T = 1.65

export interface PairStats {
  a: Host
  b: Host
  /** Titles both hosts scored. */
  count: number
  /** Mean absolute difference, in points. */
  gap: number
  same: number
  biggest: number
  /** Every title at the biggest gap; more than one is a tie. */
  biggestTitles: Rating[]
}

export interface OutlierStats { host: Host; count: number; below: number }

export interface TakebackStats {
  host: Host
  count: number
  lowered: number
  raised: number
  /** Titles this host scored first time round. */
  scored: number
  /** Scores first given at Mulligans, which are not take-backs. */
  late: number
  biggest: number
  biggestTitles: { rating: Rating; from: number; to: number }[]
}

export interface YearPoint { year: number; count: number; average: number }
export interface TrendStats {
  host: Host
  years: YearPoint[]
  verdict: 'harsher' | 'more generous' | null
}

const mean = (values: number[]) => values.reduce((total, value) => total + value, 0) / values.length
const yearOf = (rating: Rating) => Number(rating.ratedAt.slice(0, 4))
const names = (hosts: Host[]) => hosts.map((host) => host.short)
const list = (items: string[]) => new Intl.ListFormat('en').format(items)
const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? '' : 's'}`
export const pairName = ({ a, b }: { a: Host; b: Host }) => `${a.short} & ${b.short}`

function pairStats(ratings: Rating[]): PairStats[] {
  const pairs = HOSTS.flatMap((a, index) => HOSTS.slice(index + 1).map((b) => ({ a, b })))
  return pairs.map(({ a, b }) => {
    const gaps = ratings.flatMap((rating) => {
      const [x, y] = [rating.scores[a.key], rating.scores[b.key]]
      return x === null || y === null ? [] : [{ rating, gap: Math.abs(x - y) }]
    })
    const biggest = Math.max(...gaps.map(({ gap }) => gap))
    return {
      a,
      b,
      count: gaps.length,
      gap: mean(gaps.map(({ gap }) => gap)),
      same: gaps.filter(({ gap }) => gap === 0).length,
      biggest,
      biggestTitles: gaps.filter(({ gap }) => gap === biggest).map(({ rating }) => rating),
    }
  })
}

type FullRating = Rating & { scores: Record<HostKey, number> }
const scoredByAll = (ratings: Rating[]) => ratings.filter(
  (rating): rating is FullRating => HOSTS.every(({ key }) => rating.scores[key] !== null),
)

/** Signed distance from the other three, times three so it stays a whole number. */
const fromOthers = (rating: FullRating, key: HostKey) =>
  4 * rating.scores[key] - HOSTS.reduce((total, host) => total + rating.scores[host.key], 0)

function outlierStats(ratings: Rating[]) {
  const full = scoredByAll(ratings)
  const hosts: OutlierStats[] = HOSTS.map((host) => ({ host, count: 0, below: 0 }))
  let unanimous = 0
  for (const rating of full) {
    const distance = HOSTS.map(({ key }) => fromOthers(rating, key))
    const furthest = Math.max(...distance.map(Math.abs))
    if (furthest === 0) unanimous += 1
    const out = hosts.filter((_, index) => Math.abs(distance[index]) === furthest)
    if (out.length !== 1) continue
    out[0].count += 1
    if (distance[hosts.indexOf(out[0])] < 0) out[0].below += 1
  }
  const none = full.length - hosts.reduce((total, { count }) => total + count, 0)
  return { hosts: hosts.toSorted((a, b) => b.count - a.count), total: full.length, none, unanimous }
}

function takebackStats(): TakebackStats[] {
  const byId = new Map(ORIGINAL_RATINGS.map((rating) => [rating.id, rating]))
  return HOSTS.map((host) => {
    const changes = MULLIGANS.flatMap(({ ratingId, changes }) => {
      const change = changes[host.key]
      const rating = byId.get(ratingId)
      return change && rating ? [{ rating, ...change }] : []
    })
    const revised = changes.flatMap(({ rating, from, to }) =>
      from === null || to === null || from === to ? [] : [{ rating, from, to }])
    const biggest = Math.max(0, ...revised.map(({ from, to }) => Math.abs(to - from)))
    return {
      host,
      count: revised.length,
      lowered: revised.filter(({ from, to }) => to < from).length,
      raised: revised.filter(({ from, to }) => to > from).length,
      scored: ORIGINAL_RATINGS.filter((rating) => rating.scores[host.key] !== null).length,
      late: changes.filter(({ from, to }) => from === null && to !== null).length,
      biggest,
      biggestTitles: revised.filter(({ from, to }) => Math.abs(to - from) === biggest),
    }
  }).toSorted((a, b) => b.count - a.count)
}

/** Slope over its standard error for a straight line through (date, value). */
function slopeT(points: { date: string; value: number }[]): number {
  const xs = points.map(({ date }) => Date.parse(date) / 31_557_600_000)
  const ys = points.map(({ value }) => value)
  const [mx, my] = [mean(xs), mean(ys)]
  const sxx = xs.reduce((total, x) => total + (x - mx) ** 2, 0)
  const slope = xs.reduce((total, x, index) => total + (x - mx) * (ys[index] - my), 0) / sxx
  const residual = xs.reduce((total, x, index) => total + (ys[index] - my - slope * (x - mx)) ** 2, 0)
  return slope / Math.sqrt(residual / (xs.length - 2) / sxx)
}

function trendStats(ratings: Rating[]) {
  const byYear = (year: number) => ratings.filter((rating) => yearOf(rating) === year)
  const allYears = [...new Set(ratings.map(yearOf))].toSorted()
  const years = allYears.filter((year) => HOSTS.every(({ key }) =>
    byYear(year).filter((rating) => rating.scores[key] !== null).length >= MIN_YEAR))
  const used = ratings.filter((rating) => years.includes(yearOf(rating)))

  const hosts: TrendStats[] = HOSTS.map((host) => {
    const scored = used.flatMap((rating) => {
      const score = rating.scores[host.key]
      return score === null ? [] : [{ date: rating.ratedAt, value: score }]
    })
    const t = slopeT(scored)
    return {
      host,
      years: years.map((year) => {
        const scores = scored.filter(({ date }) => date.startsWith(String(year))).map(({ value }) => value)
        return { year, count: scores.length, average: mean(scores) }
      }),
      verdict: Math.abs(t) < TREND_T ? null : t < 0 ? 'harsher' : 'more generous',
    }
  })

  /* Same titles, same year: comparing each host with the other three takes a
     weak slate of movies out of the picture. */
  const full = scoredByAll(used)
  const drift = HOSTS.map((host) => {
    const points = full.map((rating) => ({ date: rating.ratedAt, value: fromOthers(rating, host.key) / 3 }))
    const at = (year: number) => mean(points.filter(({ date }) => date.startsWith(String(year))).map(({ value }) => value))
    return { host, t: slopeT(points), first: at(years[0]), last: at(years[years.length - 1]) }
  }).toSorted((a, b) => Math.abs(b.t) - Math.abs(a.t))[0]

  return {
    hosts,
    years,
    skipped: allYears.filter((year) => !years.includes(year))
      .map((year) => ({ year, count: byYear(year).length })),
    drift: Math.abs(drift.t) >= HINT_T ? drift : null,
  }
}

const below = (value: number) => `${Math.abs(value).toFixed(1)} ${value < 0 ? 'below' : 'above'}`

function analyze(ratings: Rating[], mulligans: boolean) {
  const pairs = pairStats(ratings).toSorted((a, b) => a.gap - b.gap)
  const outliers = outlierStats(ratings)
  const takebacks = takebackStats()
  const trend = trendStats(ratings)
  const disagreements = pairs.toSorted((a, b) => b.biggest - a.biggest)

  const closest = pairs.filter(({ gap }) => gap - pairs[0].gap < DEAD_HEAT)
  const widest = pairs[pairs.length - 1]
  const topOutliers = outliers.hosts.filter(({ count }) => count === outliers.hosts[0].count)
  const [first] = topOutliers
  const topTakebacks = takebacks.filter(({ count }) => count === takebacks[0].count)
  const widestGap = disagreements.filter(({ biggest }) => biggest === disagreements[0].biggest)
  const widestTitle = widestGap[0].biggestTitles[0]
  const moving = trend.hosts.filter(({ verdict }) => verdict)
  const late = takebacks.filter(({ late }) => late)

  /* A year counts as settled once its own Mulligans episode is in the data. */
  const lastYear = trend.years[trend.years.length - 1]
  const settled = MULLIGANS.some(({ sourceLabel }) => sourceLabel === `${lastYear} Midnight Mulligans`)

  const copy: Record<AnswerKey, { headline: string; detail: string; notes: string[] }> = {
    agree: {
      headline: closest.length > 1 ? `Dead heat: ${list(closest.map(pairName))}` : pairName(closest[0]),
      detail: `${closest.length > 1 ? 'Each pair lands' : 'They land'} about ${closest[0].gap.toFixed(1)} points apart on a typical title. ${pairName(widest)} are the furthest apart, at ${widest.gap.toFixed(1)}.`,
      notes: [
        'Average gap between two scores, counting only titles both hosts scored. Shorter bar, closer taste.',
        ...(closest.length > 1 ? ['Pairs within a tenth of a point of the lead share it.'] : []),
      ],
    },
    outlier: {
      headline: topOutliers.length > 1 ? `Tied: ${list(names(topOutliers.map(({ host }) => host)))}` : first.host.short,
      detail: topOutliers.length > 1
        ? `Each was furthest from the other three on ${first.count} of the ${outliers.total} titles all four scored.`
        : `${first.host.short} was furthest from the other three on ${first.count} of the ${outliers.total} titles all four scored, and scored lower than them on ${first.below} of those.`,
      notes: [`"No outlier" means two or more hosts were equally far out, or all four gave the same score (${plural(outliers.unanimous, 'title')}).`],
    },
    disagreements: {
      headline: `${widestGap.length > 1 || widestGap[0].biggestTitles.length > 1 ? `${widestGap[0].biggest} points apart` : `${pairName(widestGap[0])} on ${widestTitle.title}`}`,
      detail: widestGap.length > 1 || widestGap[0].biggestTitles.length > 1
        ? `The widest gap on record, shared by ${list(widestGap.map(pairName))}.`
        : `${widestGap[0].a.short} gave it ${widestTitle.scores[widestGap[0].a.key]}, ${widestGap[0].b.short} gave it ${widestTitle.scores[widestGap[0].b.key]}. At ${widestGap[0].biggest} points, no two hosts have been further apart.`,
      notes: ['The single title where each pair landed furthest apart. Ties are all listed.'],
    },
    takebacks: {
      headline: `${topTakebacks.length > 1 ? 'Tied: ' : ''}${list(names(topTakebacks.map(({ host }) => host)))}`,
      detail: topTakebacks.length > 1
        ? `${plural(takebacks[0].count, 'score')} revised each.`
        : `${plural(takebacks[0].count, 'score')} revised at Mulligans, ${takebacks[0].lowered} of them down.`,
      notes: [
        'Counts revised scores only, so it reads the same with Mulligans on or off.',
        ...(late.length ? [`First-time scores given at Mulligans aren't take-backs: ${list(late.map(({ host, late }) => `${host.short} has ${late}`))}.`] : []),
      ],
    },
    trend: {
      headline: moving.length
        ? list(moving.map(({ host, verdict }) => `${host.short} is getting ${verdict}`))
        : 'No clear trend for anyone',
      detail: `${moving.length ? 'For everyone else, the' : 'The'} yearly averages move around, but no more than scores swing from title to title.${trend.drift
        ? ` The closest thing to a trend: ${trend.drift.host.short} went from ${below(trend.drift.first)} the other three in ${trend.years[0]} to ${below(trend.drift.last)} in ${lastYear}. That's a hint, not proof.`
        : ''}`,
      notes: [
        'Average score per year. The small number under each year is how many titles that host scored.',
        ...trend.skipped.map(({ year, count }) => `${year} is left out: it has ${count === 1 ? 'only one rating' : `only ${count} ratings`}.`),
        ...(mulligans && !settled ? [`${lastYear} hasn't had its year-end Mulligans yet, so its averages may still move.`] : []),
      ],
    },
  }

  return { mulligans, pairs, outliers, takebacks, trend, disagreements, copy }
}

export type HeadToHead = ReturnType<typeof analyze>

export const ORIGINAL_HEAD_TO_HEAD = analyze(ORIGINAL_MODEL.ratings, false)
export const MULLIGAN_HEAD_TO_HEAD = analyze(MULLIGAN_MODEL.ratings, true)
export const headToHead = (mulligans: boolean): HeadToHead =>
  mulligans ? MULLIGAN_HEAD_TO_HEAD : ORIGINAL_HEAD_TO_HEAD

/** The lowest and highest score on record, for axes that must fit -3 as well as 12. */
const allScores = [ORIGINAL_MODEL, MULLIGAN_MODEL].flatMap(({ ratings }) =>
  ratings.flatMap(({ scores }) => Object.values(scores).filter((score) => score !== null)))
export const SCORE_FLOOR = Math.min(1, ...allScores)

export const ARCHIVE_SPAN = `${plural(ORIGINAL_RATINGS.length, 'title')} through ${formatShortDate(ORIGINAL_RATINGS[0].ratedAt)}`

/* Every new rating can change these cards, and they are served as immutable,
   so the version comes from the scores themselves. Bump the prefix when the
   artwork changes. */
const version = (() => {
  let hash = 5381
  for (const character of JSON.stringify([ORIGINAL_MODEL.ratings, MULLIGAN_MODEL.ratings].map((ratings) =>
    ratings.map(({ title, ratedAt, scores }) => [title, ratedAt, scores])))) {
    hash = ((hash * 33) ^ character.charCodeAt(0)) >>> 0
  }
  return `1-${hash.toString(36)}`
})()

/** Take-backs compare the two score sets, so that card has only one version. */
export const hasMulliganCard = (answer: AnswerKey): boolean => answer !== 'takebacks'

/** Portrait 1080x1920, one per answer and score set. */
export const answerStoryPath = (answer: AnswerKey, mulligans: boolean): string =>
  `/head-to-head/${answer}${mulligans && hasMulliganCard(answer) ? '/mulligan' : ''}/story.png?v=${version}`

/** Landscape 1200x630 link preview for the whole page. */
export const HEAD_TO_HEAD_CARD = `/head-to-head/card.png?v=${version}`
