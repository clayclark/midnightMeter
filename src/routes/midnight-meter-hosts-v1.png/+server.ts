import { thumbnailSvg } from '$lib/home-card'
import { pngResponse, renderCard } from '$lib/server/rating-card'

export const prerender = true

export const GET = async () => pngResponse(await renderCard((assets) => thumbnailSvg(assets)))
