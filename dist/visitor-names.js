// The rules for a name a visitor may choose to show above their explorer. The page checks a name
// as it is typed; the room on Cloudflare imports this same file and is the one that decides: a name
// that fails here is dropped there, and that visitor is shown unnamed. Pure, with no state.
//
// The word check is obscenity 0.4.6 (MIT, vendored in ./vendor), with a few words of our own on top
// and a list of real names and places it would otherwise refuse.
import {DataSet,RegExpMatcher,englishDataset,parseRawPattern,englishRecommendedWhitelistMatcherTransformers,
  resolveConfusablesTransformer,resolveLeetSpeakTransformer,toAsciiLowerCaseTransformer,collapseDuplicatesTransformer}
  from './vendor/obscenity.module.min.js';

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

// Words obscenity's English list does not have, from this project's earlier list. A `|` marks a
// word edge, so "|nazi|" refuses the word but not Nazir or Nazia.
const supplement=['|wetback','hitler','|kkk|','|nazi|','|nazis|','|spic|','|spics|','|gook|','|gooks|','|paki|','|pakis|',
  // "ph" for "f", which obscenity does not read. Not as a general rule: that would refuse Phuket and Phagan.
  'ph[u]ck','|phuk|','|phuks|','|phuking'];

// Real names and places that obscenity refuses, found by running some 27,000 names and a million
// and a half first-and-last pairs through both passes below (tests/visitor-names.test.mjs lists the
// sources). Each is obscenity's own whitelist: matched lower-cased inside the name, it frees only the
// part of the name it covers, so "Analise Fuck" is still refused. "fuku" frees Fukuda, Fukushima and
// the rest; "fu" frees the surname Fu but not anything longer. Names left refused on purpose, and
// why, are in the tests.
export const realNames=[
  // given names
  'anali','analí','annal','anala','analee','analeigh','dickon','shitij','arsène','assef','cuma','cumhur','rapee','rapeeporn',
  'pornchai','pornchanok','pornthip','porntip','pornthep','pornpimol','pornpan','pornpun','pornpen','pornprapa',
  'pornsak','pornsawan','pornsiri','pornwipa','fu','silvanus','urbanus','marianus','albanus',
  // surnames
  'dickins','dickerson','dickson','dickey','dickman','cummings','fuku','fagan','fagin','fagund','fagerstr','fagnan',
  'pissarro','wankel','semenov','semenya','semenko','slutsk','shitara','shitaye','hooker',
  // places and peoples
  'peniston','cumnock','wankum','assyri','shiitake'
];

// The same as obscenity's recommended English transformers, except that two or three of a letter
// are kept for k and z, so "kkk" and "jizz" can be matched at all (with every letter collapsed to
// one, as recommended, neither ever is).
const blacklistMatcherTransformers=[
  resolveConfusablesTransformer(),resolveLeetSpeakTransformer(),toAsciiLowerCaseTransformer(),
  collapseDuplicatesTransformer({defaultThreshold:1,
    customThresholds:new Map([['b',2],['e',2],['o',2],['l',2],['s',2],['g',2],['k',3],['z',2]])})
];
const words=new DataSet().addAll(englishDataset)
  .addPhrase(phrase=>supplement.reduce((p,word)=>p.addPattern(parseRawPattern(word)),phrase.setMetadata({originalWord:'(this project’s own)'})))
  .addPhrase(phrase=>realNames.reduce((p,name)=>p.addWhitelistedTerm(name),phrase.setMetadata({originalWord:'(real names)'})));
const matcher=new RegExpMatcher({...words.build(),blacklistMatcherTransformers,
  whitelistMatcherTransformers:englishRecommendedWhitelistMatcherTransformers});

// Letters spelled out one or two at a time and joined again: "b i t c h", "f.u.c.k", "Fu-ck". Only
// runs of such short pieces are joined; whole words are left apart, because joining every word
// refuses real people ("Alan Albert", "Andy Kee"). Repeated letters are left for obscenity, which
// collapses them letter by letter (it keeps the double s of "ass").
const separators=/[\s'’\-.‌‍]+/u;
export function spelledOut(name){
  const out=[];let run='';
  for(const piece of name.split(separators).filter(Boolean)){
    if([...piece].length<=2)run+=piece;
    else{if(run)out.push(run);run='';out.push(piece);}
  }
  if(run)out.push(run);
  return out.join(' ');
}
// Real names that are, letter for letter, a word obscenity refuses. These are freed only as a whole
// word of their own ("Dick", "Alan Cumming", "Dick Van Dyke"), never inside a longer word: obscenity's
// whitelist would free "dick" inside "dickhead" too. Dyke is freed only straight after "Van".
// Dyke on its own, Kike and Semen stay refused: their main English sense is the slur or the word.
export const wholeNames=new Set(['dick','cumming','wanke','raper','vandyke']);
// Beside a freed name, these make it the joke rather than the name: "my dick", "big dick".
const jokeWords=new Set(['my','your','his','her','big','huge','small','tiny','little','long','hard','fat',
  'suck','sucks','sucker','sucking','eat','eats','lick','licks','pull','pulls','show','shows']);
const wordPattern=/[^\s'’\-.‌‍]+/gu;
function freedAsName(name,found){
  const words=[...name.matchAll(wordPattern)].map(w=>({start:w.index,end:w.index+w[0].length,word:w[0].toLowerCase()}));
  const freed=found.every(match=>{
    const at=words.findIndex(w=>w.start<=match.startIndex&&match.endIndex<w.end);
    if(at<0)return false;
    const {word}=words[at];
    return wholeNames.has(word)||(word==='dyke'&&words[at-1]?.word==='van');
  });
  return freed&&!words.some(w=>jokeWords.has(w.word));
}
export function rude(name){
  const found=matcher.getAllMatches(name);
  if(found.length&&!freedAsName(name,found))return true;
  const joined=spelledOut(name);
  return joined!==name&&matcher.hasMatch(joined);
}
