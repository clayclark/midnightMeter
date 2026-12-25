import type { RequestHandler } from './$types'
import { MULLIGAN_BY_ID, ORIGINAL_RATINGS } from '$lib/data'
import { MULLIGAN_YEARS } from '$lib/mulligan-years'
import { ratingSlug } from '$lib/share'

/** When the pages themselves last changed in a way worth a fresh crawl. Google
    skips pages whose lastmod is older than its copy, so bump this after a
    rebuild that changes their content, not for styling. */
const PAGES_CHANGED = '2026-12-25'

const latest = (...dates: string[]) => dates.toSorted().at(-1)!

export const GET: RequestHandler = ({ url }) => {
  const ratings = ORIGINAL_RATINGS.map((rating) => {
    const revisedAt = MULLIGAN_BY_ID.get(rating.id)?.revisedAt ?? ''
    return { path: `/ratings/${ratingSlug(rating)}`, lastmod: latest(rating.ratedAt, revisedAt, PAGES_CHANGED) }
  })
  const newest = latest(...ratings.map((r) => r.lastmod))
  const mulliganYears = MULLIGAN_YEARS.map(({ year, updatedAt }) => ({ path: `/mulligans/${year}`, lastmod: latest(updatedAt, PAGES_CHANGED) }))
  const urls = [{ path: '/', lastmod: newest }, { path: '/head-to-head', lastmod: newest }, ...mulliganYears, ...ratings]
  const body = urls
    .map(({ path, lastmod }) => `  <url><loc>${url.origin}${path}</loc><lastmod>${lastmod}</lastmod></url>`)
    .join('\n')
  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${body}
</urlset>
`,
    { headers: { 'content-type': 'application/xml; charset=utf-8' } },
  )
}
