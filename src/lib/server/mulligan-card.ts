import { Resvg } from '@resvg/resvg-js'
import { HOSTS } from '$lib/data'
import type { MulliganYear } from '$lib/mulligan-years'
import { antonFont, avatarData, barlowFont, loadFont, renderOptions } from '$lib/server/rating-card'
import { COLORS, displayText, logotype, titleLayout } from '$lib/share-card'

/** 1200x630 link preview: the year and its three biggest swings. */
export async function renderMulliganCard({ year, episode, revised, swings }: MulliganYear): Promise<Uint8Array> {
  const [avatars, font, utilityFont] = await Promise.all([
    avatarData(), loadFont(antonFont), loadFont(barlowFont),
  ])
  const shown = swings.slice(0, 3)
  const summary = episode
    ? `${revised} TITLES REVISITED. THE BIGGEST SWINGS:`
    : `WAITING ON THE YEAR-END EPISODE.${shown.length ? ' REVISED SO FAR:' : ''}`

  const rows = shown.map(({ host: key, rating, from, to }, index) => {
    const host = HOSTS.find((entry) => entry.key === key)!
    const color = COLORS[key]
    const { lines, size } = titleLayout(rating.title, {
      font, sizes: [40, 36, 32, 28, 25], maxWidth: 630, maxLines: 1,
    })
    return `<g transform="translate(0 ${274 + index * 112})">
      <rect x="40" width="1120" height="98" rx="8" fill="#151a1f" stroke="#101418" stroke-width="5"/>
      <clipPath id="face-${index}"><circle cx="98" cy="49" r="35"/></clipPath>
      <circle cx="98" cy="49" r="38" fill="#fff3d6" stroke="${color}" stroke-width="6"/>
      <image x="63" y="14" width="70" height="70" href="${avatars[key]}" clip-path="url(#face-${index})"/>
      ${displayText(host.short.toUpperCase(), { x: 160, y: 61, size: 32, fill: color }, font)}
      ${displayText(lines[0], { x: 290, y: 49 + size * 0.36, size, fill: '#fff3d6' }, font)}
      ${displayText(from, { x: 985, y: 68, size: 50, fill: '#a9a598', anchor: 'middle' }, font)}
      <path d="M1022 49h28M1040 38l12 11-12 11" fill="none" stroke="#ffd400" stroke-width="6"/>
      ${displayText(to, { x: 1100, y: 74, size: 66, fill: color, anchor: 'middle' }, font)}
    </g>`
  })

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
    <defs>
      <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#22b8ae"/><stop offset="1" stop-color="#08716f"/></linearGradient>
      <pattern id="dots" width="18" height="18" patternUnits="userSpaceOnUse"><circle cx="3" cy="3" r="2" fill="#101418" opacity=".13"/></pattern>
    </defs>
    <rect width="1200" height="630" fill="url(#bg)"/>
    <rect width="1200" height="630" fill="url(#dots)"/>
    <g stroke="#fff3d6" stroke-width="22" opacity=".12"><path d="M650 230 0 18M650 230 194 0M650 230 465 0M650 230 730 0M650 230 1018 0M650 230 1200 70M650 230 1200 290M650 230 1200 530M650 230 970 630M650 230 703 630M650 230 410 630M650 230 100 630M650 230 0 476M650 230 0 240"/></g>
    ${logotype(font)}
    ${displayText('MIDNIGHT MULLIGANS', { x: 44, y: 98, size: 70, fill: '#fff3d6', stroke: '#101418', strokeWidth: 9 }, font)}
    ${displayText(year, { x: 44, y: 192, size: 92, fill: '#ffd400', stroke: '#101418', strokeWidth: 10 }, font)}
    ${displayText(summary, { x: 46, y: 244, size: 28, fill: '#101418' }, utilityFont)}
    ${rows.join('')}
  </svg>`
  return new Resvg(svg, renderOptions).render().asPng()
}
