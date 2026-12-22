'use strict';

/* A small, progressively enhanced motion layer. No navigation interception,
   artificial loading delays, or animation-dependent access to content. */
const motionPreference=window.matchMedia('(prefers-reduced-motion: reduce)');
const canMove=()=>!motionPreference.matches;
const moodEase='cubic-bezier(.2,.8,.2,1)';
const pulseTimers=new WeakMap();
const activeAnimations=new Map();

function pulse(element,name,ms){
  if(!element||!canMove())return;
  const timers=pulseTimers.get(element)||new Map();
  clearTimeout(timers.get(name));
  if(element.classList.contains(name)){
    element.classList.remove(name);
    // Restart a brief local animation when the same control is used quickly.
    void element.offsetWidth;
  }
  element.classList.add(name);
  timers.set(name,setTimeout(()=>{element.classList.remove(name);timers.delete(name);},ms));
  pulseTimers.set(element,timers);
}
function animateMotion(element,keyframes,options){
  if(!element||!canMove()||typeof element.animate!=='function')return null;
  activeAnimations.get(element)?.cancel();
  const animation=element.animate(keyframes,options);
  activeAnimations.set(element,animation);
  animation.finished.catch(()=>{}).finally(()=>{
    if(activeAnimations.get(element)===animation)activeAnimations.delete(element);
  });
  return animation;
}
motionPreference.addEventListener?.('change',()=>{
  if(motionPreference.matches){activeAnimations.forEach(animation=>animation.cancel());activeAnimations.clear();}
});

/* Project transfers, without browser page snapshots. Real links navigate at
   once; a small, short-lived rectangle is passed to the next document. The
   actual destination cover then animates using transform/opacity only. This
   works equally on normal loads, reloads and restored history entries. */
const projectKeys=new Set(['fornsvenska','omspanska','omtyska','omitalienska','sprakforsvaret']);
const transferKey='oscarx.project-transfer.v4';
const transferLifetime=20000;
const homeArchive=document.querySelector('.ox-hero')?.closest('#ox-design');
const caseRoot=document.getElementById('ox-case');
const pathOf=url=>{if(!url)return '';try{const u=new URL(url,location.href);return u.origin===location.origin?u.pathname.replace(/\/+$/,'')||'/':'';}catch{return '';}};
function projectFromPath(path){const key=path.match(/^\/projekt\/([^/]+)$/)?.[1];return projectKeys.has(key)?key:'';}
const currentPath=pathOf(location.href);
const currentProject=projectFromPath(currentPath);
let explicitNavigation=false,recentProject='';
let anchorScrollTimer;
function stopAnchorScroll(){clearTimeout(anchorScrollTimer);document.documentElement.classList.remove('motion-anchor-scroll');}

const clamp=(value,min,max)=>Math.max(min,Math.min(max,value));
function coverFor(key){
  if(caseRoot&&currentProject===key)return caseRoot.querySelector('.case-heroart .project-art,.case-heroart .case-hero-stage');
  if(!homeArchive||!projectKeys.has(key))return null;
  if(key==='fornsvenska')return homeArchive.querySelector('#independent .project-art');
  if(key==='sprakforsvaret')return homeArchive.querySelector('#external .project-art');
  return homeArchive.querySelector(`#panel-${key}:not([hidden]) .project-art`);
}
function visibleBox(element){
  if(!element)return null;
  const r=element.getBoundingClientRect();
  const x1=Math.max(0,r.left),x2=Math.min(innerWidth,r.right),y1=Math.max(0,r.top),y2=Math.min(innerHeight,r.bottom);
  const visibleWidth=x2-x1,visibleHeight=y2-y1;
  if(r.width<60||r.height<60||visibleWidth<40||visibleHeight<55||visibleWidth*visibleHeight<r.width*r.height*.13)return null;
  // Use the center of the *visible* portion, so an off-screen half of a
  // mobile cover never launches the next page from outside the viewport.
  return {x:(x1+x2)/2,y:(y1+y2)/2,w:r.width,h:r.height,vw:innerWidth,vh:innerHeight};
}
function saveTransfer(to,key,kind,box){
  if(!canMove()||!projectKeys.has(key))return;
  try{sessionStorage.setItem(transferKey,JSON.stringify({from:currentPath,to,key,kind,box,time:Date.now()}));}catch{}
}
function takeTransfer(){
  let record;
  try{record=JSON.parse(sessionStorage.getItem(transferKey)||'null');sessionStorage.removeItem(transferKey);}catch{return null;}
  if(!record||record.to!==currentPath||record.from===currentPath||!projectKeys.has(record.key)||!Number.isFinite(record.time)||Date.now()-record.time>transferLifetime)return null;
  return record;
}
function clearTransfer(){try{sessionStorage.removeItem(transferKey);}catch{}}

