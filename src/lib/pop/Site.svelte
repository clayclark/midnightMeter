<script lang="ts">
  import { onMount } from 'svelte'
  import Archive from '$lib/pop/Archive.svelte'
  import Footer from '$lib/pop/Footer.svelte'
  import Hero from '$lib/pop/Hero.svelte'
  import Nav from '$lib/pop/Nav.svelte'
  import Scale from '$lib/pop/Scale.svelte'
  import Ticker from '$lib/pop/Ticker.svelte'
  import TopButton from '$lib/pop/TopButton.svelte'
  import { initializeMulligans } from '$lib/mulligans'

  export let initialOpenId: string | null = null
  export let initialMulligans: boolean | undefined = undefined

  onMount(() => {
    initializeMulligans(initialMulligans)

    const root = document.documentElement
    const usePointerFocus = () => { root.dataset.inputModality = 'pointer' }
    const useKeyboardFocus = (event: KeyboardEvent) => {
      const typing = event.target instanceof HTMLElement
        && event.target.matches('input, textarea, select, [contenteditable="true"]')
      if (event.key === 'Tab' || (event.key === '/' && !typing)) {
        root.dataset.inputModality = 'keyboard'
      }
    }

    window.addEventListener('pointerdown', usePointerFocus, true)
    window.addEventListener('keydown', useKeyboardFocus, true)

    return () => {
      window.removeEventListener('pointerdown', usePointerFocus, true)
      window.removeEventListener('keydown', useKeyboardFocus, true)
      delete root.dataset.inputModality
    }
  })
</script>

<div class="pop">
  <Nav />
  <main>
    <Hero />
    <Ticker />
    <Archive {initialOpenId} />
    <Scale />
  </main>
  <Footer />
  <TopButton />
</div>
