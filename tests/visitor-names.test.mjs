// The rules for the name a visitor may show over their explorer: obscenity 0.4.6's English word
// list, this project's own extras on top, a whitelist of real names it would otherwise refuse, and a
// second pass over letters spelled out one or two at a time.
//
// The whitelist was found by measurement, not by guessing: every name below, in
// tests/fixtures/real-names.txt, plus /usr/share/dict/propernames (1,308 given names), the 25,203
// capitalised entries of /usr/share/dict/web2 (Webster's Second, public domain) and the campus's
// own building and room names, and every pairing of two proper names as "First Last" (1.7 million),
// were run through both passes. The names it refused are whitelisted below or listed as left refused.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {checkName,cleanName,nameAdvice,rude,spelledOut,realNames,wholeNames} from '../dist/visitor-names.js';
import {RegExpMatcher,englishDataset,englishRecommendedTransformers} from '../dist/vendor/obscenity.module.min.js';
import {readMessage,encodeName} from '../dist/visitors-protocol.js';

const here=import.meta.dirname;
const fixture=(await readFile(here+'/fixtures/real-names.txt','utf8')).split('\n').map(s=>s.trim()).filter(s=>s&&!s.startsWith('#'));
const refusedAs=(name,problem)=>assert.equal(checkName(name).problem,problem,name);
const allowed=name=>assert.equal(checkName(name).problem,null,name);

test('the owner’s table: what obscenity gets right stays right, and what it got wrong is fixed',()=>{
  for(const name of ['Scunthorpe','Cassandra','Sussex','Matsushita','Shitake','Dickens','Hancock','Cockburn','Assunta','Titus',
    'Kuntz','Coonley','Nguyễn Thị Hoa','Ваня'])allowed(name);
  for(const name of ['fuck','fvck','sh1t'])refusedAs(name,'rude');
  refusedAs('a$$hole','characters');
  // Wrongly refused by obscenity alone; whitelisted here.
  for(const name of ['Analise','Penistone'])allowed(name);
  // Refused by obscenity; the owner frees the name but keeps the slur refused.
  allowed('Dick Van Dyke');refusedAs('Dyke','rude');
  // Wrongly allowed by obscenity alone; caught here.
  for(const name of ['b i t c h','phuck'])refusedAs(name,'rude');
});

test('every real name gathered for the check is allowed, in every script',()=>{
  assert.ok(fixture.length>=250,fixture.length);
  for(const name of fixture)allowed(name);
  for(const name of ['王小明','さくら','김민지','Анна','Αθηνά','प्रियंका','محمد','שרה','ศิริพร','Søren','Zoë','Ngozi','Siobhán'])
    assert.ok(fixture.includes(name),name+' is in the fixture');
});

test('the whitelist is obscenity’s own, and every entry in it frees a real name that obscenity refuses',()=>{
  const plain=new RegExpMatcher({...englishDataset.build(),...englishRecommendedTransformers});
  for(const term of realNames){
    const freed=fixture.filter(name=>name.toLowerCase().includes(term)&&plain.hasMatch(name));
    assert.ok(freed.length,term+' frees nothing obscenity refuses: drop it');
  }
  // A whitelisted name frees only its own letters, never what is written beside it.
  for(const name of ['Analise Fuck','Fukuda fuck','Hooker cunt','Penistone shit','Fu fuck','Fu-ck','fuku fuck'])refusedAs(name,'rude');
});

test('words obscenity does not have are caught, as whole words where they hide inside names',()=>{
  for(const word of ['wetback','jizz','hitler','Hitlerite','kkk','KKK','nazi','Nazis','spic','gook','paki','phuk'])refusedAs(word,'rude');
  for(const name of ['Nazir','Nazia','Nazim','Spicer','Pakistan','Jizan','Phuket','Phagan','Phúc','Phuong'])allowed(name);
});

