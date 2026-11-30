/* Vocab admin — sets overview + certificate register */
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const api=async(u,o={})=>{const r=await fetch(u,{...o,headers:{'Content-Type':'application/json'}});const j=await r.json().catch(()=>({}));if(!r.ok)throw new Error(j.error||r.status);return j};
let tt;const toast=m=>{const e=$('#toast');e.textContent=m;e.classList.add('show');clearTimeout(tt);tt=setTimeout(()=>e.classList.remove('show'),2600)};

async function loadSets(){
  try{const j=await api('/api/sets');$('#sN').textContent=j.total.toLocaleString()+' words';
    $('#sL').innerHTML=j.sets.map(s=>`<div class="u"><div><b>${esc(s.title)}</b><br><small>${esc(s.desc)}</small></div><div class="r" style="font-size:18px;color:var(--fg)">${s.count.toLocaleString()}</div></div>`).join('')}
  catch(e){$('#sL').innerHTML=`<p class="empty">${esc(e.message)}</p>`}
}
let C=[];
async function loadCerts(){C=await api('/api/certs');drawCerts()}
function drawCerts(){
  const q=$('#cQ').value.trim().toLowerCase(),l=C.filter(c=>!q||(c.code+' '+c.name).toLowerCase().includes(q));
  $('#cN').textContent=C.length+' registered';
  $('#cL').innerHTML=l.map(c=>`<div class="f"><div><b>${esc(c.name)}</b><br><small>${esc(c.code)} · ${c.total.toLocaleString()} words${c.issued?' · issued '+esc(c.issued):''}${c.contact?' · '+esc(c.contact):''}</small></div><div class="n"><small>registered</small><br><span class="mut">${new Date(c.registered).toLocaleDateString()}</span></div><button class="btn wn" data-del="${esc(c.code)}">Remove</button></div>`).join('')||'<p class="empty">No certificates yet.</p>';
}
$('#cQ').oninput=drawCerts;
const form=()=>Object.fromEntries(new FormData($('#cF')));
$('#cV').onclick=async()=>{const r=await api('/api/certs/verify',{method:'POST',body:JSON.stringify(form())});$('#cR').innerHTML=r.ok?`<span style="color:var(--olive2)">Valid ✓ ${esc(r.name)} · ${r.total.toLocaleString()} words</span>`:`<span class="err">${esc(r.why)}</span>`};
$('#cF').onsubmit=async e=>{e.preventDefault();try{await api('/api/certs',{method:'POST',body:JSON.stringify(form())});toast('Certificate registered');e.target.reset();$('#cR').textContent='';loadCerts()}catch(err){$('#cR').innerHTML=`<span class="err">${esc(err.message)}</span>`}};
$('#cL').onclick=async e=>{const b=e.target.closest('[data-del]');if(!b||!confirm('Remove '+b.dataset.del+'?'))return;await api('/api/certs/'+encodeURIComponent(b.dataset.del),{method:'DELETE'});loadCerts()};
loadSets();loadCerts();