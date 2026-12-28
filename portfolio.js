'use strict';
/* Both language pages have working contact links and navigation without JavaScript. */
(function(){
  function prepareCopy(){
    const button=document.querySelector('[data-copy]');
    if (button && navigator.clipboard && window.isSecureContext) button.hidden=false;
  }
  function section(){
    const anchor=document.querySelector('header').getBoundingClientRect().height+48;
    let active='profile';
    for (const el of document.querySelectorAll('main section[id],footer[id]')){
      if (el.getBoundingClientRect().top<=anchor) active=el.id;
    }
    if (window.innerHeight+window.scrollY>=document.documentElement.scrollHeight-4) active='contact';
    return active;
  }
  function updateMenu(){
    const active=section();
    for(const a of document.querySelectorAll('nav a')){
      if(a.hash==='#'+active) a.setAttribute('aria-current','location');
      else a.removeAttribute('aria-current');
    }
    for(const a of document.querySelectorAll('.switch')){
      a.hash=active==='profile'?'':'#'+active;
    }
  }
  function closeMenu(){document.querySelector('.mobile').open=false;}
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape' && document.querySelector('.mobile').open){
      closeMenu();document.querySelector('.mobile summary').focus();
    }
  });
  document.addEventListener('focusin',e=>{if(!e.target.closest('.mobile'))closeMenu()});
  document.addEventListener('click',async e=>{
    if(!e.target.closest('.mobile')||e.target.closest('a'))closeMenu();
    const button=e.target.closest('[data-copy]');
    if(!button)return;
    const label=button.querySelector('span'), status=document.querySelector('.status');
    if(button.disabled)return;
    button.disabled=true;
    const original=label.textContent, graphic=button.querySelector('use');
    try{
      await navigator.clipboard.writeText(button.dataset.copy);
      label.textContent=button.dataset.done;graphic.setAttribute('href','#check');
      status.textContent=button.dataset.done;
      setTimeout(()=>{label.textContent=original;graphic.setAttribute('href','#copy');status.textContent='';button.disabled=false},1800);
    }catch{
      const visibleEmail=document.querySelector('.direct a span');
      const selection=window.getSelection();
      if(selection)selection.selectAllChildren(visibleEmail);
      status.textContent=document.documentElement.lang==='fr'?'Adresse sélectionnée. Copiez le texte.':'Email selected. Copy the text.';
      button.hidden=true;
    }
  });
  let scheduled=false;
  function refresh(){
    if(!scheduled){
      scheduled=true;
      requestAnimationFrame(()=>{updateMenu(); scheduled=false});
    }
  }
  addEventListener('scroll',refresh,{passive:true});
  addEventListener('resize',()=>{if(innerWidth>835)closeMenu();refresh()});
  addEventListener('pageshow',refresh);
  document.addEventListener('languagechanged',()=>{prepareCopy();refresh()});
  prepareCopy();updateMenu();
})();
