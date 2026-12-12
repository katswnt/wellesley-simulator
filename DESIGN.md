# Design

What this simulator is, where its edges are, and how it should look and play. Every figure below comes from the repository at the time of writing, and the file that holds it is named beside it. Anything that could not be established from the repository is marked “to be confirmed by the owner”.

## Name

Wellesley College Simulator. The site name given to search engines is “Wellesley Simulator”, and the public address is `wellesleysimulator.katswint.com`. Whether the name itself should change is to be confirmed by the owner.

## Bounds

| | |
| --- | --- |
| Origin | longitude −71.3055°, latitude 42.2932° (WGS84), about 30 m from Galen Stone Tower |
| Axes | local metres, `x` east and `z` south |
| Play area | `x` −1,020 to 930 and `z` −510 to 1,200: 1,950 m east to west by 1,710 m north to south |
| Corners | about 42.2978° N to 42.2824° N and 71.3179° W to 71.2942° W, from the projection in [DATA-SOURCES.md](DATA-SOURCES.md) |
| Terrain | 131 × 115 elevation samples on a 15 m grid, USGS 3DEP |
| Contents | 406 mapped building footprints, 578 paths, 5,167 trees, and 11 water outlines including Lake Waban |

Source: `geo.origin`, `geo.bounds` and `geo.dem` in [dist/map-data.js](dist/map-data.js). Interiors are modelled but switched off in the public build by `interiorsOpen` in [dist/release.js](dist/release.js).

## Landmarks

The thirteen entries of `geo.landmarks`, in order. Positions are local metres.

| Landmark | id | x | z |
| --- | --- | ---: | ---: |
| Galen Stone Tower | `galen-stone-tower` | 16.6 | 26 |
| Green Hall | `green-hall` | 20 | 2 |
| Tower Court | `tower-court` | −266 | 55 |
| Lake Waban | `lake-waban` | −209 | 180 |
| Davis Museum | `davis-museum` | −150 | −55 |
| Houghton Chapel | `houghton-chapel` | 79 | 189 |
| Whitin Observatory | `whitin-observatory` | 244 | −191 |
| Clapp Library | `clapp-library` | −75 | 184 |
| Lulu Chow Wang Campus Center | `campus-center` | −277 | −144 |
| Severance Green | `severance-green` | −132 | 65 |
| Wellesley College Botanic Gardens | `botanic-gardens` | 206 | −262 |
| Science Center | `science-center` | 215 | −89 |
| Hazard Quadrangle | `hazard-quadrangle` | −184 | −287 |

Eight of them are the named starting points on the campus map ([dist/places.js](dist/places.js)): Galen Stone Tower, Lake Waban, Tower Court, Davis Museum, Houghton Chapel, Science Center, Hazard Quadrangle and the Lulu Chow Wang Campus Center.

### Buildings with hand-built exteriors

`node tools/exterior-checks.mjs` follows 72 College footprints and records which module draws each one. These are drawn, in whole or in part, by a module written for that building or group. Being on this list means the building has its own drawing code. It does not mean the exterior is finished: [ROADMAP.md](ROADMAP.md) holds the open work.

| Buildings | Module in `dist/` |
| --- | --- |
| Galen Stone Tower, Green Hall and Founders Hall | `tower.js`, `green-hall.js`, `founders-entry.js`, `green-drive-arches.js` |
| Tower Court, Claflin Hall and Severance Hall | `tower-court.js`, `tower-court-drive.js`, `tower-court-figure.js` |
| Hazard Quadrangle: Beebe, Cazenove, Pomeroy and Shafer Halls | `quad-exteriors.js`, `quad-court-bays.js`, `beebe-pavilion.js`, `beebe-quad-door.js` |
| Munger Hall; Bates, Freeman and McAfee Halls; Stone-Davis Hall; Lake House; Casa Cervantes; Dower House; Homestead and Instead; French House; Cedar Lodge | `residence-exteriors.js`, `munger-court.js` |
| French House carriage house | `french-carriage-exterior.js` |
| Clapp Library | `library-and-sculpture.js` |
| Davis Museum and Collins Cinema | `davis-museum.js`, `collins-terrace.js` |
| Jewett Arts Center | `jewett-arts.js` |
| Pendleton West | `pendleton-west.js` |
| Lulu Chow Wang Campus Center | `wang-campus-center.js` |
| Science Center and Global Flora | `science-exteriors.js`, `global-flora-exterior.js` |
| Whitin Observatory and Whitin House | `whitin-exterior.js`, `whitin-house.js` |
| Houghton Chapel steeple | `houghton-steeple.js` |
| Keohane Sports Center court | `keohane-court.js` |
| Butler Boathouse | `butler-exterior.js` |
| Shakespeare, Tau Zeta Epsilon and Zeta Alpha houses | `society-exteriors.js`, `zeta-alpha-exterior.js` |
| Kao Health and Counseling Center and Simpson Cottage | `kao-center-exterior.js`, `campus-house-exteriors.js` |
| Slater International Center; Weaver, Hallowell, Horton and Cheever Houses; West Lodge | `campus-house-exteriors.js`, `faculty-house-exteriors.js` |
| Ridgeway apartments and Shepard House | `faculty-east-exteriors.js` |
| President’s House, Services Building and the science modular buildings | `services-and-housing-exteriors.js` |
| Waban House | `waban-exterior.js` |
| Nehoiden Golf House porch | `golf-porch.js` |
| Weston Terrace faculty housing | `weston-terrace.js` |
| Acorns, Alumnae Hall, Billings Hall and Schneider Center, Campus Police, Child Study Center, Continuing Education, Davis Parking Facility, Distribution Center, Fiske House, Harambee House, Physical Plant, Wellesley College Club, Wellesley Community Children’s Center | `campus-public-facades.js` |

