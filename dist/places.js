export const places = [
  {
    id: 'galen-stone-tower',
    pitch: -.32,
    number: 1,
    name: 'Galen Stone Tower',
    category: 'Bell tower',
    icon: 'tower',
    description: 'A carillon was installed above Green Hall in 1931. Today members of the student Guild of Carillonneurs play its 32 bells.',
    arrival: 'On the walk overlooking Green Hall.',
    source: 'https://magazine.wellesley.edu/issues/fall-2025/105-115-objects-of-interest'
  },
  {
    id: 'lake-waban',
    pitch: .025,
    number: 2,
    name: 'Lake Waban',
    category: 'Lakeshore',
    icon: 'waves',
    description: 'Wooded paths trace the college shore of Lake Waban. From the water’s edge, look back toward the halls on the hillside.',
    arrival: 'On the college shore of Lake Waban.',
    source: 'https://www.wellesley.edu/visiting-campus'
  },
  {
    id: 'tower-court',
    pitch: -.16,
    number: 3,
    name: 'Tower Court',
    category: 'Residence hall',
    icon: 'castle',
    description: 'Tower Court opened as a residence hall in 1915. Its Gothic courtyard overlooks Lake Waban.',
    arrival: 'Beside Tower Court, above Severance Green.',
    source: 'https://magazine.wellesley.edu/issues/summer-2023/tower-court-rises'
  },
  {
    id: 'davis-museum',
    pitch: -.12,
    number: 4,
    name: 'Davis Museum',
    category: 'Art museum',
    icon: 'museum',
    description: 'Architect Rafael Moneo designed the Davis as a treasury for art. A bridge joins its red-brick galleries to the Jewett Arts Center.',
    arrival: 'At the Davis Museum, beside the arts plaza.',
    source: 'https://www.wellesley.edu/davismuseum/about/building'
  },
  {
    id: 'houghton-chapel',
    pitch: -.19,
    number: 5,
    name: 'Houghton Chapel',
    category: 'Chapel',
    icon: 'chapel',
    description: 'The College dedicated Houghton Memorial Chapel in June 1899. Generations of Wellesley students gathered here for commencement.',
    arrival: 'Outside Houghton Memorial Chapel.',
    source: 'https://archives.wellesley.edu/repositories/2/resources/204'
  },
  {
    id: 'science-center',
    pitch: -.06,
    number: 6,
    name: 'Science Center',
    category: 'Science & gardens',
    icon: 'leaf',
    description: 'The Science Center is built into Observatory Hill. Nearby, Whitin Observatory houses telescopes and the curved Global Flora conservatory shelters the botanic gardens’ collections.',
    arrival: 'At the Science Center on Observatory Hill.',
    source: 'https://www.wellesley.edu/w100/science-center'
  },
  {
    id: 'hazard-quadrangle',
    pitch: -.13,
    number: 7,
    name: 'Hazard Quadrangle',
    category: 'Residence halls',
    icon: 'castle',
    description: 'Beebe, Cazenove, Pomeroy and Shafer enclose the quadrangle named for Wellesley president Caroline Hazard. Round turrets mark the corners of the brick and stone pavilions.',
    arrival: 'On the walk inside Hazard Quadrangle.',
    source: 'https://www.wellesley.edu/life-at-wellesley/housing'
  },
  {
    id: 'campus-center',
    pitch: -.15,
    number: 8,
    name: 'Lulu Chow Wang Campus Center',
    category: 'Campus center',
    icon: 'pin',
    description: 'The Lulu opened in 2005 at the edge of Alumnae Valley. Above its terraces, slate-clad wings project past long walls of glass. Inside, a wood stair winds around a glass air shaft.',
    arrival: 'On the Alumnae Valley path facing the Lulu.',
    source: 'https://www.wellesley.edu/w100/lulu'
  }
];

// Short links open the featured room immediately and keep the usual way back outside.
export const featuredRooms={
  'butler-wet-bay':['butler-boathouse', 'butler-boathouse-shell-bay'],
  'beebe-double':['beebe-hall', 'beebe-hall-string-light-double'],
  'beebe-double-prints':['beebe-hall', 'beebe-hall-string-light-double', 'prints'],
  'beebe-pipes':['beebe-hall', 'beebe-hall-pipe-bedroom'],
  'beebe-eaves':['beebe-hall', 'beebe-hall-eaves-bedroom'],
  'beebe-common':['beebe-hall', 'beebe-hall-piano-common-room'],
  'beebe-corridor':['beebe-hall', 'beebe-hall-checkered-corridor'],
  'tower-common-room':['tower-court', 'tower-court-great-hall-claret'],
  'tower-dining':['tower-court', 'tower-court-dining-room'],
  'whitin-corridor':['whitin-observatory', 'whitin-observatory-glass-corridor'],
  'whitin-seminar':['whitin-observatory', 'whitin-observatory-seminar-library'],
  'founders-entry-window':['founders-hall', 'founders-hall-entry-window'],
  'founders-classroom':['founders-hall', 'founders-hall-arched-classroom'],
  'el-table':['founders-hall','founders-hall-el-table'],
  'great-hall':['tower-court','tower-court-great-hall'],
  'lulu-dining':['campus-center','campus-center-dining-seating'],
  'whitin-telescope':['whitin-observatory','whitin-observatory-fitz-clark-dome'],
  'global-flora':['global-flora','global-flora-wet'],
  'princess-suite':['tower-court','tower-court-princess-suite'],
  'beebe-bedroom':['beebe-hall','beebe-hall-bedroom-and-hall'],
  'beebe-hallway':['beebe-hall','beebe-hall-bedroom-and-hall','hallway'],
  'faroll-focus':['science-center','science-center-focus'],
  'science-lounge':['science-center','science-center-study-lounge'],
  'tze-parlor':['tau-zeta-epsilon','tau-zeta-epsilon-visitor-parlor'],
  'tze-stage':['tau-zeta-epsilon','tau-zeta-epsilon-visitor-parlor','stage'],
  'tze-dining':['tau-zeta-epsilon','tau-zeta-epsilon-house-dining-room'],
  'tze-kitchen':['tau-zeta-epsilon','tau-zeta-epsilon-house-kitchen'],
  'tze-storage':['tau-zeta-epsilon','tau-zeta-epsilon-house-storage']
};
