// Room identities and features are transcribed from College records and credited reference photographs.
// Geometry is illustrative. Historical LTS records are individually identified in the catalogue.
const lts = "https://www1.wellesley.edu/lts/techsupport/classtech/instructions";
const schedule = "https://webapps.wellesley.edu/class_schedule/classes.php?";
const artDepartment = "https://www.wellesley.edu/academics/department/art";
const artPreview = "https://www1.wellesley.edu/sites/default/files/assets/departments/art/files/arts_online_course_preview_2.pdf";
const fallArtPreview = "https://www1.wellesley.edu/sites/default/files/assets/departments/art/files/fall22_course_prvw_print_-_040422.pdf";
const scienceClassrooms = "https://cs.wellesley.edu/~cs240/f20/sci-l037-access-map.pdf";
const astroRecord = "https://cs.wellesley.edu/~cs/facultyInfo.html";
const flexMedia = "https://www1.wellesley.edu/art/resources/flexmedia/node/155321";
const jewettInstallation = "https://sites.google.com/wellesley.edu/art-dept-exhibitions/exhibitions/a-question-of-imagination-and-taste/a-question-of-imagination-and-taste-exhibition-photography";
const davisBuilding = "https://www.wellesley.edu/davismuseum/about/building";
const davisArchitect = "https://rafaelmoneo.com/en/projects/davis-museum-wellesley-college-2/";
const wangRecord = "https://msmearch.com/wp-content/uploads/2006/07/2006-July-Architectural-Record.pdf";
const wangPhotographs = "https://larryspeck.com/photography/wellesley-college-wang-campus-center/";
const wangProject = "https://www.archdaily.com/128921/lulu-chow-wang-campus-center-and-davis-garage-mack-scogin-merrill-elam-architects";
const whitin = "https://www.wellesley.edu/whitin-observatory";
const fitzClark = "https://www1.wellesley.edu/astronomy/whitin/fitzclark";
const alvanClark = "https://www1.wellesley.edu/astronomy/whitin/alvanclark";
const whitinHistory = "https://upload.wikimedia.org/wikipedia/commons/7/73/Biographical_Cyclopaedia_of_American_Women%2C_v.3_%28IA_biographicalcycl0003unse%29.pdf#page=323";
const basis = {
  "lts": "College LTS equipment record. Room layout is illustrative. Fittings and listed capacity may predate renovations.",
  "current": "A published teaching or event reference identifies this room. Layout and furnishings are illustrative.",
  "indexed": "Room name from an indexed College listing. The original page requires the campus network. Layout and furnishings are illustrative.",
  "confirmed": "College room name corroborated by its published equipment record. Historical fittings and capacity may have changed. Layout is illustrative.",
  "arts2022": "The Art Department names this location in its 2022 teaching guide. Layout is illustrative.",
  "facility": "The College describes this teaching facility and its equipment. Layout is illustrative.",
  "photo": "Furnishings informed by a published photograph. Dimensions and placement are illustrative.",
  "index": "Room listed in the College LTS index. Layout and furnishings are illustrative."
};

export const academicRooms = [];

function building(buildingId, buildingName, records) {
  for (const [key, name, kind, features, source, basisKey, extra] of records) {
    academicRooms.push({id:buildingId+"-"+key, buildingId, buildingName, name, kind, features, source, basis:basis[basisKey], ...extra});
  }
}

