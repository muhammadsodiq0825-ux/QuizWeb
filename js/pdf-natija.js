// ══ PDF, xatolarni tahrirlash, natija rejimi ══
const X=(k,...a)=>{const d={
 few:['Javoblar 2 tadan kam','Меньше двух ответов','Fewer than 2 answers'],
 add:['➕ Javob qo‘shish','➕ Добавить ответ','➕ Add answer'],
 ex:['📥 Tuzatilgan faylni yuklab olish','📥 Скачать исправленный файл','📥 Download fixed file'],
 ocr:['Skanerlangan sahifa o‘qilmoqda (matnni tekshirib chiqing)','Распознаётся скан (проверьте текст)','Reading scanned page (check the text)'],
 ed:['🛠 Tahrirlash va to‘g‘irlash','🛠 Редактировать и исправить','🛠 Edit and fix'],
 warn:['⚠ Faylda xatoliklar bor:','⚠ В файле есть ошибки:','⚠ The file has errors:'],
 none:['To‘g‘ri javob belgilanmagan','Без отмеченного ответа','No correct answer marked'],
 many:['Bir nechta javob belgilangan','Отмечено несколько ответов','Several answers marked'],
 num:['Raqamlash xatosi','Ошибки нумерации','Numbering errors'],
 mix:['Belgilash usuli har xil','Разные способы отметки','Mixed marking styles'],
 ask:['Xatoliklarni to‘g‘irlashni istaysizmi?','Хотите исправить ошибки?','Do you want to fix them?'],
 yes:['Ha','Да','Yes'],no:['Yo‘q','Нет','No'],
 fix:['🔢 Raqamlarni to‘g‘irlash','🔢 Исправить номера','🔢 Fix numbering'],
 uni:['🎨 Bir xil belgilash','🎨 Единый стиль','🎨 Unify marks'],
 bad:['Faqat xatolar / hammasi','Только ошибки / все','Errors only / all'],
 save:['💾 Saqlash','💾 Сохранить','💾 Save'],close:['Bekor qilish','Отмена','Cancel'],
 fail:['Saqlab bo‘lmadi. O‘zgarishlar faqat sahifa yopilguncha turadi.','Не удалось сохранить. Изменения только до закрытия страницы.','Could not save. Changes last until the page is closed.'],
 when:['Testning natijasi qachon ko‘rsatilsin?','Когда показывать результат?','When should results be shown?'],
 end:['Oxirida','В конце','At the end'],now:['Belgilanishi bilanoq','Сразу после ответа','Immediately'],
 scan:['PDF ichida matn topilmadi (skanerlangan rasm bo‘lishi mumkin).','В PDF нет текста (возможно, скан).','No text in this PDF (it may be a scan).']};
 return d[k][Math.max(0,['uz','ru','en'].indexOf(lang))]};

