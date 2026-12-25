<script lang="ts">
  import { mulligansEnabled } from '$lib/mulligans'
</script>

<!-- The same control as the one over the homepage's host cards. -->
<div class="scoreset">
  <span class="scoreset__label">Mulligans</span>
  <button
    type="button"
    class="switch"
    class:on={$mulligansEnabled}
    role="switch"
    aria-checked={$mulligansEnabled}
    aria-label="Use revised Midnight Mulligans scores"
    on:click={() => mulligansEnabled.set(!$mulligansEnabled)}
  >
    <span class="switch__thumb" aria-hidden="true"></span>
    <span class="switch__word">Off</span>
    <span class="switch__word">On</span>
  </button>
</div>

<style>
  /* Its own dark strip rather than sitting straight on the hero: the teal
     runs light-to-dark under it, so ink text here measures anywhere from
     5.9:1 down to 3.1:1 depending on where the gradient happens to be. */
  .scoreset {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 0.3rem 0.6rem;
    /* hugs its content: full width made it read as an empty fourth card
       stacked on the host cards below */
    width: fit-content;
    max-width: 100%;
    /* the logotype is centred at every width, so the switch centres with it */
    margin-inline: auto;
    padding: 0.3rem 0.5rem 0.3rem 0.65rem;
    /* hard keyline and offset shadow, like every other card on the page —
       a rounded pill reads as a generic web control here */
    border: 3px solid var(--ink);
    border-radius: 6px;
    background: var(--ink);
    box-shadow: 4px 4px 0 rgb(16 20 24 / 0.35);
    font-family: var(--font-ui);
  }

  .scoreset__label {
    font-size: 0.7rem;
    font-weight: 800;
    letter-spacing: 0.2em;
    text-transform: uppercase;
    color: var(--yellow);
  }

  /* A physical two-position switch: the yellow block slides between the words
     and lights up like the meter's own fill when it lands on ON. */
  .switch {
    position: relative;
    display: grid;
    grid-template-columns: repeat(2, 1fr);
    align-items: center;
    isolation: isolate;
    padding: 3px;
    border: 2px solid color-mix(in srgb, var(--cream) 26%, transparent);
    border-radius: 5px;
    background: rgb(0 0 0 / 0.35);
  }

  .switch__thumb {
    position: absolute;
    inset: 3px 50% 3px 3px;
    z-index: -1;
    border-radius: 3px;
    background: color-mix(in srgb, var(--cream) 34%, transparent);
    transition:
      translate 340ms cubic-bezier(0.34, 1.56, 0.4, 1),
      background 240ms ease,
      box-shadow 240ms ease;
  }

  .switch.on .switch__thumb {
    translate: 100% 0;
    background: var(--yellow);
    box-shadow: 0 0 14px rgb(255 212 0 / 0.65);
  }

  .switch__word {
    padding: 0.34rem 0.85rem;
    font-family: var(--font-ui);
    font-size: 0.76rem;
    font-weight: 800;
    letter-spacing: 0.14em;
    text-transform: uppercase;
    text-align: center;
    color: color-mix(in srgb, var(--cream) 68%, transparent);
    transition: color 240ms ease;
  }

  /* whichever word the thumb is under reads as ink on the block */
  .switch:not(.on) .switch__word:first-of-type,
  .switch.on .switch__word:last-of-type { color: var(--ink); }

  .switch:not(.on) .switch__word:first-of-type { color: var(--ink); }
  .switch:hover .switch__word { color: var(--cream); }
  .switch:not(.on):hover .switch__word:first-of-type,
  .switch.on:hover .switch__word:last-of-type { color: var(--ink); }
</style>
