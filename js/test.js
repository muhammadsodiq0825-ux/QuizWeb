// ════════════════════════════════════════════════
//  FILE UPLOAD
// ════════════════════════════════════════════════
let allQ=[],quizQ=[],answers={},finished=false;
let qMin=1,qMax=0,currentName=null;
let timerInterval=null, timerTotal=0, timerLeft=0;

const dropZone=document.getElementById('dropZone');
const fileInput=document.getElementById('fileInput');
const loadInfo=document.getElementById('loadInfo');
const startBtn=document.getElementById('startBtn');

dropZone.addEventListener('click',()=>fileInput.click());
dropZone.addEventListener('dragover',e=>{e.preventDefault();dropZone.classList.add('drag')});
dropZone.addEventListener('dragleave',()=>dropZone.classList.remove('drag'));
dropZone.addEventListener('drop',e=>{e.preventDefault();dropZone.classList.remove('drag');if(e.dataTransfer.files[0])handleFile(e.dataTransfer.files[0])});
fileInput.addEventListener('change',()=>{const f=fileInput.files[0];if(f){fileInput.value='';handleFile(f)}});

// Yuklangan savollarni ekranga qo'llash (yangi fayl ham, saqlangan fayl ham shu yerdan o'tadi)
function applyLoadedQuestions(){
  const n=allQ.length;
  if(!n){setInfo(t('notFound'),'err');return false}
  const nums=allQ.map(q=>q.num);
  const mn=Math.min(...nums), mx=Math.max(...nums);
  qMin=mn; qMax=Math.max(n,mx);
  const msg=`✅ ${n} ${t('found')}`;
  setInfo(msg,'ok');
  document.getElementById('fromNum').value=1;
  document.getElementById('toNum').value=Math.min(50,qMax);
  document.getElementById('randomNum').max=n;
  startBtn.disabled=false;
  document.getElementById('randomBtn').disabled=false;
  return true;
}

async function handleFile(file){
  if(!/\.docx$/i.test(file.name)){setInfo(t('errFile'),'err');return}
  document.getElementById('fileName').textContent='📄 '+file.name;
  setInfo(t('loading'),'');startBtn.disabled=true;
  document.getElementById('randomBtn').disabled=true;
  try{
    const originalBuf=await file.arrayBuffer();
    allQ=await parseDocx(originalBuf);
    if(!applyLoadedQuestions()) return;
    currentName=file.name;

    // Fayldagi raqamlar 1..N ketma-ketligiga keltiriladi.
    // DOCX tuzilmasidagi savol sarlavhalari ham yangilanib, shu nom bilan
    // qurilma xotirasidagi nusxa almashtiriladi.
    const fixed=await renumberDocxBuffer(originalBuf);
    const finalBuf=fixed.changed?fixed.buffer:originalBuf;
    await saveToDevice(file.name,finalBuf,finalBuf.byteLength);
    if(fixed.changed){
      setInfo(`✅ ${allQ.length} ta savol topildi. Raqamlar 1–${fixed.count} qilib tartiblandi; yangilangan DOCX yuklab olinmoqda.`,'ok');
      downloadCorrectedDocx(finalBuf,file.name);
    }
  }catch(e){setInfo('❌ '+e.message,'err')}
}
function setInfo(msg,cls){loadInfo.textContent=msg;loadInfo.className='load-info'+(cls?' '+cls:'')}

// ════════════════════════════════════════════════
//  START QUIZ
// ════════════════════════════════════════════════
startBtn.addEventListener('click',startQuiz);

function shuffle(a){
  const r=[...a];
  for(let i=r.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[r[i],r[j]]=[r[j],r[i]]}
  return r;
}

