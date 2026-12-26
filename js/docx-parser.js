// ════════════════════════════════════════════════
//  DOCX PARSER  —  Universal Edition
//  Qo'llab-quvvatlangan formatlar:
//   F1) Ko'p ustunli jadval: [raqam|savol], [A|javob] qatorlari
//   F2) Bir ustunli jadval : har qator bitta katak, "#" bilan to'g'ri javob
//   F3) Paragraflar (jadvalsiz): xuddi F2 mantiq, lekin w:p elementlari
//  To'g'ri javob belgilash:
//   - Matn boshi "#" (masalan: #A) yoki #A.) yoki #javob)
//   - "*" yoki "+" yoki "✓" belgisi
//   - Katakning rang/highlight'i
//   - Qalin (bold) yozuv
//   - Javobning ustun/qatorida "1" yoki "to'g'ri" so'zi
// ════════════════════════════════════════════════
const IGNORE_FILLS = new Set(['AUTO','FFFFFF','','NONE','000000','F2F2F2','F3F3F3','EEEEEE','D9D9D9','BFBFBF']);
const IGNORE_HLS   = new Set(['none','white','black','']);

// ── Math text extractor ──────────────────────────
function getMathText(mathEl){
  const parts=[];
  for(const mr of mathEl.getElementsByTagName('m:r')){
    for(const t of mr.getElementsByTagName('m:t')) parts.push(t.textContent);
  }
  for(const t of mathEl.getElementsByTagName('w:t')) parts.push(t.textContent);
  return parts.join('');
}

// ── OLE formula image rId extractor ─────────────
function getFormulaRid(objEl){
  for(const id of objEl.getElementsByTagName('v:imagedata')){
    const rid=id.getAttribute('r:id')||id.getAttribute('r\:id');
    if(rid) return rid;
    for(const attr of id.attributes){
      if(attr.localName==='id'&&attr.name.includes(':')) return attr.value;
    }
  }
  return null;
}

// ── Plain text from any container ───────────────
function getNodeText(node){
  const parts=[];
  for(const t of node.getElementsByTagName('w:t')) parts.push(t.textContent);
  for(const m of node.getElementsByTagName('m:oMath')) parts.push(getMathText(m));
  for(const obj of node.getElementsByTagName('w:object')){
    const rid=getFormulaRid(obj);
    if(rid) parts.push('[IMG:'+rid+']');
  }
  return parts.join('').trim();
}
const getCellText=getNodeText;

// ── Rich HTML text (with formula images) ────────
function getRichText(node){
  let result='';
  const paragraphs=node.getElementsByTagName('w:p');
  const pList=paragraphs.length?paragraphs:[node];
  for(const p of pList){
    const processed=new Set();
    for(const child of p.childNodes){
      const ln=child.localName||child.tagName||'';
      if(ln==='r'){
        const objs=child.getElementsByTagName('w:object');
        if(objs.length>0){
          const rid=getFormulaRid(objs[0]);
          if(rid && typeof WMF_IMAGES!=='undefined' && WMF_IMAGES[rid]){
            result+=`<img src="${WMF_IMAGES[rid]}" class="formula-img" alt="formula">`;
          } else { result+='<span class="formula-ph">📐</span>'; }
        } else {
          for(const t of child.getElementsByTagName('w:t')) result+=t.textContent;
        }
      } else if(ln==='oMath'||ln==='oMathPara'){
        const mt=getMathText(child);
        if(mt){result+=mt;processed.add(child);}
      }
    }
    for(const m of p.getElementsByTagName('m:oMath')){
      if(!processed.has(m)){const mt=getMathText(m);if(mt){result+=mt;processed.add(m);}}
    }
  }
  return result.trim();
}

// ── Correct-answer detectors ─────────────────────
function isMarkedCell(c){
  // Rang (background fill)
  for(const s of c.getElementsByTagName('w:shd')){
    const f=(s.getAttribute('w:fill')||'').toUpperCase();
    if(f && !IGNORE_FILLS.has(f)) return true;
  }
  // Highlight
  for(const h of c.getElementsByTagName('w:highlight')){
    const v=(h.getAttribute('w:val')||'').toLowerCase();
    if(v && !IGNORE_HLS.has(v)) return true;
  }
  return false;
}

function isBoldRun(node){
  // Check if any run inside has <w:b/> without <w:b w:val="0"/>
  for(const r of node.getElementsByTagName('w:r')){
    const bs=r.getElementsByTagName('w:b');
    if(bs.length>0){
      const val=(bs[0].getAttribute('w:val')||'').toLowerCase();
      if(val!=='0'&&val!=='false') return true;
    }
  }
  return false;
}

// ── Normalise letter: Cyrillic → Latin ──────────
const CYR_MAP={'А':'A','Б':'B','В':'C','Г':'D','Д':'D','а':'A','б':'B','в':'C','г':'D','д':'D'};
function normLetter(l){ return CYR_MAP[l]||l.toUpperCase(); }

