import { error } from '@sveltejs/kit'
import { MULLIGAN_YEARS, getMulliganYear } from '$lib/mulligan-years'
import { renderMulliganCard } from '$lib/server/mulligan-card'
import type { RequestHandler } from './$types'

export const prerender = true
export const entries = () => MULLIGAN_YEARS.map(({ year }) => ({ year: String(year) }))

export const GET: RequestHandler = async ({ params }) => {
  const mulliganYear = getMulliganYear(params.year)
  if (!mulliganYear) error(404, 'No Mulligans for that year')
  const png = await renderMulliganCard(mulliganYear)
  return new Response(new Uint8Array(png), {
    headers: { 'content-type': 'image/png', 'cache-control': 'public, max-age=31536000, immutable' },
  })
}
