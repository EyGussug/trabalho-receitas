async function _csrf(){ const r=await fetch('/api/csrf',{credentials:'include'}); return (await r.json()).csrfToken; }
function badge(s){ if(s==null) return ''; if(s>0.4) return '🙂'; if(s<-0.4) return '☹️'; return '😐'; }
function intent(i){ return i||'—'; }

async function loadComments(id){
  const r=await fetch(`/api/recipes/${id}/comments`,{credentials:'include'});
  const {comments}=await r.json(); const ul=document.querySelector('#clist'); ul.innerHTML='';
  comments.forEach(c=>{
    const li=document.createElement('li');
    li.innerHTML=`<small>${new Date(c.created_at).toLocaleString()} · ${c.user_key}</small><br>
      <span>${badge(c.sentiment)}</span> <em>${intent(c.intent)}</em><br>${c.body}`;
    if(c.toxicity) li.style.borderLeft='4px solid #f33';
    ul.appendChild(li);
  });
}

document.addEventListener('DOMContentLoaded', ()=>{
  const box=document.querySelector('#comments'); if(!box) return;
  const id=box.dataset.recipeId; loadComments(id);
  const f=document.querySelector('#cform');
  f.addEventListener('submit', async e=>{
    e.preventDefault(); const body=f.body.value.trim(); if(!body) return;
    const r=await fetch(`/api/recipes/${id}/comments`,{
      method:'POST',credentials:'include',
      headers:{'Content-Type':'application/json','X-CSRF-Token':await _csrf()},
      body:JSON.stringify({body})
    });
    const j=await r.json(); if(j.ok){ f.body.value=''; loadComments(id); } else alert(j.error||'erro');
  });
});
