import { HOSTS, MAX_SCORE } from '$lib/data'
import {
  ARCHIVE_SPAN, MULLIGAN_HEAD_TO_HEAD, QUESTIONS, SCORE_FLOOR, hasMulliganCard, headToHead, pairName,
  type AnswerKey, type HeadToHead, type Host,
} from '$lib/head-to-head'
import { COLORS, displayText, extruded, titleLayout, type AvatarData } from '$lib/share-card'
import type { Font } from 'opentype.js'

export interface CardAssets { avatars: AvatarData; font: Font; utilityFont: Font }

const CREAM = '#fff3d6'
const INK = '#101418'
const YELLOW = '#ffd400'
const MUTED = '#a7a49b'

const W = 1080
const H = 1920
const LEFT = 96
const RIGHT = W - 96

function frame(width: number, height: number, content: string): string {
  const [x, y] = [width / 2, height * 0.22]
  const rays = Array.from({ length: 16 }, (_, index) => {
    const angle = (index / 16) * Math.PI * 2 + 0.12
    return `M${x} ${y} ${(x + Math.cos(angle) * 2200).toFixed(0)} ${(y + Math.sin(angle) * 2200).toFixed(0)}`
  }).join('')
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
    <defs>
      <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#22b8ae"/><stop offset="1" stop-color="#08716f"/></linearGradient>
      <pattern id="dots" width="22" height="22" patternUnits="userSpaceOnUse"><circle cx="4" cy="4" r="2.4" fill="${INK}" opacity=".13"/></pattern>
      <clipPath id="avatar"><circle r="1"/></clipPath>
    </defs>
    <rect width="${width}" height="${height}" fill="url(#bg)"/>
    <rect width="${width}" height="${height}" fill="url(#dots)"/>
    <path d="${rays}" stroke="${CREAM}" stroke-width="30" opacity=".1"/>
    ${content}
  </svg>`
}

function avatar(host: Host, x: number, y: number, r: number, { avatars, utilityFont }: CardAssets): string {
  const image = avatars[host.key]
  return `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)})">
    <circle r="${r}" fill="${CREAM}" stroke="${COLORS[host.key]}" stroke-width="${Math.max(5, r / 7)}"/>
    ${image
      ? `<g transform="scale(${r - 3})" clip-path="url(#avatar)"><image x="-1" y="-1" width="2" height="2" href="${image}" preserveAspectRatio="xMidYMid slice"/></g>`
      : displayText(host.initial, { x: 0, y: r * 0.36, size: r, fill: INK, anchor: 'middle' }, utilityFont)}
  </g>`
}

/** Largest size at or below `size` that fits the text on one line. */
function fit(text: string, size: number, maxWidth: number, font: Font): number {
  const width = font.getAdvanceWidth(text, size)
  return width > maxWidth ? size * (maxWidth / width) : size
}

const bar = (x: number, y: number, width: number, height: number, fill: string, opacity = 1) =>
  `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${Math.max(0, width).toFixed(1)}" height="${height}" rx="6" fill="${fill}" opacity="${opacity}"/>`

type Draw = (data: HeadToHead, top: number, height: number, assets: CardAssets) => string

const drawAgree: Draw = ({ pairs }, top, height, assets) => {
  const { font, utilityFont } = assets
  const row = height / pairs.length
  const widest = pairs[pairs.length - 1].gap
  const r = 34
  const start = LEFT + r * 2 + 6
  const room = RIGHT - 130 - r * 2 - 6 - start
  return pairs.map((pair, index) => {
    const y = top + index * row
    const mid = y + row * 0.68
    const width = (pair.gap / widest) * room
    return `${displayText(pairName(pair).toUpperCase(), { x: LEFT, y: y + row * 0.32, size: 38, fill: CREAM }, font)}
      ${displayText(`SAME SCORE ON ${pair.same} OF ${pair.count}`, { x: RIGHT, y: y + row * 0.31, size: 27, fill: MUTED, anchor: 'end' }, utilityFont)}
      ${bar(start - 8, mid - 9, width / 2 + 8, 18, COLORS[pair.a.key])}
      ${bar(start + width / 2, mid - 9, width / 2 + 8, 18, COLORS[pair.b.key])}
      ${avatar(pair.a, start - r - 6, mid, r, assets)}
      ${avatar(pair.b, start + width + r + 6, mid, r, assets)}
      ${displayText(pair.gap.toFixed(1), { x: RIGHT, y: mid + 20, size: 54, fill: CREAM, anchor: 'end' }, font)}`
  }).join('')
}

