// The lake bed, in one place. The terrain carves it into the ground a swimmer stands on and the
// 2D map reads it for depth, so a measured bed replaces this function and nothing else.
//
// Today it is a model, not a depth survey: 0.30 m deep at the mapped shoreline, falling 0.14 m
// for each metre from shore until it levels off 15 m out.
//   lake           {body, surface}: the mapped water body and its surface elevation in metres
//   x, z           the point in map metres (unused by the model; a survey would look it up)
//   shoreDistance  metres to the nearest mapped shoreline
export function lakeBedHeight(lake,x,z,shoreDistance){
  return lake.surface-.30-Math.min(shoreDistance,15)*.14;
}
