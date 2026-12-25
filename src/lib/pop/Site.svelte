<script lang="ts">
  import Archive from '$lib/pop/Archive.svelte'
  import Footer from '$lib/pop/Footer.svelte'
  import Hero from '$lib/pop/Hero.svelte'
  import Nav from '$lib/pop/Nav.svelte'
  import Scale from '$lib/pop/Scale.svelte'
  import Shell from '$lib/pop/Shell.svelte'
  import Ticker from '$lib/pop/Ticker.svelte'
  import TopButton from '$lib/pop/TopButton.svelte'

  export let archive: Archive | undefined = undefined
</script>

<Shell>
  <Nav />
  <main>
    <slot>
      <Hero />
      <Ticker />
      <Archive bind:this={archive} />
      <Scale />
    </slot>
  </main>
  <Footer />
  <TopButton />
</Shell>