East Lodge, Nehoiden House, the rest of Pendleton Hall and ten unnamed outbuildings use the general wall builder in `campus-buildings.js` with their surveyed roofs. Footprints outside the College are drawn as plain town massing.

## Palette

**Site and interface** (`:root` in [dist/styles.css](dist/styles.css)).

| Role | Colour |
| --- | --- |
| Blue ink: text, accents, the shield and the footer bar | `#0f3d8c` |
| Dark blue | `#0c3172` |
| Cream paper: page and card background | `#f8f5e9` |
| Rule lines | `#cdc9b8` |
| Rust, used sparingly | `#a64a31` |

Typefaces: Baskervville for the wordmark and headings, DM Sans for labels and controls. Both ship with the site.

**Campus**, as named in the exterior modules.

| Material | Colours |
| --- | --- |
| Brick | tower `#986957`, Green Hall `#895b4c`, Founders entry `#985f4f`, society houses `#b87962`, Davis Museum `#bf8675` |
| Limestone and stone | Green Hall `#c5baaa`, tower `#c7bba7`, Tower Court `#ddd2bd`, Clapp Library `#e3d8c6` |
| Slate | Green Hall `#6b7276`, Tower Court `#737b83`, Hazard Quadrangle `#818a8b` |
| Copper | Tower Court `#7ca99d`, Hazard Quadrangle `#85a79b`, Houghton steeple `#4c605e` |

**Sky** (`palettes` in [dist/world.js](dist/world.js)): day `#6fabdc` over a `#dfe6d8` horizon, dusk `#7a70a6` over `#ffbd8c`, night `#151b3c` over `#4c537e`. The light leans warm at every hour: a gold sun and a warm bounce in the shade by day, peach haze at dusk, and indigo in place of slate blue at night.

## Art direction

The campus should look like Wellesley, measured and not invented.

- The ground is painted from the map data (lawn, woodland, paths, water) over measured terrain. No aerial photograph ships.
- Building roofs come from the 2021 USGS lidar survey. Façades follow the photographs and records listed in [DATA-SOURCES.md](DATA-SOURCES.md).
- Trees stand where the survey found them, and 115 carry their botanical names.
- The sky is the project’s own shader: a gradient from horizon to zenith, drifting cloud, a sun disc and stars at night. At dusk the cloud is gold towards the sun and mauve away from it. Distance fades into fog of the horizon colour.
- Light is one sun and one sky light. By default both follow the hour in Wellesley. Fixed day, dusk and night are available.
- After dusk the residence halls light their windows: six rooms in ten at half past eight in the evening, one in twenty at three in the morning. One room in five switches on and off as you watch. Only the residence halls do this. It adds one draw call for each window texture the halls use and one for their flat glass, five in all at present, after dusk and none by day ([dist/window-lights.js](dist/window-lights.js)).
- There is no post-processing pass.
- The interface is cream paper panels with the Baskervville wordmark and blue shield, DM Sans labels and blue ink. The first screen is a walking reel: the camera moves at walking pace along six campus walks behind a paper card. In play there is a Menu button at top left, a map card with the place name and clock at bottom right, and actions along the bottom.
- Directions are drawn on the ground, not floated in the air: a row of lantern-amber chevrons with a dark rim on the next 60 m of the walk, glowing a little brighter in a slow wave toward the destination (still for visitors who ask for less motion). The full route is a teal line on the minimap and campus map. The visitor always does the walking.
- The explorer is a rounded figure with a simple face and a backpack, who rides an upright bicycle with a basket. The visitor chooses a feminine or masculine build, cold-weather clothes (coat, scarf, bobble hat) or warm (T-shirt and shorts), a hair style, and any colour for skin, hair and each piece of clothing.