building("clapp-library", "Clapp Library", [
  ["special-collections", "Special Collections · Rare Books", "photo-interior",
    ["Rare books and manuscripts", "Browning door and brass letter slot", "Moveable study tables", "Wood bookcases", "Blue chairs"],
    "https://library.wellesley.edu/special-collections/", "photo", {
      preferredEntry:true,dimensions:{width:10.6,depth:10.8,height:3.38},entryPose:{x:0,z:4.22,yaw:0,pitch:-.15},
      views:{manuscript:{x:-.69,z:1.16,yaw:Math.PI/2,pitch:-.75},botanical:{x:.69,z:.62,yaw:-Math.PI/2,pitch:-.75},
        blake:{x:-.69,z:-1.31,yaw:Math.PI/2,pitch:-.75},letters:{x:0,z:-3.41,yaw:0,pitch:-.28}},
      description:"Special Collections occupies the fourth floor of Clapp Library. Look down at three open books, then follow the aisle to the door from 50 Wimpole Street in London. Robert Browning’s letters to Elizabeth Barrett passed through its brass slot. In-person research and classes are by appointment.",
      geometryBasis:"Fourth floor · Illustrative room and route",
      basis:"A College class photograph guides the bookcases, woodwork and blue chairs. Wellesley’s renovation account describes a larger, flexible space. This visit brings the door display inside. The room size, route, displays and object positions are illustrative. The pages are original studies inspired by works in the collection.",
      sourceLabel:"Special Collections and holdings",photoPage:"https://www.wellesley.edu/about-us/offices-departments/library-technology-services",
      sources:["https://magazine.wellesley.edu/issues/summer-2026/reimagined","https://lts.wellesley.edu/2025/08/26/clapp-library/",
        "https://blogs.wellesley.edu/rare/2013/02/14/happy-valentines-day-from-special-collections/"]
    }],
  ["131", "Library Computing Classroom", "classroom", ["Projection screen"], lts + "/lib131", "lts"],
  ["148", "Clapp Library 148 Classroom/Seminar Room", "seminar", ["Projection screen"], lts + "/lib148", "lts", {capacity:16}],
  ["209", "Clapp Library 209 LTS Conference Room", "seminar", ["Projection screen"], lts + "/LIB209", "lts", {capacity:15}],
  ["237", "Clapp Library 237 Sanger Room", "seminar", [], lts + "/libsanger", "lts", {capacity:12}],
  ["258", "Clapp Library 258 Seminar/Conference Room", "seminar", ["Projection screen"], lts + "/LIB258", "lts", {capacity:10}],
  ["346", "Clapp Library 346 Classroom Seminar Room", "seminar", ["Projection screen"], lts + "/lib346", "lts", {capacity:16}],
  ["379", "Clapp Library 379 Seminar Room", "seminar", [], schedule + "subject=writ&template=top3", "indexed"],
  ["book-arts", "Book Arts Lab", "studio", ["Letterpress printing presses", "Wooden type cabinets", "Worktables", "Red chairs"], "https://library.wellesley.edu/book-arts/", "photo", {photoPage:"https://library.wellesley.edu/book-arts/"}],
  ["lecture-room", "Library Lecture Room", "lecture", ["Projection screen"], lts + "/liblecture", "lts"],
]);

building("collins-cinema", "Collins Cinema", [
  ["screening-room", "Collins Cinema", "lecture", ["Tiered cinema seating", "Ochre wood seat backs and gray cushions", "Burgundy carpet", "Projection screen", "Two 35 mm film projectors"], artDepartment, "photo", {
    capacity:175,photoPage:"https://www.wellesley.edu/academics/program/cinema-media-studies",recordSource:lts+"/Collins",
    sources:["https://blogs.wellesley.edu/cams225-sp22/2022/05/06/sites-and-screening-technologies-of-wellesley-college/"],
    basis:"College photographs guide the wood-backed seats, gray cushions, carpet and screen surround. A 2022 course article shows the side landing rail. The College lists 175 seats. Row positions and room dimensions are illustrative."
  }],
]);

building("davis-museum", "Davis Museum", [
  ["212", "Davis Museum 212 Seminar Room", "seminar", ["Projection screen"], lts + "/DVM212", "confirmed", {capacity:20, listingSource:schedule + "subject=writ&template=top3"}],
  ["upper-gallery", "Davis Museum Upper Gallery", "gallery", ["North-facing roof lights", "Parapet and light wells"], davisBuilding, "photo", {
    dimensions:{width:17,depth:20,height:6.8},photoPage:davisArchitect,
    description:"North-facing roof lights illuminate the upper gallery. A parapet overlooks the ascent through the museum, and daylight reaches the lower galleries through light wells.",
    basis:"The museum describes the stair and daylight paths. The architect’s photographs inform the finishes, and the exterior survey locates five north lights. The room dimensions, stair arrangement and displays here are illustrative."
  }],
]);

