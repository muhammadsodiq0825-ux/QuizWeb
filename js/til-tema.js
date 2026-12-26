(function(){
  const d=document.documentElement,row=document.querySelector('.lang-row');
  // tungi rejim: och rangli qoidalar uchun avtomatik mos ranglar
  function hsl(c){const m=(c||'').match(/^rgba?\((\d+), (\d+), (\d+)(?:, ([\d.]+))?/);if(!m)return null;const [r,g,b]=[m[1]/255,m[2]/255,m[3]/255],x=Math.max(r,g,b),n=Math.min(r,g,b),l=(x+n)/2,k=x-n;let h=0;if(k){h=x===r?(g-b)/k:x===g?2+(b-r)/k:4+(r-g)/k;h=(h*60+360)%360}return{h,s:k?k/(1-Math.abs(2*l-1)):0,l,a:m[4]===undefined?1:+m[4]}}
  function build(){
    let css='';
    const walk=rules=>{for(const r of rules){
      if(r.media){const inner=css;css='';walk(r.cssRules);css=inner+(css?'@media '+r.media.mediaText+'{'+css+'}':'');continue}
      if(!r.selectorText||/dark|#themeBtn|\.fl-i|#flBtn/.test(r.selectorText))continue;
      const st=r.style,tint=c=>{const m=c.match(/\d+/g),k=Math.max(+m[0],+m[1],+m[2])-Math.min(+m[0],+m[1],+m[2]),h=hsl(c).h;return k>=10&&(h<190||h>280)};
      let o='';
      const put=(prop,v,map)=>{if(!v||v==='initial')return;const c=hsl(v);o+=prop+':'+(c?map(c,v):v)+(st.getPropertyPriority(prop)?'!important':'')+';'};
      const bgv=st.backgroundColor||st.getPropertyValue('background');
      if(!/url\(|gradient/.test(bgv))put('background-color',bgv,(c,v)=>c.l>.75&&c.a>.5?(tint(v)?'hsl('+c.h+' 32% '+(c.l>.9?20:25)+'%)':c.l>.985?'#1d2636':c.l>.95?'#243044':c.l>.87?'#2c3b54':'#364763'):v);
      put('color',st.color,(c,v)=>c.l<.5?(tint(v)||c.s>.6?'hsl('+c.h+' 90% 80%)':'#e8eefa'):v);
      for(const side of ['top','right','bottom','left']){
        const short=(st.getPropertyValue('border-'+side)||st.getPropertyValue('border')||st.getPropertyValue('border-color')).match(/var\([^)]*\)/);
        put('border-'+side+'-color',st.getPropertyValue('border-'+side+'-color')||(short&&short[0]),(c,v)=>c.l>.7&&!tint(v)?'#38486a':v);
      }
      if(o)css+=r.selectorText.split(/,(?![^(]*\))/).map(x=>{x=x.trim();return /^html\b/.test(x)?x.replace(/^html/,'html.dark'):/^:root/.test(x)?x.replace(/^:root/,'html.dark'):'html.dark '+x}).join(',')+'{'+o+'}';
    }};
    for(const sh of document.styleSheets){if(sh.ownerNode&&sh.ownerNode.id==='darkCss')continue;try{walk(sh.cssRules)}catch(_){}}
    let el=document.getElementById('darkCss');if(!el){el=document.createElement('style');el.id='darkCss';document.head.appendChild(el)}
    el.textContent=css;
  }
  const tb=document.createElement('button');tb.type='button';tb.id='themeBtn';row.appendChild(tb);
  function theme(on){
    if(on)build();
    d.classList.toggle('dark',on);tb.textContent=on?'☀️':'🌙';tb.setAttribute('aria-label',on?'Kunduzgi rejim':'Tungi rejim');
    try{const w=window.Telegram&&Telegram.WebApp;if(w){const c=on?'#1d2636':'#ffffff';w.setHeaderColor(c);w.setBackgroundColor(c)}}catch(_){}
  }
  let v=null;try{v=localStorage.getItem('quizTheme')}catch(_){}
  theme(v==='dark');
  tb.onclick=()=>{const on=!d.classList.contains('dark');try{localStorage.setItem('quizTheme',on?'dark':'light')}catch(_){}
    if(document.startViewTransition){
      const b=tb.getBoundingClientRect(),x=b.left+b.width/2,y=b.top+b.height/2,R=Math.hypot(Math.max(x,innerWidth-x),Math.max(y,innerHeight-y));
      document.startViewTransition(()=>theme(on)).ready.then(()=>d.animate({clipPath:['circle(0 at '+x+'px '+y+'px)','circle('+R+'px at '+x+'px '+y+'px)']},{duration:650,easing:'ease-in-out',pseudoElement:'::view-transition-new(root)'})).catch(()=>{});
    }else{d.classList.add('th-anim');theme(on);setTimeout(()=>d.classList.remove('th-anim'),700)}
  };
  window.addEventListener('load',()=>setTimeout(()=>theme(d.classList.contains('dark')),600));
  // keyin qo'shiladigan oynalar (login, to'g'irlash) uchun
  new MutationObserver(m=>{if(d.classList.contains('dark')&&m.some(x=>[...x.addedNodes].some(n=>n.nodeName==='STYLE'&&n.id!=='darkCss')))build()}).observe(document,{childList:true,subtree:true});
  // saqlangan fayllar: ro'yxatning o'zida o'chirish
  const box=document.getElementById('savedBox'),sel=document.getElementById('savedSelect');
  const btn=document.createElement('button'),list=document.createElement('div');btn.type='button';btn.id='flBtn';list.hidden=true;box.append(btn,list);
  function draw(){
    btn.innerHTML='<span></span><b>▾</b>';
    btn.firstChild.textContent=(sel.selectedOptions[0]||sel.options[0]).textContent;
    list.textContent='';
    savedMetas.forEach(m=>{
      const it=document.createElement('div');it.className='fl-i'+(m.name===sel.value?' on':'');
      const a=document.createElement('button'),x=document.createElement('button');a.type=x.type='button';
      a.textContent='📄 '+m.name+(m.count?' ('+m.count+')':'');x.textContent='🗑';x.setAttribute('aria-label','O‘chirish');
      a.onclick=()=>{list.hidden=true;sel.value=m.name;sel.dispatchEvent(new Event('change'));draw()};
      x.onclick=()=>{const keep=sel.value;sel.value=m.name;document.getElementById('savedDel').click();
        if([...sel.options].some(o=>o.value===keep))sel.value=keep;draw()};
      it.append(a,x);list.appendChild(it);
    });
  }
  btn.onclick=()=>{list.hidden=!list.hidden};
  new MutationObserver(draw).observe(sel,{childList:true});
  document.querySelectorAll('.lang-btn').forEach(x=>x.addEventListener('click',()=>setTimeout(draw)));
  draw();
})();
