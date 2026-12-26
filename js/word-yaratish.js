// PDF (yoki dastur yaratgan Word) savollaridan Word fayl
async function buildDocx(draft){
  const x=v=>String(v).replace(/[^\t\n\r\u0020-\uD7FF\uE000-\uFFFD\u{10000}-\u{10FFFF}]/gu,'').replace(/&(?!(amp|lt|gt);)/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
  const zip=new JSZip(),rels=[];let n=0;
  const run=(t,hl)=>'<w:r>'+(hl?'<w:rPr><w:highlight w:val="yellow"/></w:rPr>':'')+'<w:t xml:space="preserve">'+x(t)+'</w:t></w:r>';
  async function para(prefix,html,hl){
    let out='';
    for(const part of String(html).split(/(<img [^>]*>)/)){
      const m=part.match(/^<img [^>]*src="(data:image\/[^"]+)"/);
      if(!m){if(part)out+=run(part.replace(/<[^>]+>/g,''),hl);continue}
      const im=new Image();im.src=m[1];let b64='';
      try{await im.decode();const cv=document.createElement('canvas');cv.width=im.naturalWidth||300;cv.height=im.naturalHeight||40;const g=cv.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,cv.width,cv.height);g.drawImage(im,0,0);b64=cv.toDataURL('image/png').split(',')[1]}catch(_){out+=run('[rasm]',hl);continue}
      const id=++n,file='image'+id+'.png';zip.file('word/media/'+file,b64,{base64:true});
      rels.push('<Relationship Id="rImg'+id+'" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/'+file+'"/>');
      const w=im.naturalWidth||300,h=im.naturalHeight||40,k=Math.min(1,520/w)*(w>520?1:.75),cx=Math.round(w*k*9525),cy=Math.round(h*k*9525);
      out+='<w:r><w:drawing><wp:inline><wp:extent cx="'+cx+'" cy="'+cy+'"/><wp:docPr id="'+id+'" name="i'+id+'"/><a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic><pic:nvPicPr><pic:cNvPr id="'+id+'" name="'+file+'"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="rImg'+id+'"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="'+cx+'" cy="'+cy+'"/></a:xfrm><a:prstGeom prst="rect"/></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r>';
    }
    return '<w:p>'+run(prefix,hl)+out+'</w:p>';
  }
  let body='';
  for(let i=0;i<draft.length;i++){
    const q=draft[i];q.num=i+1;
    body+=await para((i+1)+'. ',q.text);
    for(const l of q.order){const on=q.marks.includes(l);body+=await para((on?'# ':'')+l+') ',q.options[l],on)}
  }
  const R='http://schemas.openxmlformats.org/';
  zip.file('[Content_Types].xml','<?xml version="1.0"?><Types xmlns="'+R+'package/2006/content-types">'+[['rels','application/vnd.openxmlformats-package.relationships+xml'],['xml','application/xml'],['json','application/json'],['png','image/png'],['jpeg','image/jpeg']].map(a=>'<Default Extension="'+a[0]+'" ContentType="'+a[1]+'"/>').join('')+'<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>');
  zip.file('_rels/.rels','<?xml version="1.0"?><Relationships xmlns="'+R+'package/2006/relationships"><Relationship Id="rId1" Type="'+R+'officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>');
  zip.file('word/_rels/document.xml.rels','<?xml version="1.0"?><Relationships xmlns="'+R+'package/2006/relationships">'+rels.join('')+'</Relationships>');
  zip.file('word/document.xml','<?xml version="1.0"?><w:document xmlns:w="'+R+'wordprocessingml/2006/main" xmlns:r="'+R+'officeDocument/2006/relationships" xmlns:wp="'+R+'drawingml/2006/wordprocessingDrawing" xmlns:a="'+R+'drawingml/2006/main" xmlns:pic="'+R+'drawingml/2006/picture"><w:body>'+body+'</w:body></w:document>');
  zip.file('quiz.json',JSON.stringify(draft.map(q=>({num:q.num,text:q.text,order:q.order,options:q.options,marks:q.marks,correct:q.correct,style:q.style}))));
  return zip.generateAsync({type:'arraybuffer',compression:'DEFLATE'});
}
// baho, ovoz va effektlar
(function(){
  let ac=null;
  const wake=()=>{try{ac=ac||new (window.AudioContext||window.webkitAudioContext)();if(ac.state==='suspended')ac.resume()}catch(_){}};
  document.addEventListener('pointerdown',wake,true);
  function fanfare(){
    wake();if(!ac)return;
    const out=ac.createGain(),lp=ac.createBiquadFilter();out.gain.value=.5;lp.type='lowpass';lp.frequency.value=3200;out.connect(lp).connect(ac.destination);
    // qo‘ng‘iroqchadek: yumshoq sinus tovushlar, sekin so‘nadi
    const bell=(f,at,len,vol)=>[[1,1],[2,.18],[3,.05]].forEach(([h,a])=>{const o=ac.createOscillator(),g=ac.createGain(),t0=ac.currentTime+.05+at;o.type='sine';o.frequency.value=f*h;
      g.gain.setValueAtTime(0,t0);g.gain.linearRampToValueAtTime(vol*a,t0+.025);g.gain.exponentialRampToValueAtTime(.0001,t0+len/h);o.connect(g).connect(out);o.start(t0);o.stop(t0+len)});
    [523.25,659.25,783.99,880,1046.5].forEach((f,i)=>bell(f,i*.11,.9,.22));
    [523.25,659.25,783.99,1318.5].forEach((f,i)=>bell(f,.68+i*.03,1.8,.14));
  }
  function confetti(){
    if(matchMedia('(prefers-reduced-motion:reduce)').matches)return;
    const c=document.createElement('canvas');c.id='confetti';document.body.appendChild(c);
    const W=c.width=innerWidth,H=c.height=innerHeight,k=c.getContext('2d');
    const p=Array.from({length:160},()=>({x:Math.random()*W,y:-Math.random()*H,v:3+Math.random()*4,d:Math.random()*2-1,c:'hsl('+Math.random()*360+' 90% 58%)'}));
    const end=Date.now()+3800;
    (function f(){k.clearRect(0,0,W,H);p.forEach(q=>{q.y+=q.v;q.x+=q.d;k.fillStyle=q.c;k.fillRect(q.x,q.y,7,11)});Date.now()<end?requestAnimationFrame(f):c.remove()})();
  }
  const TXT={uz:['Baho','Yiqildingiz'],ru:['Оценка','Не сдано'],en:['Grade','Failed']};
  const show0=showResults;
  showResults=function(){
    show0.apply(this,arguments);
    const n=quizQ.length,c=quizQ.filter((q,i)=>answers[i]&&sameOpt(q,answers[i],q.correct)).length;
    const g=c*100>=90*n?5:c*100>=70*n?4:c*100>=60*n?3:2,T=TXT[lang]||TXT.uz;
    document.querySelectorAll('.grade').forEach(e=>e.remove());
    ['statsPanel','mobStats'].forEach(id=>{const e=document.createElement('div');e.className='grade g'+g;e.textContent=(g>=4?'🏆 ':'')+(g>2?T[0]+': '+g:T[1]);document.getElementById(id).prepend(e)});
    if(g>=4){fanfare();confetti()}
  };
  const flash=(el,cl)=>{if(!el)return;el.classList.remove(cl);void el.offsetWidth;el.classList.add(cl);setTimeout(()=>el.classList.remove(cl),500)};
  const pick0=selectAnswer;
  selectAnswer=function(idx,l){
    const fresh=!finished&&instant&&!answers[idx];
    pick0(idx,l);
    if(!fresh)return;
    const q=quizQ[idx];
    if(sameOpt(q,l,q.correct))flash(document.getElementById('opt-'+idx+'-'+l),'pop');
    else{flash(document.getElementById('q-'+idx),'shake');
      try{const h=window.Telegram&&Telegram.WebApp&&Telegram.WebApp.HapticFeedback;if(h)h.notificationOccurred('error');else if(navigator.vibrate)navigator.vibrate(250)}catch(_){}}
  };
})();
