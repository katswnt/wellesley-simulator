export const museumMap='https://www1.wellesley.edu/sites/default/files/assets/departments/davismuseum/outdoor_sculpture_map_2025.pdf';
const gardenPoint='https://services1.arcgis.com/rYdMz5wrhDgWXPFk/arcgis/rest/services/WCBG_Map_26Oct2022_WFL1/FeatureServer/1/5';
const massGIS='https://tiles.arcgis.com/tiles/hGdibHYSPO59RG1h/arcgis/rest/services/Massachusetts_Aerial_Imagery_2025/MapServer';
const works=[
  ['upsurge','Upsurge','Clement Meadmore','1989','Painted aluminum','On the grassy approach between the Davis Parking Facility and Alumnae Hall.',-354.4,-219.4,[-361.5,-216.3]],
  ['milano','Milano','Beverly Pepper','1970','Weathering steel','Mounted on an exterior brick wall at the Davis Museum entrance.',-150.37,-41.65,[-145.2,-37.2]],
  ['long-spread','Long Spread','Michael Steiner','1973','Weathering steel','On the Davis Museum plaza.',-140.4,-42.9,[-135.1,-37.7]],
  ['shechinah-temptations','Shechinah Temptations','Jules Olitski','1976','Weathering steel','On the Academic Quad, beside the Jewett Arts Center.',-68.7,9.4,[-62.4,13.2]],
  ['mozart','Mozart','Kenneth D. Snelson','1982, fabricated 1997','Stainless steel','Along College Road near the Science Center.',139,37,[133.1,31.8]],
  ['vertical-highway-a8','Vertical Highway, A8','Bettina Pousttchi','2019','Steel crash barriers','Behind the Science Center.',283.4,-97.4,[290.2,-94.6]],
  ['wild-spot','Wild Spot','Nancy Holt','1979–80','Steel and native wildflowers','In the Botanic Gardens between the walking path and Route 135.',274.37,-285.68,[269.1,-282.6]],
  ['filigreed-steel-line','Untitled (Filigreed Steel Line for Wellesley College)','Robert Irwin','1980','Stainless steel','On the sloping ground between Clapp Library and Lake Waban.',-175.6,164,[-181.4,157.2]],
  ['woodland-garden','Woodland Garden','Michael Singer and Michael McKinnell','1990–92','Stone, stucco, bronze and plantings','Along the Lake Waban walking path beyond the athletic fields.',-469,366.5,[-474.4,363.4]],
];
// The published sculpture map is a campus diagram, not a point survey. Sites
// are registered to nearby buildings and adjusted to the indicated wall,
// forecourt, meadow or mapped path. The College GIS identifies Wild Spot
// explicitly. Upsurge is visible in the 2025 MassGIS image of its grass island.
export const campusSculptures=works.map(([id,name,artist,year,material,location,x,z,arrival],i)=>({
  id,name,artist,year,material,location,x,z,arrival,letter:String.fromCharCode(65+i),
  source:museumMap,representation:'Schematic interpretation',
  placement:id==='wild-spot'?'College-mapped site':id==='upsurge'?'Aerial-identified site':'Approximate site',
  siteSource:id==='wild-spot'?gardenPoint:id==='upsurge'?massGIS:museumMap,
}));
