// ══ XATOLIKLARNI TO‘G‘IRLASH: javob belgisini Word faylning o‘zida o‘zgartirish ══
(function(){const s0=saveToDevice;saveToDevice=async function(name,buf,size){LATEST[name]=buf;return s0(name,buf,size)}})();
const FX_NS='http://www.w3.org/XML/1998/namespace';
const FX_RPR='rStyle rFonts b bCs i iCs caps smallCaps strike dstrike outline shadow emboss imprint noProof snapToGrid vanish webHidden color spacing w kern position sz szCs highlight u effect bdr shd fitText vertAlign rtl cs em lang eastAsianLayout specVanish oMath'.split(' ').map(x=>'w:'+x);
const FX_TCPR='cnfStyle tcW gridSpan hMerge vMerge tcBorders shd noWrap tcMar textDirection tcFitText vAlign hideMark'.split(' ').map(x=>'w:'+x);
const FX_PPR='pStyle keepNext keepLines pageBreakBefore framePr widowControl numPr suppressLineNumbers pBdr shd tabs suppressAutoHyphens kinsoku wordWrap overflowPunct topLinePunct autoSpaceDE autoSpaceDN bidi adjustRightInd snapToGrid spacing ind contextualSpacing mirrorIndents suppressOverlap jc textDirection textAlignment textboxTightWrap outlineLvl divId cnfStyle rPr sectPr pPrChange'.split(' ').map(x=>'w:'+x);

const fxHl=h=>{const v=(h.getAttribute('w:val')||'').toLowerCase();return !!v&&!IGNORE_HLS.has(v)};
const fxFill=s=>{const f=(s.getAttribute('w:fill')||'').toUpperCase();return !!f&&!IGNORE_FILLS.has(f)};
const fxColorOn=c=>!STRAY_COLORS.has((c.getAttribute('w:val')||'').toUpperCase());
const fxBoldOn=b=>!/^(0|false)$/i.test(b.getAttribute('w:val')||'');
const fxParas=el=>(el.nodeName==='w:p'?[el]:[]).concat(Array.from(el.getElementsByTagName('w:p')));
const fxText=el=>Array.from(el.getElementsByTagName('w:t')).map(x=>x.textContent||'').join('');
const fxHasTxt=r=>Array.from(r.getElementsByTagName('w:t')).some(t=>(t.textContent||'').replace(/[\s\u00a0\u200b\u2060]/g,''));
const fxRuns=el=>Array.from(el.getElementsByTagName('w:r')).filter(fxHasTxt);