test('letters spelled out one or two at a time are joined and checked again',()=>{
  for(const name of ['b i t c h','f.u.c.k','F U C K','s-h-i-t','Fu ck','Fu-ck','p h u c k','a s s','c u n t','n i g g e r','w h o r e','sh it'])
    refusedAs(name,'rude');
  assert.equal(spelledOut('b i t c h'),'bitch');
  assert.equal(spelledOut('J. R. R. Tolkien'),'JRR Tolkien');
  assert.equal(spelledOut('Ana Lopez'),'Ana Lopez','whole words are left apart');
  // Joining every word instead would refuse about one "First Last" pair in a thousand: these.
  for(const name of ['Ana Lopez','Ana Luisa','Alan Albert','Andy Kee','Li Na','Xi Yu','Jo Ann'])allowed(name);
  // Repeated letters are left to obscenity, which keeps the double s of "ass" and the double g.
  assert.equal(rude('Cassandra'),false);assert.equal(rude('Niger'),false);assert.equal(rude('niiigger'),true);
});

test('names left refused on purpose',()=>{
  // The owner's call, 4 December 2026: where a name's main English sense is the slur or the word, it stays refused.
  // Dyke on its own: the slur. Kike: a Spanish nickname for Enrique, and an antisemitic slur in English.
  // Semen: a Ukrainian given name (Semyon), and the English word, letter for letter.
  for(const name of ['Dyke','Kike','Semen','dyke smith'])refusedAs(name,'rude');
  // The longer forms were always allowed.
  for(const name of ['Cummings','Wankel','Semenov','Semenya','Dickens','Dickinson'])allowed(name);
});

test('names that are a refused word, letter for letter, are freed only as whole words and never as the joke',()=>{
  // The owner's call, 4 December 2026: Dick, Cumming, Wanke, Raper and Van Dyke are mainly people's names.
  for(const name of ['Dick','dick','Dick Smith','Dick Van Dyke','Van Dyke','Vandyke','Cumming','Alan Cumming','Wanke','Raper','Mary Raper'])
    allowed(name);
  // Freed only where the whole word is the name, so the longer words and other spellings stay refused.
  for(const name of ['dickhead','Dickhead Smith','wanker','rapist','cum','d1ck','Dyke','Kike Van'])refusedAs(name,'rude');
  // And never beside a word that turns the name into the joke.
  for(const name of ['my dick','Big Dick','suck dick','Dick Sucker','your dick','tiny dick'])refusedAs(name,'rude');
  // A freed name does not free anything written beside it.
  for(const name of ['Dick fuck','Cumming shit','Raper cunt'])refusedAs(name,'rude');
  for(const word of wholeNames)assert.ok(fixture.some(name=>name.toLowerCase().split(/[\s-]+/).includes(word)),word+' is in the fixture');
});

test('every other rule: length, characters, digits, letters, links',()=>{
  const refused={
    long:['abcdefghijklmnopq','Kat Swint of Wellesley'],
    characters:['Kat😀','Kat!','a‮b','Kat_Swint','Kat#1','f*ck','sh!t'],
    digits:['Agent 00007','12345 Kat'],
    letter:['1234','...','- -'],
    link:['kat.com','x.io','bob@x','@kat','http://x','kat/swint','<b>Kat</b>','www.kat.org']
  };
  for(const [problem,names] of Object.entries(refused))for(const name of names)refusedAs(name,problem);
  for(const text of Object.values(nameAdvice))assert.ok(text.length<70&&!text.includes('...'),text);
  assert.equal(cleanName('  Kat   Swint  '),'Kat Swint');
  assert.equal(cleanName('é'),'é','composed, so the same name always reads the same');
  assert.deepEqual(checkName('   '),{name:'',problem:null},'an empty name is no name, not an error');
  assert.equal(cleanName(''),null);assert.equal(cleanName(42),null);
  assert.equal(cleanName('abcdefghijklmnop'),'abcdefghijklmnop','sixteen is allowed');
});

