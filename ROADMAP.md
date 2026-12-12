# Roadmap

Goals for the Wellesley College Simulator, in the order they will be worked. This file records what is wanted and the rules for sequencing. Detailed task lists are added under each phase as it is planned.

## Sequencing rules

1. **Exterior first.** The exterior is finished to full fidelity before interior work starts.
2. **College buildings are the scope.** Town buildings are context, not a fidelity target.
3. **No transfer-size cap.** The build may grow as interiors are added.

## Release status

On December 11 the approved campus repairs through Preview 4 merged into `main` at `35396c4`. [Public site](https://wellesleysimulator.katswint.com/) · [Release PR #86](https://github.com/katswnt/wellesley-simulator/pull/86). New features starting at Preview 5 are on `preview/next` for review.

The following lists include earlier release notes and reviews. Dates in those notes describe the state at the time.

## Release 1: exterior preview

A public, exterior-only build that looks convincing, with interiors marked as coming soon. This goes out before anything else.

- [x] Interiors switched off behind one flag (`dist/release.js`), with "Interiors coming soon" wherever a visitor would have entered.
- [x] Transfer-size cap removed from the build (`tools/build.mjs`).
- [x] Town buildings reduced to plain massing.
- [x] Raw LiDAR roof heights cleaned before drawing (`dist/survey-clean.js`): wall-top spikes on College buildings 159 → 9, roof pits filled.
- [x] Generic wall path (Pendleton and a few unnamed structures): one floor datum per face, a door at each mapped entrance.
- [x] Hazard Quad: collision follows the drawn facades (`dist/quad-plan.js`), so Beebe's Quad front is solid; Shafer wall gaps closed; Pomeroy pavilion face unhidden; the Cazenove and Pomeroy arcade is walkable.
- [x] Arches and colonnades walkable wherever the fix is mechanical: 33 drawn openings pass a both-ways walk test (`tests/campus-passages.test.mjs`), including the Jewett colonnades and the Harambee, Weaver and Shakespeare porches.
- [ ] Openings still closed: the Child Study Center portico (too shallow for the walker), and arches drawn as relief on a flat wall (Alumnae Hall, the music building's west face). Tower Court's north arch is filled by its statue and basin and stays closed.
- [ ] Check the remaining 2D passage and turret collisions against 3D. The Hazard Quad turrets, flues, piers and Green–Founders jambs now share ground-level collision and clearance across both modes. All 14 tested routes stayed open in both directions (#49). Remaining passages outside those checks are still open for review.
- [x] The lakeside walk west of Lake Waban no longer stands 2 m above the ground: an unmeasured bridge deck now covers only its water crossing.
- [x] Shafer’s Quad walk-in follows the paved approach to the green doorway beside its turret.
- [ ] Confirm the exact secondary accessible thresholds at Beebe and Shafer. Add windows to the newly drawn wing-end walls.
- [x] Green Hall and Founders: windows and walls share one eave table, so no window stands above its wall (36 did). Seven wall faces took the surveyed eave over the typed one and lost their top window rows; check those against a photograph.
- [x] Bates, Freeman and McAfee: the slanted roof faces between flat roofs are now steps with brick walls (steep roof area 23.8% → 0.1%).
- [x] Founders: a tall brick peak at the south-east corner, left by the wall-top levelling. A footprint rule in `dist/survey-clean.js` brings those five wall tops down to the eave (#4), and `tests/survey-clean.test.mjs` pins it.
- [ ] Founders east terrace. The September 2012 northeast photograph and July 2017 east detail show a capped retaining wall beside a small arched aperture over a stone sill. Vegetation hides the wall end and upper terrace grade. The March 2025 east photograph shows the dark masonry base. Establish the wall extent on site before changing the two walkable approaches.
- [ ] East dorms: the new step walls have notched tops and no windows.
- [ ] Stone-Davis: three roof masses stand above the ridge. They top out within a metre of each other and are probably chimney stacks or gable heads, so they were left alone. Model them deliberately once a photograph shows what they are. Since the December 2 rebuild (#29) this roof is drawn from its eaves (`dist/reference-roofs.js`) and tops out at 61.3 m, against 64.5 m in the survey, so the masses are no longer drawn. Whether any should return as a chimney or gable head is still open.
- [x] French House entrance corrected: the front door and its canopy are on the wall facing Dover Road, and the walk-in point stands at it. Full accuracy follows in Phase 1, once references are in hand.
- [x] Published from this repository on a host the owner controls: Vercel, from `main`, at wellesleysimulator.katswint.com.

## Ship checklist

- [ ] Review the named outdoor spaces around each signature building, starting with Harris Courtyard, Founders Terrace and Alumnae Valley. The [outdoor review](EXTERIOR-NOTES.md#named-outdoor-spaces) records coverage and the next viewpoints. Track each building entrance and the space reached through it. The outdoor-space audit (`tools/outdoor-space-audit.mjs`, [OUTDOOR-AUDIT.md](OUTDOOR-AUDIT.md)) is on `main`: it found 38 differences at 21 footprints, all checked against the 2025 aerial and 23 from a standing view in the game.

The published campus-simulator checklist, worked through in December 2026. Done: own first screen (a walking reel), HUD, typeface and touch controls; hoop rolling as the signature mechanic; no copied code, photographs or map tiles; original explorer and bicycle; multiplayer, swing, glide, wall run, double and charged jump and the landmark circuit removed; loading bar; reload notice for a lost graphics context; unofficial statement; `DESIGN.md`; boot check before every deploy; rollback path.

Still open:

- [ ] Each signature landmark compared side by side with photographs from the same viewpoint, and the three biggest differences fixed. The pilot supplies 96 camera positions across 15 sites. Some point indoors, at another building or behind dense foliage. Use an exterior view with a visible facade before recording a correction.
- [x] Frame rate on the 2 m terrain. Before the terrain, the Galen Stone Tower starting view on High, DPR 2, Apple M1 Pro measured a median frame interval of 16.7 ms, p95 16.8 ms over two 240-frame samples (`DESIGN.md`). The terrain raised draw calls by about 60 % and triangles by 10 to 25 % (`SURVEY-REBUILD.md`). The owner played it on a real desktop and a real phone on 11 December 2026 and found the frame rate fine on both.
- [x] Images and fonts ship in a content-hashed folder with year-long cache headers, as the script bundles do. The stylesheet (one small file) is still revalidated on each visit.
- [ ] Triangle and draw-call counts per view. The table in `DESIGN.md` is from December 2 and predates the 2 m terrain; the before-and-after figures are in `SURVEY-REBUILD.md`. Run `npm run bench` and update the table. Buildings are drawn in campus-wide batches, so there is no count per landmark.
- [ ] The live site played after each deploy on a real desktop and a real phone.
- [x] Compared the same Galen Stone Tower view at 8:15 a.m., noon, 3:48 p.m. and 10 p.m. Wellesley time on December 2. The path stays visible after dark and the lamps come on. Residence hall windows now light at dusk and night (#40).
- [x] Warmer WebGL day, dusk and night palette merged in #46 after independent visual comparisons.
- [x] Hoop rolling is playable on the 2D map and in 3D (#54). The owner checked the difficulty on 11 December 2026 and found it right. Robes and the lake celebration are under [On the lake](#on-the-lake).

### Exterior preview priorities

- [x] Checked shoe contact on level ground, slopes, crossings and bridge decks. Across 32 directional walking and cycling checks, sampled walking soles dipped at most 6 mm into these surfaces after the Clapp and Weston fixes. The hoop race starts on Tupelo Lane on keyboard and touch. A separate check on all three Houghton approaches measured the same 6 mm walking tolerance.
- [x] Corrected the three flagged roof regressions at Fiske House, Schneider Center and lakeside structure 35. Checked entry through the eight lawn-side Cazenove–Pomeroy arches and walking along the covered gallery.
- [x] Verify the arcade from Central Street. The March 2022 road panorama shows the green central gate and pedestrian door, paired windows along the brick wings and the separate drop-off loop. The owner confirms the arcade path is at grade and the green exit is a door; its two faces now link by an explicit crossing action without an invented tunnel. [Street View](https://www.google.com/maps/@?api=1&map_action=pano&pano=eb3Wx5Ncs6kSkH3MwxDTrg&heading=185&pitch=0&fov=38)
- [x] Added a low coiled bun to the explorer designer and checked it during a walk and with a winter hat.

### Exterior fixes from the photo reviews

- [x] Weaver House front steps and Stone–Davis dining rotundas, entrance and roof profile. Both fixes shipped in the December 2 exterior release.
- [x] Harambee House front landing, stairs, planting and side rails. Both renderers pass the approach checks.
- [x] Collins Cinema café tables and chairs beside the planted bed. The signed corner, glazing, canopy and Davis stair are in the released model.
- [x] Billings Hall rounded window bays, front gable returns and the junction with Schneider. Compared from the same lawn camera as the published build.
- [x] Kat identified the green doorway at the head of the exterior stair as a second-floor Founders entrance. Her winter photograph records its stone surround.
- [x] Waban House now follows the multipart roof and south bay. The Washington Street view shows the west porch and gable.
- [x] Acorns House has a lakeside terrace, stair and screened porch. The 3D and Canvas approaches shipped in #42.
- [ ] Check the tree-screened sides of East Lodge against a clear contemporary photograph. Its steep roof, porch, grouped bay and gate piers follow historic ground views. Dower’s two-level porch and entrance steps have been restored.
- [ ] Wellesley College Club. Find a photograph showing the lakeside terrace against an identifiable wall before placing the paving and outdoor furniture.

Continuing Education now has a recessed doorway with a glazed panel, porch posts, a brick landing and grouped windows on its photographed front.

The earlier footprint audit covered 72 unique enterable footprints across 81 directory entries. The current structure checklist classifies the 81 directory entries as 65 street-photograph comparisons, three partial-photograph cases, 12 aerial-only comparisons and one still needing a street reference. These are entry-level evidence categories, not a claim that every elevation has been checked. Track individual elevations and gaps in the [structure checklist](dist/field-guide/structures/index.html#exterior-reviews).

- [x] Compare the Davis garage entry bays, Zeta Alpha entrance steps and Global Flora pavilion base with ground photographs. The garage's right bay admits an explorer to the deck entrance and back.
- [x] The Distribution Center's road-facing openings follow the College's campus-map photograph (#33). Pendleton’s shared Quad frontage has six brick gables, stone-divided windows, a recessed middle door on the mapped footway and a raised green door reached by steps along the east wing.
- [x] Tower Court lakeside stair and turning landing passed the public player-eye check and both-direction walk tests in 3D and Canvas (#43).
- [x] Jewett's upper stair has six granite bollards, brick retaining walls and handrails. The paved landing joins both walks around the quad lawn. Its outline follows the 2025 state aerial and the owner's winter photograph.
- [x] Bates dining hall's kitchen roof carries the courtyard beside the east turnaround. Its west edge overlooks the service yard. The present route of the separate Freeman exit steps still needs a ground photograph.
- [x] Lakeside structure 35 has its surveyed northeast hipped wing and recessed link. The adjacent walks stay open.
- [x] College Club's south wing follows the state roofprint and the 2021 survey. The path to the President’s House now crosses on a roughly 11 m flagstone span with paired masonry parapets and rising asphalt approaches. The owner’s two photographs show the bridge from both banks.
- [ ] Compare the Tower Court lakeside columns against the owner's paired views.

Full findings and source links for each building are in [Exterior notes](EXTERIOR-NOTES.md).

### Bug fixes

- [x] Stabilized the camera when running down stairs. At Jewett, the trailing view follows the descent without pitching at each tread; first-person eases through the same height changes while shoes still land on the steps.

- [x] Rebuilt the south stair to the green second-floor Founders door. A keyboard-and-mouse walk from the lower path reaches the door, triggers the exterior-preview notice, and returns to the path. The exact threshold height and tread counts are estimates.
- [x] Closed the extra opening under the window beside Green Hall’s pointed arch and filled the gap in the paving at the driveway junction. Checked the wall from the approach and walked the passage in both directions.

- [x] Carillon replay works after the first ring. The owner confirmed the repair.

### After the exterior preview

- [x] The in-game bug reporter saves a description, optional screenshot, and a link to the explorer’s position and view. The player receives a receipt once the private report is stored. [Reviewing reports](BUG-REPORTS.md)

## Phase 1: Exterior, to 100% fidelity

### Next up

The exterior work list is [EXTERIOR-NOTES.md](EXTERIOR-NOTES.md). Use [the Street View workflow](tools/dev/README.md#exterior-review-batches) on each exterior fidelity pass. Done from it so far: Alumnae Hall's lawn front and three-bay arcade (compared with the College photograph); Galen Stone Tower's spires and finials; Whitin Observatory in white marble; the Tower Court sundial; Green Hall's slate colour and portrait view; the Hazard Quad arrival.

In order:

- [x] Tower Court and the Hazard Quad have a roof storey on their courtyard ranges. The eaves now sit below the upper windows. Tower Court has banded wall dormers. The Quad has shaped gables on the wings and hipped dormers along the arcade.
- [x] Alumnae Hall’s gable now spans about five arcade bays and rises just under one quarter of its width. Its paired side pavilions, three attic windows and glazed arcade doors were checked from the lawn and the approach.
- [x] Wang Campus Center: the valley approach now shows the projecting folded eave and three angled glazed bays. The field-guide viewpoint faces the photographed elevation (#52).
- [ ] Houghton Chapel: match the remaining flank windows and southwest stair connection against ground photographs. The west flight and centre rail, upper gable tracery and glazed doors are live since December 3. The comparison viewpoint now shows the existing crossing lantern (#53); the north, west and east gables already have traceried windows, doors and stepped buttresses. The lower Peace Plaza entrance now has the photographed round arch, pale parapet, paving and planted edge. The far stair connection and upper side openings need a clearer view.
- [x] Galen Stone Tower: diamond brickwork and blind tracery panels on the parapet.
- [ ] Green Hall: the dormers and stone mullions are present. Still needed: the carved frieze band under the eaves, and taller, more deeply recessed dormer lights with transoms ([Exterior notes](EXTERIOR-NOTES.md#walking-patrol-findings-december-2)).
- [ ] Hoop rolling: verify the start and finish against a precise College source. The course follows Tupelo Lane, with estimated gates near its head and turning loop. [Hooprolling sources](DATA-SOURCES.md#tupelo-lane-and-hooprolling)
- [ ] Review the remaining campus buildings in the [two exterior patrol queues](FIDELITY-PATROLS.md). Refresh each affected field-guide thumbnail when its view or model changes.

### Correctness

- [ ] Walkable arches and colonnades. Partly done: 33 drawn openings pass both ways (see Release 1); the ones still closed are listed there. Every arch, arcade, colonnade and covered passage on a College building should be passable on foot from both ends, with keyboard and with touch. The trouble spots first reported were the Cazenove–Pomeroy arcade in the Hazard Quad and the Green–Founders courtyard opening.
- [ ] Window and door placement on every College building, matched to references.
- [ ] Clipping: no geometry intersecting or showing through where it should not.

### Work list from the scripted audit

`node tools/exterior-checks.mjs` measures every College footprint on five counts and prints the table worst first. `tests/exterior-checks.test.mjs` pins today's numbers as ceilings, so a fix lowers a ceiling and nothing can get worse unnoticed. The readings below are inferred from the numbers and have not been confirmed by eye.

- [ ] Wang Campus Center: the east ramp and south undercroft now pass in both directions in both renderers, and the twelve piers block the walker (#52). Two of 563 wall probes still hit cladding before the collision boundary. Check those four against an identifiable ground view.
- [ ] Shakespeare House: drawn about 1.5 m inside its collision outline on most sides.
- [ ] Global Flora: the glazing sits about 0.6 m inside the outline; planting drawn outside it has no collision.
- [ ] Tower Court, Claflin and Severance: stone trim and window bays stand 0.7 to 0.8 m proud of the outline and can be walked into. In the preview no sill stands in the ground: 48 low panes on the brick wings were withdrawn, none shortened, and need close photographs before what the bases really have is restored.
- [ ] Bates, Freeman and McAfee: drawn links or canopies without collision. (The 49 buried sills are gone: the lowest row now stands only where the ground falls away.)
- [x] Cheever House: repaired the enclosed rear wall and aligned nine veranda-side windows in front of it, removing steep roof-survey curtains from that wall. The 2013 assessor photo confirms the rounded outer veranda is open; the audit still counts its open perimeter as missing wall. The rear window arrangement is estimated.
- [x] Shepard House: collision follows the two enclosed, glazed front bays in both renderers. The large offsets come from the clipped hedge in the [College photograph](https://sites.google.com/wellesley.edu/faculty-housing/faculty-housing-facilities/apartment-buildings). The paths at its ends stay open.
- [ ] Weaver House: trim drawn inside and outside the outline; 19 walk-through rays, listed in `tests/exterior-checks.test.mjs`.
- [ ] Hazard Quad halls: 1 to 8 top-row window heads on each hall have no wall behind them, down from 9 to 17 before the courtyard roof storeys (#27). Pomeroy went from 10 to 13 when the walls beside the turrets were corrected, and now reads 3.
- [ ] Triage lower-count scripted findings against the ground views for each building.
- [ ] Entrances: doors can be found by script on only 19 of the 72 footprints. Give every exterior one entrance table, read by both the walk-in points and the drawing code, so the rest can be checked.

### Buildings

- [ ] French House (La Maison Française), built accurately: from the paved forecourt, the asymmetric brown roof, chimney and projecting windows of the College's October 2017 photograph; then the carriage house against its own references. [French Department house guide](https://sites.google.com/wellesley.edu/maison-francaise-french-house)
- [ ] Butler Boathouse: the North and South platforms and bank approaches are already modeled from the 2025 orthophoto (`dist/butler-waterfront.js`, `dist/butler-docks.js`; `4293271`). Compare their proportions and arrangement against ground photographs.
- [ ] College-owned buildings off the main campus get the same treatment as those on it. Review each at street level against a dated photograph: outline, roof, windows, entrance, paths and planting.

### Grounds

- [x] Finer terrain. The 2 m grid from the ground returns of the 2021 LiDAR survey replaced the 15 m grid (#81), drawn as level-of-detail tiles (`dist/terrain.js`). `tools/audit-feature-heights.mjs` checked every hand-set height against it: 42 flagged, 17 fixed, 25 left with reasons in `survey/feature-height-allowances.json`. The roofs were not refit; how to handle the 1 to 2 m outline offset is still open ([SURVEY-REBUILD.md](SURVEY-REBUILD.md)).
- [x] Flowers and plants in many more spots across campus: beds, shrubs, groundcover and climbing ivy along paths, in courtyards and beside building entrances. About 1,200 plants at 25 doors, the Academic Quad, the Tower Court courtyard and Harris Courtyard, with ivy on Founders Hall’s east end (`dist/campus-beds.js`, `dist/campus-planting.js`). Each place follows a dated photograph or the 1998 Landscape Master Plan; OpenStreetMap maps none. Bulbs, annuals, chrysanthemums, perennials and the ivy follow the season. A test keeps every plant on the ground and off walks, paving, steps and doorways.
- [x] Preview 7 adds the H. H. Hunnewell Arboretum, including a seasonal pool in the Kettle.
- [x] Preview 7 has a telephoto view of the private Hunnewell topiary garden from across Lake Waban.

### The explorer

- [x] Redesign the walker, first pass: a rounded figure with a face, in a feminine or masculine build, dressed for cold weather (coat, scarf, bobble hat, mittens, boots) or warm (T-shirt, shorts, socks, shoes), with four hair styles (bob, short, long, low bun). Skin, hair and every piece of clothing take any colour.
- [ ] Walker, next pass: more hair styles and textures, more clothes (skirt, long trousers in warm weather, a cap), facial expression, clothes that follow the weather choice, and the same rounding for the bicycle.

### Places

- [x] The College access map confirms Tupelo Lane. Its name appears in the place banner and minimap. [Tupelo Lane sources](DATA-SOURCES.md#tupelo-lane-and-hooprolling)
- [x] Tupelo Point has a lakeshore trail, a viewpoint and directions in Preview 7.

### Campus systems

- [x] Weather controls: the Menu switches between clear skies, rain, snow and the live observation. Snow whitens and rain darkens lawns, paths, trees and roofs. Still plain: no puddles or snow depth, and nothing changes on the 2D map. One volume and one mute govern the carillon and the campus soundscape. In the preview, sound is on by default at half volume, and the rain is the recorded rain alone. There is no wind sound: it was removed at the owner’s request on 3 December 2026, and the trees and grass still sway.
- [x] The carillon in Galen Stone Tower rings from the Menu, with synthesised bells that are louder the nearer the explorer stands to the tower.
- [x] A playing console at the tower: ring individual bells, choose from more tunes, and hear the hour struck. The console opens from the Menu or from a button at the foot of Galen Stone Tower. Its 32 batons follow the real bells, G below middle C up to E with the two missing bass semitones, and each can be rung by mouse, touch or the key printed on it. Five public-domain tunes, Wellesley’s first: “America the Beautiful” and Queen’s Change, which ends every Guild concert. The hour is struck on the bourdon at the real Wellesley hour, from 8 AM to 9 PM; the real tower strikes no hours, so this is the simulator’s own addition (`DATA-SOURCES.md`, The carillon). Not yet: the alma mater, for want of a score, and the melodies have not been checked by ear.

## Phase 2: Interiors, high fidelity

Starts when Phase 1 is complete.

### Navigation

- [ ] Hallways that make each building accurately navigable, replacing the invented connecting halls: corridor turns, room order and connections between floors from floor plans. The test is a continuous walk from a familiar entrance to a classroom and back.
- [ ] Professors' offices, on the correct floor and side of the hall, with room numbers and door signs from College references.

### Places

- [ ] Davis Museum, including the works on display: a documented gallery hang with the works at their relative sizes and positions, each labelled with artist, title and exhibition date, using images cleared for display.
- [ ] The tunnel system, from College histories and archival photographs.
- [ ] The gym (Keohane Sports Center).
- [ ] Kat's dorm rooms in Beebe Hall, across the different years. Room numbers and photographs to come from Kat.
- [ ] The rare books room and the archives in Clapp Library.

## Campus journal

- [x] Preview 9 has eight Extraordinary Gems clues, optional directions, downloadable postcards, private notes and five optional challenges. It works on foot, by bicycle and in Canvas.
- [ ] Reopen Special Collections once there is a dated, internally consistent floor plan and photographic coverage of the same space. The earlier room and the renovated parlor differ. Preserve the exterior visit and reference links until then.

## Historical walks

- [x] Preview 8 places College Hall circa 1890 on the site of Tower Court. Nine views cover the green, entry, Center, gallery, wings and lakeside. The central staircases connect. See the Evidence panel for the sources and limits of this reconstruction.

## Later

Long-term goals, noted by the owner on 2 December 2026. Not yet sequenced; each is planned when its turn comes.

### On the lake

- [x] Preview 5 adds a skippable celebration in the chosen outfit, the Lake Waban toss, resurfacing and swimming.

- [x] Crew shells rowing on Lake Waban. A blue eight and two coxed fours, with plain faceless rowers and coxes, go out from Butler's docks at dawn and on weekday afternoons in spring and fall, round their own loops and home again, oars and bodies in time and a light wake behind. None at night, in summer or winter, or on the ice; still on the water for reduced motion. The owner's choice: the team has rowed on the Charles since 1998, and the lake now has Class Crew barges, which are built and switched off ([DATA-SOURCES.md](DATA-SOURCES.md#rowing-on-lake-waban)).
- [ ] Rowing as something the visitor does: a crew rowing mechanic.

### The explorer and getting around

- [ ] Photo mode for taking pictures around campus.
- [x] Preview 5 adds class colours on tops or shoes, a guide to class trees with routes to matching stones, and seats on campus benches. The class year stays on this device.
- [ ] More hair styles (also in the walker's next pass, above).
- [x] More speed options than there are now. Five paces: stroll, walk (as before), jog, run (as Shift before) and sprint, from the 1 to 5 keys, the Menu or the touch pace key. Remembered on this device; Shift still runs, and on the bicycle the pace sets the top speed (`dist/pace.js`).
- [x] A navigation display: where a chosen place is and how to walk there. "Find a place…" in the Menu, or "Show the way" from a pin on the campus map, finds a walk along the mapped paths and steps to the building's door. Lantern marks lie on the next 60 m of it, the minimap and campus map draw all of it, and a card gives the next turn, the metres left and the minutes on foot. It finds a new way if the visitor wanders off. `?to=` in the address shares a route. No autopilot: the visitor walks (`dist/wayfinding.js`, `dist/navigation.js`).
- [ ] Place labels while walking. A small building's name appears only when the explorer is almost touching it. Rework when a name shows, so it depends on what is in view and how near, not on one fixed distance. In the preview, the location card names the building whose walls are nearest, on foot or on the bicycle (`dist/place-name.js`).

### People and animals

- [ ] Multiplayer: visitors see one another on campus. On the preview, awaiting review: other visitors walk as explorers through one shared room on Cloudflare (`visitors-worker/`), with the live count from that room, a wave, and an optional name above each explorer, checked on the page and again in the room by `dist/visitor-names.js`. Nothing personal is stored; a name lives only as long as its connection. The earlier peer-to-peer spike at `e1fa3e9` exposed visitors' addresses and is not to be reused.
- [x] Preview 6 adds simulated professors and students, cyclists and readers, with quiet, lively and off settings.
- [x] One local comments when the explorer sprints by. A wave prompts a nearby character to reply.
- [x] More flora and fauna. Wildlife is live (`dist/wildlife-rules.js`): Canada geese, mute swans, mallards, a great blue heron, gray squirrels, robins, a red-tailed hawk, cottontails, wild turkeys, fireflies and frogs (heard, not seen), each by hour and season. More planting is under Grounds.

### The carillon

- [ ] Playable by anybody. The playing console under Campus systems is the first step; in the preview, other visitors hear it played.

### From visitors

- [ ] Photograph submissions. A way for people to send photographs of Wellesley for modelling, dorm rooms included: send a picture of your room and say where it is, and it gets modelled and made visitable. Needs a destination for reference submissions and consent for using each photograph as a modelling reference. No submitted photograph ships in the site.

## Repository fixes

Found in the December 2026 review. These are defects in what exists today, separate from new features.

### Data pipeline

- [x] North–south scale mismatch fixed in the builders (#78). `tools/build-trees.py` and `tools/build-roofs.py` converted LiDAR points at about 111,319.5 m per degree of latitude where the map uses 111,132, which stretched trees and roofs 0.17% (2 m at the south edge). Both now share one conversion. The corrected trees and a 2 m terrain are staged in `survey/`; swapping them into the map is tracked under Finer terrain. See `SURVEY-REBUILD.md`.
- [ ] The base map cannot be rebuilt from the repository. No script regenerates the original footprints, paths, terrain grid or building heights, and no raw inputs are stored. Add the missing builders, or record the exact extraction steps and source dates. Builders now exist for the terrain, trees, roofs, water, path facts, car parks, sport grounds, rail line, lake bed and horizon (`tools/`); the footprints, path centrelines and building heights still have none.
- [ ] Nine supplemental building heights that the docs call estimates are not flagged `heightEstimated`.

### Documentation that has drifted

- [ ] `ROOM-SOURCES.md` says 47 buildings have reference-based interior scenes. 29 have a room-specific scene; the other 18 use only templates or generated studies.
- [x] `DATA-SOURCES.md` now gives the water polygons (11), bridge-tagged ways (17) and measured decks (7) the data has.
- [x] `DATA-SOURCES.md` said there were 12 arrival points. `dist/places.js` has eight named starting points, as the README says, and the figure is corrected.
- [x] `PASSAGE-AUDIT.md` lists the Pendleton West bridge, the Wang Campus Center approach and the golf porch.

### Rough edges

- [x] Graphics quality persists between visits. The browser check selects High, reloads and reopens settings (#51).
- [x] Joined the paths across the Clapp Library forecourt and its nearby service-road junction. The marked walks, road and library apron meet along their actual edges, with the same surface under the explorer on foot and by bicycle. This trial covered only those checked junctions; other campus junctions still use the original mapped ribbons.
- [ ] Review other overlapping paving junctions before extending the Clapp approach. In the preview, two paths that meet end to end are drawn as one ribbon (134 of 147 such joins were torn; `dist/path-joins.js`). Check which surface wins where the paths overlap near (556, −293).
- [x] The in-game Menu has sound controls on desktop and phones. It shares the campus sounds setting with the atlas, and one volume and one mute govern all sound. The preview turns sound on by default.
- [ ] Walking into Bates or Shafer lands in a generic "Apartment", because the entry room defaults to the first in sort order. (With Phase 2.)
- [ ] Eight plan-study rooms have a dead-end corridor and cannot be left on foot. (With Phase 2.)

### Project

- [x] The original code is licensed under MIT and the original writing under CC BY 4.0 (#34). [Licences and third-party data](NOTICES.md)
- [x] Automated checks: tests, build, release check and a headless boot check run on every pull request, every push to `main` and before every deploy.

## Easter eggs

To add when the place each one belongs to is built.

- [x] A warning when you step into Lake Waban: it is full of lead, snapping turtles and first-years' pennies.
- [ ] The 9¾ passage. The owner's Apple Maps Look Around screenshot shows a short paved spur off a cross-path leading to a small arch in a low stone retaining wall, with two narrow arched windows above and to the right. El Table and Wellesley College Road provide only approximate screenshot context, not surveyed coordinates. Confirm the building side, passage geometry and other end before modeling it; place the trans flag after its visible position is verified.
- [ ] Kat's white dog, somewhere on campus.
- [x] The carillon plays "America the Beautiful" (words by Katharine Lee Bates, class of 1880). The melody was written out from memory and has not been checked by ear.

## Built on December 3

Built in the December 3 work and not listed above when it was planned.

### Live

- [x] One synthesised soundscape, with no audio files: lapping water, traffic, birds, frogs and crickets by place, season and hour (`dist/soundscape.js`).
- [x] Seasons follow the date in Wellesley: foliage, ground tint and lake ice (`dist/season.js`).
- [x] The night sky: stars as bright as a College class measured the campus sky to be, and the moon (`dist/night-sky.js`).
- [x] Lake Waban's measured bed, diving and an underwater view (`dist/lake-bed.js`, `dist/underwater.js`).
- [x] Path widths and surfaces (`dist/path-facts.js`, `dist/path-surface.js`) and surface car parks (`dist/parking.js`).
- [x] The golf course (`dist/golf-course-3d.js`) and the sport courts (`dist/sport-courts.js`).
- [x] The commuter train on the northern line at its timetable times, with its horn (`dist/commuter-train.js`).
- [x] A live count of visitors (`dist/visitor-count.js`, `api/visitors.js`) and visit analytics (`dist/analytics.js`).
- [x] The distant hills, from the 3DEP elevation model (`dist/horizon-data.js`).
- [x] Trees with no recorded species are drawn as evergreens where state land cover maps evergreen canopy (`dist/evergreen-mask.js`).
- [x] Catching the edge of a low wall and climbing up (`dist/parkour.js`).
- [x] An audit of every hand-set height against the surveyed ground (`tools/audit-feature-heights.mjs`, `tests/feature-heights.test.mjs`).

### In the preview (pull request 82)

- [ ] Rain made of separate drops that differs on open ground, under trees and on the lake. The wind sound that came with it was removed at the owner’s request on 3 December 2026. The drops were later removed too: the rain is the recording alone (owner, 11 December 2026).
- [ ] Court fences, nets and the soccer goal stop the walker, with a gate on each long fence side (`dist/sport-barriers.js`).
- [ ] The location card names the building you stand at (`dist/place-name.js`), and path ends are joined (`dist/path-joins.js`).
- [ ] The Munger court stair is rebuilt solid in its surveyed place; Slater's portico columns are solid.
- [ ] Houghton's Peace Plaza entrance (`dist/houghton-peace-plaza.js`), the Davis plaza (`dist/davis-plaza-site.js`) and the Child Study Center's front stair (`dist/child-study-entry-site.js`).
- [ ] New audits, each with a test: drawn floors (`tools/audit-drawn-floors.mjs`), raised edges (`tools/audit-raised-edges.mjs`), place names (`tools/audit-place-names.mjs`) and path joins (`tools/check-path-joins.mjs`).
- [ ] The moon's phase follows the date in every light setting; seasonal flowers; Menu and phone layout fixes.

### Released 11 December 2026 (pull request 83)

- [x] Real recordings for the birds, frogs, insects, water, rain and distant traffic, cut, filtered and levelled by `tools/build-sounds.mjs`, with a sound credits page linked from the Menu (`dist/sound-recordings.js`, `dist/field-guide/sounds/`). The owner chose them on 11 December 2026. Not yet heard in the game by the owner.
- [x] A “WZLY radio” switch in the Menu plays the College's student station live from its public stream (`dist/wzly-radio.js`). The owner asked for a Menu switch only on 11 December 2026. Not yet heard by the owner.

### Released 11 December 2026 (pull request 84)

- [x] Other visitors playing the carillon are heard from Galen Stone Tower, louder the nearer it is, with a line saying who is playing and what. On by default; “Others at the carillon” in the Menu turns it off (owner, 11 December 2026). Played bells travel as phrases of up to 0.4 s, and a tune as its name, through the visitors' room (protocol 3, `dist/visitors-protocol.js`); pages and rooms from before it neither send nor receive bells (`tests/carillon-bells.test.mjs`). The room on Cloudflare was redeployed with it on 11 December 2026 (version 917f07f2), and still serves the live site's older pages.
- [x] A first year's off-key “Twinkle, Twinkle, Little Star” in the console's tunes, with its apology. The owner also asked for four recent songs; they are left out because their melodies are under copyright.
- [x] Shift goes one pace faster than the chosen pace, up to Sprint, instead of jumping to Run.
- [x] The birds are about 4 dB quieter.
- [x] Where two paths overlap, one surface is cut out from under the other (`joinPaving()`, now at every junction, not only the Clapp forecourt and Schneider), so ribbons no longer cut through each other in jagged wedges, as they did on the walk overlooking Green Hall (`tests/path-overlaps.test.mjs`).
- [x] WZLY's stream is tagged `referer=wellesley-simulator`, so the station's listener statistics can tell the simulator's listeners apart. Every connection already counts as a listener.

### In the preview

- [x] Green Hall and Jewett have graded roadbeds. The aprons at Green and the sheltered drive at Tower Court share their edges with the surrounding paving. The College Road stripe follows the finished surface at Beebe.
- [x] Six measured road sections give the parallel sidewalks room along Central Street, Washington Street and Service Drive. The entrance flare on Service Drive and east end of Central still need a visual check.
- [x] The directions to Wang distinguish the deck from the ground below. The Davis route uses the Jewett landing and steps. The route tests cover both directions at walking and sprint speed.
- [x] Map selections preserve the selected destination. Same-place links acknowledge arrival and starting a hoop race clears the old route. The phone checks include 320 × 568 and 568 × 320.

- [ ] "Sound…" in the Menu opens a Sound window: campus sounds on or off, Mute all, the volume, a slider each for birds, how often birds call, frogs and insects, water and rain, roads and trains, the carillon and WZLY, "Others at the carillon", the WZLY switch, Reset levels and the credits. The walk goes on behind it, so each change is heard as it is made. Each slider is a gain in the shared engine (`setMix`, `channel` in `dist/sound-engine.js`), remembered between visits. The Menu goes from 25 rows to 18.
- [ ] The rain is now the recorded rain alone, by the owner’s decision on 11 December 2026: the drops made in code over it sounded like pebbles, even softened. `dist/sound-weather.js` and the drop voices are gone. The recording is about 1 dB louder than it was under the drops, so a steady rain is as loud as before; it grows with the rainfall, is half as loud and muffled indoors, and stops with the rain, with sound turned off or when the walk ends (`tests/soundscape.test.mjs`, `tests/sound-weather.test.mjs`).
- [ ] Geese on the path across Severance Green, between Severance, Clapp and the art library, where there always were (owner's Easter egg, 11 December 2026). Seven Canada geese by day and dusk in every season, two of them standing on the footway; at 11 m each stands its ground a moment, then waddles aside off the walker's line, and they walk back once the walker has passed (`severanceGreenGeese` in `dist/wildlife-habitat.js`, `tests/wildlife.test.mjs`).
- [ ] The Menu is split (owner, 11 December 2026): it is down to nine rows. The clock on the map card is a button showing the time, the date the campus shows and the weather; it opens Time and weather (time of day, season, weather). Settings is its own window (pace, keys and controls, Sound, other visitors). Find a place opens from the campus map.
- [ ] Snow chosen in winter no longer carries into a summer chosen after it: snow is offered in winter, or from November to April when the season follows the date.
- [ ] The paces are spread out: jog 6.5, run 10 and sprint 14 m/s on foot (bicycle 7 to 16), the view widens a little with speed (not under reduced motion), a sprint has its own lean, and movement is checked every 0.35 m so nothing is passed through. Hoop rolling counts Jog, or Walk with Shift, as a run.
- [ ] Holding Shift for four seconds at a stroll, walk or jog says once a visit that 4 and 5 go faster still. A crew coming into sight on Lake Waban is named whenever one is out.
- [ ] The lake laps instead of looping (owner, 11 December 2026: “the lake sounds are weird”). The water was one 12-second mono piece of Lake Ontario surf played round and round: it came back every 12 s (self-match 0.998), sat in the middle of the head, was a steady roar (floor 0.75), stopped dead 10 m from the bank and was silent on the end of the rowing dock. Now two strands, left and right, lay random stretches of the recordings end to end with crossfades, a little fast, with the surf’s rumble and hiss filtered out, and single laps strike along the nearest shore at irregular gaps (self-match 0.02 over a minute, ear correlation 0.65, floor 0.50). It is full at the edge, on a dock or afloat, an eighth as strong 20 m back and gone by 30 m, about 12 dB under a bird’s call, and follows the Water and rain slider. The rumble under the surface is laid the same way and no longer repeats every 8 s (`textures`, `lap()` in `dist/soundscape.js`, `over` and `toShore` in `dist/sound-places.js`, `tests/lake-sound.test.mjs`, `tools/lake-render.mjs`, `tools/dev/lake-check.mjs`).
- [ ] Snow: under Jewett the stair cut was lost in snow, because the snow shader made every covered material share one compiled program; each keeps its own now, and the walker stands on the stairs. Tower Court's drive is ploughed and the floor under the porte cochère stays dry, and about thirty other paved yards, aprons, decks and treads are ploughed too, with a test that new paving cannot forget it. Roofs do take snow; only faces steeper than about 60° stay dark.
- [ ] Green Hall's north wing, on the Academic Quad, has its stone oriel under the tall gable, from the owner's photograph of 11 December 2026: three-sided, two storeys of traceried lights, a shield on the parapet and a flat top, a lancet over it, gabled buttress caps and a coped gable; the walker is kept outside it (`dist/green-oriel-site.js`, `tests/green-oriel.test.mjs`).
- [ ] More life across the whole campus, not only by the lake (owner, 11 December 2026: "the campus just still feels really underpopulated"). Grey squirrels by most trees (about 650, a third of them indoors in winter) that run up the nearest trunk; robins (spring to autumn), song sparrows by the foundation shrubs, crows on the open grass and blue jays where the trees begin, all of which hop and peck and flit off over open grass, never across a roof, and some of which feed a few metres off the footpaths, where a visitor notices them; dark-eyed juncos in winter; chipmunks at the foot of the buildings and woods that dash into their holes (spring to autumn); twice as many geese and mallards along the shore; more cottontails at dusk; a few white-tailed deer on quiet grass at the edge of the trees at dawn and dusk that bound off into them; a beaver's wake off the north shore where the College recorded its gnawing, and a muskrat on each smaller pond, at dusk; and now and then a skein of geese high over the walk. A few animals also keep near the visitor wherever they walk: a squirrel or two, a pair of robins or a few sparrows (juncos in winter), a crow and, in the warm months, a chipmunk, 6 to 18 m off on open grass ahead, each with the same wariness as the rest. They never appear in plain view: a bird flies in over the camera and lands, a squirrel or chipmunk runs in from beyond the edge of the picture, and one left behind out of sight comes on again further along. Squirrels sometimes scamper up a trunk and down again, small birds flit from patch to patch of grass, and a faint warm edge keeps dark animals readable at dusk. Reduced motion keeps every animal in its place, places the ones near the walker only out of view, and no skein flies. By day, the animals in view at eight sample spots went from 37 to about 129 in summer and from 30 to about 97 in winter (`tests/wildlife.test.mjs`, "by day there are animals in view at most places in every season, some of them close"); the ones within 20 m of the walker went from 7 to 54 in summer (two or more at all 8 spots, from 2) and from 9 to 57 in winter (two or more at 7 of 8), and on a walk from the Quad to Severance Green there are about three within 20 m in view at any moment, from about one. Planting: shrubs and beds at ten more doors whose photograph shows planting at the front (Green Hall, Beebe, the Science Center, Global Flora, Harambee, Continuing Education, the Child Study Center, the Distribution Center, Waban House and Ridgeway), and shade planting beside the walks that run under close trees on the central campus. Doorway approaches and walks stay clear. Together they add 3 draw calls and about 4,000 triangles at the tower start view and 2 draw calls and about 3,200 triangles at the Quad, and at most 5 draw calls at any of the eight spots.

### From the owner's walk, 11 December 2026

To fix:
- [x] Jog, run and sprint feel no faster than before. Run is the old Shift speed (7.2 m/s), sprint is only 1.32 times run and uses the same pose, the view never widens with speed, and Shift on Walk gives 5.5 m/s where it gave 7.2 this morning.
- [ ] Gaps in the paths, still, in several places.
- [x] Under Jewett the explorer is buried in snow and then climbs the stairs.
- [x] The road in front of Tower Court, under the bridge, looks snowed over.
- [x] Pendleton: the door marked Chemistry is the walled-up former door (College photograph, November 2021) and is now drawn as coursed ashlar under its carved arch, so it no longer reads as a doorway missing its leaf; the shrubs before it stay, as the 1998 plan's band. Every modelled door, Pendleton's three Quad doors among them, is now kept clear of planting. The middle portal's red lines down the jambs and the brick at its crown are gone. The raised green door stays up its steps, as the 2017 panorama shows; its treads now reach the wall.
- [x] Pendleton East's labelled doorway stands at the Quad lawn's level on a graded landing, and the walker reaches it from the footway (`tests/pendleton-east-door.test.mjs`).
- [x] Green Hall's left side is missing its small projecting bay. The owner's photograph places it: the stone oriel under the north wing's gable on the Academic Quad, now drawn. In the preview.
- [ ] The explorer still looks chopped (Explorer settings).
- [x] Lake sounds sound odd (“the lake sounds are weird”). In the preview: the lake no longer repeats every 12 s, is stereo, laps, and is heard on the docks and fading over 30 m of bank.
- [ ] A lot is not yet made for phones.

To build or decide:
- [x] Geese on the path across Severance Green between Severance, the art library and Clapp, where there were always geese (an Easter egg). In the preview.
- [x] A clock and calendar on screen for the time, date and season, apart from the Menu.
- [x] "Find a place" belongs with the map, not in the Menu. Hoop rolling may move too.
- [x] Tell someone who holds Shift a while that faster paces are on the number keys.
- [x] A note when rowers pass: yes, whenever they are out (owner).
- [ ] Snow on roofs: does it settle, and should it?
- [x] Should it snow outside winter? No: snow is offered in winter, or November to April when the season follows the date.

## Known open faults

Recorded in pull request 82, `SURVEY-REBUILD.md` and `EXTERIOR-NOTES.md`.

- [ ] Lake House: the window rule raises the sills of the drive front's round-headed row and the south end's pointed row where they met the surveyed ground, and leaves out two that would be too short. A close photograph of the drive front and of the south end would say whether the floor is higher or the ground dips to the wall.
- [x] Reviewed all 12 drawn-floor warnings at six sites. No walk-through warnings remain. Six readings still cover a Clapp sill, enclosed or covered floors at Pendleton and gravel under two Global Flora café sets. See `SURVEY-REBUILD.md` for the evidence and `tests/drawn-floors.test.mjs` for the tightened limits.
- [x] Closed the unsupported edges at Acorns, Bates, the Child Study landing, the Quad arcade and Pendleton West. The only openings left in `tests/raised-edges.test.mjs` are beneath Wang’s two bridges.
- [x] Matched the concrete ends across the Weston traffic island at (556, −293) and restored the full walking width. The service drive at (389, 373) has continuous asphalt. The upper Harris turn passed movement checks in both directions.
- [x] Cloud drift pauses when reduced motion is enabled, including during a walk.
- [x] Measured stationary and turning frame intervals on the 2 m terrain. See `DESIGN.md` and `tests/browser/frame-times.mjs`. A physical phone remains untested.
- [ ] The land-cover ground mask was planned and not done.
- [x] Repaired the Shepard hedge and Keohane rails. All five remaining grazing hits are blocked by the player collision model. At Stone-Davis the 1.20 m ray clears the dining link roof and lower rays meet brick. The diagnostic retains the high miss.
- [ ] Nobody has listened to the new rain; it was tuned by measurement.
- [ ] Seeing other live visitors: being built on `wip/visitors`, not yet on `main` or the preview.
- [ ] Waiting on the owner: licences for the class noise survey, the sky survey and the MBTA timetable; the softball, fence, gate and court-colour assumptions; Houghton's date (1898 or 1899); Slater's wall colour; how to refit the roofs against the outline offset.

## Decisions

- **Off-campus buildings:** town buildings become plain massing; College-owned ones are built properly.
- **Sounds:** birds, frogs, insects, water, rain and traffic are real recordings under open licences; the carillon and the train’s horn stay synthesised, and the rain is the recording alone, with no drops made in code (owner, 11 December 2026).
- **Hunnewell:** both gardens are wanted. The topiary garden across the lake is the one meant by "the Hunnewell garden".

## Open questions

- Professors' offices: generic offices by department, or named individuals' offices?
