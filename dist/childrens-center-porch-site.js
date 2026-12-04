// Estimated outer porch supports; the center remains open.
export const childrensCenterPorchPiers=[528.65,535.65].map(x=>({
 name:'Children’s Center porch post',
 poly:[[x-.22,-198.52],[x+.22,-198.52],[x+.22,-198.16],[x-.22,-198.16]]
}));
export function childrensCenterPierBarrier(x,z,margin=0){
 return childrensCenterPorchPiers.some(({poly})=>x>=poly[0][0]-margin&&x<=poly[1][0]+margin&&z>=poly[0][1]-margin&&z<=poly[2][1]+margin);
}
