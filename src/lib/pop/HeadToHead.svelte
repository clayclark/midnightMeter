<script lang="ts">
  import MulliganSwitch from '$lib/components/MulliganSwitch.svelte'
  import ShareRating from '$lib/components/ShareRating.svelte'
  import { MAX_SCORE } from '$lib/data'
  import {
    ANSWERS, QUESTIONS, SCORE_FLOOR, answerStoryPath, hasMulliganCard, headToHead, pairName,
    type AnswerKey, type PairStats,
  } from '$lib/head-to-head'
  import { mulligansEnabled } from '$lib/mulligans'
  import { ratingSlug } from '$lib/share'

  const TABS: Record<AnswerKey, string> = {
    agree: 'Closest pair',
    outlier: 'Outlier',
    disagreements: 'Biggest fights',
    takebacks: 'Take-backs',
    trend: 'Over time',
  }

  $: data = headToHead($mulligansEnabled)
  $: widestGap = Math.max(...data.pairs.map(({ gap }) => gap))
  $: mostOut = Math.max(data.outliers.none, ...data.outliers.hosts.map(({ count }) => count))
  $: mostTaken = Math.max(1, ...data.takebacks.map(({ count }) => count))

  const card = (answer: AnswerKey, mulligans: boolean) => ({
    path: answerStoryPath(answer, mulligans),
    file: `midnight-meter-${answer}${mulligans && hasMulliganCard(answer) ? '-mulligan' : ''}.png`,
    label: `Share: ${QUESTIONS[answer]}`,
  })

  /** Position on a rail that runs from the lowest score on record to 12. */
  const at = (score: number) => ((score - SCORE_FLOOR) / (MAX_SCORE - SCORE_FLOOR)) * 100

  /** The two scores for a pair's title, lowest first. */
  const ends = ({ a, b }: PairStats, scores: PairStats['biggestTitles'][number]['scores']) =>
    [{ host: a, score: scores[a.key]! }, { host: b, score: scores[b.key]! }]
      .toSorted((x, y) => x.score - y.score)

  const PLOT = { width: 300, height: 150, side: 20, top: 26, bottom: 10 }
  const plotX = (index: number, count: number) =>
    PLOT.side + (index / Math.max(1, count - 1)) * (PLOT.width - PLOT.side * 2)
  const plotY = (value: number) =>
    PLOT.top + (1 - (value - 1) / (MAX_SCORE - 1)) * (PLOT.height - PLOT.top - PLOT.bottom)
</script>

