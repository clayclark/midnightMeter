<script lang="ts">
  import { page } from '$app/stores'

  export let title: string
  export let description: string
  /** Site-relative path to a 1200x630 PNG. */
  export let image: string
  export let imageAlt: string
  /** Site-relative path to a square image, offered to Google for its small
      search thumbnail. Link previews keep using `image`. */
  export let thumbnail = '/midnight-meter-hosts-v1.png'
  /** Extra schema.org items for this page. */
  export let structuredData: Record<string, unknown>[] = []

  $: canonicalUrl = `${$page.url.origin}${$page.url.pathname}`
  $: imageUrl = new URL(image, $page.url).href
  $: jsonLd = [
    {
      '@type': 'WebPage',
      url: canonicalUrl,
      name: title,
      primaryImageOfPage: new URL(thumbnail, $page.url).href,
    },
    ...structuredData,
  ].map((item) => JSON.stringify({ '@context': 'https://schema.org', ...item }).replaceAll('<', '\\u003c'))
</script>

<svelte:head>
  <title>{title}</title>
  <meta name="description" content={description} />
  <link rel="canonical" href={canonicalUrl} />
  <meta property="og:type" content="website" />
  <meta property="og:site_name" content="Midnight Meter" />
  <meta property="og:url" content={canonicalUrl} />
  <meta property="og:title" content={title} />
  <meta property="og:description" content={description} />
  <meta property="og:image" content={imageUrl} />
  <meta property="og:image:width" content="1200" />
  <meta property="og:image:height" content="630" />
  <meta property="og:image:type" content="image/png" />
  <meta property="og:image:alt" content={imageAlt} />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content={title} />
  <meta name="twitter:description" content={description} />
  <meta name="twitter:image" content={imageUrl} />
  <meta name="twitter:image:alt" content={imageAlt} />
  {#each jsonLd as item}
    {@html `<script type="application/ld+json">${item}</${'script'}>`}
  {/each}
</svelte:head>
