// Sayt ochilganda: oxirgi ishlatilgan fayl avtomatik yuklanadi
(async function initSaved(){
  try{
    await refreshSaved('');
    if(!savedMetas.length) return;
    const last=recallLast();
    const pick=savedMetas.find(m=>m.name===last)||savedMetas[0];
    await loadSaved(pick.name);
  }catch(e){ console.warn(e); }
})();
