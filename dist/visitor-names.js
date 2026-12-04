// The rules for a name a visitor may choose to show above their explorer. The page checks a name
// as it is typed; the room on Cloudflare imports this same file and is the one that decides: a name
// that fails here is dropped there, and that visitor is shown unnamed. Pure, with no state.
export const nameMax=16,digitMax=4;

// Letters and their marks in any script, digits, space, apostrophe, hyphen and full stop. The
// joiners some scripts need inside a word are allowed; every other invisible or control character is not.
const allowed=/^[\p{L}\p{M}\p{Nd} '’\-.‌‍]+$/u;
// A full stop straight before two or more letters reads as a web address ("kat.com", "x.io").
// Initials and abbreviations keep a space after the stop: "J. R.", "St. Clair".
const dotWord=/\.[\p{L}]{2,}/u;

// Which problem a name has, as a short code, or null. The words shown for each are in nameAdvice.
export const nameAdvice={
  long:`Names can be up to ${nameMax} characters.`,
  characters:'Use letters, numbers, spaces, apostrophes, hyphens or full stops.',
  digits:`Use ${digitMax} numbers at most.`,
  letter:'Include at least one letter.',
  link:'Names can’t be links, email addresses or handles.',
  rude:'Please choose a different name.'
};

// Spaces trimmed and runs of spaces made one, in the composed form, so the same name always reads the same.
export function tidyName(raw){
  return typeof raw==='string'?raw.normalize('NFC').replace(/\s+/gu,' ').replace(/^[\s‌‍]+|[\s‌‍]+$/gu,''):'';
}

// {name, problem}: the tidied name, and what is wrong with it (null when nothing is). An empty
// name is no name at all, which is allowed: it means "show me unnamed".
export function checkName(raw){
  const name=tidyName(raw);
  if(!name)return {name:'',problem:null};
  if([...name].length>nameMax)return {name,problem:'long'};
  if(!allowed.test(name))return {name,problem:/[@/:]/.test(name)?'link':'characters'};
  if(!/\p{L}/u.test(name))return {name,problem:'letter'};
  if((name.match(/\p{Nd}/gu)||[]).length>digitMax)return {name,problem:'digits'};
  if(dotWord.test(name))return {name,problem:'link'};
  if(rude(name))return {name,problem:'rude'};
  return {name,problem:null};
}
// The name to show, or null when there is none or it breaks a rule.
export function cleanName(raw){
  const {name,problem}=checkName(raw);
  return name&&!problem?name:null;
}

// The rude-word check. It exists so a stranger's name floating over the campus is never a slur or
// strong profanity. It is short on purpose: every word added risks refusing somebody's real name.
//
// The name is copied, lower-cased, stripped of accents, and look-alike characters are folded (0→o,
// 1→i or l, 3→e, 4→a, 5→s, 7→t, $→s, @→a, and Cyrillic or Greek letters that look Latin). Each
// listed word then allows any letter of it to be repeated ("fuuuck"), but never fewer than it has,
// so "nigger" does not catch the country Niger.
//
// `anywhere` words are caught inside longer words and across spaces ("f u c k"); they are chosen
// because no ordinary name or word contains them. `whole` words are caught only as a whole word,
// or as the whole name once spaces are taken out, because they hide inside real names: Scunthorpe,
// Dickinson, Hancock, Cassandra, Matsushita, Shitake, Pissarro, Spicer, Wankel, Nazir, Pornchai.
// Dick Van Dyke is refused (the word "dick" stands alone) and that is accepted as the cost.
const anywhere=['fuck','nigger','nigga','faggot','asshole','bitch','whore','cocksucker','motherfucker','retard','wetback','tranny','jizz','hitler','kkk'];
const whole=['cunt','cunts','shit','shits','shitty','shite','shithead','bullshit','dick','dicks','dickhead','cock','cocks',
  'pussy','ass','arse','slut','sluts','twat','wank','wanker','porn','nazi','nazis','fag','fags','spic','chink','kike',
  'gook','paki','rape','rapist','piss'];
const spelled=word=>word.replace(/(.)\1*/g,run=>run[0]+(run.length>1?`{${run.length},}`:'+'));
const anywherePattern=new RegExp(anywhere.map(spelled).join('|'));
const wholePattern=new RegExp('^(?:'+whole.map(spelled).join('|')+')$');
const lookAlike={0:'o',3:'e',4:'a',5:'s',7:'t',$:'s','@':'a',
  а:'a',е:'e',о:'o',р:'p',с:'c',у:'y',х:'x',к:'k',і:'i',ѕ:'s',ј:'j',α:'a',ο:'o',ε:'e',ι:'i',κ:'k',ν:'v',τ:'t',υ:'u',ρ:'p'};
function folded(name,one){
  return name.toLowerCase().normalize('NFKD').replace(/\p{M}/gu,'')
    .replace(/[0-9$@аеорсухкіѕјαοειχκντυρ]/gu,c=>c==='1'?one:lookAlike[c]??c).replace(/1/g,one);
}
export function rude(name){
  for(const one of ['i','l']){
    const words=folded(name,one).split(/[\s'’\-.‌‍]+/u).filter(Boolean),joined=words.join('');
    if(anywherePattern.test(joined)||wholePattern.test(joined)||words.some(word=>wholePattern.test(word)))return true;
  }
  return false;
}