const drawOutlier: Draw = ({ outliers }, top, height, assets) => {
  const { font, utilityFont } = assets
  const rows = [...outliers.hosts, null]
  const row = height / rows.length
  const most = Math.max(outliers.none, ...outliers.hosts.map(({ count }) => count))
  const start = LEFT + 136
  const room = RIGHT - 110 - start
  return rows.map((entry, index) => {
    const mid = top + (index + 0.5) * row
    const count = entry ? entry.count : outliers.none
    const width = (count / most) * room
    return `${entry ? avatar(entry.host, LEFT + 48, mid, 48, assets) : ''}
      ${displayText(entry ? entry.host.short.toUpperCase() : 'NO OUTLIER', { x: start, y: mid - 14, size: 38, fill: CREAM }, font)}
      ${displayText(entry ? `LOWER ${entry.below} · HIGHER ${entry.count - entry.below}` : 'TIED OR ALL THE SAME', { x: RIGHT - 110, y: mid - 15, size: 26, fill: MUTED, anchor: 'end' }, utilityFont)}
      ${bar(start, mid + 6, width, 26, entry ? COLORS[entry.host.key] : '#727b85')}
      ${displayText(count, { x: RIGHT, y: mid + 34, size: 64, fill: CREAM, anchor: 'end' }, font)}`
  }).join('')
}

const drawDisagreements: Draw = ({ disagreements }, top, height, assets) => {
  const { font, utilityFont } = assets
  const row = height / disagreements.length
  const r = 32
  const at = (score: number) => LEFT + r + 6
    + ((score - SCORE_FLOOR) / (MAX_SCORE - SCORE_FLOOR)) * (RIGHT - LEFT - r * 2 - 12)
  return disagreements.map(({ a, b, biggest, biggestTitles }, index) => {
    const y = top + index * row
    const mid = y + row * 0.7
    const [title] = biggestTitles
    const more = biggestTitles.length > 1 ? ` + ${biggestTitles.length - 1} MORE` : ''
    const [low, high] = [{ host: a, score: title.scores[a.key]! }, { host: b, score: title.scores[b.key]! }]
      .toSorted((x, z) => x.score - z.score)
    const detail = `${title.title.toUpperCase()}${more} · ${biggest} APART`
    const label = (score: number, x: number, side: -1 | 1) => {
      const room = side < 0 ? x - r - 60 > LEFT : x + r + 60 < RIGHT
      const direction = room ? side : -side
      return displayText(score, {
        x: x + direction * (r + 16), y: mid + 14, size: 40, fill: CREAM, anchor: direction < 0 ? 'end' : 'start', stroke: '#151a1f', strokeWidth: 12,
      }, font)
    }
    return `${displayText(`${a.short} & ${b.short}`.toUpperCase(), { x: LEFT, y: y + row * 0.3, size: 38, fill: CREAM }, font)}
      ${displayText(detail, { x: RIGHT, y: y + row * 0.29, size: fit(detail, 29, 600, utilityFont), fill: YELLOW, anchor: 'end' }, utilityFont)}
      ${bar(LEFT, mid - 3, RIGHT - LEFT, 6, '#ffffff', 0.14)}
      ${bar(at(low.score), mid - 7, at(high.score) - at(low.score), 14, CREAM, 0.6)}
      ${avatar(low.host, at(low.score), mid, r, assets)}
      ${avatar(high.host, at(high.score), mid, r, assets)}
      ${label(low.score, at(low.score), -1)}
      ${label(high.score, at(high.score), 1)}`
  }).join('')
}

