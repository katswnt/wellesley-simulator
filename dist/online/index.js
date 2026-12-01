const KEYS = {chat:['Slash','/'], note:['KeyN','N'], tag:['KeyT','T'], globalchat:['Enter','Enter']};

function element(tag, text, cls) {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  if (cls) node.className = cls;
  return node;
}

async function request(path, data) {
  try {
    const response = await fetch(path, data === undefined ? {credentials:'same-origin'} : {
      method:'POST', credentials:'same-origin', headers:{'content-type':'application/json'}, body:JSON.stringify(data)
    });
    return {...await response.json(), ok:response.ok, status:response.status};
  } catch {
    return {ok:false, status:0};
  }
}

let serviceCheck, sharedPanel;
async function probeService() {
  try {
    const response=await fetch('/api/mp/status',{credentials:'same-origin',cache:'no-store'});
    const type=response.headers.get('content-type')?.split(';',1)[0].trim();
    if(!response.ok || !/^application\/(?:[\w.+-]+\+)?json$/i.test(type))return false;
    return (await response.json())?.ok===true;
  }catch{return false;}
}
function available() {
  if(!document.querySelector('meta[name=mp]'))return false;
  serviceCheck??=probeService().then(ready=>{
    if(!ready)serviceCheck=null;
    return ready;
  });
  return serviceCheck;
}

function accountPanel() {
  if(sharedPanel)return sharedPanel;
  const stylesheet = element('link');
  stylesheet.rel='stylesheet'; stylesheet.href = '/online/online.css';
  document.head.append(stylesheet);
  const dialog = element('dialog', undefined, 'online-dialog');
  dialog.setAttribute('aria-label','Online campus');
  document.body.append(dialog);
  const heading = element('h2','Online campus');
  const close = element('button','×','round dismiss-online');
  close.setAttribute('aria-label','Close online panel');
  close.onclick=()=>dialog.close();
  const connection=element('p');
  connection.setAttribute('role','status');
  const actions=element('div', undefined, 'online-actions');
  const account=element('section',undefined,'online-account');
  const details=element('details',undefined,'online-privacy');
  details.append(element('summary','Who can see my activity?'),
    element('p','When you go online, other players can see your avatar and its position on campus under a numbered student name.'),
    element('p','Campus chat reaches all rooms, including guests. New arrivals can read the latest 30 messages. Nearby chat shares text as you type with players within 150 meters.'),
    element('p','Place notes show the location and text to everyone for up to 14 days. The server uses a private account identifier to manage removal and reports.'),
    element('p','Email sign-in sends your address and one-time code through the configured mail provider. Your signed session cookie lasts up to 30 days.'));
  dialog.append(close,heading,connection,details,actions,account);

  let session=null, resume=false, afterClose=null;
  let identity=null, email='', step='email', busy=false, feedback='', codeDraft='';
  function button(text, action, parent=actions) {
    const b=element('button',text,'small-button');b.type='button';b.onclick=action;parent.append(b);return b;
  }
  function use(action) {afterClose=action;dialog.close();}
  function updateConnection(){
    const net=session?.client.net;
    if(!session?.playing() || !net){
      connection.textContent=net?.enabled?'You will rejoin the online room when you return to campus.':'Open campus to choose whether to share your presence with other players.';
      actions.replaceChildren();
      return;
    }
    connection.textContent=net.open ? net.status+' · Student '+net.id : net.status;
    actions.replaceChildren();
    const toggle=button(net.enabled?'Go offline':'Go online',()=>{net.setEnabled(!net.enabled);updateConnection();});
    toggle.setAttribute('aria-pressed',String(net.enabled));
    if(!net.open)return;
    button('Campus chat',()=>use(()=>session.client.campusChat.open()));
    button('Talk nearby',()=>use(()=>net.chat()));
    button('Leave a note',()=>use(()=>net.note()));
    const tag=session.client.tag;
    if(tag.state.invite)button('Accept tag invitation',()=>use(()=>tag.accept()));
    if(tag.state.target)button('Challenge to tag',()=>use(()=>tag.challenge(tag.state.target)));
    if(tag.state.game)button('Leave tag game',()=>use(()=>tag.leave()));
  }
  function field(form, label, name, type, value, attrs={}){
    const wrap=element('label',label), input=element('input');
    Object.assign(input,{name,type,value,required:true,...attrs});
    wrap.append(input);form.append(wrap);return input;
  }
  function submit(form,text){
    const b=element('button',text,'small-button');b.type='submit';b.disabled=busy;form.append(b);
  }
  function drawAccount(){
    account.replaceChildren();
    account.append(element('h3','Account'));
    if(!identity){account.append(element('p','Loading account…'));return;}
    if(identity.user){
      account.append(element('p',identity.user.email));
      const b=button('Sign out',async()=>{
        if(busy)return;busy=true;drawAccount();
        const r=await request('/api/auth/logout',{});
        busy=false;
        if(r.ok){identity.user=null;email='';step='email';feedback='';session?.client.net.reconnect();}
        else feedback='Sign-out failed. Please try again.';
        drawAccount();
      },account);
      b.disabled=busy;
    }else{
      if(identity.google && step==='email'){
        const a=element('a','Continue with Google','small-button');a.href='/api/auth/google';account.append(a);
      }
      if(identity.auth){
        const form=element('form'), isCode=step==='code';
        const input=isCode?field(form,'Six-digit code','code','text',codeDraft,{inputMode:'numeric',pattern:'[0-9]{6}',maxLength:6,autocomplete:'one-time-code'}):
          field(form,'Wellesley email','email','email',email,{maxLength:254,autocomplete:'email',placeholder:'you@wellesley.edu'});
        input.disabled=busy;
        if(isCode)account.append(element('p','Enter the six-digit code sent to '+email+'.'));
        input.oninput=()=>{if(isCode)codeDraft=input.value;else email=input.value;};
        submit(form,busy?'Please wait…':isCode?'Verify code':'Send code');
        form.onsubmit=async event=>{
          event.preventDefault(); if(busy)return;
          let data,path;
          if(isCode){data={email,code:input.value.trim()};path='/api/auth/verify';}
          else{email=input.value.trim().toLowerCase();data={email};path='/api/auth/start';}
          busy=true;feedback='';drawAccount();
          const r=await request(path,data);
          busy=false;
          if(r.ok && isCode && r.user){identity.user=r.user;step='email';codeDraft='';session?.client.net.reconnect();}
          else if(r.ok && !isCode){step='code';codeDraft='';feedback=r.dev_code?'Local test code '+r.dev_code:'';}
          else if(r.status===429)feedback='Too many requests. Try again in a minute.';
          else if(r.status===403)feedback=r.error==='banned'?'Sign-in is restricted for this account.':'Use your Wellesley College email address.';
          else feedback=isCode?'Could not verify that code. Please try again.':'Could not send a code. Please try again.';
          drawAccount(); if(dialog.open)account.querySelector('input')?.focus();
        };
        account.append(form);
        if(isCode){const b=button('Change email',()=>{step='email';feedback='';codeDraft='';drawAccount();},account);b.disabled=busy;}
      }else if(!identity.google){
        account.append(element('p',identity.ok?'This campus is open to guests. Account sign-in is unavailable.':'Could not load account options.'));
      }
    }
    if(feedback){const m=element('p',feedback);m.setAttribute('role','status');account.append(m);}
  }
  function open(){
    if(dialog.open)return;
    resume=Boolean(session?.playing() && session.game.state.active);
    if(resume)session.game.pause();
    session?.client.campusChat?.close();
    updateConnection();drawAccount();dialog.showModal();
  }
  dialog.addEventListener('close',()=>{
    if(resume && session?.playing())session.game.resume();
    resume=false;
    const action=afterClose;afterClose=null;if(session?.playing())action?.();
  });
  request('/api/me').then(result=>{identity=result;if(dialog.open)drawAccount();});
  sharedPanel={
    open,attach(value){session=value;},
    get user(){return identity?.user;},
    refresh(){if(dialog.open)updateConnection();},
    leave(){resume=false;afterClose=null;if(dialog.open)dialog.close();}
  };
  return sharedPanel;
}

