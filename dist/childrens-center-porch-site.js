// Estimated outer porch supports; the center remains open.
export const childrensCenterPorchPiers=[528.65,535.65].map(x=>({
 name:'Children’s Center porch post',
 poly:[[x-.22,-201.58],[x+.22,-201.58],[x+.22,-201.22],[x-.22,-201.22]]
}));
export const childrensCenterRails=[529.43,535.27].map(x=>({name:'Children’s Center stair rail',poly:[[x-.06,-204.15],[x+.06,-204.15],[x+.06,-201.40],[x-.06,-201.40]]}));
export const childrensCenterTreeClearance=(x,z,margin=0)=>x>=529.35-margin&&x<=535.35+margin&&z>=-204.50-margin&&z<=-201.40+margin;
export function childrensCenterPierBarrier(x,z,margin=0){
 return [...childrensCenterPorchPiers,...childrensCenterRails].some(({poly})=>x>=poly[0][0]-margin&&x<=poly[1][0]+margin&&z>=poly[0][1]-margin&&z<=poly[2][1]+margin);
}
