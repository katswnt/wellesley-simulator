// Crosswalk of both public LTS lists (38 + 40 building codes) to geo.buildings.
// Indices refer to the distributed map, not to a second copy of the footprint data.
// A "shared" record identifies one component of a combined simulator footprint.
// "Probable", "area-only" and "unresolved" records should not create visitor links.
const directory='https://www1.wellesley.edu/lts/techsupport/phones/abbrevs';
const collegeMap='https://www.wellesley.edu/campus-map';
const accessMap='https://wellesley-college.files.svdcdn.com/production/campus-map/Access_Map_05_22_2026.pdf#page=1';
const townMap='https://wellesleyma.gov/DocumentCenter/View/14107/Wellesley-College-Map';
const faculty='https://sites.google.com/wellesley.edu/faculty-housing/faculty-housing-facilities';
const massAddresses='https://www.mass.gov/info-details/massgis-data-master-address-data-basic-address-points';
const cottage='https://www.wellesley.edu/news/a-new-home-for-health-care-and-counseling';
const newHome='https://www.wcwonline.org/Research-Action-Annual-Report-2025/new-digs-for-wcw-s-next-chapter?lang=en';
const french='https://wellesleyma.gov/AgendaCenter/ViewFile/Minutes/_09012022-6158#page=5';
const landscape='https://www1.wellesley.edu/sites/default/files/assets/departments/facilities/files/1998_landscape_master_planpt1.pdf#page=149';

function record(code,name,footprint,options={}){
  const {status='mapped',sourceStatus='College campus map',sources=[collegeMap],aliases=[],note=''}=options;
  const footprints=footprint===null?[]:[footprint];
  return {code,name,aliases,footprints,status,sourceStatus,sources:[directory,...sources],note};
}
function attached(aliases,note=''){
  return {status:'shared',aliases,note};
}
function facultyHouse(){
  return {sourceStatus:'Town footprint map and College faculty housing guide',sources:[townMap,faculty],
    note:'Matched the named Town outline. The College identifies this building as faculty housing.'};
}

