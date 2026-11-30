/* Vocab — Korean vocabulary, fully offline. 7 built-in sets (TOPIK 1–6 + Native Korean).
   Hold = see the back · release = front · swipe = next / previous (loops).
   The app only opens with the internet OFF.                                              */
(()=>{
const CAP=(window.Capacitor&&Capacitor.Plugins)||{},NATIVE=!!(window.Capacitor&&Capacitor.isNativePlatform&&Capacitor.isNativePlatform());
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=n=>Number(n||0).toLocaleString('en-US');
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const debounce=(f,ms)=>{let t;return(...a)=>{clearTimeout(t);t=setTimeout(()=>f(...a),ms)}};
const hap=(s='LIGHT')=>{try{CAP.Haptics&&CAP.Haptics.impact({style:s})}catch{}};
const SITE='odilxanivichinkorea.com',TG='https://t.me/odilxanivich';
const POS={n:'noun',v:'verb',a:'adjective',ad:'adverb',pr:'pronoun',nu:'number',de:'determiner',in:'interjection',ex:'expression',id:'idiom',sl:'slang',pa:'particle',co:'conjunction',dn:'dependent noun',pv:'proverb',di:'dialect'};
const DAILY=5;
const DEV=/[?&]dev=1/.test(location.search);       // web preview only: skip the internet lock
function openLink(url){if(!/^https:\/\//.test(url||''))return;if(NATIVE)location.href=url;else window.open(url,'_blank','noopener')}
document.addEventListener('click',e=>{const a=e.target.closest('[data-url]');if(a){e.preventDefault();e.stopPropagation();openLink(a.dataset.url)}},true);

/* ---------- state ---------- */
const DEF={name:'',fav:{},known:{},pos:{},filter:'all',rate:1,voice:'auto',swipe:'right',order:'seq',seed:0,mile:0,day:'',seen:0,cert:null};
let S=JSON.parse(JSON.stringify(DEF)),INDEX=[],sets=new Map(),deck=[],idx=0,online=false,anim=false;
const save=debounce(()=>V.put('state.json',S).catch(()=>{}),350);
const savePos=()=>{S.pos[S.filter]=idx;save()};
const cur=()=>deck[idx];
const CORE=()=>INDEX.filter(s=>!s.extra);                  // extra sets (e.g. Native Shibal) stay out of All words + certificate
const isCore=k=>{const s=INDEX.find(x=>x.id===k.slice(0,k.lastIndexOf('-')));return!s||!s.extra};
const TOTAL=()=>CORE().reduce((a,s)=>a+s.count,0);
const knownCount=()=>Object.keys(S.known).filter(isCore).length;
const today=()=>new Date().toISOString().slice(0,10);

async function loadAll(){                         // sets ship inside the app (www/sets)
  INDEX=(await (await fetch('sets/index.json')).json()).sets;
  for(const s of INDEX){const d=await (await fetch('sets/'+s.file)).json();sets.set(s.id,d)}
}
function rng(seed){return()=>{seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function build(keepKey){
  if(!['all','fav'].includes(S.filter)&&!sets.has(S.filter))S.filter='all';
  const f=S.filter,out=[];
  for(const s of INDEX){
    if(f!=='all'&&f!=='fav'&&f!==s.id)continue;
    if(f==='all'&&s.extra)continue;
    const set=sets.get(s.id);if(!set)continue;
    for(const it of set.items){if(S.known[it.id]||(f==='fav'&&!S.fav[it.id]))continue;out.push({k:it.id,s:set,it})}
  }
  if(S.order==='shuffle'){const r=rng(S.seed);for(let i=out.length-1;i>0;i--){const j=r()*(i+1)|0;[out[i],out[j]]=[out[j],out[i]]}}
  deck=out;
  idx=Math.min(S.pos[f]||0,Math.max(0,deck.length-1));
  if(keepKey){const j=deck.findIndex(d=>d.k===keepKey);if(j>=0)idx=j}
  paint();
}

/* ---------- paint ---------- */
const filterName=()=>S.filter==='all'?'All words':S.filter==='fav'?'Saved':(sets.get(S.filter)||{}).title||'All words';
function fit(w){const L=[...w].length,k=Math.min(1,innerWidth/390);return Math.round(Math.max(30,Math.min(84,310/Math.max(L,1)))*k)}
function paint(){
  const n=deck.length;
  $('#selT').textContent=filterName();
  $('#selN').textContent=n?fmt(n)+' left':'';
  $('#cnt').textContent=n?`${fmt(idx+1)} / ${fmt(n)}  ·  today ${Math.min(S.seen,DAILY)}/${DAILY}`:'';
  $('#barI').style.width=n?((idx+1)/n*100)+'%':'0';
  paintCard();paintActs();
}
function paintCard(){
  const d=cur(),F=$('#front'),B=$('#back');
  document.body.classList.toggle('empty',!d);
  if(!d){F.innerHTML=emptyHTML();B.innerHTML='';return}
  const it=d.it,tag=`${esc(d.s.title)} · ${esc(POS[it.pos]||it.pos||'')}`;
  F.innerHTML=`<div class="tag">${tag}</div><div class="word" lang="ko" style="font-size:${fit(it.word)}px">${esc(it.word)}</div>${it.pron?`<div class="pron">${esc(it.pron)}</div>`:''}`;
  B.innerHTML=`<div class="tag">${tag}</div><div class="mean">${esc(it.en)}</div>
    <div class="tr"><p lang="uz"><small>UZ</small>${esc(it.uz)}</p><p lang="ru"><small>RU</small>${esc(it.ru)}</p></div>
    ${it.def?`<p class="def">${esc(it.def)}</p>`:''}
    ${it.ex?`<div class="ex"><p lang="ko">${esc(it.ex)}</p>${it.exEn?`<p class="tx">${esc(it.exEn)}</p>`:''}</div>`:''}`;
}
function emptyHTML(){
  if(S.filter==='fav')return`<div class="none"><h2>No saved words</h2><p>Tap the heart under any word to keep it here.</p><button class="btn" data-go="all" style="width:200px">All words</button></div>`;
  if(knownCount()>=TOTAL()&&CORE().length>=7)return`<div class="none"><h2>All ${fmt(TOTAL())} words</h2><p>You finished every set. Your certificate is ready.</p><button class="btn pri" data-go="cert" style="width:240px">See certificate</button></div>`;
  return`<div class="none"><h2>${esc(filterName())} is done</h2><p>Every word in this set is learned. Keep going with the rest.</p><button class="btn pri" data-go="all" style="width:240px">All words</button></div>`;
}
function paintActs(){const d=cur(),on=!!(d&&S.fav[d.k]);$('#aFav').classList.toggle('on',on);$('#aFav span').textContent=on?'Saved':'Save'}
function paintMe(){$('#meT').textContent=(S.name||'Profile').split(' ')[0].slice(0,12)}

/* ---------- toast ---------- */
let tt;
function toast(msg,undo,label='Undo'){
  const e=$('#toast');e.innerHTML=`<span>${esc(msg)}</span>${undo?`<button>${esc(label)}</button>`:''}`;e.classList.add('show');
  if(undo)e.querySelector('button').onclick=()=>{e.classList.remove('show');undo()};
  clearTimeout(tt);tt=setTimeout(()=>e.classList.remove('show'),undo?4200:2400);
}

/* ---------- daily goal: 5 words before closing ---------- */
function countSeen(){if(S.day!==today()){S.day=today();S.seen=0}S.seen++;save();if(S.seen===DAILY){toast(`${DAILY} words today. Nice work`);hap('MEDIUM')}}

/* ---------- motion ---------- */
const card=$('#card'),stage=$('#stage');
function setT(tr,op,ms){card.style.transition=ms?`transform ${ms}ms cubic-bezier(.2,.8,.2,1),opacity ${ms}ms`:'none';card.style.transform=tr;card.style.opacity=op}
const nextDir=()=>S.swipe==='right'?1:-1;
async function go(step,dx){
  if(deck.length<1||anim)return;
  if(deck.length===1){setT('none',1,220);return}
  anim=true;Speech.stop();
  const W=stage.clientWidth,exit=dx?Math.sign(dx):step*nextDir();
  setT(`translateX(${exit*W*.85}px) rotate(${exit*7}deg)`,0,210);await wait(190);
  idx=(idx+step+deck.length)%deck.length;savePos();if(step>0)countSeen();paint();
  setT(`translateX(${-exit*W*.3}px)`,0,0);void card.offsetWidth;
  setT('none',1,300);await wait(260);anim=false;
}
function flip(on){stage.classList.toggle('flip',on);if(on)hap()}
let g=null;
stage.addEventListener('pointerdown',e=>{
  if(e.target.closest('button')||!deck.length||anim||g)return;
  try{stage.setPointerCapture(e.pointerId)}catch{}
  g={id:e.pointerId,x:e.clientX,y:e.clientY,t:performance.now(),dx:0,drag:false,flip:false};
  g.ft=setTimeout(()=>{if(g&&!g.drag){g.flip=true;flip(true)}},70);
});
stage.addEventListener('pointermove',e=>{
  if(!g||e.pointerId!==g.id)return;
  g.dx=e.clientX-g.x;const dy=e.clientY-g.y;
  if(!g.drag&&Math.abs(g.dx)>10&&Math.abs(g.dx)>Math.abs(dy)*1.2){g.drag=true;clearTimeout(g.ft);if(g.flip){g.flip=false;flip(false)}}
  if(g.drag)setT(`translateX(${g.dx}px) rotate(${g.dx/36}deg)`,Math.max(.25,1-Math.abs(g.dx)/(stage.clientWidth*1.2)),0);
});
function end(e){
  if(!g||e.pointerId!==g.id)return;
  clearTimeout(g.ft);const G=g;g=null;
  if(G.flip)flip(false);
  if(!G.drag)return;
  const v=G.dx/Math.max(1,performance.now()-G.t);
  if(Math.abs(G.dx)>stage.clientWidth*.2||Math.abs(v)>.55)go(Math.sign(G.dx)*nextDir(),G.dx);else setT('none',1,240);
}
stage.addEventListener('pointerup',end);stage.addEventListener('pointercancel',end);stage.addEventListener('lostpointercapture',end);
addEventListener('contextmenu',e=>e.preventDefault());

/* ---------- three actions ---------- */
$('#aFav').onclick=()=>{const d=cur();if(!d)return;if(S.fav[d.k])delete S.fav[d.k];else{S.fav[d.k]=Date.now();hap('MEDIUM')}save();paintActs()};
$('#aSay').onclick=async()=>{
  const d=cur();if(!d)return;const b=$('#aSay');
  if(b.classList.contains('play')){Speech.stop();return b.classList.remove('play')}
  b.classList.add('play');
  try{await Speech.say(d.it.word,'ko',{rate:S.rate,voice:S.voice,online:false})}
  catch(e){if(Speech.native&&!(await Speech.has('ko')))toast('No Korean voice on this phone',()=>Speech.install(),'Install');else toast(e.message||'Voice unavailable')}
  b.classList.remove('play');
};
$('#aKnow').onclick=async()=>{
  const d=cur();if(!d||anim)return;anim=true;hap('MEDIUM');Speech.stop();
  setT('translateY(-40px) scale(.96)',0,230);await wait(210);
  S.known[d.k]=Date.now();countSeen();const at=idx;deck.splice(idx,1);if(idx>=deck.length)idx=0;savePos();
  setT('translateY(24px)',0,0);paint();void card.offsetWidth;setT('none',1,300);await wait(260);anim=false;
  toast('Marked as known',()=>{delete S.known[d.k];deck.splice(at,0,d);idx=at;savePos();paint()});
  checkMile();
};

/* ---------- milestones + certificate ---------- */
const MILES=[100,500,1000,2000,4000,6000,8000,10000,12000];
function checkMile(){
  const n=knownCount();
  if(n>=TOTAL()&&TOTAL()&&CORE().length>=7){if(!S.cert)makeCert().then(()=>{$('#toast').classList.remove('show');setTimeout(pageCert,500)});return}
  const m=MILES.filter(x=>x<=n).pop();if(m&&m>(S.mile||0)){S.mile=m;save();setTimeout(()=>showMile(m),450)}
}
function showMile(n){
  L.mile.innerHTML=`<div class="mw"><small class="ey">Milestone</small><b class="mn" id="mN">0</b><p>words learned</p>
    <span class="mut">${fmt(TOTAL()-n)} to go until your certificate.</span></div>
    <div class="mb"><button class="btn" id="mOk">Continue</button></div>`;
  $('#toast').classList.remove('show');open('mile');hap('HEAVY');
  const t0=performance.now(),el=$('#mN'),tick=t=>{const k=Math.min(1,(t-t0)/900);el.textContent=fmt(Math.round(n*(1-Math.pow(1-k,3))));if(k<1)requestAnimationFrame(tick)};requestAnimationFrame(tick);
  $('#mOk').onclick=()=>close('mile');
}
// Certificate id: random part + signature. The admin panel recomputes the signature to verify it.
const CERT_KEY='vocab·odilxanivichinkorea·2026';
const B32='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
async function sig(id,name,total){
  const h=new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(`${CERT_KEY}|${id}|${name.trim().toUpperCase()}|${total}`)));
  return [...h.slice(0,5)].map(b=>B32[b%32]).join('');
}
async function makeCert(){
  const r=crypto.getRandomValues(new Uint8Array(6)),id=[...r].map(b=>B32[b%32]).join('');
  const total=TOTAL(),code=`VC-${id}-${await sig(id,S.name,total)}`;
  S.cert={code,name:S.name,total,date:new Date().toISOString().slice(0,10)};save();
}
function code128(text){   // Code 128-B barcode as SVG
  const P='212222 222122 222221 121223 121322 131222 122213 122312 132212 221213 221312 231212 112232 122132 122231 113222 123122 123221 223211 221132 221231 213212 223112 312131 311222 321122 321221 312212 322112 322211 212123 212321 232121 111323 131123 131321 112313 132113 132311 211313 231113 231311 112133 112331 132131 113123 113321 133121 313121 211331 231131 213113 213311 213131 311123 311321 331121 312113 312311 332111 314111 221411 431111 111224 111422 121124 121421 141122 141221 112214 112412 122114 122411 142112 142211 241211 221114 413111 241112 134111 111242 121142 121241 114212 124112 124211 411212 421112 421211 212141 214121 412121 111143 111341 131141 114113 114311 411113 411311 113141 114131 311141 411131 211412 211214 211232 2331112'.split(' ');
  let codes=[104],sum=104;[...text].forEach((c,i)=>{const v=c.charCodeAt(0)-32;codes.push(v);sum+=v*(i+1)});codes.push(sum%103,106);
  let x=10,bars='';for(const c of codes){const p=P[c];for(let i=0;i<p.length;i++){const w=+p[i]*2;if(i%2===0)bars+=`<rect x="${x}" y="0" width="${w}" height="60"/>`;x+=w}}
  return`<svg viewBox="0 0 ${x+10} 60" class="bc" preserveAspectRatio="none">${bars}</svg>`;
}
function pageCert(){
  const c=S.cert;
  if(!c)return page('Certificate',`<div class="pf"><h2>${fmt(TOTAL()-knownCount())} words to go</h2><p class="mut">Finish all 7 sets to receive your certificate from Vocab and ${SITE}.</p></div>
    <div class="stats"><div><b>${fmt(knownCount())}</b><small>Known</small></div><div><b>${fmt(TOTAL())}</b><small>Total</small></div><div><b>${Math.floor(knownCount()/Math.max(1,TOTAL())*100)}%</b><small>Done</small></div></div>`);
  page('Certificate',`<div class="cert" id="certEl">
    <div class="cl"><span class="clv">Vocab</span><span class="cls">${SITE}</span></div>
    <small class="ey">Certificate of completion</small>
    <h2>${esc(c.name)}</h2>
    <p>has learned all <b>${fmt(c.total)}</b> Korean words in Vocab: TOPIK 1 to TOPIK 6 and Native Korean.</p>
    <div class="cd"><span>${c.date}</span><span>${esc(c.code)}</span></div>
    ${code128(c.code)}
  </div>
  <p class="mut small center" style="margin-top:16px">Show this code to ${SITE} to register your certificate.</p>`);
}

/* ---------- layers ---------- */
const L={drawer:$('#drawer'),menu:$('#menu'),page:$('#page'),sheet:$('#sheet'),mile:$('#mile'),onb:$('#onb'),lock:$('#lock')};
const isOpen=k=>L[k].classList.contains('open');
const SCR=['drawer','menu','sheet'];
function open(k){L[k].classList.add('open');if(SCR.includes(k))$('#scrim').classList.add('open')}
function close(k){L[k].classList.remove('open');if(!SCR.some(isOpen))$('#scrim').classList.remove('open')}
$('#scrim').onclick=()=>SCR.forEach(close);
function back(){
  if(isOpen('lock')||isOpen('onb'))return true;
  for(const k of['mile','sheet','page','menu','drawer'])if(isOpen(k))return close(k),true;
  return false;
}
if(CAP.App)CAP.App.addListener('backButton',()=>{
  if(back())return;
  if(S.day===today()&&S.seen>=DAILY)return CAP.App.exitApp();
  const left=DAILY-(S.day===today()?S.seen:0);
  L.sheet.innerHTML=`<small class="ey">Daily rule</small><h2>${left} more word${left>1?'s':''} today</h2><p class="mut">The rule is ${DAILY} words a day before closing. It takes less than a minute.</p>
    <button class="btn pri" id="shStay">Keep learning</button><button class="btn" id="shExit">Close anyway</button>`;
  open('sheet');$('#shStay').onclick=()=>close('sheet');$('#shExit').onclick=()=>CAP.App.exitApp();
});

/* left: sets */
function leftIn(id){let n=0;const s=sets.get(id);if(s)for(const it of s.items)if(!S.known[it.id])n++;return n}
function openDrawer(){
  const all=CORE().reduce((a,s)=>a+leftIn(s.id),0),fav=Object.keys(S.fav).filter(k=>!S.known[k]).length;
  const item=(id,t,n,sub)=>`<button class="dr${S.filter===id?' on':''}" data-f="${esc(id)}"><span><b>${esc(t)}</b>${sub?`<small>${esc(sub)}</small>`:''}</span><em>${fmt(n)}</em></button>`;
  L.drawer.innerHTML=`<div class="dh"><small>Korean</small><h2>Sets</h2></div>`+item('all','All words',all)+item('fav','Saved',fav)+'<div class="dsep"></div>'+
    INDEX.map(s=>{const left=leftIn(s.id);return item(s.id,s.title,left,left?`${fmt(s.count-left)} of ${fmt(s.count)} known`:'Finished')}).join('')+
    `<div style="padding:18px 24px"><button class="btn" data-url="${TG}">Telegram channel</button></div>`;
  open('drawer');
}
L.drawer.onclick=e=>{const f=e.target.closest('[data-f]');if(f){S.filter=f.dataset.f;save();close('drawer');setT('translateY(10px)',0,0);build();void card.offsetWidth;setT('none',1,320)}};
$('#sel').onclick=openDrawer;

/* right: profile menu */
function openMenu(){
  L.menu.innerHTML=`<div class="mh"><b>${esc(S.name||'Profile')}</b><small>${fmt(knownCount())} of ${fmt(TOTAL())} words</small></div>
    <button class="mi" data-go="profile">Profile</button><button class="mi" data-go="sets">Vocabulary</button>
    <button class="mi" data-go="about">About</button><button class="mi" data-go="settings">Settings</button>`;
  open('menu');
}
$('#me').onclick=()=>isOpen('menu')?close('menu'):openMenu();
document.addEventListener('click',e=>{
  const t=e.target.closest('[data-go]');if(!t)return;const p=t.dataset.go;
  close('menu');close('drawer');
  if(p==='all'){S.filter='all';save();return build()}
  ({profile:pageProfile,sets:pageSets,about:pageAbout,settings:pageSettings,cert:pageCert})[p]?.();
});

/* ---------- pages ---------- */
function page(title,html){$('#pgT').textContent=title;$('#pgB').innerHTML=html;$('#pgB').scrollTop=0;open('page');return $('#pgB')}
$('#pgBack').onclick=()=>close('page');

function pageProfile(){
  const k=knownCount(),T=TOTAL();
  const B=page('Profile',`<div class="pf"><div class="me in"><span>${esc((S.name||'You').split(' ')[0])}</span></div><h2>${esc(S.name||'You')}</h2><p class="mut">Learning Korean, offline.</p></div>
    <div class="stats"><div><b>${fmt(k)}</b><small>Known</small></div><div><b>${fmt(T-k)}</b><small>To go</small></div><div><b>${fmt(Object.keys(S.fav).length)}</b><small>Saved</small></div></div>
    <div class="sec"><h3>Progress</h3><div class="pbar"><i style="width:${(k/Math.max(1,T)*100).toFixed(1)}%"></i></div><p class="mut small" style="margin-top:8px">${(k/Math.max(1,T)*100).toFixed(1)}% of all ${fmt(T)} words</p></div>
    <button class="btn ${S.cert?'pri':''}" data-go="cert">${S.cert?'View certificate':'Certificate'}</button>
    <div class="sec"><h3>Name on certificate</h3><input class="field" id="pName" value="${esc(S.name)}" maxlength="40" ${S.cert?'disabled':''}></div>
    <p class="mut small center" style="margin-top:26px">Vocab by ${SITE}</p>`);
  const i=B.querySelector('#pName');i.onchange=()=>{S.name=i.value.trim()||S.name;save();paintMe()};
}
function pageSets(){
  page('Vocabulary',`<p class="mut" style="margin-top:6px">${fmt(TOTAL())} words in 7 sets. All of them are already on your phone.</p>`+
    INDEX.map(s=>{const left=leftIn(s.id),pct=Math.round((s.count-left)/Math.max(1,s.count)*100);
      return`<div class="row"><div style="flex:1"><b>${esc(s.title)}</b><small>${esc(s.desc||'')}</small><div class="pbar" style="margin-top:10px"><i style="width:${pct}%"></i></div></div><div class="pc"><b>${pct}%</b><small>${fmt(s.count)}</small></div></div>`}).join('')+
    `<button class="btn" data-url="${TG}">News on Telegram</button>`);
}
function pageAbout(){
  const T=TOTAL(),months=Math.ceil(T/20/30);
  page('About',`<div class="ab">
    <p class="abk">Vocab</p>
    <h2>Every Korean word you need, in one offline app.</h2>
    <p>Vocab is made by <b>${SITE}</b> for people who want to learn Korean seriously, without ads, notifications or the internet pulling them away.</p>
    <div class="abg"><div><b>${fmt(T)}</b><small>words</small></div><div><b>7</b><small>levels</small></div><div><b>~${months}</b><small>months at 20 a day</small></div></div>
    <h3>The levels</h3>
    ${INDEX.map(s=>`<div class="abr"><b>${esc(s.title)}</b><span>${fmt(s.count)} words</span><p>${esc(s.desc||'')}</p></div>`).join('')}
    <h3>What you get</h3>
    <p>Learn every word in all 7 sets and Vocab gives you a certificate with your name and a unique code. ${SITE} keeps a record of every certificate code.</p>
    <h3>The rules</h3>
    <div class="rule"><b>Turn off the internet.</b><p>Vocab only opens with Wi-Fi and mobile data off. It is made for offline study, so nothing interrupts you.</p></div>
    <div class="rule"><b>${DAILY} words a day.</b><p>Don't close the app before you have gone through at least ${DAILY} words.</p></div>
    <div class="rule"><b>Be honest with “I know”.</b><p>Only mark a word as known when you can recall its meaning without flipping the card.</p></div>
    <p class="abf">${SITE}</p></div>`);
}
function pageSettings(){
  const seg=(name,opts,val)=>`<div class="seg" data-set="${name}">${opts.map(([v,t])=>`<button data-v="${v}" class="${v===val?'on':''}">${t}</button>`).join('')}</div>`;
  const B=page('Settings',`
    <div class="sec"><h3>Voice</h3>
      <div class="row"><div><b>Voice</b><small>Your phone’s own Korean voice</small></div><select id="sVoice"><option value="auto">Auto · most natural</option></select></div>
      <div class="row"><div><b>Speed</b><small id="sRateV">${S.rate.toFixed(2)}×</small></div><input type="range" id="sRate" min="0.5" max="1.4" step="0.05" value="${S.rate}"></div>
      <div class="row"><div><b>Test</b><small>안녕하세요</small></div><button class="lk" id="sTest">Play</button></div>
      ${Speech.native?`<div class="row"><div><b>Better voice</b><small>Install the high-quality Korean voice data</small></div><button class="lk ol" id="sInst">Open</button></div>`:''}
    </div>
    <div class="sec"><h3>Cards</h3>
      <div class="row"><div><b>Next word</b><small>Swipe direction</small></div>${seg('swipe',[['right','→ Right'],['left','← Left']],S.swipe)}</div>
      <div class="row"><div><b>Order</b><small>Within your sets</small></div>${seg('order',[['seq','In order'],['shuffle','Shuffle']],S.order)}</div>
      <div class="row"><div><b>Known words</b><small>${fmt(knownCount())} hidden</small></div><button class="lk wn" id="sReset" ${knownCount()&&!S.cert?'':'disabled'}>Reset</button></div>
    </div>
    <p class="mut small center" style="margin-top:28px">Vocab · ${SITE}</p>`);
  B.querySelectorAll('[data-set]').forEach(sg=>sg.onclick=e=>{
    const b=e.target.closest('[data-v]');if(!b)return;const k=sg.dataset.set,v=b.dataset.v;
    if(k==='swipe')S.swipe=v;
    if(k==='order'){S.order=v;S.seed=(Math.random()*1e9)|0;S.pos={};build()}
    save();sg.querySelectorAll('button').forEach(x=>x.classList.toggle('on',x===b));
  });
  Speech.voices('ko').then(vs=>{const sel=B.querySelector('#sVoice');if(!sel)return;
    sel.innerHTML='<option value="auto">Auto · most natural</option>'+vs.filter(v=>v.local).map(v=>`<option value="${esc(v.id)}">${esc(v.name)}</option>`).join('');
    sel.value=vs.some(v=>v.id===S.voice)?S.voice:'auto'});
  B.querySelector('#sVoice').onchange=e=>{S.voice=e.target.value;save()};
  B.querySelector('#sRate').oninput=e=>{S.rate=+e.target.value;B.querySelector('#sRateV').textContent=S.rate.toFixed(2)+'×';save()};
  B.querySelector('#sTest').onclick=()=>Speech.say('안녕하세요','ko',{rate:S.rate,voice:S.voice,online:false}).catch(e=>toast(e.message));
  const inst=B.querySelector('#sInst');if(inst)inst.onclick=()=>Speech.install().then(()=>Speech.reset()).catch(()=>toast('Open Android Settings → Text-to-speech'));
  B.querySelector('#sReset').onclick=()=>{const old=S.known;S.known={};save();build();toast('Known words are back',()=>{S.known=old;save();build()});pageSettings()};
}

/* ---------- first run: your name ---------- */
function onboarding(){
  return new Promise(done=>{
    L.onb.innerHTML=`<div class="ob"><b class="obt">Vocab</b>
      <p class="obs">${fmt(TOTAL())} Korean words · 7 levels · fully offline</p>
      <p class="lbl">Your name</p><input class="field" id="obN" maxlength="40" placeholder="Name for your certificate" autocomplete="off">
      <button class="btn pri" id="obGo">Start</button><p class="obf">${SITE}</p></div>`;
    open('onb');const i=$('#obN');
    $('#obGo').onclick=()=>{const n=i.value.trim();if(n.length<2){i.focus();return toast('Enter your name')}S.name=n;save();paintMe();close('onb');done()};
  });
}

/* ---------- internet lock ---------- */
let lockedOnce=false;
async function netState(){
  if(DEV)return false;
  if(CAP.Network){try{const s=await CAP.Network.getStatus();return s.connected===true}catch{}}
  return NATIVE?false:navigator.onLine;            // never lock a phone just because the check failed
}
async function checkNet(){
  const on=await netState();
  if(on===online&&lockedOnce)return;online=on;lockedOnce=true;
  if(on){
    Speech.stop();
    L.lock.className='open';
    L.lock.innerHTML=`<div class="lk-in"><small>Vocab</small><h2>Turn off the internet</h2><p>Vocab only opens offline. Switch off Wi-Fi and mobile data, or turn on airplane mode.</p><p class="lk-s">This keeps your study time free of notifications and distractions.</p></div>`;
  }else if(isOpen('lock')){
    L.lock.className='open ok';
    L.lock.innerHTML=`<div class="lk-in"><small>Vocab</small><h2>Thank you</h2><p>Thanks for your disciplined choice. Enjoy a quiet session.</p></div>`;
    hap('MEDIUM');setTimeout(()=>{if(!online)L.lock.className=''},1600);
  }
}
addEventListener('online',checkNet);addEventListener('offline',checkNet);
if(CAP.Network)CAP.Network.addListener('networkStatusChange',checkNet);
if(CAP.App)CAP.App.addListener('resume',checkNet);
setInterval(checkNet,4000);

/* ---------- keyboard (web) ---------- */
addEventListener('keydown',e=>{
  if(e.target.closest('input,select,textarea')||e.repeat&&e.code==='Space')return;
  if(e.key==='Escape')return back();
  if(isOpen('page')||isOpen('lock')||isOpen('onb'))return;
  if(e.key==='ArrowRight')go(nextDir()>0?1:-1,1);
  else if(e.key==='ArrowLeft')go(nextDir()>0?-1:1,-1);
  else if(e.code==='Space'){e.preventDefault();deck.length&&flip(true)}
  else if(e.key==='s')$('#aFav').click();else if(e.key==='l')$('#aSay').click();else if(e.key==='k')$('#aKnow').click();
});
addEventListener('keyup',e=>{if(e.code==='Space')flip(false)});
addEventListener('resize',debounce(paintCard,150));

/* ---------- boot ---------- */
(async()=>{
  try{if(CAP.StatusBar){CAP.StatusBar.setBackgroundColor({color:'#050505'});CAP.StatusBar.setStyle({style:'DARK'})}}catch{}
  await checkNet();
  const s=await V.get('state.json',null);
  if(s)S={...DEF,...s};
  if(!S.seed)S.seed=(Math.random()*1e9)|0;
  await loadAll();build();paintMe();
  requestAnimationFrame(()=>document.body.classList.add('ready'));
  if(!S.name)await onboarding();
})();
})();