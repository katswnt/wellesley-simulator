// The phone layout check, run by boot-check.mjs: one touch phone walks through the first screen,
// the atlas, the walk and every window at six phone sizes, upright and on its side, and fails on
// what a visitor's thumb would meet: a page that scrolls sideways, pieces of the walking screen
// lying on top of one another, a control smaller than 44 by 44, a text box under 16 px (iOS zooms
// into it), a control under the notch or the home bar, and a window taller than the screen that
// does not scroll. Headless Chromium has no notch, so the safe-area variables are set by hand.
//
// The site is opened at https://phone.test/, each request fetched from the real address, so the
// page sees a secure origin and turns on the visitors room; a stand-in room answers with three
// other visitors standing near the explorer, two of them named.
export const phoneSizes=[
  {name:'375×812',width:375,height:812,safe:{t:44,r:0,b:34,l:0}},
  {name:'390×844',width:390,height:844,safe:{t:47,r:0,b:34,l:0}},
  {name:'430×932',width:430,height:932,safe:{t:59,r:0,b:34,l:0}},
  {name:'844×390',width:844,height:390,safe:{t:0,r:47,b:21,l:47}},
  {name:'320×568',width:320,height:568,safe:{t:0,r:0,b:0,l:0}},
  {name:'568×320',width:568,height:320,safe:{t:0,r:0,b:0,l:0}}
];
// The fixed pieces of each screen, which must never lie on one another. The door prompts and
// notes are one piece, #playNotes, a column that stacks whichever are showing. The open Menu is a
// list dropped over the walk, so it is checked for fitting the screen but may cover the rest.
export const hudPieces=['#hudOptions summary','#mapCard','.touch-pad','.touch-run','.touch-actions','#play .actions','#playNotes',
  '#play .walk-directions','.hoop-card','#houseHistory','#osmCredit',
  // The first screen's card and caption, and the atlas's bars, starting card and zoom buttons.
  '.reel-card','.reel-caption','#atlasHeader','.intro','.zoom','#atlasFooter'];
const dropped=['#hudOptions[open] .hud-options-list'];
// The notes that come and go over the walk: each alone, then the three that can show together at the tower.
const notes=[['lakeWarning'],['crewNote'],['paceHint'],['interiorsSoon'],['towerConsole','carillonNote','nearbyDoor']];
const crew='Wellesley crew, out on Lake Waban in a coxed eight.';