building("founders-hall", "Founders Hall", [
  ["entry-window", "Founders Hall · main entry window", "photo-interior", ["Honey-colored ashlar", "Gothic tracery", "Open iron casement", "Leaded shield"], "https://www.wellesley.edu/giving/development-resources/thelamppost/livinglaboratory", "photo", {
    dimensions:{width:4.5,depth:4.5,height:4.3},entryPose:{x:.44,z:-.14,yaw:.30,pitch:.19},
    geometryBasis:"From a visitor photograph · dimensions estimated",basis:"The visitor photograph guides the visible finishes and fittings. Dimensions and areas outside the frame are estimated."
  }],
  ["arched-classroom", "Founders Hall · arched-window classroom", "photo-interior", ["Five arched casements", "Pale yellow walls", "Swivel chairs", "Oak coat rack"], "https://www.wellesley.edu/giving/development-resources/thelamppost/livinglaboratory", "photo", {
    dimensions:{width:8.4,depth:6.5,height:3.8},entryPose:{x:-1.85,z:.58,yaw:-.37,pitch:.12},
    geometryBasis:"From a visitor photograph · dimensions estimated",basis:"The visitor photograph guides the visible finishes and fittings. Dimensions and areas outside the frame are estimated."
  }],
  ["102", "Founders 102 Classroom", "classroom", ["Projection screen"], lts + "/FND102", "confirmed", {capacity:40, listingSource:schedule + "reverse=y&subject=hist&template=top3"}],
  ["120", "Founders 120 Lecture Hall", "lecture", ["Projection screen"], lts + "/FND120", "confirmed", {capacity:60, listingSource:schedule + "subject=amst&template=top4"}],
  ["121", "Founders 121 Classroom", "classroom", ["Projection screen"], lts + "/FND121", "confirmed", {capacity:40, listingSource:schedule + "subject=amst&template=top4"}],
  ["126", "Founders 126 Classroom", "classroom", ["Projection screen"], lts + "/FND126", "lts", {capacity:34}],
  ["128", "Founders 128 Classroom", "classroom", ["Projection screen"], lts + "/FND128", "confirmed", {capacity:30, listingSource:schedule + "subject=clcv%2Cgrk%2Clat&template=top5"}],
  ["207", "Founders 207 Classroom", "classroom", ["Projection screen"], lts + "/FND207", "confirmed", {capacity:40, listingSource:schedule + "subject=amst&template=top4"}],
  ["225", "Founders 225 Classroom", "classroom", ["Projection screen"], lts + "/FND225", "confirmed", {capacity:30, listingSource:schedule + "subject=writ&template=top3"}],
  ["227", "Founders 227 Seminar Room", "seminar", ["Conference table", "Projection screen"], lts + "/FND227", "confirmed", {capacity:16, listingSource:schedule + "subject=writ&template=top3"}],
  ["305", "Founders 305 Seminar Room", "seminar", ["Projection screen"], lts + "/FND305", "confirmed", {capacity:16, listingSource:schedule + "subject=clcv%2Cgrk%2Clat&template=top5"}],
  ["307", "Founders 307 Classroom", "classroom", ["Projection screen"], lts + "/FND307", "confirmed", {capacity:34, listingSource:schedule + "subject=clcv%2Cgrk%2Clat&template=top5"}],
  ["317", "Founders 317 Classroom", "classroom", ["Projection screen"], lts + "/FND317", "confirmed", {capacity:34, listingSource:schedule + "subject=hnur%2Csas&template=top3"}],
  ["319", "Founders 319 Classroom", "classroom", ["Projection screen"], lts + "/FND319", "confirmed", {capacity:34, listingSource:schedule + "subject=amst&template=top4"}],
  ["423", "Founders 423 Classroom", "classroom", ["Document camera", "Projection screen"], lts + "/FND423", "confirmed", {capacity:30, listingSource:schedule + "subject=rel&template=top3"}],
  ["el-table", "El Table", "cafe", ["Student-run café", "Sandwich counter", "Chalkboards", "Student murals", "Small café tables"], "https://www.wellesley.edu/w100/el-table", "photo", {
    dimensions:{width:9.1,depth:7.9,height:2.86},entryPose:{x:1.45,z:3.30,yaw:.82,pitch:-.02},
    photoPage:"https://www.wellesley.edu/life-at-wellesley/campus-dining",
    sources:["https://magazine.wellesley.edu/issues/winter-2024/come-to-the-table","https://www1.wellesley.edu/sites/default/files/assets/departments/environmentalscience/files/es300-2013-foodisnottrash.pdf#page=72"],
    description:"Students run this cooperative café on the lower level of Founders Hall, near Green Hall. Its name recalls the Elevator Table where students sold snacks in 1904.",
    basis:"College photographs guide the red sign, L-shaped counter, chalkboard posts, flag strings, café seating and milk-glass lights. Room dimensions and furniture placement are illustrative. The mural and chalk drawings are original interpretations."
  }],
]);

building("green-hall", "Green Hall", [
  ["126", "Green 126 Seminar Classroom", "seminar", [], schedule + "reverse=y&subject=hist&template=top3", "indexed"],
  ["130", "Green Hall 130 Classroom", "classroom", ["Projection screen"], lts + "/GRH130", "lts", {capacity:25}],
  ["235", "Newhouse 235", "classroom", [], lts + "/NCH235b", "lts"],
  ["236b", "Green 236B EALC Conference Room", "seminar", [], "https://www1.wellesley.edu/sites/default/files/assets/departments/deanstudents/articles/orientation_2016_program.pdf#page=9", "current", {listingSource:schedule + "subject=eall%2Cealc%2Cjpn&template=top4"}],
  ["245", "Newhouse 245", "classroom", [], lts + "/NCH245a", "lts"],
  ["330", "Green Hall 330 Classroom", "classroom", ["Projection screen"], lts + "/GRH330", "lts", {capacity:25}],
  ["338", "Green Hall 338 Classroom", "classroom", ["Projection screen"], lts + "/GRH338", "lts", {capacity:20}],
  ["428", "Green Hall 428 Classroom", "classroom", ["Projection screen"], lts + "/GRH428", "lts", {capacity:25}],
]);

