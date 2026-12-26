(function(){
  var d=document.documentElement,h=(location.hash||'')+(location.search||'');
  var inTg=/tgWebApp/i.test(h)||/Telegram/i.test(navigator.userAgent)||!!window.TelegramWebviewProxy;
  if(!inTg) return;
  d.classList.add('tg-app');
  function apply(){
    try{
      var w=window.Telegram&&Telegram.WebApp; if(!w) return;
      var a=w.safeAreaInset||{}, c=w.contentSafeAreaInset||{};
      var top=(a.top||0)+(c.top||0);
      if(!top && w.isFullscreen && /android|ios/i.test(w.platform||'')) top=96;
      d.style.setProperty('--tg-top',top+'px');
    }catch(e){}
  }
  var s=document.createElement('script');
  s.src='https://telegram.org/js/telegram-web-app.js';
  s.onload=function(){
    try{
      var w=Telegram.WebApp; w.ready(); w.expand(); apply();
      ['safeAreaChanged','contentSafeAreaChanged','fullscreenChanged','viewportChanged'].forEach(function(ev){ try{w.onEvent(ev,apply)}catch(e){} });
      setTimeout(apply,300);
    }catch(e){}
  };
  document.head.appendChild(s);
})();
