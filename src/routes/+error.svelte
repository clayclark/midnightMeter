<script lang="ts">
  import { page } from '$app/stores'
  import Meter from '$lib/components/Meter.svelte'

  $: missing = $page.status === 404
  $: heading = missing ? 'Not on the meter' : 'Something broke'
</script>

<svelte:head>
  <title>{heading} | Midnight Meter</title>
  <meta name="robots" content="noindex" />
</svelte:head>

<main class="pop error">
  <div class="panel">
    <h1>{heading}</h1>
    <div class="rail"><Meter label={String($page.status)} /></div>
    <p>
      {#if missing}
        There’s no page at this address. The link may be old or mistyped.
      {:else}
        This page couldn’t load. Try it again in a minute.
      {/if}
    </p>
    <a href="/">See every rating</a>
  </div>
</main>

<style>
  .error {
    display: grid;
    place-items: center;
    min-height: 100dvh;
    padding: clamp(1rem, 4vw, 2.5rem);
    background:
      radial-gradient(rgb(16 20 24 / 0.16) 1.4px, transparent 1.5px) 0 0 / 13px 13px,
      linear-gradient(165deg, var(--teal) 0%, var(--teal-deep) 100%);
  }

  .panel {
    display: grid;
    justify-items: start;
    gap: clamp(1rem, 2.5vw, 1.5rem);
    width: min(100%, 44rem);
    padding: clamp(1.2rem, 4vw, 2.25rem);
    border: 3px solid var(--ink);
    border-radius: 8px;
    background: linear-gradient(165deg, #20262d, #14181c);
    box-shadow: 8px 8px 0 var(--ink);
  }

  h1 {
    font-family: var(--font-display);
    font-size: clamp(2.4rem, 9vw, 4.6rem);
    line-height: 0.95;
    text-transform: uppercase;
    color: var(--yellow);
    text-shadow: 2px 2px 0 var(--ink), 4px 4px 0 var(--ink), 6px 6px 0 var(--magenta);
  }

  .rail { width: 100%; }

  p {
    max-width: 48ch;
    line-height: 1.5;
    color: color-mix(in srgb, var(--cream) 82%, transparent);
  }

  a {
    display: inline-flex;
    align-items: center;
    min-height: 44px;
    padding: 0.6rem 1.2rem;
    border: 3px solid var(--ink);
    border-radius: 4px;
    background: var(--yellow);
    box-shadow: 4px 4px 0 var(--magenta);
    color: var(--ink);
    font-family: var(--font-ui);
    font-weight: 800;
    letter-spacing: 0.14em;
    text-decoration: none;
    text-transform: uppercase;
    transition: translate 160ms ease, box-shadow 160ms ease, background 180ms ease;
  }

  a:hover { background: var(--cream); }
  a:active { translate: 4px 4px; box-shadow: 0 0 0 var(--magenta); }
</style>
