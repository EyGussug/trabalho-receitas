// helpers
const qs  = (s, r=document)=>r.querySelector(s);
const qsa = (s, r=document)=>Array.from(r.querySelectorAll(s));
const fmt = (n, d=2)=> (n==null? '—' : Number(n).toFixed(d));
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));

async function getCSRF(){
  const r = await fetch('/api/csrf', { credentials:'include' });
  if(!r.ok) throw new Error('csrf');
  const j = await r.json();
  return j.csrfToken;
}

async function getJSON(url){
  const r = await fetch(url, { credentials:'include' });
  if(r.status===401||r.status===403){ window.location.href='/login.html'; return null; }
  if(!r.ok) throw new Error('http '+r.status);
  return r.json();
}

function starBar(avg, n){
  const pct = clamp((avg||0)/5,0,1)*100;
  return `
  <div class="stars-row" title="${fmt(avg,2)} / 5">
    <div class="stars-bg">★★★★★</div>
    <div class="stars-fg" style="width:${pct}%">★★★★★</div>
    <small class="muted">(${n} avaliações)</small>
  </div>`;
}

function trendPill(delta){
  if(delta==null) return '<span class="pill">Δ —</span>';
  const cls = delta>0 ? 'up' : (delta<0 ? 'down' : '');
  const sym = delta>0 ? '▲' : (delta<0 ? '▼' : '•');
  return `<span class="pill ${cls}" title="média 7d - 28d">${sym} ${fmt(delta,2)}</span>`;
}

function kpi(label, value){
  return `<div class="kpi"><div class="kpi-label">${label}</div><div class="kpi-value">${value}</div></div>`;
}

function card(item){
  const w = Math.round((item.wilson_lower||0)*100);
  return `
  <article class="card" data-id="${item.recipe_id}">
    <header class="row between">
      <h3 class="h3">${item.title}</h3>
      <span class="score" title="Health Score">${item.health_score ?? '—'}</span>
    </header>
    ${starBar(item.avg_stars, item.ratings_count)}
    <div class="row gap wrap">
      ${kpi('Wilson', w)}
      ${kpi('Média 7d', fmt(item.last7_avg))}
      ${kpi('Média 28d', fmt(item.last28_avg))}
      ${trendPill(item.delta_7d_28d)}
      ${kpi('Sent.30d', fmt(item.sentiment_30d))}
      ${kpi('Tox%', item.toxicity_rate_30d==null? '—' : Math.round(item.toxicity_rate_30d*100)+'%')}
      <button class="btn sm see" data-id="${item.recipe_id}">Ver detalhes</button>
    </div>
  </article>`;
}

function drawAxes(ctx, w, h, pad){
  ctx.strokeStyle = '#ccc';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(pad, h-pad); ctx.lineTo(w-pad, h-pad); // x
  ctx.moveTo(pad, h-pad); ctx.lineTo(pad, pad);     // y
  ctx.stroke();
}

function drawBars(canvas, hist){
  const ctx = canvas.getContext('2d');
  const w=canvas.width, h=canvas.height, pad=40;
  ctx.clearRect(0,0,w,h);
  drawAxes(ctx,w,h,pad);

  const keys=['1','2','3','4','5'];
  const vals=keys.map(k=>hist?.[k]||0);
  const max = Math.max(1, ...vals);
  const barW = (w-2*pad) / keys.length * 0.6;
  keys.forEach((k,i)=>{
    const x = pad + (i+0.5)*(w-2*pad)/keys.length - barW/2;
    const hh = (h-2*pad) * (vals[i]/max);
    const y = h - pad - hh;
    ctx.fillStyle = '#4a90e2';
    ctx.fillRect(x, y, barW, hh);
    ctx.fillStyle='#666';
    ctx.textAlign='center'; ctx.font='12px system-ui';
    ctx.fillText(k, x+barW/2, h-pad+14);
  });
}

