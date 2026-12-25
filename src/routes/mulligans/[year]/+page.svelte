<script lang="ts">
  import Seo from '$lib/components/Seo.svelte'
  import MulliganPage from '$lib/pop/MulliganPage.svelte'
  import { HOSTS } from '$lib/data'
  import { mulliganCardPath } from '$lib/mulligan-years'
  import type { PageData } from './$types'

  export let data: PageData

  $: ({ year, episode, revised, swings } = data.mulliganYear)
  $: changes = swings.slice(0, 2).map(({ host, rating, from, to }) =>
    `${HOSTS.find(({ key }) => key === host)!.short} took ${rating.title} from ${from} to ${to}`)
  $: description = episode
    ? `The Midnight Boys revisited ${revised} titles in the ${year} Midnight Mulligans. ${changes.join(', and ')}. See every change and the rankings before and after.`
    : `Waiting on the ${year} Midnight Mulligans, when The Midnight Boys take back the scores they regret. ${changes.length ? `So far, ${changes.join(', and ')}.` : ''}`
</script>

<Seo
  title={`Midnight Mulligans ${year}: ${episode ? 'Every Revised Score' : 'Revised Scores So Far'} | Midnight Meter`}
  description={description.trim()}
  image={mulliganCardPath(data.mulliganYear)}
  imageAlt={`Midnight Mulligans ${year}. ${changes.join('. ')}`}
/>

<MulliganPage data={data.mulliganYear} />