export async function openTitleAccount() {
  if(!await available() || document.body.dataset.screen!=='title')return false;
  accountPanel().open();return true;
}

export async function startOnline({world, game, geo, active}) {
  if (!await available()) return null;
  const {multiplayer}=await import('./net.js');
  const play=document.getElementById('play');
  const host=element('div',undefined,'online-layer');
  play.append(host);
  const panel=accountPanel(),frames=[];
  let pageSuspended=false;
  const playing=()=>!pageSuspended && active() && document.body.dataset.screen==='play';
  let scopeActive=playing(),state=game.state;
  const settings = {
    code:key=>KEYS[key]?.[0],
    label:key=>KEYS[key]?.[1],
    get isOpen(){return !!document.querySelector('dialog[open]') || !game.state.active;},
    refresh:panel.refresh
  };
  const client={
    host, settings, scene:world.scene, camera:world.camera,
    get title(){return !playing();},
    onFrame:fn=>frames.push(fn),account:{get user(){return panel.user;},open:panel.open}
  };
  const campus={
    get pos(){return state;},
    area:{here(){
      let closest, dist=120;
      for(const place of geo.landmarks){
        const d=Math.hypot(state.x-place.x,state.z-place.z);
        if(d<dist){closest=place;dist=d;}
      }
      return closest||{};
    }}
  };


  panel.attach({client,game,playing});
  multiplayer(campus,client);
  host.hidden=!scopeActive || !client.net.enabled;

  function reconcile(){
    const nowActive=playing();
    if(scopeActive===nowActive)return;
    scopeActive=nowActive;
    host.hidden=!scopeActive || !client.net.enabled;
    if(nowActive)client.net.enter();
    else{
      panel.leave();client.campusChat?.close();client.net.exit();
    }
  }
  // The same viewport renders gameplay and the title flyover. A screen change
  // must disconnect even if the viewport remains visible and no play frames run.
  new MutationObserver(reconcile).observe(document.body,{attributes:true,attributeFilter:['data-screen']});
  window.addEventListener('pagehide',()=>{pageSuspended=true;reconcile();});
  window.addEventListener('pageshow',()=>{pageSuspended=false;reconcile();});
  return {open:panel.open,chat:()=>client.net.chat(),note:()=>client.net.note(),frame(dt,t){
    reconcile();if(!scopeActive)return;
    state=game.state;
    client.net.setLook(state.look);
    for(const fn of frames)fn(dt,t);
  }};
}
