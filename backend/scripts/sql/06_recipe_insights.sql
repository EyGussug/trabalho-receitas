-- Tabela de insights por receita (apenas internas)
CREATE TABLE IF NOT EXISTS recipe_insights (
  recipe_id           BIGINT PRIMARY KEY REFERENCES recipes(id) ON DELETE CASCADE,
  computed_at         TIMESTAMPTZ NOT NULL DEFAULT now(),

  -- métricas núcleo
  ratings_count       INTEGER NOT NULL DEFAULT 0,
  avg_stars           REAL    NOT NULL DEFAULT 0,
  wilson_lower        REAL    NOT NULL DEFAULT 0,
  last7_avg           REAL,
  last28_avg          REAL,
  delta_7d_28d        REAL,
  sentiment_30d       REAL,
  toxicity_rate_30d   REAL,
  health_score        INTEGER,

  -- blobs para o painel
  stars_hist          JSONB,
  series_30d          JSONB,
  intent_counts       JSONB,
  intent_examples     JSONB
);

CREATE INDEX IF NOT EXISTS idx_recipe_insights_computed_at
  ON recipe_insights (computed_at DESC);