building("jewett-arts-center", "Jewett Arts Center", [
  ["106", "Jewett Arts Center 106 Music Practice Room", "studio", ["Projection screen"], lts + "/JAC106", "lts", {capacity:16}],
  ["202", "Jewett Auditorium", "lecture", ["Document camera", "Projection screen"], lts + "/jacaud", "confirmed", {listingSource:schedule + "subject=mus&template=top4"}],
  ["209", "Jewett 209 Music Salon", "studio", ["Projection screen", "Audio equipment"], lts + "/jac209", "confirmed", {capacity:30, listingSource:schedule + "subject=mus&template=top4"}],
  ["218", "Jewett Arts Center 218 Music Salon", "studio", ["Projection screen"], lts + "/JAC218", "lts", {capacity:26}],
  ["244", "Jewett 244 Painting Art Studio", "studio", [], artPreview + "#page=14", "arts2022", {listingSource:schedule + "subject=arts&template=top4"}],
  ["247", "Jewett Arts Center 247 Digital Art Computer Studio", "lab", ["Computer workstations", "Dual monitors", "Graphics tablets", "Projection screen"], lts + "/JAC247", "confirmed", {recordSource:artDepartment, capacity:20, listingSource:schedule + "subject=arts&template=top4"}],
  ["350", "Jewett 350 Photography and Media Classroom", "studio", [], artPreview + "#page=4", "arts2022"],
  ["352", "Jewett 352 Classroom", "classroom", [], fallArtPreview + "#page=8", "arts2022"],
  ["372", "Jewett Arts Center 372 Classroom", "classroom", ["Projection screen"], lts + "/JAC372", "confirmed", {capacity:50, listingSource:schedule + "reverse=y&subject=hist&template=top3"}],
  ["450", "Jewett Arts Center 450 Classroom", "classroom", ["Document camera", "Projection screen"], lts + "/JAC450", "lts", {capacity:50}],
  ["452", "Jewett Arts Center 452 Seminar Room", "seminar", ["Projection screen"], lts + "/JAC452", "lts", {capacity:20}],
  ["454", "Jewett Arts Center 454 Seminar Room", "seminar", ["Projection screen"], lts + "/JAC454", "lts", {capacity:20}],
  ["457", "Jewett 457", "classroom", [], lts, "index"],
  ["art-gallery", "Jewett Art Gallery", "gallery", ["White exhibition walls", "Wood floor", "Freestanding plinths"], artDepartment, "photo", {
    dimensions:{width:10.5,depth:14,height:3.9},photoPage:jewettInstallation,
    description:"Wellesley’s teaching gallery hosts exhibitions by visiting artists and students. Open circulation around display plinths leaves room to study objects in the round.",
    basis:"The Art Department’s installation photographs document the wood floor, white walls and plinths. The dimensions, display positions and objects in this scene are illustrative."
  }],
  ["464", "Jewett 464 Media Arts Photography Classroom", "classroom", [], schedule + "subject=arts&template=top4", "indexed"],
  ["465", "Jewett 465 Photography Darkroom", "studio", ["Analog enlarger stations", "Tall divider panels", "Developing trays and wet island", "Amber safelights"], "https://www1.wellesley.edu/art/resources/darkroom/node/42360", "photo", {
    number:"465", photoPage:artDepartment, dimensions:{width:8.6,depth:7.4,height:3.45},
    entryPose:{x:-3.1,z:2.91,yaw:-.48,pitch:-.045},entryPitch:-.045,
    description:"Amber safelights illuminate the black enlargers and central wet island. Wellesley uses this Jewett studio to teach analog photography.",
    geometryBasis:"Art Department photographs · studio proportions estimated",
    basis:"The Art Department identifies the darkroom as JAC 465. Two College photographs show the enlarger bays, wet island, ceiling and clock. The room dimensions, entrance and equipment spacing are illustrative."
  }],
  ["sound-lab", "Jewett Sound Lab", "lab", [], lts + "/jacsoundlab", "lts"],
]);

