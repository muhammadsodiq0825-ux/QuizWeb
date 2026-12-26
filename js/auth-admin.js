(function(){
const APP='quiz',LABEL='Quiz Dasturi',ADMIN='ShamsiddinovMuhammadSodiq';
const API='https://script.google.com/macros/s/AKfycbxQE9B1nlxRPm5CGJM6y-dlG0FnOWldUaeelTHqm4Kgj-X85qpjeWGou3wHAIagKQbFdQ/exec';   // <-- Apps Script "Web app" URL (…/exec)
const SK='ts_s_'+APP;
const LS={get(k){try{return localStorage.getItem(k)}catch(e){return null}},set(k,v){try{localStorage.setItem(k,v)}catch(e){}},del(k){try{localStorage.removeItem(k)}catch(e){}}};
let did=LS.get('ts_did');if(!did){did=(window.crypto&&crypto.randomUUID?crypto.randomUUID():String(Math.random()).slice(2)+Date.now());LS.set('ts_did',did)}
const ua=navigator.userAgent;
const dname=(/Edg\//.test(ua)?'Edge':/OPR\//.test(ua)?'Opera':/Chrome\//.test(ua)?'Chrome':/Firefox\//.test(ua)?'Firefox':/Safari\//.test(ua)?'Safari':'Brauzer')+' · '+(/Android/.test(ua)?'Android':/iPhone|iPad/.test(ua)?'iPhone/iPad':/Windows/.test(ua)?'Windows':/Mac/.test(ua)?'Mac':/Linux/.test(ua)?'Linux':'');
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fd=(t,tm)=>{if(!t)return'—';const d=new Date(t),p=n=>('0'+n).slice(-2);return p(d.getDate())+'.'+p(d.getMonth()+1)+'.'+d.getFullYear()+(tm?' '+p(d.getHours())+':'+p(d.getMinutes()):'')};
const call=(a,x)=>API.indexOf('http')!==0?Promise.resolve({ok:false,msg:'Server manzili (API) hali kiritilmagan'}):
  fetch(API,{method:'POST',body:JSON.stringify(Object.assign({a:a,app:APP,did:did},x||{}))}).then(r=>r.json()).catch(()=>({ok:false,code:'NET',msg:'Internet yöq yoki server javob bermadi'}));
const R=document.createElement('div');R.id='tsg';document.body.appendChild(R);
document.documentElement.classList.add('tsg-lock');
let S={},opened=false,T=null,lastPaid=null;
const card=h=>{R.innerHTML='<div class="tsg-c">'+h+'</div>';R.style.display='flex'};
const ADM='<div style="text-align:center"><button class="tsg-l" id="tadm">👤 Admin</button><div class="tsg-ai" id="tai" hidden>Admin: <a href="https://t.me/'+ADMIN+'" target="_blank">@'+ADMIN+'</a></div></div>';
const admWire=()=>{const b=R.querySelector('#tadm');if(b)b.onclick=()=>{R.querySelector('#tai').hidden=false}};
const TG='https://t.me/'+ADMIN+'?text='+encodeURIComponent(
  'Assalomu Aleykum!\n\n'+
  'Sizning QuizWeb dasturingizga 6 oylik obunani '+
  (Date.now()<=Date.parse('2027-01-15T23:59:59+05:00')?'10 000':'20 000')+
  ' sömga sotib olmoqçi edim. Plastik kartangizni yuborsangiz tölovni amalga oşiraman.'
);

const OFV='v2';
const SALE_END=Date.parse('2027-01-15T23:59:59+05:00');
function priceHTML(){
  const l=SALE_END-Date.now();
  if(l<=0)return '6 oy uçun 20 000 söm';
  const n=Math.floor(l/1000),p=x=>('0'+x).slice(-2);
  return '<div style="font-size:14px">🔥 Hozir çegirma bilan</div><s style="font-size:17px;opacity:.6">20 000 söm</s><div style="white-space:nowrap">10 000 söm</div><div style="font-size:15px">6 oy uçun</div>'+
    '<div style="font-size:14px;margin-top:6px">⏳ Çegirma tugaşiga '+Math.floor(n/86400)+' kun '+p(Math.floor(n/3600)%24)+':'+p(Math.floor(n/60)%60)+':'+p(n%60)+' qoldi<br>15.01.2027 gaça amal qiladi</div>';
}
setInterval(()=>{const e=document.getElementById('tpr');if(e)e.innerHTML=priceHTML()},1000);
function eyes(){document.querySelectorAll('#tsg input[type=password],#tsg-pw-w input[type=password]').forEach(i=>{
  if(i.dataset.eye)return;i.dataset.eye=1;
  const w=document.createElement('div'),b=document.createElement('button');w.className='tsg-eye';b.type='button';
  const set=on=>{i.type=on?'text':'password';b.textContent=on?'🙈':'👁';b.title=on?'Parolni yaşiriş':'Parolni körsatiş';b.setAttribute('aria-label',b.title)};
  i.before(w);w.append(i,b);set(false);b.onclick=()=>set(i.type==='password');
})}
new MutationObserver(eyes).observe(document.body,{childList:true,subtree:true});
const OFFER=[["1. Umumiy qoidalar", "Uşbu hujjat Özbekiston Respublikasi Fuqarolik kodeksining 367, 369 va 370-moddalariga muvofiq ommaviy offerta hisoblanadi. Ijroçi: Shamsiddinov Muhammad Sodiq (Telegram: @ShamsiddinovMuhammadSodiq). «Roziman» belgisini qöyib davom etgan şaxs (Foydalanuvçi) şartlarni tölıq qabul qilgan (aksept) hisoblanadi. 18 yoşga tölmagan foydalanuvçi ota-onasi yoki qonuniy vakili roziligi bilan foydalanadi."], ["2. Xizmat", "Quiz Dasturi: foydalanuvçi yuklagan Word yoki PDF fayli asosida test topşiriş imkonini beradi."], ["3. Fayl talablari", "Test natijasi siz yuklagan faylda belgilangan yoki «Xatoliklarni to‘g‘irlash» oynasida o‘zingiz tanlagan javoblarga asoslanadi. Dastur javoblarning ilmiy jihatdan to‘g‘riligini tekshirmaydi. Har bir savolda aynan bitta to‘g‘ri javob belgilanishi kerak. Javobi belgilanmagan, ortiq belgilangan yoki bir xil savolga har xil javob berilgan savollar tuzatilmaguncha testga kiritilmaydi. Dastur belgini maxsus belgi, rang yoki qalin yozuv orqali aniqlaydi, shuning uchun testdan oldin savollarni va «Xatoliklar ro‘yxati»ni tekshirish foydalanuvchi zimmasida."], ["4. Tölov", "Asl narxi: 6 oy uçun 20 000 söm. Lekin 2027-yil 15-yanvar kuni soat 23:59 gaça (Toşkent vaqti) 6 oyga 10 000 sömlik çegirma amal qiladi. Narx tölov qilingan vaqtga qarab belgilanadi. Tölov Telegram orqali admin körsatgan kartaga qilinadi, çek yuborilgaç va admin tasdiqlagaç ruxsat beriladi. Narx özgarsa, avval tölangan muddatga taʼsir qilmaydi."], ["5. Pulni qaytariş", "Ruxsat berilgunga qadar tölov tölıq qaytariladi. Ruxsatdan keyin, agar Ijroçi aybi bilan dasturdan foydalanib bölmasa va nosozlik 7 kun içida tuzatilmasa, foydalanilmagan muddat uçun pul qaytariladi."], ["6. Akkount", "Bitta akkount bitta şaxs uçun, ençok 2 ta qurilmada. Login va parolni boşqalarga beriş taqiqlanadi. Akkount öçirilsa, ikkala dasturdagi (Quiz va Kalkulyator) muddat ham yöqoladi va pul qaytarilmaydi."], ["7. Mualliflik huquqi", "Dastur, uning kodi, dizayni va matnlari Ijroçiga tegişli va qonun bilan himoyalangan. Ijroçining yozma ruxsatisiz nusxalaş, tarqatiş, qayta sotiş, kodini özgartiriş, tölov yoki qurilma çegarasini çetlab ötiş taqiqlanadi."], ["8. Qoidabuzarlik", "Qoida buzilsa, Ijroçi akkountni ogohlantirişsiz bloklaşi mumkin, bu holda tölov qaytarilmaydi. Yetkazilgan zarar qonunda belgilangan tartibda undiriladi."], ["9. Şaxsiy maʼlumotlar", "Foydalanuvçi username, parol, qurilma turi va faollik vaqti xizmat körsatiş uçun qayta işlanişiga rozilik beradi. Ular qonunda nazarda tutilgan hollardan taşqari uçinçi şaxslarga berilmaydi. Offertaga rozilik qaydi (username, sana, qurilma identifikatori) akkount öçirilgandan keyin ham isbot sifatida saqlanadi."], ["10. Javobgarlik", "Ijrochi quyidagilar uchun javob bermaydi: fayldagi yoki foydalanuvchi tanlagan javoblarning noto‘g‘riligi va fayl mazmuni; imtihon yoki baholash natijalari; internet, qurilma, brauzer yoki uchinchi tomon xizmatlaridagi uzilishlar. Dastur faylda aniq belgilangan javobni noto‘g‘ri o‘qisa yoki noto‘g‘ri baholasa, foydalanuvchi fayl va savol raqamini yuboradi; Ijrochi nosozlikni 7 kun ichida tuzatadi, aks holda 5-bo‘lim qo‘llanadi. Ushbu band qonunga ko‘ra cheklab bo‘lmaydigan javobgarlik va iste’molchi huquqlarini cheklamaydi."], ["11. Özgartiriş va nizolar", "Offerta yangilansa, dasturda qayta tasdiqlaş söraladi. Nizolar avval muzokara yöli bilan, kelişilmasa Özbekiston Respublikasi qonunçiligiga muvofiq sudda hal qilinadi."]];
const OFBOX='<label class="tsg-of"><input type="checkbox" id="tof"><span><button type="button" id="tofr">Ommaviy offerta</button> şartlarini öqidim va roziman</span></label>';
function offerModal(){
  const P=document.createElement('div');P.id='tsg-pw-w';
  P.innerHTML='<div class="tsg-c tsg-ofm"><h2>Ommaviy offerta</h2><div class="tsg-oft">'+OFFER.map(x=>'<h3>'+x[0]+'</h3><p>'+x[1]+'</p>').join('')+'<p>Tahrir sanasi: 16.12.2026</p></div><button type="button" class="tsg-b">Yopiş</button></div>';
  document.body.appendChild(P);P.querySelector('.tsg-b').onclick=()=>P.remove();
}
function showOffer(){
  clearInterval(T);dropChip();document.documentElement.classList.add('tsg-lock');
  card('<h2>Ommaviy offerta</h2><div class="tsg-sm">Davom etiş uçun şartlarni tasdiqlang.</div>'+OFBOX+'<div class="tsg-m" id="tm"></div><button class="tsg-b" id="tok">Davom etiş</button><button class="tsg-b g" id="tout">Hisobdan çiqiş</button>');
  R.querySelector('#tofr').onclick=offerModal;R.querySelector('#tout').onclick=logout;
  const b=R.querySelector('#tok'),m=R.querySelector('#tm');
  b.onclick=async()=>{if(!R.querySelector('#tof').checked){m.textContent='Offertaga rozilik bildiring';return}
    b.disabled=true;m.textContent='⏳ ...';const r=await call('accept',{u:S.un,tok:S.tok,of:OFV});b.disabled=false;
    if(r.ok){Object.assign(S,r);route()}else if(r.code==='SESSION'){LS.del(SK);location.reload()}else m.textContent=r.msg||'Xato'};
}

function showAuth(m,msg){
  const reg=(m||'reg')=='reg';clearInterval(T);
  card('<div class="tsg-warn">⚠️ Bu dasturdan foydalaniş uçun röyhatdan ötib, tölov qiliş lozim</div><span class="tsg-step">1-bosqiç</span><h2>'+(reg?'Röyhatdan ötiş':'Akkountga kiriş')+'</h2>'+
  '<div class="tsg-tabs"><button data-m="reg" class="'+(reg?'on':'')+'">Röyhatdan ötiş</button><button data-m="in" class="'+(reg?'':'on')+'">Kiriş</button></div>'+
  '<div class="tsg-sm" style="text-align:left;margin:0 0 4px">ℹ️ Boşqa dasturimizda akkountingiz bölsa, qayta röyhatdan ötmang — şu akkount bilan «Kiriş» qiling. Tölov va qurilmalar har dastur uçun alohida.</div><label>Username</label><div class="tsg-at"><span>@</span><input id="tu" autocomplete="username" autocapitalize="none" spellcheck="false" maxlength="32"></div>'+
  '<label>Parol</label><input id="tp" type="password" autocomplete="'+(reg?'new-password':'current-password')+'">'+
  (reg?'<label>Parolni takrorlang</label><input id="tp2" type="password" autocomplete="new-password">':'')+
  (reg?OFBOX:'')+'<div class="tsg-m" id="tm">'+esc(msg||'')+'</div><button class="tsg-b" id="tgo">'+(reg?'Röyhatdan ötiş':'Kiriş')+'</button>'+ADM);
  R.querySelectorAll('.tsg-tabs button').forEach(b=>b.onclick=()=>showAuth(b.dataset.m));
  const lu=LS.get('ts_acc');if(lu&&!reg)R.querySelector('#tu').value=lu;
  const go=R.querySelector('#tgo'),tm=R.querySelector('#tm');
  const doit=async()=>{const u=R.querySelector('#tu').value.trim(),p=R.querySelector('#tp').value;
    if(reg&&p!==R.querySelector('#tp2').value){tm.textContent='Parollar bir xil emas';return}
    if(reg&&!R.querySelector('#tof').checked){tm.textContent='Offertaga rozilik bildiring';return}
    go.disabled=true;tm.style.color='#64748b';tm.textContent='⏳ ...';await sign(reg?'register':'login',u,p);go.disabled=false};
  if(reg)R.querySelector('#tofr').onclick=offerModal;
  go.onclick=doit;R.querySelectorAll('input').forEach(i=>i.onkeydown=e=>{if(e.key==='Enter')doit()});admWire();
}
async function sign(a,u,p,rm){
  const r=await call(a,{u:u,p:p,dn:dname,rm:rm,of:a==='register'?OFV:undefined});
  if(r.ok){S=r;S.un=u;LS.set('ts_acc',u);LS.set(SK,JSON.stringify({u:u,t:r.tok}));lastPaid=null;route();return}
  if(r.code==='LIMIT'){showDev(r.x||[],u,p);return}
  showAuth(a==='register'?'reg':'in',r.msg||'Xato');
}
function showDev(list,u,p){
  clearInterval(T);
  card('<div class="tsg-warn">📱 Bitta akkountda ençok 2 ta qurilma bölişi mumkin</div><h2>Qurilmalar röyhati</h2><div class="tsg-sm" style="text-align:left">Kiriş uçun quyidagilardan birini çiqarib taşlang:</div>'+
  list.map(d=>'<div class="tsg-dev"><div><b>'+esc(d.n||'Qurilma')+'</b><small>Oxirgi faollik: '+fd(d.t,1)+'</small></div><button data-id="'+esc(d.id)+'">Çiqarib taşlaş</button></div>').join('')+
  '<button class="tsg-b g" id="tback">← Orqaga</button>');
  R.querySelectorAll('.tsg-dev button').forEach(b=>b.onclick=()=>{b.disabled=true;sign('login',u,p,b.dataset.id)});
  R.querySelector('#tback').onclick=()=>showAuth('in');
}
function showPay(){
  const exp=S.until?'Muddat tugagan ('+fd(S.until)+')':'⏳ Tölov kütilmoqda';
  card('<span class="tsg-step">2-bosqiç</span><h2>Tölov</h2><div class="tsg-sm" style="text-align:left;margin:0">Akkount: <b>@'+esc(S.u||S.un)+'</b> · '+exp+'</div>'+
  '<div class="tsg-price" id="tpr">'+priceHTML()+'</div>'+
  '<div class="tsg-note">Tölov uçun Shamsiddinov Muhammad Sodiqqa murojaat qiling.</div>'+
  '<a class="tsg-b" href="'+TG+'" target="_blank">✈️ Telegramda yozish</a>'+
  '<div class="tsg-sm">Karta raqamini olasiz → tölov çekini yuborasiz → admin ruxsat beradi. Tasdiqlangaç dastur özi oçiladi.</div>'+
  '<button class="tsg-b g" id="tout">Hisobdan çiqiş</button>');
  R.querySelector('#tout').onclick=logout;startPoll();
}
let CB=null,CM=null,PT=null;
document.addEventListener('click',e=>{if(CM&&!CM.hidden&&!CM.contains(e.target))CM.hidden=true});
const shut=()=>{if(CM)CM.hidden=true};window.addEventListener('resize',shut);window.addEventListener('scroll',shut,true);
function hostFor(){
  if(APP==='lab')return {el:document.getElementById('topbar'),c:'lab'};
  const qs=document.getElementById('quiz-screen');
  if(qs&&qs.style.display==='flex'){
    const mb=document.getElementById('mobBar'),mt=document.querySelector('.mob-bar-top');
    if(mb&&mt&&getComputedStyle(mb).display!=='none')return {el:mt,c:'bar'};
    return {el:document.getElementById('timerBar'),c:'bar'};
  }
  const u=document.querySelector('.ubox');
  if(u&&getComputedStyle(u).position==='static')u.style.position='relative';
  return {el:u,c:'box'};
}
function place(){
  if(!CB)return;const h=hostFor();
  if(h.el){if(CB.parentNode!==h.el)h.el.appendChild(CB);CB.className='tsg-cb '+h.c;CB.style.display='';if(h.c==='lab'){h.el.classList.add('tsg-pad');if(window.syncTopbarHeight)syncTopbarHeight()}}else CB.style.display='none';
}
function dropChip(){if(CB){CB.remove();CM.remove();CB=null;CM=null}clearInterval(PT);const tb=document.getElementById('topbar');if(tb&&tb.classList.contains('tsg-pad')){tb.classList.remove('tsg-pad');if(window.syncTopbarHeight)syncTopbarHeight()}}
function chip(){
  dropChip();
  CB=document.createElement('button');CB.type='button';CB.textContent='👤';CB.title='Akkount';
  CM=document.createElement('div');CM.id='tsg-menu';CM.hidden=true;
  CM.innerHTML='<b>@'+esc(S.u||S.un)+'</b><span>'+(S.admin?'Admin':'Muddat: '+fd(S.until)+' gaça')+'</span>'+(S.admin?'<button id="tap">🛠 Admin panel</button>':'')+'<button id="tpw">🔑 Parolni almaştiriş</button>'+(S.admin?'':'<button id="tdel">🗑 Akkountni öçiriş</button>')+'<button id="tlo">Çiqiş</button>';
  document.body.appendChild(CM);
  CB.onclick=e=>{e.stopPropagation();if(!CM.hidden){CM.hidden=true;return}CM.hidden=false;const r=CB.getBoundingClientRect(),w=CM.offsetWidth;CM.style.right='auto';CM.style.top=(r.bottom+6)+'px';CM.style.left=Math.max(8,Math.min(r.right-w,innerWidth-w-8))+'px'};
  CM.querySelector('#tlo').onclick=logout;CM.querySelector('#tpw').onclick=()=>{CM.hidden=true;pwModal()};const dl=CM.querySelector('#tdel');if(dl)dl.onclick=()=>{CM.hidden=true;delModal()};const ap=CM.querySelector('#tap');if(ap)ap.onclick=()=>{CM.hidden=true;panel()};
  place();PT=setInterval(place,500);
}
function route(){
  if(!S.admin&&S.of!==OFV){lastPaid=null;showOffer();return}
  const ok=!!(S.paid||S.admin);
  if(ok){R.style.display='none';document.documentElement.classList.remove('tsg-lock');opened=true;chip();startPoll()}
  else{opened=false;dropChip();document.documentElement.classList.add('tsg-lock');showPay()}
  lastPaid=ok;
}
function startPoll(){clearInterval(T);T=setInterval(chk,opened?60000:5000)}
document.addEventListener('visibilitychange',()=>{if(!document.hidden)chk()});
let busy=false;
async function chk(){
  if(busy||lastPaid===null)return;busy=true;
  const r=await call('session',{u:S.un,tok:S.tok});busy=false;
  if(r.code==='SESSION'){LS.del(SK);opened=false;lastPaid=null;S={};dropChip();document.documentElement.classList.add('tsg-lock');showAuth('in','Seans tugadi (qurilma çiqarilgan bölişi mumkin). Qayta kiring.');return}
  if(r.ok){const was=lastPaid;Object.assign(S,r);if(was!==!!(S.paid||S.admin))route()}
}
async function logout(){await call('logout',{u:S.un});LS.del(SK);location.reload()}

function delModal(){
  let P=document.getElementById('tsg-pw-w');if(P)P.remove();
  P=document.createElement('div');P.id='tsg-pw-w';
  P.innerHTML='<div class="tsg-c"><h2>🗑 Akkountni öçiriş</h2><div class="tsg-warn" style="text-align:left;font-size:14px">Diqqat! Akkount, tölov muddati (Quiz va Kalkulyator ikkalasida) va barça qurilmalar butunlay öçiriladi. Bu amalni qaytarib bölmaydi.</div><label>Tasdiqlaş uçun parolingiz</label><input id="dp" type="password" autocomplete="current-password"><div class="tsg-m" id="dm"></div><button class="tsg-b red" id="dg">Öçirib taşlaş</button><button class="tsg-b g" id="dc">Bekor qiliş</button></div>';
  document.body.appendChild(P);
  const m=P.querySelector('#dm'),g=P.querySelector('#dg');
  P.querySelector('#dc').onclick=()=>P.remove();
  g.onclick=async()=>{const p=P.querySelector('#dp').value;if(!p){m.textContent='Parolni kiriting';return}
    if(!confirm('Akkount butunlay öçiriladi. Davom etasizmi?'))return;
    g.disabled=true;m.style.color='#64748b';m.textContent='⏳ ...';
    const r=await call('delacc',{u:S.un,tok:S.tok,p:p});g.disabled=false;
    if(r.ok){LS.del(SK);LS.del('ts_acc');location.reload()}
    else{m.style.color='#dc2626';m.textContent=r.msg||'Xato';if(r.code==='SESSION'){P.remove();chk()}}};
}
function pwModal(){
  let P=document.getElementById('tsg-pw-w');if(P)P.remove();
  P=document.createElement('div');P.id='tsg-pw-w';
  P.innerHTML='<div class="tsg-c"><h2>🔑 Parolni almaştiriş</h2><label>Eski parol</label><input id="po" type="password" autocomplete="current-password"><label>Yangi parol</label><input id="pn" type="password" autocomplete="new-password"><label>Yangi parolni takrorlang</label><input id="pn2" type="password" autocomplete="new-password"><div class="tsg-m" id="pm"></div><button class="tsg-b" id="pg">Saqlaş</button><button class="tsg-b g" id="pc">Bekor qiliş</button></div>';
  document.body.appendChild(P);
  const m=P.querySelector('#pm'),g=P.querySelector('#pg');
  P.querySelector('#pc').onclick=()=>P.remove();
  g.onclick=async()=>{const o=P.querySelector('#po').value,n=P.querySelector('#pn').value;m.style.color='#dc2626';
    if(n.length<6){m.textContent='Yangi parol kamida 6 ta belgi bölsin';return}
    if(n!==P.querySelector('#pn2').value){m.textContent='Yangi parollar bir xil emas';return}
    g.disabled=true;m.style.color='#64748b';m.textContent='⏳ ...';
    const r=await call('chpass',{u:S.un,tok:S.tok,old:o,np:n});g.disabled=false;
    if(r.ok){m.style.color='#15803d';m.textContent='✅ Parol almaştirildi';setTimeout(()=>P.remove(),1500)}
    else{m.style.color='#dc2626';m.textContent=r.msg||'Xato';if(r.code==='SESSION'){P.remove();chk()}}};
}
async function panel(){
  let P=document.getElementById('tsg-ap-w');if(P)P.remove();
  P=document.createElement('div');P.id='tsg-ap-w';
  P.innerHTML='<div class="tsg-pc"><div class="tsg-ph"><b>🛠 Admin panel — '+esc(LABEL)+' <small id="pst" style="color:#64748b;font-weight:400"></small></b><button id="px">✕</button></div><input id="pq" placeholder="Qidiruv: username"><div id="pl">⏳</div></div>';
  document.body.appendChild(P);let L=[],pend=0;
  const nm={none:'Tölamagan',active:'Faol',expired:'Tugagan'};
  const draw=()=>{const q=P.querySelector('#pq').value.trim().toLowerCase(),o=P.querySelector('.tsg-ov'),st=o?o.scrollTop:0,sl=o?o.scrollLeft:0;
    const rs=L.filter(x=>x.k.indexOf(q)>-1).sort((a,b)=>(a.s==='none'?0:1)-(b.s==='none'?0:1)).map(x=>'<tr><td>@'+esc(x.u)+'</td><td><i class="b '+x.s+'">'+nm[x.s]+'</i></td><td>'+fd(x.t)+'</td><td>'+x.dv+'/2</td><td><button data-a="approve" data-k="'+esc(x.k)+'">✅ Ruxsat</button><button data-a="revoke" data-k="'+esc(x.k)+'">⛔</button><button data-a="clr" data-k="'+esc(x.k)+'" title="Qurilmalarni tozalaş">📱✕</button><button data-a="resetpw" data-k="'+esc(x.k)+'" title="Parolni tiklaş">🔑</button></td></tr>').join('');
    P.querySelector('#pl').innerHTML='<div class="tsg-ov"><table><tr><th>Username</th><th>Holat</th><th>Gaça</th><th>Qurilma</th><th></th></tr>'+(rs||'<tr><td colspan="5">Foydalanuvçi yöq</td></tr>')+'</table></div>';
    const n=P.querySelector('.tsg-ov');if(n){n.scrollTop=st;n.scrollLeft=sl}};
  const load=async()=>{if(pend)return;const r=await call('list',{u:S.un,tok:S.tok});if(!P.isConnected||pend)return;
    if(r.ok){L=r.list;draw();P.querySelector('#pst').textContent='· '+L.length+' ta · '+new Date().toTimeString().slice(0,8)}
    else if(r.code==='SESSION')chk();else if(!L.length)P.querySelector('#pl').textContent=r.msg||'Xato'};
  const tm=setInterval(()=>{if(!P.isConnected){clearInterval(tm);return}if(!document.hidden)load()},8000);
  P.onclick=async e=>{const b=e.target.closest('button');if(!b)return;if(b.id==='px'){P.remove();return}
    const a=b.dataset.a;if(!a)return;if(a==='approve'&&!confirm('@'+b.dataset.k+' ga 6 oyga ruxsat berilsinmi?'))return;
    let np;if(a==='resetpw'){np=prompt('@'+b.dataset.k+' uçun yangi (vaqtinçalik) parol, kamida 6 belgi:');if(!np)return}
    b.disabled=true;b.textContent='⏳';pend++;const r=await call(a,{u:S.un,tok:S.tok,t:b.dataset.k,np:np});pend--;
    if(r.ok){const x=L.find(y=>y.k===b.dataset.k);if(x){if(a==='approve'){x.s='active';x.t=r.t}else if(a==='revoke'){x.s='none';x.t=null}else x.dv=0}}else alert(r.msg||'Xato');
    if(r.ok&&a==='resetpw')alert('✅ Parol özgartirildi. Foydalanuvçiga yuboring: '+np+'\nU kirgaç özi almaştirişi mumkin (👤 → Parolni almaştiriş).');
    draw()};
  P.querySelector('#pq').oninput=draw;load();
}
(async function boot(){
  let s=null;try{s=JSON.parse(LS.get(SK)||'null')}catch(e){}
  if(!s||!s.t){showAuth(LS.get('ts_acc')?'in':'reg');return}
  card('<div class="tsg-sm">⏳ Tekşirilmoqda...</div>');
  S={un:s.u,tok:s.t};
  const r=await call('session',{u:s.u,tok:s.t});
  if(r.ok){Object.assign(S,r);route()}
  else if(r.code==='NET'||r.code==='ERR'||!r.code){card('<div class="tsg-m">'+esc(r.msg||'Xato')+'</div><button class="tsg-b" onclick="location.reload()">🔄 Qayta urinish</button>')}
  else{LS.del(SK);showAuth('in',r.code==='SESSION'?'Seans tugadi, qayta kiring':'')}
})();
})();
