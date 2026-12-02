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
export const legColours=[
  ['#39404d','Slate'],['#1f2a44','Navy'],['#2b2b2b','Black'],['#6b5a45','Khaki brown'],
  ['#c9b79a','Sand'],['#4a6a8a','Denim'],['#3f5a45','Moss'],['#7a2e2a','Brick']
];
export const shoeColours=[
  ['#4a3327','Brown'],['#1e1e22','Black'],['#f1ede4','White'],['#8a6a45','Tan'],
  ['#0f3d8c','Wellesley blue'],['#a64a31','Rust'],['#6f7a80','Grey'],['#2f5d46','Spruce']
];
export const bagColours=[
  ['#b78d4c','Canvas'],['#3a3f4a','Charcoal'],['#0f3d8c','Wellesley blue'],['#7a2e2a','Brick'],
  ['#2f5d46','Spruce'],['#5b4a7a','Plum'],['#d9a441','Goldenrod'],['#e9e2cf','Oatmeal']
];
// The choices that change the figure's shape, with the first of each as the default.
export const builds=[['feminine','Feminine'],['masculine','Masculine']];
export const seasons=[['cold','Cold weather'],['warm','Warm weather']];
export const hairStyles=[['bob','Bob'],['short','Short'],['long','Long'],['bun','Low bun']];
const shapes={build:builds,season:seasons,hairStyle:hairStyles};
export const colourKeys=['coat','hat','hair','skin','legs','shoes','bag'];
export const defaultOutfit=Object.freeze({build:'feminine',season:'cold',hairStyle:'bob',
  coat:coatColours[0][0],hat:hatColours[0][0],hair:hairColours[0][0],skin:skinTones[3][0],
  legs:legColours[0][0],shoes:shoeColours[0][0],bag:bagColours[0][0],pack:true});

const hex=/^#[0-9a-f]{6}$/;
// Unknown keys are dropped and anything malformed falls back to the value in base.
export function cleanOutfit(value,base=defaultOutfit){
  const outfit={...base};
  if(!value||typeof value!=='object')return outfit;
  // Every colour is the wearer's to choose, skin included; the palettes are only suggestions.
  for(const key of colourKeys){
    const colour=typeof value[key]==='string'?value[key].toLowerCase():'';
    if(hex.test(colour))outfit[key]=colour;
  }
  for(const [key,options] of Object.entries(shapes))if(options.some(([id])=>id===value[key]))outfit[key]=value[key];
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
