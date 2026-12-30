(() => {
  'use strict';
  const endpoint='https://guitar-practice-stats.practice-stats.workers.dev/visits';
  const toggle=document.getElementById('anon-ok');
  const read=k=>{try{return localStorage.getItem('gp.aggregate.'+k)}catch{return null}};
  const write=(k,v)=>{try{localStorage.setItem('gp.aggregate.'+k,v)}catch{}};
  let enabled=toggle.checked=read('disable')!=='1' && !navigator.globalPrivacyControl && navigator.doNotTrack!=='1';
  let batch={},last=performance.now(),active=false,ms=0;
  const day=()=>new Date(Date.now()+28800000).toISOString().slice(0,10);
  const add=(k,v=1)=>{if(enabled)batch[k]=Math.min((batch[k]||0)+v,k==='seconds'?60:20)};
  const flush=()=>{
    if(!enabled||!Object.keys(batch).length)return;
    const body=JSON.stringify(batch);batch={};
    fetch(endpoint,{method:'POST',body,credentials:'omit',referrerPolicy:'no-referrer',keepalive:true,mode:'cors',cache:'no-store'}).catch(()=>{});
  };
  function visit(){
    if(!enabled)return;
    const touch=navigator.maxTouchPoints>0;
    add('views');add(/Mobi|iPhone|Android.*Mobile/i.test(navigator.userAgent)&&!/iPad/i.test(navigator.userAgent)?'mobile':touch&&(/iPad|Android|Macintosh/i.test(navigator.userAgent))?'tablet':'desktop');
    if(read('date')!==day()){write('date',day());if(read('date')===day())add('daily')}
    flush()
  }
  toggle.onchange=()=>{
    enabled=toggle.checked;write('disable',enabled?'0':'1');batch={};ms=0;active=false;
    if(enabled)visit()
  };
  function tick(){
    const t=performance.now();
    if(enabled&&active)ms+=Math.max(0,Math.min(1500,t-last));
    if(ms>=1000){const s=Math.floor(ms/1000);add('seconds',s);ms-=s*1000}
    last=t;active=enabled&&!document.hidden&&playing;
  }
  window.practiceAggregate=k=>{
    if(!enabled)return;
    if(k==='play'&&['q','c','y','s'].includes(song)){add(song);tick()}
    if(k==='tempo'||k==='accompaniment')add(k)
  };
  document.addEventListener('visibilitychange',()=>{tick();if(document.hidden)flush()});
  window.addEventListener('pagehide',()=>{tick();flush()});
  setInterval(tick,1000);setInterval(flush,10000);
  if(document.visibilityState==='visible')visit();else document.addEventListener('visibilitychange',visit,{once:true});
})();
