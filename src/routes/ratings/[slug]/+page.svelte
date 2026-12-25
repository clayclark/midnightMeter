<script lang="ts">
  import { page } from '$app/stores'
  import Seo from '$lib/components/Seo.svelte'
  import { HOSTS, formatDate, getAverage } from '$lib/data'
  import RatingPage from '$lib/pop/RatingPage.svelte'
  import Shell from '$lib/pop/Shell.svelte'
  import { hasMulligan, ratingCardPath, ratingForView, ratingPath, ratingThumbnailPath } from '$lib/share'
  import type { PageData } from './$types'

  export let data: PageData

  /* Mulligans are the site's default view, so the preview matches what a
     first-time visitor sees when the page opens. */
  $: rating = data.rating
  $: shown = ratingForView(rating, true)
  $: scores = HOSTS.flatMap(({ key, short }) => {
    const score = shown.scores[key]
    return score === null ? [] : [`${short} ${score}`]
  })
  $: description = `How The Midnight Boys rated ${rating.title} on ${formatDate(rating.ratedAt)}: ${scores.join(', ')}. Average ${getAverage(shown).toFixed(2)}${hasMulligan(rating) ? ', after year-end Mulligans' : ''}.`

  /* Breadcrumbs only. Review and AggregateRating would claim this site wrote or
     collected these reviews; it transcribes scores the hosts gave on a podcast,
     and some of them sit below the bottom of the scale. */
  $: breadcrumbs = {
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Midnight Meter', item: `${$page.url.origin}/` },
      { '@type': 'ListItem', position: 2, name: rating.title, item: `${$page.url.origin}${ratingPath(rating)}` },
    ],
  }
</script>

<Seo
  title={`${rating.title}: Midnight Boys Ratings | Midnight Meter`}
  {description}
  image={ratingCardPath(rating, true)}
  imageAlt={`Midnight Meter rating card for ${rating.title}`}
  thumbnail={ratingThumbnailPath(rating)}
  structuredData={[breadcrumbs]}
/>

<Shell>
  <!-- keyed so moving between related ratings starts each page fresh -->
  {#key rating.id}<RatingPage {rating} />{/key}
</Shell>