## Signature mechanic

Hoop rolling, the College's spring tradition: seniors race down Tupelo Lane rolling a wooden hoop with a stick, and the winner goes into Lake Waban.

- **Where.** The 258-metre game course follows Tupelo Lane past the Zeta Alpha and Tau Zeta Epsilon houses. The blue start ribbon and gold finish ribbon are gameplay estimates. [Tupelo Lane and Hooprolling sources](DATA-SOURCES.md#tupelo-lane-and-hooprolling)
- **How to start:** "Hoop rolling" on the first screen's card or in the in-game Menu sets the explorer down just short of the start. Enter, the on-screen prompt or the Hoop touch key takes a hoop and stick.
- **The skill:** the hoop wobbles on a turn, on a downhill, in the air and at a flat-out run, and settles on a steady straight roll. Past its limit it falls, and the explorer has to stand by it for 2.5 seconds to pick it up while the clock runs. Walking the whole lane is safe and slow; running in bursts is quickest.
- **The finish.** Time stops at the gold ribbon. Four classmates carry the winner to the lake. The winner, still in their chosen outfit, splashes down, surfaces and swims. The result card shows time, personal best and falls.

Races work in 3D and on the 2D map. The latter and reduced-motion visits go straight to the result. In 3D you can skip the celebration or watch it again. See [hoop activity](dist/hoop-activity.js) and [celebration](dist/hoop-celebration.js).

## Performance

The 11 December 2026 measurements use the 2 m terrain. `node tools/bench-scene.mjs --route` counts meshes in view on High. Add `--mobile` for the mobile profile. The counts include visible scene batches across the campus. See [SURVEY-REBUILD.md](SURVEY-REBUILD.md) for the earlier terrain comparison.

| View | High calls | High triangles | Mobile calls | Mobile triangles |
| --- | ---: | ---: | ---: | ---: |
| Galen Stone Tower (start) | 169 | 698,780 | 113 | 484,202 |
| Tower Court | 139 | 407,575 | 85 | 278,789 |
| Lake Waban | 141 | 224,819 | 89 | 162,817 |
| Davis Museum | 131 | 448,499 | 79 | 249,654 |
| Science Center | 144 | 435,380 | 92 | 278,880 |

The campus beds and ivy ([dist/campus-planting.js](dist/campus-planting.js)) are one mesh for each 160-metre square that has planting, 23 in all with 9,378 triangles, drawn only within the planting distance. They add at most two draw calls and 2,400 triangles to any view above (none at the Science Center, two and 2,368 at Galen Stone Tower).

The complete distribution contains 218 files and measures 5.23 MB with Brotli applied to text, including assets loaded on demand. Script bundles, images and fonts have content-hashed addresses and are cached for a year.

[Frame measurements](tests/browser/README.md) used headless Chromium 151 with Metal on an Apple M1 Pro. Each of two runs at Galen Stone Tower recorded 240 intervals at rest and 240 turning, after 60 warm-up frames per sample. All eight samples had an 8.3 ms median. Both desktop runs at 1024 × 720 on High drew at 2048 × 1440. Their 95th percentiles ranged from 9.7 to 10.1 ms. The emulated 390 × 844 touch viewport on Auto drew at 663 × 1434 and ranged from 9.5 to 9.9 ms at the 95th percentile. No interval exceeded 50 ms. These figures describe browser timing on this Mac. Physical phone performance remains unmeasured.

## Devices

| | |
| --- | --- |
| Desktop | keyboard and mouse, drawn with WebGL 2, or WebGL 1 where 2 is missing |
| Touch phones | on-screen controls |
| Without WebGL | a 2D map drawn from the map data, for walking and cycling |
| Checked before every deploy | 1366 × 768 desktop, 390 × 844 touch phone, and that phone with WebGL refused ([tools/boot-check.mjs](tools/boot-check.mjs)) |
| Supported browsers and a frame-rate target | to be confirmed by the owner |

## Host

A static site on Vercel, built from the `main` branch into `build/` and served at the custom domain `wellesleysimulator.katswint.com`. There is no account. Two Functions are the only server-side pieces: bug reports, written to a private Blob store ([Bug reports](BUG-REPORTS.md)), and the live visitor count, kept in a small Redis database ([Live visitor count](DEPLOYMENT.md#live-visitor-count)). Every request to another origin is optional: the weather observation from `api.weather.gov`, the other visitors' room, and WZLY's live stream from `radiomast.io`, which is asked for only while a visitor has the Menu's radio switched on. [Deployment and rollback](DEPLOYMENT.md)
