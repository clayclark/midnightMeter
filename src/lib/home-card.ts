import { HOSTS } from '$lib/data'
import { COLORS, displayText, extruded, type AvatarData } from '$lib/share-card'
import type { CoreScores } from '$lib/types'
import type { Font } from 'opentype.js'

type Assets = { avatars: AvatarData; font: Font; utilityFont: Font }

const INK = '#101418'
const CREAM = '#fff3d6'

/** Burst from the middle, drawn past every edge. */
const rays = (x: number, y: number) => Array.from({ length: 16 }, (_, index) => {
  const angle = ((index * 22.5 + 9) * Math.PI) / 180
  return `M${x} ${y}L${Math.round(x + Math.cos(angle) * 900)} ${Math.round(y + Math.sin(angle) * 900)}`
}).join('')

/**
 * The homepage's 1200x630 link preview. Google and some chat apps crop this to
 * a square, so everything that matters sits inside the middle 630px.
 */
export function homeCardSvg({ avatars, font }: Assets): string {
  const portraits = HOSTS.map(({ key, short }, index) => {
    const x = 600 + (index - 1.5) * 152
    return `<circle cx="${x}" cy="500" r="67" fill="${COLORS[key]}" stroke="${INK}" stroke-width="8"/>
      <clipPath id="${key}"><circle cx="${x}" cy="500" r="58"/></clipPath>
      <image x="${x - 58}" y="442" width="116" height="116" href="${avatars[key]}" clip-path="url(#${key})"/>
      ${displayText(short.toUpperCase(), { x, y: 608, size: 28, fill: CREAM, anchor: 'middle' }, font)}`
  }).join('')

  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
    <defs>
      <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#21b8ae"/><stop offset="1" stop-color="#08716f"/></linearGradient>
      <pattern id="dots" width="18" height="18" patternUnits="userSpaceOnUse"><circle cx="3" cy="3" r="2" fill="${INK}" opacity=".12"/></pattern>
    </defs>
    <rect width="1200" height="630" fill="url(#bg)"/>
    <rect width="1200" height="630" fill="url(#dots)"/>
    <path d="${rays(600, 270)}" stroke="${CREAM}" stroke-width="25" opacity=".16"/>
    <path d="M0 0h1200v70H0z" fill="${INK}"/>
    <rect x="440" y="16" width="56" height="39" rx="6" fill="#ffd400" transform="rotate(-4 468 36)"/>
    ${displayText('MM', { x: 468, y: 46, size: 26, fill: INK, anchor: 'middle' }, font)}
    ${displayText('THE MIDNIGHT BOYS', { x: 514, y: 48, size: 34, fill: CREAM }, font)}
    <g transform="translate(600 0) skewY(-4)">
      ${extruded('THE', { x: -232, y: 132, size: 56, fill: CREAM, depth: 5, font })}
      ${extruded('MIDNIGHT', { x: 0, y: 282, size: 154, fill: CREAM, depth: 6, anchor: 'middle', font })}
      ${extruded('METER', { x: 246, y: 398, size: 124, fill: '#ffd400', depth: 6, under: '#e6007e', anchor: 'end', font })}
    </g>
    ${portraits}
  </svg>`
}

/**
 * Square image offered to Google for search results, where it is shown about
 * 75px wide: four portraits, plus each host's score on a rating page.
 */
export function thumbnailSvg({ avatars, font }: Assets, scores?: CoreScores): string {
  const panels = HOSTS.map(({ key }, index) => {
    const score = scores?.[key]
    const label = String(score ?? '—')
    /* Two characters (10, 11, -1) need a wider plate. */
    const left = label.length > 1 ? 232 : 300
    return `<g transform="translate(${24 + (index % 2) * 588} ${24 + Math.floor(index / 2) * 588})">
      <rect width="564" height="564" fill="${COLORS[key]}"/>
      <image x="20" y="20" width="524" height="524" href="${avatars[key]}"${scores && score === null ? ' opacity=".35"' : ''}/>
      ${scores ? `<path d="M${left + 30} 310H564V564H${left}Z" fill="${INK}"/>
        ${displayText(label, { x: (left + 580) / 2, y: 535, size: 230, fill: COLORS[key], anchor: 'middle' }, font)}` : ''}
    </g>`
  }).join('')

  return `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="600" viewBox="0 0 1200 1200">
    <rect width="1200" height="1200" fill="${INK}"/>${panels}
  </svg>`
}
