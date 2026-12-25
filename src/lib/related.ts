import { getAverage } from '$lib/data'
import { slugify } from '$lib/share'
import type { ArchiveModel, Rating } from '$lib/types'

/**
 * Franchises by the start of each title's slug, matched on whole words:
 * `thor` covers `thor-love-and-thunder` but not `thorn`. A new season or
 * sequel usually matches an existing entry; a title that matches nothing still
 * gets its other seasons and its neighbours in the ranking.
 */
const FRANCHISES: { name: string; slugs: string[] }[] = [
  {
    name: 'Star Wars',
    slugs: [
      'ahsoka', 'andor', 'book-of-boba-fett', 'obi-wan-kenobi', 'rogue-one', 'skeleton-crew',
      'star-wars', 'tales-of-the-jedi', 'the-acolyte', 'the-mandalorian',
    ],
  },
  {
    name: 'Marvel',
    slugs: [
      'agatha-all-along', 'ant-man', 'avengers', 'black-panther', 'captain-america', 'daredevil',
      'deadpool', 'doctor-strange', 'echo', 'guardians-of-the-galaxy', 'ironheart', 'kraven', 'loki',
      'madame-web', 'moon-knight', 'ms-marvel', 'secret-invasion', 'spider-man', 'the-fantastic-four',
      'the-marvels', 'the-punisher', 'thor', 'thunderbolts', 'venom', 'visionquest', 'what-if',
      'wonder-man', 'x-men',
    ],
  },
  {
    name: 'DC',
    slugs: [
      'aquaman', 'black-adam', 'clayface', 'joker', 'lanterns', 'peacemaker', 'shazam', 'supergirl',
      'superman', 'the-batman', 'the-flash', 'the-penguin',
    ],
  },
  { name: 'The Boys', slugs: ['the-boys', 'gen-v'] },
  { name: 'Game of Thrones', slugs: ['house-of-the-dragon', 'a-knight-of-the-seven-kingdoms'] },
  { name: 'Dune', slugs: ['dune'] },
  { name: 'Godzilla', slugs: ['godzilla'] },
  { name: 'John Wick', slugs: ['john-wick', 'ballerina'] },
  { name: 'Mission: Impossible', slugs: ['mission-impossible'] },
  { name: 'Super Mario', slugs: ['the-super-mario'] },
  { name: 'Wicked', slugs: ['wicked'] },
  { name: 'Invincible', slugs: ['invincible'] },
  /* James Cameron's films only: The Last Airbender shares the word, nothing else. */
  { name: 'Avatar', slugs: ['avatar-fire-and-ash', 'avatar-the-way-of-water'] },
]

/** Closest relatives inside a big franchise, so they outrank whatever came out that month. */
const CLOSE: string[][] = [
  ['spider-man', 'venom', 'kraven', 'madame-web'],
  ['daredevil', 'the-punisher', 'echo'],
  ['deadpool', 'x-men'],
  ['the-batman', 'the-penguin', 'joker', 'clayface'],
  ['superman', 'supergirl', 'peacemaker', 'lanterns'],
  ['andor', 'rogue-one'],
  ['the-mandalorian', 'book-of-boba-fett', 'ahsoka', 'skeleton-crew'],
  ['captain-america', 'thunderbolts', 'avengers'],
  ['the-marvels', 'ms-marvel', 'secret-invasion'],
]

const LIMIT = 6

const matches = (slug: string, start: string) => slug === start || slug.startsWith(`${start}-`)
const groupOf = (slug: string, groups: string[][]) =>
  groups.findIndex((starts) => starts.some((start) => matches(slug, start)))

const FRANCHISE_SLUGS = FRANCHISES.map(({ slugs }) => slugs)

/** "The Boys (Season 4)", "The Boys Series Finale" → "The Boys". */
function showTitle(title: string): string {
  return title
    .replace(/\s*\([^)]*\)/g, '')
    .replace(/\s+(?:S\d+|Season \d+|Entire Series|Final Season|Series Finale|Halfway Meter)\s*$/i, '')
    .trim()
}

const daysApart = (a: Rating, b: Rating) =>
  Math.abs(Date.parse(a.ratedAt) - Date.parse(b.ratedAt)) / 86_400_000

/** Other seasons first, then the closest spin-offs, then the franchise titles rated nearest in time. */
export function relatedRatings(rating: Rating, model: ArchiveModel): { name: string; ratings: Rating[] } {
  const slug = slugify(rating.title)
  const show = showTitle(rating.title)
  const showSlug = slugify(show)
  const franchise = groupOf(slug, FRANCHISE_SLUGS)
  const close = groupOf(slug, CLOSE)

  const distance = (other: Rating): number | null => {
    const otherSlug = slugify(other.title)
    if (slugify(showTitle(other.title)) === showSlug) return 0
    if (franchise === -1 || groupOf(otherSlug, FRANCHISE_SLUGS) !== franchise) return null
    return close !== -1 && groupOf(otherSlug, CLOSE) === close ? 1 : 2
  }

  const ratings = model.ratings
    .flatMap((other) => {
      const tier = other.id === rating.id ? null : distance(other)
      return tier === null ? [] : [{ other, tier }]
    })
    .toSorted((a, b) => a.tier - b.tier || daysApart(a.other, rating) - daysApart(b.other, rating))
    .slice(0, LIMIT)
    .map(({ other }) => other)

  return { name: FRANCHISES[franchise]?.name ?? show, ratings }
}

/** The titles directly above and below this one in the ranking. */
export function rankNeighbours(rating: Rating, model: ArchiveModel, each = 2): Rating[] {
  const ranked = model.ratings.toSorted((a, b) => getAverage(b) - getAverage(a))
  const index = ranked.findIndex((other) => other.id === rating.id)
  const start = Math.min(Math.max(index - each, 0), Math.max(ranked.length - each * 2 - 1, 0))
  return ranked.slice(start, start + each * 2 + 1).filter((other) => other.id !== rating.id)
}
