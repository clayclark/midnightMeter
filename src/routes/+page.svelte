<script lang="ts">
  import { page } from '$app/stores'
  import Seo from '$lib/components/Seo.svelte'
  import type Archive from '$lib/pop/Archive.svelte'
  import Site from '$lib/pop/Site.svelte'
  import type { ArchiveView } from '$lib/types'
  import type { Snapshot } from './$types'

  let archive: Archive | undefined

  /* Google's strongest signal for the name above a search result. Without it a
     vercel.app address can be labelled "Vercel". It is read from the homepage
     only, and the bare hostname is the fallback Google asks for. */
  $: website = {
    '@type': 'WebSite',
    name: 'Midnight Meter',
    alternateName: ['The Midnight Meter', $page.url.hostname],
    url: `${$page.url.origin}/`,
  }

  export const snapshot: Snapshot<ArchiveView | undefined> = {
    capture: () => archive?.capture(),
    restore: (view) => { if (view) archive?.restore(view) },
  }
</script>

<!-- Versioned image filename: X, Messages, Slack, and Discord cache image
     URLs far longer than the page that references them. -->
<Seo
  title="Midnight Meter: Every Midnight Boys Movie and TV Rating"
  description="Every movie and TV rating from Van Lathan, Charles Holmes, Jomi Adeniran and Steve Ahlman on The Midnight Boys podcast, including year-end Mulligans."
  image="/midnight-meter-social-v3.png"
  imageAlt="The Midnight Meter with Van, Charles, Jomi, and Steve"
  structuredData={[website]}
/>

<Site bind:archive />
