// backend/app/ai/_smoke.js
require('dotenv').config({ path: require('path').join(__dirname, '../../.env') });
const ai = require('./llamaClient');

(async () => {
  try {
    console.log('[i] Config:', ai.config);

    // Chat (não-stream)
    const msg = [
      { role: 'system', content: 'Você é um assistente técnico, responda em PT-BR de forma objetiva.' },
      { role: 'user', content: 'Diga "ok" e um haiku de 1 linha.' }
    ];
    const answer = await ai.chat(msg, { max_tokens: 64 });
    console.log('\n[chat]', answer);

    // Embeddings
    const embs = await ai.embed(['bolo de cenoura fofinho', 'risoto de cogumelos cremoso']);
    console.log('\n[embeddings] shape:', embs.map(v => v.length));

    // Streaming
    console.log('\n[stream] iniciando...');
    let acc = '';
    for await (const chunk of ai.chatStream([{ role: 'user', content: 'Explique em 1 frase o que é um RAG.' }])) {
      acc += chunk;
      process.stdout.write(chunk);
    }
    console.log('\n[stream] fim.');
  } catch (err) {
    console.error('[erro]', err);
    process.exit(1);
  }
})();