const drawTakebacks: Draw = ({ takebacks }, top, height, assets) => {
  const { font, utilityFont } = assets
  const row = height / takebacks.length
  const start = LEFT + 136
  const room = RIGHT - 110 - start
  return takebacks.map(({ host, count, lowered, raised, scored }, index) => {
    const mid = top + (index + 0.5) * row
    const unit = room / (takebacks[0].count || 1)
    return `${avatar(host, LEFT + 48, mid, 48, assets)}
      ${displayText(host.short.toUpperCase(), { x: start, y: mid - 24, size: 40, fill: CREAM }, font)}
      ${displayText(`OF ${scored} SCORES`, { x: RIGHT - 110, y: mid - 25, size: 26, fill: MUTED, anchor: 'end' }, utilityFont)}
      ${bar(start, mid - 4, lowered * unit - 4, 26, COLORS[host.key])}
      ${bar(start + lowered * unit, mid - 4, raised * unit, 26, COLORS[host.key], 0.4)}
      ${displayText(`${lowered} DOWN`, { x: start, y: mid + 60, size: 28, fill: CREAM }, utilityFont)}
      ${displayText(`${raised} UP`, { x: start + 150, y: mid + 60, size: 28, fill: MUTED }, utilityFont)}
      ${displayText(count, { x: RIGHT, y: mid + 24, size: 72, fill: CREAM, anchor: 'end' }, font)}`
  }).join('')
}

const drawTrend: Draw = ({ trend }, top, height, assets) => {
  const { font, utilityFont } = assets
  const cellW = (RIGHT - LEFT - 48) / 2
  const cellH = height / 2
  return trend.hosts.map(({ host, years }, index) => {
    const left = LEFT + (index % 2) * (cellW + 48)
    const y0 = top + Math.floor(index / 2) * cellH
    const plotTop = y0 + 150
    const plotH = cellH - 260
    const x = (i: number) => left + 26 + (i / Math.max(1, years.length - 1)) * (cellW - 52)
    const y = (value: number) => plotTop + (1 - (value - 1) / (MAX_SCORE - 1)) * plotH
    return `${avatar(host, left + 36, y0 + 60, 36, assets)}
      ${displayText(host.short.toUpperCase(), { x: left + 90, y: y0 + 76, size: 42, fill: CREAM }, font)}
      ${[1, MAX_SCORE].map((tick) => `<path d="M${left} ${y(tick)}H${left + cellW}" stroke="#fff" stroke-opacity=".16" stroke-width="2"/>
        ${displayText(tick, { x: left + cellW, y: y(tick) - 8, size: 20, fill: MUTED, anchor: 'end' }, utilityFont)}`).join('')}
      <path d="${years.map(({ average }, i) => `${i ? 'L' : 'M'}${x(i)} ${y(average)}`).join('')}" fill="none" stroke="${COLORS[host.key]}" stroke-width="6" stroke-linejoin="round"/>
      ${years.map(({ year, average, count }, i) => `<circle cx="${x(i)}" cy="${y(average)}" r="11" fill="${COLORS[host.key]}" stroke="#151a1f" stroke-width="4"/>
        ${displayText(average.toFixed(1), { x: x(i), y: y(average) - 24, size: 32, fill: CREAM, anchor: 'middle' }, utilityFont)}
        ${displayText(`'${String(year).slice(2)}`, { x: x(i), y: plotTop + plotH + 38, size: 27, fill: CREAM, anchor: 'middle' }, utilityFont)}
        ${displayText(count, { x: x(i), y: plotTop + plotH + 68, size: 23, fill: MUTED, anchor: 'middle' }, utilityFont)}`).join('')}`
  }).join('')
}

const DRAW: Record<AnswerKey, Draw> = {
  agree: drawAgree,
  outlier: drawOutlier,
  disagreements: drawDisagreements,
  takebacks: drawTakebacks,
  trend: drawTrend,
}

const CAPTION: Record<AnswerKey, string> = {
  agree: 'AVERAGE POINTS APART, TITLES BOTH HOSTS SCORED',
  outlier: 'TIMES FURTHEST FROM THE OTHER THREE',
  disagreements: 'WIDEST GAP ON A SINGLE TITLE',
  takebacks: 'SCORES REVISED AT MULLIGANS',
  trend: 'AVERAGE SCORE BY YEAR, WITH TITLES SCORED',
}