building("pendleton-east", "Pendleton East", [
  ["125", "Pendleton East 125 Viewing Room", "classroom", [], lts + "/PNE125", "lts"],
  ["127", "Pendleton East 127 Case Method Room", "classroom", ["Document camera", "Projection screen"], lts + "/PNE127", "confirmed", {capacity:35, listingSource:schedule + "subject=anth&template=top5"}],
  ["129", "Pendleton East 129 Classroom", "classroom", ["Projection screen"], lts + "/PNE129", "lts", {capacity:30}],
  ["130", "Pendleton East 130 Classroom", "classroom", ["Projection screen"], lts + "/PNE130", "lts", {capacity:30}],
  ["139", "Pendleton East 139 Case Method Room", "classroom", ["Document camera", "Projection screen"], lts + "/PNE139", "confirmed", {capacity:36, listingSource:schedule + "subject=hnur%2Csas&template=top3"}],
  ["151", "Pendleton East 151 Seminar Room", "seminar", ["Projection screen"], lts + "/PNE151", "confirmed", {capacity:18, listingSource:schedule + "subject=amst&template=top4"}],
  ["239", "Pendleton East 239 Amphitheater Classroom", "lecture", ["Document camera", "Projection screen"], lts + "/PNE239", "lts", {capacity:78}],
  ["251", "Pendleton East 251 Seminar Room", "seminar", ["Document camera", "Projection screen"], lts + "/PNE251", "confirmed", {capacity:18, listingSource:schedule + "reverse=y&subject=hist&template=top3"}],
  ["327", "Pendleton East 327 Classroom", "classroom", [], "https://www1.wellesley.edu/sites/default/files/assets/departments/deanstudents/articles/orientation_2016_program.pdf#page=4", "current", {listingSource:schedule + "subject=amst&template=top4"}],
  ["339", "Pendleton East 339 Case Method Room", "classroom", ["Document camera", "Projection screen"], lts + "/PNE339", "confirmed", {capacity:36, listingSource:schedule + "subject=amst&template=top4"}],
  ["349", "Pendleton East 349 Seminar Room", "seminar", ["Document camera", "Projection screen"], lts + "/PNE349", "confirmed", {capacity:22, listingSource:schedule + "subject=amst&template=top4"}],
  ["351", "Pendleton East 351 Seminar Room", "seminar", ["Document camera", "Projection screen"], lts + "/PNE351", "lts", {capacity:14}],
  ["430", "Pendleton East 430 Seminar Room", "seminar", ["Projection screen"], lts + "/PNE430", "lts", {capacity:18}],
]);

building("pendleton-west", "Pendleton West", [
  ["101", "Pendleton West 101 Music Salon", "studio", [], "https://www1.wellesley.edu/events/spring2022", "current", {listingSource:schedule + "subject=mus&template=top4"}],
  ["102", "Pendleton West 102 2D/3D Studio Classroom", "studio", [], artPreview + "#page=5", "arts2022", {listingSource:schedule + "subject=arts&template=top4"}],
  ["106", "Pendleton West 106 Clay Studio Sculpture Art Classroom", "studio", [], artPreview + "#page=8", "arts2022", {listingSource:schedule + "subject=arts&template=top4"}],
  ["116", "Pendleton West 116", "classroom", ["Tables and chairs", "Document camera", "Projection screen"], lts + "/PNW116", "lts", {capacity:36}],
  ["117", "Pendleton West 117", "classroom", ["Tables and chairs", "Document camera", "Projection screen"], lts + "/PNW117", "lts", {capacity:40}],
  ["121", "Pendleton West 121", "classroom", ["Computer workstations", "Projection screen"], lts + "/PNW121", "lts", {capacity:19}],
  ["202", "Pendleton West 202 Drawing Studio Art Classroom", "studio", [], artPreview + "#page=3", "arts2022", {listingSource:schedule + "subject=arts&template=top4"}],
  ["208", "Pendleton West 208 Drawing Studio Art Classroom", "studio", [], fallArtPreview + "#page=5", "arts2022"],
  ["211", "Pendleton West 211 2D Studio Art Classroom", "studio", [], artPreview + "#page=10", "arts2022", {listingSource:schedule + "subject=arts&template=top4"}],
  ["212", "Pendleton West 212 Amphitheater Classroom", "lecture", ["Document camera", "Projection screen"], lts + "/PNW212", "lts", {capacity:105}],
  ["309", "Pendleton West 309 Flex Media Studio Art Classroom", "studio", ["Large shared worktable", "Mobile chairs", "Large-format printers", "Flat files", "Computer workstations"], flexMedia, "photo", {photoPage:flexMedia, listingSource:schedule + "subject=arts&template=top4"}],
  ["312", "Pendleton West 312 Dactyl Press Studio", "studio", ["Gray steel press with cross-braced trestles", "Black roller press", "Blue overhead extraction hoses", "Pale worktables", "Yellow-edged floor mats", "Tall divided windows"], artPreview + "#page=15", "photo", {
    photoPage:artPreview + "#page=15", recordSource:fallArtPreview + "#page=6", dimensions:{width:10.0,depth:9.4,height:3.68},
    entryPose:{x:.15,z:3.90,yaw:.085,pitch:-.005},
    description:"The Art Department teaches printmaking in Pendleton West 312. The studio photograph shows two different presses and overhead extraction hoses among shared worktables.",
    geometryBasis:"Furnishings from a 2022 studio photograph", basis:"A photograph labeled Dactyl Press Studio, PNW 312 in the Spring 2022 Art Department guide informs the presses, worktables, hood drops, windows and marked floor mats. The room dimensions, circulation and unpictured entrance wall are illustrative."
  }],
  ["rehearsal-hall", "Pendleton West Rehearsal Hall", "studio", ["White oak acoustic slats", "Suspended acoustic reflector", "Clerestory windows", "Black chairs", "Grand piano", "Flat wood floor"], "https://margueriterodgers.com/wp-content/uploads/2023/11/2017.11-Architectural-Record-Pendleton-West-Addition-and-Renovation-at-Wellesley-College-by-.pdf#page=4", "photo", {
    dimensions:{width:10.0,depth:14.1,height:10.67}, entryPitch:.22, geometryBasis:"Scaled from the published second-floor plan and section",
    photoPage:"https://archive.kierantimberlake.com/page/pendleton-west", sources:["https://www.architectmagazine.com/technology/detail/acoustical-wall-system-at-wellesley-colleges-pendleton-west_o/"],
    description:"Daylight enters above white oak walls in the ensemble rehearsal hall. A long white reflector hangs below the red ceiling, with a grand piano and movable black chairs on the flat floor.",
    basis:"The 2017 plan’s scale bar gives approximate clear floor dimensions of 10.0 by 14.1 metres. Architectural Record reports a 35-foot (10.67-metre) room height. The suspended reflector sits lower. Photographs guide the finishes and furnishings. The window subdivisions and furniture placement are illustrative."
  }],
]);

