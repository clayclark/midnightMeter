<script lang="ts">
  import Seo from '$lib/components/Seo.svelte'
  import HeadToHead from '$lib/pop/HeadToHead.svelte'
  import Site from '$lib/pop/Site.svelte'
  import { HEAD_TO_HEAD_CARD } from '$lib/head-to-head'
</script>

<Seo
  title="Head to Head: Which Midnight Boys Hosts Agree Most? | Midnight Meter"
  description="Van, Charles, Jomi and Steve compared on every movie and show they've scored: who agrees, who's the outlier, their biggest fights and who takes scores back."
  image={HEAD_TO_HEAD_CARD}
  imageAlt="Midnight Meter Head to Head: how often Van, Charles, Jomi and Steve are each the odd one out"
/>

<Site><HeadToHead /></Site>