// Runs in the page. Returns what is wrong with what is showing now: the open window if there
// is one, otherwise the screen.
export function layoutProblems({hud,dropped=[]}){
  const W=innerWidth,H=innerHeight,body=getComputedStyle(document.body);
  const pad=side=>parseFloat(body.getPropertyValue('--pad-'+side))||0;
  const safe={t:pad('t'),r:pad('r'),b:pad('b'),l:pad('l')};
  const shown=el=>{
    const box=el.getBoundingClientRect();
    if(box.width<1||box.height<1||el.closest('[inert]'))return false;
    // A closed <details> shows only its summary, though its contents keep their boxes.
    const closed=el.closest('details:not([open])');
    if(closed&&!closed.querySelector(':scope>summary')?.contains(el))return false;
    for(let e=el;e;e=e.parentElement){const s=getComputedStyle(e);if(s.display==='none'||s.visibility==='hidden'||Number(s.opacity)===0)return false;}
    return true;
  };
  const name=el=>el.id?'#'+el.id:el.tagName.toLowerCase()+(typeof el.className==='string'&&el.className.trim()?'.'+el.className.trim().split(/\s+/).join('.'):'')
    +' “'+(el.getAttribute('aria-label')||el.textContent).trim().replace(/\s+/g,' ').slice(0,30)+'”';
  const at=box=>'['+[box.left,box.top,box.right,box.bottom].map(Math.round).join(',')+']';
  const scroller=el=>{
    for(let e=el.parentElement;e&&e!==document.body;e=e.parentElement){
      const s=getComputedStyle(e);
      if(/auto|scroll/.test(s.overflowY+s.overflowX)&&(e.scrollHeight>e.clientHeight+1||e.scrollWidth>e.clientWidth+1))return e;
    }
    return null;
  };
  // Whether a box is wholly cut away by an ancestor that clips, such as a pin panned out of the map's view.
  const clippedAway=(el,box)=>{
    for(let e=el.parentElement;e&&e!==document.body;e=e.parentElement){
      if(getComputedStyle(e).overflow==='visible')continue;
      const view=e.getBoundingClientRect();
      if(box.right<=view.left||box.left>=view.right||box.bottom<=view.top||box.top>=view.bottom)return true;
    }
    return false;
  };
  // A link inside a sentence is sized by the sentence, as WCAG allows.
  const inline=el=>el.tagName==='A'&&getComputedStyle(el).display==='inline'&&el.parentElement.textContent.trim()!==el.textContent.trim();
  const problems=[];
  if(document.documentElement.scrollWidth>W+1)problems.push('the page scrolls sideways ('+document.documentElement.scrollWidth+' px wide)');
  const open=[...document.querySelectorAll('dialog[open]')].filter(shown).pop();
  const scope=open||document;
  for(const el of scope.querySelectorAll('button,a[href],input:not([type=hidden]),select,textarea,summary')){
    if(!shown(el)||el.disabled)continue;
    const box=el.getBoundingClientRect(),inside=scroller(el);
    if(box.right<=0||box.left>=W||box.bottom<=0||box.top>=H)continue;
    if(clippedAway(el,box))continue;
    // A checkbox or radio is pressed through its label.
    const label=/checkbox|radio/.test(el.type)?el.closest('label'):null,hit=label?label.getBoundingClientRect():box;
    if(!inline(el)&&(hit.width<43.5||hit.height<43.5))problems.push(name(el)+' is '+Math.round(hit.width)+'×'+Math.round(hit.height)+', under 44×44');
    if(!inside&&(box.top<safe.t-.5||box.bottom>H-safe.b+.5||box.left<safe.l-.5||box.right>W-safe.r+.5))
      problems.push(name(el)+' lies under the notch or home bar '+at(box));
    if(/^(INPUT|SELECT|TEXTAREA)$/.test(el.tagName)&&!/range|checkbox|radio|file|color/.test(el.type)&&parseFloat(getComputedStyle(el).fontSize)<16)
      problems.push(name(el)+' has '+getComputedStyle(el).fontSize+' text, so iOS zooms into it');
  }
  if(open){
    const box=open.getBoundingClientRect(),s=getComputedStyle(open);
    if(box.top<-.5||box.left<-.5||box.bottom>H+.5||box.right>W+.5)problems.push(name(open)+' runs off the screen '+at(box));
    if(open.scrollWidth>open.clientWidth+1)problems.push(name(open)+' scrolls sideways ('+open.scrollWidth+' in '+open.clientWidth+')');
    if(open.scrollHeight>open.clientHeight+1&&!/auto|scroll/.test(s.overflowY))problems.push(name(open)+' is taller than the screen and does not scroll');
  }else{
    const boxes=list=>list.flatMap(selector=>[...document.querySelectorAll(selector)].filter(shown).map(el=>[selector,el.getBoundingClientRect(),el]));
    const pieces=boxes(hud);
    for(const [a,p] of [...pieces,...boxes(dropped)])
      if(p.left<-.5||p.top<-.5||p.right>W+.5||p.bottom>H+.5)problems.push(a+' runs off the screen '+at(p));
    for(const [i,[a,p,one]] of pieces.entries()){
      for(const [b,q,two] of pieces.slice(i+1)){
        if(one.contains(two)||two.contains(one))continue;
        const x=Math.min(p.right,q.right)-Math.max(p.left,q.left),y=Math.min(p.bottom,q.bottom)-Math.max(p.top,q.top);
        if(x>.5&&y>.5)problems.push(a+' overlaps '+b+' by '+Math.round(x)+'×'+Math.round(y));
      }
    }
  }
  return problems;
}

// A stand-in for the visitors room: three others stand a few metres from the explorer.
function fakeRoom(){
  const Real=window.WebSocket;
  window.WebSocket=class extends EventTarget{
    constructor(url){
      super();
      if(!/campus-visitors/.test(url))return new Real(url);
      this.readyState=0;
      setTimeout(()=>{this.readyState=1;this.deliver({t:'hi',ms:500,v:3,n:4,others:[],names:[['a','Maya'],['b','Priya Ramanathan']]});},30);
    }
    deliver(message){this.onmessage?.({data:JSON.stringify(message)});}
    send(text){
      let state;try{state=JSON.parse(text);}catch{return;}
      if(!Array.isArray(state)||state.length!==14||state[5]===3)return;
      this.me=state;
      this.timer??=setInterval(()=>{
        const me=this.me,c=Math.cos(me[3]),s=Math.sin(me[3]);
        for(const [id,dx,dz] of [['a',3,-5],['b',-3,-6],['c',0,-9]]){
          const other=[...me];other[0]=me[0]+dx*c+dz*s;other[2]=me[2]-dx*s+dz*c;other[4]=0;other[5]=0;
          this.deliver({t:'s',id,s:other});
        }
      },400);
    }
    close(){this.readyState=3;clearInterval(this.timer);}
  };
}