building("science-center", "Science Center", [
  ["study-lounge", "Science Center study lounge", "atrium", ["Blue modular seating", "Timber-framed interior glazing", "Exposed concrete", "Shared study tables"], "https://www.som.com/projects/wellesley-college-new-building-and-science-center-renovations/", "photo", {
    dimensions:{width:14.8,depth:16.8,height:7.45},entryPose:{x:-.39,z:6.64,yaw:.13,pitch:-.21},entryPitch:.025,
    photoPage:"https://www.som.com/projects/wellesley-college-new-building-and-science-center-renovations/",geometryBasis:"Science Center · study lounge reference",
    description:"Blue modular sofas and small white tables occupy a gray floor below two stories of timber-framed interior glazing. Exposed concrete posts, ducts and rows of pale lighting span the room. An upright red sculpture and a blue-and-orange counter mark the study area.",
    basis:"An independent interpretation of a Science Center lounge photographed on campus, with additional project photographs by SOM. The room’s dimensions, furniture arrangement and entry are illustrative."
  }],
  ["focus", "Faroll Focus · Science Center", "atrium", ["Preserved Sage Hall facade", "Blue roof trusses", "Concrete walkways", "Café seating"], "https://www.som.com/projects/wellesley-college-new-building-and-science-center-renovations/", "photo", {
    dimensions:{width:18.4,depth:48.77,height:19.5}, entryPose:{x:-3.94,z:4.24,yaw:-.36,pitch:-.48},entryPitch:-.19,
    photoPage:"https://www.som.com/projects/wellesley-college-new-building-and-science-center-renovations/",sources:["https://www.asce.org/publications-and-news/civil-engineering-source/civil-engineering-magazine/issues/magazine-issue/article/2023/07/saving-historic-wall-on-college-campus-showcases-ingenuity-teamwork/","https://www.wellesley.edu/news/science-made-visible-a-transformed-complex-beckons-the-wellesley-community-to-science-hill"],
    description:"The Faroll Focus joins the 1931 Sage Hall brick wall to the 1970s concrete L-Wing. Seven elevated walkways connect the wings. A glass wall closes the west end of the atrium. Walk down the stairs from the upper bridge to the café floor.",
    basis:"SOM’s renovation photographs and the engineers’ 160-foot atrium span and 64-foot height guide this model. The cross-section, stair arrangement, furniture positions and views beyond the glass are illustrative.",
    geometryBasis:"Faroll Focus · photographed atrium"
  }],
  ["e101", "Science E101 Computer Science Computer Classroom", "lab", ["Computer workstations", "Projection screen"], lts + "/SCIE101", "lts", {capacity:30}],
  ["e111", "Science E111 Classroom", "classroom", ["Projection screen"], lts + "/SCIE111", "lts", {capacity:35}],
  ["e211", "Science E211 Classroom", "classroom", ["Document camera", "Projection screen"], lts + "/SCIE211", "lts", {capacity:35}],
  ["e225", "Science E225 Physics Lab", "lab", [], schedule + "subject=phys&template=top5", "indexed"],
  ["e301", "Science E301 Biology Lab", "lab", ["Projection screen"], lts + "/SCIE301", "lts", {capacity:14}],
  ["h101", "Science H101 Lecture Hall", "lecture", [], "https://blogs.wellesley.edu/admission/wc102/my-10-favorite-things-ive-experienced-as-a-first-year-at-wellesley/", "current", {listingSource:schedule + "font_size=14&subject=ling%2Cclsc&template=top5"}],
  ["h105", "Science H105 Lecture Hall", "lecture", [], "https://www1.wellesley.edu/chemistry/facultystaff/elmore/elmore_lab", "current", {listingSource:schedule + "subject=phys&template=top5"}],
  ["h302", "Science H302 Active Learning Classroom", "classroom", [], "https://cs.wellesley.edu/~cs304flask/lectures/relational-algebra/activities.html", "current", {listingSource:schedule + "subject=neur&template=top3"}],
  ["h303", "Science H303 Classroom", "classroom", [], "https://sites.google.com/wellesley.edu/wellesley-flame-symposium/schedule", "current", {listingSource:schedule + "subject=phys&template=top5"}],
  ["h305", "Science H305 Classroom", "classroom", [], "https://sites.google.com/wellesley.edu/bazaar/workshops", "current", {listingSource:schedule + "font_size=14&subject=bioc&template=top5"}],
  ["h401", "Science H401 Classroom", "classroom", [], "https://cs.wellesley.edu/~cs251/f25/", "current", {listingSource:schedule + "subject=writ&template=top3"}],
  ["l031", "Science L031 Physical Sciences Active Learning Classroom", "classroom", [], scienceClassrooms, "current", {listingSource:schedule + "subject=phys&template=top5"}],
  ["l035", "Science L035 Classroom", "classroom", [], scienceClassrooms, "current", {listingSource:schedule + "subject=phys&template=top5"}],
  ["l037", "Science L037 CS Systems Lab", "lab", ["22 computer workstations", "Circuit prototyping trainers", "Digital logic demonstrations", "Projection and whiteboard"], "https://cs.wellesley.edu/~cs240/f25/about/", "photo", {
    dimensions:{width:7.3,depth:9.8,height:3.15},workstations:22,photoPage:"https://www.wellesley.edu/academics/department/computer-science",
    sources:[scienceClassrooms,"https://cs.wellesley.edu/~cs240/f26/lab/"],geometryBasis:"Department photograph · approximate room proportions",
    description:"CS 240 students use the lab to study computer systems. Wellesley lists 22 Linux/Windows workstations and equipment for prototyping circuits and digital logic.",
    basis:"The department photograph informs the benches, monitors, projection and blue circuit trainers. The rectangular proportions follow a 2020 College diagram. Absolute dimensions and workstation placement are illustrative."
  }],
  ["l043", "Science L043 Classroom", "classroom", [], scienceClassrooms, "current", {listingSource:schedule + "font_size=14&subject=bioc&template=top5"}],
  ["l047", "Science L047 Classroom", "classroom", [], scienceClassrooms, "current", {listingSource:schedule + "font_size=14&subject=bioc&template=top5"}],
  ["l140", "Science L140 Playable Media Lab", "lab", ["Computer workstations"], "https://cs.wellesley.edu/~cs365/Interpersonal.html", "current"],
  ["l180", "Science L180 Classroom", "classroom", [], "https://cs.wellesley.edu/~cs230x/", "current"],
  ["l210", "Science L210 Chemistry Teaching Lab", "lab", [], schedule + "subject=all&template=summer", "indexed"],
  ["l220", "Science L220 Classroom", "classroom", [], schedule + "subject=writ&template=top3", "indexed"],
  ["l240", "Science L240 Classroom", "classroom", [], schedule + "subject=phys&template=top5", "indexed"],
  ["l300", "Science L300 Chemistry Teaching Lab", "lab", [], schedule + "font_size=14&subject=bioc&template=top5", "indexed"],
  ["l318", "Science L318 Neuroscience/Biology Teaching Lab", "lab", [], schedule + "subject=neur&template=top3", "indexed"],
  ["n201", "Science N201 Wet Studio Teaching Lab", "lab", [], schedule + "font_size=14&subject=bioc&template=top5", "indexed"],
  ["n207", "Science N207 Classroom", "classroom", [], "https://cs.wellesley.edu/~cs240/f26/about/", "current", {listingSource:schedule + "subject=neur&template=top3"}],
  ["n220", "Science N220 Classroom", "classroom", [], schedule + "subject=phys&template=top5", "indexed"],
  ["n301", "Science N301 Neuroscience Teaching Lab", "lab", [], schedule + "subject=neur&template=top3", "indexed"],
  ["n321", "Science N321 Classroom", "classroom", [], "https://nerds.math.uconn.edu/nerds-24-0/", "current", {listingSource:schedule + "subject=neur&template=top3"}],
]);