function qMeta(opts,ci,L){
  const tests=[['belgi',o=>o.explicit],['rang',o=>o.marks.hl>0||o.marks.cellShd],['matn',o=>o.marks.color>0],['qalin',o=>o.marks.bold>0&&o.marks.bold>=o.marks.total*.6]];
  const hit=f=>opts.map((o,i)=>f(o)?i:-1).filter(i=>i>=0);
  let set=hit(o=>tests[0][1](o)||tests[1][1](o));
  if(!set.length)set=hit(tests[2][1]); if(!set.length)set=hit(tests[3][1]);
  if(ci>=0&&set.length<2)set=[ci];
  const t=set.length&&tests.find(x=>x[1](opts[ci>=0?ci:set[0]]));
  return {marks:set.map(i=>L[i]),style:t?t[0]:''};
}
function normTx(h){return String(h).replace(/\u00a0|&nbsp;/g,' ').replace(/\s+/g,' ').trim()}
function sameOpt(q,a,b){return a===b||normTx(q.options[a])===normTx(q.options[b])}
function markConflicts(draft){
  const g=new Map();
  draft.forEach(q=>{q.conflict=false;if(q.marks.length!==1||!q.correct||q.order.length<2)return;
    const k=JSON.stringify([normTx(q.text),q.order.map(l=>normTx(q.options[l])).sort()]);
    (g.get(k)||g.set(k,[]).get(k)).push(q)});
  g.forEach(a=>{if(new Set(a.map(q=>normTx(q.options[q.correct]))).size>1)a.forEach(q=>q.conflict=true)});
}
async function expandLists(zip,xml){
  const nf=zip.file('word/numbering.xml');if(!nf)return false;
  const X=async f=>new DOMParser().parseFromString(await f.async('string'),'application/xml');
  const num=await X(nf),st=zip.file('word/styles.xml')?await X(zip.file('word/styles.xml')):null;
  const all=(n,t)=>Array.from(n.getElementsByTagName(t)),val=(n,t)=>{const e=n&&n.getElementsByTagName(t)[0];return e?e.getAttribute('w:val'):null};
  const abs={};all(num,'w:abstractNum').forEach(a=>{const L=abs[a.getAttribute('w:abstractNumId')]={};all(a,'w:lvl').forEach(l=>L[l.getAttribute('w:ilvl')]={f:val(l,'w:numFmt'),start:+val(l,'w:start')||1})});
  const map={};all(num,'w:num').forEach(n=>map[n.getAttribute('w:numId')]=val(n,'w:abstractNumId'));
  const styles={};if(st)all(st,'w:style').forEach(x=>{const p=x.getElementsByTagName('w:numPr')[0];if(p)styles[x.getAttribute('w:styleId')]=p});
  const count={};let changed=false;
  all(xml,'w:p').forEach(p=>{
    if(!p.textContent.trim())return;
    const np=p.getElementsByTagName('w:numPr')[0]||styles[val(p,'w:pStyle')];if(!np)return;
    const id=val(np,'w:numId'),lv=val(np,'w:ilvl')||'0',d=abs[map[id]]&&abs[map[id]][lv];if(!d)return;
    const k=map[id]+':'+lv;count[k]=k in count?count[k]+1:d.start;
    if(d.f==='decimal')Object.keys(count).forEach(o=>{if(o.startsWith(map[id]+':')&&+o.split(':')[1]>+lv)delete count[o]});
    const label=d.f==='decimal'?count[k]+'. ':/Letter$/.test(d.f)?'ABCDEFGH'[(count[k]-1)%8]+') ':'';
    if(!label)return;
    const r=xml.createElementNS(p.namespaceURI,'w:r'),t=xml.createElementNS(p.namespaceURI,'w:t');
    t.setAttribute('xml:space','preserve');t.textContent=label;r.appendChild(t);
    const first=p.getElementsByTagName('w:r')[0];first?first.parentNode.insertBefore(r,first):p.appendChild(r);changed=true;
  });
  return changed;
}
// Raqam | savol | A | B | C | D ko‘rinishidagi jadval
function wideTable(xml){
  const rows=Array.from(xml.getElementsByTagName('w:tr')).map(r=>Array.from(r.childNodes).filter(c=>c.nodeName==='w:tc'));
  const good=rows.filter(c=>c.length>=5&&c.length<=10&&/^\d{1,4}[.)]?$/.test(plainText(c[0])));
  if(!good.length||good.length<rows.length-2)return null;
  return good.map(c=>{
    const L='ABCDEFGH',options={},order=[];
    const opts=c.slice(2).filter(x=>plainText(x)).map(x=>{const raw=plainText(x),m=raw.match(CORRECT_RE);
      const marks=strictMarks(x),pr=wChild(x,'w:tcPr'),sh=pr&&wChild(pr,'w:shd');if(sh&&!IGNORE_FILLS.has((sh.getAttribute('w:fill')||'').toUpperCase()))marks.cellShd=true;
      const t0=(m?raw.slice(m[0].length):raw).trim(),em=endMark(t0);return {text:em.s,explicit:!!m||em.hit,marks}});
    const ci=resolveCorrect(opts);
    opts.forEach((o,i)=>{options[L[i]]=o.text;order.push(L[i])});
    return {num:parseInt(plainText(c[0])),text:plainText(c[1]),options,order,correct:ci<0?'':L[ci],...qMeta(opts,ci,L)};
  });
}
function fromDraft(draft){
  draft.forEach((q,i)=>{if(!q.num)q.num=i?draft[i-1].num+1:1});
  markConflicts(draft);
  const ok=q=>!q.conflict&&q.correct&&q.marks.length===1&&q.order.length>1;
  const a=draft.filter(ok);
  a.draft=draft; a.skippedNums=draft.filter(q=>!ok(q)).map(q=>q.num).sort((x,y)=>x-y);
  return a;
}
function problems(d){
  const c={}; d.forEach(q=>{if(q.style)c[q.style]=(c[q.style]||0)+1});
  return {none:d.filter(q=>!q.marks.length).length, many:d.filter(q=>q.marks.length>1).length, few:d.filter(q=>q.order.length<2).length,
    num:d.filter((q,i)=>i&&q.num!==d[i-1].num+1).length,
    mix:Object.keys(c).length>1?Object.keys(c).length:0,
    main:Object.keys(c).sort((a,b)=>c[b]-c[a])[0]||'rang'};
}
const hasErr=p=>p.none||p.many||p.few||p.num||p.mix;
function dialog(html,buttons){
  const o=document.createElement('div');o.className='qx';
  o.innerHTML='<div><div>'+html+'</div></div>';
  buttons.forEach(([label,cls,fn,keep])=>{const b=document.createElement('button');b.textContent=label;b.className=cls;b.onclick=()=>{if(!keep)o.remove();fn&&fn(b,o)};o.firstChild.appendChild(b)});
  document.body.appendChild(o);return o;
}
// Begona fayldan kelgan matnda faqat data: rasmlarga ruxsat
function clean(d){
  const re=/(<img src="data:image\/[\w+.-]+;base64,[A-Za-z0-9+\/=]+" class="[\w -]+" alt="\w*">)/;
  const c=v=>{const p=String(v).split(re);return p.length>1?p.map((t,i)=>i%2?t:t.replace(/</g,'&lt;')).join(''):p[0]};
  return d.map(q=>{const order=q.order.filter(l=>/^[A-H]$/.test(l)),options={};order.forEach(l=>options[l]=c(q.options[l]));
    return {num:+q.num||0,text:c(q.text),order,options,marks:q.marks.filter(l=>order.includes(l)),correct:order.includes(q.correct)?q.correct:'',style:['belgi','rang','matn','qalin'].includes(q.style)?q.style:''}});
}

