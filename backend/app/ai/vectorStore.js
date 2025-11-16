// backend/app/ai/vectorStore.js
// Armazena embeddings no Postgres (pgvector) e faz busca semântica (top-k)
// Usa DATABASE_URL; se você já tem um pool do projeto, pode substituir por ele.

const { Pool } = require('pg');
const pool = new Pool({ connectionString: process.env.DATABASE_URL });

/** Insere/atualiza um documento e substitui os chunks dele */
async function upsertDocumentWithChunks({ source, path, url = null, title = null, meta = {}, chunks }) {
  // chunks: [{ index, content, embedding: number[] }]
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const upsertDoc = `
      INSERT INTO ai_documents (source, path, url, title, meta, updated_at)
      VALUES ($1,$2,$3,$4,$5, now())
      ON CONFLICT (source, path)
      DO UPDATE SET url=EXCLUDED.url, title=EXCLUDED.title, meta=EXCLUDED.meta, updated_at=now()
      RETURNING id
    `;
    const { rows } = await client.query(upsertDoc, [source, path, url, title, meta]);
    const docId = rows[0].id;

    await client.query('DELETE FROM ai_chunks WHERE doc_id = $1', [docId]);

    const insertChunk = `
      INSERT INTO ai_chunks (doc_id, chunk_index, content, embedding)
      VALUES ($1, $2, $3, $4)
    `;
    for (const c of chunks) {
      await client.query(insertChunk, [docId, c.index, c.content, toPgVector(c.embedding)]);
    }

    await client.query('COMMIT');
    return { docId, chunks: chunks.length };
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

/** Busca semântica top-k por vetor de consulta */
async function similaritySearch({ queryEmbedding, k = 5 }) {
  // Usando L2 (<->). Se criar índice com vector_cosine_ops, pode trocar por '<=>'
  const sql = `
    SELECT d.id as doc_id, d.source, d.path, d.title, c.chunk_index, c.content,
           (c.embedding <-> $1::vector) AS distance
    FROM ai_chunks c
    JOIN ai_documents d ON d.id = c.doc_id
    ORDER BY c.embedding <-> $1::vector
    LIMIT $2
  `;
  const { rows } = await pool.query(sql, [toPgVector(queryEmbedding), k]);
  return rows.map(r => ({
    docId: r.doc_id,
    source: r.source,
    path: r.path,
    title: r.title,
    chunkIndex: r.chunk_index,
    content: r.content,
    distance: Number(r.distance)
  }));
}

/** Remove todos os docs/chunks de uma determinada fonte (opcional) */
async function deleteBySource(source) {
  await pool.query('DELETE FROM ai_documents WHERE source = $1', [source]);
}

/** Converte vetor JS para formato pgvector: '[v1, v2, ...]' */
function toPgVector(arr) {
  return `[${arr.join(',')}]`;
}

module.exports = {
  upsertDocumentWithChunks,
  similaritySearch,
  deleteBySource
};