function launchQuiz(sel, labelText){
  quizQ=sel.map(q=>({...q,displayOrder:shuffle(q.order)}));
  answers={};finished=false;
  document.body.classList.remove('result-mode');
  document.getElementById('upload-screen').style.display='none';
  document.getElementById('quiz-screen').style.display='flex';   // ← flex, not block
  document.body.classList.add('quiz-active');
  document.getElementById('quizTitle').textContent=labelText;
  document.getElementById('mobTitle').textContent='📝 '+labelText;
  document.getElementById('statsPanel').classList.remove('show');
  document.getElementById('finishBtn').style.display='';
  document.getElementById('mobStats').classList.remove('open');
  renderQuestions();
  renderNav();
  startTimer(quizQ.length);
  // Reset mob finish btn
  const mfb=document.getElementById('mobFinishBtn');
  if(mfb){mfb.innerHTML='✅ <span data-i="finish">Yakunlaş</span>';mfb.onclick=openFinishModal;}
}

function startQuiz(){
  const f=parseInt(document.getElementById('fromNum').value);
  const t2=parseInt(document.getElementById('toNum').value);
  const n=allQ.length;
  if(isNaN(f)||isNaN(t2)||f<1||t2>Math.max(n,qMax)||f>t2){setInfo(t('errRange'),'err');return}
  let sel=shuffle(allQ.filter(q=>q.num>=f&&q.num<=t2));
  if(!sel.length){setInfo(t('errRange'),'err');return}
  launchQuiz(sel, `${sel.length} ${t('quizOf')} • #${f}–#${t2}`);
}

function startRandom(){
  const n=parseInt(document.getElementById('randomNum').value)||50;
  if(!allQ.length||n<1){setInfo(t('errRandom'),'err');return}
  const count=Math.min(n, allQ.length);
  const sel=shuffle([...allQ]).slice(0,count);
  launchQuiz(sel, `🎲 ${count} ${t('quizOf')} (random)`);
}

// ════════════════════════════════════════════════
//  TIMER
// ════════════════════════════════════════════════
function startTimer(n){
  stopTimer();
  timerTotal = Math.round(n * 1.5 * 60); // seconds
  timerLeft  = timerTotal;
  document.getElementById('timerLabel').textContent = t('timerLabel');
  updateTimerDisplay();
  timerInterval = setInterval(()=>{
    timerLeft--;
    updateTimerDisplay();
    if(timerLeft<=0){ stopTimer(); autoFinish(); }
  },1000);
}

function stopTimer(){
  if(timerInterval){ clearInterval(timerInterval); timerInterval=null; }
}

function updateTimerDisplay(){
  const el=document.getElementById('timerDisplay');
  const fill=document.getElementById('timerFill');
  const mobVal=document.getElementById('mobTimerVal');
  const mobFill=document.getElementById('mobTimerFill');
  const mins=Math.floor(Math.max(0,timerLeft)/60);
  const secs=Math.max(0,timerLeft)%60;
  const timeStr=`${String(mins).padStart(2,'0')}:${String(secs).padStart(2,'0')}`;
  el.textContent=timeStr;
  if(mobVal) mobVal.textContent=timeStr;
  const pct=timerTotal>0?Math.max(0,timerLeft/timerTotal*100):0;
  fill.style.width=pct+'%';
  if(mobFill) mobFill.style.width=pct+'%';
  el.className='timer-display';
  let colorClass='';
  let fillColor='var(--accent)';
  if(timerLeft<=timerTotal*0.25 && timerLeft>60){
    colorClass='warn'; fillColor='var(--amber)';
  }
  if(timerLeft<=60){
    colorClass='danger'; fillColor='var(--red)';
  }
  if(colorClass) el.classList.add(colorClass);
  if(mobVal){ mobVal.className='mob-timer-val'; if(colorClass) mobVal.classList.add(colorClass); }
  fill.style.background=fillColor;
  if(mobFill) mobFill.style.background=fillColor;
}

function autoFinish(){
  if(finished) return;
  finished=true;
  document.body.classList.add('result-mode');
  // Show time-up briefly, then results
  const el=document.getElementById('timerDisplay');
  el.textContent=t('timeUp');
  el.className='timer-display danger';
  setTimeout(showResults, 1200);
}