export async function checkPhoneLayout(browser,base,{shots=null,seconds=300}={}){
  const origin='https://phone.test',problems=[],seen=new Set();
  const context=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1});
  const page=await context.newPage();
  page.setDefaultTimeout(60000);
  let overdue=false;
  const watchdog=setTimeout(()=>{overdue=true;context.close().catch(()=>{});},seconds*1000);
  await context.route(url=>!url.href.startsWith(origin+'/')&&/^https?:$/.test(url.protocol),route=>route.abort());
  await context.route(origin+'/**',async route=>{
    const url=new URL(route.request().url());
    try{await route.fulfill({response:await route.fetch({url:new URL(url.pathname+url.search,base).href})});}catch{await route.abort();}
  });
  await context.addInitScript(fakeRoom);
  // The check measures the page's boxes, not the 3D view, so without screenshots it skips the drawing:
  // a software-rendered frame of the campus takes a second or two, and every change of size waits for one.
  if(!shots)await context.addInitScript(()=>{
    for(const gl of [globalThis.WebGLRenderingContext,globalThis.WebGL2RenderingContext].filter(Boolean))
      for(const call of ['drawArrays','drawElements','drawArraysInstanced','drawElementsInstanced','drawRangeElements'])
        if(gl.prototype[call])gl.prototype[call]=function(){};
  });
  const size=async({width,height,safe})=>{
    await page.setViewportSize({width,height});
    await page.evaluate(({t,r,b,l})=>{
      const style=document.getElementById('phoneSafeArea')??document.head.appendChild(Object.assign(document.createElement('style'),{id:'phoneSafeArea'}));
      style.textContent='body[data-screen]{--pad-t:'+t+'px;--pad-r:'+r+'px;--pad-b:'+b+'px;--pad-l:'+l+'px}';
    },safe);
    await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))));
  };
  // Looks at what is showing at every size, and keeps each problem once.
  let last='nothing yet';
  const look=async view=>{
    last=view;
    for(const phone of phoneSizes){
      await size(phone);
      for(const problem of await page.evaluate(layoutProblems,{hud:hudPieces,dropped})){
        const line=view+' at '+phone.name+': '+problem;
        if(!seen.has(view+problem)){seen.add(view+problem);problems.push(line);}
      }
      // Bounding boxes miss a pin beneath the atlas card, or a control hidden by an overlay.
      const targets={
        'the atlas':'.pin,#enter,#destination,#photoCompare,#earthCompare',
        'the campus map':'.full-map-controls select,.full-map-zoom button,.tree-toggle,[data-find],[data-close],.full-map-walk a',
        'the hoop race':'.touch-key:not(:disabled),.touch-run,.walking-minimap button',
        'the outfitting desk':'.od-turn button,.od-foot button,.od-form fieldset:first-of-type button'
      }[view];
      if(targets)for(const label of await page.locator(targets).evaluateAll(els=>els.flatMap(el=>{
        const {left,top,width,height}=el.getBoundingClientRect();
        if(!width||!height)return [];
        return el.contains(document.elementFromPoint(left+width/2,top+height/2))?[]:[el.id||el.dataset.id||el.textContent];
      })))problems.push(view+' at '+phone.name+': cannot tap '+label);
      if(shots)await page.screenshot({path:shots+view.replace(/\W+/g,'-')+'-'+phone.name.replace('×','x')+'.png'});
    }
    await size(phoneSizes[1]);
  };
  const tap=selector=>page.locator(selector).first().tap();
  const closeAll=async()=>{
    for(let i=0;i<4&&await page.locator('dialog[open]').count();i++){await page.keyboard.press('Escape');await page.waitForTimeout(100);}
  };
  const menu=async item=>{
    if(!await page.locator('#hudOptions[open]').count())await tap('#hudOptions summary');
    await tap(item);
  };
  try{
    await page.goto(origin+'/',{waitUntil:'load'});
    await look('the first screen');
    await tap('#titleCustomize');await page.waitForSelector('dialog.outfit-desk[open]');
    await look('the outfitting desk');await closeAll();
    await tap('#titleAtlas');await page.waitForFunction(()=>document.body.dataset.screen==='atlas');
    await look('the atlas');
    await tap('#guideTab');await look('the atlas field guide');await closeAll();
    await page.goto(origin+'/?visit=galen-stone-tower&light=day',{waitUntil:'load'});
    await page.waitForFunction(()=>document.body.dataset.screen==='play',null,{timeout:120000});
    await page.waitForSelector('.touch-pad:not([hidden])',{state:'attached'});
    await page.waitForFunction(()=>document.querySelector('#hudVisitors')?.textContent.trim(),null,{timeout:20000})
      .catch(()=>problems.push('the stand-in visitors room was never joined'));
    await look('the walk');
    // Confirm the controls crowded around the map really take a tap on the smallest phones.
    for(const phone of phoneSizes.filter(p=>Math.min(p.width,p.height)===320)){
      await size(phone);
      const pace=page.locator('.touch-run'),bike=page.locator('.touch-key[data-key="bike"]');
      const before=await pace.textContent();
      await pace.tap();
      if(await pace.textContent()===before)problems.push('pace key did not change pace at '+phone.name);
      for(let n=0;n<4&&await pace.textContent()!==before;n++)await pace.tap();
      // Touch input polls the bike label every 300 ms.
      for(const label of ['Dismount','Bicycle']){
        await bike.tap();
        await bike.filter({hasText:label})
          .waitFor({timeout:3000}).catch(()=>problems.push('bike key did not change to '+label+' at '+phone.name));
      }
      await tap('.walking-minimap button');
      await tap('.full-campus-map [data-close]');
    }
    await size(phoneSizes[1]);
    await page.evaluate(([crew])=>{document.getElementById('crewNote').textContent=crew;document.getElementById('nearbyDoor').textContent='Enter Green Hall';},[crew]);
    for(const ids of notes){
      // The walk hides a door prompt again on its next frame when no door is near, so each is held shown by its own display.
      await page.evaluate(ids=>{for(const id of ids){const el=document.getElementById(id);el.hidden=false;el.style.display=getComputedStyle(el).display;}},ids);
      await look('the walk with #'+ids.join(', #'));
      await page.evaluate(ids=>{for(const id of ids){const el=document.getElementById(id);el.hidden=true;el.style.display='';}},ids);
    }
    await tap('#hudOptions summary');await look('the Menu');
    await menu('#settingsMenu');await look('Settings');
    await tap('#soundWindow');await look('Sound');await closeAll();
    await tap('#timeButton');await look('Time and weather');await closeAll();
    await menu('#fullMap');await page.waitForSelector('dialog.full-campus-map[open]');await look('the campus map');
    await tap('.full-campus-map [data-find]');await look('Find a place');
    await page.locator('#placeSearch').fill('Clapp');await tap('#placeResults button');await closeAll();
    await page.waitForSelector('#play .walk-directions:not([hidden])');await look('the walk with directions');
    await menu('#browseBuildings');await page.waitForSelector('#buildingDirectory[open]');await look('Buildings');await closeAll();
    await menu('#carillonMenu');await page.waitForSelector('#carillonConsole[open]');await look('the carillon console');await closeAll();
    await menu('#settings');await page.waitForSelector('#preferences');await look('Your explorer');await closeAll();
    await menu('#settingsMenu');await tap('#controlsWindow');await look('Controls');await closeAll();
    await menu('#reportBug');await page.waitForSelector('#bugReport[open]');await look('Report a bug');await closeAll();
    await page.keyboard.press('Escape');await page.waitForSelector('#panel[open]');await look('the pause window');await closeAll();
    await menu('#hoopMenu');await page.waitForSelector('.touch-key[data-key="hoop"]:not(:disabled)');
    await tap('.touch-key[data-key="hoop"]');await page.waitForSelector('.hoop-card:not([hidden])');await look('the hoop race');
  }catch(error){
    problems.push((overdue?'the phone layout check did not finish within '+seconds+' seconds':error.message.split('\n')[0])+' (the last view checked: '+last+')');
  }finally{clearTimeout(watchdog);await context.close().catch(()=>{});}
  return problems.map(problem=>'phone layout: '+problem);
}
