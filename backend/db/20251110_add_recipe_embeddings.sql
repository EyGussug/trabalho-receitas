-- Tabela para embeddings simples (jsonb)
CREATE TABLE IF NOT EXISTS recipe_embeddings (
  recipe_id INTEGER PRIMARY KEY REFERENCES recipes(id) ON DELETE CASCADE,
  embedding JSONB NOT NULL,
  updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);
-- Opcional: índice p/ lookups
CREATE INDEX IF NOT EXISTS idx_recipe_embeddings_updated_at ON recipe_embeddings(updated_at);
