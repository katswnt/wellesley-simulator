const buildingId='tau-zeta-epsilon',source='https://www.tauzetaepsilon.org/';
const parlor={
  id:'tau-zeta-epsilon-visitor-parlor',buildingId,name:'Parlor, stage and gallery',kind:'society-parlor',preferredEntry:true,source,sourceLabel:'Society website',
  sources:['https://archives.wellesley.edu/repositories/2/resources/72','https://paulette-griswold-e8nc.squarespace.com/blog/2016/6/13/thats-amore-a-wellesley-college-wedding-with-cheese'],
  description:'From the parlor’s tall timbered ceiling, string lights hang over leather seating, patterned rugs and a Steinway piano. A curtained stage sits below the diamond-pattern iron gallery. Visitors can step onto the stage. Characters with the in-game TZE affiliation can also climb the stair and look down from the gallery.',
  basis:'An alum’s photographs document the trusses, furnishings, curtains and gallery. The society describes its stage, Steinway, fireplace and four French doors. Proportions, the game stair and fleur-de-lis gate are illustrative.',
  geometryBasis:'Alum photographs of the parlor and stage · approximate dimensions',
  dimensions:{width:8.9,depth:14.7,height:5.9},entryPitch:.124,entryPose:{x:2.84,z:3.52,yaw:.135,pitch:.154},
  views:{stage:{x:.17,z:1.68,yaw:Math.PI-.045,pitch:.15}},
  features:['stage','Steinway piano','fireplace','four French doors','timber king-post trusses','curtained proscenium','upper gallery','leather sofas']
};
const studies=[
  ['dining-room','Dining room',[7.3,8.5,3.25],['dining tables','sideboard'],'Long timber tables and a serving sideboard illustrate a society dining room.'],
  ['kitchen','Industrial kitchen',[5.8,7.2,3.1],['commercial range','stainless worktable','double sink'],'A stainless worktable, double basin and range beneath an exhaust hood illustrate the house kitchen.'],
  ['storage','Storage room',[4.4,5.6,2.8],['shelving','folding tables','chairs'],'Shelving, boxes and folded tables illustrate a room used for storage.']
].map(([key,name,[width,depth,height],features,description])=>({
  id:'tau-zeta-epsilon-house-'+key,buildingId,name,kind:'society-parlor',source,sourceLabel:'Society website',features,description,
  basis:'An alum identifies this use in the house. The fittings, dimensions and arrangement are original illustrations.',
  geometryBasis:'Alum-described use · illustrative room study',dimensions:{width,depth,height},entryPitch:.03
}));
export const societyRooms=[parlor,...studies];