function drawSeries(canvas, series){
  const ctx = canvas.getContext('2d');
  const w=canvas.width, h=canvas.height, pad=40;
  ctx.clearRect(0,0,w,h); drawAxes(ctx,w,h,pad);

  const points = series?.map((s,i)=>({x:i, avg:s.avg, n:s.n, sent:s.sent}))||[];
  const n = points.length || 1;
  const xScale = (w-2*pad)/(n-1 || 1);

  // linha de média de estrelas (escala 0..5)
  ctx.strokeStyle='#2c7';
  ctx.lineWidth=2; ctx.beginPath();
  points.forEach((p,i)=>{
    const x=pad+i*xScale;
    const y= h-pad - (p.avg??0)/5*(h-2*pad);
    if(i===0) ctx.moveTo(x,y); else ctx.lineTo(x,y);
  });
  ctx.stroke();
  // pontos
  ctx.fillStyle='#2c7';
  points.forEach((p,i)=>{
    if(p.avg==null) return;
    const x=pad+i*xScale;
    const y= h-pad - (p.avg??0)/5*(h-2*pad);
    ctx.beginPath(); ctx.arc(x,y,2.5,0,Math.PI*2); ctx.fill();
  });

  // barras de volume (n) no fundo
  const maxN = Math.max(1, ...points.map(p=>p.n||0));
  points.forEach((p,i)=>{
    const x = pad+i*xScale;
    const wh = (h-2*pad)*(p.n||0)/maxN * 0.25; // 25% da altura
    const y = h-pad - wh;
    ctx.fillStyle='rgba(100,100,160,.35)';
    ctx.fillRect(x-3, y, 6, wh);
  });

  // linha de sentimento (-1..+1) mapeado para 0..1
  ctx.strokeStyle='#e67'; ctx.lineWidth=1.5; ctx.beginPath();
  points.forEach((p,i)=>{
    const x=pad+i*xScale;
    const sN = p.sent==null ? null : (p.sent+1)/2;
    const y= h-pad - (sN??0.5)*(h-2*pad);
    if(i===0) ctx.moveTo(x,y); else ctx.lineTo(x,y);
  });
  ctx.stroke();
}

function renderIntentBox(el, counts, examples){
  const keys=['elogio','dúvida','pedido','bug','outro'];
  el.innerHTML = keys.map(k=>{
    const c = counts?.[k] || 0;
    const ex = (examples?.[k==='dúvida'?'duvida':k]||[]).map(e=>`<li>${e.t}</li>`).join('');
    return `<div class="intent-item">
      <div class="intent-head"><strong>${k}</strong> <span class="muted">(${c})</span></div>
      ${ex? `<ul class="intent-list">${ex}</ul>` : '<div class="muted">—</div>'}
    </div>`;
  }).join('');
}
async function doLogout() {
  try {
    const r = await fetch('/api/csrf', { credentials: 'include' });
    const { csrfToken } = await r.json();
    await fetch('/api/auth/logout', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': csrfToken },
      credentials: 'include'
    });
    location.href = '/login.html';
  } catch (e) {
    console.error('logout failed', e);
  }
}

document.getElementById('btn-logout')?.addEventListener('click', (ev) => {
  ev.preventDefault();
  doLogout();
});