// ════════════════════════════════════════════════
//  RENDER QUESTIONS
// ════════════════════════════════════════════════
function safeHTML(str){
  // If string contains formula img tags, preserve them
  if(str.includes('<img ') && str.includes('formula-img')){
    // Already has HTML img tags - safe to use as innerHTML
    // Just escape & in non-img parts
    return str.replace(/&(?!amp;)/g,'&amp;');
  }
  const escaped=str.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
  return escaped.replace(/\[📐\]/g,'<span class="formula-ph">📐</span>');
}

function renderQuestions(){
  const c=document.getElementById('questionsContainer');
  c.innerHTML='';
  quizQ.forEach((q,idx)=>{
    const card=document.createElement('div');
    card.className='q-card';card.id='q-'+idx;

    const num=document.createElement('div');
    num.className='q-num';
    num.textContent=`${t('qLabel')} ${idx+1}  •  #${q.num}`;
    card.appendChild(num);

    const txt=document.createElement('div');
    txt.className='q-text';txt.innerHTML=safeHTML(q.text);
    card.appendChild(txt);

    const opts=document.createElement('div');
    opts.className='options';

    q.displayOrder.forEach(letter=>{
      const row=document.createElement('div');
      row.className='option-row';row.id=`opt-${idx}-${letter}`;
      row.onclick=()=>selectAnswer(idx,letter);

      const radio=document.createElement('div');
      radio.className='radio';radio.id=`radio-${idx}-${letter}`;

      // NO letter label — only option text
      const otxt=document.createElement('span');
      otxt.className='opt-text';otxt.innerHTML=safeHTML(q.options[letter]);

      row.appendChild(radio);row.appendChild(otxt);
      opts.appendChild(row);
    });
    card.appendChild(opts);
    c.appendChild(card);
  });
}

// ════════════════════════════════════════════════
//  SELECT ANSWER
// ════════════════════════════════════════════════
function selectAnswer(idx,letter){
  if(finished) return;
  const prev=answers[idx];
  answers[idx]=letter;
  if(prev){const r=document.getElementById(`radio-${idx}-${prev}`);if(r)r.classList.remove('selected')}
  const r=document.getElementById(`radio-${idx}-${letter}`);if(r)r.classList.add('selected');
  updateBubble(idx);
}

// ════════════════════════════════════════════════
//  NAVIGATOR
// ════════════════════════════════════════════════
function renderNav(){
  ['navGrid','mobNav'].forEach(gid=>{
    const g=document.getElementById(gid);if(!g)return;
    g.innerHTML='';
    quizQ.forEach((_,idx)=>{
      const b=document.createElement('a');
      b.className='nav-bubble';b.textContent=idx+1;
      b.href='#q-'+idx;b.id=(gid==='navGrid'?'nav':'mnav')+'-'+idx;
      b.onclick=e=>{e.preventDefault();scrollToQ(idx)};
      g.appendChild(b);
    });
  });
}
function scrollToQ(idx){
  const el=document.getElementById('q-'+idx);
  if(el)el.scrollIntoView({behavior:'smooth',block:'start'});
}
function updateBubble(idx){
  ['nav','mnav'].forEach(pfx=>{
    const b=document.getElementById(pfx+'-'+idx);
    if(b){if(answers[idx])b.classList.add('answered');else b.classList.remove('answered')}
  });
}

// ════════════════════════════════════════════════
//  FINISH
// ════════════════════════════════════════════════
document.getElementById('finishBtn').addEventListener('click',openFinishModal);
document.getElementById("mobFinishBtn").addEventListener("click",()=>{finished?restartQuiz():openFinishModal()});

