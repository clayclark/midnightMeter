<script lang="ts">
  import { onMount } from 'svelte'
  import { initializeMulligans } from '$lib/mulligans'

  /* The focus behaviour every page shares, plus the visitor's saved Mulligans
     choice. The palette and type for `.pop` live in app.css. */

  onMount(() => {
    initializeMulligans()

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
  <slot />
</div>