document.addEventListener('click',event=>{
  const anchor=event.target instanceof Element?event.target.closest('a[href]'):null;
  if(!anchor||event.defaultPrevented||event.button!==0||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey||anchor.target==='_blank'||anchor.hasAttribute('download'))return;
  const to=pathOf(anchor.href);
  if(to===currentPath){
    // Smooth only intentional hash navigation. Global scroll-behavior:smooth
    // also delayed browser Back's scroll restoration and hid the destination.
    if(canMove()&&anchor.hash){stopAnchorScroll();document.documentElement.classList.add('motion-anchor-scroll');anchorScrollTimer=setTimeout(stopAnchorScroll,950);}
    return;
  }
  stopAnchorScroll();
  explicitNavigation=true;
  const next=projectFromPath(to);
  if(next){
    if(homeArchive)recentProject=next;
    const source=coverFor(next)||(currentProject?coverFor(currentProject):null);
    saveTransfer(to,next,'enter',visibleBox(source));
  }else if(currentProject&&(to==='/'||to==='/arkiv')){
    saveTransfer(to,currentProject,'return',visibleBox(coverFor(currentProject)));
  }else{clearTransfer();}
},{capture:true});

function restoreVolume(key){
  if(!homeArchive||!['omspanska','omtyska','omitalienska'].includes(key))return;
  homeArchive.querySelectorAll('[data-project-tabs] [role=tab]').forEach(tab=>{
    const active=tab.getAttribute('aria-controls')===`panel-${key}`;
    tab.setAttribute('aria-selected',String(active));tab.tabIndex=active?0:-1;
    const panel=document.getElementById(tab.getAttribute('aria-controls'));
    if(panel)panel.hidden=!active;
  });
}
function settleSection(element){
  const section=element?.closest('.ox-section,.case-section');
  if(section){section.dataset.motionSettled='true';section.classList.remove('motion-reveal');}
}
function playCover(cover,record,kind){
  if(!cover||!canMove())return false;
  const target=visibleBox(cover);
  if(!target)return false;
  settleSection(cover);
  let dx=0,dy=12,scale=.94,initialOpacity=.78;
  const source=record?.box;
  if(source&&[source.x,source.y,source.w,source.h,source.vw,source.vh].every(Number.isFinite)&&source.vw>0&&source.vh>0&&source.w>0&&source.h>0&&Math.abs(source.vw-innerWidth)/innerWidth<.25){
    const r=cover.getBoundingClientRect();
    const fromX=source.x/source.vw*innerWidth,fromY=source.y/source.vh*innerHeight;
    dx=clamp(fromX-(r.left+r.width/2),-innerWidth*.32,innerWidth*.32);
    dy=clamp(fromY-(r.top+r.height/2),-innerHeight*.44,innerHeight*.44);
    scale=clamp(Math.min(source.w/r.width,source.h/r.height),.7,1.08);
    initialOpacity=.97;
  }
  cover.classList.add('motion-cover-transfer');
  cover.dataset.coverMotion=kind;
  const animation=animateMotion(cover,[{transform:`translate(${dx}px,${dy}px) scale(${scale})`,opacity:initialOpacity},{transform:'translate(0px,0px) scale(1)',opacity:1}],{duration:innerWidth<=620?340:390,easing:'cubic-bezier(.24,.68,.24,1)'});
  function clean(){if(animation&&activeAnimations.get(cover)&&activeAnimations.get(cover)!==animation)return;cover.classList.remove('motion-cover-transfer');delete cover.dataset.coverMotion;}
  if(animation){animation.finished.then(clean,clean);setTimeout(clean,520);}else{pulse(cover,'motion-cover-fallback',430);setTimeout(clean,450);}
  return true;
}
function revealLater(cover){
  if(!cover||!('IntersectionObserver' in window)||!canMove())return;
  const watch=new IntersectionObserver(entries=>{
    if(entries.some(entry=>entry.isIntersecting)){watch.disconnect();playCover(cover,null,'reveal');}
  },{threshold:.18});
  watch.observe(cover);
}
function routeArrival(historyTraversal=false){
  const record=takeTransfer();
  if(!canMove())return;
  if(currentProject){
    const cover=coverFor(currentProject);
    // Text is already laid out; no full-page fade, blur or temporary loader.
    pulse(document.querySelector('.case-intro'),'motion-project-heading',450);
    if(!playCover(cover,record?.key===currentProject?record:null,'enter'))revealLater(cover);
    return;
  }
  const returnProject=record?.kind==='return'?record.key:historyTraversal?recentProject:'';
  if(returnProject){
    recentProject=returnProject;
    if(historyTraversal)restoreVolume(returnProject);
    const cover=coverFor(returnProject);
    if(homeArchive&&playCover(cover,record,'return'))return;
    // If the cover was scrolled entirely above the Fold, return the text of
    // that project gently instead of flying the cover in from off-screen.
    const copy=cover?.closest('.ox-solo,.ox-externalgrid,.ox-seriesbody')?.querySelector('.ox-projecttext');
    if(homeArchive&&visibleBox(copy)){settleSection(copy);animateMotion(copy,[{opacity:.63},{opacity:1}],{duration:250,easing:moodEase});return;}
    if(currentPath==='/arkiv'){
      const row=document.querySelector(`.archive-row a[href="/projekt/${returnProject}/"]`)?.closest('.archive-row');
      if(row&&visibleBox(row)){settleSection(row);animateMotion(row,[{opacity:.62},{opacity:1}],{duration:250,easing:moodEase});return;}
    }
  }
  // Do not restart the hero animation when history restored a scrolled page.
  const intro=document.querySelector('.ox-hero,.index-page-head');
  if(intro&&intro.getBoundingClientRect().bottom>70&&intro.getBoundingClientRect().top<innerHeight*.65)pulse(intro,'motion-arrival',1050);
}