async function main(){
  const cardsEl = qs('#cards');
  const itemsRes = await getJSON('/api/ai/insights');
  if(!itemsRes) return;
  const items = itemsRes.items||[];

  // preencher cards
  cardsEl.innerHTML = items.map(card).join('');

  // selects do comparador
  const selA=qs('#selA'), selB=qs('#selB');
  [selA, selB].forEach(sel=>{
    sel.innerHTML = items.map(i=>`<option value="${i.recipe_id}">${i.title}</option>`).join('');
  });
  if(items.length){ selA.value=items[0].recipe_id; selB.value=items[Math.min(1,items.length-1)].recipe_id; }
  const loadA = async ()=>{
    const id = selA.value;
    const d = await getJSON(`/api/ai/insights/${id}`);
    if(!d) return;
    qs('#titleA').textContent = d.title;
    drawBars(qs('#histA'), d.stars_hist);
    drawSeries(qs('#seriesA'), d.series_30d);
    renderIntentBox(qs('#intentsA'), d.intent_counts, d.intent_examples);
  };
  const loadB = async ()=>{
    const id = selB.value;
    const d = await getJSON(`/api/ai/insights/${id}`);
    if(!d) return;
    qs('#titleB').textContent = d.title;
    drawBars(qs('#histB'), d.stars_hist);
    drawSeries(qs('#seriesB'), d.series_30d);
    renderIntentBox(qs('#intentsB'), d.intent_counts, d.intent_examples);
  };
  selA.addEventListener('change', loadA);
  selB.addEventListener('change', loadB);
  await loadA(); await loadB();

  // detalhe por receita (botões "Ver detalhes")
  cardsEl.addEventListener('click', async (ev)=>{
    const btn = ev.target.closest('.see');
    if(!btn) return;
    const id = btn.dataset.id;
    const d = await getJSON(`/api/ai/insights/${id}`);
    if(!d) return;
    const box = qs('#detail');
    box.innerHTML = `
      <div class="detail-card">
        <header class="row between">
          <h3 class="h3">${d.title}</h3>
          <span class="score">${d.health_score ?? '—'}</span>
        </header>
        ${starBar(d.avg_stars, d.ratings_count)}
        <div class="row gap wrap">
          ${kpi('Wilson', Math.round((d.wilson_lower||0)*100))}
          ${kpi('Δ7d-28d', fmt(d.delta_7d_28d))}
          ${kpi('Sent.30d', fmt(d.sentiment_30d))}
          ${kpi('Tox%', d.toxicity_rate_30d==null? '—' : Math.round(d.toxicity_rate_30d*100)+'%')}
          <small class="muted">Atualizado em: ${new Date(d.computed_at).toLocaleString()}</small>
        </div>
        <div class="row wrap gap">
          <div>
            <h4 class="h4">Histograma de estrelas</h4>
            <canvas id="histD" width="600" height="300"></canvas>
          </div>
          <div>
            <h4 class="h4">Série 30 dias (★, volume, sentimento)</h4>
            <canvas id="seriesD" width="600" height="300"></canvas>
          </div>
        </div>
        <div class="row wrap gap">
          <div class="intent-box" id="intentsD"></div>
        </div>
      </div>`;
    drawBars(qs('#histD'), d.stars_hist);
    drawSeries(qs('#seriesD'), d.series_30d);
    renderIntentBox(qs('#intentsD'), d.intent_counts, d.intent_examples);
    box.scrollIntoView({ behavior:'smooth', block:'start' });
  });

  // recompute
  const btn = qs('#btn-recompute');
  const status = qs('#recompute-status');
  btn.addEventListener('click', async ()=>{
    btn.disabled = true; status.textContent = 'Recalculando...';
    try{
      const token = await getCSRF();
      const r = await fetch('/api/ai/insights/recompute', {
        method:'POST', credentials:'include',
        headers:{ 'X-CSRF-Token': token }
      });
      if(!r.ok){ throw new Error('recompute failed'); }
      status.textContent = 'Pronto. Atualizando...';
      // recarrega lista
      const itemsRes2 = await getJSON('/api/ai/insights');
      if(itemsRes2){
        const items2 = itemsRes2.items||[];
        cardsEl.innerHTML = items2.map(card).join('');
      }
      status.textContent = 'Atualizado.';
    }catch(e){
      status.textContent = 'Erro ao recalcular.';
      console.error(e);
    }finally{
      btn.disabled = false;
      setTimeout(()=> status.textContent='', 3000);
    }
  });
}

document.addEventListener('DOMContentLoaded', main);