// ── PDF ──
const loadJs=(urls,ok)=>ok()?Promise.resolve():new Promise((res,rej)=>{
  const s=document.createElement('script');s.src=urls[0];s.onload=res;
  s.onerror=()=>{s.remove();urls.length>1?loadJs(urls.slice(1),ok).then(res,rej):rej(new Error('Kutubxona yuklanmadi, internetni tekshiring'))};
  document.head.appendChild(s);
});
const PDFJS=['https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js','https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.min.js'];
async function pageImages(page,vp){
  const ops=await page.getOperatorList(),O=pdfjsLib.OPS,T=pdfjsLib.Util,out=[],st=[];let m=[1,0,0,1,0,0];
  ops.fnArray.forEach((f,i)=>{const a=ops.argsArray[i];
    if(f===O.save)st.push(m);else if(f===O.restore)m=st.pop()||m;else if(f===O.transform)m=T.transform(m,a);
    else if(f===O.paintFormXObjectBegin){st.push(m);if(a[0])m=T.transform(m,a[0])}else if(f===O.paintFormXObjectEnd)m=st.pop()||m;
    else if(f===O.paintImageXObject||f===O.paintInlineImageXObject||f===O.paintImageMaskXObject){
      const t=T.transform(vp.transform,m),xs=[0,t[0],t[2],t[0]+t[2]].map(v=>v+t[4]),ys=[0,t[1],t[3],t[1]+t[3]].map(v=>v+t[5]);
      const r={x:Math.min(...xs),y:Math.min(...ys),x2:Math.max(...xs),y2:Math.max(...ys)};
      if(r.x2-r.x>8&&r.y2-r.y>8)out.push(r);
    }});
  return out;
}
async function pdfLines(buf,grid){
  await loadJs(PDFJS,()=>window.pdfjsLib);
  pdfjsLib.GlobalWorkerOptions.workerSrc=PDFJS[0].replace('pdf.min','pdf.worker.min');
  const doc=await pdfjsLib.getDocument({data:buf.slice(0),isEvalSupported:false}).promise, lines=[];
  let ocr=null;
  try{
  for(let n=1;n<=doc.numPages;n++){
    const page=await doc.getPage(n), vp=page.getViewport({scale:2});
    const cv=document.createElement('canvas');cv.width=vp.width;cv.height=vp.height;
    const g=cv.getContext('2d',{willReadFrequently:true});
    g.fillStyle='#fff';g.fillRect(0,0,cv.width,cv.height);
    await page.render({canvasContext:g,viewport:vp}).promise;
    if(grid)grid[n]=findGrid(g,cv.width,cv.height);
    let raw=(await page.getTextContent()).items.filter(it=>it.str.trim()&&!/^[•▪◦●‣\uF0B7\uF0A7\uF0D8]$/.test(it.str.trim())).map(it=>{
      const m=pdfjsLib.Util.transform(vp.transform,it.transform);
      let font='';try{font=page.commonObjs.get(it.fontName).name||''}catch(e){}
      return {s:it.str,x:m[4],y:m[5],w:it.width*2,h:Math.hypot(m[2],m[3])||16,bold:/bold|black|heavy/i.test(font)};
    });
    let imgs=[];
    if(!raw.length){
      setInfo(X('ocr')+': '+n+'/'+doc.numPages,'');
      if(!ocr){
        await loadJs(['https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js','https://unpkg.com/tesseract.js@5.1.1/dist/tesseract.min.js'],()=>window.Tesseract);
        ocr=await Tesseract.createWorker(['uzb','rus','eng']);
      }
      // rangli fon OCR ga xalaqit bermasligi uchun oqartiriladi
      const bw=document.createElement('canvas');bw.width=cv.width;bw.height=cv.height;
      const im=g.getImageData(0,0,cv.width,cv.height),q=im.data;
      for(let i=0;i<q.length;i+=4){const lum=.3*q[i]+.59*q[i+1]+.11*q[i+2],v=lum>100&&Math.max(q[i],q[i+1],q[i+2])>200?255:lum;q[i]=q[i+1]=q[i+2]=v}
      bw.getContext('2d').putImageData(im,0,0);
      const {data}=await ocr.recognize(bw);
      raw=data.lines.flatMap(l=>l.words.filter(w=>w.text.trim()).map(w=>({s:w.text,x:w.bbox.x0,y:l.bbox.y1-(l.bbox.y1-l.bbox.y0)*.2,w:w.bbox.x1-w.bbox.x0,h:l.bbox.y1-l.bbox.y0,bold:false})));
    }else imgs=await pageImages(page,vp);
    for(const it of raw){
      const px=g.getImageData(it.x,it.y-it.h*.8,Math.max(1,it.w),Math.max(1,it.h)).data;
      let sat=0;for(let i=0;i<px.length;i+=4)if(Math.max(px[i],px[i+1],px[i+2])-Math.min(px[i],px[i+1],px[i+2])>35)sat++;
      const f=sat/(px.length/4);it.hl=f>.4;it.color=f>.04&&f<=.4;
    }
    // ikki ustun: o‘rtada bo‘sh yo‘lak va ikkala tomonda savol raqamlari
    const W=cv.width,num=a=>a.filter(i=>/^\s*\d{1,4}\s*[.)]/.test(i.s)).length;
    let cols=[raw],edges=[[0,W]];
    for(let x=W*.4;x<W*.6;x+=6){
      if(raw.some(i=>i.x<x&&i.x+i.w>x))continue;
      const L=raw.filter(i=>i.x<x),R=raw.filter(i=>i.x>=x);
      if(num(L)>1&&num(R)>1){cols=[L,R];edges=[[0,x],[x,W]];break}
    }
    const need=imgs.length||raw.some(i=>/[\uE000-\uF8FF\uFFFD∫∑√∏∂]/.test(i.s));
    cols.forEach((items,c)=>{
      items.sort((a,b)=>Math.abs(a.y-b.y)>7?a.y-b.y:a.x-b.x);
      let L=null;
      for(const it of items){
        const gap=L?it.x-L.end:0;
        if(!L||Math.abs(it.y-L.y)>7||(gap>33&&/^\s*[#*+]?\s*[A-Da-d]\s*[).]/.test(it.s))){
          L={y:it.y,x:it.x,h:it.h,end:it.x,parts:[],s:'',col:n+':'+c,right:edges[c][1],cv:need?cv:null,
             imgs:imgs.filter(r=>(r.x+r.x2)/2>=edges[c][0]&&(r.x+r.x2)/2<edges[c][1])};lines.push(L)}
        L.s+=(L.parts.length?(gap>24?'\t':gap>3?' ':''):'')+it.s;
        L.end=it.x+it.w;L.parts.push(it);
      }
    });
    if(!need)cv.width=cv.height=0;
  }
  }finally{if(ocr)await ocr.terminate()}
  return lines;
}
// Rasm yoki formula bor bo‘lak sahifadan qirqib olinadi; belgi ranglari o‘chiriladi
function crop(ls,next,skip){
  const a=ls[0],z=ls[ls.length-1];if(!a.cv)return '';
  const top=a.y-a.h*1.1, bottom=next&&next.col===a.col?next.y-next.h*1.1:Math.max(z.y+z.h*.5,...a.imgs.filter(r=>r.y>=top).map(r=>r.y2));
  const inside=a.imgs.some(r=>(r.y+r.y2)/2>=top&&(r.y+r.y2)/2<bottom);
  if(!inside&&!ls.some(l=>/[\uE000-\uF8FF\uFFFD∫∑√∏∂]/.test(l.s)))return '';
  const p=a.parts[0], x=Math.max(0,a.x+(skip?p.w*Math.min(1,skip/p.s.length):0));
  const w=Math.round(a.right-x), h=Math.round(Math.min(bottom,a.cv.height)-top);if(w<2||h<2)return '';
  const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');
  g.fillStyle='#fff';g.fillRect(0,0,w,h);g.drawImage(a.cv,x,top,w,h,0,0,w,h);
  if(ls.some(l=>l.parts.some(i=>i.hl||i.color))){
    const d=g.getImageData(0,0,w,h),q=d.data;
    for(let i=0;i<q.length;i+=4){const mx=Math.max(q[i],q[i+1],q[i+2]),mn=Math.min(q[i],q[i+1],q[i+2]);
      if(mx-mn>35){const v=(q[i]+q[i+1]+q[i+2])/3>140?255:0;q[i]=q[i+1]=q[i+2]=v}}
    g.putImageData(d,0,0);
  }
  return '<img src="'+c.toDataURL('image/jpeg',.85)+'" class="formula-img crop" alt="">';
}
// Sahifadagi jadval chiziqlari: ikki ustunli (belgi | matn) jadval
function findGrid(g,W,H){
  const d=g.getImageData(0,0,W,H).data,dk=(x,y)=>{const i=(y*W+x)*4;return .3*d[i]+.59*d[i+1]+.11*d[i+2]<140};
  const hs=[];
  for(let y=0;y<H;y++){let run=0,best=0,end=0;for(let x=0;x<W;x++){if(dk(x,y)){if(++run>best){best=run;end=x}}else run=0}
    if(best>W*.45){const last=hs[hs.length-1];if(last&&y-last.y<5)last.y=y;else hs.push({y,x0:end-best+1,x1:end})}}
  const vs=[];
  for(let x=0;x<W;x++){const segs=[];let a=-1,gap=0;
    for(let y=0;y<=H;y++){if(y<H&&dk(x,y)){if(a<0)a=y;gap=0}else if(a>=0&&(++gap>3||y===H)){if(y-gap-a>30)segs.push([a,y-gap+1]);a=-1;gap=0}}
    const len=segs.reduce((n,q)=>n+q[1]-q[0],0);
    if(len>30){const last=vs[vs.length-1];if(last&&x-last.x<6){if(len>last.len)Object.assign(last,{len,segs});last.x=x}else vs.push({x,len,segs})}}
  if(vs.length!==3)return null;
  const [l,m,r]=vs,rows=[];
  m.segs.forEach(([a,b])=>{const cut=[a,...hs.map(h=>h.y).filter(y=>y>a+6&&y<b-6),b];for(let i=0;i<cut.length-1;i++)rows.push([cut[i],cut[i+1]])});
  return {x0:l.x,xm:m.x,x1:r.x,rows};
}
function pdfTable(lines,grid){
  const all=[];
  Object.keys(grid).map(Number).sort((a,b)=>a-b).forEach(n=>{
    const G=grid[n];if(!G)return;
    const ls=lines.filter(l=>+l.col.split(':')[0]===n),items=ls.flatMap(l=>l.parts),cv=ls[0]&&ls[0].cv,imgs=ls[0]?ls[0].imgs:[];
    const rows=G.rows.map(([a,b])=>{
      const inC=(x0,x1)=>items.filter(i=>{const cx=i.x+i.w/2,cy=i.y-i.h*.3;return cx>x0&&cx<x1&&cy>a&&cy<b}).sort((p,q)=>Math.abs(p.y-q.y)>7?p.y-q.y:p.x-q.x);
      const join=arr=>arr.map((i,k)=>(k&&(Math.abs(i.y-arr[k-1].y)>7||i.x-arr[k-1].x-arr[k-1].w>3)?' ':'')+i.s).join('').trim();
      const body=inC(G.xm,G.x1),text=join(body);
      let img='';
      const pic=imgs.some(r=>{const cy=(r.y+r.y2)/2,cx=(r.x+r.x2)/2;return cx>G.xm&&cx<G.x1&&cy>a&&cy<b});
      if(cv&&(pic||/[\uE000-\uF8FF\uFFFD∫∑√∏∂]/.test(text))){
        const w=G.x1-G.xm-8,h=b-a-8,c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');
        g.drawImage(cv,G.xm+4,a+4,w,h,0,0,w,h);img='<img src="'+c.toDataURL('image/jpeg',.9)+'" class="formula-img crop" alt="">'}
      return {label:join(inC(G.x0,G.xm)).replace(/\s/g,''),parts:body,text,img};
    }).filter(r=>r.label||r.text||r.img);
    rows.forEach((r,i)=>{r.first=i===0;r.last=i===rows.length-1});
    all.push(...rows);
  });
  const glue=(a,b)=>({label:a.label||b.label,parts:a.parts.concat(b.parts),text:(a.text+' '+b.text).trim(),img:a.img||b.img?(a.img||a.text)+(b.img||b.text):'',first:a.first,last:b.last});
  const rows=[];let hold=null;
  all.forEach(r=>{
    if(hold){r=r.first&&(!r.label||!hold.label)?glue(hold,r):(rows.push(hold),r);hold=null;rows.push(r);return}
    if(!r.label&&r.first&&rows.length){rows.push(glue(rows.pop(),r));return}
    if(!r.label&&r.last){hold=r;return}
    rows.push(r);
  });
  if(hold)rows.push(hold);
  const qs=[];let q=null;
  rows.forEach(r=>{const m=r.label.match(/^(\d{1,4})[.)]?$/);
    if(m){q={num:+m[1],head:r,opts:[]};qs.push(q)}else if(q&&r.label.length<=3)q.opts.push(r)});
  const good=qs.filter(q=>q.opts.length>=2&&q.opts.length<=8);
  // jadval fayl tuzilishiga mos kelmasa, eski usul ishlatiladi
  if(!good.length||good.length<qs.length*.8)return null;
  const marks=ps=>{const m={total:0,hl:0,color:0,bold:0};ps.forEach(p=>{const n=p.s.replace(/\s/g,'').length;m.total+=n;['hl','color','bold'].forEach(k=>{if(p[k])m[k]+=n})});if(m.hl<m.total*.5)m.hl=0;if(m.color<m.total*.5)m.color=0;return m};
  return qs.filter(q=>q.opts.length).map(q=>{
    const L='ABCDEFGH',options={},order=[];
    const opts=q.opts.slice(0,8).map(o=>{const mk=o.text.match(CORRECT_RE);return {text:mk?o.text.slice(mk[0].length).trim():o.text,img:o.img,explicit:!!mk,marks:marks(o.parts)}});
    const ci=resolveCorrect(opts);
    opts.forEach((o,i)=>{options[L[i]]=o.img||o.text||'—';order.push(L[i])});
    return {num:q.num,text:q.head.img||q.head.text,options,order,correct:ci<0?'':L[ci],...qMeta(opts,ci,L)};
  });
}
async function parsePdf(buf){
  const grid={},lines=await pdfLines(buf,grid);
  if(!lines.length)throw new Error(X('scan'));
  const table=pdfTable(lines,grid);if(table)return fromDraft(table);
  const blocks=[];let cur=null;
  const OPT=/^([#*+✓✔→]?)\s*\(?([A-Da-dА-Г])\s*[).\t]\s*([#✓✔→]?)\s*/;
  lines.forEach(l=>{
    const s=l.s.trim(), q=s.match(/^(\d{1,4})(?:\s*[.)](?!\d)|\t)\s*/);
    if(q){cur={num:+q[1],head:{ls:[l],text:s.slice(q[0].length),skip:q[0].length},rest:[]};blocks.push(cur)}
    else if(cur&&!/^\d{1,4}$/.test(s))cur.rest.push(l);
  });
  const marks=ls=>{const m={total:0,hl:0,color:0,bold:0};ls.forEach(l=>l.parts.forEach(p=>{const n=p.s.replace(/\s/g,'').length;m.total+=n;['hl','color','bold'].forEach(k=>{if(p[k])m[k]+=n})}));if(m.hl<m.total*.5)m.hl=0;if(m.color<m.total*.5)m.color=0;return m};
  const pieces=[];
  blocks.forEach(b=>{
    const labeled=b.rest.some(l=>OPT.test(l.s.trim()));
    b.opts=[];pieces.push(b.head);let last=b.head;
    b.rest.forEach(l=>{
      const s=l.s.trim(),m=s.match(OPT)||s.match(CORRECT_RE);
      if(m||(!labeled&&(b.opts.length||/[?:…][\sʻʼ‘’'`]*$/.test(b.head.text)||b.head.ls.length>1))){
        const skip=m?m[0].length:0;
        last={ls:[l],text:s.slice(skip),skip,explicit:!!m&&/[#*+✓✔→]/.test(m[0])};b.opts.push(last);pieces.push(last);
      }else{last.ls.push(l);last.text+=' '+s}
    });
  });
  pieces.forEach((p,i)=>{p.img=crop(p.ls,pieces[i+1]&&pieces[i+1].ls[0],p.skip)});
  fixNumbers(blocks);
  return fromDraft(blocks.filter(b=>b.opts.length).map(b=>{
    const opts=b.opts.slice(0,8);opts.forEach(o=>o.marks=marks(o.ls));
    const L='ABCDEFGH',ci=resolveCorrect(opts),options={},order=[];
    opts.forEach((o,i)=>{options[L[i]]=o.img||o.text||'—';order.push(L[i])});
    return {num:b.num,text:b.head.img||b.head.text.trim(),options,order,correct:ci<0?'':L[ci],...qMeta(opts,ci,L)};
  }));
}
const LATEST={};
const parseFile=(name,buf)=>{LATEST[name]=buf;return /\.pdf$/i.test(name)?parsePdf(buf):parseDocx(buf)};
const same=(a,b)=>{if(a.byteLength!==b.byteLength)return false;const x=new Uint8Array(a),y=new Uint8Array(b);return x.every((v,i)=>v===y[i])};

function lockStart(){startBtn.disabled=true;document.getElementById('randomBtn').disabled=true}
function reset(){allQ=[];currentName=null;lockStart()}
function report(){
  const d=allQ.draft||[];if(!d.length)return null;
  const nums=f=>d.filter(f).map(q=>Number(q.sourceNum)||Number(q.num)||0).sort((a,b)=>a-b);
  const many=nums(q=>q.marks.length>1), none=nums(q=>!q.marks.length);
  const numbering=awaitingRenumberUpload?{has:false,missing:[],duplicate:[]}:getNumberingProblems();
  const chunks=[];
  if(PARSE_LABELS.n>d.length){
    const have=new Map();d.forEach(q=>{const k=Number(q.sourceNum)||0;have.set(k,(have.get(k)||0)+1)});
    const lost=[];PARSE_LABELS.nums.forEach(n=>{if(have.get(n))have.set(n,have.get(n)-1);else lost.push(n)});
    chunks.push('<b>⚠ Fayldagi '+PARSE_LABELS.n+' ta raqamli qatordan faqat '+d.length+' tasi o‘qildi.</b>'+(lost.length?'<br>O‘qilmagan savollar: '+lost.slice(0,60).map(n=>'#'+n).join(', ')+(lost.length>60?' …':''):'')+'<br>Bu savollar testga kirmaydi. Faylni tekshiring.');
  }
  const cnt={};d.forEach(q=>cnt[q.order.length]=(cnt[q.order.length]||0)+1);
  const usual=+Object.keys(cnt).sort((a,b)=>cnt[b]-cnt[a])[0],odd=nums(q=>q.order.length!==usual);
  if(odd.length){
    const oq=d.filter(q=>q.order.length!==usual).map(q=>[Number(q.sourceNum)||Number(q.num)||0,q.order.length]).sort((a,b)=>a[0]-b[0]);
    chunks.push('<b>Variantlar soni '+usual+' ta emas, asl fayl bilan solishtiring ('+oq.length+'):</b><br>'+oq.map(x=>'#'+x[0]+' ('+x[1]+' ta)').join(', '));
  }
  const over=d.some(q=>q.order.length>usual);
  const dup=nums(q=>q.conflict);
  if(dup.length)chunks.push('<b>Bir xil savol, lekin har xil javob belgilangan ('+dup.length+'):</b><br>'+dup.map(n=>'#'+n).join(', '));
  if(numbering.has){
    if(numbering.missing.length)chunks.push('<b>Raqamlari tushib qolgan:</b><br>'+numbering.missing.map(n=>'#'+n).join(', '));
    if(numbering.duplicate.length)chunks.push('<b>Takrorlangan raqamlar:</b><br>'+numbering.duplicate.map(n=>'#'+n).join(', '));
    if(numbering.outOfOrder&&!numbering.missing.length&&!numbering.duplicate.length)chunks.push('<b>Savollar ketma-ketligi buzilgan.</b>');
  }
  if(many.length)chunks.push('<b>Bir nechta to‘g‘ri javob belgilangan ('+many.length+'):</b><br>'+many.map(n=>'#'+n).join(', '));
  if(none.length)chunks.push('<b>To‘g‘ri javob belgilanmagan ('+none.length+'):</b><br>'+none.map(n=>'#'+n).join(', '));
  if(!chunks.length)return null;
  // "To‘g‘irlash" oynasi faqat javob belgisi, ziddiyat va raqamlash xatolarini tuzata oladi.
  // Variantlar soni / o‘qilmagan savollar uchun u hech narsa ko‘rsatmaydi — shuning uchun tugma taklif qilinmaydi.
  const fixable=!!(many.length||none.length||dup.length||numbering.has||over);
  const note=fixable?('<br><br>👉 Xatoliklarni to‘g‘irlash uchun <b>«🛠 Xatoliklarni to‘g‘irlash»</b> tugmasini bosing.'
    +(many.length||none.length?'<br>Javob belgisi xato savollar tuzatilmaguncha testga kiritilmaydi.':'')
    +(over?'<br>Ortiqcha variant (masalan, boshqa savoldan qolib ketgan) bo‘lsa, tuzatish oynasida uning yonidagi 🗑 tugmasi bilan o‘chirasiz. Haqiqiy variantni o‘chirmaslik uchun buni o‘zingiz tanlaysiz.':''))
    :'<br><br>ℹ️ Bu xatoliklarni dastur o‘zi tuzata olmaydi. Ko‘rsatilgan savollarni asl fayldan tekshiring; kerak bo‘lsa Word faylda to‘g‘rilab, qayta yuklang. Savollar testga kiritilgan.';
  return {title:'⚠ Xatoliklar ro‘yxati',html:'<b>Fayldagi aniqlangan xatoliklar</b><br><br>'+chunks.join('<br><br>')+note,fixable};
}
function showReport(){
  const r=report();if(!r)return;
  if(!/\.(docx|pdf)$/i.test(currentName||''))return void dialog(r.html.split('<br><br>👉')[0].split('<br><br>ℹ️')[0]+(r.fixable?'<br><br>Tuzatish faqat .docx faylda mumkin.':''),[['OK','p']]);
  dialog(r.html,r.fixable?[['🛠 Xatoliklarni to‘g‘irlash','p',()=>openFixer()],['Yopish','s']]:[['Yopish','p']]);
}
// raqamlashi tuzatilgan, lekin hali yuklab olinmagan bo‘lishi mumkin bo‘lgan fayllar
const RN={set(n,v){try{v?localStorage.setItem('quizRenum:'+n,'1'):localStorage.removeItem('quizRenum:'+n)}catch(_){}this.m[n]=v},get(n){if(n in this.m)return this.m[n];try{return !!localStorage.getItem('quizRenum:'+n)}catch(_){return false}},m:{},pdf:new Set()};

let awaitingRenumberUpload=false;

function getNumberingProblems(){
  const d=allQ.draft||[];
  const source=d.map((q,i)=>Number(q.sourceNum)||Number(q.num)||i+1);
  const counts=new Map();
  source.forEach(n=>counts.set(n,(counts.get(n)||0)+1));
  const max=Math.max(0,...source);
  const missing=[];
  for(let n=1;n<=max&&n<=5000;n++)if(!counts.has(n))missing.push(n);
  const duplicate=[...counts.entries()].filter(([,c])=>c>1).map(([n])=>n);
  const outOfOrder=source.some((n,i)=>n!==i+1);
  return {source,missing,duplicate,outOfOrder,has:outOfOrder||missing.length>0||duplicate.length>0};
}

handleFile=async function(file){
  awaitingRenumberUpload=false;
  if(!/\.(docx|pdf)$/i.test(file.name)){setInfo(t('errFile'),'err');return}
  document.getElementById('fileName').textContent='📄 '+file.name;
  reset();setInfo(t('loading'),'');
  try{
    const originalBuf=await file.arrayBuffer();
    allQ=await parseFile(file.name,originalBuf);
    currentName=file.name;
    if(!applyLoadedQuestions())return;

    RN.set(file.name,false);
    await saveToDevice(file.name,originalBuf,originalBuf.byteLength);
    showReport();
  }catch(e){setInfo('❌ '+e.message,'err')}
};

loadSaved=async function(name){
  awaitingRenumberUpload=false;
  if(!name)return;
  reset();setInfo(t('loading'),'');
  try{
    const rec=await Store.get(name);
    if(!rec){await refreshSaved('');setInfo('','');return}
    document.getElementById('fileName').textContent='📄 '+name;
    allQ=await parseFile(name,rec.buf);
    currentName=name;
    if(!applyLoadedQuestions())return;
    rememberLast(name);await refreshSaved(name);
    showReport();
  }catch(e){setInfo('❌ '+e.message,'err')}
};

(function(){
  const row=document.createElement('div');row.id='editRow';row.hidden=true;
  const b=document.createElement('button');b.type='button';b.id='editBtn';
  b.onclick=()=>{if(report())showReport();else dialog('✅ Aniqlangan xatolik yo‘q.',[['OK','p']])};
  const fb=document.createElement('button');fb.type='button';fb.id='fixBtn';fb.textContent='🛠 Xatoliklarni to‘g‘irlash';
  fb.onclick=()=>openFixer();
  row.append(b,fb);loadInfo.after(row);
  const sync=()=>{const has=(allQ.draft||[]).length>0;row.hidden=!has;if(!has)return;const r=report();b.className=r?'':'ok';b.textContent=r?'⚠ Xatoliklar ro‘yxati':'✅ Xatolik yo‘q'};
  window.syncEditRow=sync;
  new MutationObserver(sync).observe(loadInfo,{childList:true});
  document.querySelectorAll('.lang-btn').forEach(x=>x.addEventListener('click',sync));
  fileInput.accept='.docx,.pdf';
  I18N.uz.dropSub='.docx va .pdf formatlari qo‘llab-quvvatlanadi';I18N.ru.dropSub='Поддерживаются .docx и .pdf';I18N.en.dropSub='.docx and .pdf are supported';
  I18N.uz.errFile='❌ Faqat .docx yoki .pdf fayl';I18N.ru.errFile='❌ Только .docx или .pdf';I18N.en.errFile='❌ Only .docx or .pdf';
  applyI18n();
})();

// ── Natija rejimi ──
let instant=false;
const launch0=launchQuiz, select0=selectAnswer;
launchQuiz=function(sel,label){
  instant=!document.getElementById('tourTip')&&document.querySelector('input[name=resMode]:checked').value==='now';
  launch0(sel,label);
};
(function(){
  const box=document.createElement('div');box.id='modeBox';
  box.innerHTML='<b></b><label><input type="radio" name="resMode" value="end"><span></span></label><label><input type="radio" name="resMode" value="now"><span></span></label>';
  startBtn.before(box);
  let v='end';try{v=localStorage.getItem('quizResMode')||v}catch(e){}
  box.querySelector('input[value="'+(v==='now'?'now':'end')+'"]').checked=true;
  box.onchange=e=>{try{localStorage.setItem('quizResMode',e.target.value)}catch(_){}};
  const text=()=>{const s=box.querySelectorAll('span');box.querySelector('b').textContent=X('when');s[0].textContent=X('end');s[1].textContent=X('now')};
  text();document.querySelectorAll('.lang-btn').forEach(x=>x.addEventListener('click',text));
})();
selectAnswer=function(idx,l){
  if(instant&&answers[idx])return;
  select0(idx,l);
  if(!instant||finished)return;
  const q=quizQ[idx],ok=sameOpt(q,l,q.correct);
  markOpt(idx,q.correct,'opt-correct');if(!ok)markOpt(idx,l,'opt-wrong');
  ['nav','mnav'].forEach(p=>{const b=document.getElementById(p+'-'+idx);if(b){b.classList.remove('answered');b.classList.add(ok?'nav-correct':'nav-wrong')}});
  if(Object.keys(answers).length===quizQ.length){
    const run=quizQ;
    stopTimer();
    // oxirgi javobning rangi ko'rinib olishi uchun biroz kutamiz
    setTimeout(()=>{if(quizQ===run&&!finished&&document.body.classList.contains('quiz-active'))confirmFinish()},900);
  }
};