/* No unload handler or scroll override: preserve the browser's own history
   restoration and BFCache. On a return, measure after that restoration. */
window.addEventListener('pagehide',()=>{
  stopAnchorScroll();
  activeAnimations.forEach(animation=>animation.cancel());activeAnimations.clear();
  if(explicitNavigation||!canMove())return;
  if(currentProject){
    const previous=pathOf(document.referrer);
    const destination=previous==='/'||previous==='/arkiv'||projectFromPath(previous)?previous:'/';
    const next=projectFromPath(destination);
    saveTransfer(destination,next||currentProject,next?'enter':'return',visibleBox(coverFor(currentProject)));
  }else if(homeArchive&&recentProject){
    saveTransfer(`/projekt/${recentProject}`,recentProject,'enter',visibleBox(coverFor(recentProject)));
  }
});
const isHistoryLoad=performance.getEntriesByType?.('navigation')?.[0]?.type==='back_forward';
function afterHistoryRestore(){
  // Measure only after the history position is stable, usually two-three
  // frames. The cap keeps this independent of fonts, images, and the network.
  let previous=scrollY,stable=0,frames=0;
  function frame(){
    const y=scrollY;stable=Math.abs(y-previous)<1?stable+1:0;previous=y;frames++;
    if((stable>=2&&frames>=3)||frames>=9)routeArrival(true);else requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
window.addEventListener('pageshow',event=>{
  stopAnchorScroll();
  explicitNavigation=false;
  if(event.persisted||isHistoryLoad)afterHistoryRestore();
});
if(!isHistoryLoad)routeArrival(false);

/* Reveal each off-screen section only once; content stays visible if script,
   IntersectionObserver or motion preferences prevent the enhancement. */
if('IntersectionObserver' in window&&canMove()){
  const observer=new IntersectionObserver(entries=>{
    for(const entry of entries){
      if(!entry.isIntersecting)continue;
      observer.unobserve(entry.target);
      if(entry.target.dataset.motionSettled!=='true')pulse(entry.target,'motion-reveal',850);
    }
  },{rootMargin:'0px 0px -5% 0px',threshold:.08});
  document.querySelectorAll('.ox-section,.case-section,.archive-section,.about-page-content,.about-contact').forEach(section=>{
    if(section.getBoundingClientRect().top>window.innerHeight*.88)observer.observe(section);
  });
}

/* One pointer-driven light field, with at most one update per visual frame. */
const finePointer=window.matchMedia('(hover:hover) and (pointer:fine)');
document.querySelectorAll('.project-art,.case-hero-stage').forEach(cover=>{
  cover.classList.add('motion-optical');
  let pending=0,x=0,y=0;
  cover.addEventListener('pointermove',event=>{
    if(!canMove()||!finePointer.matches||event.pointerType==='touch')return;
    x=event.clientX;y=event.clientY;
    if(pending)return;
    pending=requestAnimationFrame(()=>{
      pending=0;
      const bounds=cover.getBoundingClientRect();
      if(!bounds.width||!bounds.height)return;
      cover.style.setProperty('--motion-x',`${Math.max(0,Math.min(100,(x-bounds.left)/bounds.width*100)).toFixed(1)}%`);
      cover.style.setProperty('--motion-y',`${Math.max(0,Math.min(100,(y-bounds.top)/bounds.height*100)).toFixed(1)}%`);
    });
  },{passive:true});
});

/* Tabs: native controls, roving focus and linked panels. */
document.querySelectorAll('[data-project-tabs]').forEach(tablist=>{
  const tabs=[...tablist.querySelectorAll('[role=tab]')];
  if(!tabs.length)return;
  function activate(tab,{focus=false}={}){
    const previous=tabs.find(item=>item.getAttribute('aria-selected')==='true');
    if(previous===tab){if(focus)tab.focus();return;}
    const direction=tabs.indexOf(tab)<tabs.indexOf(previous)?'back':'forward';
    tabs.forEach(item=>{
      const active=item===tab;
      item.setAttribute('aria-selected',String(active));
      item.tabIndex=active?0:-1;
      const panel=document.getElementById(item.getAttribute('aria-controls'));
      if(panel)panel.hidden=!active;
    });
    const nextPanel=document.getElementById(tab.getAttribute('aria-controls'));
    if(nextPanel){nextPanel.dataset.motionDirection=direction;pulse(nextPanel,'motion-panel',680);}
    if(focus)tab.focus();
  }
  tabs.forEach((tab,i)=>{
    tab.addEventListener('click',()=>activate(tab));
    tab.addEventListener('keydown',event=>{
      let next;
      if(event.key==='ArrowRight')next=(i+1)%tabs.length;
      else if(event.key==='ArrowLeft')next=(i-1+tabs.length)%tabs.length;
      else if(event.key==='Home')next=0;
      else if(event.key==='End')next=tabs.length-1;
      else return;
      event.preventDefault();activate(tabs[next],{focus:true});
    });
  });
});

/* Meningsbygget: an independently implemented, simplified portfolio sample. */
document.querySelectorAll('[data-sentence-demo]').forEach(root=>{
  const find=name=>root.querySelector(`[data-case="${name}"]`);
  const sentence=find('sentence'),bank=find('bank'),feedback=find('feedback');
  const pieces=[...root.querySelectorAll('[data-piece]')],selected=[];
  const guide='Det böjda verbet står på andra plats i den tyska huvudsatsen.';
  function update(){
    find('empty').hidden=selected.length>0;
    find('count').textContent=`${selected.length} av ${pieces.length}`;
    find('check').disabled=selected.length!==pieces.length;
    find('reset').disabled=selected.length===0;
    for (const piece of selected){sentence.append(piece);piece.setAttribute('aria-label','Ta bort '+piece.dataset.piece);}
    for (const piece of pieces.filter(item=>!selected.includes(item))){bank.append(piece);piece.setAttribute('aria-label','Lägg till '+piece.dataset.piece);}
    feedback.dataset.status='';feedback.textContent=guide;
  }
  pieces.forEach(piece=>piece.addEventListener('click',()=>{
    const index=selected.indexOf(piece);
    if(index===-1)selected.push(piece);else selected.splice(index,1);
    update();piece.focus({preventScroll:true});
    // Keep word targets in their final positions; animate only their arrival.
    animateMotion(piece,[{opacity:.55},{opacity:1}],{duration:230,easing:moodEase});
  }));
  find('check').addEventListener('click',()=>{
    if(selected.length!==pieces.length)return;
    const correct=selected.map(piece=>piece.dataset.piece).join(' ')==='Heute kaufe ich ein Buch';
    feedback.dataset.status=correct?'correct':'incorrect';
    feedback.textContent=correct?'Rätt! Heute står först och det böjda verbet kaufe står på andra plats.':'Inte riktigt. Börja med Heute och placera det böjda verbet direkt därefter.';
    animateMotion(feedback,[{opacity:.52,transform:'translateY(4px)'},{opacity:1,transform:'translateY(0)'}],{duration:300,easing:moodEase});
  });
  find('reset').addEventListener('click',()=>{selected.length=0;update();pieces[0].focus({preventScroll:true});animateMotion(bank,[{opacity:.65},{opacity:1}],{duration:250,easing:moodEase});});
});

/* Small project-specific examples, isolated to their own controls. */
function selectView(root,buttonAttr,panelAttr){
  const buttons=[...root.querySelectorAll(`[${buttonAttr}]`)];
  const panels=[...root.querySelectorAll(`[${panelAttr}]`)];
  buttons.forEach(button=>button.addEventListener('click',()=>{
    if(button.getAttribute('aria-pressed')==='true')return;
    const value=button.getAttribute(buttonAttr);
    buttons.forEach(item=>item.setAttribute('aria-pressed',String(item===button)));
    panels.forEach(panel=>{panel.hidden=panel.getAttribute(panelAttr)!==value;if(!panel.hidden)pulse(panel,'motion-state',460);});
  }));
}
document.querySelectorAll('[data-mode-demo]').forEach(root=>selectView(root,'data-mode','data-mode-copy'));
document.querySelectorAll('[data-timeline]').forEach(root=>selectView(root,'data-period','data-period-content'));
