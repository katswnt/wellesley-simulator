// What the explorer wears, kept as a small JSON object under its own storage key.
export const outfitKey='wellesley.explorer';
export const skinTones=[
  ['#f6dfcf','Very light'],['#eecbb0','Light'],['#e3b692','Light medium'],['#d3a078','Medium'],['#c08c63','Medium tan'],
  ['#a8744d','Tan'],['#8d5c3b','Brown'],['#70452c','Deep brown'],['#553222','Dark'],['#3b2219','Very dark']
];
export const coatColours=[
  ['#0f3d8c','Wellesley blue'],['#7a2e2a','Brick'],['#2f5d46','Spruce'],['#c9a227','Mustard'],
  ['#5b4a7a','Plum'],['#3a3f4a','Charcoal'],['#b5673c','Russet'],['#e9e2cf','Oatmeal']
];
export const hatColours=[
  ['#a64a31','Rust'],['#f1e9d2','Cream'],['#0f3d8c','Wellesley blue'],['#d9a441','Goldenrod'],
  ['#3f7f6b','Jade'],['#b7527a','Raspberry'],['#2d2f36','Soot'],['#7fb0d6','Lake blue']
];
export const hairColours=[
  ['#3a2a20','Dark brown'],['#15130f','Black'],['#6b4428','Brown'],['#a5673a','Auburn'],
  ['#caa25c','Blonde'],['#b9b6b0','Grey'],['#f2efe8','White'],['#8e3b2f','Red']
];
export const defaultOutfit=Object.freeze({coat:coatColours[0][0],hat:hatColours[0][0],hair:hairColours[0][0],skin:skinTones[3][0],pack:true});

const hex=/^#[0-9a-f]{6}$/;
// Unknown keys are dropped and anything malformed falls back to the value in base.
export function cleanOutfit(value,base=defaultOutfit){
  const outfit={...base};
  if(!value||typeof value!=='object')return outfit;
  for(const key of ['coat','hat','hair']){
    const colour=typeof value[key]==='string'?value[key].toLowerCase():'';
    if(hex.test(colour))outfit[key]=colour;
  }
  if(skinTones.some(([tone])=>tone===value.skin))outfit.skin=value.skin;
  if(typeof value.pack==='boolean')outfit.pack=value.pack;
  return outfit;
}
export function loadOutfit(){
  try{return cleanOutfit(JSON.parse(localStorage.getItem(outfitKey)));}catch{return {...defaultOutfit};}
}
export function saveOutfit(value,base){
  const outfit=cleanOutfit(value,base);
  try{localStorage.setItem(outfitKey,JSON.stringify(outfit));}catch{}
  return outfit;
}
