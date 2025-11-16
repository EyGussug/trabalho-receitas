async function _csrf(){ const r=await fetch('/api/csrf',{credentials:'include'}); return (await r.json()).csrfToken; }
async function fetchNotifs(){ const r=await fetch('/api/notifications',{credentials:'include'}); return r.json(); }
async function readNotif(id){
  await fetch(`/api/notifications/${id}/read`,{
    method:'POST',credentials:'include',
    headers:{'Content-Type':'application/json','X-CSRF-Token':await _csrf()}
  });
}
function renderItem(n){
  const div=document.createElement('div'); let txt='';
  if(n.type==='contrarian'){ const p=n.payload; txt=`Você deu ${p.yourStars}★ numa receita com média ${p.crowdAvg.toFixed(2)}★.`; }
  else if(n.type==='digest'&&n.payload?.kind==='feedback_hint'){ txt='Novos comentários em uma receita que você viu.'; }
  else if(n.type==='admin_alert'){ txt='[Admin] comentário potencialmente problemático.'; }
  else { txt=`Notificação: ${n.type}`; }
  div.textContent=txt; div.onclick=async()=>{ await readNotif(n.id); div.style.opacity=.5; }; return div;
}
async function refresh(){
  try{ const {items}=await fetchNotifs(); const pop=document.querySelector('#notif-pop');
    pop.innerHTML=''; items.forEach(n=> pop.appendChild(renderItem(n))); }catch{}
}
document.addEventListener('DOMContentLoaded', ()=>{
  const bell=document.querySelector('#bell'), pop=document.querySelector('#notif-pop');
  if(!bell||!pop) return; bell.onclick=()=> pop.classList.toggle('hidden');
  refresh(); setInterval(refresh,30000);
});
