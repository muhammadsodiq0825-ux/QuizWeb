(function(){
const $=id=>document.getElementById(id);
const from=$('fromNum'), list=$('startList');
const hide=()=>{list.style.display='none'};
function show(){
  if(!list.children.length) return;
  [...list.children].forEach(b=>b.classList.toggle('on',b.textContent===from.value));
  list.style.top=(from.offsetTop+from.offsetHeight+4)+'px';
  list.style.display='block';
}
window.buildRangeChips=function(){
  list.innerHTML=''; hide();
  if(!allQ.length) return;
  for(let s=1;s<=qMax;s+=50){
    const b=document.createElement('button');
    b.type='button'; b.textContent=s;
    b.onclick=()=>{from.value=s; $('toNum').value=Math.min(s+49,qMax); hide()};
    list.appendChild(b);
  }
};
from.addEventListener('focus',()=>{from.select();show()});
from.addEventListener('click',show);
from.addEventListener('input',hide);
from.addEventListener('keydown',e=>{if(e.key==='Escape'||e.key==='Enter'||e.key==='Tab'&&e.shiftKey)hide()});
$('toNum').addEventListener('focus',hide);
document.addEventListener('pointerdown',e=>{if(e.target!==from&&!list.contains(e.target))hide()});
const _al=applyLoadedQuestions;
applyLoadedQuestions=function(){const r=_al.apply(this,arguments);try{buildRangeChips()}catch(e){}return r};
const _sl=setLang;
setLang=function(){const r=_sl.apply(this,arguments);try{buildRangeChips()}catch(e){}return r};
buildRangeChips();
})();
