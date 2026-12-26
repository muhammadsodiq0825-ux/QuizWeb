(function(){
const K='quizTourDone';
const SAMPLE=[
{num:1,text:"Yorug'likning vakuumdagi tezligi taxminan qancha?",options:{A:"3·10⁸ m/s",B:"3·10⁶ m/s",C:"340 m/s",D:"3·10⁵ m/s"},correct:'A'},
{num:2,text:"Erkin tuşiş tezlanişi Yerda taxminan nimaga teng?",options:{A:"1,6 m/s²",B:"9,8 m/s²",C:"98 m/s²",D:"3,7 m/s²"},correct:'B'},
{num:3,text:"Kuç qaysi birlikda ölçanadi?",options:{A:"Joul",B:"Vatt",C:"Nyuton",D:"Paskal"},correct:'C'},
{num:4,text:"Energiya qaysi birlikda ölçanadi?",options:{A:"Nyuton",B:"Joul",C:"Amper",D:"Om"},correct:'B'},
{num:5,text:"Tok kuçi qaysi birlikda ölçanadi?",options:{A:"Volt",B:"Om",C:"Amper",D:"Farad"},correct:'C'}
].map(q=>Object.assign(q,{richText:q.text,order:['A','B','C','D']}));
const S=[
['u0','.ubox h1','Quiz Dasturiga xuş kelibsiz! Bu dastur .docx faylidagi savollar bazasidan test tuzib, javoblaringizni tekşirib natija beradi. Endi namunaviy test bilan hammasini körib çiqamiz.'],
['u0','.tsg-cb','👤 Akkount tugmasi: tölov muddati, parolni almaştiriş va çiqiş şu yerda.'],
['u0','.lang-row','Til tanlaş: UZ, RU yoki EN. Dastur matnlari tanlangan tilda çiqadi.'],
['u0','#dropZone','📄 Savollar faylini shu yerga sürib taşlang yoki bosib tanlang. Faqat .docx qöllab-quvvatlanadi; savol raqami, variantlar va töğri javob belgisi bölişi kerak.'],
['u1','#fileName','Fayl tanlangaç, nomi şu yerda körinadi (namunada: namuna_test.docx).'],
['u1','#loadInfo','Dastur faylni öqib, nêçta savol topganini körsatadi. Agar töğri javobi belgilanmagan savollar bölsa, ular haqida ogohlantiradi.'],
['u1','.field-row','«Savol dan» va «Savol gaça»: «Savol dan» maydonini bossangiz, 1, 51, 101... röyxati çiqadi; birini tanlasangiz, «Savol gaça» özi töldiriladi (50 talik oraliq). İstasangiz, ikkalasiga ham özingiz son yozing.'],
['u1','#startBtn','▶ Testni boşlaş: tanlangan oraliqdagi savollar aralaştirilib, test boşlanadi. Fayl yuklanmaguça bu tugma özgarmaydi.'],
['u1','.random-row','🎲 Tasodifiy: kiritgan sonçalik savolni butun fayldan tasodifiy tanlab, test boşlaydi.'],
['q0','#qPanel .q-panel-title','Test boşlandi! Yuqorida test nomi: savollar soni va oraliq körsatilgan.'],
['q0','#timerBar,#mobTimerRow','⏱ Qolgan vaqt: har bir savol uçun 1,5 daqiqa beriladi. Vaqt tugasa, test avtomatik yakunlanadi.'],
['q0','#q-0','Savol kartasi: yuqorida savol tartib raqami va fayldagi raqami (#), keyin savol matni.'],
['q0','#q-0 .options','Variantlar. Töğri deb hisoblaganingizni bosing — dayra belgilanadi. Variantlar har safar aralaş çiqadi, shuning uçun harfga emas, matnga qarang.'],
['q1','#navGrid,#mobNav','Savollar navigatori: raqamga bosib şu savolga öțasiz. Javob berilgan savol raqami rangi özgaradi, böşlari esa özgarmaydi — yakunlaşdan oldin böş qolganlarini şu yerdan topasiz.'],
['q1','#finishBtn,#mobFinishBtn','✅ Yakunlaş: testni tugatadi. Bosganingizda avval tasdiq so\'raladi.'],
['m','#modal .mbox','Tasdiq oynası: javob berilmagan savollar sonini aytadi. «Yöq» — testga qaytasiz, «Ha, yakunlaş» — test tugaydi va natija körsatiladi.'],
['r','#questionsContainer .q-card.correct','🟢 Yaşil karta — töğri javob berilgan savol.'],
['r','#questionsContainer .q-card.wrong','🔴 Qizil karta — xato javob: sizning tanlovingiz qizil, töğri variant esa yaşil bilan körsatiladi.'],
['r','#questionsContainer .q-card.skipped','🟡 Sariq karta — javob berilmagan savol; töğri variant sariq bilan körsatiladi.'],
['r','#statsPanel,#mobStats','📊 Natija paneli: jami savol, töğri, notöğri va ötkazilganlar soni hamda foiz va töldirilgan çiziq.'],
['r','#statsPanel .btn-restart,#mobStats .btn-restart','🔄 Qaytadan boşlaş: natijani yopib, bosh sahifaga (fayl yuklaş oynasiga) qaytaradi. Keyin yana test tuzişingiz mumkin.'],
['u1','#dropZone','Taniştiriş tugadi! Endi özingizning .docx test faylingizni yuklang. Bu qöllanmani yana körmoqçi bölsangiz, pastdagi ❓ tugmasini bosing.']
];
const L={uz:['‹ Orqaga','Keyingisi ›','✓ Tugatiş','Yakunlaş'],ru:['‹ Назад','Далее ›','✓ Готово','Завершить'],en:['‹ Back','Next ›','✓ Finish','End tour']};
const $=id=>document.getElementById(id);
let on=0,i=0,cur=null,st='',bk,blk,spot,tip,tk=0;
const find=s=>[...document.querySelectorAll(s)].find(e=>{const r=e.getBoundingClientRect();return r.width>2&&r.height>2})||null;
function demoLoad(){
  $('fileName').textContent='📄 namuna_test.docx';
  allQ=SAMPLE; applyLoadedQuestions();
}
function setState(s){
  if(st===s) return;
  closeModal(); restartQuiz();
  if(s=='u0'){ allQ=[]; $('fileName').textContent=''; setInfo('',''); startBtn.disabled=true; $('randomBtn').disabled=true; buildRangeChips(); }
  else{
    demoLoad();
    if(s!='u1'){
      startQuiz();
      if(s!='q0'){
        quizQ.forEach((q,k)=>{ if(k==3)return; selectAnswer(k, k==1?q.order.find(l=>l!=q.correct):q.correct); });
        if(s=='m') openFinishModal();
        if(s=='r') confirmFinish();
      }
    }
  }
  st=s;
}
function place(){
  if(!on||!cur)return;
  const r=cur.getBoundingClientRect(),p=6,vh=innerHeight,vw=innerWidth,w=tip.offsetWidth,h=tip.offsetHeight;
  Object.assign(spot.style,{left:r.left-p+'px',top:r.top-p+'px',width:r.width+2*p+'px',height:r.height+2*p+'px'});
  let t=r.bottom+p+10; if(t+h>vh-8) t=(r.top-p-h-10>8)?r.top-p-h-10:vh-h-10;
  tip.style.top=Math.max(8,t)+'px'; tip.style.left=Math.max(8,Math.min(r.left,vw-w-8))+'px';
}
async function show(n,d){
  const my=++tk;
  for(;n>=0&&n<S.length;n+=d){
    const s=S[n], ch=st!==s[0];
    setState(s[0]);
    await new Promise(r=>setTimeout(r,ch&&s[0]=='r'?500:ch?150:30));
    if(!on||my!==tk) return;
    const el=find(s[1]); if(!el) continue;
    i=n; cur=el;
    el.scrollIntoView({block:'center',behavior:'instant'});
    const l=L[lang]||L.uz;
    tip.innerHTML='<div class="tt-n">'+(n+1)+' / '+S.length+'</div><div>'+s[2]+'</div><div class="tt-b"><button data-a="x">'+l[3]+'</button><span style="flex:1"></span>'+(n?'<button data-a="p">'+l[0]+'</button>':'')+'<button class="pri" data-a="n">'+(n==S.length-1?l[2]:l[1])+'</button></div>';
    place(); setTimeout(place,90); return;
  }
  end();
}
function end(){
  if(!on)return; on=0; cur=null; tk++; blk.remove(); spot.remove(); tip.remove();
  try{localStorage.setItem(K,'1')}catch(e){}
  closeModal(); restartQuiz(); st='';
  allQ=bk.q; qMin=bk.min; qMax=bk.max; currentName=bk.cn; $('fileName').textContent=bk.fn;
  if(bk.q.length){ applyLoadedQuestions(); $('fromNum').value=bk.f; $('toNum').value=bk.t; }
  else{ setInfo('',''); startBtn.disabled=true; $('randomBtn').disabled=true; }
  buildRangeChips();
}
function start(){
  if(on)return; on=1; st='';
  bk={q:allQ,min:qMin,max:qMax,cn:currentName,fn:$('fileName').textContent,f:$('fromNum').value,t:$('toNum').value};
  blk=document.createElement('div');blk.id='tourBlk';
  spot=document.createElement('div');spot.id='tourSpot';
  tip=document.createElement('div');tip.id='tourTip';
  document.body.append(blk,spot,tip);
  tip.onclick=e=>{const a=e.target.dataset.a; if(a=='n')show(i+1,1); else if(a=='p')show(i-1,-1); else if(a=='x')end()};
  show(0,1);
}
addEventListener('resize',place); addEventListener('scroll',place,true);
addEventListener('keydown',e=>{if(!on)return; if(e.key=='ArrowRight')show(i+1,1); else if(e.key=='ArrowLeft')show(i-1,-1); else if(e.key=='Escape')end()});
const fab=document.createElement('button');fab.id='tourFab';fab.type='button';fab.textContent='❓ Qöllanma';fab.onclick=start;(document.querySelector('.ubox')||document.body).appendChild(fab);
(function wait(){
  let done=0; try{done=localStorage.getItem(K)}catch(e){}
  if(done) return;
  if(document.documentElement.classList.contains('tsg-lock')||$('upload-screen').style.display=='none') return setTimeout(wait,800);
  setTimeout(start,500);
})();
window.startQuizTour=start;
})();
