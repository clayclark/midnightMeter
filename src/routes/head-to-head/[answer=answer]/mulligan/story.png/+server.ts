import { error } from '@sveltejs/kit'
import { ANSWERS, hasMulliganCard } from '$lib/head-to-head'
import { answerStorySvg } from '$lib/head-to-head-card'
import { pngResponse, renderCard } from '$lib/server/rating-card'
import type { RequestHandler } from './$types'

export const prerender = true
export const entries = () => ANSWERS.filter(hasMulliganCard).map((answer) => ({ answer }))

export const GET: RequestHandler = async ({ params }) => {
  if (!hasMulliganCard(params.answer)) error(404, 'Card not found')
  return pngResponse(await renderCard((assets) => answerStorySvg(params.answer, true, assets)))
}
