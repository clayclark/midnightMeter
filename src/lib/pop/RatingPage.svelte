<script lang="ts">
  import Meter from '$lib/components/Meter.svelte'
  import ShareRating from '$lib/components/ShareRating.svelte'
  import {
    episodeSourceHref, formatDate, getAverage, getDelta, getRank, getScores, getSpread, HOSTS,
    MULLIGAN_BY_ID, MULLIGAN_MODEL, mulliganSourceHref, ORIGINAL_MODEL,
  } from '$lib/data'
  import { archiveModel, mulligansEnabled } from '$lib/mulligans'
  import Footer from '$lib/pop/Footer.svelte'
  import RatingCard from '$lib/pop/RatingCard.svelte'
  import { rankNeighbours, relatedRatings } from '$lib/related'
  import { ratingForView } from '$lib/share'
  import type { Rating } from '$lib/types'

  /** The scores as first given; the Mulligans switch decides which set leads. */
  export let rating: Rating

  const signed = (value: number) => `${value > 0 ? '+' : ''}${value.toFixed(1)}`

  $: mulligan = MULLIGAN_BY_ID.get(rating.id)
  $: mulliganYear = mulligan?.revisedAt.slice(0, 4)
  $: revised = ratingForView(rating, true)
  $: shown = ratingForView(rating, $mulligansEnabled)
  $: scoredBy = getScores(shown).length
  $: episode = episodeSourceHref(rating)

  $: hosts = HOSTS.map((host) => {
    const score = shown.scores[host.key]
    const from = rating.scores[host.key]
    const to = revised.scores[host.key]
    const changed = from !== to
    const notes: string[] = []
    if (changed && $mulligansEnabled && from === null) notes.push(`Added in ${mulliganYear}`)
    if (changed && !$mulligansEnabled) notes.push(`${from === null ? 'Scored' : 'Changed to'} ${to ?? '—'} in ${mulliganYear}`)
    if (score === null && !changed) notes.push('No score')
    if (score !== null) notes.push(`${signed(getDelta(host.key, score, $archiveModel))} vs their average`)
    return { ...host, score, from, to, changed, struck: changed && $mulligansEnabled && from !== null, notes }
  })

  $: changes = hosts.filter((host) => host.changed)
  $: related = relatedRatings(rating, $archiveModel)
  $: neighbours = rankNeighbours(rating, $archiveModel)
</script>