export const collegeBuildingIndex=[
  record('ACO','Acorns',58,{aliases:['Acorns House']}),
  record('ALH','Alumnae Hall',44,{aliases:['Diana Chapman Walsh Alumnae Hall']}),
  record('AMF','Athletic Maintenance Facility',null,{status:'unresolved',sourceStatus:'Historical College directory',
    sources:['https://wellesleyblue.com/facilities'],note:'The athletics facilities list describes the sports complex. A specific maintenance footprint remains unconfirmed.'}),
  record('BAT','Bates Hall',72,attached(['Bates'], 'East-side residence complex, including Freeman and McAfee.')),
  record('BEB','Beebe Hall',40),
  record('BIL','Billings',64,attached(['Billings Hall'],'Billings and Schneider have separate College polygons within the same simulator building.')),
  record('BOA','Boathouse',56,{aliases:['Butler Boathouse','Boat House']}),
  record('CPH','Campus Police Headquarters',38,{status:'shared',sourceStatus:'College office and campus map',
    sources:[accessMap,'https://www.wellesley.edu/about-us/offices-departments/police-public-safety'],note:'The College identifies its headquarters as part of Davis Parking Facility.'}),
  record('CAZ','Cazenove Hall',39),
  record('CED','Cedar Lodge',229,{sourceStatus:'College arrival guide and Town footprint map',
    sources:['https://www1.wellesley.edu/sites/default/files/assets/2024_arrival_planning_guide.pdf#page=5',townMap],note:'The Town plan labels Cedar Lodge separately from the Simpson buildings.'}),
  record('CER','Cervantes',81,{aliases:['Casa Cervantes']}),
  record('CHE','Cheever House',16,{sourceStatus:'Current Town hearing and state address point',sources:[accessMap,massAddresses,'https://www.wellesleyma.gov/AgendaCenter/ViewFile/Minutes/_01082026-8832#page=3'],
    note:'The state point for the published office address falls inside this footprint. The College reported that Development had replaced Wellesley Centers for Women here.'}),
  record('CSC','Child Study Center',79),
  record('CLA','Claflin Hall',51,attached(['Claflin'],'Shares the Tower Court complex footprint.')),
  record('COL','Collins Cinema',46,attached(['Collins'],'Cinema and museum share the mapped complex.')),
  record('CEO','Continuing Education Office',60,{aliases:['Continuing Education House','Phi Sigma House'],
    sources:[collegeMap,accessMap,'https://www.wellesleyma.gov/DocumentCenter/View/42758'],note:'The historical society house is separately mapped from neighboring Harambee, Slater and Zeta Alpha.'}),
  record('DAV','Davis Hall',66,attached(['Davis wing of Stone-Davis'])),
  record('DVM','Davis Museum',46,{aliases:['Davis Museum and Cultural Center']}),
  record('DPF','Davis Parking Facility',38,{aliases:['Davis Parking Garage']}),
  record('DCC','Day Care Center',80,{aliases:["Wellesley Community Children's Center"]}),
  record('DIS','Distribution Center',55),
  record('DOW','Dower House',70,{aliases:['Dower Hall'],sourceStatus:'College published map',sources:[accessMap,townMap]}),
  record('ELO','East Lodge',71,{sourceStatus:'Town footprint map and College faculty housing guide',sources:[townMap,faculty]}),
  record('FIS','Fiske House',78,facultyHouse()),
  record('FND','Founders Hall',49,attached(['Founders'])),
  record('FRE','Freeman Hall',72,attached(['Freeman'])),
  record('FHC','French House - Carriage',222,{aliases:['French House carriage house'],sourceStatus:'College compound outline and Town land-use hearing',
    sources:[collegeMap,townMap,french,massAddresses],note:'The College outline contains 96% of the smaller northwest building and all of the main house. The Town independently records the separate carriage house.'}),
  record('FHM','French House - Main',215,{aliases:['La Maison Française','French House'],sources:[collegeMap,french,massAddresses],
    note:'The state address point lands in the southeast building, the larger of the two buildings at the French House site.'}),
  record('GOL','Golf House',263,{aliases:['Nehoiden Golf House'],sourceStatus:'College landscape plan and current athletics reference',
    sources:['https://www1.wellesley.edu/sites/default/files/assets/departments/facilities/files/1998_landscape_master_planpt1.pdf#page=147','https://wellesleyblue.com/news/2025/8/28/blue-cross-country-set-to-host-annual-wellesley-invitational.aspx'],note:'The College labels the detached footprint in Figure 3A.1. College Athletics confirms its position on the sixth fairway near Service Road.'}),
  record('GRH','Green Hall',49,attached(['Green'])),
  record('GRS','Grounds',null,{status:'area-only',aliases:['Grounds Department'],sourceStatus:'Town footprint map and College landscape plan',sources:[townMap,landscape],
    note:'The site near the Nehoiden course is marked jointly with the Motor Pool. Individual shed assignments are undocumented.'}),
  record('HAL','Hallowell House',181,{...facultyHouse(),sources:[faculty,massAddresses,'http://wellesley.jfryan.net/PRCResidential.aspx?PropID=6063'],note:'The Town names Hallowell at 670 Washington Street. Town and state address points are inside this footprint.'}),
  record('HAR','Harambee House',62),
  record('HEM','Hemlock',72,{status:'shared',aliases:['Hemlock Apartments'],sourceStatus:'Historical College residence directory',sources:['https://www1.wellesley.edu/reslife/residencehalls/hemlock_hem_','https://thewellesleynews.com/wp-content/uploads/2015/05/Wellesley-News-4.15-1.pdf#page=6'],
    note:'Documented attached to the McAfee complex. The records describe historical housing.'}),
  record('HOM','Homestead',68,{status:'shared',sourceStatus:'College published map',sources:[accessMap,townMap],note:'Shares the Homestead/Instead map footprint.'}),
  record('HOR','Horton House',218,facultyHouse()),
  record('INS','Instead',68,{status:'shared',sourceStatus:'College published map',sources:[accessMap,townMap],note:'Shares the Homestead/Instead map footprint.'}),
  record('JAC','Jewett Art Center',47,{aliases:['Jewett Arts Center']}),
  record('KSC','Keohane Sports Center',53),
  record('LAK','Lake House',50),
  record('LIB','Library',57,{aliases:['Margaret Clapp Library','Clapp Library']}),
  record('LWC','Lulu Chow Wang Campus Center',43,{aliases:['Wang Campus Center']}),
  record('MFG','Margaret Ferguson Greenhouses',76,{status:'shared',aliases:['Global Flora Conservatory'],
    sources:[collegeMap,accessMap],note:'Greenhouse collection at Science Hill. The current site also includes the Durant Camellia Pavilion and Botanic Gardens Visitor Center.'}),
  record('MCA','McAfee Hall',72,attached(['McAfee'])),
  record('MPS','Motor Pool',null,{status:'area-only',sourceStatus:'Town footprint map and College landscape plan',sources:[townMap,landscape],
    note:'The College maps the Motor Pool and Grounds Department together near the golf course. Individual building assignments remain unknown.'}),
  record('MUN','Munger Hall',52),
  record('NEH','Nehoiden House',311,{aliases:['Investment Office'],sourceStatus:'College Investment Office, published map and College GIS',
    sources:['https://www.wellesley.edu/about-us/offices-departments/investment-office',accessMap,'https://www.arcgis.com/home/item.html?id=ad8e9ebc7f5c4344b897b40aeb47ef36'],
    note:'The state roofprint matches the College’s published Investment Office site. Its approach connects to the mapped golf-course track.'}),
  record('OBS','Observatory',73,{aliases:['Whitin Observatory'],sources:[collegeMap,'https://www.wellesley.edu/whitin-observatory']}),
  record('ORC','Orchard Apts',70,{status:'shared',aliases:['Orchard Apartments'],sourceStatus:'Historical housing account',sources:['https://thewellesleynews.com/wp-content/uploads/2015/05/Wellesley-News-4.15-1.pdf#page=6',accessMap],note:'Orchard was attached to Dower.'}),
  record('PNE','Pendleton Hall East',48,attached(['Pendleton East'])),
  record('PNW','Pendleton Hall West',48,attached(['Pendleton West'])),
  record('PHY','Physical Plant',45),
  record('POM','Pomeroy Hall',42),
  record('PRH',"President's House",282),
  record('RIG','Ridgeway Apts',159,{...facultyHouse(),aliases:['Ridgeway','Ridgeway Apartments']}),
  record('SCH','Schneider Center',64,attached(['Schneider'])),
  record('SCI','Science Center',75,{aliases:['Science Complex']}),
  record('SER','Service Building',54,{aliases:['Services Building','Maintenance Services']}),
  record('SEV','Severance Hall',51,attached(['Severance'])),
  record('SHA','Shafer Hall',41),
  record('SHK','Shakespeare',287,{aliases:['Shakespeare Society House']}),
  record('SHE','Shepard House',206,{...facultyHouse(),sources:[faculty,massAddresses,'http://wellesley.jfryan.net/PRCResidential.aspx?PropID=6063'],note:'The Town names Shepard at 668 Washington Street. Town and state address points are inside this footprint.'}),
  record('SIM','Simpson Hall',null,{status:'demolished',sourceStatus:'College 2025 project account',sources:[cottage,newHome],
    note:'The College demolished the former infirmary building and preserved neighboring Simpson Cottage.'}),
  record('SMW','Simpson West',null,{status:'unresolved',sourceStatus:'Historical College housing directory',sources:['https://www1.wellesley.edu/reslife/residencehalls/simpson_west_smw',accessMap],
    note:'The old housing page gives the Simpson West name. It does not establish that this was Cedar Lodge, Simpson Cottage or today’s health building.'}),
  record('SLA','Slater International Center',63),
  record('STC','Stone Center',77,{status:'shared',aliases:['Stone Center for Counseling Services'],sourceStatus:'College 2025 project account',sources:[collegeMap,cottage,newHome],
    note:'Historical name associated with Simpson Cottage. The modern counseling and health building and surviving cottage have distinct College polygons inside the combined simulator footprint.'}),
  record('STO','Stone Hall',66,attached(['Stone wing of Stone-Davis'])),
  record('TCE','Tower Court East',51,attached(['Tower East'])),
  record('TCW','Tower Court West',51,attached(['Tower West'])),
  record('TSB','Trade Shops Building',null,{status:'area-only',aliases:['Facilities & Trades Building'],sourceStatus:'College Athletics and project architect',sources:['https://wellesleyblue.com/sports/2024/5/27/directions.aspx','https://msmearch.com/type/academic/wellesley-college-lulu-chow-wang-campus-center-and-davis-garage'],
    note:'The architect documents the west-campus trades building. College directions identify the site west of the sports center. A separate named footprint remains unconfirmed.'}),
  record('TZE','Tau Zeta Epsilon',59,{aliases:['TZE House']}),
  record('WAB','Waban House',15,{sourceStatus:'College published map and state address point',sources:[accessMap,massAddresses,'https://www.wellesleyma.gov/DocumentCenter/View/42740'],note:'The address point for the house falls inside this main footprint. The adjacent smaller footprint is separate.'}),
  record('WEA','Weaver House',69,{aliases:['Admission Office','Oakwoods']}),
  record('WEB','Webber Cottage',285,{status:'probable',sourceStatus:'Town footprint map, July 2018',sources:[townMap],
    note:'The Town label sits next to the taller of two structures south of the President’s House. No separate College polygon or property record independently confirms which structure bears the name.'}),
  record('WCC','Wellesley College Club',67),
  record('WLO','West Lodge',295,facultyHouse()),
  record('WHH','Whitin House',74,{aliases:['Observatory House'],sourceStatus:'Town footprint map and College garden directions',sources:[townMap,'https://www.wellesley.edu/about-us/offices-departments/wellesley-college-botanic-gardens/visit/visitor-faqs','https://www.wellesleyma.gov/DocumentCenter/View/42756','https://www.wellesleyma.gov/Archive/ViewFile/Item/663'],
    note:'The Town issued a demolition permit for the house in July 2023. The spring 2025 aerial shows the cleared site beside the Observatory. The dated walk reconstructs the house.'}),
  record('ZAH','Zeta Alpha House',61,{aliases:['ZA House']})
];

// These current College names clarify the directory's historical Simpson entries.
export const simpsonBuildings=[
  {name:'Simpson Cottage',aliases:['Wellesley Centers for Women'],footprints:[77],status:'shared',
    sourceStatus:'College map and institutional annual report',sources:[collegeMap,accessMap,newHome],
    note:'The surviving cottage has its own College polygon and has housed Wellesley Centers for Women since 2025.'},
  {name:'Vivian A. Kao ’04 Health and Counseling Center',aliases:['Health Services and Counseling','Health and Counseling Center'],footprints:[77],status:'shared',
    sourceStatus:'College map and 2025 project account',sources:[collegeMap,accessMap,cottage],
    note:'The new building replaced Simpson Hall. The College maps its footprint separately from the cottage.'}
];
