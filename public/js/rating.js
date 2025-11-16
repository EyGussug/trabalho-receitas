async function _csrf(){ const r=await fetch('/api/csrf',{credentials:'include'}); return (await r.json()).csrfToken; }
async function _getAgg(id){ const r=await fetch(`/api/recipes/${id}/rating`,{credentials:'include'}); return r.json(); }
async function _postRate(id,stars){
  const r=await fetch(`/api/recipes/${id}/rate`,{
    method:'POST',credentials:'include',
    headers:{'Content-Type':'application/json','X-CSRF-Token':await _csrf()},
    body:JSON.stringify({stars})
  }); return r.json();
}
function mountStars(el, mine){
  el.querySelectorAll('.stars span').forEach(sp=>{
    const s=+sp.dataset.s; sp.classList.toggle('on', mine && s<=mine);
    sp.onclick=async ()=>{
      const id=el.dataset.recipeId; const res=await _postRate(id,s);
      if(res.ok){ mountStars(el, s);
        if(res.metrics){ el.querySelector('.agg').textContent =
          `média: ${res.metrics.avg_stars.toFixed(2)} (${res.metrics.ratings_count} avaliações)`; }
      } else alert(res.error||'erro');
    };
  });
}
document.addEventListener('DOMContentLoaded', async ()=>{
  document.querySelectorAll('[data-recipe-id]').forEach(async box=>{
    const id=box.dataset.recipeId; const {mine,metrics}=await _getAgg(id);
    mountStars(box, mine);
    if(metrics) box.querySelector('.agg').textContent =
      `média: ${metrics.avg_stars.toFixed(2)} (${metrics.ratings_count} avaliações)`;
  });
});
