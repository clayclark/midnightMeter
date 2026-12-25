import { error } from '@sveltejs/kit'
import { getMulliganYear } from '$lib/mulligan-years'
import type { PageLoad } from './$types'

export const load: PageLoad = ({ params }) => {
  const mulliganYear = getMulliganYear(params.year)
  if (!mulliganYear) error(404, 'No Mulligans for that year')
  return { mulliganYear }
}
