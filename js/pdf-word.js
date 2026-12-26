// PDF avval Word ga o‘giriladi; tekshirish, to‘g‘irlash va test faqat shu Word bilan
(function(){
  const h0=handleFile,l0=loadSaved;
  handleFile=async function(file){
    if(!/\.pdf$/i.test(file.name))return h0(file);
    reset();setInfo('⏳ PDF Word faylga o‘girilmoqda…','');
    try{
      const draft=(await parsePdf(await file.arrayBuffer())).draft||[];
      if(!draft.length)throw new Error('PDF dan savol topilmadi');
      const cnt={};draft.forEach(q=>cnt[q.order.length]=(cnt[q.order.length]||0)+1);
      const usual=+Object.keys(cnt).sort((a,b)=>cnt[b]-cnt[a])[0];
      const out=await buildDocx(draft),name=file.name.replace(/\.pdf$/i,'')+'.docx';
      const odd=draft.filter(q=>q.order.length!==usual).map(q=>'#'+q.num);
      await h0(new File([out],name));
      RN.set(name,true);RN.pdf.add(name);
      setInfo('✅ PDF Word ga o‘girildi: '+draft.length+' ta savol, testga tayyor: '+allQ.length+'.'+(odd.length?' Variantlar soni '+usual+' ta emas, asl fayl bilan solishtiring: '+odd.join(', '):''),'ok');
    }catch(e){setInfo('❌ '+e.message,'err')}
  };
  loadSaved=async function(name){
    if(!/\.pdf$/i.test(name))return l0(name);
    const rec=await Store.get(name);if(rec)return handleFile(new File([rec.buf],name));
  };
})();
