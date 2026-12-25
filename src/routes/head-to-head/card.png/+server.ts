import { headToHeadCardSvg } from '$lib/head-to-head-card'
import { pngResponse, renderCard } from '$lib/server/rating-card'

export const prerender = true

export const GET = async () => pngResponse(await renderCard(headToHeadCardSvg))