export function answerStorySvg(answer: AnswerKey, mulligans: boolean, assets: CardAssets): string {
  const { font, utilityFont } = assets
  const data = headToHead(mulligans)
  const { lines, size } = titleLayout(data.copy[answer].headline, {
    font, sizes: [120, 108, 96, 84, 74, 64], maxWidth: W - 128, maxLines: 2,
  })
  const headlineTop = 420 + size
  const panelTop = headlineTop + (lines.length - 1) * (size + 12) + 56
  const panelBottom = H - 130
  const scoreSet = !hasMulliganCard(answer) ? '' : mulligans ? ' · MULLIGANS APPLIED' : ' · ORIGINAL SCORES'

  return frame(W, H, `
    <g transform="translate(355 118) skewY(-4)">
      ${extruded('THE', { x: 16, y: 0, size: 44, fill: CREAM, depth: 5, font })}
      ${extruded('MIDNIGHT', { y: 68, size: 82, fill: CREAM, depth: 5, font })}
      ${extruded('METER', { x: 76, y: 132, size: 69, fill: YELLOW, depth: 5, under: '#e6007e', font })}
    </g>
    ${displayText(QUESTIONS[answer].toUpperCase(), { x: 66, y: 390, size: fit(QUESTIONS[answer].toUpperCase(), 46, W - 132, utilityFont), fill: INK }, utilityFont)}
    ${lines.map((line, index) => displayText(line, { x: 64, y: headlineTop + index * (size + 12), size, fill: CREAM, stroke: INK, strokeWidth: 10 }, font)).join('')}
    <rect x="42" y="${panelTop}" width="996" height="${panelBottom - panelTop}" rx="16" fill="#151a1f" stroke="${INK}" stroke-width="7"/>
    ${displayText(CAPTION[answer], { x: LEFT, y: panelTop + 62, size: 28, fill: YELLOW }, utilityFont)}
    ${DRAW[answer](data, panelTop + 84, panelBottom - panelTop - 110, assets)}
    ${displayText(`${ARCHIVE_SPAN.toUpperCase()}${scoreSet}`, { x: W / 2, y: H - 62, size: 32, fill: CREAM, anchor: 'middle' }, utilityFont)}
  `)
}

/** 1200x630 link preview: the four hosts and how often each is the odd one out. */
export function headToHeadCardSvg(assets: CardAssets): string {
  const { font, utilityFont } = assets
  const { outliers } = MULLIGAN_HEAD_TO_HEAD
  const width = 262
  return frame(1200, 630, `
    <g transform="translate(1152 62) skewY(-4)">
      ${extruded('THE', { y: 0, size: 26, fill: CREAM, depth: 4, anchor: 'end', font })}
      ${extruded('MIDNIGHT', { y: 42, size: 50, fill: CREAM, depth: 4, anchor: 'end', font })}
      ${extruded('METER', { y: 80, size: 42, fill: YELLOW, depth: 4, under: '#e6007e', anchor: 'end', font })}
    </g>
    ${displayText('HEAD TO HEAD', { x: 48, y: 138, size: 104, fill: CREAM, stroke: INK, strokeWidth: 10 }, font)}
    ${displayText("WHO AGREES, WHO TAKES IT BACK, AND WHO'S THE ODD ONE OUT", { x: 52, y: 196, size: 32, fill: INK }, utilityFont)}
    ${HOSTS.map((host, index) => {
      const x = 48 + index * (width + 19)
      const count = outliers.hosts.find((entry) => entry.host.key === host.key)!.count
      return `<rect x="${x}" y="228" width="${width}" height="354" rx="12" fill="#151a1f" stroke="${INK}" stroke-width="5"/>
        ${avatar(host, x + width / 2, 314, 62, assets)}
        ${displayText(host.short.toUpperCase(), { x: x + width / 2, y: 428, size: 38, fill: COLORS[host.key], anchor: 'middle' }, font)}
        ${displayText(count, { x: x + width / 2, y: 512, size: 78, fill: CREAM, anchor: 'middle' }, font)}
        ${displayText('TIMES ODD ONE OUT', { x: x + width / 2, y: 556, size: 25, fill: MUTED, anchor: 'middle' }, utilityFont)}`
    }).join('')}
  `)
}