building("campus-center", "Lulu Chow Wang Campus Center", [
  ["main-stair", "Main stair and glazed air shaft", "circulation", ["Timber stairs", "Open-topped glazed air shaft", "Upper overlook"], wangRecord + "#page=5", "photo", {
    dimensions:{width:12.4,depth:12.8,height:8.8}, photoPage:wangProject, sources:[wangRecord+"#page=3"],
    description:"The main stair wraps around a glazed air-intake shaft open to the sky. Climb the timber flights and follow the landing around the dark steel frame to the overlook.",
    basis:"Timothy Hursley’s architectural photographs and the published section establish the stair and shaft. This is an illustrative walkable segment. Stair rise, tread spacing and distances are approximate."
  }],
  ["tishman-commons", "Tishman Commons (105)", "commons", ["Double-height event space", "Four-story light scoop", "Divided north glazing", "Wood floor"], "https://www.wellesley.edu/events/community-craft-fair-2026", "photo", {
    number:"105",dimensions:{width:15.4,depth:22.6,height:17.8}, photoPage:wangRecord+"#page=4", sources:[wangRecord+"#page=3",wangPhotographs],
    description:"Tishman Commons opens onto the wooded slope through a wall of windows. A four-story light scoop rises over its double-height wood floor. An upper room projects into the space. The floor is shown clear between events.",
    basis:"Wellesley lists this event venue as room 105. The published plans, section and photographs guide the architecture. Floor dimensions, heights and the view through the glass are illustrative estimates."
  }],
  ["dining-seating", "Bae Pao Lu Chow Dining Room · window seating", "commons", ["Round walnut-toned tables", "Wood shell chairs with silver sled bases", "Maple-toned floor", "Winter canopy beyond the glass"], "https://www.wellesley.edu/life-at-wellesley/campus-dining", "photo", {
    dimensions:{width:12.8,depth:8.6,height:3.92},viewFov:47,portraitFov:59,entryPose:{x:.26,z:3.10,yaw:-.084,pitch:-.117},
    geometryBasis:"Dining seating area shown in the supplied winter photograph",
    description:"Round pedestal tables and bent-wood chairs overlook snow-lined tree limbs through a full-height window wall. Smaller square tables line the glazing.",
    basis:"The College identifies Bae Pao Lu Chow Dining Room in Lulu. The furnishings, window divisions and winter outlook follow the supplied seating-area photograph. Room dimensions, unseen walls, tree branches and furniture spacing are illustrative.",
    sources:["https://www.wellesley.edu/admission-aid/faqs",wangRecord]
  }],
  ["210", "Wang Campus Center 210", "classroom", [], lts, "index"],
  ["413", "Wang Campus Center 413", "classroom", [], lts, "index"],
]);

