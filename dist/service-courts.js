// Exterior paving traced approximately from the 2025 orthophoto and ground views.
// Keep the shared French House drive and the two separate plant approaches local.
export const carriageCourt=[[662.9,541.2],[669.3,537.6],[683.8,538.7],[687,538.4],
  [688,548.6],[695,557],[692,560.3],[683,554.6],[674.8,555],[670.7,549.2]];
export const plantNorthApron=[[-236.7,-106.8],[-228.7,-102.2],[-221,-99],[-216,-113.4],
  [-227,-119.2],[-237,-121],[-242,-111]];
export const plantWestApron=[[-274.9,-86.8],[-253.4,-75.3],[-250.3,-81.3],[-234.1,-72.7],
  [-236.8,-66],[-245,-68],[-251,-68],[-278.8,-81.9]];
// Cedar's assessor image shows pavement at the screened porch steps; the
// 2012 street view shows its drive and forecourt. Outer boundary is estimated.
export const cedarForecourt=[[628,282],[632,276],[639.5,278.2],[641.5,280.5],
  [641,283.6],[637,286.8],[635.7,285.1],[631.6,288.3]];
// Short estimated apron at the separately photographed gabled entrance;
// its outer edge overlaps the existing mapped drive, not a new portal.
export const cedarGabledApron=[[623.43,297.84],[628.91,293.48],[625.20,288.83],[619.72,293.19]];
export const serviceCourts=[carriageCourt,plantNorthApron,plantWestApron,cedarForecourt,cedarGabledApron].map(poly=>({poly}));