function fxPut(parent,el,order){
  const old=wChild(parent,el.nodeName);if(old)parent.removeChild(old);
  const idx=order.indexOf(el.nodeName);let ref=null;
  for(const c of parent.childNodes){if(c.nodeType!==1)continue;if(order.indexOf(c.nodeName)>idx){ref=c;break}}
  parent.insertBefore(el,ref);
}
function fxPr(host,name){
  let pr=wChild(host,name);
  if(!pr){pr=host.ownerDocument.createElementNS(host.namespaceURI,name);host.insertBefore(pr,host.firstChild)}
  return pr;
}
// Matn oralig‘ini (w:t lar bo‘ylab) almashtirish; start===end bo‘lsa — qo‘shish
function fxEdit(el,start,end,rep){
  const ts=Array.from(el.getElementsByTagName('w:t'));let pos=0,done=false;
  const keep=n=>n.setAttributeNS(FX_NS,'xml:space','preserve');
  if(start===end){
    for(const n of ts){const v=n.textContent||'',to=pos+v.length;
      if(start<=to){n.textContent=v.slice(0,start-pos)+rep+v.slice(start-pos);keep(n);return true}
      pos=to}
    return false;
  }
  for(const n of ts){
    const v=n.textContent||'',from=pos,to=pos+v.length;pos=to;
    if(to<=start||from>=end)continue;
    n.textContent=v.slice(0,Math.max(0,start-from))+(done?'':rep)+v.slice(Math.min(v.length,end-from));
    keep(n);done=true;
  }
  return done;
}
// Belgi (# * + ✓ ✔ →) joyi: harfdan oldin, matn boshida yoki harfdan keyin
function fxFindMark(full){
  let m=full.match(/^([\s\u00a0\u200b\u2060]*)([#*+✓✔→])(?=\s*[\[(]?[A-Da-dА-Да-д](?:[\]).:\-–\s]|$))/);
  if(!m)m=full.match(/^([\s\u00a0\u200b\u2060]*)([#✓✔→]|[*+](?=\s))/);
  if(!m)m=full.match(/^([\s\u00a0\u200b\u2060]*[\[(]?[A-Za-zА-Яа-яЁё][\]).:\-–]\s*)([#✓✔→]|[*+](?=\s))/);
  if(!m)return null;
  const start=m[1].length;let end=start+1;
  while(end<full.length&&/[ \u00a0\t]/.test(full[end]))end++;
  return {start,end,ch:m[2]};
}
function fxAddMark(el,ch){
  const full=fxText(el);if(fxFindMark(full))return;
  const labeled=/^[\s\u00a0\u200b\u2060]*[\[(]?[A-Da-dА-Да-д][\]).:\-–]/.test(full);
  const s=ch+(/[*+]/.test(ch)&&!labeled?' ':'');
  if(el.getElementsByTagName('w:t').length){fxEdit(el,0,0,s);return}
  const p=fxParas(el)[0];if(!p)return;
  const r=p.ownerDocument.createElementNS(p.namespaceURI,'w:r'),t=p.ownerDocument.createElementNS(p.namespaceURI,'w:t');
  t.textContent=s;r.appendChild(t);p.appendChild(r);
}
// Namuna variantdan belgilash usulini olish
function fxKit(el){
  const k={};if(!el)return k;
  for(const r of fxRuns(el)){
    const rp=wChild(r,'w:rPr');if(!rp)continue;
    const h=wChild(rp,'w:highlight');if(h&&!k.hl&&fxHl(h))k.hl=h.cloneNode(true);
    const s=wChild(rp,'w:shd');if(s&&!k.shd&&fxFill(s))k.shd=s.cloneNode(true);
    const c=wChild(rp,'w:color');if(c&&!k.color&&fxColorOn(c))k.color=c.cloneNode(true);
    const b=wChild(rp,'w:b');if(b&&fxBoldOn(b))k.bold=true;
  }
  if(el.nodeName==='w:tc'){const pr=wChild(el,'w:tcPr'),s=pr&&wChild(pr,'w:shd');if(s&&fxFill(s))k.cellShd=s.cloneNode(true)}
  for(const p of fxParas(el)){const pr=wChild(p,'w:pPr'),s=pr&&wChild(pr,'w:shd');if(s&&fxFill(s)){k.paraShd=s.cloneNode(true);break}}
  const mk=fxFindMark(fxText(el));if(mk)k.marker=mk.ch;
  return k;
}
const fxTier=st=>st==='matn'?'color':st==='qalin'?'bold':'t1';
function fxDocKit(draft){
  const good=draft.filter(q=>q.refs&&q.correct&&q.marks.length===1&&q.order.length>1);
  const cnt={};good.forEach(q=>{if(q.style)cnt[q.style]=(cnt[q.style]||0)+1});
  const style=Object.keys(cnt).sort((a,b)=>cnt[b]-cnt[a])[0]||'belgi';
  const s=good.find(q=>q.style===style);
  let node={},c0={};
  if(s){const r=s.refs[s.order.indexOf(s.correct)];node=fxKit(r.node);c0=fxKit(r.c0)}
  let tier=fxTier(style);
  const t1=k=>k.hl||k.shd||k.cellShd||k.paraShd||k.marker;
  if(tier==='t1'&&!t1(node)&&!t1(c0))node.marker='#';
  if(tier==='color'&&!node.color){tier='t1';node={marker:'#'};c0={}}
  return {style,tier,node,c0};
}
function fxApplyKit(el,k,tier){
  if(!el||!k)return;
  const runs=fxRuns(el),ns=el.namespaceURI;
  if(tier==='t1'){
    runs.forEach(r=>{const rp=fxPr(r,'w:rPr');if(k.hl)fxPut(rp,k.hl.cloneNode(true),FX_RPR);if(k.shd)fxPut(rp,k.shd.cloneNode(true),FX_RPR)});
    if(k.cellShd&&el.nodeName==='w:tc')fxPut(fxPr(el,'w:tcPr'),k.cellShd.cloneNode(true),FX_TCPR);
    if(k.paraShd)fxParas(el).forEach(p=>fxPut(fxPr(p,'w:pPr'),k.paraShd.cloneNode(true),FX_PPR));
  }else if(tier==='color'){
    runs.forEach(r=>fxPut(fxPr(r,'w:rPr'),k.color.cloneNode(true),FX_RPR));
  }else if(tier==='bold'){
    runs.forEach(r=>{const rp=fxPr(r,'w:rPr');['w:b','w:bCs'].forEach(n=>fxPut(rp,el.ownerDocument.createElementNS(ns,n),FX_RPR))});
  }
}
function fxStrip(el,tier){
  if(!el)return;
  const runs=Array.from(el.getElementsByTagName('w:r'));
  if(tier==='t1'){
    runs.forEach(r=>{const rp=wChild(r,'w:rPr');if(!rp)return;
      const h=wChild(rp,'w:highlight');if(h&&fxHl(h))rp.removeChild(h);
      const s=wChild(rp,'w:shd');if(s&&fxFill(s))rp.removeChild(s)});
    if(el.nodeName==='w:tc'){const pr=wChild(el,'w:tcPr'),s=pr&&wChild(pr,'w:shd');if(s&&fxFill(s))pr.removeChild(s)}
    fxParas(el).forEach(p=>{const pr=wChild(p,'w:pPr'),s=pr&&wChild(pr,'w:shd');if(s&&fxFill(s))pr.removeChild(s)});
    const m=fxFindMark(fxText(el));if(m)fxEdit(el,m.start,m.end,'');
  }else if(tier==='color'){
    runs.forEach(r=>{const rp=wChild(r,'w:rPr');if(!rp)return;const c=wChild(rp,'w:color');if(c&&fxColorOn(c))rp.removeChild(c)});
  }else{
    runs.forEach(r=>{const rp=wChild(r,'w:rPr');if(!rp)return;['w:b','w:bCs'].forEach(n=>{const b=wChild(rp,n);if(b)rp.removeChild(b)})});
  }
}
function fxApply(q,letter,kit){
  const ref=q.refs[q.order.indexOf(letter)];if(!ref)return;
  fxApplyKit(ref.node,kit.node,kit.tier);
  if(kit.tier==='t1'){
    fxApplyKit(ref.c0,kit.c0,'t1');
    if(kit.node.marker)fxAddMark(ref.node,kit.node.marker);
    if(kit.c0.marker&&ref.c0)fxAddMark(ref.c0,kit.c0.marker);
  }
}
function fxRemove(q,letter){
  const ref=q.refs[q.order.indexOf(letter)];if(!ref)return;
  const tier=fxTier(q.style);
  fxStrip(ref.node,tier);fxStrip(ref.c0,tier);
}
function fxNums(s){
  const out=new Set();
  String(s).replace(/\s*[-–—]\s*/g,'-').split(/[\s,;]+/).forEach(p=>{
    if(!p)return;const m=p.match(/^(\d+)-(\d+)$/);
    if(m){let a=+m[1],b=+m[2];if(a>b)[a,b]=[b,a];if(b-a>600)b=a+600;for(let n=a;n<=b;n++)out.add(n)}
    else if(/^\d+$/.test(p))out.add(+p);
  });
  return [...out];
}

async function openFixer(){
  const name=currentName;
  if(!name||!/\.(docx|pdf)$/i.test(name)){dialog('Javob belgilarini faqat .docx faylda tuzatish mumkin.',[['OK','p']]);return}
  let buf=LATEST[name];
  if(!buf){try{const rec=await Store.get(name);if(rec)buf=rec.buf}catch(_){}}
  if(!buf){dialog('Fayl topilmadi. Uni qayta yuklang.',[['OK','p']]);return}
  try{
    const fx=await renumberDocxBuffer(buf.slice(0));
    if(fx.changed){
      buf=fx.buffer;RN.set(name,true);
      await saveToDevice(name,buf,buf.byteLength);
      const fv=document.getElementById('fromNum').value,tv=document.getElementById('toNum').value;
      allQ=await parseFile(name,buf);applyLoadedQuestions();
      document.getElementById('fromNum').value=fv;document.getElementById('toNum').value=tv;
      if(window.syncEditRow)window.syncEditRow();
    }
  }catch(e){console.warn(e)}
  const isPdf=/\.pdf$/i.test(name),renumDone=RN.get(name)&&!RN.pdf.has(name),renum=true;
  const ctx={};let arr;
  try{arr=isPdf?await parsePdf(buf.slice(0)):await parseDocx(buf.slice(0),ctx)}catch(e){dialog('❌ '+e.message,[['OK','p']]);return}
  const draft=arr.draft||[];
  const gen=true; // har doim bir xil belgilangan toza Word tayyorlanadi
  if(!draft.length||(!gen&&!draft.every(q=>q.refs))){
    dialog('Bu faylni tuzatib bo‘lmaydi (dastur o‘zi saqlagan yoki o‘qib bo‘lmaydigan format). Asl Word faylni qayta yuklang.',[['OK','p']]);return;
  }
  const state=new Map(),shown=new Set();
  const addQ=(q,kind)=>{shown.add(q);if(!state.has(q))state.set(q,{init:new Set(q.marks),sel:new Set(q.marks),del:new Set(),kind})};
  const cntOpt={};draft.forEach(q=>cntOpt[q.order.length]=(cntOpt[q.order.length]||0)+1);
  const usual=+Object.keys(cntOpt).sort((a,b)=>cntOpt[b]-cntOpt[a])[0]||4;
  draft.forEach(q=>{if(q.order.length<2)return;if(!q.marks.length)addQ(q,'none');else if(q.marks.length>1)addQ(q,'many');else if(q.conflict)addQ(q,'dup');else if(q.order.length>usual)addQ(q,'odd')});
  const cntK=k=>[...state.values()].filter(s=>s.kind===k).length;
  const nNone=cntK('none'),nMany=cntK('many'),nDup=cntK('dup'),nOdd=cntK('odd');
  // bir xil savol (matni va variantlari bir xil) — o‘chirilgan variantlar hisobga olinmaydi
  const gkey=q=>{const st=state.get(q),del=st?st.del:null;return JSON.stringify([normTx(q.text),q.order.filter(l=>!del||!del.has(l)).map(l=>normTx(q.options[l])).sort()])};
  const siblings=q=>{if(q.order.length<2)return[];const k=gkey(q);return draft.filter(x=>x!==q&&x.order.length>1&&gkey(x)===k)};

  const o=document.createElement('div');o.className='fx';
  o.innerHTML='<div class="fx-h"><span>🛠 Xatoliklarni to‘g‘irlash</span><button type="button" class="fx-x">✕</button></div>'
   +'<div class="fx-b"><div class="fx-num" hidden style="margin-bottom:10px;padding:10px 12px;border-radius:10px;background:#dcfce7;color:#166534;font-weight:600"></div><div class="fx-note"></div>'
   +'<div class="fx-add"><label>Xato javob belgilangan savol raqamini kiriting va to‘g‘ri javobni belgilang</label>'
   +'<div class="fx-row"><input type="text" inputmode="text" placeholder="Masalan: 12, 15, 20-25"><button type="button" class="fx-addb">➕ Qo‘shish</button></div><div class="fx-msg"></div></div>'
   +'<div class="fx-list"></div></div>'
   +'<div class="fx-f"><button type="button" class="fx-ok" disabled>💾 Faylga qo‘llash</button></div>';
  document.body.appendChild(o);
  const $=s=>o.querySelector(s);
  $('.fx-note').textContent='Javob belgilanmagan: '+nNone+' ta, bittadan ko‘p belgilangan: '+nMany+' ta'+(nDup?', bir xil savolga har xil javob: '+nDup+' ta':'')+(nOdd?', variantlari '+usual+' tadan ko‘p: '+nOdd+' ta':'')+' savol. To‘g‘ri variant ustiga bosing — faqat o‘sha belgi qoladi.'+(nOdd?' Ortiqcha (boshqa savoldan qolib ketgan) variantni 🗑 tugmasi bilan o‘chiring; qolgan variantlar harflari avtomatik tartiblanadi.':'');
  if(renumDone){const e=$('.fx-num');e.hidden=false;e.textContent='✅ Raqamlash xatosi bartaraf etildi: savollar 1 dan '+draft.length+' gacha tartiblandi.'}

  const changed=()=>[...state].filter(([q,s])=>s.del.size||!(s.sel.size===s.init.size&&[...s.sel].every(l=>s.init.has(l))));
  const status=(st)=>(st.kind==='manual'?'✏️ ':'')+(st.sel.size===1?'✅ Bitta javob tanlangan':st.sel.size>1?'⚠ '+st.sel.size+' ta javob belgilangan':'⛔ Javob belgilanmagan')+(st.del.size?' · 🗑 '+st.del.size+' ta variant o‘chiriladi':'');
  const redraw=q=>{const el=o.querySelector('#fxq'+draft.indexOf(q));if(el)el.replaceWith(card(q))};
  // bir xil savollarda tanlangan javob matni bo‘yicha hammasini moslashtiradi
  function syncGroup(q,strict){
    const sibs=siblings(q);if(!sibs.length)return[];
    const pick1=x=>{const s=state.get(x);return s&&s.sel.size===1?normTx(x.options[[...s.sel][0]]):null};
    let tx=pick1(q);
    if(tx===null&&!strict){const f=sibs.find(x=>pick1(x)!==null);if(f)tx=pick1(f)}
    const done=[];
    [q,...sibs].forEach(x=>{
      if(!state.has(x))addQ(x,'dup');else shown.add(x);
      const sx=state.get(x);
      const L2=tx===null?null:x.order.find(l=>!sx.del.has(l)&&normTx(x.options[l])===tx);
      const same=L2?(sx.sel.size===1&&sx.sel.has(L2)):sx.sel.size===0;
      if(tx!==null&&!L2)return;
      if(!same){sx.sel.clear();if(L2)sx.sel.add(L2);if(x!==q)done.push(x)}
      if(x!==q)redraw(x);
    });
    return sibs;
  }
  // variant o‘chirilganda bir xil savol topilsa: javobni o‘zgartirmaymiz, faqat ro‘yxatga chiqaramiz
  function revealGroup(q){
    const sibs=siblings(q);if(!sibs.length)return[];
    const pick1=x=>{const s=state.get(x);return s&&s.sel.size===1?normTx(x.options[[...s.sel][0]]):null};
    const a=pick1(q),diff=sibs.filter(x=>pick1(x)!==a);
    if(diff.length)[q,...sibs].forEach(x=>{if(!state.has(x))addQ(x,'dup');else shown.add(x)});
    return diff;
  }
  function pickOpt(q,L){
    const st=state.get(q);
    if(st.sel.size===1&&st.sel.has(L))st.sel.clear();else{st.sel.clear();st.sel.add(L)}
    const fresh=siblings(q).some(x=>!shown.has(x));
    const sibs=syncGroup(q,true);
    if(fresh){render();const el=o.querySelector('#fxq'+draft.indexOf(q));if(el)el.scrollIntoView({block:'nearest'})}else{redraw(q);updateFoot()}
    const m=$('.fx-msg');m.textContent='';if(sibs.length)m.textContent='🔁 Bir xil savol(lar): '+sibs.map(x=>'#'+(x.sourceNum||x.num)).join(', ')+' — javob ham shunga moslashtirildi.';
  }
  function toggleDel(q,L){
    const st=state.get(q);
    if(st.del.has(L))st.del.delete(L);
    else{
      if(q.order.length-st.del.size<=2){$('.fx-msg').textContent='Savolda kamida 2 ta variant qolishi kerak.';return}
      st.del.add(L);st.sel.delete(L);
    }
    const diff=revealGroup(q);
    render();
    const m=$('.fx-msg');
    const extra=diff.length?' Bir xil savol topildi: '+diff.map(x=>'#'+(x.sourceNum||x.num)).join(', ')+' — javoblari har xil, to‘g‘risini tanlang (hammasida moslashadi).':'';
    if(st.del.has(L))m.textContent='🗑 #'+(q.sourceNum||q.num)+' savoldan '+L+') o‘chiriladi.'+extra;
    else m.textContent='↩ '+L+') qaytarildi.'+extra;
    const el=o.querySelector('#fxq'+draft.indexOf(q));if(el)el.scrollIntoView({block:'nearest'});
  }
  const looksStray=t=>{const s=String(t).replace(/<[^>]+>/g,'').trim();return /[?:]$/.test(s)};
  function updateFoot(){const n=changed().length,b=$('.fx-ok');b.disabled=!n&&!renum;b.textContent=n?'💾 Qo‘llash va yuklab olish ('+n+')':renum?'📥 Tuzatilgan faylni yuklab olish':'💾 Qo‘llash va yuklab olish'}
  function card(q){
    const st=state.get(q),c=document.createElement('div');c.className='fxc';c.id='fxq'+draft.indexOf(q);
    const h=document.createElement('div');h.className='fxh';
    const b=document.createElement('b');b.textContent='#'+(q.sourceNum||q.num);
    const t=document.createElement('span');t.className='fxt';t.textContent=status(st);
    h.append(b,t);
    const tx=document.createElement('div');tx.className='fxq';tx.innerHTML=safeHTML(q.text);
    c.append(h,tx);
    if(q.order.length>usual){const tp=document.createElement('div');tp.className='fxtip';tp.textContent='Bu savolda '+q.order.length+' ta variant bor (odatda '+usual+' ta). Boshqa savoldan qolib ketgan variant bo‘lsa, uni 🗑 bilan o‘chiring.';c.append(tp)}
    const live=q.order.length-st.del.size;
    q.order.forEach(L=>{
      const isDel=st.del.has(L);
      const r=document.createElement('div');r.className='fxo'+(isDel?' del':st.sel.has(L)?(st.sel.size>1?' warn':' on'):'')+(!isDel&&q.order.length>usual&&looksStray(q.options[L])?' sus':'');
      const lb=document.createElement('b');lb.textContent=L+')';
      const sp=document.createElement('span');sp.innerHTML=safeHTML(q.options[L]);
      r.append(lb,sp);
      r.onclick=()=>{if(isDel)return;pickOpt(q,L)};
      if(isDel||(live>2&&(q.order.length>usual||st.kind==='manual'))){
        const d=document.createElement('button');d.type='button';d.className='fxd';
        d.textContent=isDel?'↩':'🗑';d.title=isDel?'Qaytarish':'Bu variantni o‘chirish';
        d.onclick=e=>{e.stopPropagation();toggleDel(q,L)};
        r.append(d);
      }
      c.append(r);
    });
    return c;
  }
  function render(){
    const L=$('.fx-list');L.textContent='';
    const list=draft.filter(q=>shown.has(q));
    if(!list.length){const e=document.createElement('div');e.className='fxe';e.textContent='✅ Avtomatik aniqlangan xatolik yo‘q. Noto‘g‘ri variant belgilangan savol bo‘lsa, raqamini yuqoriga kiriting.';L.append(e)}
    updateFoot();
    [['none','⛔ To‘g‘ri javob belgilanmagan savollar'],['many','⚠ Bittadan ko‘p javob belgilangan savollar'],['dup','🔁 Bir xil savolga har xil javob (birini tanlasangiz, qolganlari ham moslashadi)'],['odd','🧹 Variantlari odatdagidan ko‘p — ortiqcha qoldiq variantni o‘chiring'],['manual','✏️ Qo‘lda qo‘shilgan savollar']].forEach(([k,title])=>{
      const g=list.filter(q=>state.get(q).kind===k);if(!g.length)return;
      const h=document.createElement('h3');h.style.cssText='margin:16px 0 8px;font-size:15px';h.textContent=title+' ('+g.length+')';
      L.append(h,...g.map(card));
    });
    updateFoot();
  }
  function addNums(){
    const inp=$('.fx-add input'),msg=$('.fx-msg'),nums=fxNums(inp.value);
    if(!nums.length){msg.textContent='Savol raqamini kiriting.';return}
    const ok=[],miss=[];let first=null;
    nums.forEach(n=>{
      const qs=draft.filter(q=>Number(q.sourceNum||q.num)===n&&q.order.length>1);
      if(!qs.length){miss.push(n);return}
      qs.forEach(q=>{if(!state.has(q))addQ(q,'manual');else shown.add(q);if(!first)first=q});
      ok.push(n);
    });
    inp.value='';
    msg.textContent=(ok.length?'✅ Qo‘shildi: '+ok.join(', ')+'. ':'')+(miss.length?'❌ Topilmadi: '+miss.join(', '):'');
    render();
    if(first){const el=o.querySelector('#fxq'+draft.indexOf(first));if(el)el.scrollIntoView({block:'start',behavior:'smooth'})}
  }
  const close=()=>{if(changed().length&&!window.confirm('Saqlanmagan o‘zgarishlar yo‘qoladi. Yopilsinmi?'))return;o.remove()};
  $('.fx-x').onclick=close;
  $('.fx-addb').onclick=addNums;
  $('.fx-add input').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();addNums()}});

  async function apply(){
    const btn=$('.fx-ok');btn.disabled=true;btn.textContent='⏳ Saqlanmoqda…';
    try{
      const idx=new Map(draft.map((q,i)=>[q,i])),ch=changed();
      // asl draft o‘zgarmasligi uchun nusxada ishlaymiz (xato bo‘lsa qayta urinish mumkin)
      const nd=draft.map(q=>({...q,options:{...q.options},order:[...q.order],marks:[...q.marks]}));
      const want=new Map();
      ch.forEach(([q,st])=>{
        const t=nd[idx.get(q)],keep=q.order.filter(l=>!st.del.has(l));
        if(keep.length<2)throw new Error('#'+(q.sourceNum||q.num)+' savolda kamida 2 ta variant qolishi kerak');
        const map={},opts={};
        keep.forEach((l,i)=>{const nl='ABCDEFGH'[i];map[l]=nl;opts[nl]=q.options[l]});
        const sel=[...st.sel].filter(l=>map[l]).map(l=>map[l]);
        t.order=keep.map(l=>map[l]);t.options=opts;t.marks=sel;t.correct=sel.length===1?sel[0]:'';
        want.set(t,new Set(sel));
      });
      let out=await buildDocx(nd);
      // Yozilgan belgilar qayta o‘qilganda to‘g‘ri chiqishini tekshiramiz
      const cd=(await parseDocx(out.slice(0))).draft||[];
      let okN=0;
      ch.forEach(([q,st])=>{const t=nd[idx.get(q)],r=cd[idx.get(q)];if(!r)return;const w=want.get(t);
        if(r.order.length===t.order.length&&(w.size===1?(r.marks.length===1&&r.marks[0]===[...w][0]):(r.marks.length===w.size)))okN++});
      const saveName=isPdf?name.replace(/\.pdf$/i,'')+'_tuzatilgan.docx':name;
      if(okN<ch.length){
        out=await buildDocx(nd);okN=ch.length;
      }
      await saveToDevice(saveName,out,out.byteLength);
      const fv=document.getElementById('fromNum').value,tv=document.getElementById('toNum').value;
      allQ=await parseFile(saveName,out);currentName=saveName;
      document.getElementById('fileName').textContent='📄 '+saveName;
      await refreshSaved(saveName);
      applyLoadedQuestions();
      document.getElementById('fromNum').value=fv;document.getElementById('toNum').value=tv;
      if(window.syncEditRow)window.syncEditRow();
      showDone(ch.length,okN,out);
      if(!ch.length||okN===ch.length)$('.fx-main').click();
    }catch(e){
      console.error(e);
      $('.fx-msg').textContent='❌ Xatolik: '+e.message;
      btn.disabled=false;btn.textContent='💾 Faylga qo‘llash';
    }
  }
  function showDone(total,okN,out){
    const fixedName=name.replace(/\.(docx|pdf)$/i,'').replace(/_(raqamlangan|tuzatilgan)$/i,'')+'_tuzatilgan.docx';
    pendingCorrectedDocx={buffer:out,name:fixedName};
    const inTg=document.documentElement.classList.contains('tg-app')||!!(window.Telegram&&window.Telegram.WebApp&&window.Telegram.WebApp.initData);
    const rem=report();
    const body=$('.fx-b');body.textContent='';
    const d=document.createElement('div');d.className='fxdone';
    const ic=document.createElement('div');ic.style.fontSize='44px';ic.textContent=okN===total?'✅':'⚠️';
    const tt=document.createElement('b');tt.textContent=(total?total+' ta savol faylda tuzatildi':'Raqamlash tuzatilgan fayl tayyor')+(okN<total?' ('+(total-okN)+' tasi to‘liq tekshiruvdan o‘tmadi)':'');
    const p=document.createElement('p');
    p.textContent=(inTg?'Tuzatilgan faylni bot chatiga yuborish uchun pastdagi tugmani bosing.':'Tuzatilgan faylni qurilmangizga yuklab olish uchun pastdagi tugmani bosing.')
      +(rem?' Hali tuzatilmagan xatoliklar bor — «Xatoliklar ro‘yxati» tugmasidan ko‘ring.':' Fayl qurilma xotirasida ham yangilandi.');
    const sendStatus=document.createElement('div');sendStatus.id='sendStatus';sendStatus.style.cssText='margin-top:12px;font-weight:600;word-break:break-word';
    d.append(ic,tt,p,sendStatus);body.append(d);
    const f=$('.fx-f');f.textContent='';
    const m=document.createElement('button');m.type='button';m.className='fx-main';
    if(inTg){m.textContent='📤 Botga yuborish';m.onclick=()=>sendCorrectedToBot(m,o)}
    else{m.textContent='📥 Tuzatilgan faylni yuklab olish';m.onclick=()=>{browserDownload(out,fixedName);sendStatus.textContent='Fayl yuklab olindi: '+correctedFileName(fixedName)}}
    const x=document.createElement('button');x.type='button';x.textContent='Yopish';x.onclick=()=>o.remove();
    f.append(m,x);
    $('.fx-x').onclick=()=>o.remove();
  }
  $('.fx-ok').onclick=apply;
  render();
}