<section class="top" id="top">
  <div class="top__inner">
    <a class="top__home" href="/">Midnight Meter</a>
    <h1>Head to Head</h1>
    <p>How Van, Charles, Jomi and Steve score against each other.</p>
    <MulliganSwitch />
    <nav aria-label="Questions">
      {#each ANSWERS as answer}<a href={`#${answer}`}>{TABS[answer]}</a>{/each}
    </nav>
  </div>
</section>

<div class="answers">
  {#each ANSWERS as answer}
    {@const copy = data.copy[answer]}
    <section class="answer" id={answer} aria-labelledby={`${answer}-title`}>
      <header>
        <h2 id={`${answer}-title`}>{QUESTIONS[answer]}</h2>
        <p class="headline">{copy.headline}</p>
        <p class="detail">{copy.detail}</p>
      </header>

      <div class="chart">
        {#if answer === 'agree'}
          <ul>
            {#each data.pairs as pair (pairName(pair))}
              <li class="pair">
                <div class="line">
                  <strong>{pairName(pair)}</strong>
                  <span>Same score on {pair.same} of {pair.count}</span>
                </div>
                <div class="pair__row">
                  <div class="pair__track" aria-hidden="true">
                    <img class={`face host--${pair.a.key}`} src={pair.a.avatar} alt="" width="40" height="40" />
                    <span class="pair__gap" style={`--w:${pair.gap / widestGap}`}>
                      <i class={`host--${pair.a.key}`}></i><i class={`host--${pair.b.key}`}></i>
                    </span>
                    <img class={`face host--${pair.b.key}`} src={pair.b.avatar} alt="" width="40" height="40" />
                  </div>
                  <p class="number">{pair.gap.toFixed(1)} <small>pts apart</small></p>
                </div>
              </li>
            {/each}
          </ul>
        {:else if answer === 'outlier'}
          <ul>
            {#each data.outliers.hosts as { host, count, below } (host.key)}
              <li class={`count host--${host.key}`}>
                <img class="face" src={host.avatar} alt="" width="48" height="48" />
                <div>
                  <div class="line"><strong>{host.short}</strong><span>Lower {below} · Higher {count - below}</span></div>
                  <div class="bar" aria-hidden="true"><i style={`width:${(count / mostOut) * 100}%`}></i></div>
                </div>
                <p class="number">{count}</p>
              </li>
            {/each}
            <li class="count count--none">
              <span></span>
              <div>
                <div class="line"><strong>No outlier</strong><span>Tied or all the same</span></div>
                <div class="bar" aria-hidden="true"><i style={`width:${(data.outliers.none / mostOut) * 100}%`}></i></div>
              </div>
              <p class="number">{data.outliers.none}</p>
            </li>
          </ul>
        {:else if answer === 'disagreements'}
          <ul>
            {#each data.disagreements as pair (pairName(pair))}
              <li class="fight">
                <div class="line"><strong>{pairName(pair)}</strong><span>{pair.biggest} points apart</span></div>
                {#each pair.biggestTitles as rating (rating.id)}
                  <a href={`/ratings/${ratingSlug(rating)}`}>{rating.title}</a>
                  <div class="rail">
                    <span class="rail__gap" style={`left:${at(ends(pair, rating.scores)[0].score)}%; right:${100 - at(ends(pair, rating.scores)[1].score)}%`}></span>
                    {#each ends(pair, rating.scores) as { host, score }, side}
                      <span
                        class={`mark host--${host.key}`}
                        class:mark--before={side === 0 ? at(score) > 12 : at(score) > 88}
                        style={`left:${at(score)}%`}
                      >
                        <img class="face" src={host.avatar} alt={host.short} width="36" height="36" />
                        <b>{score}</b>
                      </span>
                    {/each}
                  </div>
                {/each}
              </li>
            {/each}
          </ul>
        {:else if answer === 'takebacks'}
          <ul>
            {#each data.takebacks as { host, count, lowered, raised, scored, biggest, biggestTitles } (host.key)}
              <li class={`count host--${host.key}`}>
                <img class="face" src={host.avatar} alt="" width="48" height="48" />
                <div>
                  <div class="line"><strong>{host.short}</strong><span>{lowered} down · {raised} up</span></div>
                  <div class="bar" aria-hidden="true">
                    <i style={`width:${(lowered / mostTaken) * 100}%`}></i><i class="up" style={`width:${(raised / mostTaken) * 100}%`}></i>
                  </div>
                  <p class="aside">
                    Of {scored} scores.
                    {#if biggestTitles.length === 1}
                      Biggest swing: <a href={`/ratings/${ratingSlug(biggestTitles[0].rating)}`}>{biggestTitles[0].rating.title}</a>, {biggestTitles[0].from} to {biggestTitles[0].to}
                    {:else if biggestTitles.length}
                      Biggest swing: {biggest} points, on {biggestTitles.length} titles
                    {/if}
                  </p>
                </div>
                <p class="number">{count}</p>
              </li>
            {/each}
          </ul>
          <p class="key" aria-hidden="true"><i></i> Lowered <i class="up"></i> Raised</p>
        {:else}
          <div class="trends">
            {#each data.trend.hosts as { host, years, verdict } (host.key)}
              <figure class={`trend host--${host.key}`}>
                <figcaption>
                  <img class="face" src={host.avatar} alt="" width="40" height="40" />
                  <strong>{host.short}</strong>
                  <span>{verdict ? `Getting ${verdict}` : 'No clear trend'}</span>
                </figcaption>
                <svg
                  viewBox={`0 0 ${PLOT.width} ${PLOT.height}`}
                  role="img"
                  aria-label={years.map(({ year, average, count }) => `${year}: ${average.toFixed(1)} across ${count} titles`).join(', ')}
                >
                  {#each [1, MAX_SCORE] as tick}
                    <line x1="0" x2={PLOT.width} y1={plotY(tick)} y2={plotY(tick)} />
                    <text class="tick" x={PLOT.width} y={plotY(tick) - 4}>{tick}</text>
                  {/each}
                  <polyline points={years.map(({ average }, index) => `${plotX(index, years.length)},${plotY(average)}`).join(' ')} />
                  {#each years as { average }, index}
                    <circle cx={plotX(index, years.length)} cy={plotY(average)} r="5.5" />
                    <text x={plotX(index, years.length)} y={plotY(average) - 11}>{average.toFixed(1)}</text>
                  {/each}
                </svg>
                <ol aria-hidden="true">
                  {#each years as { year, count }}<li><b>{year}</b>{count}</li>{/each}
                </ol>
              </figure>
            {/each}
          </div>
        {/if}
      </div>

      <footer>
        <div class="notes">{#each copy.notes as note}<p>{note}</p>{/each}</div>
        <ShareRating card={card(answer, $mulligansEnabled)} />
      </footer>
    </section>
  {/each}
</div>

<style>
  .host--van { --host-c: var(--host-van); }
  .host--charles { --host-c: var(--host-charles); }
  .host--jomi { --host-c: var(--host-jomi); }
  .host--steve { --host-c: var(--host-steve); }

  ul, ol { padding: 0; list-style: none; }

  /* --- masthead: the homepage hero's teal, without its height --- */
  .top {
    padding: clamp(3.2rem, 6vw, 4rem) clamp(1rem, 3vw, 2.5rem) clamp(1.2rem, 3vw, 2rem);
    background:
      radial-gradient(rgb(16 20 24 / 0.14) 1.4px, transparent 1.5px) 0 0 / 13px 13px,
      radial-gradient(120% 90% at 20% 0%, color-mix(in srgb, var(--teal) 78%, #fff 22%), transparent 62%),
      linear-gradient(165deg, var(--teal) 0%, var(--teal-deep) 100%);
    text-align: center;
  }

  .top__inner {
    display: grid;
    justify-items: center;
    gap: 0.8rem;
    max-width: 1100px;
    margin-inline: auto;
  }

  .top__home {
    display: grid;
    place-items: center;
    min-height: 44px;
    margin-bottom: -0.8rem;
    font-family: var(--font-display);
    font-size: 1.1rem;
    text-decoration: none;
    text-transform: uppercase;
    color: var(--ink);
  }

  h1 {
    font-family: var(--font-display);
    font-size: clamp(3rem, 9vw, 5.6rem);
    line-height: 0.95;
    text-transform: uppercase;
    transform: skewY(-4deg);
    padding-block: 0.12em 0.25em;
    text-shadow:
      2px 2px 0 var(--ink), 4px 4px 0 var(--ink), 6px 6px 0 var(--ink),
      8px 8px 0 var(--ink), 10px 10px 0 var(--magenta);
  }

  .top p {
    max-width: 34ch;
    font-family: var(--font-ui);
    font-size: 1.2rem;
    font-weight: 700;
    line-height: 1.25;
    color: var(--ink);
  }

  .top nav {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: 0.45rem;
    margin-top: 0.3rem;
  }

  .top nav a {
    display: grid;
    place-items: center;
    min-height: 44px;
    padding-inline: 0.85rem;
    border: 3px solid var(--ink);
    border-radius: 4px;
    background: var(--cream);
    box-shadow: 3px 3px 0 var(--ink);
    color: var(--ink);
    font-family: var(--font-ui);
    font-size: 0.9rem;
    font-weight: 800;
    letter-spacing: 0.08em;
    text-decoration: none;
    text-transform: uppercase;
    transition: background 180ms ease;
  }

  .top nav a:hover { background: var(--yellow); }

  /* --- answers --- */
  .answers {
    padding: clamp(1rem, 3vw, 2.5rem) clamp(0.75rem, 3vw, 2.5rem);
    border-top: 3px solid var(--ink);
    background: linear-gradient(180deg, var(--ink) 0%, #171c21 100%);
  }

  .answer {
    max-width: 1100px;
    margin-inline: auto;
    padding-block: clamp(1.4rem, 4vw, 2.8rem);
    /* the page has no sticky bar for an anchor to clear */
    scroll-margin-top: -6rem;
  }

  .answer + .answer { border-top: 3px solid rgb(255 255 255 / 0.12); }

  h2 {
    font-family: var(--font-ui);
    font-size: clamp(1.05rem, 2.4vw, 1.3rem);
    font-weight: 800;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    color: var(--yellow);
  }

  .headline {
    margin-top: 0.25rem;
    font-family: var(--font-display);
    font-size: clamp(2rem, 6vw, 3.6rem);
    line-height: 1.08;
    text-transform: uppercase;
    text-wrap: balance;
  }

  .detail {
    max-width: 62ch;
    margin-top: 0.6rem;
    font-size: 1.02rem;
    line-height: 1.5;
  }

  .chart {
    margin-top: 1.2rem;
    padding: clamp(0.9rem, 2.4vw, 1.6rem);
    border: 3px solid var(--ink);
    border-radius: 8px;
    background: linear-gradient(165deg, #20262d, #14181c);
    box-shadow: 0 0 0 2px rgb(255 255 255 / 0.08);
  }

  .chart li + li { margin-top: 1.1rem; }

  .face {
    flex: none;
    border: 3px solid var(--host-c);
    border-radius: 50%;
    background: var(--cream);
    object-fit: cover;
  }

  .line {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 0.75rem;
  }

  .line strong,
  .trend strong {
    font-family: var(--font-display);
    font-size: 1.15rem;
    text-transform: uppercase;
  }

  .line span,
  .trend figcaption span,
  .aside {
    font-family: var(--font-ui);
    font-size: 0.95rem;
    font-weight: 600;
    color: color-mix(in srgb, var(--cream) 74%, transparent);
  }

  .line span { text-align: right; }

  .number {
    font-family: var(--font-display);
    font-size: 2rem;
    line-height: 1;
    text-align: right;
  }

  .number small {
    display: block;
    margin-top: 0.2rem;
    font-family: var(--font-ui);
    font-size: 0.8rem;
    font-weight: 600;
    color: color-mix(in srgb, var(--cream) 74%, transparent);
  }

  /* agree: two faces, held apart by their average gap */
  .pair__row {
    display: grid;
    grid-template-columns: minmax(0, 1fr) 4rem;
    align-items: center;
    gap: 0.9rem;
    margin-top: 0.35rem;
  }

  .pair__track { display: flex; align-items: center; }

  .pair__gap {
    display: flex;
    /* the widest pair fills whatever the two faces leave */
    width: calc((100% - 80px) * var(--w));
    height: 10px;
    transition: width 420ms cubic-bezier(0.2, 0.9, 0.25, 1);
  }

  .pair__gap i { flex: 1; background: var(--host-c); }

  /* outlier, take-backs */
  .count {
    display: grid;
    grid-template-columns: 48px minmax(0, 1fr) 2.6rem;
    align-items: center;
    gap: 0.8rem;
  }

  .count--none { --host-c: #727b85; }

  .bar { display: flex; gap: 2px; margin-top: 0.35rem; }

  .bar i {
    height: 14px;
    border-radius: 0 4px 4px 0;
    background: var(--host-c);
    transition: width 420ms cubic-bezier(0.2, 0.9, 0.25, 1);
  }

  .bar i.up { opacity: 0.4; }

  .aside { margin-top: 0.35rem; }

  .key {
    display: flex;
    align-items: center;
    gap: 0.4rem;
    margin-top: 1.1rem;
    font-family: var(--font-ui);
    font-size: 0.95rem;
    font-weight: 600;
  }

  .key i { width: 14px; height: 14px; border-radius: 3px; background: var(--cream); }
  .key i.up { margin-left: 0.6rem; opacity: 0.4; }

  .chart a {
    text-decoration-color: var(--yellow);
    text-decoration-thickness: 2px;
    text-underline-offset: 4px;
    transition: color 180ms ease;
  }

  .chart a:hover { color: var(--yellow); }

  /* disagreements: both scores on one rail */
  .fight > a {
    display: inline-block;
    padding-block: 0.3rem;
    font-family: var(--font-ui);
    font-size: 1.05rem;
    font-weight: 700;
    text-transform: uppercase;
  }

  .rail {
    position: relative;
    height: 40px;
    margin-inline: 18px;
  }

  .rail::before,
  .rail__gap {
    content: '';
    position: absolute;
    top: 50%;
    height: 4px;
    translate: 0 -50%;
    border-radius: 2px;
  }

  .rail::before { inset-inline: -18px; background: rgb(255 255 255 / 0.14); }
  .rail__gap { height: 8px; background: #b3aa96; }

  .mark {
    position: absolute;
    top: 50%;
    width: 36px;
    height: 36px;
    translate: -50% -50%;
  }

  .mark b {
    position: absolute;
    top: 50%;
    left: calc(100% + 3px);
    padding-inline: 5px;
    translate: 0 -50%;
    background: #191e23;
    font-family: var(--font-display);
    font-size: 1.25rem;
    font-weight: 400;
    line-height: 1.2;
  }

  .mark--before b { right: calc(100% + 3px); left: auto; }

  /* over time */
  .trends {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 21rem), 1fr));
    gap: 1.6rem clamp(1.2rem, 4vw, 3rem);
  }

  .trend figcaption { display: flex; align-items: center; gap: 0.6rem; }
  .trend figcaption span { margin-left: auto; }

  .trend svg { width: 100%; height: auto; overflow: visible; }
  .trend line { stroke: rgb(255 255 255 / 0.16); }
  .trend polyline { fill: none; stroke: var(--host-c); stroke-width: 2.5; stroke-linejoin: round; }
  .trend circle { fill: var(--host-c); stroke: #191e23; stroke-width: 2; }

  .trend text {
    font-family: var(--font-ui);
    font-size: 14px;
    font-weight: 700;
    text-anchor: middle;
    fill: var(--cream);
  }

  .trend text.tick {
    font-size: 10px;
    text-anchor: end;
    fill: color-mix(in srgb, var(--cream) 66%, transparent);
  }

  .trend ol {
    display: flex;
    justify-content: space-between;
    margin-top: 0.3rem;
    /* centres each label under its point: 20 of the plot's 300 units */
    padding-inline: calc(100% * 20 / 300 - 1.25rem);
  }

  .trend ol li {
    width: 2.5rem;
    margin: 0;
    font-family: var(--font-ui);
    font-size: 0.85rem;
    font-weight: 600;
    text-align: center;
    color: color-mix(in srgb, var(--cream) 74%, transparent);
  }

  .trend ol b { display: block; font-size: 0.95rem; font-weight: 700; color: var(--cream); }

  /* --- notes and share --- */
  .answer footer {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 24rem);
    align-items: start;
    gap: 1rem 2rem;
    margin-top: 1rem;
  }

  .notes {
    display: grid;
    gap: 0.35rem;
    max-width: 58ch;
    font-size: 0.86rem;
    line-height: 1.45;
    color: color-mix(in srgb, var(--cream) 74%, transparent);
  }

  @media (max-width: 760px) {
    .answer footer { grid-template-columns: minmax(0, 1fr); }
  }
</style>
