/* Manual preferences are local to this portfolio. No client-side GPS requests. */
(function(){
  'use strict';
  const site=document.getElementById('site');
  const alternate=document.getElementById('alternate');
  const offline=document.documentElement.hasAttribute('data-offline');
  const key='harine.profile.language.v1:'+location.pathname.replace(/[^/]*$/,'');
  const auto=!!alternate;
  let generation=0, controller;
  function supported(s){return s==='en'||s==='fr'}
  function readPreference(){
    try{const p=localStorage.getItem(key);return supported(p)?p:null}catch{return null}
  }
  function persist(value){
    try{if(value)localStorage.setItem(key,value);else localStorage.removeItem(key)}catch{}
  }
  function browserPreference(){
    const choices=[...(navigator.languages||[]),navigator.language];
    for(const choice of choices){
      const base=String(choice||'').trim().toLowerCase().split(/[-_]/)[0];
      if(supported(base))return base;
    }
    return null;
  }
  // Restrict IP inference to France, Monaco and French territories.
  const frenchCountries=new Set(['FR','MC','GP','GF','MQ','RE','YT','NC','PF','PM','BL','MF','WF','TF']);
  async function countryPreference(){
    if(offline || location.protocol!=='https:' || navigator.onLine===false ||
       !document.documentElement.hasAttribute('data-country-fallback') ||
       typeof AbortController==='undefined' || typeof fetch!=='function')return 'en';
    const current=new AbortController();
    controller=current;
    const timeout=setTimeout(()=>current.abort(),1600);
    try{
      const answer=await fetch('https://api.country.is/',{
        signal:current.signal,credentials:'omit',referrerPolicy:'no-referrer',
        cache:'no-store',redirect:'error'
      });
      if(!answer.ok)return 'en';
      const code=(await answer.json()).country;
      return frenchCountries.has(String(code).toUpperCase())?'fr':'en';
    }catch{return 'en'}
    finally{clearTimeout(timeout);if(controller===current)controller=null}
  }
  function stop(){
    ++generation;
    if(controller)controller.abort();
  }
  function updateMetadata(){
    const current=site.querySelector('main').dataset;
    document.title=current.title;
    for(const [selector,content] of [
      ['meta[name="description"]',current.description],
      ['meta[property="og:title"]',current.title],
      ['meta[property="og:description"]',current.description],
      ['meta[property="og:locale"]',document.documentElement.lang==='fr'?'fr_FR':'en_GB']
    ]){
      const node=document.querySelector(selector);
      if(node)node.content=content;
    }
    const schema=document.querySelector('script[type="application/ld+json"]');
    if(schema){
      const data=JSON.parse(schema.textContent);
      data.inLanguage=document.documentElement.lang;
      data.mainEntity.description=current.description;
      data.mainEntity.jobTitle=document.documentElement.lang==='fr'?'Assistante comptable':'Accounting Assistant';
      schema.textContent=JSON.stringify(data);
    }
  }
  function display(lang,section,focus=false){
    if(!auto)return;
    if(lang!==document.documentElement.lang){
      const old=document.createDocumentFragment();
      while(site.firstChild)old.appendChild(site.firstChild);
      site.appendChild(alternate.content);
      alternate.content.appendChild(old);
      document.documentElement.lang=lang;
      updateMetadata();
      site.querySelector('.mobile').open=false;
    }
    const reset=site.querySelector('[data-auto]');
    if(reset)reset.hidden=false;
    document.dispatchEvent(new Event('languagechanged'));
    if(section && ['profile','skills','services','experience','education','contact'].includes(section)){
      document.getElementById(section).scrollIntoView({behavior:'instant',block:'start'});
    }
    if(focus)site.querySelector('.switch[aria-current]').focus({preventScroll:true});
  }
  async function choose(section,reset=false){
    stop();
    const id=generation;
    const chosen=(!reset&&readPreference())||browserPreference();
    if(chosen){display(chosen,section);return}
    const fromCountry=await countryPreference();
    if(generation===id)display(fromCountry,section);
  }
  function absoluteLinks(){
    if(offline||!/^https?:$/.test(location.protocol))return;
    for(const l of document.querySelectorAll('link[hreflang],link[rel="canonical"]')){
      l.setAttribute('href',new URL(l.getAttribute('href'),location.href).href);
    }
  }
  document.addEventListener('click',e=>{
    if(e.ctrlKey||e.metaKey||e.altKey||e.shiftKey||e.defaultPrevented)return;
    const link=e.target.closest('a.switch');
    if(link&&supported(link.lang)){
      stop();
      persist(link.lang);
      if(offline){
        e.preventDefault();
        display(link.lang,link.hash.slice(1)||'profile',true);
      }
    }else if(e.target.closest('[data-auto]')){
      stop();
      persist(null);
      if(auto)choose('profile',true);
      else location.assign('index.html');
    }
  });
  absoluteLinks();
  const reset=site.querySelector('[data-auto]');
  if(reset)reset.hidden=false;
  if(!auto)return; // A direct en.html or fr.html URL always keeps its language.
  if(offline)alternate.content.querySelector('img.city').src=site.querySelector('img.city').src;
  for(const name of ['pointerdown','keydown','wheel','touchstart','pagehide']){
    window.addEventListener(name,()=>{if(controller)stop()},{passive:true});
  }
  choose(location.hash.slice(1));
})();
