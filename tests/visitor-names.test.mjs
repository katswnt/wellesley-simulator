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
import {checkName,cleanName,nameAdvice,rude,spelledOut,realNames} from '../dist/visitor-names.js';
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
  // Refused by obscenity, and the owner accepts it.
  for(const name of ['Dick Van Dyke','Dyke'])refusedAs(name,'rude');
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
  // Dick, Dick Van Dyke, Dyke, Vandyke: obscenity's choice, accepted by the owner.
  // Kike: a Spanish nickname for Enrique, and an antisemitic slur in English.
  // Semen: a Ukrainian given name (Semyon), and the English word, letter for letter.
  // Cumming, Wanke, Raper: surnames that read as the sexual word or a near spelling of it.
  // The longer forms are allowed: Cummings, Wankel, Semenov, Semenya.
  for(const name of ['Dick','Dick Van Dyke','Dyke','Vandyke','Kike','Semen','Cumming','Wanke','Raper'])refusedAs(name,'rude');
  for(const name of ['Cummings','Wankel','Semenov','Semenya','Dickens','Dickinson'])allowed(name);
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