function openFinishModal(){
  const total=quizQ.length,unanswered=total-Object.keys(answers).length;
  document.getElementById('modalMsg').textContent=
    unanswered>0?`${unanswered} ${t('modalQ')}`:t('modalOk');
  document.getElementById('modal').classList.add('show');
}
function closeModal(){document.getElementById('modal').classList.remove('show')}
function confirmFinish(){closeModal();stopTimer();finished=true;document.body.classList.add('result-mode');showResults()}

// ════════════════════════════════════════════════
//  RESULTS
// ════════════════════════════════════════════════
function showResults(){
  let correct=0,wrong=0,skipped=0;
  const total=quizQ.length;
  quizQ.forEach((q,idx)=>{
    const ua=answers[idx];
    const card=document.getElementById('q-'+idx);
    if(!card) return;
    card.querySelectorAll('.option-row').forEach(r=>r.style.pointerEvents='none');
    if(!ua){
      skipped++;card.classList.add('skipped');
      markOpt(idx,q.correct,'opt-skipped');   // amber, not green
    } else if(sameOpt(q,ua,q.correct)){
      correct++;card.classList.add('correct');
      markOpt(idx,q.correct,'opt-correct');
    } else {
      wrong++;card.classList.add('wrong');
      markOpt(idx,ua,'opt-wrong');
      markOpt(idx,q.correct,'opt-correct');
    }
    // Nav bubbles
    ['nav','mnav'].forEach(pfx=>{
      const b=document.getElementById(pfx+'-'+idx);
      if(!b)return;
      b.classList.remove('answered');
      if(!ua)           b.classList.add('nav-skipped');
      else if(sameOpt(q,ua,q.correct)) b.classList.add('nav-correct');
      else                    b.classList.add('nav-wrong');
    });
  });
  const pct=total?Math.floor(correct*100/total):0;
  // Desktop stats
  document.getElementById('stTotal').textContent=total;
  document.getElementById('stCorrect').textContent=correct;
  document.getElementById('stWrong').textContent=wrong;
  document.getElementById('stSkipped').textContent=skipped;
  document.getElementById('stPercent').textContent=pct+'%';
  const pf=document.getElementById('pctFill');pf.style.width='0%';
  setTimeout(()=>pf.style.width=pct+'%',100);
  document.getElementById('finishBtn').style.display='none';
  document.getElementById('statsPanel').classList.add('show');
  // Mobile stats
  document.getElementById('mStTotal').textContent=total;
  document.getElementById('mStCorrect').textContent=correct;
  document.getElementById('mStWrong').textContent=wrong;
  document.getElementById('mStSkipped').textContent=skipped;
  document.getElementById('mStPercent').textContent=pct+'%';
  const mf=document.getElementById('mPctFill');mf.style.width='0%';
  setTimeout(()=>{mf.style.width=pct+'%';document.getElementById('mobStats').classList.add('open')},200);
  window.scrollTo({top:0,behavior:'smooth'});
  // Change mob finish btn to "Bosh Sahifa"
  const mobFinBtn=document.getElementById('mobFinishBtn');
  if(mobFinBtn){
    mobFinBtn.innerHTML='🏠 <span>Boş Sahifa</span>';
    mobFinBtn.onclick=()=>{closeMobStats();restartQuiz();};
  }
}

function markOpt(idx,letter,cls){
  const row=document.getElementById(`opt-${idx}-${letter}`);
  const radio=document.getElementById(`radio-${idx}-${letter}`);
  if(row){row.classList.add(cls)}
  if(radio){radio.classList.add('selected')}
}
function closeMobStats(){document.getElementById('mobStats').classList.remove('open')}

// ════════════════════════════════════════════════
//  RESTART
// ════════════════════════════════════════════════
function restartQuiz(){
  stopTimer();
  document.getElementById('quiz-screen').style.display='none';
  document.getElementById('upload-screen').style.display='flex';
  document.body.classList.remove('result-mode','quiz-active');
  document.getElementById('mobStats').classList.remove('open');
  answers={};finished=false;
}

