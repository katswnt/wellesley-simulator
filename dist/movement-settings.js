const bindings = Object.freeze({
  forward:'KeyW', left:'KeyA', back:'KeyS', right:'KeyD', run:'ShiftLeft',
  jump:'Space', bike:'KeyB', lookLeft:'KeyQ', lookRight:'KeyE', view:'KeyC',
  web:'KeyR', glide:'KeyX', wallrun:'ShiftLeft', drop:'KeyZ', charge:'KeyF'
});

const abilities = Object.freeze({
  web:true, glide:true, doublejump:true, wallrun:true, ledge:true, charge:true
});

export const movementDefaults = Object.freeze({bindings, abilities});
const storageKey = 'wellesley.movement.v1';
const sharedActions = new Set(['run','wallrun']);
const actionLabels = {
  forward:'Move forward', left:'Move left', back:'Move back', right:'Move right',
  run:'Run', jump:'Jump', bike:'Mount or dismount', lookLeft:'Look left',
  lookRight:'Look right', view:'Change camera', web:'Web swing', glide:'Glide',
  wallrun:'Wall run', drop:'Drop from ledge', charge:'Charge jump'
};
const abilityLabels = {
  web:'Web swing', glide:'Gliding', doublejump:'Double jump',
  wallrun:'Wall running', ledge:'Ledge grab', charge:'Charged jump'
};

const keys = new Map();
for (const letter of 'ABCDEFGHIJKLMNOPQRSTUVWXYZ') {
  // H opens the circuit, M/Y control the map, and N/T are reserved for notes and tag.
  if (!['H','M','N','T','Y'].includes(letter)) keys.set('Key'+letter,letter);
}
for (const digit of '0123456789') keys.set('Digit'+digit,digit);
for (const [code,label] of Object.entries({
  Space:'Space', ShiftLeft:'Shift',
  Backquote:'Backquote', Minus:'Minus', Equal:'Equals', BracketLeft:'Left bracket',
  BracketRight:'Right bracket', Backslash:'Backslash', Semicolon:'Semicolon',
  Quote:'Quote', Comma:'Comma', Period:'Period'
})) keys.set(code,label);

export const movementKeyLabel=code=>keys.get(code)??code;

function conflicts(map, action, code) {
  return Object.keys(bindings).some(other =>
    other!==action && map[other]===code && !(sharedActions.has(other) && sharedActions.has(action))
  );
}

export function assignBinding(settings, action, code) {
  if (code==='ShiftRight') code='ShiftLeft';
  if (!Object.hasOwn(bindings,action) || !keys.has(code) || conflicts(settings.bindings,action,code)) return false;
  settings.bindings[action]=code;
  return true;
}

function validatedSettings(value) {
  const result={bindings:{...bindings},abilities:{...abilities}};
  for (const name of Object.keys(bindings)) {
    const saved=value?.bindings?.[name];
    if (saved==='ShiftRight') result.bindings[name]='ShiftLeft';
    else if (keys.has(saved)) result.bindings[name]=saved;
  }
  // Restore complete layouts together, including two actions whose defaults were swapped.
  // A conflicting stored edit falls back to its default, which can expose another conflict.
  let repair;
  do {
    repair=false;
    for (const [name,code] of Object.entries(result.bindings)) {
      if (code!==bindings[name] && conflicts(result.bindings,name,code)) {
        result.bindings[name]=bindings[name];
        repair=true;
      }
    }
  } while (repair);
  for (const name of Object.keys(abilities)) {
    if (typeof value?.abilities?.[name]==='boolean') result.abilities[name]=value.abilities[name];
  }
  return result;
}

export function loadMovementSettings() {
  try {return validatedSettings(JSON.parse(localStorage.getItem(storageKey)));}
  catch {return validatedSettings(null);}
}

export function saveMovementSettings(settings) {
  try {localStorage.setItem(storageKey,JSON.stringify(validatedSettings(settings)));return true;}
  catch {return false;}
}

export function mountMovementSettings(form,game) {
  const section=document.createElement('section');
  form.append(section);
  function group(title) {
    const details=document.createElement('details'), summary=document.createElement('summary');
    details.className='guide-row';
    summary.textContent=title;
    details.append(summary);section.append(details);
    return details;
  }
  const keyGroup=group('Keyboard controls'), abilityGroup=group('Movement abilities');
  const status=document.createElement('p');
  status.setAttribute('role','status');
  const fields=new Map(), switches=new Map();
  function row(parent,label,field) {
    const wrap=document.createElement('label');
    wrap.className='preference';
    wrap.append(document.createTextNode(label),field);parent.append(wrap);
  }
  function refresh() {
    const current=game.getMovementSettings();
    for (const [action,field] of fields) {
      field.value=current.bindings[action];
      for (const option of field.options) option.disabled=conflicts(current.bindings,action,option.value);
    }
    for (const [name,field] of switches) field.checked=current.abilities[name];
  }
  for (const [action,label] of Object.entries(actionLabels)) {
    const field=document.createElement('select');
    for (const [code,text] of keys) field.add(new Option(text,code));
    field.onchange=()=>{
      status.textContent=game.setBinding(action,field.value)?'': 'That key is already in use.';
      refresh();
    };
    row(keyGroup,label,field);fields.set(action,field);
  }
  for (const [name,label] of Object.entries(abilityLabels)) {
    const field=document.createElement('input');
    field.type='checkbox';
    field.onchange=()=>{game.setAbility(name,field.checked);refresh();};
    row(abilityGroup,label,field);switches.set(name,field);
  }
  const reset=document.createElement('button');
  reset.type='button';reset.className='small-button';reset.textContent='Reset movement settings';
  reset.onclick=()=>{game.resetMovementSettings();refresh();status.textContent='Movement settings restored.';};
  section.append(reset,status);
  refresh();
  return ()=>section.remove();
}
