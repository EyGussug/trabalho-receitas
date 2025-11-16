-- Tabelas e índices
CREATE TABLE IF NOT EXISTS ratings (
  id BIGSERIAL PRIMARY KEY,
  recipe_id BIGINT NOT NULL REFERENCES recipes(id) ON DELETE CASCADE,
  user_key  TEXT   NOT NULL,
  stars     SMALLINT NOT NULL CHECK (stars BETWEEN 1 AND 5),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (recipe_id, user_key)
);

CREATE TABLE IF NOT EXISTS comments (
  id BIGSERIAL PRIMARY KEY,
  recipe_id BIGINT NOT NULL REFERENCES recipes(id) ON DELETE CASCADE,
  user_key  TEXT NOT NULL,
  body      TEXT NOT NULL,
  sentiment REAL,
  toxicity  BOOLEAN NOT NULL DEFAULT false,
  intent    TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS recipe_metrics (
  recipe_id BIGINT PRIMARY KEY REFERENCES recipes(id) ON DELETE CASCADE,
  ratings_count INTEGER NOT NULL DEFAULT 0,
  avg_stars REAL NOT NULL DEFAULT 0,
  wilson_lower REAL NOT NULL DEFAULT 0,
  last7_avg REAL,
  last28_avg REAL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS notifications (
  id BIGSERIAL PRIMARY KEY,
  user_key TEXT NOT NULL,
  type TEXT NOT NULL,
  payload JSONB NOT NULL,
  is_read BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  read_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_ratings_recipe ON ratings(recipe_id);
CREATE INDEX IF NOT EXISTS idx_comments_recipe ON comments(recipe_id);
CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(user_key, is_read);