test('the page and the room share one module, which loads obscenity from the vendored file',async()=>{
  const read=p=>readFile(here+'/'+p,'utf8');
  const [names,protocol,roomSource,link,app,vendor,licence]=await Promise.all(['../dist/visitor-names.js','../dist/visitors-protocol.js',
    '../visitors-worker/src/room.js','../dist/visitors-link.js','../dist/app.js','../dist/vendor/obscenity.module.min.js','../dist/vendor/OBSCENITY-LICENSE.md'].map(read));
  assert.match(names,/from '\.\/vendor\/obscenity\.module\.min\.js';/);
  assert.match(vendor,/obscenity 0\.4\.6,/,'the version is pinned in the file');
  assert.match(licence,/MIT License[\s\S]*Joseph Liu/);
  assert.match(roomSource,/import \{cleanName\} from '\.\.\/\.\.\/dist\/visitor-names\.js';/,'the room imports the page’s own file, not a copy');
  assert.match(link,/import\('\.\/visitor-names\.js'\)/);
  assert.match(app,/import\('\.\/visitor-names\.js'\)/);
  for(const source of [protocol,link,app])assert.doesNotMatch(source,/^import[^;]*visitor-names/m,'the page loads the word list only when a name is in play');
  // The room relays exactly what the page would show.
  const {makeRoom}=await import('../visitors-worker/src/room.js');
  const Room=makeRoom(class{},{now:()=>1_800_000_000_000,later:()=>{}});
  const sockets=[];
  const room=new Room({storage:{kv:{get:()=>undefined,put:()=>{}}},getWebSockets:()=>sockets.filter(s=>s.readyState===1),acceptWebSocket:s=>sockets.push(s)},{});
  const socket=()=>({readyState:1,inbox:[],attachment:null,send(t){this.inbox.push(JSON.parse(t));},
    serializeAttachment(a){this.attachment=structuredClone(a);},deserializeAttachment(){return structuredClone(this.attachment);},close(){this.readyState=3;}});
  const listener=socket();room.join(listener,2);
  for(const name of [...fixture.slice(0,40),'fuck','b i t c h','phuck','Analise','Dick Van Dyke','kat.com','Kat😀']){
    const sender=socket();room.join(sender,2);
    assert.equal(readMessage(encodeName(name)).v,name,'the protocol passes the text through');
    room.webSocketMessage(sender,encodeName(name));
    const heard=listener.inbox.filter(m=>m.t==='nm'&&m.id===sender.attachment.id).at(-1);
    // A newcomer is unnamed until a name is accepted, so a refused one is not announced at all.
    assert.equal(heard?.v??null,cleanName(name),name);
    assert.equal(sender.readyState,1,'and a refused name does not cut the visitor off');
  }
});

test('the page loads the name rules only once a name is in play',async()=>{
  // A fresh copy of the link module, which has not loaded the rules yet.
  const {createVisitorLink,nameRulesLoaded}=await import('../dist/visitors-link.js?fresh');
  const sockets=[];
  const link=createVisitorLink({address:'wss://room.test/room',open:()=>{const s={readyState:1,send(){},close(){}};sockets.push(s);return s;},
    later:()=>0,cancel:()=>{}});
  link.setName('');link.setEnabled(true);
  const hear=message=>sockets[0].onmessage({data:JSON.stringify(message)});
  hear({t:'hi',id:'me',n:2,ms:500,others:[],v:2,names:[]});
  hear({t:'nm',id:'other',v:null});
  assert.equal(nameRulesLoaded(),false,'no name anywhere: the word list is never fetched');
  hear({t:'nm',id:'other',v:'Kat'});
  assert.equal(link.known.get('other').name,null,'a name waits for the rules');
  await new Promise(resolve=>setTimeout(resolve,50));
  assert.equal(nameRulesLoaded(),true);
  assert.equal(link.known.get('other').name,'Kat','and is shown once they have loaded');
  hear({t:'nm',id:'other',v:'fuck'});
  assert.equal(link.known.get('other').name,null,'a refused name shows as no name');
  link.dispose();
});
