// backend/scripts/recompute_insights.js
/* eslint-disable no-console */
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

// use o MESMO client do app (tem .query)
const { pool: db } = require('../config/db');

// slugs internos (somente estes entram no painel)
const INTERNAL_SLUGS = [
  'bolo-de-cenoura','brigadeiro','crepioca','fricasse','linguica',
  'macarrao','mousse','panqueca','pave-oreo','strogonoff'
];

function clamp(v, a, b){ return Math.max(a, Math.min(b, v)); }

async function getInternalRecipeIds(){
  const { rows } = await db.query(
    `SELECT id, slug FROM recipes WHERE slug = ANY($1::text[]) ORDER BY id`,
    [INTERNAL_SLUGS]
  );
  return rows.map(r => ({ id: r.id, slug: r.slug }));
}

async function fetchCore(recipeId){
  // n, avg
  const core = await db.query(
    `SELECT COUNT(*)::int AS n, COALESCE(AVG(stars),0)::float AS avg
     FROM ratings WHERE recipe_id=$1`, [recipeId]
  );
  const n = core.rows[0].n;
  const avg = core.rows[0].avg;

  // last7, last28
  const w = await db.query(
    `SELECT
       COALESCE(AVG(CASE WHEN created_at >= now()-interval '7 days'  THEN stars END),NULL)::float AS last7,
       COALESCE(AVG(CASE WHEN created_at >= now()-interval '28 days' THEN stars END),NULL)::float AS last28
     FROM ratings WHERE recipe_id=$1`, [recipeId]
  );
  const last7 = w.rows[0].last7;
  const last28 = w.rows[0].last28;
  const delta = (last7==null || last28==null) ? null : (last7 - last28);

  // wilson (mapeia 1..5 -> 0..1)
  let wilson = 0;
  if (n > 0){
    const p = avg / 5;
    const z = 1.96;
    wilson = ((p + z*z/(2*n) - z*Math.sqrt((p*(1-p) + z*z/(4*n))/n)) / (1 + z*z/n));
    wilson = clamp(wilson, 0, 1);
  }

  // sentimento/toxicidade 30d
  const c = await db.query(
    `SELECT
       COALESCE(AVG(sentiment),NULL)::float AS s30,
       COALESCE(SUM(CASE WHEN toxicity THEN 1 ELSE 0 END),0)::float
         / NULLIF(COUNT(*),0) AS tox_rate
     FROM comments
     WHERE recipe_id=$1 AND created_at >= now()-interval '30 days'`, [recipeId]
  );
  const sentiment30 = c.rows[0].s30;     // -1..+1
  const toxRate = c.rows[0].tox_rate;    // 0..1 ou null

  // histograma 1..5
  const h = await db.query(
    `WITH stars AS (SELECT generate_series(1,5) s)
     SELECT s AS star, COALESCE(cnt,0) AS cnt
     FROM stars LEFT JOIN (
       SELECT stars, COUNT(*)::int AS cnt
       FROM ratings WHERE recipe_id=$1 GROUP BY stars
     ) t ON t.stars = stars.s
     ORDER BY s`, [recipeId]
  );
  const hist = {};
  h.rows.forEach(r => { hist[String(r.star)] = r.cnt; });

  // séries 30d (média e n de ratings; média de sentimento)
  const series = await db.query(
    `WITH days AS (
       SELECT generate_series((current_date - INTERVAL '29 days')::date, current_date::date, '1 day')::date AS d
     ),
     r AS (
       SELECT date_trunc('day', created_at)::date AS d, AVG(stars)::float AS avg, COUNT(*)::int AS n
       FROM ratings WHERE recipe_id=$1 AND created_at >= now()-interval '30 days'
       GROUP BY 1
     ),
     cm AS (
       SELECT date_trunc('day', created_at)::date AS d, AVG(sentiment)::float AS sent
       FROM comments WHERE recipe_id=$1 AND created_at >= now()-interval '30 days'
       GROUP BY 1
     )
     SELECT d.d::text AS d, r.avg, r.n, cm.sent
     FROM days d
     LEFT JOIN r  ON r.d  = d.d
     LEFT JOIN cm ON cm.d = d.d
     ORDER BY d.d`, [recipeId]
  );
  const series30d = series.rows.map(x => ({
    d: x.d, avg: x.avg ?? null, n: x.n ?? 0, sent: x.sent ?? null
  }));

  // intents (contagem)
  const intentsQ = await db.query(
    `SELECT intent, COUNT(*)::int AS c
     FROM comments WHERE recipe_id=$1 GROUP BY intent`, [recipeId]
  );
  const intentCounts = {};
  intentsQ.rows.forEach(r => { intentCounts[r.intent||'outro'] = r.c; });

  // exemplos por intenção (pequena amostra)
  async function ex(intent){
    const { rows } = await db.query(
      `SELECT body, created_at FROM comments
       WHERE recipe_id=$1 AND intent=$2
       ORDER BY created_at DESC LIMIT 5`, [recipeId, intent]
    );
    return rows.map(r => ({ t: r.body, at: r.created_at }));
  }
  const examples = {
    duvida: await ex('dúvida'),
    pedido: await ex('pedido'),
    bug:    await ex('bug'),
    elogio: await ex('elogio')
  };

  // Pareamento rating↔comment (±48h, mais próximo no tempo)
  const pairsQ = await db.query(`
WITH rc AS (
  SELECT r.id AS rating_id, r.stars,
         c.intent, c.sentiment,
         ABS(EXTRACT(EPOCH FROM (r.created_at - c.created_at))) AS dt
  FROM ratings r
  JOIN comments c
    ON c.recipe_id = r.recipe_id
   AND c.user_key  = r.user_key
   AND c.created_at BETWEEN r.created_at - interval '48 hours'
                        AND r.created_at + interval '48 hours'
  WHERE r.recipe_id = $1
),
ranked AS (
  SELECT *, ROW_NUMBER() OVER (PARTITION BY rating_id ORDER BY dt ASC) rn
  FROM rc
)
SELECT stars, COALESCE(intent,'outro') AS intent, sentiment
FROM ranked WHERE rn=1
`, [recipeId]);

  const pairs = pairsQ.rows; // [{stars:int, intent:text, sentiment:float}]

  // Matriz estrela×intenção, médias auxiliares
  const INTENT_KEYS = ['elogio','dúvida','pedido','bug','outro'];
  const matrix = { '1':{}, '2':{}, '3':{}, '4':{}, '5':{} };
  const intentsAvg = {};
  const starsAvgSent = {};

  for (const s of ['1','2','3','4','5']) INTENT_KEYS.forEach(k => matrix[s][k]=0);
  const sumByIntent = {}, cntByIntent = {};
  const sumSentByStar = {1:0,2:0,3:0,4:0,5:0}, cntByStar = {1:0,2:0,3:0,4:0,5:0};

  for (const p of pairs){
    const s = String(p.stars);
    matrix[s][p.intent] = (matrix[s][p.intent]||0) + 1;

    sumByIntent[p.intent] = (sumByIntent[p.intent]||0) + p.stars;
    cntByIntent[p.intent] = (cntByIntent[p.intent]||0) + 1;

    if (p.sentiment != null) {
      sumSentByStar[p.stars] += p.sentiment;
      cntByStar[p.stars]     += 1;
    }
  }

  for (const k of INTENT_KEYS){
    intentsAvg[k] = cntByIntent[k] ? (sumByIntent[k]/cntByIntent[k]) : null;
  }
  for (const s of [1,2,3,4,5]){
    starsAvgSent[String(s)] = cntByStar[s] ? (sumSentByStar[s]/cntByStar[s]) : null;
  }

  // Correlações (Pearson e Spearman)
  function pearson(xs, ys){
    const n = xs.length; if (n===0) return null;
    const mx = xs.reduce((a,b)=>a+b,0)/n, my = ys.reduce((a,b)=>a+b,0)/n;
    let num=0, dx=0, dy=0;
    for (let i=0;i<n;i++){ const ax=xs[i]-mx, ay=ys[i]-my; num+=ax*ay; dx+=ax*ax; dy+=ay*ay; }
    return (dx===0||dy===0) ? null : (num / Math.sqrt(dx*dy));
  }
  function rank(vs){
    const arr = vs.map((v,i)=>({v,i})).sort((a,b)=>a.v-b.v);
    const r = Array(vs.length); let i=0;
    while(i<arr.length){
      let j=i; while(j+1<arr.length && arr[j+1].v===arr[i].v) j++;
      const avg = (i+j+2)/2; for(let k=i;k<=j;k++) r[arr[k].i]=avg; i=j+1;
    }
    return r;
  }
  function spearman(xs, ys){
    if (xs.length===0) return null;
    const rx = rank(xs), ry = rank(ys);
    return pearson(rx, ry);
  }

  let corrP = null, corrS = null;
  const usable = pairs.filter(p => p.sentiment != null);
  if (usable.length >= 3){
    const X = usable.map(p=>p.stars);          // 1..5
    const Y = usable.map(p=>p.sentiment);      // −1..+1
    corrP = pearson(X, Y);
    corrS = spearman(X, Y);
  }

  // Contradições
  const contradictions = pairs.filter(p =>
    (p.stars >= 4 && (p.sentiment ?? 0) <= -0.3) ||
    (p.stars <= 2 && (p.sentiment ?? 0) >=  0.5)
  ).length;

  // health score (0..100)
  const avgN = (avg || 0) / 5;                     // 0..1
  const deltaN = clamp(((delta ?? 0) / 1.0), -1, 1); // assume +/-1★ como faixa cheia
  const sentN = ((sentiment30 ?? 0) + 1) / 2;      // -1..+1 -> 0..1
  const toxN  = clamp((toxRate ?? 0), 0, 1);

  const score =
    100 * (0.50 * avgN + 0.25 * (0.5 + 0.5*deltaN) + 0.20 * sentN - 0.05 * toxN);

  return {
    n, avg, wilson, last7, last28, delta,
    sentiment30, toxRate,
    hist, series30d, intentCounts, examples,
    // novos campos
    starsIntentMatrix: matrix,
    intentsAvgStars: intentsAvg,
    starsAvgSentiment: starsAvgSent,
    corrPearson: corrP,
    corrSpearman: corrS,
    contradictions,
    health: Math.round(clamp(score, 0, 100))
  };
}

