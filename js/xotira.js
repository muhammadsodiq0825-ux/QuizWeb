// ════════════════════════════════════════════════
//  SAQLANGAN FAYLLAR — bu qurilma (brauzer) xotirasida
//  Yuklangan har bir .docx fayl IndexedDB'ga saqlanadi.
//  Sayt qayta ochilganda oxirgi fayl avtomatik yuklanadi,
//  boshqa saqlangan fayllarni ro'yxatdan tanlash mumkin.
// ════════════════════════════════════════════════
const Store=(function(){
  const DBN='quizApp', F='files', M='meta';
  let dbp=null;
  function open(){
    if(dbp) return dbp;
    dbp=new Promise((res,rej)=>{
      try{
        if(!window.indexedDB){rej(new Error('IndexedDB yo\'q'));return}
        const rq=indexedDB.open(DBN,1);
        rq.onupgradeneeded=()=>{
          const db=rq.result;
          if(!db.objectStoreNames.contains(F)) db.createObjectStore(F,{keyPath:'name'});
          if(!db.objectStoreNames.contains(M)) db.createObjectStore(M,{keyPath:'name'});
        };
        rq.onsuccess=()=>res(rq.result);
        rq.onerror=()=>rej(rq.error);
        rq.onblocked=()=>rej(new Error('IndexedDB blocked'));
      }catch(e){rej(e)}
    });
    dbp.catch(()=>{dbp=null});
    return dbp;
  }
  function run(stores,mode,fn){
    return open().then(db=>new Promise((res,rej)=>{
      const tx=db.transaction(stores,mode);
      let out;
      try{ out=fn(tx); }catch(e){ rej(e); return; }
      tx.oncomplete=()=>res(out&&('result' in out)?out.result:undefined);
      tx.onerror=()=>rej(tx.error);
      tx.onabort=()=>rej(tx.error||new Error('abort'));
    }));
  }
  return {
    put(name,buf,meta,data){
      return run([F,M],'readwrite',tx=>{
        tx.objectStore(F).put(data?{name,buf,data}:{name,buf});
        tx.objectStore(M).put(meta);
      });
    },
    list(){
      return run([M],'readonly',tx=>tx.objectStore(M).getAll())
        .then(a=>(a||[]).sort((x,y)=>(y.savedAt||0)-(x.savedAt||0)));
    },
    get(name){ return run([F],'readonly',tx=>tx.objectStore(F).get(name)); },
    del(name){
      return run([F,M],'readwrite',tx=>{
        tx.objectStore(F).delete(name);
        tx.objectStore(M).delete(name);
      });
    }
  };
})();

const LAST_KEY='quizLastFile';
function rememberLast(name){ try{localStorage.setItem(LAST_KEY,name)}catch(_){} }
function recallLast(){ try{return localStorage.getItem(LAST_KEY)}catch(_){return null} }
function forgetLast(name){ try{ if(localStorage.getItem(LAST_KEY)===name) localStorage.removeItem(LAST_KEY) }catch(_){} }

let savedMetas=[];
async function refreshSaved(selectName){
  try{ savedMetas=await Store.list(); }catch(e){ savedMetas=[]; }
  const box=document.getElementById('savedBox'), sel=document.getElementById('savedSelect');
  if(!savedMetas.length){ box.style.display='none'; return; }
  box.style.display='';
  while(sel.options.length>1) sel.remove(1);
  savedMetas.forEach(m=>{
    const o=document.createElement('option');
    o.value=m.name; o.textContent='📄 '+m.name+(m.count?' ('+m.count+')':'');
    sel.appendChild(o);
  });
  sel.value=(selectName!==undefined?selectName:currentName)||'';
  if(sel.value!==((selectName!==undefined?selectName:currentName)||'')) sel.value='';
}

async function saveToDevice(name,buf,size){
  try{
    await Store.put(name,buf,{name,size,count:allQ.length,savedAt:Date.now()});
    rememberLast(name);
    await refreshSaved(name);
    if(navigator.storage&&navigator.storage.persist){ navigator.storage.persist().catch(()=>{}); }
  }catch(e){ console.warn('Fayl qurilma xotirasiga saqlanmadi:',e); }
}

async function loadSaved(name){
  if(!name) return;
  setInfo(t('loading'),'');startBtn.disabled=true;
  document.getElementById('randomBtn').disabled=true;
  try{
    const rec=await Store.get(name);
    if(!rec){ await refreshSaved(''); setInfo('',''); return; }
    document.getElementById('fileName').textContent='📄 '+name;
    allQ=await parseDocx(rec.buf);
    if(!applyLoadedQuestions()) return;
    currentName=name;
    const fixed=await renumberDocxBuffer(rec.buf);
    if(fixed.changed){
      await saveToDevice(name,fixed.buffer,fixed.buffer.byteLength);
      downloadCorrectedDocx(fixed.buffer,name);
      setInfo(`✅ ${allQ.length} ta savol. Saqlangan fayl raqamlari 1–${fixed.count} qilib yangilandi.`,'ok');
    }
    document.getElementById('savedSelect').value=name;
    rememberLast(name);
    await refreshSaved(name);
  }catch(e){ setInfo('❌ '+e.message,'err'); }
}

document.getElementById('savedSelect').addEventListener('change',e=>{
  if(e.target.value) loadSaved(e.target.value);
});
document.getElementById('savedDel').addEventListener('click',async()=>{
  const sel=document.getElementById('savedSelect'), name=sel.value;
  if(!name) return;
  if(!window.confirm(t('delConfirm')+'\n\n'+name)) return;
  try{ await Store.del(name); }catch(e){ console.warn(e); }
  forgetLast(name);RN.set(name,false);
  if(name===currentName){
    currentName=null; allQ=[];
    document.getElementById('fileName').textContent='';
    setInfo('','');
    startBtn.disabled=true;
    document.getElementById('randomBtn').disabled=true;
  }
  await refreshSaved(currentName||'');
});



// ════════════════════════════════════════════════
//  SWIPE TO CLOSE mob-stats  (avval noto'g'ri joyda turgani uchun ishlamagan edi)
// ════════════════════════════════════════════════
// ════════════════════════════════════════════════
//  SWIPE TO CLOSE mob-stats
// ════════════════════════════════════════════════
(function(){
  const sheet=document.getElementById('mobStats');
  if(!sheet) return;
  let startY=0,currentY=0,dragging=false;
  sheet.addEventListener('touchstart',e=>{
    startY=e.touches[0].clientY;dragging=true;
    sheet.style.transition='none';
  },{passive:true});
  sheet.addEventListener('touchmove',e=>{
    if(!dragging)return;
    currentY=e.touches[0].clientY;
    const diff=currentY-startY;
    if(diff>0) sheet.style.transform=`translateY(${diff}px)`;
  },{passive:true});
  sheet.addEventListener('touchend',()=>{
    if(!dragging)return;
    dragging=false;
    sheet.style.transition='';
    const diff=currentY-startY;
    if(diff>80){
      sheet.style.transform='';
      closeMobStats();
    } else {
      sheet.style.transform='';
    }
  });
})();

