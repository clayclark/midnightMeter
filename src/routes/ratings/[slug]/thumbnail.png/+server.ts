import { error } from '@sveltejs/kit'
import { ORIGINAL_RATINGS } from '$lib/data'
import { thumbnailSvg } from '$lib/home-card'
import { pngResponse, renderCard } from '$lib/server/rating-card'
import { getRatingBySlug, ratingForView, ratingSlug } from '$lib/share'
import type { RequestHandler } from './$types'

export const prerender = true
export const entries = () => ORIGINAL_RATINGS.map((rating) => ({ slug: ratingSlug(rating) }))

export const GET: RequestHandler = async ({ params }) => {
  const rating = getRatingBySlug(params.slug)
  if (!rating) error(404, 'Rating not found')
  const { scores } = ratingForView(rating, true)
  return pngResponse(await renderCard((assets) => thumbnailSvg(assets, scores)))
}
