-- Habilita a extensão pgvector (instale o pacote pgvector da sua versão do Postgres se necessário)
CREATE EXTENSION IF NOT EXISTS vector;

-- Documentos “originais” indexados (uma linha por página/receita/arquivo)
CREATE TABLE IF NOT EXISTS ai_documents (
  id          BIGSERIAL PRIMARY KEY,
  source      TEXT        NOT NULL,         -- ex.: 'site', 'help', 'faq'
  path        TEXT        NOT NULL,         -- ex.: '/public/receitas/bolo.html'
  url         TEXT,
  title       TEXT,
  meta        JSONB       DEFAULT '{}'::jsonb,
  created_at  TIMESTAMPTZ DEFAULT now(),
  updated_at  TIMESTAMPTZ DEFAULT now()
);

-- Unicidade por origem+path (pode ajustar depois se preferir por URL)
CREATE UNIQUE INDEX IF NOT EXISTS ai_documents_uni_source_path ON ai_documents (source, path);

-- Chunks com embedding (Nomic v1.5 = 768 dimensões)
CREATE TABLE IF NOT EXISTS ai_chunks (
  id           BIGSERIAL PRIMARY KEY,
  doc_id       BIGINT      NOT NULL REFERENCES ai_documents(id) ON DELETE CASCADE,
  chunk_index  INT         NOT NULL,
  content      TEXT        NOT NULL,
  embedding    vector(768) NOT NULL,
  created_at   TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS ai_chunks_doc_idx ON ai_chunks (doc_id);

-- Index vetorial (IVFFlat) usando L2 (simples e amplamente compatível)
-- Dica: rode ANALYZE após inserir dados.
CREATE INDEX IF NOT EXISTS ai_chunks_embed_idx
  ON ai_chunks
  USING ivfflat (embedding vector_l2_ops)
  WITH (lists = 100);

-- Logs opcionais (buscas e feedback)
CREATE TABLE IF NOT EXISTS ai_queries (
  id         BIGSERIAL PRIMARY KEY,
  user_id    BIGINT,
  question   TEXT        NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS ai_feedback (
  id         BIGSERIAL PRIMARY KEY,
  query_id   BIGINT      REFERENCES ai_queries(id) ON DELETE SET NULL,
  rating     SMALLINT,                       -- -1, 0, +1 (ou 1..5)
  note       TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);
