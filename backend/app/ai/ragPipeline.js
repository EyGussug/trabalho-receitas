// backend/app/ai/ragPipeline.js
require('dotenv').config();
const { chat, chatStream, embed } = require('./llamaClient');
const store = require('./vectorStore');

const K_DEFAULT = Number(process.env.AI_TOPK_DOCS || 3);

function squeeze(text, max=900) {
  const t = text
    // remove navegação/rodapé comuns
    .replace(/Receitinhas do Gussug[\s\S]*?Entrar/gi, '')
    .replace(/© 20\d{2} Receitinhas[\s\S]*$/gi, '')
    // destaca só o que importa
    .replace(/(Ingredientes|Massa|Cobertura|Modo de preparo|Preparo)/gi, '\n$1\n')
    .replace(/\s{3,}/g, ' ')
    .trim();
  return t.length > max ? t.slice(0, max) + '…' : t;
}


function buildPrompt({ question, contexts }) {
  const header =
`Você é o assistente do site "Gussug Cozinha".
Responda EXCLUSIVAMENTE em PT-BR. Seja objetivo e use listas numeradas quando fizer sentido.
Use SOMENTE o CONTEXTO. Se algo não estiver no contexto, diga que não está.
Não inclua "Fontes:" na resposta (a aplicação mostra). Não invente números.`;

  const ctx = contexts.map((c, i) => {
    const where = `${c.title || '(sem título)'} — ${c.path} #${c.chunkIndex}`;
    return `[#${i+1} :: ${where}]\n${squeeze(c.content)}`; // ← usa o squeeze()
  }).join('\n\n');

  const user =
`CONTEXTO:
${ctx}

PERGUNTA: ${question}
INSTRUÇÕES: Responda apenas em PT-BR, clara e diretamente.`;

  return [
    { role: 'system', content: header },
    { role: 'assistant', content: 'Entendido. Responderei em PT-BR, de forma objetiva.' },
    { role: 'user', content: user },
  ];
}

async function retrieve(question, k = K_DEFAULT) {
  const [qv] = await embed([question]);
  const rows = await store.similaritySearch({ queryEmbedding: qv, k });
  return rows;
}

async function * answerStream({ question, k = K_DEFAULT }) {
  const contexts = await retrieve(question, k);
  const messages = buildPrompt({ question, contexts });
  yield { type: 'meta', contexts };
  for await (const chunk of chatStream(messages)) {
    yield { type: 'chunk', text: chunk };
  }
  yield { type: 'done' };
}
async function answerOnce({ question, k = K_DEFAULT, lang = 'pt-BR' }) {
  // 1) Recupera os contextos via RAG
  const contexts = await retrieve(question, k);

  // 2) Monta o prompt (por enquanto ignoramos "lang", mas mantemos no contrato)
  const messages = buildPrompt({ question, contexts });

  // 3) Faz uma chamada "não-streaming" para o modelo
  const answer = await chat(messages, {});

  // 4) Monta a lista de fontes para o front mostrar
  const sources = contexts.map((c) => {
    const title = c.title || '(sem título)';
    if (c.path) return `${title} — ${c.path}`;
    return title;
  });

  return { answer, sources };
}

module.exports = { retrieve, answerStream, answerOnce };