building("whitin-observatory", "Whitin Observatory", [
  ["glass-corridor", "Whitin Observatory · glass corridor", "photo-interior", ["Marble wall", "Full-height glazing", "Charcoal ceiling", "Polished concrete"], "https://www.designlabarch.com/whitin-observatory", "photo", {
    dimensions:{width:3.25,depth:13,height:3.6},entryPose:{x:-0.4,z:5.65,yaw:-0.045,pitch:0.02},
    geometryBasis:"From a visitor photograph · dimensions estimated",basis:"The visitor photograph guides the visible finishes and fittings. Dimensions and areas outside the frame are estimated."
  }],
  ["seminar-library", "Whitin Observatory · seminar room", "photo-interior", ["Terracotta walls", "Bookshelves", "Bentwood chairs", "Brick hearth"], "https://www.designlabarch.com/whitin-observatory", "photo", {
    dimensions:{width:6.8,depth:8.6,height:3.4},entryPose:{x:0,z:3.76,yaw:0,pitch:0.025},
    geometryBasis:"From a visitor photograph · dimensions estimated",basis:"The visitor photograph guides the visible finishes and fittings. Dimensions and areas outside the frame are estimated."
  }],
  ["114", "Whitin Observatory 114 Classroom", "classroom", [], astroRecord, "current", {listingSource:schedule + "subject=astr&template=top4"}],
  ["123", "Whitin Observatory 123 Seminar Room", "seminar", [], astroRecord, "current", {listingSource:schedule + "subject=astr&template=top4"}],
  ["fitz-clark-dome", "Fitz/Clark 12-inch Refractor Dome", "observatory", ["12-inch refractor", "Equatorial mount", "Circular dome"], fitzClark, "photo", {
    dimensions:{width:7.32,depth:7.32,height:6.03},photoPage:fitzClark,sources:[whitin,whitinHistory],
    description:"The 1852 telescope has a 12-inch objective and an f/16.5 focal ratio. Under the original Whitin dome, it serves introductory astronomy classes and public observing nights.",
    basis:"College photographs and optical specifications inform the telescope. A historical account gives the dome’s diameter as 24 feet. Heights, fittings and telescope orientation are illustrative."
  }],
  ["alvan-clark-dome", "Alvan Clark 6-inch Refractor Dome", "observatory", ["6-inch refractor", "Equatorial mount", "Circular dome"], alvanClark, "photo", {
    dimensions:{width:5.8,depth:5.8,height:5.04},photoPage:alvanClark,sources:[whitin],
    description:"George Clark built the 6-inch f/15 refractor in 1890. The telescope occupies a smaller dome beside the earlier observatory and is used during public observing nights.",
    basis:"College photographs and optical specifications inform the telescope and its mounting. The smaller room’s dimensions, fittings and telescope orientation are illustrative."
  }],
]);

export const roomCatalog = academicRooms;
