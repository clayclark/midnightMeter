<script lang="ts">
  import { formatShortDate, getAverage, getRank, HOSTS } from '$lib/data'
  import { archiveModel } from '$lib/mulligans'
  import { ratingPath } from '$lib/share'
  import type { Rating } from '$lib/types'

  /** Taken from the active archive model, so its scores already match the switch. */
  export let rating: Rating
</script>

<a class="card" href={ratingPath(rating)}>
  <span class="name">
    <strong>{rating.title}</strong>
    <small>#{getRank(rating, $archiveModel)} · {formatShortDate(rating.ratedAt)}</small>
  </span>
  <span class="avg"><small>Avg</small><b>{getAverage(rating).toFixed(2)}</b></span>
  <span class="hosts">
    {#each HOSTS as host}
      <span style={`color:var(--host-${host.key})`}><small>{host.short}</small> <b>{rating.scores[host.key] ?? '—'}</b></span>
    {/each}
  </span>
</a>

<style>
  .card {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    align-content: space-between;
    gap: 0.6rem;
    height: 100%;
    padding: 0.75rem 0.85rem;
    border: 3px solid var(--ink);
    border-radius: 6px;
    background: #1c2127;
    box-shadow: 4px 4px 0 rgb(0 0 0 / 0.5);
    font-family: var(--font-ui);
    text-decoration: none;
    text-transform: uppercase;
    transition: transform 220ms cubic-bezier(0.2, 0.8, 0.2, 1), box-shadow 220ms ease, background 220ms ease;
  }

  .card:hover {
    transform: translate(-2px, -2px);
    box-shadow: 7px 7px 0 var(--cyan);
    background: #222831;
  }

  .name { display: grid; align-content: start; gap: 0.2rem; min-width: 0; }

  .name strong {
    font-size: 1.1rem;
    font-weight: 800;
    letter-spacing: 0.05em;
    line-height: 1.08;
    overflow-wrap: break-word;
  }

  small { font-size: 0.75rem; font-weight: 700; letter-spacing: 0.1em; }
  .name small, .avg small { color: color-mix(in srgb, var(--cream) 66%, transparent); }

  .avg { display: grid; align-content: start; justify-items: end; }

  .avg b {
    font-family: var(--font-display);
    font-size: 1.5rem;
    font-weight: 400;
    font-variant-numeric: tabular-nums;
    line-height: 1.1;
    color: var(--yellow);
  }

  .hosts {
    grid-column: 1 / -1;
    display: grid;
    grid-template-columns: repeat(4, auto);
    justify-content: space-between;
    padding-top: 0.45rem;
    border-top: 2px solid rgb(255 255 255 / 0.1);
  }

  .hosts small { letter-spacing: 0.05em; }
  .hosts b { font-size: 1.05rem; font-weight: 800; }
</style>
