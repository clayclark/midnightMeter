<script lang="ts">
  import Footer from '$lib/pop/Footer.svelte'
  import Nav from '$lib/pop/Nav.svelte'
  import Shell from '$lib/pop/Shell.svelte'
  import TopButton from '$lib/pop/TopButton.svelte'
  import { HOSTS, formatDate, formatShortDate, mulliganSourceHref } from '$lib/data'
  import { MULLIGAN_YEARS, isYearEnd, type MulliganYear } from '$lib/mulligan-years'
  import { ratingSlug } from '$lib/share'
  import type { HostKey, Mulligan, Rating } from '$lib/types'

  export let data: MulliganYear

  const SHOWN = 6

  const host = (key: HostKey) => HOSTS.find((entry) => entry.key === key)!
  const ratingHref = (rating: Rating) => `/ratings/${ratingSlug(rating)}`
  const signed = (value: number) => value > 0 ? `+${value}` : value < 0 ? `−${-value}` : '0'
  const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? '' : 's'}`
  const sourceName = (source: Mulligan) =>
    isYearEnd(source) ? 'Mulligans episode' : source.sourceLabel
  const isTied = (list: MulliganYear['board'], rank: number, key: 'rankBefore' | 'rankAfter') =>
    list.filter((row) => row[key] === rank).length > 1

  $: ({ year, episode, board, swings, hosts } = data)
  $: years = MULLIGAN_YEARS.toReversed()
  $: lastDone = MULLIGAN_YEARS.find((entry) => entry.episode && entry.year < year)
  $: early = board.flatMap(({ sources }) => sources.filter((source) => !isYearEnd(source)))
  $: top = swings.slice(0, SHOWN)
  $: rest = swings.slice(SHOWN)
  $: restTop = Math.abs(rest[0]?.delta ?? 0)
  $: movedHosts = hosts.filter(({ up, down, added }) => up + down + added > 0)
  $: rankLabel = (rank: number, key: 'rankBefore' | 'rankAfter') => `${isTied(board, rank, key) ? 'T' : ''}${rank}`
</script>

<Shell>
  <Nav />
  <main>
    <section class="hero" id="top">
      <div class="hero__inner">
        <h1><span>Midnight Mulligans</span> <b>{year}</b></h1>

        {#if episode}
          <p class="lede">
            Once a year, the hosts take back scores they regret. In {year} they revisited
            {plural(data.revised, 'title')}.
          </p>
          <a class="button" href={episode.url} target="_blank" rel="noreferrer">
            {year} Mulligans episode · {formatDate(episode.date)} ↗
          </a>
        {:else}
          <p class="lede">
            No {year} year-end scores yet. The hosts usually record this episode in the last days of
            December, and their revisions will go up here once the episode is out.
          </p>
          {#if lastDone}
            <a class="button" href={`/mulligans/${lastDone.year}`}>See the {lastDone.year} Mulligans</a>
          {/if}
        {/if}

        <nav class="years" aria-label="Mulligans by year">
          {#each years as entry}
            <a href={`/mulligans/${entry.year}`} aria-current={entry.year === year ? 'page' : undefined}>
              {entry.year}{#if !entry.episode}<small>Pending</small>{/if}
            </a>
          {/each}
        </nav>
      </div>
    </section>

    <div class="body">
      {#if top.length}
        <section aria-labelledby="swings-title">
          <h2 id="swings-title">{episode ? 'Biggest swings' : 'Revised early'}</h2>
          {#if !episode}
            <p class="note">Changed on another episode, ahead of the year-end one. It counts toward {year}.</p>
          {/if}
          <ol class="swings">
            {#each top as swing}
              {@const who = host(swing.host)}
              <li class="swing" style={`--host:var(--host-${swing.host})`}>
                <img src={who.avatar} alt="" width="64" height="64" />
                <div class="swing__what">
                  <span class="swing__who">{who.short}</span>
                  <a href={ratingHref(swing.rating)}>{swing.rating.title}</a>
                </div>
                <p class="swing__score">
                  <s>{swing.from}</s><span aria-hidden="true">→</span><span class="sr-only">to</span><b>{swing.to}</b>
                  <small class:up={swing.delta > 0}>{signed(swing.delta)}</small>
                </p>
                <a class="source" href={mulliganSourceHref(swing.source)} target="_blank" rel="noreferrer">
                  {sourceName(swing.source)}{swing.source.timestamp ? ` · ${swing.source.timestamp}` : ''} ↗
                </a>
              </li>
            {/each}
          </ol>
          {#if rest.length}
            <p class="note">
              {plural(rest.length, 'more change')} of {restTop > 1 ? `${restTop} points or fewer` : '1 point'}
              {rest.length === 1 ? 'is' : 'are'} in the <a href="#rankings">rankings below</a>.
            </p>
          {/if}
        </section>
      {/if}

      {#if episode}
        <section aria-labelledby="hosts-title">
          <h2 id="hosts-title">Who changed their mind most</h2>
          <ol class="hosts">
            {#each movedHosts as entry}
              {@const who = host(entry.host)}
              <li class="host" style={`--host:var(--host-${entry.host})`}>
                <img src={who.avatar} alt="" width="72" height="72" />
                <h3>{who.name}</h3>
                <p class="host__count"><b>{entry.up + entry.down}</b> {entry.up + entry.down === 1 ? 'score' : 'scores'} changed</p>
                <dl>
                  <div><dt>Raised</dt><dd>{entry.up}</dd></div>
                  <div><dt>Lowered</dt><dd>{entry.down}</dd></div>
                  <div><dt>Net points</dt><dd>{signed(entry.net)}</dd></div>
                </dl>
                {#if entry.biggest}
                  <p class="host__line">
                    <span>Biggest</span>
                    <a href={ratingHref(entry.biggest.rating)}>{entry.biggest.rating.title}</a>
                    <b>{signed(entry.biggest.delta)}</b>
                  </p>
                {/if}
                {#if entry.added}
                  <p class="host__added">Also scored {plural(entry.added, 'title')} with no earlier score on file</p>
                {/if}
              </li>
            {/each}
          </ol>
        </section>
      {/if}

      <section aria-labelledby="rankings-title" id="rankings">
        <h2 id="rankings-title">{episode ? 'Rankings, before and after' : `The ${year} rankings so far`}</h2>
        <p class="note">
          The {board.length - data.reopened} titles rated from {formatDate(data.from)} to {formatDate(data.to)}{data.reopened
            ? `, plus ${plural(data.reopened, 'older title')} the hosts reopened`
            : ''}, ranked by the hosts’ average score.
          {#if episode}
            “Before” is where each title stood going into the {year} Mulligans, and “after” adds only that
            year’s revisions. An unrevised title can still move when others pass it.
          {:else if early.length}
            The only {plural(early.length, 'revision').replace(/^1 /, '')} counted so far
            {early.length === 1 ? 'is' : 'are'} the early {early.length === 1 ? 'one' : 'ones'} above.
          {/if}
        </p>

        <ol class="board">
          {#each board as row (row.after.id)}
            {@const move = row.rankBefore - row.rankAfter}
            {@const revised = row.sources.length > 0}
            <li class="row" class:revised>
              <p class="rank">
                <b><span class="sr-only">Rank </span>{rankLabel(row.rankAfter, 'rankAfter')}</b>
                {#if move}
                  <small class:up={move > 0}>
                    <span aria-hidden="true">{move > 0 ? '▲' : '▼'}</span> was {rankLabel(row.rankBefore, 'rankBefore')}
                  </small>
                {/if}
              </p>
              <div class="name">
                <a href={ratingHref(row.after)}>{row.after.title}</a>
                <span class="meta">
                  <time datetime={row.after.ratedAt}>Rated {formatShortDate(row.after.ratedAt)}</time>
                  {#each row.sources as source}
                    <a class="source" href={mulliganSourceHref(source)} target="_blank" rel="noreferrer">
                      {sourceName(source)}{source.timestamp ? ` · ${source.timestamp}` : ''} ↗
                    </a>
                  {/each}
                </span>
              </div>
              <p class="avg">
                <small>Avg</small>
                <span>
                  {#if row.averageBefore !== row.averageAfter}
                    <s>{row.averageBefore.toFixed(2)}</s><span class="sr-only"> to </span>
                  {/if}
                  <b>{row.averageAfter.toFixed(2)}</b>
                </span>
              </p>
              <ul class="cells">
                {#each HOSTS as { key, short }}
                  {@const from = row.before.scores[key]}
                  {@const to = row.after.scores[key]}
                  <li style={`--host:var(--host-${key})`}>
                    <small>{short}</small>
                    <span>
                      {#if from !== to}
                        {#if from === null}<i>—</i>{:else}<s>{from}</s>{/if}<span class="arrow" aria-hidden="true">→</span><span class="sr-only"> to </span>
                      {/if}
                      <b class:quiet={from === to}>{to ?? '—'}</b>
                    </span>
                  </li>
                {/each}
              </ul>
            </li>
          {/each}
        </ol>
        <p class="note">— means this archive has no score from that host.</p>
      </section>
    </div>
  </main>
  <Footer />
  <TopButton />
</Shell>

<style>
  .hero {
    padding: clamp(3.2rem, 6vw, 4.5rem) clamp(1rem, 3vw, 2.5rem) clamp(1.4rem, 3vw, 2.2rem);
    background:
      radial-gradient(rgb(16 20 24 / 0.16) 1.4px, transparent 1.5px) 0 0 / 13px 13px,
      radial-gradient(120% 90% at 20% 0%, color-mix(in srgb, var(--teal) 78%, #fff 22%), transparent 62%),
      linear-gradient(165deg, var(--teal) 0%, var(--teal-deep) 100%);
  }

  .hero__inner,
  .body > section {
    max-width: 1400px;
    margin-inline: auto;
  }

  h1 {
    font-family: var(--font-display);
    line-height: 0.95;
    text-transform: uppercase;
    transform: skewY(-3deg);
    transform-origin: left;
  }

  h1 span,
  h1 b {
    display: block;
    font-weight: 400;
    text-shadow:
      2px 2px 0 var(--ink), 4px 4px 0 var(--ink), 6px 6px 0 var(--ink), 8px 8px 0 var(--ink);
  }

  h1 span { font-size: clamp(2.3rem, 6.4vw, 5.2rem); }

  h1 b {
    font-size: clamp(3.4rem, 9vw, 7rem);
    color: var(--yellow);
    text-shadow:
      2px 2px 0 var(--ink), 4px 4px 0 var(--ink), 6px 6px 0 var(--ink), 8px 8px 0 var(--ink),
      10px 10px 0 var(--magenta);
  }

  .lede {
    max-width: 38rem;
    margin-top: 1.4rem;
    padding: 0.7rem 0.95rem;
    border: 3px solid var(--ink);
    border-radius: 6px;
    background: var(--cream);
    box-shadow: 4px 4px 0 var(--ink);
    color: var(--ink);
    font-size: 1rem;
    font-weight: 600;
    line-height: 1.45;
  }

  .button {
    display: inline-flex;
    align-items: center;
    min-height: 44px;
    margin-top: 1rem;
    padding: 0.5rem 1rem;
    border: 3px solid var(--ink);
    border-radius: 4px;
    background: var(--yellow);
    box-shadow: 4px 4px 0 var(--ink);
    color: var(--ink);
    font-family: var(--font-ui);
    font-size: 0.95rem;
    font-weight: 800;
    letter-spacing: 0.08em;
    text-decoration: none;
    text-transform: uppercase;
    transition: translate 160ms ease, box-shadow 160ms ease, background 180ms ease;
  }

  .button:hover { background: var(--cream); }
  .button:active { translate: 4px 4px; box-shadow: 0 0 0 var(--ink); }

  .years {
    display: flex;
    flex-wrap: wrap;
    gap: 0.45rem;
    margin-top: 1.4rem;
  }

  .years a {
    display: inline-flex;
    align-items: center;
    gap: 0.4rem;
    min-height: 44px;
    padding: 0.3rem 0.8rem;
    border: 3px solid var(--ink);
    border-radius: 4px;
    background: var(--ink);
    color: var(--cream);
    font-family: var(--font-display);
    font-size: 1.1rem;
    text-decoration: none;
    transition: background 180ms ease, color 180ms ease;
  }

  .years a:hover { color: var(--yellow); }
  .years a[aria-current] { background: var(--cream); color: var(--ink); }

  .years small {
    color: inherit;
    font-family: var(--font-ui);
    font-size: 0.72rem;
    font-weight: 800;
    letter-spacing: 0.08em;
    text-transform: uppercase;
  }

  .body {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: clamp(2.2rem, 5vw, 3.5rem);
    padding: clamp(1.6rem, 4vw, 2.75rem) clamp(0.75rem, 3vw, 2.5rem) clamp(2rem, 5vw, 4rem);
    background: linear-gradient(180deg, var(--ink) 0%, #171c21 100%);
  }

  .body > section { width: 100%; }

  /* nothing sticks to the top of this page, unlike the homepage */
  #rankings { scroll-margin-top: -5.5rem; }

  h2 {
    font-family: var(--font-display);
    font-size: clamp(1.6rem, 3.6vw, 2.6rem);
    text-transform: uppercase;
    color: var(--yellow);
  }

  .note {
    max-width: 75ch;
    margin-top: 0.6rem;
    font-size: 0.92rem;
    line-height: 1.5;
    color: color-mix(in srgb, var(--cream) 78%, transparent);
  }

  .note a { color: var(--cyan); text-underline-offset: 3px; }

  .swings,
  .hosts,
  .board,
  .cells {
    display: grid;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  s {
    color: color-mix(in srgb, var(--cream) 78%, transparent);
    text-decoration-color: color-mix(in srgb, var(--magenta-on-dark) 85%, transparent);
    text-decoration-thickness: 1.5px;
  }

  .source {
    color: var(--yellow);
    font-family: var(--font-ui);
    font-size: 0.8rem;
    font-weight: 700;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    text-decoration-thickness: 1px;
    text-underline-offset: 3px;
  }

  /* --- biggest swings --- */
  .swings {
    grid-template-columns: repeat(auto-fill, minmax(min(100%, 25rem), 1fr));
    gap: 0.75rem;
    margin-top: 1rem;
  }

  .swing {
    display: grid;
    grid-template-columns: 4rem minmax(0, 1fr) auto;
    align-items: center;
    gap: 0.45rem 0.8rem;
    padding: 0.8rem;
    border: 3px solid var(--ink);
    border-radius: 8px;
    background: linear-gradient(165deg, #242b33, #1a1f25);
    box-shadow: 4px 4px 0 var(--host);
  }

  .swing img,
  .host img {
    border: 3px solid var(--host);
    border-radius: 6px;
    background: var(--cream);
    object-fit: cover;
  }

  .swing__what { display: grid; gap: 0.15rem; min-width: 0; }

  .swing__who {
    font-family: var(--font-display);
    font-size: 1.05rem;
    text-transform: uppercase;
    color: var(--host);
  }

  .swing__what a,
  .name > a {
    font-family: var(--font-ui);
    font-weight: 800;
    letter-spacing: 0.04em;
    line-height: 1.1;
    text-decoration: none;
    text-transform: uppercase;
    overflow-wrap: anywhere;
    text-wrap: balance;
  }

  .swing__what a { font-size: 1.15rem; }

  .swing__what a:hover,
  .name > a:hover,
  .host__line a:hover {
    text-decoration: underline;
    text-decoration-color: var(--yellow);
    text-decoration-thickness: 2px;
    text-underline-offset: 3px;
  }

  .swing__score {
    display: grid;
    grid-template-columns: auto auto auto;
    align-items: baseline;
    justify-items: center;
    gap: 0 0.35rem;
    font-family: var(--font-display);
    font-variant-numeric: tabular-nums;
    line-height: 1;
  }

  .swing__score s { font-size: 1.3rem; }
  .swing__score > span:not(.sr-only) { color: var(--yellow); font-size: 1.5rem; }
  .swing__score b { font-size: 2.3rem; font-weight: 400; color: var(--host); }

  .swing__score small {
    grid-column: 1 / -1;
    justify-self: end;
    margin-top: 0.3rem;
    font-family: var(--font-ui);
    font-size: 0.95rem;
    font-weight: 800;
  }

  small { color: #ff8a70; }
  small.up { color: #6fd968; }

  .swing .source { grid-column: 2 / -1; }

  /* --- hosts --- */
  .hosts {
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 0.75rem;
    margin-top: 1rem;
  }

  .host {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr);
    align-content: start;
    align-items: center;
    gap: 0.2rem 0.75rem;
    padding: 0.85rem;
    border: 3px solid var(--ink);
    border-radius: 8px;
    background: linear-gradient(165deg, #20262d, #14181c);
    box-shadow: 4px 4px 0 rgb(0 0 0 / 0.5);
  }

  .host img { grid-row: 1 / 3; }

  .host h3 {
    align-self: end;
    font-family: var(--font-display);
    font-size: 1.15rem;
    text-transform: uppercase;
    color: var(--host);
  }

  .host__count {
    align-self: start;
    font-family: var(--font-ui);
    font-size: 1rem;
    font-weight: 700;
  }

  .host__count b {
    font-family: var(--font-display);
    font-size: 1.7rem;
    font-weight: 400;
    line-height: 1;
  }

  .host dl,
  .host__line,
  .host__added { grid-column: 1 / -1; }

  .host dl {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 0.35rem;
    margin: 0.45rem 0 0.2rem;
  }

  .host dl div {
    padding: 0.25rem 0.3rem;
    border: 2px solid rgb(255 255 255 / 0.12);
    border-radius: 3px;
    text-align: center;
  }

  .host dt {
    font-family: var(--font-ui);
    font-size: 0.75rem;
    font-weight: 700;
    letter-spacing: 0.04em;
    text-transform: uppercase;
    color: color-mix(in srgb, var(--cream) 72%, transparent);
  }

  .host dd {
    margin: 0;
    font-family: var(--font-display);
    font-size: 1.15rem;
    color: var(--host);
  }

  .host__line {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr) auto;
    align-items: baseline;
    gap: 0.5rem;
    font-family: var(--font-ui);
    font-size: 0.95rem;
    font-weight: 700;
  }

  .host__line span { color: color-mix(in srgb, var(--cream) 72%, transparent); }
  .host__line a { line-height: 1.15; text-decoration: none; text-transform: uppercase; }
  .host__line b { font-family: var(--font-display); font-weight: 400; color: var(--host); }

  .host__added {
    font-size: 0.82rem;
    line-height: 1.4;
    color: color-mix(in srgb, var(--cream) 72%, transparent);
  }

  /* --- rankings --- */
  .board { gap: 0.4rem; margin-top: 1rem; }

  .row {
    display: grid;
    grid-template-columns: 5rem minmax(0, 1fr) 7.5rem minmax(0, 23rem);
    align-items: center;
    gap: 0.5rem 1.1rem;
    padding: 0.6rem 1rem 0.6rem 0.6rem;
    border: 3px solid var(--ink);
    border-left: 5px solid transparent;
    border-radius: 6px;
    background: #171c21;
  }

  .row.revised { border-left-color: var(--yellow); background: #222831; }

  .rank { display: grid; justify-items: center; gap: 0.15rem; }

  .rank b {
    font-family: var(--font-display);
    font-size: 1.7rem;
    font-weight: 400;
    font-style: italic;
    line-height: 1;
    color: var(--yellow);
  }

  .rank small {
    font-family: var(--font-ui);
    font-size: 0.82rem;
    font-weight: 700;
    white-space: nowrap;
  }

  .name { display: grid; gap: 0.2rem; min-width: 0; }
  .name > a { font-size: clamp(1.05rem, 1.7vw, 1.25rem); }

  .meta {
    display: flex;
    flex-wrap: wrap;
    gap: 0.1rem 0.8rem;
    font-family: var(--font-ui);
    font-size: 0.8rem;
    font-weight: 700;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    color: color-mix(in srgb, var(--cream) 66%, transparent);
  }

  .avg { display: grid; justify-items: center; }

  .avg small,
  .cells small {
    font-family: var(--font-ui);
    font-size: 0.74rem;
    font-weight: 700;
    letter-spacing: 0.08em;
    text-transform: uppercase;
  }

  .avg small { color: color-mix(in srgb, var(--cream) 66%, transparent); }
  .cells small { color: var(--host); }

  .avg > span,
  .cells li > span {
    display: flex;
    align-items: baseline;
    gap: 0.28rem;
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
  }

  .avg s,
  .cells s,
  .cells i {
    font-family: var(--font-ui);
    font-size: 0.98rem;
    font-style: normal;
    font-weight: 700;
  }

  .avg b,
  .cells b {
    font-family: var(--font-display);
    font-size: 1.35rem;
    font-weight: 400;
    line-height: 1.1;
  }

  .avg b { color: var(--yellow); }
  .cells b { color: var(--host); }
  .cells b.quiet { color: color-mix(in srgb, var(--cream) 74%, transparent); }
  .arrow { color: var(--yellow); font-size: 1.1rem; }

  .cells { grid-template-columns: repeat(4, minmax(0, 1fr)); }
  .cells li { display: grid; justify-items: center; }
  .cells li + li { border-left: 2px solid rgb(255 255 255 / 0.08); }

  @media (max-width: 1080px) {
    .hosts { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  }

  @media (max-width: 860px) {
    .row {
      grid-template-columns: 3.9rem minmax(0, 1fr) auto;
      gap: 0.5rem 0.6rem;
      padding: 0.6rem 0.6rem 0.6rem 0.3rem;
    }

    .rank b { font-size: 1.45rem; }
    .avg > span { display: grid; justify-items: center; gap: 0; }

    .cells {
      grid-column: 1 / -1;
      padding-top: 0.4rem;
      border-top: 2px solid rgb(255 255 255 / 0.08);
    }
  }

  @media (max-width: 560px) {
    /* five years fit on one line of a 390px phone */
    .years { gap: 0.35rem; }
    .years a { padding-inline: 0.5rem; font-size: 1rem; }
    .years small { letter-spacing: 0; }
    .hosts { grid-template-columns: minmax(0, 1fr); }
    .swing { grid-template-columns: 3.4rem minmax(0, 1fr) auto; padding: 0.65rem; }
    .swing img { width: 3.4rem; height: 3.4rem; }
    .swing__what a { font-size: 1.05rem; }
  }
</style>