async function upsertInsight(recipeId, p){
  await db.query(`
  INSERT INTO recipe_insights
   (recipe_id, computed_at, ratings_count, avg_stars, wilson_lower,
    last7_avg, last28_avg, delta_7d_28d, sentiment_30d, toxicity_rate_30d,
    health_score, stars_hist, series_30d, intent_counts, intent_examples,
    stars_intent_matrix, intents_avg_stars, stars_avg_sentiment,
    corr_stars_sentiment_pearson, corr_stars_sentiment_spearman, contradictions_count)
  VALUES
   ($1, now(), $2, $3, $4, $5, $6, $7, $8, $9, $10,
    $11::jsonb, $12::jsonb, $13::jsonb, $14::jsonb,
    $15::jsonb, $16::jsonb, $17::jsonb, $18, $19, $20)
  ON CONFLICT (recipe_id) DO UPDATE SET
    computed_at = EXCLUDED.computed_at,
    ratings_count = EXCLUDED.ratings_count,
    avg_stars = EXCLUDED.avg_stars,
    wilson_lower = EXCLUDED.wilson_lower,
    last7_avg = EXCLUDED.last7_avg,
    last28_avg = EXCLUDED.last28_avg,
    delta_7d_28d = EXCLUDED.delta_7d_28d,
    sentiment_30d = EXCLUDED.sentiment_30d,
    toxicity_rate_30d = EXCLUDED.toxicity_rate_30d,
    health_score = EXCLUDED.health_score,
    stars_hist = EXCLUDED.stars_hist,
    series_30d = EXCLUDED.series_30d,
    intent_counts = EXCLUDED.intent_counts,
    intent_examples = EXCLUDED.intent_examples,
    stars_intent_matrix = EXCLUDED.stars_intent_matrix,
    intents_avg_stars    = EXCLUDED.intents_avg_stars,
    stars_avg_sentiment  = EXCLUDED.stars_avg_sentiment,
    corr_stars_sentiment_pearson  = EXCLUDED.corr_stars_sentiment_pearson,
    corr_stars_sentiment_spearman = EXCLUDED.corr_stars_sentiment_spearman,
    contradictions_count = EXCLUDED.contradictions_count
`, [
    recipeId,
    p.n, p.avg, p.wilson,
    p.last7, p.last28, p.delta,
    p.sentiment30, p.toxRate,
    p.health,
    JSON.stringify(p.hist),
    JSON.stringify(p.series30d),
    JSON.stringify(p.intentCounts),
    JSON.stringify(p.examples),
    JSON.stringify(p.starsIntentMatrix),
    JSON.stringify(p.intentsAvgStars),
    JSON.stringify(p.starsAvgSentiment),
    p.corrPearson, p.corrSpearman, p.contradictions
  ]);
}

async function main(){
  const ids = await getInternalRecipeIds();
  if (!ids.length){
    console.error('[insights] nenhum slug interno encontrado.');
    process.exit(2);
  }
  console.log(`[insights] computando ${ids.length} receitas internas...`);
  for (const r of ids){
    const pack = await fetchCore(r.id);
    await upsertInsight(r.id, pack);
    console.log(`  ✔ ${r.slug} #${r.id} → score ${pack.health}`);
  }
  console.log('[insights] pronto.');
  process.exit(0);
}

main().catch(e => { console.error(e); process.exit(1); });