// ── Strip correct-marker prefix from text ───────
// Markers: # * + ✓ ✔ → at text start (before or after letter-label)
// Belgilar: '#', '✓', '✔', '→' har doim; '*' va '+' FAQAT keyin bo'shliq kelsa (aks holda "+2", "+Na" kabi
// javoblar noto'g'ri "to'g'ri javob" deb olinardi — kimyo/fizikada keng tarqalgan xato manbai).
const CORRECT_RE=/^\s*(?:[#✓✔→]|[*+](?=\s|[\[(]?[A-Da-dА-Г][).]))\s*/;
const MARK_STRIP=CORRECT_RE;
// Answer option label: "A)" "A." "A -" "(A)" "[A]"  — optional marker before/after
const OPT_RE=/^([#*+✓✔→]?)\s*[\[(]?([A-Da-dА-ДА-яЁё])[\]).):\-–\s]\s*([#✓✔→]|[*+](?=\s))?\s*(.*)/s;

// Oxirida turgan belgi: "javob #", "javob +", "javob ✓", "javob (+)" (oldidan bo'shliq shart)
const END_RE=/\s+(?:#|\+|✓|✔|\([+✓✔]\)|\[[+✓✔]\])\s*$/;
function endMark(s){const m=String(s).match(END_RE);return m?{s:String(s).slice(0,m.index).trimEnd(),hit:true}:{s:String(s),hit:false}}
// Variant harfi (lotin/kirill, o'xshash harflar): kutilgan keyingi harfga mos kelsa, tartib bo'yicha olinadi
const LABEL_CANDS={};
['A','B','C','D'].forEach(l=>{LABEL_CANDS[l]=[l];LABEL_CANDS[l.toLowerCase()]=[l]});
Object.assign(LABEL_CANDS,{'А':['A'],'а':['A'],'Б':['B'],'б':['B'],'В':['B','C'],'в':['B','C'],'С':['C'],'с':['C'],'Г':['D'],'г':['D'],'Д':['D'],'д':['D']});
function parseOptLine(rawText, node){
  // Strip invisible chars
  const t=rawText.replace(/[\u2060\u00a0\u200b\u200c\u200d\ufeff]/g,'').trimStart();
  const m=t.match(OPT_RE);
  if(!m) return null;
  const markerBefore=m[1], letter=normLetter(m[2]), markerAfter=m[3];
  const em=endMark(m[4].trim());
  const bodyRaw=em.s;
  const isCorrect=!!(markerBefore||markerAfter||em.hit);   // rang/qalin yozuv endi savol darajasida (resolveCorrect) hal qilinadi
  return {letter, bodyRaw, isCorrect, endHit:em.hit, rawLetter:m[2]};
}

// ── Question line detector ───────────────────────
// "1. Savol" | "1) Savol" | "1 . Savol" | "Savol 1:" (less common)
const Q_RE=/^(\d+)\s*[.):\-–]\s*(.+)/s;

// ── Build rich display text for an option ───────
function buildOptDisplay(parsed, richHtml){
  // Remove prefix from rich html
  let display=richHtml
    .replace(/^\s+/,'')
    .replace(/^[#✓✔→*+]\s*(?=[\[(]?[A-Da-dА-ДА-яЁё][\]).):\-–])/,'')
    .replace(/^[\[(]?[A-Da-dА-ДА-яЁё][\]).):\-–]\s*/,'')
    .replace(MARK_STRIP,'')
    .trim();
  if(parsed.endHit) display=endMark(display).s;
  if(!display) display=parsed.bodyRaw;
  return display||'—';
}

// ── Qator ichidagi kataklar (faqat bevosita w:tc; bir xil matnli kataklar tashlab yuborilmaydi) ──
function uniqueCells(row){
  const direct=Array.from(row.childNodes).filter(c=>c.nodeName==='w:tc');
  if(direct.length) return direct;
  const seen=new Set(),out=[];
  for(const c of row.getElementsByTagName('w:tc')){
    const k=getCellText(c)+'|'+c.getElementsByTagName('w:tc').length;
    if(!seen.has(k)){seen.add(k);out.push(c);}
  }
  return out;
}

// Savollar to'g'ri javobi aniqlanmagani uchun tashlab yuborilgan raqamlar (har bir parseDocx da yangilanadi)
let PARSE_SKIPPED=[];
// savol obyekti -> Word ichida uning raqami turgan element (qayta raqamlash uchun)
const NUM_EL=new WeakMap();

// Raqamlash tuzatish: bir xil raqam ketma-ket ikki marta kelsa va keyingi savol raqami bir nechtaga sakrasa
// (masalan 238, 238, 240) ikkinchisi +1 qilinadi; raqamsiz savol oldingisidan +1 oladi.
function fixNumbers(list){
  for(let i=0;i<list.length;i++){
    const q=list[i], p=list[i-1], n=list[i+1];
    if(!q.num){ if(p&&p.num) q.num=p.num+1; continue; }
    if(p && p.num===q.num && n && n.num && n.num>q.num+1) q.num=q.num+1;
  }
}

// ════════════════════════════════════════════════
//  FORMAT 1: Ko'p ustunli jadval
//  [raqam | savol matni]
//  [A     | javob      ]  ← to'g'ri javob # bilan (yoki rang / qalin yozuv)
//  Variantlar TARTIB bo'yicha A, B, C, D… deb olinadi (belgisi bo'sh yoki xato bo'lsa ham ishlaydi).
//  To'g'ri javob: avval aniq belgi (#), bo'lmasa rang/highlight, keyin matn rangi, keyin qalin —
//  har bosqichda aynan BITTA variant topilsagina qabul qilinadi.
// ════════════════════════════════════════════════
// Ba'zi fayllarda keyingi savol raqami savol matnining o'zida emas, uning BIRINCHI VARIANTI qatorida turadi,
// savol matni esa raqamsiz qatorda keladi. Natijada oldingi savolda ortiqcha variant (aslida keyingi savol matni),
// keyingisida esa bitta variant kam bo'ladi. Faqat quyidagi shartlar BIRGA bajarilsa tuzatiladi:
// variantlar soni odatdagidan 1 taga ko'p/kam, ortiqcha "variant" savol belgisi (? : ...) bilan tugaydi, raqamlar ketma-ket.
function repairNumRow(blocks){
  const cnt={};blocks.forEach(b=>{if(b.opts.length>=2)cnt[b.opts.length]=(cnt[b.opts.length]||0)+1});
  let m=0,best=0;for(const k in cnt){if(cnt[k]>best){best=cnt[k];m=+k}}
  if(!m)return;
  for(let i=0;i<blocks.length-1;i++){
    const a=blocks[i],b=blocks[i+1];
    if(a.opts.length!==m+1||b.opts.length!==m-1||!b.cell)continue;
    if(a.num!=null&&b.num!=null&&b.num!==a.num+1)continue;
    const last=a.opts[a.opts.length-1];
    if(!/(\?|:|\.{2,}|…)\s*$/.test(last.text))continue;
    const hm=b.raw.match(CORRECT_RE),ht=hm?b.raw.slice(hm[0].length).trim():b.raw,em=endMark(ht);
    const d0=b.rich.replace(MARK_STRIP,'').trim();
    const first={text:em.s,disp:(em.hit?endMark(d0).s:d0)||em.s,explicit:!!hm||em.hit,marks:strictMarks(b.cell),node:b.cell,c0:null};
    a.opts.pop();
    b.opts.unshift(first);
    b.raw=last.text;b.rich=last.disp||last.text;b.cell=last.node;
  }
}
function parseMultiColumnTable(tbl){
  const rows=[];
  for(const row of tbl.getElementsByTagName('w:tr')){
    const cells=uniqueCells(row);
    if(cells.length<2) continue;
    rows.push({cells,c0:getCellText(cells[0]).replace(/[\u2060\u00a0\u200b\s]/g,'')});
  }
  const blocks=[]; let cur=null;
  for(let i=0;i<rows.length;i++){
    const {cells,c0}=rows[i];
    let ci=1;
    while(ci<cells.length-1 && !getNodeText(cells[ci])) ci++;
    const cell=cells[ci];
    const raw=plainText(cell);
    if(!raw) continue;
    const rich=getRichText(cell);

    // Savol qatori: birinchi katakda raqam ("12", "12.", "12)")
    const nm=c0.match(/^(\d+)[.):\-–]?$/);
    if(nm){ cur={num:parseInt(nm[1]),el:cells[0],cell,raw,rich,opts:[]}; blocks.push(cur); continue; }
    if(!cur) continue;

    // Raqami yozilmagan savol qatori: oldingi savol variantlari tugagan, birinchi katak bo'sh,
    // keyingi qator esa yana "A" dan boshlanadi
    const nxt=rows[i+1];
    if(c0==='' && cur.opts.length>=2 && nxt && /^[AaАа]$/.test(nxt.c0)){
      cur={num:null,el:cells[0],raw,rich,opts:[]}; blocks.push(cur); continue;
    }

    // Variant qatori: belgisi A–D, bo'sh yoki bitta harf (masalan lotincha "V" xatosi)
    const lm=c0.match(/^([#*+✓✔→])?[\[(]?([A-Za-zА-Яа-яЁё])?[\]).:]?$/);
    if(!lm || cur.opts.length>=8) continue;
    const mk=raw.match(CORRECT_RE);
    const t0=mk?raw.slice(mk[0].length).trim():raw;
    const em=endMark(t0);
    const explicit=!!mk || !!lm[1] || em.hit;
    const text=em.s;
    const d0=rich.replace(MARK_STRIP,'').trim();
    const disp=em.hit?endMark(d0).s:d0;
    const marks=strictMarks(cell);
    const m0=strictMarks(cells[0]);
    if(m0.hl>0||m0.cellShd) marks.cellShd=true;
    cur.opts.push({text,disp:disp||text,explicit,marks,node:cell,c0:cells[0]});
  }
  fixNumbers(blocks);
  repairNumRow(blocks);
  const questions=[];
  for(const b of blocks){
    if(!b.opts.length) continue;
    const ci=resolveCorrect(b.opts);
    
    const qt=b.rich.includes('<img ')?b.rich:b.raw.replace(/\[IMG:[^\]]*\]/g,'[📐]');
    const q={num:b.num,text:qt,richText:qt,options:{},order:[],correct:ci<0?'':LETTERS[ci],...qMeta(b.opts,ci,LETTERS)};
    b.opts.forEach((o,i)=>{ q.options[LETTERS[i]]=(o.disp||'—').replace(/\[IMG:[^\]]*\]/g,'[📐]'); q.order.push(LETTERS[i]); });
    NUM_EL.set(q,b.el);q.refs=b.opts.map(o=>({node:o.node,c0:o.c0,soft:!!o.soft}));
    questions.push(q);
  }
  return questions;
}

// ════════════════════════════════════════════════
//  FORMAT 2: Bir ustunli jadval
//  Har qator: bitta katak
//  "1. Savol" | "#A) Javob" | "B) Javob"
// ════════════════════════════════════════════════
function parseSingleColumnTable(tbl){
  return parseLinesFromNodes(
    Array.from(tbl.getElementsByTagName('w:tr')).map(row=>{
      const cells=Array.from(row.getElementsByTagName('w:tc'));
      if(cells.length!==1) return null;
      return cells[0];
    }).filter(Boolean)
  );
}

// ════════════════════════════════════════════════
//  FORMAT 3: Paragraflar (jadvalsiz matn)
//  Body-dagi w:p elementlari
// ════════════════════════════════════════════════
function parseParagraphs(body){
  const paras=Array.from(body.getElementsByTagName('w:p'));
  return parseLinesFromNodes(paras);
}

// ════════════════════════════════════════════════
//  UNIVERSAL LINE PARSER
//  nodes: array of DOM elements (w:tc yoki w:p)
// ════════════════════════════════════════════════
function parseLinesFromNodes(nodes){
  const blocks=[];
  let cur=null;
  for(const node of nodes){
    const raw=getNodeText(node);
    const rich=getRichText(node);
    // Skip empty
    if(!raw && !rich) continue;

    // Question line?
    const qm=raw.replace(/[\u2060\u00a0\u200b]/g,'').match(Q_RE);
    if(qm){
      cur={num:parseInt(qm[1]),el:node,text:qm[2].trim(),richText:rich.replace(/^\d+\s*[.):\-–]\s*/,'').trim(),opts:[]};
      blocks.push(cur);
      continue;
    }

    if(!cur) continue;

    // Answer option line?
    const parsed=parseOptLine(raw, node);
    if(!parsed) continue;
    let {letter,isCorrect}=parsed;
    {const exp=LETTERS[cur.opts.length],cand=LABEL_CANDS[parsed.rawLetter];if(exp&&cand&&cand.includes(exp))letter=exp;}
    if(!['A','B','C','D'].includes(letter)) continue;
    if(cur.opts.some(o=>o.letter===letter)) continue; // no duplicates

    cur.opts.push({letter,disp:buildOptDisplay(parsed, rich),explicit:isCorrect,marks:strictMarks(node),node});
  }
  fixNumbers(blocks);
  const questions=[];
  for(const b of blocks){
    if(!b.opts.length) continue;
    const ci=resolveCorrect(b.opts);
    
    const q={num:b.num,text:b.text,richText:b.richText,options:{},order:[],correct:ci<0?'':b.opts[ci].letter,...qMeta(b.opts,ci,b.opts.map(o=>o.letter))};
    b.opts.forEach(o=>{ q.options[o.letter]=o.disp; q.order.push(o.letter); });
    NUM_EL.set(q,b.el);q.refs=b.opts.map(o=>({node:o.node,c0:null,soft:!!o.soft}));
    questions.push(q);
  }
  return questions;
}

// ════════════════════════════════════════════════
//  FORMAT DETECTOR
// ════════════════════════════════════════════════
function detectTableFormat(tbl){
  // Sample first 15 rows
  const rows=Array.from(tbl.getElementsByTagName('w:tr')).slice(0,15);
  let singleCount=0, multiCount=0;
  for(const row of rows){
    const cells=Array.from(row.getElementsByTagName('w:tc'));
    if(cells.length===1) singleCount++;
    else if(cells.length>=2){
      const c0=getCellText(cells[0]).replace(/[\u2060\u00a0\u200b\s]/g,'');
      if(/^\d+[.)]?$/.test(c0)||/^[A-Da-d]$/.test(c0)) multiCount++;
    }
  }
  if(singleCount>multiCount) return 'single';
  if(multiCount>0) return 'multi';
  return 'single'; // default
}

// ════════════════════════════════════════════════
//  FORMAT 4 / 5 — HARFSIZ VARIANTLAR
//  (faqat avvalgi formatlar (F1–F3) hech narsa topa olmaganda ishga tushadi,
//   shuning uchun oldin ishlagan fayllarga ta'sir qilmaydi)
//   F4) Jadval: [raqam | savol] qatoridan keyin [bo'sh | variant] qatorlari
//       yoki bir ustunli jadval: "1. Savol" va undan keyin harfsiz variantlar
//   F5) Oddiy paragraflar: "1. Savol" va undan keyin harfsiz variantlar
//  Variantlar tartibi bilan A, B, C, D… deb belgilanadi.
//  To'g'ri javob (ustuvorlik tartibida):
//   1) # * + ✓ → belgisi
//   2) sariq/rangli belgilash (highlight) yoki fon rangi — FAQAT matni bor joyda
//   3) matn rangi (faqat bitta variantda bo'lsa)
//   4) qalin yozuv (faqat bitta variantda bo'lsa)
//  Har bosqichda aynan BITTA variant topilsagina u qabul qilinadi.
// ════════════════════════════════════════════════
const LETTERS='ABCDEFGHIJKL'.split('');
const STRAY_COLORS=new Set(['AUTO','000000','FFFFFF','','262626','404040','595959']);

function wChild(parent,name){
  for(const c of parent.childNodes){ if(c.nodeName===name) return c; }
  return null;
}

// Matn (formulalar [IMG:rId] bo'lib qoladi, jadval/abzatslar bo'sh joy bilan ajraladi)
function plainText(node){
  let out='';
  (function walk(n){
    for(const c of n.childNodes){
      if(c.nodeType!==1) continue;
      const nm=c.nodeName;
      if(nm==='w:t') out+=c.textContent;
      else if(nm==='w:tab'||nm==='w:br') out+=' ';
      else if(nm==='w:p'){ if(out&&!/\s$/.test(out)) out+=' '; walk(c); }
      else if(nm==='m:oMath'){ out+=getMathText(c); }
      else if(nm==='w:object'){ const rid=getFormulaRid(c); if(rid) out+='[IMG:'+rid+']'; }
      else walk(c);
    }
  })(node);
  return out.replace(/[\u2060\u200b\u200c\u200d\ufeff]/g,'').replace(/\s+/g,' ').trim();
}

// Belgilar — faqat MATNI bor run'lar hisobga olinadi
// (bo'sh abzats belgisi / bo'sh joydagi "sariq" izlar yolg'on natija bermaydi)
function strictMarks(node){
  const m={total:0,hl:0,bold:0,color:0,cellShd:false};
  for(const r of node.getElementsByTagName('w:r')){
    let len=0;
    for(const t of r.getElementsByTagName('w:t')) len+=t.textContent.replace(/[\s\u00a0\u200b\u2060]/g,'').length;
    if(!len) continue;
    m.total+=len;
    const rpr=wChild(r,'w:rPr'); if(!rpr) continue;
    const h=wChild(rpr,'w:highlight'), sh=wChild(rpr,'w:shd');
    let on=false;
    if(h){const v=(h.getAttribute('w:val')||'').toLowerCase(); if(v&&!IGNORE_HLS.has(v)) on=true;}
    if(sh){const f=(sh.getAttribute('w:fill')||'').toUpperCase(); if(f&&!IGNORE_FILLS.has(f)) on=true;}
    if(on) m.hl+=len;
    const b=wChild(rpr,'w:b');
    if(b){const v=(b.getAttribute('w:val')||'').toLowerCase(); if(v!=='0'&&v!=='false') m.bold+=len;}
    const c=wChild(rpr,'w:color');
    if(c){const v=(c.getAttribute('w:val')||'').toUpperCase(); if(!STRAY_COLORS.has(v)) m.color+=len;}
  }
  if(m.total){
    const fillOn=el=>{const sh=wChild(el,'w:shd'); if(!sh) return false;
      const f=(sh.getAttribute('w:fill')||'').toUpperCase(); return !!f&&!IGNORE_FILLS.has(f);};
    if(node.nodeName==='w:tc'){const pr=wChild(node,'w:tcPr'); if(pr&&fillOn(pr)) m.cellShd=true;}
    if(node.nodeName==='w:p'){const pr=wChild(node,'w:pPr'); if(pr&&fillOn(pr)) m.cellShd=true;}
    for(const p of node.getElementsByTagName('w:p')){const pr=wChild(p,'w:pPr'); if(pr&&fillOn(pr)){m.cellShd=true;break;}}
  }
  return m;
}

function prepItem(it){
  const mk=it.raw.match(CORRECT_RE);
  const t0=mk?it.raw.slice(mk[0].length).trim():it.raw;
  const em=it.kind==='o'?endMark(t0):{s:t0,hit:false};
  it.text=em.s;
  it.explicit=!!mk||!!it.c0Marker||em.hit;
  it.marks=strictMarks(it.node);
  return it;
}

function resolveCorrect(opts){
  // 1) Aniq belgi (#, ✓, →...): aynan bitta bo'lsa — shu. Bir nechta bo'lsa — noaniq: taxmin QILMAYMIZ.
  const ex=[]; opts.forEach((o,i)=>{ if(o.explicit) ex.push(i); });
  if(ex.length===1) return ex[0];
  if(ex.length>1) return -1;
  // 2) Belgi yo'q bo'lsa — rang/highlight, matn rangi, qalin yozuv (har biri faqat bitta variantda bo'lsa)
  const levels=[
    o=>o.marks.hl>0||o.marks.cellShd,
    o=>o.marks.color>0,
    o=>o.marks.bold>0&&o.marks.bold>=o.marks.total*0.6
  ];
  for(const fn of levels){
    const idx=[]; opts.forEach((o,i)=>{ if(fn(o)) idx.push(i); });
    if(idx.length===1) return idx[0];
  }
  // 3) Oxirgi chora: bo'shliqsiz "+Javob" — faqat bitta variantda bo'lsa, harf bilan boshlansa (raqam emas),
  //    matni bir necha so'zdan iborat bo'lsa va boshqa variantlarda +/- ishorasi bo'lmasa ("+2", "+Na", "-Cl" ro'yxatlari adashmasin)
  const tx=o=>String(o.text!=null?o.text:(o.disp||'')).replace(/<[^>]*>/g,'').trim();
  const sg=[];
  opts.forEach((o,i)=>{const t=tx(o);if(/^\+[^\s\d+\-–−]/.test(t)&&/\s/.test(t)&&t.length>=6)sg.push(i)});
  if(sg.length===1&&opts.every((o,i)=>i===sg[0]||!/^[+\-–−]/.test(tx(o)))){
    const o=opts[sg[0]];
    ['text','disp'].forEach(k=>{if(typeof o[k]==='string')o[k]=o[k].replace(/^(\s*)\+\s*/,'$1')});
    o.explicit=true;o.soft=true;
    return sg[0];
  }
  return -1;
}

// Jadval qatorlarini "savol" / "variant" / "oddiy qator" larga ajratish
function unlabeledItemsFromTable(tbl){
  const items=[];
  for(const row of tbl.childNodes){
    if(row.nodeName!=='w:tr') continue;
    const cells=Array.from(row.childNodes).filter(c=>c.nodeName==='w:tc');
    if(!cells.length) continue;
    if(cells.length===1){
      const raw=plainText(cells[0]); if(!raw) continue;
      items.push({kind:'line',raw,node:cells[0]});
      continue;
    }
    const c0=plainText(cells[0]).replace(/[\u00a0\s]/g,'');
    let tc=null,raw='';
    for(let i=1;i<cells.length;i++){const tx=plainText(cells[i]); if(tx){tc=cells[i];raw=tx;break;}}
    if(!tc) continue;
    const nm=c0.match(/^(\d+)[.):\-–]?$/);
    if(nm) items.push({kind:'q',num:parseInt(nm[1]),raw,node:tc,numEl:cells[0]});
    else items.push({kind:'o',raw,node:tc,c0El:cells[0],c0Marker:/^[#*+✓✔→]$/.test(c0)});
  }
  return items;
}

// Bir qatorli ("1. Savol" / variant) elementlarni ajratish: raqam ketma-ket bo'lishi shart
function classifyLines(items){
  let last=null;
  for(const it of items){
    if(it.kind!=='line') continue;
    const m=it.raw.match(/^(\d+)\s*[.)]\s*(.+)$/);
    if(m){
      const n=parseInt(m[1]);
      if(last===null||(n>=last&&n-last<=5)){ it.kind='q'; it.num=n; it.raw=m[2].trim(); last=n; continue; }
    }
    it.kind='o';
  }
}

// Ba'zi fayllarda savol raqami savol matnining o'zida emas, birinchi variant qatorida turadi.
// Natijada oldingi savolda ortiqcha "variant" (aslida keyingi savol matni) paydo bo'ladi.
// Shunday joyni aniq belgilar bo'yicha tuzatamiz.
function repairOrphans(blocks){
  const cnt={}; blocks.forEach(b=>{ if(b.opts.length>=2) cnt[b.opts.length]=(cnt[b.opts.length]||0)+1; });
  let m=0,best=0; for(const k in cnt){ if(cnt[k]>best){best=cnt[k];m=+k;} }
  if(!m) return;
  for(let i=0;i<blocks.length-1;i++){
    const a=blocks[i], b=blocks[i+1];
    if(a.opts.length!==m+1||b.opts.length!==m-1) continue;
    const last=a.opts[a.opts.length-1];
    if(!/(\?|:|\.{2,}|…)\s*$/.test(last.text)) continue;
    a.opts.pop();
    b.opts.unshift({raw:b.head.raw,text:b.head.text,explicit:b.head.explicit,marks:b.head.marks,node:b.head.node,c0El:b.head.c0El});
    b.raw=last.text;
  }
}

function buildUnlabeled(items){
  classifyLines(items);
  const blocks=[]; let cur=null;
  for(const it of items){
    if(it.kind==='q'){ prepItem(it); cur={num:it.num,el:it.numEl||it.node,raw:it.raw,head:it,opts:[]}; blocks.push(cur); }
    else if(it.kind==='o'&&cur){ cur.opts.push(prepItem(it)); }
  }
  repairOrphans(blocks);
  const questions=[], skipped=[];
  for(const b of blocks){
    if(!b.opts.length) continue;
    const opts=b.opts.slice(0,LETTERS.length);
    const ci=resolveCorrect(opts);
    
    const text=b.raw.replace(/\[IMG:[^\]]*\]/g,'[📐]');
    const q={num:b.num,text,richText:text,options:{},order:[],correct:ci<0?'':LETTERS[ci],...qMeta(opts,ci,LETTERS)};
    opts.forEach((o,i)=>{ q.options[LETTERS[i]]=(o.text||'—').replace(/\[IMG:[^\]]*\]/g,'[📐]'); q.order.push(LETTERS[i]); });
    NUM_EL.set(q,b.el);q.refs=opts.map(o=>({node:o.node,c0:o.c0El||null,soft:!!o.soft}));
    questions.push(q);
  }
  return {questions,skipped};
}

function parseUnlabeledTables(tables){
  let questions=[], skipped=[];
  for(const tbl of tables){
    const r=buildUnlabeled(unlabeledItemsFromTable(tbl));
    questions=questions.concat(r.questions); skipped=skipped.concat(r.skipped);
  }
  return {questions,skipped};
}

function parseUnlabeledParagraphs(body){
  const items=[];
  for(const p of body.childNodes){
    if(p.nodeName!=='w:p') continue;
    const raw=plainText(p); if(!raw) continue;
    items.push({kind:'line',raw,node:p});
  }
  return buildUnlabeled(items);
}

// ════════════════════════════════════════════════
//  MAIN parseDocx — barcha formatlarni avtomatik aniqlaydi
// ════════════════════════════════════════════════
let PARSE_LABELS={n:0,nums:[]};
async function parseDocx(file,ctx){
  const first=await parseDocxCore(file,ctx,false);
  if(first&&first.length)return first;
  return parseDocxCore(file,ctx,true);
}
async function parseDocxCore(file,ctx,ext){
  const buf=(Object.prototype.toString.call(file)==='[object ArrayBuffer]')?file:await file.arrayBuffer();
  let zip;
  try{ zip=await JSZip.loadAsync(buf); }
  catch(e){ throw new Error(t('noDoc').replace(/^❌\s*/,'')); }
  const saved=zip.file('quiz.json');PARSE_LABELS={n:0,nums:[]};
  if(saved){try{const d=clean(JSON.parse(await saved.async('string')));d.forEach((q,i)=>{q.sourceNum=Number(q.num)||i+1;q.num=i+1});return fromDraft(d)}catch(e){console.warn(e)}}
  const docFile=zip.file('word/document.xml');
  if(!docFile) throw new Error(t('noDoc').replace(/^❌\s*/,''));
  const xmlStr=await docFile.async('string');
  const xml=new DOMParser().parseFromString(xmlStr,'application/xml');
  const body=xml.getElementsByTagName('w:body')[0]||xml;
  const auto=ext?await expandLists(zip,xml):false;
  if(ctx){ctx.zip=zip;ctx.xml=auto?null:xml}
  const wide=ext?wideTable(xml):null;if(wide)return fromDraft(wide);

  let allQuestions=[];
  let skippedNums=[];
  PARSE_SKIPPED=[];

  // 1) Jadvallardan savollarni olish
  const tables=Array.from(xml.getElementsByTagName('w:tbl'));
  for(const tbl of tables){
    const fmt=detectTableFormat(tbl);
    let qs=(fmt==='multi')
      ? parseMultiColumnTable(tbl)
      : parseSingleColumnTable(tbl);
    try{ // bu jadvalda eski usul kam savol topsa, harfsiz usul sinab ko'riladi
      const ok=x=>x.correct&&x.order.length>1;
      const r=buildUnlabeled(unlabeledItemsFromTable(tbl)),ql=qs.filter(ok).length,qu=r.questions.filter(ok).length;
      if(qu>0&&(ql===0||(qu>ql*1.25&&qu-ql>=3))) qs=r.questions;
    }catch(err){console.warn(err)}
    allQuestions=allQuestions.concat(qs);
  }

  // 2) Agar jadvalda savollar topilmasa — paragraflardan qidirish
  if(allQuestions.length===0){
    allQuestions=parseParagraphs(body);
  }

  skippedNums=PARSE_SKIPPED.slice();

  // 3) Harfsiz variantlar (F4: jadval, F5: paragraf).
  //    Eski formatlar (F1–F3) bilan solishtiriladi: yangi usul FAQAT eskisi hech narsa
  //    topmasa yoki aniq ko'proq (haqiqiy) savol topsagina tanlanadi. Aks holda eski natija
  //    o'zgarishsiz qoladi — shu sababli avval ishlagan fayllar buzilmaydi.
  try{
    let r=tables.length?parseUnlabeledTables(tables):{questions:[],skipped:[]};
    if(r.questions.length===0) r=parseUnlabeledParagraphs(body);
    const oc=allQuestions.filter(q=>q.correct&&q.order.length>1).length, nc=r.questions.filter(q=>q.correct&&q.order.length>1).length;
    if((nc>0 && (oc===0 || (nc>oc*1.25 && nc-oc>=3))) || (!allQuestions.length && r.questions.length)){
      allQuestions=r.questions; skippedNums=r.skipped;
    }
  }catch(err){ console.warn('Harfsiz format tahlili xatosi:',err); }

  // 4) Asl raqamni xatoliklar hisobotida saqlaymiz; test ichida esa 1..N ishlatamiz.
  // Shunda test raqamlari to‘g‘ri ketadi, lekin xatoliklar jadvali DOCXdagi
  // eski takrorlangan/tushib qolgan raqamlarni hamon ko‘rsata oladi.
  // To'liqlik tekshiruvi: fayldagi raqamli qatorlar soni dasturga kirgan savollar soni bilan solishtiriladi
  try{
    const labels=[];
    for(const tbl of tables)for(const row of tbl.getElementsByTagName('w:tr')){
      const cs=uniqueCells(row);if(cs.length<2)continue;
      const c0=getCellText(cs[0]).replace(/[\u2060\u00a0\u200b\s]/g,'');
      if(/^\d{1,4}[.)]?$/.test(c0)&&getNodeText(cs[1]))labels.push(parseInt(c0));
    }
    PARSE_LABELS={n:labels.length,nums:labels};
  }catch(err){PARSE_LABELS={n:0,nums:[]}}
  allQuestions.forEach((q,i)=>{ q.sourceNum=Number(q.num)||i+1; q.num=i+1; });
  return fromDraft(allQuestions);
}

// DOCX ichidagi savol raqamlarini 1..N qilib yangilaydi. Savollarni parserning
// o'zi topadi, shuning uchun o'qilgan va raqamlangan savollar soni doim bir xil.
function setQuestionNumber(el,num){
  const ts=Array.from(el.getElementsByTagName('w:t'));
  const full=ts.map(x=>x.textContent||'').join('');
  const blank=/^[\s\u00a0\u200b\u2060]*$/.test(full);
  if(blank){ // raqami yozilmagan katak
    const p=el.nodeName==='w:p'?el:el.getElementsByTagName('w:p')[0];
    if(!p) return false;
    const doc=el.ownerDocument, ns=p.namespaceURI;
    const r=doc.createElementNS(ns,'w:r'), tx=doc.createElementNS(ns,'w:t');
    tx.textContent=String(num); r.appendChild(tx); p.appendChild(r);
    return true;
  }
  const m=full.match(/^([\s\u00a0\u200b\u2060]*)(\d+)/);
  if(!m||m[2]===String(num)) return false;
  const start=m[1].length, end=start+m[2].length;
  let pos=0, put=false;
  for(const node of ts){
    const v=node.textContent||'', from=pos, to=pos+v.length; pos=to;
    if(to<=start||from>=end) continue;
    node.textContent=v.slice(0,Math.max(0,start-from))+(put?'':num)+v.slice(Math.max(0,end-from));
    put=true;
  }
  return put;
}

async function renumberDocxBuffer(buf){
  const ctx={};
  const parsed=await parseDocx(buf,ctx);
  const draft=parsed.draft||[];
  let changed=false, zip=ctx.zip;
  if(!ctx.xml){ // dastur saqlagan quiz.json li fayl
    zip=await JSZip.loadAsync(buf);
    const d=JSON.parse(await zip.file('quiz.json').async('string'));
    d.forEach((q,i)=>{if(q.num!==i+1){q.num=i+1;changed=true}});
    if(changed) zip.file('quiz.json',JSON.stringify(d));
  }else{
    draft.forEach((q,i)=>{const el=NUM_EL.get(q);if(el&&setQuestionNumber(el,i+1))changed=true});
    if(changed) zip.file('word/document.xml',new XMLSerializer().serializeToString(ctx.xml));
  }
  if(!changed) return {buffer:buf,count:draft.length,changed:false};
  const out=await zip.generateAsync({type:'arraybuffer',compression:'DEFLATE'});
  return {buffer:out,count:draft.length,changed:true};
}

// Cloudflare Worker /send endpoint. Deploy Worker.js and paste its public URL here.
const QUIZ_WORKER_SEND_URL = 'https://divine-frost-495e.fizikdasturchi.workers.dev/send';
let pendingCorrectedDocx = null;

const DOCX_MIME='application/vnd.openxmlformats-officedocument.wordprocessingml.document';
const BOT_CHAT_URL='https://t.me/Turkistan_Science_Bot';
function correctedFileName(name){const b=String(name||'savollar.docx').replace(/\.docx$/i,'');return /_(raqamlangan|tuzatilgan)$/i.test(b)?b+'.docx':b+'_raqamlangan.docx'}

// Tuzatilgan faylni bot chatiga yuboradi (Telegram Mini App ichida brauzerdagidek yuklab bo'lmaydi)
async function sendCorrectedToBot(btn,box){
  const w=window.Telegram&&window.Telegram.WebApp;
  const status=box&&box.querySelector('#sendStatus');
  const say=(m,bad)=>{
    if(status){status.textContent=m;status.style.color=bad?'#c0392b':'#1a7f37'}
    setInfo(m,bad?'err':'ok');
  };
  if(!pendingCorrectedDocx) return;
  if(!w||!w.initData){
    if(document.documentElement.classList.contains('tg-app')){
      say('❌ Mini App ma’lumoti (initData) yo‘q. Dasturni bot ichidagi tugma yoki havola orqali qayta oching.',true);
    }else{
      browserDownload(pendingCorrectedDocx.buffer,pendingCorrectedDocx.name);
      say('Fayl brauzer orqali yuklab olindi.');
    }
    return;
  }
  if(QUIZ_WORKER_SEND_URL.includes('YOUR-WORKER')){
    say('❌ Cloudflare Worker manzili QUIZ_WORKER_SEND_URL qatoriga kiritilmagan.',true);
    return;
  }
  const label=btn?btn.textContent:'';
  if(btn){btn.disabled=true;btn.textContent='Yuborilmoqda…'}
  say('⏳ Fayl bot chatiga yuborilmoqda…');
  // Botda /start bosmagan foydalanuvchidan xabar yuborishga ruxsat so'raymiz
  if(w.requestWriteAccess&&w.isVersionAtLeast&&w.isVersionAtLeast('6.9')&&!(w.initDataUnsafe&&w.initDataUnsafe.user&&w.initDataUnsafe.user.allows_write_to_pm)){
    await new Promise(res=>{try{w.requestWriteAccess(()=>res());setTimeout(res,15000)}catch(_){res()}});
  }
  if(status)status.style.color='inherit';
  const ctl=new AbortController(), tm=setTimeout(()=>ctl.abort(),60000);
  try{
    const form=new FormData();
    form.append('initData',w.initData);
    form.append('file',new Blob([pendingCorrectedDocx.buffer],{type:DOCX_MIME}),correctedFileName(pendingCorrectedDocx.name));
    const response=await fetch(QUIZ_WORKER_SEND_URL,{method:'POST',body:form,signal:ctl.signal});
    const raw=await response.text();
    let data={};try{data=JSON.parse(raw)}catch(_){}
    if(!response.ok||data.ok===false){
      throw new Error(data.error||data.description||raw.slice(0,160)||('HTTP '+response.status));
    }
    say('✅ Fayl bot chatiga yuborildi. Bot chatini ochib, faylni qurilmangizga yuklab oling.');
    if(btn){
      btn.textContent='💬 Bot chatini ochish';btn.disabled=false;
      btn.onclick=()=>{
        // Mini App bot chatidan ochilgan bo‘lsa, havola o‘sha chatga olib boradi va ekran o‘zgarmaydi — shuning uchun oynani yopamiz
        let ok=false;try{w.openTelegramLink(BOT_CHAT_URL);ok=true}catch(_){}
        setTimeout(()=>{try{w.close()}catch(_){}},ok?400:0);
      };
    }
    try{w.showAlert('Fayl yuborildi! Bot chatidan faylni yuklab oling.')}catch(_){}
  }catch(e){
    const m=e.name==='AbortError'?'vaqt tugadi (60 soniya), internetni tekshirib qayta urinib ko‘ring':e.message;
    // /start bosilmagan bo‘lsa — foydalanuvchi o‘zi tuzatadi; boshqa hamma holatda (Worker limiti tugagan, internet, server xatosi) fayl qurilmaning o‘ziga saqlanadi
    if(!/\/start|initiate conversation|blocked by the user|chat not found/i.test(m)){
      const how=await localSaveDocx(pendingCorrectedDocx.buffer,pendingCorrectedDocx.name);
      if(how==='cancel'){say('Bekor qilindi.',true)}
      else{say(how==='share'
        ?'⚠️ Bot orqali yuborilmadi ('+m.slice(0,80)+'). Fayl “Ulashish” orqali saqlandi.'
        :'⚠️ Bot orqali yuborilmadi ('+m.slice(0,80)+'). Fayl qurilmaga yuklanmoqda. Tushmasa, dasturni brauzerda ochib qayta urinib ko‘ring.',true)}
    }else{
      say('❌ Fayl botga yuborilmadi: '+m,true);
    }
    if(btn){btn.disabled=false;btn.textContent=label}
  }finally{clearTimeout(tm)}
}

// Zaxira: avval “Ulashish” (share), bo‘lmasa oddiy yuklab olish
async function localSaveDocx(buffer,name){
  const fn=correctedFileName(name);
  try{
    const f=new File([buffer],fn,{type:DOCX_MIME});
    if(navigator.canShare&&navigator.canShare({files:[f]})){await navigator.share({files:[f],title:fn});return 'share'}
  }catch(e){if(e&&e.name==='AbortError')return 'cancel'}
  browserDownload(buffer,name);
  return 'anchor';
}

function browserDownload(buffer,name){
  const blob=new Blob([buffer],{type:DOCX_MIME});
  const url=URL.createObjectURL(blob);
  const a=document.createElement('a');
  a.href=url;
  a.download=correctedFileName(name);
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(()=>URL.revokeObjectURL(url),30000);
}

// Telegram ichida bot chatiga yuboradi, oddiy brauzerda yuklab oladi
function downloadCorrectedDocx(buffer,name){
  const w=window.Telegram&&window.Telegram.WebApp;
  if(w&&w.initData){pendingCorrectedDocx={buffer,name:name||'savollar.docx'};sendCorrectedToBot();return}
  browserDownload(buffer,name);
}

