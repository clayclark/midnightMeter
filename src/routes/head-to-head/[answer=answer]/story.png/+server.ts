import { ANSWERS } from '$lib/head-to-head'
import { answerStorySvg } from '$lib/head-to-head-card'
import { pngResponse, renderCard } from '$lib/server/rating-card'
import type { RequestHandler } from './$types'

export const prerender = true
export const entries = () => ANSWERS.map((answer) => ({ answer }))

export const GET: RequestHandler = async ({ params }) =>
  pngResponse(await renderCard((assets) => answerStorySvg(params.answer, false, assets)))
