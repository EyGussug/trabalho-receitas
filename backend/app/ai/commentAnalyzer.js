const NEG = ['ruim','horrível','péssimo','sal','doce demais','queimou','cru','deu errado','não presta','lixo','detestei','odiei'];
const POS = ['ótimo','perfeito','excelente','maravilhoso','gostei','amei','funcionou','delícia','top','deu certo','aprovado'];
const TOX = ['idiota','burro','porcaria','merda','inútil','bosta','imbecil'];

const INTENTS = [
  { label: 'bug',    keys: ['erro','errado','medidas','passo','tempo de forno','não funciona'] },
  { label: 'pedido', keys: ['poderia','adicionar','sem glúten','vegana','substituir','variação','opção'] },
  { label: 'dúvida', keys: ['como','posso','qual o tempo','não entendi','por quê','duvida','ajuda'] },
  { label: 'elogio', keys: POS },
];

function score(text, words) {
  const t = ' ' + text.normalize('NFD').toLowerCase() + ' ';
  return words.reduce((a,w)=> a + (t.includes(' '+w+' ')?1:0), 0);
}

function analyzeComment(text) {
  const sPos = score(text, POS);
  const sNeg = score(text, NEG);
  const toxicity = score(text, TOX) > 0;
  let sentiment = 0;
  if (sPos + sNeg > 0) sentiment = (sPos - sNeg) / (sPos + sNeg);
  let intent = 'outro', best = 0;
  for (const it of INTENTS) {
    const sc = score(text, it.keys);
    if (sc > best) { best = sc; intent = it.label; }
  }
  if (best === 0 && sentiment > 0.4) intent = 'elogio';
  return { sentiment, toxicity, intent };
}

module.exports = { analyzeComment };
