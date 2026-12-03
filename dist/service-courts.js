// Exterior paving traced approximately from the 2025 orthophoto and ground views.
// Keep the shared French House drive and the two separate plant approaches local.
export const carriageCourt=[[662.9,541.2],[669.3,537.6],[683.8,538.7],[687,538.4],
  [688,548.6],[695,557],[692,560.3],[683,554.6],[674.8,555],[670.7,549.2]];
export const plantNorthApron=[[-236.7,-106.8],[-228.7,-102.2],[-221,-99],[-216,-113.4],
  [-227,-119.2],[-237,-121],[-242,-111]];
export const plantWestApron=[[-274.9,-86.8],[-253.4,-75.3],[-250.3,-81.3],[-234.1,-72.7],
  [-236.8,-66],[-245,-68],[-251,-68],[-278.8,-81.9]];
export const serviceCourts=[carriageCourt,plantNorthApron,plantWestApron].map(poly=>({poly}));
