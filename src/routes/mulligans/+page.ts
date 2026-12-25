import { redirect } from '@sveltejs/kit'
import { MULLIGAN_YEARS } from '$lib/mulligan-years'
import type { PageLoad } from './$types'

export const load: PageLoad = () => redirect(307, `/mulligans/${MULLIGAN_YEARS[0].year}`)