<main id="top">
  <section class="top" aria-labelledby="rating-title">
    <div class="halftone" aria-hidden="true"></div>

    <div class="inner">
      <nav class="masthead" aria-label="Main">
        <a class="logo" href="/" aria-label="Midnight Meter home"><span>Midnight</span> <span>Meter</span></a>
        <a class="back" href="/#ratings">← Full archive</a>
      </nav>

      <header class="heading">
        <h1 id="rating-title">{rating.title}</h1>
        <p class="meta">
          <span>Rated by The Midnight Boys on <time datetime={rating.ratedAt}>{formatDate(rating.ratedAt)}</time></span>
          {#if episode}
            <a href={episode} target="_blank" rel="noreferrer">Listen to episode ↗</a>
          {/if}
        </p>
      </header>

      <div class="columns">
        <section class="panel verdict" aria-label="Scores">
          <dl class="stats">
            <div class="stats__avg">
              <dt>Host average</dt>
              <dd>{getAverage(shown).toFixed(2)}</dd>
              {#if scoredBy < HOSTS.length}<dd class="small">{scoredBy} of {HOSTS.length} hosts</dd>{/if}
            </div>
            <div>
              <dt>All-time rank</dt>
              <dd>#{getRank(rating, $archiveModel)}</dd>
              <dd class="small">of {$archiveModel.ratings.length}</dd>
            </div>
            {#if scoredBy > 1}
              <div>
                <dt>Spread</dt>
                <dd>{getSpread(shown)}</dd>
                <dd class="small">{getSpread(shown) === 1 ? 'pt' : 'pts'} apart</dd>
              </div>
            {/if}
          </dl>

          {#if mulligan}
            <div class="views" role="group" aria-label="Which scores to show">
              <button type="button" class:on={!$mulligansEnabled} aria-pressed={!$mulligansEnabled} on:click={() => mulligansEnabled.set(false)}>Original</button>
              <button type="button" class:on={$mulligansEnabled} aria-pressed={$mulligansEnabled} on:click={() => mulligansEnabled.set(true)}>{mulliganYear} Mulligans</button>
            </div>
          {/if}

          <ul class="scores">
            {#each hosts as host, index (host.key)}
              <li class:unscored={host.score === null} style={`--host:var(--host-${host.key})`}>
                <img src={host.avatar} alt="" width="96" height="96" />
                <div class="who">
                  <span class="plate" title={host.name}>{host.short}</span>
                  <span class="note">{host.notes.join(' · ')}</span>
                </div>
                {#if host.score !== null}
                  <div class="rail"><Meter score={host.score} delay={120 + index * 110} /></div>
                {/if}
                <b class="score">
                  {#if host.struck}<s><span class="sr-only">Originally </span>{host.from}</s><i aria-hidden="true">→</i><span class="sr-only">, now </span>{/if}{host.score ?? '—'}
                </b>
              </li>
            {/each}
            {#each rating.guests as guest, index}
              <li class="guest" style="--host:var(--cream)">
                <div class="who">
                  <span class="plate">{guest.name}</span>
                  <span class="note">Guest · not in the average</span>
                </div>
                <div class="rail"><Meter score={guest.score} delay={560 + index * 110} /></div>
                <b class="score">{guest.score}</b>
              </li>
            {/each}
          </ul>
        </section>

        <div class="side">
          <ShareRating {rating} mulligan={$mulligansEnabled && !!mulligan} />

          {#if mulligan}
            <section class="panel history" aria-labelledby="history-title">
              <h2 id="history-title">Mulligan history</h2>
              <p>
                The hosts revisited this score on <time datetime={mulligan.revisedAt}>{formatDate(mulligan.revisedAt)}</time>.
                <a href={mulliganSourceHref(mulligan)} target="_blank" rel="noreferrer">{mulligan.sourceLabel}{mulligan.timestamp ? ` · ${mulligan.timestamp}` : ''} ↗</a>
              </p>
              <table>
                <thead>
                  <tr><td></td><th scope="col">Original</th><th scope="col">Revised</th></tr>
                </thead>
                <tbody>
                  {#each changes as host (host.key)}
                    <tr style={`--host:var(--host-${host.key})`}>
                      <th scope="row">{host.short}</th><td>{host.from ?? '—'}</td><td>{host.to ?? '—'}</td>
                    </tr>
                  {/each}
                  <tr class="total">
                    <th scope="row">Average</th><td>{getAverage(rating).toFixed(2)}</td><td>{getAverage(revised).toFixed(2)}</td>
                  </tr>
                  <tr>
                    <th scope="row">Rank</th><td>#{getRank(rating, ORIGINAL_MODEL)}</td><td>#{getRank(rating, MULLIGAN_MODEL)}</td>
                  </tr>
                </tbody>
              </table>
            </section>
          {/if}
        </div>
      </div>
    </div>
  </section>

  <div class="more">
    <div class="inner">
      {#if related.ratings.length}
        <section aria-labelledby="related-title">
          <h2 id="related-title">More {related.name}</h2>
          <ul class="cards">
            {#each related.ratings as other (other.id)}<li><RatingCard rating={other} /></li>{/each}
          </ul>
        </section>
      {/if}

      <section aria-labelledby="neighbours-title">
        <h2 id="neighbours-title">Close in the ranking</h2>
        <ul class="cards cards--four">
          {#each neighbours as other (other.id)}<li><RatingCard rating={other} /></li>{/each}
        </ul>
      </section>

      <a class="all" href="/#ratings">See all {$archiveModel.ratings.length} ratings</a>
    </div>
  </div>
</main>
<Footer />

<style>
  .top {
    position: relative;
    isolation: isolate;
    padding: 0.5rem max(clamp(0.75rem, 3vw, 2.5rem), env(safe-area-inset-left)) clamp(1.4rem, 3vw, 2.5rem);
    background:
      radial-gradient(120% 90% at 20% 0%, color-mix(in srgb, var(--teal) 78%, #fff 22%), transparent 62%),
      linear-gradient(165deg, var(--teal) 0%, var(--teal-deep) 100%);
  }

  .halftone {
    position: absolute;
    inset: 0;
    z-index: -1;
    pointer-events: none;
    background-image: radial-gradient(rgb(16 20 24 / 0.16) 1.4px, transparent 1.5px);
    background-size: 13px 13px;
    mask-image: linear-gradient(200deg, #000 0%, transparent 55%);
  }

  .inner {
    max-width: 1200px;
    margin-inline: auto;
  }

  /* --- masthead --- */
  .masthead {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 1rem;
  }

  .logo {
    display: inline-flex;
    align-items: center;
    gap: 0.25em;
    min-height: 44px;
    font-family: var(--font-display);
    font-size: clamp(1.15rem, 2vw, 1.5rem);
    line-height: 1;
    text-decoration: none;
    text-transform: uppercase;
    transform: skewY(-3deg);
    text-shadow: 1px 1px 0 var(--ink), 2px 2px 0 var(--ink), 3px 3px 0 var(--ink);
  }

  .logo span:last-child { color: var(--yellow); }

  .back {
    display: grid;
    place-items: center;
    min-height: 44px;
    color: var(--ink);
    font-family: var(--font-ui);
    font-size: 0.95rem;
    font-weight: 800;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    text-decoration-color: var(--yellow);
    text-decoration-thickness: 3px;
    text-underline-offset: 5px;
    text-shadow: 0 1px 3px rgb(255 243 214 / 0.5);
  }

  .back:hover { color: var(--cream); text-shadow: none; }

  /* --- title --- */
  .heading { margin-block: clamp(0.5rem, 1.8vw, 1.4rem) clamp(0.8rem, 2vw, 1.4rem); }

  h1 {
    max-width: 22ch;
    font-family: var(--font-display);
    font-size: clamp(2.1rem, 5.4vw, 4.4rem);
    line-height: 1.02;
    overflow-wrap: break-word;
    text-transform: uppercase;
    text-shadow:
      1px 1px 0 var(--ink), 2px 2px 0 var(--ink), 3px 3px 0 var(--ink),
      4px 4px 0 var(--ink), 5px 5px 0 var(--ink);
  }

  .meta {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.4rem 0.6rem;
    margin-top: 0.7rem;
    font-family: var(--font-ui);
    font-size: 0.85rem;
    font-weight: 800;
    letter-spacing: 0.12em;
    text-transform: uppercase;
  }

  .meta > * {
    padding: 0.3rem 0.6rem;
    border-radius: 4px;
    background: var(--ink);
  }

  .meta a { color: var(--cyan); text-underline-offset: 3px; }

  /* --- panels --- */
  .columns {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 22rem);
    align-items: start;
    gap: clamp(1rem, 2vw, 1.5rem);
  }

  .panel {
    border: 3px solid var(--ink);
    border-radius: 6px;
    background: linear-gradient(165deg, #20262d, #14181c);
    box-shadow: 5px 5px 0 var(--yellow);
  }

  .side { display: grid; gap: clamp(1rem, 2vw, 1.5rem); }
  /* the column sets the spacing here, not the archive row the card came from */
  .side :global(.share) { margin: 0; }

  .verdict { padding: clamp(0.6rem, 1.4vw, 1rem); }

  .stats {
    display: flex;
    flex-wrap: wrap;
    gap: 0.4rem clamp(1.1rem, 3vw, 2.4rem);
    margin: 0;
    padding: 0 0.2rem 0.7rem;
  }

  .stats div {
    display: grid;
    grid-template-columns: auto auto;
    justify-content: start;
    align-items: baseline;
    column-gap: 0.35rem;
  }

  .stats dt {
    grid-column: 1 / -1;
    font-family: var(--font-ui);
    font-size: 0.72rem;
    font-weight: 800;
    letter-spacing: 0.14em;
    text-transform: uppercase;
    color: color-mix(in srgb, var(--cream) 70%, transparent);
  }

  .stats dd {
    margin: 0;
    font-family: var(--font-display);
    font-size: clamp(1.8rem, 3.6vw, 2.7rem);
    font-variant-numeric: tabular-nums;
    line-height: 1.1;
  }

  .stats__avg dd:not(.small) { color: var(--yellow); }

  .stats .small {
    font-family: var(--font-ui);
    font-size: 0.8rem;
    font-weight: 700;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    color: color-mix(in srgb, var(--cream) 70%, transparent);
  }

  /* --- which score set leads --- */
  .views {
    display: flex;
    width: fit-content;
    margin-bottom: 0.6rem;
    padding: 3px;
    border: 2px solid color-mix(in srgb, var(--cream) 26%, transparent);
    border-radius: 5px;
    background: rgb(0 0 0 / 0.35);
  }

  .views button {
    min-height: 36px;
    padding: 0.3rem 0.85rem;
    border-radius: 3px;
    font-family: var(--font-ui);
    font-size: 0.82rem;
    font-weight: 800;
    letter-spacing: 0.1em;
    text-transform: uppercase;
    color: color-mix(in srgb, var(--cream) 78%, transparent);
    transition: background 200ms ease, color 200ms ease;
  }

  .views button:hover { color: var(--cream); }
  .views button.on { background: var(--yellow); color: var(--ink); }

  /* --- one row per scorer --- */
  .scores {
    display: grid;
    gap: 0.45rem;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .scores li {
    display: grid;
    grid-template-columns: 3rem 10.5rem minmax(0, 1fr) 5.6rem;
    grid-template-areas: 'face who rail score';
    align-items: center;
    gap: 0.3rem 0.8rem;
    padding: 0.55rem 0.7rem;
    border-radius: 5px;
    background: linear-gradient(180deg, rgb(255 255 255 / 0.09), rgb(255 255 255 / 0.04));
    box-shadow: inset 0 0 0 2px rgb(255 255 255 / 0.06);
  }

  .scores .guest { grid-template-areas: 'who who rail score'; }
  .scores .unscored { grid-template-areas: 'face who who score'; }
  .unscored img { filter: grayscale(1); opacity: 0.6; }

  .scores img {
    grid-area: face;
    width: 3rem;
    height: 3rem;
    border: 3px solid var(--host);
    border-radius: 50%;
    background: var(--cream);
    object-fit: cover;
  }

  .who { grid-area: who; display: grid; justify-items: start; gap: 0.3rem; min-width: 0; }

  .plate {
    padding: 0.25em 1.3em 0.3em 0.7em;
    background: linear-gradient(118deg, #3d0f6b 0%, #7b1fbd 52%, #4c1288 100%);
    clip-path: polygon(0 0, 100% 0, calc(100% - 0.8em) 100%, 0 100%);
    font-family: var(--font-display);
    font-size: 1.05rem;
    font-style: italic;
    line-height: 1.05;
    text-transform: uppercase;
  }

  .note {
    font-family: var(--font-ui);
    font-size: 0.78rem;
    font-weight: 700;
    line-height: 1.15;
    letter-spacing: 0.05em;
    text-transform: uppercase;
    color: color-mix(in srgb, var(--cream) 72%, transparent);
  }

  .rail { grid-area: rail; min-width: 0; }

  .score {
    grid-area: score;
    display: flex;
    align-items: baseline;
    justify-content: flex-end;
    gap: 0.16em;
    font-family: var(--font-display);
    font-size: 2.2rem;
    font-variant-numeric: tabular-nums;
    font-weight: 400;
    line-height: 1;
    color: var(--host);
  }

  .score s {
    font-family: var(--font-ui);
    font-size: 0.65em;
    font-weight: 800;
    color: color-mix(in srgb, var(--cream) 78%, transparent);
    text-decoration-color: var(--magenta-on-dark);
    text-decoration-thickness: 1.5px;
  }

  .score i { font-size: 0.45em; font-style: normal; color: var(--yellow); }

  /* --- Mulligan history --- */
  .history { padding: 0.9rem 1rem; }

  h2 {
    font-family: var(--font-display);
    font-size: clamp(1.35rem, 2.4vw, 1.8rem);
    text-transform: uppercase;
  }

  .history h2 { color: var(--yellow); font-size: 1.35rem; }

  .history p { margin-block: 0.4rem 0.6rem; font-size: 0.88rem; line-height: 1.5; }
  .history a { color: var(--yellow); text-underline-offset: 3px; }

  table {
    width: 100%;
    border-collapse: collapse;
    font-family: var(--font-ui);
    font-size: 1.05rem;
    font-weight: 700;
    font-variant-numeric: tabular-nums;
  }

  thead th {
    font-size: 0.72rem;
    font-weight: 800;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    color: color-mix(in srgb, var(--cream) 70%, transparent);
  }

  th, td { padding: 0.28rem 0; text-align: right; }
  tbody tr { border-top: 2px solid rgb(255 255 255 / 0.1); }
  tbody th { text-align: left; font-weight: 800; letter-spacing: 0.06em; text-transform: uppercase; color: var(--host, var(--cream)); }
  tbody td:nth-child(2) { color: color-mix(in srgb, var(--cream) 72%, transparent); }
  tbody td:last-child { font-weight: 800; }
  tbody .total { border-top-color: rgb(255 255 255 / 0.3); }

  /* --- below: other ratings --- */
  .more {
    padding: clamp(1.5rem, 3.5vw, 2.6rem) clamp(0.75rem, 3vw, 2.5rem);
    border-top: 3px solid var(--ink);
    background: linear-gradient(180deg, var(--ink) 0%, #171c21 100%);
  }

  .more .inner { display: grid; gap: clamp(1.5rem, 3vw, 2.4rem); }

  .cards {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 0.8rem;
    margin: 0.8rem 0 0;
    padding: 0;
    list-style: none;
  }

  .cards--four { grid-template-columns: repeat(4, minmax(0, 1fr)); }

  .all {
    justify-self: center;
    padding: 0.8rem 1.5rem;
    border: 3px solid var(--ink);
    border-radius: 4px;
    background: var(--yellow);
    box-shadow: 4px 4px 0 var(--magenta);
    color: var(--ink);
    font-family: var(--font-ui);
    font-size: 1rem;
    font-weight: 900;
    letter-spacing: 0.1em;
    text-decoration: none;
    text-transform: uppercase;
  }

  .all:hover { background: var(--cream); }
  .all:active { translate: 3px 3px; box-shadow: 1px 1px 0 var(--magenta); }

  @media (max-width: 1000px) {
    .cards, .cards--four { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  }

  @media (max-width: 900px) {
    .columns { grid-template-columns: minmax(0, 1fr); }
  }

  @media (max-width: 620px) {
    .cards, .cards--four { grid-template-columns: minmax(0, 1fr); gap: 0.6rem; }

    /* the rail needs the full width, so it drops under the name and score */
    .scores li {
      grid-template-columns: 2.5rem minmax(0, 1fr) auto;
      grid-template-areas: 'face who score' 'rail rail rail';
      gap: 0.25rem 0.6rem;
      padding: 0.45rem 0.6rem;
    }

    .scores .guest { grid-template-areas: 'who who score' 'rail rail rail'; }
    .scores .unscored { grid-template-areas: 'face who score'; }
    .scores img { width: 2.5rem; height: 2.5rem; }
    .who { gap: 0.15rem; }
    .plate { font-size: 0.92rem; }
    .note { font-size: 0.75rem; }
    .score { font-size: 1.9rem; }
  }
</style>
