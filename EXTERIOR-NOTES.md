# Exterior notes: the simulator compared with photographs

Written for the session that does the modelling. Each section names the
photographs used, the simulator viewpoint they were compared against, and the
differences worth acting on. Nothing here changes the model.

**No photographs are in this repository.** They are on the reference machine
under `~/Documents/wellesley-refs/<building id>/`, each folder with a
`sources.txt` giving every image's address, date and licence. The addresses
below are enough to find any of them again.

## Corrections — read this before anything below

This file was written from one viewpoint per building, the shipped `?facade=`
or `?visit=` view. That was the wrong method and it put wrong claims in here.
A second pass has since re-photographed the simulator **from the exact position
and heading of every reference photograph**, and the sections below have not yet
been rewritten against it.

- **Distrust every claim of the form "not visible in this view", "the lookout
  does not show X", or "X is missing".** Where a photograph showed something the
  simulator did not, the first pass could not tell whether the model lacked it or
  the camera was simply pointing elsewhere. Specifically re-check: Green Hall's
  tower and quad front, the Tower Court sundial, the Hazard Quadrangle turrets
  and gables, the Davis Museum oriel, and the Wang Campus Center roof.
- **Field-of-view was not matched.** The simulator renders 56° vertically, which
  at 1600 × 1000 is 80.8° horizontally. Street View shots were taken at 45°, 60°
  or 80°. Comparing them uncropped makes the model look undersized everywhere.
  The second pass crops each render by `tan(fov_photo/2) / tan(40.4°)`.
- **`green-hall` below is not Green Hall.** `dist/map-data.js` carries Green Hall
  and Founders Hall as a single 56-point outline, `geo.buildings[49]`, named
  "Green Hall and Founders Hall", and `dist/room-directory.js` points *both* ids
  at it. The green-hall survey therefore ringed the whole 79 m range. Read that
  section as covering the range, not the building.

### Where the second pass put its evidence

Outside the repository, on the reference machine:

- `~/Documents/wellesley-refs/sheets/<id>.jpg` — one comparison sheet per
  building, 1600 px wide, one row per compass side, photograph left and
  simulator right at matched field of view. Fifteen sheets.
- `~/Documents/wellesley-refs/<id>/` — the photographs and `sources.txt`.
- `~/Documents/wellesley-refs/_public-domain/<id>/` — 53 public-domain and
  openly-licensed historical images with `manifest.json`.
- `~/Documents/wellesley-refs/_details/` — close reference for two campus
  details: the Galen Stone Tower carriage arch, and the arch off College Road
  that students marked "9¾".

### Where the shipped field-guide views actually point

Measured from `exteriorLookouts`, not estimated. Several are aimed at a side no
reference photograph shows, which is worth fixing on its own account because
this is the view the public field guide presents.

| id | camera stands | distance | aims | pitch |
|---|---|---|---|---|
| green-hall | SE side | 32 m | NW | −4° |
| founders-hall | N side | 16 m | SSW | −15° |
| tower-court | N side | 52 m | SE | −8° |
| davis-museum | SE side | 41 m | NW | −4° |
| houghton-chapel | W side | 42 m | SE | −3° |
| whitin-observatory | SW side | 21 m | N | −11° |
| clapp-library | E side | 65 m | W | −10° |
| campus-center | N side | 75 m | S | −5° |
| science-center | NE side | 50 m | SW | −8° |
| alumnae-hall | E side | 60 m | W | −4° |

`galen-stone-tower`, `lake-waban`, `severance-green`, `botanic-gardens` and
`hazard-quadrangle` have no `?facade=` view at all: they are in `geo.landmarks`
but in neither `exteriorLookouts` nor the room directory, so `?facade=` falls
through to the directory dialog at [dist/app.js:578](dist/app.js:578).

## Tower Court lake stair planting

The owner's winter photographs look down to the columns and back up the flight. In the reverse view, low woody planting fills the bank behind the wall and around the mature trunks. Four irregular shrub groups now frame the west side of the upper stair. Their spread and species are approximate. The dry winter view retains dark foliage, and the settled-snow view picks out the upper leaves. A touch-emulated phone descended the 15 m approach and returned using the on-screen movement pad. The photographed bank is denser and includes taller saplings.

## Harris lower stair and Davis garage approach

At Harris, the July 2017 lower view shows a short stone flight between low stone cheeks before the turn into the brick-lined, covered stair. The model now has both flights, the wall rail and low planting along the retained edge. The measured path sets the endpoints. Riser heights and the planting extent are estimates. The path from the lower junction to the upper walk passed in both directions in first-person and third-person WebGL and on the Canvas map. [Lower Street View station](https://www.google.com/maps/@?api=1&map_action=pano&pano=2NDwV2Np6f2ARKI_xQSj_g&heading=313&pitch=3&fov=86)

At Davis Parking, the owner's view from the drive and the College photograph show dark reddish glass in horizontal bands, two vehicle bays, a tall narrow recess to their right and rooftop louvers. The model depicts the recess and louver tower in approximate dimensions. The right vehicle lane and the approach to the left lane were each walked out and back in WebGL and Canvas. The planted banks, curb edges and public pedestrian route still need work. [College photograph](https://wellesley-college.transforms.svdcdn.com/production/campus-map/Davis_parking_facility.jpg?w=740&h=494&q=90&auto=format&fit=min&dm=1709138663&s=cd57d111be1239f9818d444c09d17623)

## December 3 service courts and College Club bridge

**French Carriage House.** From across the shared driveway, three narrow upper sash turn the corner on the southeast wall. The northeast wall has narrower loft doors over broad carriage doors, with upper sash and paired low windows to either side. The game arrival faces those doors. The current resident entrance and rear are unverified. Compare the simulated view from (675, 537) toward (666, 546) with the [March 2025 Dover Road view](https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=42.2883029,-71.2968667&heading=267&pitch=0&fov=36).

**College Club bridge.** The owner’s two photographs show asphalt meeting the flagstone span between low stone parapets. A tree stands close to the President’s House abutment and a lamp marks the opposite approach. The 2021 ground returns resolve dry banks beside the paths. Compare both directions from (284, 425.9) and (281.7, 450).

**Physical Plant.** From (−227, −129), the brick screen is lower than the brick building behind it, with open sky above the yard. The 2025 aerial places two units on the small pad. From (−269, −67), three industrial hoods project over broad glazing and a shallow fourth hood shelters the west service doors. Exact equipment heights and present-day fixtures remain approximate. [North approach](https://www.google.com/maps/@?api=1&map_action=pano&pano=Zup6h7pSjYvd2Iji_5Vfsg&heading=180&pitch=0&fov=90) · [West approach](https://www.google.com/maps/@?api=1&map_action=pano&pano=mYp6c5awBiKmqqwg9VryDg&heading=66&pitch=0&fov=90) · [MassGIS aerial](https://tiles.arcgis.com/tiles/hGdibHYSPO59RG1h/arcgis/rest/services/Massachusetts_Aerial_Imagery_2025/MapServer/tile/20/388093/316587)

## December 3 landmark views

**Slater, from the Tupelo Lane approach.** The photograph shows a short flight of broad, pale steps between two dark rails. Above them, four columns frame a central door and a hanging lantern under the pediment. The previous preview showed a single slab. The repair restores four distinct risers, both rails, the lantern and the pale door surround. Walk from the path to the sill and back. The historical photograph establishes the arrangement and relative tones. The modeled dimensions are estimates. Repeat with `?facade=slater-international-center&season=autumn&light=day`, 1280 × 900. [Wellesley Historical Commission, Agora House, profile published November 2016](https://www.wellesleyma.gov/DocumentCenter/View/42745/PlaqueProfile_Agora)

**Slater, the owner’s ride up to the portico.** On preview `892fc4b` the owner rode a bicycle at the portico: the card read “Clapp Library”, the platform could be ridden through, it hung over the lawn, and the walk ran under it. The platform was a single slab seated at the height of the middle of the wall, with no footing for the walker, over a lawn that falls toward the lane. The stair rebuilt above answers those three: a landing on a block that reaches below the lawn, four risers, two rails and a walk that meets the toe of the lowest riser. What it left open were the four columns, which a walker or a bicycle passed through. They are now solid in the 3D view and on the map. The card named the nearest of thirteen atlas landmarks, and knew a door only for a walker on foot; it now names the building whose walls are nearest ([`dist/place-name.js`](dist/place-name.js)). Movement checked on foot and on the bicycle from each side by `tests/slater-portico-sides.test.mjs`: up and down the walk, across it, at the landing, the steps and a column from the lawn, and off the landing sideways. Repeat the owner’s two views with `?light=day&season=winter&at=-128.63,288.40,1.897,1.897,-0.30` and `?light=day&season=winter&at=-131.54,287.90,2.9,1.9,-0.05`, then press B. No photograph was used for this entry.

Slater’s walls were drawn pale blue-green (`#a3c5c6`). The College campus-map photograph of the entrance front now shows pale aqua stucco with white trim, and the walls are drawn `#a4d9da` (see the December 6 houses section).

**Pendleton West, facing the glazed wall from the east terrace.** Light rectangular pavers continue from the planting beds to the full-height glazing and the entrance. In preview `892fc4b`, a patch of brown lawn cut across the paving. The repaired view shows the slab joints continuing to the door. Repeat with `?facade=pendleton-west&season=winter&light=day`. The published view is higher than player eye level. It establishes the materials, paving and planting layout. [Architectural Record, November 2017, p. 107, photograph of the terrace](https://margueriterodgers.com/wp-content/uploads/2023/11/2017.11-Architectural-Record-Pendleton-West-Addition-and-Renovation-at-Wellesley-College-by-.pdf#page=5)

**Acorns, from the lake lawn.** The College photo shows the lawn meeting a short flight through a break in the terrace guard, with the dark screened porch behind it. The approach on preview `892fc4b` lifted the walker 1.74 m in one frame. After fitting the lawn to the toe of the stair, each rise is about 0.14 m and the walker stays grounded both ways. Repeat with `?facade=acorns-house&light=day` and walk from the lake lawn to the gap in the guard. Exact terrace dimensions remain estimates. [College photograph](https://www.wellesley.edu/ajax/campus-map/drawer/acorns) · [Studio Luz project photographs](https://www.studioluz.net/work/wellesley-college-acorns-house/)

**Global Flora, from the visitor courtyard.** In the architect's photograph the tapered glass pavilion has a pale circular base and two raised roof leaves. A timber screen and a long greenhouse sit behind it. The model captures that silhouette. The photographed border has rocks and mixed planting where the model shows a sparse, uniform strip. Repeat with `?facade=global-flora&season=winter&light=day&weather=clear`. The photograph does not show the visitor threshold. [Architect's courtyard photograph](https://cdn.prod.website-files.com/60806130363a84eb4f48a855/68e44403a941a444a341a727_Ext_Entry_JL_SMALL.jpg)

**Clapp Library, from the north lawn and the entrance walk.** The 2026 College photograph shows pale stone treads with darker risers and the turning ramp beside the planting bed. At the old lawn lookout the pre-renovation survey put a crest in front of the lowest tread. The modeled grade now slopes from the foot of the stairs toward the existing lawn. Only that short stretch is inferred. The seven steps and the separate ramp both lead to the same landing. The game controller reached the door from the lookout and retraced both routes. Repeat with `?facade=clapp-library&season=winter&light=day&weather=clear` or stand on the forecourt at `?at=-65.75,147.89,0.599,0.599,-0.10`. [Wellesley Magazine, summer 2026, entrance photograph](https://magazine.wellesley.edu/issues/summer-2026/reimagined)

At Clapp, a small tree rises from low planting between the ramp rail and the steps. Both the photograph and the saved winter game view place the bed there. In the leaf-on photograph, a larger canopy also hangs over the approach and dapples the pavement. Summer shade coverage is still open. [College entrance photograph](https://magazine.wellesley.edu/issues/summer-2026/reimagined)

**Ridgeway Apartments, from Norfolk Terrace.** At street level the two shingled wings frame an open, stacked gallery. The model now has the brick arches under it, a fieldstone base along the slope and groups of pale sash windows. From the road the player can follow the entrance walk, climb five risers and cross the sheltered game threshold in the 3D and map views. The exact resident door and stair dimensions remain uncertain. Repeat with `?facade=ridgeway-apartments`. [July 2022 Street View from Norfolk Terrace](https://www.google.com/maps/@?api=1&map_action=pano&pano=YYXjcZ0gcIg_LOnfhBX-eg&heading=75&pitch=0&fov=90)

## How the comparison was made

The original 15-site pilot used the method below. For current passes, follow the [exterior review instructions](tools/dev/README.md#exterior-review-batches).

- The simulator was served from `dist/` and photographed with Playwright and
  Chromium at 1600 × 1000, ten seconds after load, at `?facade=<id>&light=day`
  or `?visit=<id>&light=day`. Headless Chromium on this machine renders through
  ANGLE/Metal, so these are real GPU frames, not software fallbacks.
- References come from three places: Wikimedia Commons; the College's own
  campus-map drawer, `https://www.wellesley.edu/ajax/campus-map/drawer/<slug>`;
  and the Google Street View Static API. All requests used the client name
  `WellesleySimulatorReferenceCheck/1.0 (https://wellesleysimulator.katswint.com)`
  at no more than one a second. Nothing refused a request.
- Street View was checked on **all eight sides** of each building: the outline
  from `geo.buildings` was walked, a probe placed 25 m beyond it in sixteen
  directions, and the nearest panorama on each compass side photographed facing
  the building centre. Sides with no panorama are named in each entry; Street
  View only exists where the camera went, so building backs and enclosed
  courtyards are often blank.

**Source note example.** Pendleton Hall’s middle Academic Quad entrance, from the public path at 42.2938591, −71.305713, facing northeast (47°). Google Street View, July 2017, shows the diamond-glazed doors recessed behind a pointed stone arch and a flush paved landing. The steps farther east serve a separate door. The recess conceals the interior floor beyond the threshold. [Verified panorama](https://www.google.com/maps/@?api=1&map_action=pano&pano=DXpYl-jmYeRBM5JVbdibsA&heading=47&pitch=-7&fov=95)

## Named outdoor spaces

The December 2 review of build `6574295` started with places named by the College. The building-footprint audit and the roof comparisons cover different questions. The same building can have a recognizable front and an incomplete garden behind it.

For each precinct, list the neighboring courts, terraces, greens, stairs and entrances from the College map, landscape plans or a current visitor guide before opening the model. Check the location and date of the source, then record what a walker would recognize. Compare one eye-level view approaching the place and one from inside looking back. Follow the approach to the far end, including the landing or door. Record which features were visible in the source, which appear in the build, and anything obscured or unlocated. A roof comparison, an unobstructed route or a nearby landmark label can support its own finding. Leave the visual review open until the identifying features have been compared at the site.

| Place | Evidence in the release candidate | Question for the next walk |
| --- | --- | --- |
| Jane Freund Harris Courtyard | The enclosed lawn, drives and arches have geometry and traversal tests. The garden's stone seating and planting did not have their own comparison. | Match the restored garden from an arch and from the seating area. The campus photo tour shows a separate narrow stair. Its precise location is still open. [College photograph, item 133](https://magazine.wellesley.edu/issues/fall-2025/129-136-woods-and-waters) · [Campus photo tour](https://storymaps.arcgis.com/stories/f68a522666724cf4ae3e6e9e23b5b7eb) |
| Founders Terrace | The landscape plan identifies a separate terrace beside Founders and describes stone, bluestone and lawn. The previous check of the east retaining wall leaves the terrace itself unverified. | Compare its lawn panel, edge and grade with a current photo from the terrace. Use the historic drawing to identify the place. [College landscape plan, p. 15](https://www1.wellesley.edu/sites/default/files/assets/departments/facilities/files/1998_landscape_master_planpt2.pdf#page=15) |
| Alumnae Valley | The map identifies the valley and a modeled walk follows the lawn between Wang and Alumnae Hall. The separate Wang review covered the building and its entrance. | From the valley path, compare the wet meadows, shallow marshes and their relationship to the playing field. [College landscape photograph, item 134](https://magazine.wellesley.edu/issues/fall-2025/129-136-woods-and-waters) |
| Davis–Jewett museum court | The court and upper landing have measured terrain profiles, a walk test and a check on the Collins café planting. | Keep the view into the court and the return climb in the same review as the buildings. [Davis Museum and Cultural Center](https://www.wellesley.edu/davismuseum/about/building) |
| Edible Ecosystem Teaching Garden | Individually modeled beds, stone edging, planting and clear path centers have tests. | Check the visitor's view into the beds from the entrance when updating the plantings. [College garden photograph, item 135](https://magazine.wellesley.edu/issues/fall-2025/129-136-woods-and-waters) |

The follow-up compared Harris from its drive arch and from the garden seat, then walked both approaches in 3D and on the 2D map. The jointed paths, backless stone seat and low perimeter beds now frame the lawn. The small stair in the Paulson tour still needs a location. The tour audit also identified the missing classroom stones and white oak, and dated the old woodland labyrinth using the College’s 2022 garden map. The field guide provides a walking view at each of the tour’s eight places.

### Follow-up walk from Founders to Alumnae Valley

**Founders Terrace.** From the Rhododendron Dell path, a narrow stone flight with iron handrails rises to a landing. The terrace extends left and the green door at the top of the steps to the right enters Founders on its second floor, as Kat identified. The 2017 panorama shows the approach and her winter photograph supplies the doorway detail. The 2021 USGS ground survey puts the landing about 4.1 m above the lower path. The threshold is modeled about 1.7 m higher, using the adjacent window rows to estimate the second-floor level. The tread count and the outline of the bluestone walk remain approximate. [South approach panorama](https://www.google.com/maps/@?api=1&map_action=pano&pano=sfsClFtDHjymJMvGPe5ytw&heading=354&pitch=12&fov=60) · [College landscape plan, p. 15](https://www1.wellesley.edu/sites/default/files/assets/departments/facilities/files/1998_landscape_master_planpt2.pdf#page=15) · [USGS elevation survey](https://s3-us-west-2.amazonaws.com/usgs-lidar-public/MA_CentralEastern_1_2021/ept.json)

**Harris Courtyard stair.** The 2017 photograph looks down a narrow stair between brick walls toward a small, daylit arch. The upper landing photograph and the master plan do not locate the lower exit. Keep the documented broad service drive open. A view of the upper stair together with an identifiable courtyard window or of the lower landing from outside would place it. [Paulson photo tour](https://storymaps.arcgis.com/stories/f68a522666724cf4ae3e6e9e23b5b7eb) · [Stair photograph](https://www.arcgis.com/sharing/rest/content/items/f68a522666724cf4ae3e6e9e23b5b7eb/resources/1590509841955.jpeg) · [Broad drive photograph](https://commons.wikimedia.org/wiki/File:Passage,_Green_Hall,_Wellesley_College,_Wellesley_MA.jpg)

**Alumnae Valley.** The eastern path previously looked across bare turf to an isolated round pond. The restoration drawing places a continuous cattail marsh around that basin, alongside meadow slopes and a mown events lawn. The 2025 aerial shows the beds bending southwest toward Lake Waban. The model now distinguishes the tall seed spikes around the open water from lower grasses on the two adjacent slopes. Eye-level comparisons used the east and south paths and the western mound crossing. Walking checks covered eleven path segments in both directions in WebGL and the 2D map. The amphitheater seating and the small outlet near the lake remain separate work. [Landscape architect’s plan and 2020 photograph](https://www.mvvainc.com/projects/alumnae-valley-landscape-restoration) · [College landscape photograph, item 134](https://magazine.wellesley.edu/issues/fall-2025/129-136-woods-and-waters) · [Spring 2025 aerial](https://www.mass.gov/info-details/massgis-data-2025-aerial-imagery)

## Second building photo pass

Three reviewers compared 15 buildings outside the original 15-site pilot against the shipped campus at `162d12f`. Thirteen had a usable ground-level comparison on at least one identified elevation. Shepard’s identification is provisional, and Fiske still needs a contemporary ground photograph. Records below describe the shipped baseline.

| Building | Eye-level finding and next correction |
| --- | --- |
| Stone–Davis Hall | The College Road entrance lacks the low glazed dining rotunda, scalloped rim, limestone portal and railed stair. Triangular roof fins obscure the dormitory gables. The lake side needs another ground view. [Reference](https://www.wellesley.edu/life-at-wellesley/housing) |
| Lake House | Two oblique views establish dormers, a tall chimney and arched ground-floor sash along the drive. The simulator gives that elevation rectangular windows and a flush doorway. The west elevation remains open. [Reference](https://commons.wikimedia.org/wiki/File:Wellesley_College_Lake_House.jpg) |
| McAfee Hall | The court photograph shows an open canopy on slender posts and a turnaround with a planted island. The game presents glass and lawn at the approach. Check the clear route before reshaping it. [Reference](https://www.wellesley.edu/life-at-wellesley/housing) |
| Harambee House | The south portico’s columns read correctly. The front photograph shows steps and black rails where the game carries the lawn up to the columns. Other elevations need photographs. [Reference](https://www.wellesley.edu/ajax/campus-map/drawer/harambee-house) |
| Weaver House | The College admissions photograph shows a deeper raised portico, stone steps, dark rails and stone base. The game presents a shallow step in grass. Dormers and roof transitions also differ. [Reference](https://www.wellesley.edu/admission-aid/connect-with-wellesley/on-campus/directions-and-parking) |
| Acorns House | The lake elevation needs the raised terrace, balustrade and screened porch. The game draws individual windows and carries the grass to the wall. Two sources cover this elevation. [Reference](https://www.wellesley.edu/ajax/campus-map/drawer/acorns) |
| Munger Hall | The courtyard stair turns toward a raised central landing with an iron panel. The game drew broad straight flights; the stair is now rebuilt from this photograph and the 2021 survey, as recorded under [December 3 court stair, window bases and raised edges](#december-3-court-stair-window-bases-and-raised-edges). The south face remains unverified. [Reference](https://www.wellesley.edu/life-at-wellesley/housing) |
| Bates Hall | From the east lawn, the base alternates stone and tall glazed bays and meets a planted terrace. The game repeats a low glass ribbon. The west-side entrance needs its own current photo. [Reference](https://www.wellesley.edu/life-at-wellesley/housing) |
| French House | The approach has a projecting polygonal bay, grouped windows and a paved forecourt. The game repeats small windows and lawn. Only the forecourt elevation was matched. [Reference](https://www.wellesley.edu/ajax/campus-map/drawer/french-house) |
| Shakespeare House | The front dormers read well. The rear gable needs the broad multipane window and radiating timbers seen in the June 2006 photographs, subject to a current check. [Reference](https://commons.wikimedia.org/wiki/File:Wellesley_College_Shakespeare_House_front.jpg) |
| Tau Zeta Epsilon | The tower and door read well. Window shutters and the raised brick terrace are missing in the matching view. The second side is partially visible. [Reference](https://www.historicnewengland.org/explore/collections-access/gusn/303318) |
| Cheever House | The paired chimneys and arched window align. The front portico, cornice, small drive-side balustrade and curved paved approach remain simplified. [Reference](https://theswellesleyreport.com/2015/04/wellesley-trails-walk-on-may-2-cheever-house-sudbury-path/) |
| Homestead and Instead | The 2017 College image shows a projecting central entrance and different porches on the two houses. The model repeats the same porch. A post-2018 photo is needed for present finishes. [Reference](https://www1.wellesley.edu/reslife/residencehalls/instead_ins_) |
| Shepard House | Partial identification at 668 Washington Street. A hedge and the small, unnamed College photograph limit comparison to the broad gabled silhouette. [Reference](https://sites.google.com/wellesley.edu/faculty-housing/faculty-housing-facilities/apartment-buildings) |
| Fiske House | The labeled January 2013 street photograph confirms the pale main block, darker mansard, shallow cap, brick chimney and projecting cornice. The entrance and north wing need a current ground reference. [Street photograph](https://wellesleyhistory.wordpress.com/2013/01/18/original-hunnewell-schools/) |

The Weaver House follow-up restored the raised front landing, steps and side rails visible in the College Admission photograph. The public-map wheelchair-access point and the photographed steps have separate arrival positions. The height and tread dimensions are estimates. [Admission photograph](https://www.wellesley.edu/admission-aid/connect-with-wellesley/on-campus/directions-and-parking)

The College’s 1998 building study dates both Stone–Davis dining rotundas to 1964. The 23-point OpenStreetMap outline entered the map in 2009, credits 2008 aerial imagery and gained its name in 2013. Both round roof centers also fall outside the state and College polygons, which share a 2011 imagery source and structure ID. The 2025 aerial locates both pavilions and their link. The follow-up restored them and the photographed north entrance, and removed the spurious slate fins. Individual dormers and the approach planting still need ground references. [OSM edit history](https://www.openstreetmap.org/way/43360047/history) · [College building study](https://www1.wellesley.edu/sites/default/files/assets/departments/facilities/files/1998_landscape_master_planpt2.pdf#page=143) · [College GIS outline](https://services1.arcgis.com/rYdMz5wrhDgWXPFk/arcgis/rest/services/Wellesley_College_Buildings/FeatureServer/0/13)

### Campus footprint check

Spring 2025 aerial overlays covered the 75 sites in the campus footprint and named-building inventory. Waban House’s rectangular survey envelope cuts across the east and south roof edges. At Freeman, Bates and McAfee, several parallel wings show a similar apparent westward shift. Register the taller buildings against ground control before tracing new walls. Whitin House demonstrates a date change already handled in the game. Its historic outline covers the current garden clearing. This review started at mapped structures. Detached buildings absent from the inventory require a separate sweep. [MassGIS aerial](https://www.mass.gov/info-details/massgis-data-2025-aerial-imagery) · [Town demolition permit](https://www.wellesleyma.gov/Archive/ViewFile/Item/663)

## Third building photo pass

The same shipped campus at `162d12f` supplied all game views. Ten buildings have an aligned ground-level photograph, including Slater’s historic view. Butler has a same-side aerial. The remaining four comparisons have limitations of distance, viewing direction or coverage.

| Building | Finding from the photographed view |
| --- | --- |
| Billings Hall | The front’s paired turrets, projecting bays and stepped gables have considerably more relief than the game facade. [College front photograph](https://www.wellesley.edu/ajax/campus-map/drawer/billings) |
| Schneider Center | The glazed entrance canopy and layered roof around it are the most visible differences on the approach. [College exterior](https://www.wellesley.edu/ajax/campus-map/drawer/schneider) |
| Collins Cinema | Compare the corner café entrance, canopy and seating from the plaza before revising the upper brickwork. [College photograph](https://www.wellesley.edu/ajax/campus-map/drawer/collins) |
| Kao Health and Counseling Center | The contemporary facility and neighboring cottage are present. The entrance canopy and paved terrace need another detail pass. [College project photograph](https://www.wellesley.edu/news/a-new-home-for-health-care-and-counseling) |
| Physical Plant | The chimney and main mass read. Identify which elevation contains the photographed vestibule before changing its openings. [College photograph](https://www.wellesley.edu/ajax/campus-map/drawer/physical-plant-building) |
| Casa Cervantes | The front cross-gable and recessed porch are more modest than the game’s tall, flat gable. [College front photograph](https://www.wellesley.edu/ajax/campus-map/drawer/casa-cervantes) |
| President’s House | The yellow-white cornice, roof fittings and raised terrace differentiate the front from the rectangular model. [College lawn view](https://www.wellesley.edu/ajax/campus-map/drawer/presidents-house) |
| Freeman Hall | The courtyard photo shows the relationship between the brick slab and lower glazed pavilion. Check their alignment on the shared footprint. [College courtyard photo](https://www.wellesley.edu/ajax/campus-map/drawer/freeman-hall) |
| Nehoiden Golf House | The sixth-fairway photograph shows the hipped roof and open porch at a distance. It cannot confirm joinery or the entrance geometry. [Club course photograph](https://nehoidengolf.com/sites/default/files/nehoiden_web_tour6th_1300px.jpg) |
| Child Study Center | The Page Building’s northwest stair, columns, transom, double door, toe paving and flanking planting follow the photographed approach. Verify the outer footway connection, side and rear. [College entrance photograph](https://www.wellesley.edu/ajax/campus-map/drawer/child-study-center) |
| Butler Boathouse | The lake-facing roof peaks read. Compare the proportions and arrangement of the two separate dock systems before changing the launch area. Boat locations in the reference are seasonal. [Athletics facility photographs](https://wellesleyblue.com/facilities) |
| Keohane Sports Center | The current green-framed entrance and the existing lawn-side game view face different elevations. A camera on the same approach is needed. [College entrance photograph](https://www.wellesley.edu/ajax/campus-map/drawer/keohane-sports-center) |
| Wellesley College Club | A venue photograph shows a furnished lakeside terrace. Match the terrace to an identifiable exterior wall before adding it. [Venue photographs](https://www.wedding-spot.com/venue/2272/wellesley-college-club/) |
| Slater International Center | An Agora-era photograph shows full-width entrance steps and a roof balustrade. Verify which details survive today. [Agora Society archive](https://theagorasociety.net/about) |
| Zeta Alpha House | The portico’s raised floor, broad steps, and glazed sidelights stand out in the society’s front photograph. [Society photograph](https://www.societyzetaalpha.org/alumnae) |

## Fourth building photo pass

The comparison uses five game views of each of fifteen more sites on the published build `162d12f`. Ten have ground-level or historic comparison images. The other five have aerial or site evidence only.

| Sites | Findings |
| --- | --- |
| Waban House, East Lodge, West Lodge, Cedar Lodge, Dower/Orchard | Waban’s rectangular outline cuts across the photographed roof and omits its projecting porch and bay. Check Waban first. East Lodge has a steep historic gatehouse roof. Trees obscure much of the modern elevation. Dower’s two-level porch reads clearly in the College photograph. Cedar’s elevation remains unverified. [Waban street reference](https://www.niost.org/Table/About-Us/) · [Gatehouse photographs](https://wellesleyhistory.wordpress.com/2014/01/30/the-gates-of-wellesley-college/) · [Dower Hall](https://www1.wellesley.edu/reslife/residencehalls/dower_hall_dow_) |
| Hallowell House, Horton House, Ridgeway Apartments, Nehoiden House, French House Carriage House | The first two have partial facade matches. Evidence for the other three resolves the roofs and sites only. [Faculty housing photographs](https://sites.google.com/wellesley.edu/faculty-housing/faculty-housing-facilities/apartment-buildings) |
| Davis Parking Facility, Services Building, Wellesley Community Children’s Center, Simpson Cottage, Weston Terrace west row | Check the drive-through opening at Davis Garage and the projecting front tower and entry canopy at Simpson Cottage. Weston Terrace still needs a ground photograph. [Davis Garage](https://www.wellesley.edu/ajax/campus-map/drawer/davis-parking-facility) · [Simpson Cottage](https://www.wellesley.edu/ajax/campus-map/drawer/wcw) |

### Corrections on the fidelity branch

The Billings production screenshot confirmed the paired conical caps already existed. The revision wraps windows and brick bands around the bays, gives the five front gables depth and separates the two high roof ranges from their low connector. The gable returns and ridge heights are estimates from the front photograph, survey and aerial. At Collins the signed glass corner and canopy were already present. Two groups of café seats now stand beside the planted area. [Billings front](https://www.wellesley.edu/ajax/campus-map/drawer/billings) · [Collins Cinema](https://www.wellesley.edu/ajax/campus-map/drawer/collins-cinema)

## Two things to know before reading

- **Most Commons coverage is a single photographic run on 2 July 2011** (the
  `DSC096xx`–`DSC097xx` series, public domain). It is fourteen years old. For
  buildings unchanged since, that is fine; it is called out where it is not.
- **The College's campus-map photographs cannot be dated reliably.** The CDN
  timestamp is an upload date. Where the file name carries one
  (`CPA_20171018_…`) the entry uses it; otherwise the date is unknown. The CDN
  rejects any size above 740 px wide, so those are low-resolution references.

---

## Galen Stone Tower

**References**
- [Commons, 2 July 2011](https://commons.wikimedia.org/wiki/File:Green_Hall_-_Wellesley_College_-_DSC09622.JPG) — the crown from below, south-west corner. The decisive reference.
- [Commons, 22 June 2006](https://commons.wikimedia.org/wiki/File:Wellesley_College_Green_Hall_tower.jpg) — full height from the Academic Quad, west side.
- Street View, July 2017, all eight sides; the W and N panoramas see the tower above Green Hall's roof.

**Viewpoint compared:** `?visit=galen-stone-tower` (the landmark has no `?facade=` lookout). `?facade=green-hall` does **not** show the tower at all.

**Crown pass:** The pinnacles and finials have been rebuilt, and the parapet
now has dark diamond brickwork and narrow blind stone lights between the piers.
The 2011 photograph places these in the band immediately above the belfry arch;
the pattern is repeated around all four faces. The belfry head also has modeled
stone tracery. The relief is an approximation of the carving at this scale.

**Confidence:** high for placement and silhouette; moderate for the fine carved
detail. Compare the close photograph and the Jewett stairs view when revisiting.

---

## Green Hall

**References**
- [Commons, 12 April 2014](https://commons.wikimedia.org/wiki/File:Green_Hall,_Wellesley_College,_Wellesley_MA.jpg) — the Academic Quad (west) front, the full range with the tower.
- [Commons, 2 July 2011](https://commons.wikimedia.org/wiki/File:Green_Hall_-_Wellesley_College_-DSC09687.JPG) — an oriel and stonework close up.
- [College campus map](https://www.wellesley.edu/ajax/campus-map/drawer/green-hall) — the Academic Quad in winter, date unknown.
- Street View, six sides (N, NE, E, S, SW, W; July 2017 to September 2019). **No coverage SE or NW.**

**Viewpoint compared:** `?facade=green-hall`, with `?visit=green-hall-drive` for the rear.

**Differences, biggest first**

1. **`?facade=green-hall` points at the wrong elevation.** The lookout stands
   south-east of the building and shows the courtyard side. Galen Stone Tower
   and the Academic Quad front — the two things that identify Green Hall in
   every published photograph — are not in the frame. If one lookout per
   building is meant to be the building's portrait, this one should be moved
   round to the quad.
2. **No carved frieze under the eaves.** A continuous band of stone blind
   arcading with small carved panels runs the whole length of the real range
   immediately below the eaves, above the top row of windows. The simulator has
   bare brick there.
3. **The dormer windows are a quarter of the size they should be.** Each real
   dormer is a brick parapet gable with stone coping containing a tall two-light
   mullioned window with a transom, filling most of the gable. The simulator
   draws a plain triangular gable with one small square sash near its apex.
4. **The windows have no stone mullions.** The real elevation is glazed in
   groups of four or five lights divided by stone mullions and transoms, with
   carved stone panels between the tiers. The simulator draws separate
   rectangular sashes with a flat pale surround and nothing between them.
5. **The roof is too dark.** The real slate is a pale grey-green, light enough
   to read against a blue sky; the simulator's is a dark neutral grey that makes
   the roof the heaviest part of the elevation.

**What matches:** the three-storey height, the brick colour, the spacing and rhythm of the dormers along the roof, and the pointed-arch service passages at the rear.

**Confidence:** high for the frieze, dormers and mullions, all square on in the 2014 photograph. Medium for the roof colour, which varies with weather and exposure between the sources.

---

## Tower Court

**References**
- [College campus map](https://www.wellesley.edu/ajax/campus-map/drawer/tower-court) — the courtyard looking west, **18 October 2017** (from the file name `CPA_20171018_ACH_TowerCourt_0534.jpg`). Almost exactly the simulator's viewpoint.
- [Commons, 2 July 2011](https://commons.wikimedia.org/wiki/File:Tower_Court_complex_-_Wellesley_College_-_DSC09656.JPG) and [the carriage doorway](https://commons.wikimedia.org/wiki/File:Tower_Court_complex_-_Wellesley_College_-_DSC09661.JPG) — stonework close up.
- Street View, four sides (N, NE, SE, W; July 2017 to January 2019). **No coverage E or S**; the SW panorama exists but the Static API refuses it (HTTP 403 on repeated attempts), so that side was not photographed.

**Viewpoint compared:** `?visit=tower-court`, which lands in the courtyard within a few metres of the College photograph. `?facade=tower-court` shows only the carriage entrance.

**Differences, biggest first**

1. **No dormers in the courtyard roofs.** Both long ranges facing the courtyard
   carry a continuous row of steep gabled dormers in their slate roofs — five or
   six are visible along the Claflin range alone before it is cut off by the end
   pavilion. The simulator's roof slopes are entirely blank; only the end gables
   break the line.
2. **The slate roofs are too shallow.** In the photograph the roof occupies
   roughly the top third of each range's height and is a dominant surface. In
   the simulator it is a thin cap barely visible above the eaves, so the ranges
   read as flat-topped brick boxes.
3. **No sundial on the courtyard lawn.** The College photograph shows a pale
   stone sundial on a pedestal standing on the lawn right of the central path.
   The simulator's lawn is empty across its whole width.
4. **The central tower is short.** The limestone centre block should rise
   clearly above the ridges of the flanking brick ranges; in the simulator its
   parapet sits at about the same height as the neighbouring gable apexes.

**What matches:** a great deal — the U-plan around the lawn, the stone-fronted centre, the stepped stone-capped end gables, the green copper lanterns on the pavilion ridges, the stone banding and carved shield panels, the blind tracery band near the top of the tower, and the pointed Claflin footway arch at the left.

**Confidence:** high. The College photograph is two months newer than the Street View run, square on, and taken from within a few metres of the simulator's own camera.

---

## Lake Waban

**References**
- [Commons, 22 June 2006](https://commons.wikimedia.org/wiki/File:Wellesley_College_Boathouse.jpg) — the boathouse and the open water, from the east shore.
- [Commons, 18 April 2016](https://commons.wikimedia.org/wiki/File:Wellesley_College_(26110430823).jpg) — the lake with the campus behind.
- Street View, six sides (January 2019 to August 2020 and July 2017). **No coverage S or SW** — the southern shore is private land.

**Viewpoint compared:** `?visit=lake-waban`.

This is water, not a building, so there is no facade to compare. Three things a modeller could act on:

1. **The water is opaque.** The simulator's surface is a flat, even teal-green
   with no reflection. In every photograph the lake reads as a darker
   slate-blue-grey and carries a clear inverted image of the far treeline near
   the shore, fading to sky colour further out.
2. **The far shore is one height.** The simulator draws the opposite bank as a
   continuous band of near-identical trees at a single height. The photographs
   show a broken treeline with taller conifers standing well clear of the
   deciduous canopy, and roofs visible among them on the north shore.
3. **No boathouse in this view.** The boathouse, with its row of four gabled
   bays and the floating dock running out from it, is the one built thing that
   fixes the lake's scale in the 2006 photograph. It is modelled — see
   `?visit=butler-lakefront` — but is not visible from the landmark's own
   arrival point.

**Confidence:** medium. Street View never reaches open water here, so the comparison rests on two Commons photographs, the more useful of which is from 2006.

---

## Davis Museum

**References**
- [Commons, 4 June 2004](https://commons.wikimedia.org/wiki/File:Davis_Museum_at_Wellesley_College.jpg) — the plaza (south-east) front square on, CC0.
- [College campus map](https://www.wellesley.edu/ajax/campus-map/drawer/davis-museum) — the same front, date unknown.
- Street View, six sides, all July 2017. **No coverage E or W.**

**Viewpoint compared:** `?facade=davis-museum`.

**Differences, biggest first**

1. **The oriel does not project.** High on the brick face the real building
   carries a canted bay window in dark metal and glass, standing roughly a metre
   clear of the wall with a visibly sloped underside — it is the one incident on
   an otherwise blank elevation. The simulator draws a flat dark rectangle flush
   with the brickwork.
2. **The lower block is the wrong colour.** The real base under the gallery is
   smooth pale grey limestone, clearly cooler than the brick above it. The
   simulator draws it in a warm beige-green that reads as a third material
   rather than stone.
3. **The sawtooth roof lights sit directly on the roofline.** In the
   photographs the five monitors rise behind a flat parapet with a visible gap
   between parapet and glazing, and their steep faces are glazed while the
   slopes are clad. The simulator draws five solid grey triangles springing
   straight from the edge of the roof.

The plaza now has one recessed glazed public entrance beside the breezeway, fixed glazing over a visible pale plinth, jointed aggregate paving, deciduous island planting and a climber on the pale return wall. The Davis and Collins directory approaches were walked to their own thresholds and back in both renderers. The photographed arrangement supports these features. Exact recess and plinth dimensions, species, dated climber coverage and accessible sidewalk tie-ins remain open. [College entrance photograph](https://wellesley-college.files.svdcdn.com/production/davismuseum/Visit.jpg) · [Architect’s plaza photograph](https://rafaelmoneo.com/wp/wp-content/uploads/2016/11/0859-06web.jpg)

**Confidence:** medium. The square-on reference is from 2004 and the College photograph cannot be dated; Street View has no panorama on the east or west side, so only this one elevation was really checked.

**Davis and Jewett yard wall, December 2026.** The July 2017 drive panorama at the north-west corner of the yard, turned north-east, shows a board-formed concrete retaining wall with a pipe rail along the yard's north edge: about 0.45 m high where it starts at the curb, then 1.25 m, then a 2 m block at Jewett's north-west corner. Beside that block six concrete risers with a rail on each side climb to a loading dock about a metre high with black bumpers, which runs along Jewett's lower west wall under the white double doors. The 2 m survey grid ramped from the flat yard up the bank across the wall's line, so the yard tilted up into a lawn. The yard is now graded to a plane fitted to the survey's own yard points, the wall, rail, dock and steps are drawn (`dist/yard-walls.js`), the ramp in front of the wall is not drawn, and the wall and the dock face stop a walker. The heights are estimates from the photograph. Jewett's double doors are still seated at the yard (`dist/jewett-arts.js`), so the dock covers their lower metre until they are raised to it. [Drive panorama, July 2017](https://www.google.com/maps/@42.293899,-71.307037,3a,80y,60h,85t)

---

## Houghton Memorial Chapel

**References**
- [Commons, 2 July 2011](https://commons.wikimedia.org/wiki/File:Houghton_Memorial_Chapel_-_Wellesley_College_-_DSC09615.JPG) — the lower entrance off Peace Plaza, seen from the west/southwest, with the sanctuary entrance to its left.
- [Commons, 2 July 2011](https://commons.wikimedia.org/wiki/File:Houghton_Memorial_Chapel_-_Wellesley_College_-_DSC09617.JPG) — the entrance front, the gable and its porch.
- [Commons, 2 July 2011](https://commons.wikimedia.org/wiki/File:Houghton_Memorial_Chapel_-_Wellesley_College_-_DSC09620.JPG) — the steeple close up.
- Owner-supplied night photograph (date unspecified): the entrance gable has a Gothic window above the doors; the dark steeple rises to the viewer’s right, and the lower right-hand entrance and stepped flank sit in pools of lamplight.
- Street View, seven sides (September 2012 to August 2020). **No coverage NW.**
- The College campus map has no drawer page for the chapel; several likely slugs all return HTTP 500.

**Viewpoint compared:** `?facade=houghton-chapel`, looking across the west approach toward the west gable and crossing. The previous station aligned the gable with the steeple and concealed its lantern.

**December 3 preview.** From the west walk at (35.98, 180.03), the July 2017 panorama shows two flights up to the door with an intermediate landing, a central iron handrail and shrubs beside the stair. The old two-riser stair ended before the bank. The lower flight now descends from 39.06 m to 37.59 m and meets the surveyed approach. Its nine risers and the ironwork dimensions are estimates. A normal walk climbed and descended the clear lane beside the rail in WebGL and Canvas. [West stair panorama](https://www.google.com/maps/@?api=1&map_action=pano&pano=v0esShkPK99zMgjPaJUuHw&heading=117&pitch=0&fov=65)

From the east lawn, the July 2011 photograph shows five tall lights below cusped stone tracery and a quatrefoil. Four dark glazed doors stand under a divided transom. The photographed mature canopy frames the walk and shrubs mass to the left of the door. The summer comparison at (106.8, 204.1) showed the new glazing, stonework and planting and the flush path into the east entrance. The west, east and north models share the gable motif visible in the archived ground views. Individual carvings and the full flank window arrangement still need closer comparisons. [East entrance photograph](https://commons.wikimedia.org/wiki/File:Houghton_Memorial_Chapel_-_Wellesley_College_-_DSC09617.JPG)

On the short west-facing return south of the sanctuary gable, the 2011 ground photo and west Street View show a round, shadowed opening below a straight pale cap. The crypt plan and the College’s visitor directions identify this as the lower Multifaith Center entrance from Peace Plaza. A brick-colored apron now connects the west walk and the southern bend to that door at its existing position. A short masonry edge borders the planting. Compare the dark opening and the shrub bank from the west walk. The leaf details, exact edge profile, upper openings and the stair connection beyond the bend still need closer photos. [West ground photograph](https://commons.wikimedia.org/wiki/File:Houghton_Memorial_Chapel_-_Wellesley_College_-_DSC09615.JPG) · [Crypt plan, figure 11](https://www.livenarch.org/dosya/site/labook2019-2.pdf#page=536) · [College visitor directions](https://sites.google.com/wellesley.edu/chapel-reservations/home)

**December 6 window count.** The east side of the north arm, between the east transept and the north gable, shows in the July 2017 east panorama and the September 2012 north-east one: three tall single lancets on a string course in its southern half, then, near the north gable, a lower three-light traceried window with a small light over it. The model had drawn three evenly spaced generic lancets in one row on each side of the arm. Both 15 m sides now carry the photographed layout (the west side as its mirror; the 1989 form gives the nave its windows in threes, and no panorama reaches the north-west). The transepts' north faces, the apse and its side chambers keep the generic lancets: trees hide them in every panorama. [East panorama](https://www.google.com/maps/@?api=1&map_action=pano&pano=sDDr5YyWVweMUqygLUpFYA&heading=278&pitch=12&fov=60)

---

## Whitin Observatory

**References**
- [Commons, 2 July 2011](https://commons.wikimedia.org/wiki/File:Whitin_Observatory_-_Wellesley_College_-_DSC09779.JPG) — all three domes from the north-west drive.
- [Commons, uploaded 15 November 2021](https://commons.wikimedia.org/wiki/File:Whitin_Observatory_c.2011.jpg) — the marble wall and two domes close up.
- [College campus map](https://www.wellesley.edu/ajax/campus-map/drawer/whitin-observatory) — the three domes in sunlight, date unknown.
- Street View, three sides only (N, S, NW; July 2017 and February 2019). **No coverage NE, E, SE, SW or W** — the observatory sits inside woodland away from any drive.

**Viewpoint compared:** `?facade=whitin-observatory`, with `?visit=whitin-exterior` for the north-west.

**Differences, biggest first**

1. **The whole building is the wrong colour.** The walls are white Georgia
   marble and the domes are white-to-silver painted metal; against grass and sky
   the building reads as the brightest thing in view. The simulator draws walls
   and domes alike in a single flat warm beige, so it reads as a cream stucco
   building.
2. **The domes are too shallow and have no ribs.** Each real dome is close to a
   full hemisphere, roughly as tall as half its own width, and is built of
   vertical ribbed metal segments that cast strong shadows. The simulator's are
   low smooth caps about half that height with no ribs.
3. **The marble wings have no order.** The 1900 and 1906 wings carry pilasters
   and a low pediment. The simulator's wall planes are flat, with no pilaster,
   cornice or pediment anywhere.
4. **The windows are the wrong shape.** The real openings are tall divided sashes
   roughly twice as tall as wide, with projecting stone sills and surrounds. The
   simulator draws small near-square openings flush with the wall.

**What matches:** the number and arrangement of the three domes — small to the north-west, medium at the centre, large on the east drum — the dark shutter slot at the top of each, the vertical panel lines of the large drum, and the low flat-roofed connecting range between them.

**Confidence:** high on colour and dome profile, which are unmistakable in all three photographs. Medium on the window count, because the 2011 photograph is oblique and summer growth hides the lower wall.

**Whitin Observatory, December 2026 count.** The September 2012 panorama from the south drive shows the west wing's front as a window, a recessed door up a few steps and a second window, which the simulator already has; then a short link under a lower metal roof with three lights, a narrow one either side of a wider one; then the centre block with one tall sash, and the ribbed drum and the glass wing beyond. The simulator drew the link as blank stone; it now has the three lights. The centre block also shows a basement light behind a railing, which is not drawn because its sill lies below the ground. The domes' shutters are closed in the panorama and drawn open in the simulator, so the refractors show. The north panorama is taken inside the dome and the north-west one sees only trees. [South drive, September 2012](https://www.google.com/maps/@42.2946413,-71.3025692,3a,90y,0h,98t)

---

## Margaret Clapp Library

**References**
- [College campus map](https://www.wellesley.edu/ajax/campus-map/drawer/margaret-clapp-library) — the portico with the bronzes, in blossom; date unknown. **"East portico" was wrong:** the portico faces north-north-east onto the Academic Quad. The modelling session moved it there in open PR #25; this section still describes the pre-#25 model. Its wing treatments are also reported to be on the wrong sides — the concrete band-window wing is really on the east and the blank limestone on the west — and that is not yet fixed.
- [Commons, 2 July 2011](https://commons.wikimedia.org/wiki/File:Margaret_Clapp_Library_-_Wellesley_College_-_DSC09625.JPG) — the portico through the trees.
- [Commons, 22 June 2006](https://commons.wikimedia.org/wiki/File:Wellesley_College_Clapp_Library.jpg) — the 1975 west wing and the fountain, a different architecture entirely.
- Street View, seven sides (September 2012 to July 2017). **No coverage N.**

**Viewpoint compared:** `?visit=clapp-library-front`, with `?facade=clapp-library`.

**Differences, biggest first**

1. **The carving above the entrance is wrong.** The real doorway is crowned by a
   carved stone panel with swags; the simulator puts a plain oval medallion
   there instead.
2. **The wings carry a full upper storey of windows that the photographs do not
   show in that form.** In the simulator each flanking wing has three tall
   windows at the main level and three more above a string course, giving two
   equal tiers. In the College photograph the upper tier is a shallow attic with
   much smaller openings set well back under the cornice.
3. **The stone is too pale and too even.** The real limestone is a warm buff
   with visible coursing and weathering, markedly darker in the recesses. The
   simulator uses a near-uniform cream that flattens the portico's depth.

**What matches:** the recessed colonnade between solid end pavilions, the Ionic capitals, the two bronze figures flanking the entrance at the head of the steps, the broad flight of steps and the forecourt, the lettering panel above the colonnade, and the parapet stepping up over the centre.

**Confidence:** **low to medium, and I could not settle the column count.** `DATA-SOURCES.md` says six columns are modelled individually. The simulator's crop shows a coupled pair plus an anta on the north half, which is consistent with six overall but I could not see the south half clearly at this viewpoint. The College photograph is oblique and only 740 px wide — the CDN refuses anything larger — and the 2011 Commons photographs are shot through heavy foliage. **Someone on campus, or a better photograph of the portico square on, would settle this in one look.** Treat point 2 as provisional for the same reason.

---

## Lulu Chow Wang Campus Center

**References**
- Street View, **August 2020, west side** — the best reference of the whole pass: the valley elevation square on and unobstructed.
- Street View, July 2017, south-west; plus six more sides (September 2012 to August 2020). All eight sides covered.
- [Commons, 22 June 2006](https://commons.wikimedia.org/wiki/File:Wellesley_College_Wang_Campus_Center.jpg) — the whole building from across Alumnae Valley.
- [College campus map](https://www.wellesley.edu/ajax/campus-map/drawer/lulu-chow-wang-campus-center) — a close view under the soffit, date unknown.

**Viewpoint compared:** `?visit=campus-center`, with `?facade=campus-center` from the valley.

**December 2026 repair.** The revised comparison station faces the west elevation from Alumnae Valley. The page 3 exterior photograph in the [architects’ reprint](https://msmearch.com/wp-content/uploads/2006/07/2006-July-Architectural-Record.pdf#page=3) shows the folded projecting eave, glazed bays and deep south overhang. The model follows those features and retains the surveyed roof and existing light collector. Both walks now allow the east ramp and the covered floor beneath the prow, with solid piers and a recessed glazed wall. Bay projections, eave depth and the side walls beneath the prow are estimated. Trees partly screen the lowest glazing in the simulator.

**Differences recorded before the repair**

1. **The cantilevered roof is missing.** The building's dominant feature from
   Alumnae Valley is a thin folded roof plane that sweeps out two or three
   metres beyond the west wall and rises towards the north, with a pale soffit
   underneath and a dark fascia edge. The simulator caps the building with a
   flat roof flush with the wall.
2. **No canted bays.** The real west face carries several glazed bays projecting
   at an angle from the brick on the upper two floors, each with a sloped
   underside. The simulator's west wall is one flat plane.
3. **The glazed light collector above the roof is absent.** In the 2006
   photograph a faceted glass clerestory and a pale angular plane rise well
   above the main roof at the centre of the building. Nothing in the simulator
   breaks the roofline.
4. **The building does not stand on piers.** On the valley side the real
   building is lifted on slender piers over a recessed, shadowed undercroft,
   with an external stair running down the west side. In the simulator the wall
   meets the ground directly.
5. **The brick is too light.** The real brick is a dark red-brown, almost
   purple-brown, with strong horizontal jointing. The simulator's is a lighter
   orange-red closer to the Collegiate Gothic halls, which it should not
   resemble.

**What matches:** the footprint, the number of storeys on the valley side, and the horizontal banding of the glazing.

**Confidence:** high. The 2020 Street View panorama is recent, close and unobstructed, and the 2006 photograph agrees with it on every point above.

---

## Severance Green

**References**
- Street View, **August 2020, north-west** — the open green and its treeline.
- Street View, seven sides (September 2012 to August 2020). **No coverage W.**
- [College campus map](https://www.wellesley.edu/ajax/campus-map/drawer/green-hall) — the Academic Quad across the green in winter.

**Viewpoint compared:** no landmark lookout exists; compared from `?facade=billings-hall` and `?facade=founders-hall`, which look across the green.

This is a lawn, not a building, so there is no facade to compare. Two things a modeller could act on:

1. **The turf is one flat colour.** The simulator's grass is an even
   yellow-green across the whole green. In the photographs the mown lawn varies
   noticeably — mower banding, darker grass under the tree canopy, worn ground
   along the path edges.
2. **The trees are too sparse and too even.** The panoramas show the green
   closely ringed by mature trees forming a continuous canopy edge, with the
   ground rising to meet it. The simulator places widely spaced individual trees
   of similar size with open sky between them, so the green reads as open
   parkland rather than an enclosed lawn.

**Confidence:** medium. Street View covers the green well, but "which lawn is Severance Green" is a judgement about extent rather than a measurable outline, and there is no lookout to compare against.

---

## Wellesley College Botanic Gardens

**References**
- [Commons, 2 July 2011](https://commons.wikimedia.org/wiki/File:Margaret_C._Ferguson_Greenhouses_-_Wellesley_College_-_DSC09704.JPG) — the Ferguson Greenhouses range. **This is the demolished building.**
- Street View, all eight sides (September 2012 to March 2025) — see the warning below.

**Viewpoint compared:** `?visit=botanic-gardens` and `?visit=global-flora-exterior`.

**I could not obtain a usable current photograph of Global Flora, and this entry
should not be acted on until someone does.** Three separate sources failed:

- **Wikimedia Commons has nothing.** A search for Global Flora returns no files,
  and every photograph in `Category:Wellesley College Botanic Gardens` and
  `Category:Margaret C. Ferguson Greenhouses` is from 2 July 2011 — eight years
  before Global Flora opened. They show the glasshouse range it replaced, so
  using them would compare the simulator against a building that no longer
  exists.
- **The campus map has no page for it.** `botanic-gardens`, `global-flora`,
  `ferguson-greenhouses`, `margaret-c-ferguson-greenhouses` and `greenhouses`
  all return HTTP 500 from the drawer endpoint, and the Botanic Gardens
  department page serves no photographs that could be extracted.
- **Street View covers all eight sides but sees nothing useful.** The nearest
  panorama north is woodland, east is a footpath between trees, and the
  south-east "panorama" is an indoor photosphere of a classroom. None shows the
  glasshouse from outside.

What the simulator draws, for the record: a walled courtyard with a faceted
glazed drum carrying a looped metal crown, a long glazed range behind it, and a
second range to the right. The College's own Global Flora PDF, already cited in
`DATA-SOURCES.md` as
`https://www1.wellesley.edu/sites/default/files/assets/departments/alumnae/files/global_flora_2021_.pdf#page=9`,
is the only published source I know of with a section through the building and
is where the next attempt should start.

**Confidence:** none. No current reference was obtained.

---

## Science Center

**References**
- [SOM project photographs](https://www.som.com/projects/wellesley-college-new-building-and-science-center-renovations/) — the completed building: the north approach and the east court, saved as `architect-1`…`architect-4`. The only usable current exterior references.
- [College campus map](https://www.wellesley.edu/ajax/campus-map/drawer/science-center) — titled "Science Complex", but it shows the **pre-renovation** concrete underside with its coloured pipes, not the 2019–22 building.
- Street View, seven sides (July 2017 to August 2020) — **none usable**; see below.

**Viewpoint compared:** `?visit=science-center` and `?visit=science-center-exterior`.

**A warning about the sources.** The Street View panorama nearest the east court
is an **indoor photosphere of the Global Flora living wall**, and the next
nearest are distant winter views through bare trees. The campus-map photograph
predates the renovation. Of the fourteen buildings in this pass, this one has
the weakest reference base, and only the north and courtyard elevations could be
checked at all.

**Differences, biggest first**

1. **The cladding is wrong.** The laboratory block and the pavilions are clad in
   small grey zinc shingles laid in an overlapping scale pattern, each shingle
   roughly a third to a half metre across, giving a fine texture that catches
   light unevenly across the facade. The simulator draws large plain grey
   rectangular blocks around two metres across, which read as concrete
   blockwork.
2. **The windows should be ribbons, not punched holes.** Each floor of the
   four-storey laboratory elevation carries a continuous horizontal band of
   glazing running the length of the block, divided by slim dark mullions. The
   simulator scatters separate square and rectangular windows with wide blank
   wall between them.
3. **The glazed stair pavilion is missing.** A full-height glass box with
   blue-painted steel framing projects from the corner beside the north
   entrance. In the simulator that corner is a plain grey wall.
4. **The geometry is too orthogonal.** The real pavilions are faceted: walls
   meet at obtuse angles and parapets slope. Every corner in the simulator is a
   right angle and every parapet is level.

**What matches:** the timber-framed north entrance canopy with its glazed gable above — modelled well and clearly from the same photograph — and the four-storey height of the laboratory block.

**Confidence:** medium, and only for the north and court elevations. The east and south elevations were not checked against anything, because no current photograph of them could be reached.

---

## Hazard Quadrangle

**References**
- [College campus map, Beebe](https://www.wellesley.edu/ajax/campus-map/drawer/beebe-hall) — **20 October 2017** (`CPA_20171020_ACH_Beebe_0061.jpg`), the quad front with the turrets.
- [College campus map, Cazenove](https://www.wellesley.edu/ajax/campus-map/drawer/cazenove-hall) — **20 October 2017**, the arcade and the north tower group.
- Also [Pomeroy](https://www.wellesley.edu/ajax/campus-map/drawer/pomeroy-hall) (18 October 2017) and [Shafer](https://www.wellesley.edu/ajax/campus-map/drawer/shafer-hall) (20 October 2017).
- Shafer’s main Quad door is the green arch beside the turret and bike racks. The simulator aligns it with that bay and connects it to the drive using the spring 2025 aerial. The route width and threshold coordinates are estimates. [College housing photograph](https://www.wellesley.edu/ajax/campus-map/drawer/shafer-hall) · [MassGIS aerial](https://tiles.arcgis.com/tiles/hGdibHYSPO59RG1h/arcgis/rest/services/Massachusetts_Aerial_Imagery_2025/MapServer)
- The College maps a separate accessible approach called “Wheelchair access 39” near the middle of this wing. Its pin falls at approximately (−153.56, −231.20) in the game. The exact secondary threshold still needs a facade reference. [College access map](https://wellesley-college.files.svdcdn.com/production/campus-map/Access_Map_05_22_2026.pdf)
- North elevation from Central Street. Google’s March 2022 road panorama at 106 MA-135 faces the central gate across the circle. March 2025 northwest and September 2023 northeast panoramas show the outer ranges at an angle. [March 2022 road panorama](https://www.google.com/maps/@?api=1&map_action=pano&pano=eb3Wx5Ncs6kSkH3MwxDTrg&heading=185&pitch=0&fov=38)

**Residence entrances.** Shafer’s main west door now has the shallow stair, green double leaves, two rounds of stone trim, a radial fanlight, an oval stone relief, and the diamond band below the sash. The three treads and recessed threshold share a walking profile. Stair dimensions and colors are scaled estimates. The photograph also shows a copper canopy farther north on the same elevation. The first-floor plan draws a stair and a separate ramp beside that end, and the current College map pins an accessible approach farther along the wing. A closer exterior reference is needed to trace the ramp, threshold and canopy as one route. [College housing photograph](https://www.wellesley.edu/ajax/campus-map/drawer/shafer-hall) · [Joanne Kim’s Shafer photograph](https://thewellesleynews.com/wp-content/uploads/2025/05/Shafer-Outside-2_Joanne-Kim-1200x900.jpeg) · [Shafer first-floor plan, PDF page 162](https://www1.wellesley.edu/sites/default/files/assets/departments/environmentalscience/files/es300-2018-we-cycle.pdf#page=162)

Pomeroy’s first-floor plan places a separate south stair exit on the west wall, near the south end of the wing. Its leaf, frame and grade remain illustrative. The owner supplied July 2017 Street View captures of the south-facing Cazenove and Pomeroy corner entrances and confirmed their identities: each has a sheltered brick-paved loggia, pale round columns, stone-edged arches, a window bank, pendant lamps and a short stair up to a recessed door. The simulator places one at each gallery end and retains Pomeroy’s separate west-facing exit. Exact positions, dimensions and tread counts are estimates; the photographs do not resolve the name stones' positions, which follow the owner's confirmation of the common carved style. Beebe’s photographed arch and three-step approach remain separate. [Pomeroy first-floor plan, PDF page 157](https://www1.wellesley.edu/sites/default/files/assets/departments/environmentalscience/files/es300-2018-we-cycle.pdf#page=157) · [Dacon renovation photographs](https://www.mortarr.com/project/cazenove-hall-wellesley-college/) · [Spring 2025 aerial](https://www.mass.gov/info-details/massgis-data-2025-aerial-imagery)

**Viewpoint compared:** `?facade=beebe-hall` and `?facade=cazenove-hall`. Note that `?visit=hazard-quadrangle` lands the camera immediately behind a large tree that fills the right half of the frame; it is not a usable portrait of the Quad.

**Differences, biggest first**

1. **The shaped gables are missing.** The long ranges carry Flemish gables —
   curved, ogee-sided, with stone coping — rising through the eaves; three are
   visible on the north range alone in the March 2025 panorama. The simulator's
   long ranges have a straight unbroken eaves line with no gables at all.
2. **No dormers in the slate roofs.** As at Tower Court, the real roofs carry a
   row of dormers along each range; the simulator's roof slopes are blank.
3. **The copper domes are too flat.** Each real turret is a faceted octagonal
   drum carrying a ribbed copper dome roughly as tall as it is wide, with a
   finial on top. The simulator draws a small flattened green cap that reads as
   a lid rather than a dome.
4. **No framed diamond panel under each cap.** The real pavilions have a stone-
   framed diamond panel in the brick beneath every copper turret cap, and
   alternating pale quoins at each corner. The simulator has the quoins but not
   the diamond panels.
5. **The roofs are too shallow**, by the same amount as at Tower Court, which
   makes the pavilions read as lower than they are.

**What matches:** the arcaded range between Cazenove and Pomeroy with its open archways, the four-hall arrangement around the lawn, the taller corner pavilions, the presence and position of the copper turret caps, the brick colour and the stone banding.

**Confidence:** high for the lawn-facing arcade and the four-hall arrangement. The October 2017 College photographs show the quadrangle from the lawn and the oblique 2023 and 2025 street views show parts of the outer ranges.

**Cazenove–Pomeroy gallery and street frontage.** From the lawn, walking through a colonnade arch reaches a covered walkway running along the building. The January 1922 published photograph shows masonry and windows behind several arches, with the walkway between the windows and columns. The 2017 College photographs document the arcade from the lawn. [Original photograph, p. 109](https://www.usmodernist.org/AMAR/AMAR-1922-01-06.pdf#page=109) · [College housing photographs](https://www.wellesley.edu/life-at-wellesley/housing)

From Central Street, the March 2022 Google road panorama shows the north facade across a grass island and the Pomeroy–Cazenove drop-off drive. The center tower has a tall stone-framed arch containing a green gate with dark strap hinges. A smaller pedestrian opening in the left portion of the gate, as seen from the road, gives a view through the building. The wings have brick walls and paired rectangular windows. The camera records the pedestrian opening in that moment. The gate’s operating schedule, dimensions and exact joinery are unverified. The College’s 2024 arrival guide and the spring 2025 aerial establish the drop-off and its setback. [Google Street View, March 2022](https://www.google.com/maps/@?api=1&map_action=pano&pano=eb3Wx5Ncs6kSkH3MwxDTrg&heading=185&pitch=0&fov=38) · [Arrival guide, p. 4](https://www1.wellesley.edu/sites/default/files/assets/2024_arrival_planning_guide.pdf#page=4) · [MassGIS aerial](https://www.mass.gov/info-details/massgis-data-2025-aerial-imagery)

The first reference pass recorded no north coverage. Its nearest panorama was a contributor’s view that faced along the street. Selecting **See more dates → March 2022** at 106 MA-135 revealed Google’s head-on capture. For an obscured facade on a public road, inspect the actual panorama heading and available dates before closing the review.

**Cazenove and Pomeroy, December 2026 count.** From Central Street (March 2022) the link between the two halls has three bays of paired sash on each side of the tower: a low first storey in banded brick, a taller second storey, a third, and a gabled brick wall dormer with a pair over each bay, rising through the eave. The tower is five storeys: the arch, then a three-storey stone oriel of three lights in front and one on each return, then the crenellated top. The simulator drew four bays a side in two rows with a blank band above, and a flat stone panel of four sash over the arch; it now draws the counted bays, rows, dormers and oriel. From the lawn (College photographs, October 2017) the link has two storeys of sash over the loggia, a hipped dormer next to the tower on both sides and then a broad brick gable; the simulator had one storey and, on the Cazenove side, a gable next to the tower. Past the gables the photographs show trees, so the paired rhythm there is assumed. The north pavilions' turrets show four storeys (a banded first, very tall second-storey lights, two ordinary storeys), not five, and the forecourt bay is two storeys of five lights under a green roof. The MHC area form counts eight loggia arches each side of the tower and the photographs agree. The simulator drew four broad ones a side; it now draws the sixteen, of one width between the two wings' court faces, with the piers, the walk map, the minimap and collision following. The corner porches move to the centre of each end arch (Cazenove 0.4 m west, Pomeroy 1.3 m east), and the leaded window bank stands behind the next arch along. The Street View walk into the Cazenove corner (July 2017) and both College photographs show the arches carried on single round stone columns, with quoined brick piers only beside the tower; the simulator now draws them so, a column on each bay line and brick over it, and the walker meets each column where it is drawn. The tower's brick carries a diamond lattice of dark headers, now drawn as thin lines over the brick above the link roofs. The copper lantern on the tower carries a louvre on each of the eight faces of its drum; they had been drawn on the drum's corners, standing clear of it. [Central Street panorama, March 2022](https://www.google.com/maps/@?api=1&map_action=pano&pano=eb3Wx5Ncs6kSkH3MwxDTrg&heading=185&pitch=8) · [College photograph, Pomeroy](https://wellesley-college.files.svdcdn.com/production/Life-At-Wellesley/Housing/CPA_20171018_ACH_Pomeroy_0093.jpg) · [College photograph, Cazenove](https://wellesley-college.files.svdcdn.com/production/components/CPA_20171020_ACH_Cazenove_0015.jpg)

**Beebe Hall, December 2026 count.** The September 2012 panorama from the service court west of the wing shows the outer face in five levels: basement openings where the ground falls away, three storeys of sash with a stone belt under the second, and a fourth level in two narrow shaped gables and hipped dormers. From the turret north come a stair bay with a broad first-floor light and a dormer, the two gables with paired sash, then paired sash under the slate. The simulator drew one to five rows of single sash under a roof edge that followed pine crowns and low returns (54 to 68 m); the west half of the roof now takes the court eave and pitch up to the surveyed 63 m flat, and the face carries the counted rows, gables and dormers. North of about 26 m a pine hides the face, so the paired rhythm there is carried on, not counted. On the Quad side the College photograph adds a third-storey sash and a hipped dormer over the entrance bay and a narrow ground-floor light between the first two gables. [Service-court panorama, September 2012](https://www.google.com/maps/@?api=1&map_action=pano&pano=-gWzJQSGcP_15XGuTAlTkQ&heading=55&pitch=15) · [College photograph](https://wellesley-college.files.svdcdn.com/production/components/CPA_20171020_ACH_Beebe_0061.jpg)

**Beebe Hall road wing, December 2026 count.** The July 2017 panorama from College Road south-west of the hall sees the low road wing between trees: three storeys of single sash over a raised brick base with a stone water table, under a flat roof. The south face agrees with the simulator's three rows. The west end shows one central column of sash between quoined corners, under a shaped parapet crest with scrolled shoulders, a round medallion and a finial; the simulator drew four columns and a plain top, and now draws the counted end. The panorama from the service court (September 2012) confirms the quoins at the north-west corner; the rest of that end and the road face east of the first bays are behind trees and are not counted. Google Earth's 3D mesh (2014–2022 imagery), looked at from the south, south-south-west and south-south-east, has the same trees as solid crowns over the road face: only the west end and the first column of its south face show, as already drawn, so the face keeps its spaced rows. The same mesh shows the south pavilion's paired chimney stack between the turrets, also already drawn. The wooden stair to the road door is drawn as a straight flight centred on the door; the July 2017 panorama shows the flight rising toward the wall west of the door and a small deck on two posts in front of the door, reached by turning right at the top. [College Road panorama, July 2017](https://www.google.com/maps/@42.2948809,-71.3085182,3a,90y,45h,95t) · [Google Earth 3D, from the south-south-west](https://earth.google.com/web/@42.294946,-71.308390,50a,80d,20y,30h,72t,0r)

**Shafer Hall, December 2026 count.** The College's October 2017 photograph from the lawn shows the court face in three storeys and a fourth in shaped gables, with paired sash under the gables at about −241, −234, −226 and −220 m, a single ground-floor light between the last two, and an entrance bay with a framed second-storey sash, a plain third-storey sash and a hipped dormer. The simulator already had the gables and pairs; it now has the single light, the third-storey sash and the dormer. The sash column drawn astride the south-west corner, past the end of the court wall, is gone, and so are sash on the north pavilions that straddled the end of a wall at a turret shaft (Pomeroy's south-east turret). At the north end of the court face the simulator now draws the side door a few steps up under its flared copper canopy, and the two basement lights under the first gable's pair; the steps are drawn only, not walked, since they rise under half a metre and the door has no plan behind it. Basement lights elsewhere along the face are hidden by shrubs in the photograph and are not drawn. [College photograph](https://wellesley-college.files.svdcdn.com/production/components/CPA_20171020_ACH_Shafer_0138.jpg)

**Shafer Hall east face, December 2026 count.** The September 2012 panorama from the service court east of the hall shows the outer wing face in five levels: a basement storey of arched lights where the court falls about 3 m below the lawn, three storeys of sash with a stone belt under the second, and four shaped gables with paired sash rising through the eave, back to back with those on the court face. Next to the turret is a narrower bay with a broad leaded window of four lights on the first floor, single sash above and a hipped dormer; under the gables are pairs on every storey and, in the basement, arched lights, one narrow light, a green double door at the loading dock and wide two-light windows. The simulator drew four rows of single sash under a flat roof edge at 62–63 m; the roof along this face now takes the court eave and pitch up to the surveyed flat, and the face carries the counted bays. North of the fourth gable a pine hides the face. The two wide basement lights north of the court wall were left out while the surveyed ground rose over their sills; see the court wall below. The same panorama shows the low east range as three storeys under a flat roof, six openings a storey on its north face with arched heads on two, and a green door; the simulator drew one row, and now draws three on every face of the range. Its black steel fire escape is now drawn as the panorama shows it: a balcony along the middle storey, a flight down toward the east end, and two flights rising west past the top storey to a landing against the turret above the flat roof; where the lower flight reaches the ground is hidden by a tree. Looking up from the same spot, the pavilion's crenellated brick walls rise straight from the range and wing roofs, where the simulator had a slate slope from the deck returns; the turret shafts carry stone quoins with long and short returns on every angle, not scattered blocks, and each dome a tall finial with a vane. These are now drawn. Google Earth's 3D mesh (June 2022 imagery) places the two chimney stacks the panorama shows: one at the middle of the pavilion's east wall and a taller one on its north wall about 2.6 m west of the north-east turret; both are now drawn. In that mesh the range's south face and east end lie under tree crowns from every heading, so they are not counted and keep three spaced rows. [Service-court panorama, September 2012](https://www.google.com/maps/@42.2952217,-71.3069794,3a,90y,270h,105t) · [Google Earth 3D, from the north](https://earth.google.com/web/@42.295108,-71.307030,60a,110d,20y,180h,62t,0r)

**Shafer Hall east court wall, December 2026.** The same panorama, turned north, shows a dry fieldstone wall about 0.8 m high along the court's north side, from the wing to the drive, curving north round a planted bed; the asphalt runs up to its foot and on to the drive. The two wide basement lights at about −232.8 and −235.9 stand whole over that bed. The 2 m survey ramped from the court up to the lawn across the wall's line and stood 46.5–46.9 m at those lights, over their sills. The court is now graded to a plane fitted to its survey points, the wall is drawn and stops a walker (`dist/yard-walls.js`), and the bed under the two lights is held just below the wall's top, so both lights are drawn (Shafer 225 → 227 panes). The wall's height and the bed's level are estimates from the photograph. [Service-court panorama, September 2012, heading 0](https://www.google.com/maps/@42.2952217,-71.3069794,3a,90y,0h,90t)

**Pomeroy Hall east face, December 2026 count.** The July 2017 panorama from the service drive east of the hall shows the outer wing face in three storeys of sash with a stone belt under the second, under the same eave as the court, and slate rising behind it. From the north pavilion come an entrance bay with an arched ground-floor opening, single sash above and a dormer, then shaped gables with paired sash on all four levels about 7 m apart, with a hipped dormer on the slate between each pair; the south end is plain brick under one more dormer. The simulator drew four rows of single sash under a flat roof edge at 62–63 m; the roof along this face now takes the court eave and pitch up to the surveyed flat, keeping the low hips surveyed over the south end, and the face carries the counted gables, pairs and dormers. A pine hides 16–26 m, so the gable and dormers there follow the rhythm either side; the ground floor at the south end is behind a bush and is left plain. [Service-drive panorama, July 2017](https://www.google.com/maps/@?api=1&map_action=pano&pano=bXOzbk_Fvq2yDh2WO0YRag&heading=265&pitch=12)

**Cazenove Hall west face, December 2026 count.** The July 2017 panorama from the drive west of the hall shows the outer wing face in three storeys with a stone belt under the second, under the court eave, with slate behind. From the north pavilion: single sash behind trees and a dormer, then two narrow shaped gables about 4 m apart with paired sash on all four levels, a dormer over plain brick, and at the south end a third, narrower gable with single sash beside one more dormer. The simulator drew two rows of single sash under a roof edge that followed tree crowns and low returns (55 to 66 m); the roof along this face now takes the court eave and pitch up to the surveyed flat, and the face carries the counted rows, gables and dormers. Trees hide much of the north half and the lower floors at the south end, so the sash there are spaced from what shows. The roofline dips between the second gable's dormer and the south gable; what stands there is hidden. The panorama from Central Street to the north-west (March 2025) agrees with the north pavilion as already drawn. [West-drive panorama, July 2017](https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=42.295632,-71.308611&heading=85&pitch=10)


---

## Diana Chapman Walsh Alumnae Hall

**References**
- [College campus map](https://www.wellesley.edu/ajax/campus-map/drawer/diana-chapman-walsh-alumnae-hall) — the arcaded front square on, in sunlight; date unknown. The decisive reference.
- [Commons, 12 April 2014](https://commons.wikimedia.org/wiki/File:Alumnae_Hall,_Wellesley_College,_Wellesley_MA.jpg) — the **opposite** side, above the Hay Outdoor Theatre steps, by John Phelan, CC BY-SA 3.0.
- Street View, seven sides (September 2012 and July 2017). **No coverage NW.**

**Viewpoint compared:** `?facade=alumnae-hall`, which looks west-north-west at the arcaded front — the same face as the College photograph.

**Lawn-front comparison, December 2026.** The three arch centres in the College photo are about 69 pixels apart. The roof pediment spans about 335 pixels along its base and rises 79 pixels. Using the modeled 3.43 m arch spacing gives a 16.8 m pediment with a 3.95 m rise. Its previous 12 m span and 6.2 m rise made a much sharper peak. The stone cornice and shield, three upper windows with a small central oculus, two flanking brick pavilions and three glazed entrances follow the same photograph. The lawn view and the oblique path approach were checked in the player.

The window recesses, pediment depth, carving and overall dimensions are approximate. The [opposite-side photo](https://commons.wikimedia.org/wiki/File:Alumnae_Hall,_Wellesley_College,_Wellesley_MA.jpg) shows the theatre side, which still uses the surveyed roof. The arcade entrances remain subject to the exterior-preview limit.

**Alumnae Hall west wall and storey heights, December 2026.** The valley-drive panorama shows the stage-house gable as blank brick above the ground floor. At its foot are three arched French doors and one small two-light window, with a single balconied door over the middle arch. Stone bands cross the gable at about 5, 12 and 15 m. The south end is the three-storey wing, one window wide. The model had drawn six rows of five plain sashes up this gable. It now draws the doors, the balconied door, the bands and the wing column. The other side walls drew three rows 3.1 m apart, ending 4 m under the eave. They now follow the east-front wings in the College photograph: sills near 1, 5 and 9 m. The east front keeps four sill levels, because its three small attic windows sit above the wings' top row. Stations come from one oblique view and may be a metre out. A tree hides the north end of the gable's ground floor. [Street View, September 2012](https://www.google.com/maps/@?api=1&map_action=pano&pano=-IV3SdTECzKKTu-k1Aq_ww&heading=92&pitch=12&fov=90)

**Alumnae Hall north-west block, December 2026.** A July 2017 panorama from the north drive looks straight at the north face of the north-west block, beside the arcade. It has one three-light, stone-framed window on the ground floor. Above it are a two-light window at the east end and two single lights, and the brick above those is blank up to the cornice. The model had drawn two columns of large sashes in three rows. It now draws the four photographed windows in two rows. A September 2012 panorama from the valley drive shows the block's west face one window wide on three levels, as the model already had. The bed in front of this face has since been graded to the photograph (next paragraph). [Street View, July 2017](https://www.google.com/maps/@42.2949902,-71.3101852,3a,40y,190h,100t)

**Alumnae Hall north-west block, the bed before its north face, December 2026.** The survey holds the wall's foot at 38.2 m but keeps a shelf at 40 to 41 m from 2 m out, so from the north drive the bed's crest hid the lower half of the ground-floor window (sill 39.2 m). The July 2017 panorama shows that window whole, with brick and a stone base course under it, over a mulched bed falling evenly from the drive's path. The bed is now graded down, never up, to an even slope of 0.3 m a metre from the foot at 38.25 m until it meets the survey near the path, about 15 m out (`dist/graded-banks.js`); east of the window it steepens back up to the forecourt. The window was drawn all along (Alumnae panes 72 before and after); only the view of it was hidden. [Street View, July 2017](https://www.google.com/maps/@42.2949902,-71.3101852,3a,90y,190h,90t)

**Distribution Center road wall, east end, December 2026.** The College photograph from the main entrance covers only the west 27 m of the road wall. A September 2012 panorama from the road at the east end shows the rest from about 33.6 m to the corner. It has six more of the same tall windows, with obscured upper lights over glazed lower ones between narrow brick piers; the two furthest west are paired. The model had three generic four-pane windows there. It now has the six photographed windows. Neither view sees 27 to 33.6 m, which is left as plain brick. Near the east corner the survey's eave dips to about 4.1 m over the ground, while the panorama shows a level parapet about a metre above the window heads. The windows keep their photographed height, just under that eave. [Street View, September 2012](https://www.google.com/maps/@42.2950635,-71.313969,3a,75y,180h,95t)

**Davis Parking Facility side walls, December 2026.** Two July 2017 panoramas, from the west lawn and the south path, show the west and south walls. They are clad in a dark brown screen of vertical rods, with narrow open bands at three decks and rods standing up past the top edge. The model had the same three decks, but in grey with pale posts and deck edges. The garage walls now take the screen's dark browns; the Campus Police walls keep their tones, because no photograph shows them. The west view also shows a glazed stair tower at the north end of the west wall, taller than the deck. It is not on the mapped outline and is not modelled. [Street View, July 2017](https://www.google.com/maps/@42.2954944,-71.3104916,3a,50y,70h,100t)

**Acorns end walls, December 2026.** Two July 2017 panoramas from the paths north and south-east of the house show both gable ends and the north wall. The north gable end has two windows and the short wall beside it one wide group of lights, as the model already had. The south-east gable end, toward the lake path, is blank brick under one band of six small lights tucked beneath the eave line, with a louvre in the gable. The model had two large windows there; it now has the band. The photographed gables stand steeper than the surveyed roof, which is kept. Neither view sees the long lakeside wall. [Street View, July 2017](https://www.google.com/maps/@42.2910477,-71.3068732,3a,75y,300h,95t)

**Campus Police front, December 2026.** A July 2017 panorama from the south lot shows the police front beside the garage entry. It carries the same smoked reddish glass in horizontal bands, with the College Police sign over a dark door recess near the west end and an open steel frame toward the east. The model had drawn it as another open parking deck, in grey with rails. It now has the glass bands, the door recess and the frame. Stations come from one oblique view and may be a metre out. The east and north walls are hidden by evergreens from Central Street and the east lawn. [Street View, July 2017](https://www.google.com/maps/@42.2953479,-71.309297,3a,75y,0h,95t)

**College Club lake front, December 2026.** An August 2020 panorama from the lake lawn shows the club's west side. The main block is built like its east front: brick end piers, a concrete frame, three bays of curtain glazing upstairs behind a rail, and a recessed ground floor. Here the ground floor is glazed doors in all three bays. The north wing's west wall has two tiers of separately framed white sash, like its east wall. The model had ribbon windows in two rows on both. They now follow the photograph. [Street View, August 2020](https://www.google.com/maps/@42.2896914,-71.3018051,3a,35y,80h,96t)

---

## Summary for the modeller

If the entries were worked in order of how much each would change the
simulator's likeness, I would start here:

1. **Alumnae Hall** — the central gable, cartouche and arcade front have since been checked against the College photo and corrected.
2. **Dormers and roof pitch across the Collegiate Gothic halls** — Tower Court,
   Hazard Quadrangle and Green Hall all share the same two faults: no dormers in
   the long roof slopes, and roofs too shallow. One fix likely serves all three.
3. **Wang Campus Center** — the December 2026 repair added the projecting west eave and canted bays. Their depths remain estimates.
4. **Galen Stone Tower** — the pinnacle tops. A small amount of geometry at the
   most-looked-at point on campus.
5. **Houghton Chapel** — the steeple lantern, and buttresses along the flanks.
6. **Whitin Observatory** — change the palette to white marble and silver domes,
   and deepen the dome profile.

Two viewpoints are worth moving regardless of any modelling:
`?facade=green-hall`, which never shows the tower or the quad front, and
`?visit=hazard-quadrangle`, which lands behind a tree.

Two buildings need better references before anyone models them: **Global
Flora**, where no current photograph could be found at all, and the **Science
Center**, where only the architect's own photographs of two elevations exist.
And the **column count at Clapp Library** remains unsettled.

## Walking patrol findings, December 2

Compared public player-eye views and the same viewpoints on main. The public build advanced during the patrol. These observations were visible on both.

**Green Hall and Founders.** The Quad dormers and mullions are present. The dormer windows should run taller across the eaves with transoms, more deeply recessed stone lights and a continuous carved band. The simulator splits the lights around a broad pale panel. [Street View](https://www.google.com/maps/@?api=1&map_action=pano&pano=1zY_5RKcraA2oywFnGIU2Q&heading=163.5&pitch=12&fov=45)

**Houghton Memorial Chapel.** The west walk should climb a broad stair with a central handrail. The model meets the gable door over a shallow lip. On the east flank the high paired arch lights sit over a separate lower window group. The east gable door is close to grade. [Street View](https://www.google.com/maps/@?api=1&map_action=pano&pano=v0esShkPK99zMgjPaJUuHw&heading=117&pitch=20&fov=80)

**Wellesley College Club.** The north wing is about 4 m short and should have two tiers of individually framed sash windows. The separate eastern entrance is recessed below a concrete frame and balcony. A lakeside view still needs to establish where the terrace paving meets the building. [Street View](https://www.google.com/maps/@?api=1&map_action=pano&pano=7ECSpopIcidpA4KnEhNbTA&heading=235&pitch=0&fov=90)

**Physical Plant.** The north-drive apron has an open-air equipment yard behind a low brick screen. The taller brick plant behind it is a separate enclosed volume. A July 2017 ground view establishes the screen and paving. The 2025 orthophoto establishes the later equipment footprint. [Street View](https://www.google.com/maps/@?api=1&map_action=pano&pano=Zup6h7pSjYvd2Iji_5Vfsg&heading=180&pitch=0&fov=90)

**Jewett Arts Center.** The central underpass is traversable. The photographed side flights rise on either side to the glazed gallery landing. Both flights are missing, and triangular faces interrupt the left brick retaining wall on the lower approach. The gallery’s own photograph resolves the steps where Street View has no matching view. [Jewett Art Gallery photograph](https://www.flickr.com/photos/jewettgallery/4505101257/)

**Child Study Center (Page School).** The northwest pedimented entrance has broad shallow steps, sloping cheeks, glazed double doors and a divided transom. The entrance planting includes low shrubs and a pair of potted ferns. Local paving reaches the foot of the steps, and the approach from the mapped footway still crosses lawn. The stair was walked in both directions. The exact stair dimensions, outer footway bend, separate east doorway, and rear still need evidence. [Campus walk](https://www.google.com/maps/@?api=1&map_action=pano&pano=06LbNwA9CY0pWfEaTMuuHw&heading=112&pitch=-3&fov=90)

**Wellesley Community Children’s Center.** The curved walk between the playgrounds reaches a white-railed porch stair on a gray building. In the model this approach ends at lawn and a window. The west block also projects about 2–3 m into the play yard, and the north wing extends about 3 m farther east in the aerial. [Campus walk](https://www.google.com/maps/@?api=1&map_action=pano&pano=xclxRrMEvV3lwyA8iridGw&heading=154&pitch=0&fov=90) · [2025 west yard](https://tiles.arcgis.com/tiles/hGdibHYSPO59RG1h/arcgis/rest/services/Massachusetts_Aerial_Imagery_2025/MapServer/tile/20/388090/316613) · [2025 north wing](https://tiles.arcgis.com/tiles/hGdibHYSPO59RG1h/arcgis/rest/services/Massachusetts_Aerial_Imagery_2025/MapServer/tile/20/388090/316614)

**Tower Court, Claflin and Severance.** The north carriage entrance has a solid limestone bay projecting 0.73 m beyond its collision boundary. A walker can enter the visible stone. Give the bay an accurate outline while keeping the covered route open. The worst recorded sill burial is 1.36 m at Severance and 0.98 m on Claflin’s west flank. Recheck these on the new terrain. The sundial, dormer rows and individual lakeside columns are already present. The owner's head-on snow photograph and the restoration contractor's courtyard and roof views show a deep three-part open crown with tall stone mullions and short stepped end piers. The courtyard face now replaces the shallow rail and oversized foreground roof blocks with that screen and corrects the upper window mullions; the rear stair-house is retained. The three screen bays now span between and join the inner faces of the end piers. Screen details and dimensions remain estimates. [Restoration photographs, p. 3](https://stoneandlime.com/wp-content/uploads/2023/10/30-Wellesley-College-Tower-Court-Renovations-4.pdf#page=3) [North approach](https://www.google.com/maps/@?api=1&map_action=pano&pano=sAJqy2Asz7XWxpz7qniwxA&heading=162&pitch=12&fov=60) · [Residence hall elevations](https://www.hoffarch.com/project/wellesley-college-residence-halls/)

**Tower Court outer walls, Google Earth 3D, December 2026.** No street photograph reaches Severance's east and lake sides, Claflin's south side or the east light court, so they were checked in Google Earth's 3D mesh (July 2014 imagery). The mesh is coarse: these are counts of rows, bays and dormers, not trim. From the east at a low tilt it shows two stretches of Severance's east side clear of the trees. North of the light court, the middle block has two wall rows, as drawn, under two narrow gabled wall dormers with paired lights and a small dormer beside each, where the model had a plain eave; the end block's gable carries a four-light window at the eave and a slit under the apex, where it was blank. Both are now drawn: four dormers and two gable lights. South of the light court, the east block (z 93 to 110) shows two wall rows under its dormers, the lower one about a metre over the grass; the model had left out that lower row under the drop-only rule, and it is now raised to the ground there (four panes). Panes 498 to 508. Severance's lake and south sides, Claflin's south side and the light court's inner walls are under leaf-on tree crowns in the mesh from every heading tried, so they are not counted and keep the drop-only rule. [Google Earth 3D, east side north](https://earth.google.com/web/@42.292930,-71.308038,50a,55d,20y,270h,80t,0r) · [Google Earth 3D, east block south](https://earth.google.com/web/@42.292300,-71.308087,50a,55d,20y,270h,80t,0r)

**East Lodge.** From Washington Street the fieldstone gable has a rounded top and projecting coping. A carved dormer sits above the three-light bay. The campus approach shows a two-opening porch with a turned central support, a left-hand door and a shallow stone step. Both approaches can be modeled from the existing public views. The back elevation is obscured. [Washington Street, August 2023](https://www.google.com/maps/@?api=1&map_action=pano&pano=SJHN31w4srXWIiwGAKA0Jg&heading=280&pitch=0&fov=90) · [Campus approach, July 2017](https://www.google.com/maps/@?api=1&map_action=pano&pano=wPW0WdgXu9MdYiSjAjdUCQ&heading=85&pitch=0&fov=90)

**East Lodge, December 2026 count.** The two panoramas show a one-and-a-half-storey fieldstone cottage, as the MHC inventory records it, not the two-storey box with a plain gable roof the simulator drew. Over one storey of stone a slate mansard rises steeply to a low hip; a shaped stone gable with scroll shoulders, coping, a round top and a finial stands over the porch end with a pair of sash in it, and a second one stands on the street face toward its north-east end over a three-light window. Toward the porch on the street face is the painted three-light bay, with a carved, painted dormer over it. The porch roof is green copper. The simulator now draws these; the bay moves from the middle of the street face to its south-west end, where both photographs put it, and its walking block moves with it. The north-west side and north-east end are behind trees and carry plain dormers on the slate. The porch's centre column and its two arches are not drawn, because the porch posts are shared with walking. [Washington Street, August 2023](https://www.google.com/maps/@?api=1&map_action=pano&pano=SJHN31w4srXWIiwGAKA0Jg&heading=280&pitch=0&fov=90) · [Campus approach, July 2017](https://www.google.com/maps/@?api=1&map_action=pano&pano=wPW0WdgXu9MdYiSjAjdUCQ&heading=85&pitch=0&fov=90)

**Waban House, December 2026 count.** The three August 2023 panoramas along Washington Street show only yew, pine and maple between the road and the walls, so the NIOST office photograph, taken from the south-west, is the count. It shows a 2½-storey clapboard house whose street gable carries one paired window on the ground storey, one window above and one in the attic, all shuttered and centred; the model had two windows on each of the lower storeys. The north wing's porch stands on round columns in pairs at its two front corners, not four square posts, and one brick chimney rises from the cross-gable ridge behind the gable. All three now match. The south canted bay, the wing's upper windows and the dark roof already did; the wing's eave reads a little lower than the gable's in the photograph, but the survey puts both at 43.75 m and is kept. [NIOST office photograph](https://www.niost.org/Table/About-Us/) · [Washington Street, August 2023](https://www.google.com/maps/@42.2862614,-71.3029452,3a,90y,60h,95t)

**Whitin House, December 2026 count.** No change. The house was taken down after 2023, so the default date shows the 2025 planted clearing and the house appears only in the spring 2023 view; it was compared there. The only close photograph found is the Commons view of the observatory's marble wall, which shows the house beyond the second dome from the north-west: white clapboard between wide corner boards, a dentil cornice under a dark low hipped roof, one paired six-over-one window in each storey north of the portico, the two-storey portico on paired columns with its upper balcony and balustrade, and a tall brick chimney with two flues rising behind the portico's north side. The model already has each of these. The second chimney, near the north end, would stand behind the dome from that spot. No photograph shows the south veranda, the rear wing or the east face. [Commons, observatory and house, c. 2011](https://commons.wikimedia.org/wiki/File:Whitin_Observatory_c.2011.jpg)

**President’s House drive portico, walking.** The portico drawn in the houses pass, from Google Earth's view from the east-south-east, stood on the drive with no collision: the walker passed through its two round columns, and its three steps were drawn over the gravel without carrying anyone's feet. The columns are now solid, the way between them stays open, and each tread is footing at its drawn height. The 2D map and the minimap read the same stations. The columns stand 2.1 m out from the wall rather than 2.0; the photograph doesn't resolve the difference, and at 2.0 the exterior audit's walker stopped inside the door's trim and read the trim as a wall in front of the columns.

**Tau Zeta Epsilon House corner shed, walking.** The July 2017 trekker view of the north-east corner shows a white boarded lean-to shed in the inside corner, against the east block's north wall and beside the recessed door in the north block's east end, under a slate roof about 2.0 m high at the front and 2.7 m at the wall. The houses pass drew it and took it out because the walker passed through its boards. It is drawn again with a block of its own, which the 2D map and the minimap share; its front stops at the east block's east face, where the photograph shows the brick wall and its narrow casement beyond it. The exterior audit's walk-through rays stay at 2. The low brick garden wall is not drawn: the photograph shows only its end beside the corner, about 0.8 m high, and neither its length nor its course.

**Weaver House.** The model has the raised portico and entrance steps. On its west side a straight concrete ramp with rails should share the portico landing. The simulated walk lies below it and ends at lawn. The drive view also shows two projecting upper bays with hipped roofs. [Ramp from campus](https://www.google.com/maps/@?api=1&map_action=pano&pano=nlfO5XtVYYV4INtP6xUlog&heading=68&pitch=0&fov=90) · [Portico from the drive](https://www.google.com/maps/@?api=1&map_action=pano&pano=UY_YixuX0GbgGmu3idohDg&heading=178&pitch=0&fov=90)

**Bates, Freeman and McAfee.** Two lower Bates east sills sit 0.85 m below the modeled soil. The real wall has a stone plinth and a narrow planted terrace. Check those sills after the terrain update. Freeman’s courtyard lacks the green door at the stair tower and the fork in the paving. McAfee’s canopy is already open with a solid back wall. [Wellesley College, October 20, 2017, Bates exterior](https://wellesley-college.transforms.svdcdn.com/production/components/CPA_20171020_ACH_Bates_0854.jpg?w=1220&h=814&q=90&auto=format&fit=min&dm=1709139074&s=b0f049413980b6004ec128eaa0a2a755)

**French House and its carriage house.** A shared paved forecourt reaches the French House portico and the neighboring carriage house. The simulator shows lawn before the portico and a blank wall at the carriage house approach. The road panorama resolves the hipped roof, upper sash and tall carriage opening. The entrance used by residents still needs verification. [Dover Road panorama](https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=42.2883029,-71.2968667&heading=244&pitch=0&fov=90)

## December 3 entrance and planting checks

**Lake House.** The lakeside arch opens onto a raised landing. A flight runs north parallel to the facade and a guarded walk leads south to the existing road. Both routes reached the threshold and returned to the road in WebGL and Canvas. The east accessibility pin remains a separate entrance. The photograph establishes the arrangement. The riser dimensions and the southern tie-in use the surveyed grade. [College lakeside photograph](https://wellesley-college.transforms.svdcdn.com/production/components/CPA_20171018_ACH_LakeHouse_0337.jpg)

**Continuing Education.** The straight asphalt approach now connects the existing cross path to the brick landing and the centered porch between two hipped wings. The College photograph shows two chimney stacks, low shrubs at the inner edge of the walk and flowering shrubs farther out. Both controllers reached the door approach from the cross path and walked back. The largest WebGL height change at the porch was 6 cm. The side and rear elevations still need photos. [College entrance photograph](https://wellesley-college.transforms.svdcdn.com/production/campus-map/Continuing_education_house.jpg)

**Founders Dell.** The upper terrace now meets the western grade over the final two metres of its existing pavement. In a two-way controller walk the largest single-frame height change there fell from 43 cm to 1.4 cm. The matched summer view shows the shrub-covered bank between the upper and lower walks. Individual species and the continuation beyond the upper walk are uncertain. [July 2017 Street View](https://www.google.com/maps/@?api=1&map_action=pano&pano=fpIND7QHSIENqoIw7EhZOw&heading=2&pitch=13&fov=75)

**Ridgeway Apartments.** The Norfolk Terrace view shows foundation planting running along both wings, with shrubs framing the recessed entrance. The matched summer game view shows those beds alongside the earlier porch and stair repair. The stair and its rails remain clear. [July 2022 Street View](https://www.google.com/maps/@?api=1&map_action=pano&pano=_AjaY2TXWoqZfhEt3YdYvA&heading=140&pitch=0)

**Weston Terrace, west row.** From the public path the upper siding projects above lower doors, windows and lattice. The modeled bays now have side returns and soffits, with small shrub and gravel beds along the wall. The existing simulated entrance now lines up with a visible door. The exact station of each individual apartment door and the unseen ends of the row still need ground references. A controller walk reached the mapped door and followed the path in both directions. [July 2017 Street View](https://www.google.com/maps/@?api=1&map_action=pano&pano=_DTxz9i5tTXN2ryZWmmwWA&heading=270&pitch=0&fov=90)

**Weston Terrace west row, December 2026 count.** The July 2017 panorama from the public path sees the path face of the row to its west end: past the nearest unit, three more projecting upper boxes stand in a row, each with three tall lights on its front and one tall narrow light on its tan-painted east return, over lattice, doors and small lower windows. The simulator drew units only on the eastern part of the face; the units now run the whole row on the aerial's 8.45 m rhythm, and each box has its painted return and narrow light. The boxes stay 0.68 m deep, as before; the photograph suggests deeper returns, but nothing measures them. [Public path, July 2017](https://www.google.com/maps/@?api=1&map_action=pano&pano=_DTxz9i5tTXN2ryZWmmwWA&heading=270&pitch=0&fov=90)

**Lakeside structure 35, December 2026 check.** No photograph shows the walls of this unnamed house east of Pond Road, near Lake Waban. The nearest Street View panorama, on Pond Road about 70 m west (March 2025), sees only woods and a stone wall. Google Earth's 3D mesh, looked at from all four sides, shows the site as cleared ground with machinery among tree crowns, so it was captured before the house was finished; Earth's flat aerial shows the finished hipped roofs, which agree with the surveyed roof already drawn. The walls stay as drawn, without counted windows or doors. [Google Earth 3D, from the south](https://earth.google.com/web/@42.285075,-71.313904,45a,90d,20y,0h,60t,0r)

**Munger Hall.** From Central Street, the center of the north facade has a curved brick gable with pale coping, an oculus, and a green round-headed door between clipped hedges. Moving the game threshold onto the visible leaf preserves the separate College access record. Keyboard walks from the drive and from the normal arrival reached the door and returned in both WebGL and Canvas. The roof survey supplies the main roof. The center gable profile and the heights of the hedges are estimated from the photos. [Masonry restoration photograph](https://stoneandlime.com/wp-content/uploads/2021/07/IMG_0436-scaled-e1627413236768.jpeg) · [North approach panorama](https://www.google.com/maps/@?api=1&map_action=pano&pano=CIABIhADycKzeiebUWfrl4QADLnc&heading=178&pitch=6)

**Beebe and Shafer.** At Beebe the glazed bay now meets the stone belt above its paneled base. The quad path reaches three shallow treads. At Shafer all four bike rack loops stand on paving joined to the entrance walk. The College views show lawn and foundation planting alongside both approaches. Both doors and the forecourts were walked in WebGL and Canvas. Between Shafer’s turrets the College plan locates a canted projecting bay. Ground photos show tall glazing, a paneled base and a shallow green metal roof. The tree beside the bank loses its leaves in winter. The roof depth and end of the low brick edge are estimates. [Beebe photograph](https://wellesley-college.files.svdcdn.com/production/components/CPA_20171020_ACH_Beebe_0061.jpg) · [Shafer photograph](https://wellesley-college.files.svdcdn.com/production/components/CPA_20171020_ACH_Shafer_0138.jpg) · [Close view of the bay by Joanne Kim](https://thewellesleynews.com/wp-content/uploads/2025/05/Shafer-Outside-2_Joanne-Kim-1200x900.jpeg) · [2018 College plan, p. 162](https://www1.wellesley.edu/sites/default/files/assets/departments/environmentalscience/files/es300-2018-we-cycle.pdf#page=162)

**West Lodge.** The pale faceted window now projects high on the east gable. The July 2017 panorama shows its solid underside, stone below the bay and low groundcover by the curved walk. The model still has less groundcover, and the exact route of that walk to the entrance needs a second view. [Campus path panorama](https://www.google.com/maps/@?api=1&map_action=pano&pano=DH5xnQeoAktC9T7QMgjscw&heading=300&pitch=0&fov=90)

**Cedar Lodge.** The paved drive reaches the green screened porch by three shallow treads and two small beds along its wooded edge. The rebuilt landing height of 46.23 m is an estimate. The porch stair and drive were walked in both directions. On the long wall beyond the screened porch the road view shows a separate gabled canopy on brick supports beneath a hooded group of upper windows. Its modeled station along that wall and the paved apron are approximate. The apron was walked both ways. The current use of the gabled door and the accessible route still need confirmation. [Assessor photograph](http://wellesley.jfryan.net/Wellesley/Images/MAP%20138%20PHOTOS/138-006%20frnt.jpg) · [Drive from Washington Street](https://www.google.com/maps/@?api=1&map_action=pano&pano=l3Bb43OqGJ5UM4ZpSp8fbA&heading=155&pitch=0&fov=62)

**Lulu Chow Wang Campus Center.** On the upper east ramp the architect’s photograph shows glass to the left, a slate parapet with stone coping to the right and a clear walking surface beneath the tree canopy. The modeled ramp now has that arrangement and clears the surveyed ground. A keyboard walk from College Road reached the door and returned. The photograph leaves the exact glass-to-slate transition and the position of the signed wall uncertain. [East ramp photograph, p. 111](https://msmearch.com/wp-content/uploads/2006/07/2006-July-Architectural-Record.pdf#page=2)

**Cheever House.** The 2013 town assessor’s ground photo shows the front steps and balustrade from the curved drive, with clipped shrubs and a foreground tree. A local crest hid those details in the same summer player view. The modeled grade at the crest now sits at 44.89 m and the approach reveals the entrance. Existing planting is simpler than the photo. The veranda interior and rear are outside this view.

**Harambee House.** From the road, the College photograph shows four columns framing a pale porch door and a narrow diamond-paned window. A second diamond-paned window is visible farther right. A closer College portrait resolves the door behind the steps. Both windows, the door and the broad-leaved plants in the existing beds now appear from the same in-game approach. The stair was walked both ways. Window positions and planting density are estimates, and the current use of this door is unconfirmed. The separately mapped accessible entrance still needs its own ground view. [Road photograph](https://wellesley-college.transforms.svdcdn.com/production/campus-map/Harambee_house.jpg?w=740&h=494&q=90&auto=format&fit=min&dm=1709138667&s=096bdca6da3039729cc1f36a75faed30) · [College portrait at the entrance, 2022](https://www.wellesley.edu/news/black-excellence-in-their-own-words-the-historymakers-archive-is-now-available-at-wellesley)

## December 3 court stair, window bases and raised edges

**Munger Hall, court stair.** The College's photograph of 18 October 2017 (CPA_20171018_ACH_Munger_0268) looks north into the court from the lawn on the stair's axis. Two stone flights climb beside limestone pavilions with iron-railed terraces, turn inward up shorter flights and meet on a central landing behind an iron panel with a shield, over a green door at lawn level. Every flight is masonry down to the ground. The game had drawn twin straight flights as treads and risers with no side walls, 6 to 13 m south of the real stair and to a court 0.9 m too low, so the flights stood over open air. The stair is rebuilt in its surveyed place: lawn 42.8 m at the foot, corner landings 44.6 m, court 45.8 m, pavilion terraces 46.5 m, from the 2021 survey returns read on the court's axes. The matched summer view from the path (`?light=day&season=summer&at=-45.5,-244,-2.85,-2.85,0.12`) shows the pavilions, both flights with closed stringers and rails, the green door and the panel. Riser counts, the door, the pavilion windows and the ironwork are estimated from the photograph. How anyone reaches the pavilion terraces is out of frame, so they are closed to walkers. The first row of court-facing windows now sits below the raised court and needs a view from inside the court. Planting: the photograph has mulched beds either side of the door walk with a clump of strap-leaved perennials on the east side, low shrubs at the west pavilion's foot, and two small trees in the court above, the east one turning orange. The game draws the two mulch beds bare and has no court trees. The headless walker climbs each flight in 18 steps and the keyboard walker went up and down both. [College housing page](https://www.wellesley.edu/life-at-wellesley/housing)

**Tower Court, Claflin and Severance, window bases.** 34 panes of the brick wings and one doorway stood with their sills 0.06 to 1.88 m under the surveyed ground: seven on the light court's walls at (−222, 24 to 43), five on the east block at (−208 to −213, 21 to 31), one at (−210, 55), four on Severance's lakeside return at (−227 to −234, 123 to 130), five in the inner court at (−225 to −234, 79 to 90), three on Severance's east face at (−209 to −211, 84 to 91), five and the doorway on Claflin's west flank at (−300 to −310, 70 to 84) and four on Claflin's south side at (−291 to −305, 120 to 131). The wing shell hung its storeys from the surveyed eave, read the old 15 m ground once at each wall's middle and let a pane stand 1.85 m deep. A bay now has a window only where its stone sill clears the ground at both jambs, which removes those 34 and 14 more whose sill band touched the grass; no window was shortened. Claflin's pointed garden doorway at (−304.6, 84.2) stood 0.12 m in the lawn at one jamb and now stands on its higher jamb. Standing views before and after from (−200, 27) west, (−198, 88) west, (−322, 77) east and (−300, 133) north show the half-buried rows gone and brick meeting the lawn. What the real base has at each of those bays (blank plinth, areaway, short basement light) is not in any photograph found: the College's Claflin courtyard view shows a raised ground floor with half-sunk basement lights in an areaway on the court side only. The photo request for the complex's lower windows stands. Planting: the matched views are of mown lawn against brick with no foundation shrubs; the references leave the bases obscured, so planting there is unknown.

**Lake House, window bases.** 13 sills remain under the surveyed ground and were left: four pointed windows at 40.86 m on the south end (−360 to −369, 107), 0.26 to 1.49 m under; three plain sash at 43.84 m on the north end (−357 to −364, 63.5), 0.25 to 0.57 m under; six round-headed sash at 43.84 m on the drive front (−356 to −358, 65 to 93), 0.08 to 0.44 m under. The 2006 Commons photograph shows the arched drive row near grade with a ramp falling to the door, so the row is real and was not dropped. The cure is the floor datum or a dip in the ground against the wall that the 2 m grid cannot resolve, and either needs a close photograph of the drive front with wall and ground together, and one of the south end. Planting was not compared.

**Raised edges across the campus.** `node tools/audit-raised-edges.mjs` looks along the ground at every edge of raised footing a walker can stand beside and reports those with nothing drawn under them. Closed after Munger: Stone-Davis's entry steps and Keohane's court steps (no side walls), Acorns' lake platform (a slab over up to 1.6 m of air; its stone edge now runs down to the lawn as a plain wall, which is not photographed), and the open ends of the shared stair flights (Wang's south-west landing stood 2.6 m over the ground at its head). Left and listed in `tests/raised-edges.test.mjs`: Wang's east entrance bridge, open beneath as a bridge is; one cell behind Acorns' platform; Pendleton West's terrace at its north-west corner (−73, −102.5); the head of Pendleton East's side stair (6.5, −65.5); 2 m of the Bates courtyard deck's north edge (413.5, 108); one cell by Cazenove's arcade (−209, −283); the Founders Terrace green-door flight where it reaches Green Hall's court (3, 76); and the landing of the Child Study Center's new front stair (552, −260.5), which has cheeks beside its treads only. Those from Pendleton on were measured, not looked at closely. The 16-study triangle ceiling in `tests/campus-public-facades.test.mjs` has two triangles left, so the next wall there needs geometry given up elsewhere.

---

## December 5 one rule for window sills

**Every exterior.** A window is drawn only where its sill stands 0.15 m over the ground at both jambs (`sillClears` in `dist/landscape-kit.js`, read once at build time from the ground each building is seated on). Where at least 0.9 m of glass would remain under the unmoved head, the sill is raised level to the higher jamb's ground plus 0.15 m and the pane cropped from below (`seatedSill`); otherwise the pane is left out, so on a slope the lowest row thins out only where the ground has risen into it. Walls, heads and storey lines are unchanged. The exterior checks counted 114 buried sills: Bates/Freeman/McAfee 49, Lake House 13, Jewett 13, President's House 13, Munger 6, Physical Plant 4, Butler 4 and one or two each at Clapp, Shepard, Green Hall, Weaver, Pendleton, the Stone Center, the Child Study Center and Stone-Davis, plus one bay of Pendleton West's low slot. Against the tree before the rule: Bates/Freeman/McAfee keeps 45 low panes raised and loses 17, Lake House 13 and 2, Munger 6 and 2, Jewett 14 and 0, Stone-Davis 9 and 0, Shakespeare 6 and 0. Tower Court, Green Hall and Pendleton still only drop. Their modules use the drop-only `sillClears`. Butler's launch doors are doors, not windows: their bottom rail now rises to the apron where the shore is higher than 33.04 m. Shepard's two were slate wall drawn in a glass tone and are no longer counted as panes. `tests/exterior-checks.test.mjs` holds every footprint at zero. The Lake House drive front keeps its round-headed row, raised. The President's House, where the earlier note had the floor rising about 0.8 m rather than the ground-floor row going, now has its floor raised (see the December 6 houses section).

## December 6 facade counts: Tower Court and Green Hall

**Tower Court, Claflin and Severance.** The College's October 2017 court photograph and the Commons court panorama show, on each long wing facing the court, five bays of three-light windows in three rows in the wall, level with the end pavilions' first three rows, and a fourth row in the banded wall dormers that break the eave; the pavilions have four rows and a fifth in the gable. The model drew four wall rows under the dormers' own row, five in all, and started each bay's stack 0.3 m over its ground, so where the court rises toward the tower seven heads stood over the surveyed 59.98 m eave. The wall rows now stand level at 48.50, 51.86 and 55.22 m and the dormer window drops to 58.58 m, the pavilions' fourth row, through the eave; the lowest row goes through `seatedSill`, so near the tower it is shortened from below rather than lifted (heads over the wall 7 to 0; court panes 50 to 40). Claflin's west range over the service court (July 2017 Street View) has four bays of paired windows in three rows and four banded wall dormers with a four-light window each, with small roof dormers between them; the model had eight evenly spaced windows in four rows under three small dormers. It now has the pairs, the four wall dormers and the small dormers moved between them. Its tall ground-floor windows, half hidden by a parked truck, are not drawn taller. The outer walls of Severance (east and lake sides), Claflin's south side and the east light court keep the drop-only rule: no photograph found shows them at the ground (the Street View points tried there see only trees). Panes 512 to 498. [Court, College photograph](https://www.wellesley.edu/ajax/campus-map/drawer/tower-court) · [Court panorama, Commons](https://commons.wikimedia.org/wiki/File:Tower_Court_complex_panorama_-_Wellesley_College.jpg) · [Claflin west, Street View](https://www.google.com/maps/@42.2924866,-71.3097493,3a,90y,90h,98t)

**Claflin's west service court, December 2026.** The July 2017 panorama from the drive past Lake House shows asphalt from the drive to the foot of the west range, with a delivery truck and a compactor standing at its first bays and a curbed shrub bed in front of the north pavilion's west face. The model drew the court as lawn crossed by the mapped service loop, which from the drive read as ground standing over the court. The surveyed ground there is flat at 44.0 to 44.6 m and agrees with the photograph, so nothing is graded; the court is now paved from the drive along the range to the loop (`claflinWestCourt` in `dist/service-courts.js`). The bed, the bank north of the pavilion and the inside of the loop stay ground: the shrubs and the compactor hide the pavilion's foot, and no photograph shows the middle of the loop. Panes unchanged (498). [Street View, July 2017](https://www.google.com/maps/@42.2924866,-71.3097493,3a,90y,90h,90t)

**Founders Hall and Green Hall.** The July 2017 panorama from the foot of the south stair shows, through the trees, glass just over the terrace wall on Founders' south range and beside the green-door stair; the College's Founders photograph shows the same on the hillside bays, windows reaching down to a short stone base. The module drew a pane only where its sill cleared the ground and, before that, left out any row whose sill was under the ground at the bay's middle. Every pane now goes through `seatedSill`, so a low pane is raised level to its higher jamb's ground and cropped from below, its pointed head kept, where 0.9 m of glass remains; on the two photographed south faces the row filter is lifted too. Panes 274 to 281: four on the Founders south range at about 43.8 m, one beside the stair and two elsewhere that had been dropped by a few centimetres. The north faces toward the Science Center, the west end and Founders' drawn north elevation keep the row filter: no photograph found shows their base. Through the trees the 2017 panorama also shows the block east of the stair with a stone lower storey, a slate roof and a dormer, which the model draws as plain brick in four rows; the view is too obscured to count it, so it is unchanged. [South stair, Street View](https://www.google.com/maps/@?api=1&map_action=pano&pano=sfsClFtDHjymJMvGPe5ytw&heading=354&pitch=12&fov=60) · [Founders, College photograph](https://www.wellesley.edu/ajax/campus-map/drawer/founders-hall)

**Founders Terrace wall, December 2026.** The July 2017 panorama from the foot of the south stair shows a stone wall with a level top running west from the stair head along the terrace edge, about 1.3 m over the grass bank at its foot by the stair, its top level with the upper ends of the stair rails. It was not drawn, so the bank seemed to run straight up to the building. It is now drawn in `dist/campus-stairs.js` at 43.3 m, about 1 m over the stair head, just outside the bluestone walk, from the stair's west cheek about 7.5 m west-north-west to where the surveyed bank in front rises to its top; it stops a walker from either side. Where it ends behind the shrubs is not visible in the panorama. [South stair, Street View](https://www.google.com/maps/@?api=1&map_action=pano&pano=sfsClFtDHjymJMvGPe5ytw&heading=354&pitch=12&fov=60)

**Founders south stair, the ground beside it, December 2026.** The hill beside the south stair looked higher in the model than in the July 2017 panorama. The ground there is the 2021 class-2 survey at 2 to 4 m spacing (`foundersGroundY` in `dist/campus-stairs.js`), and the panorama gives no level under it: through the trees the grass beside the flight lies about level with its treads, as the survey has it. Two things make the model's view look higher. The panorama stands farther from the flight than its position says: the stair's foot is about 10° under the horizon there, against 18° from the model's camera, 4.6 m from the flight. And the panorama shows a stone terrace wall, roughly 1.3 m high, west of the stair's head, which the model does not draw; at the survey's spacing it becomes a rounded crest. The ground is unchanged; the wall is not drawn. East of the green-door flight the survey also has a one-cell crest 2 m out from the block's south face (42.0 m between 39.1 and 41.0 m), but the panorama shows grass not far under the green door's sill there, so the ground at that wall may be too low rather than too high, and it is left as surveyed. [South stair, Street View](https://www.google.com/maps/@?api=1&map_action=pano&pano=sfsClFtDHjymJMvGPe5ytw&heading=354&pitch=12&fov=60)

## December 6 facade counts: residences

**Bates, Freeman and McAfee.** The College's photographs of 20 October 2017 show all three halls as four brick storeys of about 2.6 m over a taller ground storey of fieldstone and glass (McAfee on round pilotis), so five rows of openings is right where the ground storey stands clear; the 1989 form counts the brick floors. The game had five rows at a 3.1 m pitch with 1.09 m windows. The brick rows now sit 2.6 m apart under the surveyed rim with three-light sash 1.62 m tall at Freeman and Bates and two-light sash 1.2 m tall at McAfee, over a fieldstone plinth and pale band. Bates's east front has a blank bay at its south corner and six windows a row (it had eight), and its taller east stair block has a column of stair lights between the floors on its south face and one low ribbon window on each of five floors on its east face, the lowest about 2 m over the lawn, where the sill rule had dropped the bottom row. Freeman's east wall over the Bates dining pavilion, which the survey slants across 2.5 m, is stood upright there alone (the step option of `addSurveyRoof` on that part of the mesh) and carries three rows of four windows above the pavilion roof, as the Freeman photograph shows. Still missing: the glass penthouse on the stair block, and any photograph of McAfee's hillside faces. [Bates from the east lawn](https://wellesley-college.transforms.svdcdn.com/production/components/CPA_20171020_ACH_Bates_0854.jpg?w=1220&h=814&q=90&auto=format&fit=min&dm=1709139074&s=b0f049413980b6004ec128eaa0a2a755) · [College drive panorama](https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=42.2925975,-71.3007653&heading=178&pitch=12)

**Munger Hall.** The 2020 masonry photograph of the north centre shows three rows of tall sash under the curved gable and on the pavilion's outer bays, and the College's court photograph shows three rows on the main block's court front, five bays across its projecting centre, and three brick rows on the wings over a cut-stone storey, as the 1989 form records (three storeys on the main block, four at the south ends of the wings). The game had a 3.28 m storey pitch, two rows on the north front and on the court front, and bays about 4.45 m apart. The rows now stand 2.9 m apart at 43.8, 46.7, 49.6 and 52.5 m with bays near 3.7 m, the north front's bays are set out from the door, the gable's windows share the same rows, and a pale cut-stone storey shows where the lawn falls away to the south. The court photograph's three middle ground-floor bays of the projecting centre are glazed French doors, and are now drawn so. The wing walls whose surveyed rim is near 53.6 m still lose their top row. The 1989 form's polygonal bays with copper turret roofs near Central Street appear in no photograph found (the court view faces away from them, the masonry photograph shows only the north centre, and trees hide the hall from Central Street), so they are not drawn. [Masonry restoration photograph](https://stoneandlime.com/wp-content/uploads/2021/07/IMG_0436-scaled-e1627413236768.jpeg) · [College housing page](https://www.wellesley.edu/life-at-wellesley/housing)

**Stone–Davis Hall.** The July 2017 College Road panorama shows the entrance under a steep brick gable: over the door a tall mullioned stair light, then three rows of paired three-light windows and a four-light window in the gable itself. The game had three rows of single five-light windows 5.2 m wide over the door and left the gable blank. The entrance now carries the stair light, three paired rows at 49.3, 51.3 and 53.3 m and the gable window; the gable wall is the one the surveyed rim already drew. Either side of the entrance the same panorama shows the road front's three rows as groups of five narrow leaded lights about 2.4 m across, where the game had broad three-light sash 2.06 m tall; the road walls now carry those groups, 1.55 m tall, on the same rows and bays. West of the entrance the panorama also shows a two-storey oriel with a battlemented stone parapet and, on the roof above, a tall gabled dormer between two small ones; the oriel is now drawn in brick with stone corners, parapet and two seven-light groups, and the three dormers stand on the surveyed roof slope. The oriel stands about 1.2 m proud of the wall, as the panorama's shadows suggest, with merlons along its sides as well as its front; its own collision block, which shares the stations with the drawing, keeps the walker outside it. The lake side has no photograph yet and keeps its generic windows. [College Road panorama](https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=42.2914762,-71.3030235&heading=180&pitch=8)

**Lake House, north end.** The 2006 Commons photograph from the drive shows the north end with two windows a row, the lower one round-headed, its third nearest the drive plain brick, and a copper canopy over a stair at the lake corner. The game had five windows a row there; it now has two, 2 m and 8.5 m from the lake corner. The south end is behind trees in every photograph found, so its five windows a row and the two east ground-floor windows the sill rule drops (where Sanborn marks two storeys and a basement) are left as they were. The College's photograph of the lake front shows a round-arched ground row under two rows of plain sash and gabled dormers over every other bay; the lake front and the north end now have round-headed ground-floor sash where they had pointed ones, and gabled dormers stand on the surveyed roof slope, seven on the lake front and six along the drive front as the Commons photograph shows, each set just behind the wall head with its ridge running back into the slope. [Commons photograph](https://commons.wikimedia.org/wiki/File:Wellesley_College_Lake_House.jpg)

**Casa Cervantes.** The College's 2017 front photograph shows a two-storey house whose porch stands three risers over the walk. The game set its floors 1.9 m too low, so the ground-floor row lay under the lawn and the only row drawn sat 1.7 m up, between the two storeys. The rows now stand at 49.7 and 52.6 m: the ground floor on every wall and the upper floor where the surveyed wall is tall enough. The survey makes the front a one-sided slope rather than the photographed centred cross-gable, so its single upper window is still missing. The measured roof is highest along the whole north wall (56.2 to 57.5 m) and falls evenly south to 51.8 m, so a gable centred on the front would mean replacing the surveyed roof, not adding to it; the ridge sits about 3.5 m north of where the photograph puts it, which looks like an offset between the survey and the mapped outline and is worth checking in the survey itself. [College front photograph](https://www.wellesley.edu/ajax/campus-map/drawer/casa-cervantes)

**Homestead and Instead.** The College's photograph of 18 October 2017 from the west lawn shows both west gables with a pair of shuttered windows upstairs and one attic window near the peak, the south one over its glazed sun porch. The game had a single upper window on the south gable and none in either attic, because its windows were spaced along the wall and the surveyed gable is low at the corners. Both gables now carry the pair 1.4 m either side of the surveyed peak and the attic window on it. The dormers on the wing between the gables and the oriel's bay need roof work and are not drawn; the surveyed rim at the south gable's corners is probably the sun porch roof, which makes that gable look squatter than the photograph. [College photograph](https://www1.wellesley.edu/sites/default/files/171018_instead_0807_0.jpg)

**Dower.** The College's photograph of 18 October 2017 shows the west gable over its balcony porch: on each of the lower two floors the door, one window beyond it and two windows toward the south corner, about 2 m and 5.6 m from it; on the top floor a close pair either side of the centre and one further out on each side; and the arched light in the peak. The game had five or six windows a floor spaced evenly along the gable, two on the top floor, and a window partly behind the door. The gable now follows the photograph's layout, measured from the surveyed peak. The photograph puts the door and its two steps under the peak and runs the porch and balcony from about 2 m south of the door to the north corner; the drawn porch, which stood centred 2 m north of the peak, now does the same and stays walkable, with its rails on the open ends and either side of the steps. The long south side's two rows match the photograph but are too foreshortened to count. [College photograph](https://www1.wellesley.edu/sites/default/files/171018_dower_0823_0.jpg)

**French House.** The March 2025 Dover Road panorama shows the east cross gable with two small diamond-paned attic windows over its two upstairs windows, and the College's photograph of 18 October 2017 from the drive shows one attic window under the peak of the big north gable and a dormer with paired lights on the wing roof between the porch and the round stair bay. The game had the two main storeys right but nothing in the attics and no dormer. The attic windows now sit on the surveyed peaks, the cross gable's pair closer together than photographed because the surveyed gable there is narrow and lopsided, and a small dormer with a four-light window stands on the wing roof, seated on the wall head and the surveyed roof slope behind it. The cross gable still has one upstairs window where the photograph has two (the surveyed rim is too low at one corner for a second), and the round stair bay and the Dover Road shed dormer are not drawn. [Dover Road panorama](https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=42.2883029,-71.2968667&heading=244&pitch=0&fov=90) · [College photograph](https://wellesley-college.transforms.svdcdn.com/production/Life-At-Wellesley/Housing/CPA_20171018_ACH_French_1046.jpg?w=1220&h=814&q=90&auto=format&fit=min&dm=1709138505&s=7e634337d53ac674e81a16ac81ee2e85)

**Cedar Lodge.** The town assessor's photograph and the 2012 Washington Street panorama show two storeys of small white-framed sash on the shingled walls, the grouped upper light over the gabled entrance and, at the north-east end, a gable over the screened porch with two windows upstairs and one in the attic. The game's two rows, the grouped light and the porch match. Over the porch the survey has no upright wall: the porch's shed roof, 47.4 m at its front and 49.0 m at the wall, runs on into the main roof at the same pitch, about 0.85 m a metre, to the ridge near 53 m, and its heights change with depth, not along the wall as a front gable's would. Standing that slope upright, as was done over the Bates pavilion, would replace the measured roof rather than straighten a slanted wall, so the gable's two upstairs windows and attic window are left out until a clearer photograph shows which wall they belong to. The lodge is off the walkable campus and can only be seen from its lookout. [Assessor photograph](http://wellesley.jfryan.net/Wellesley/Images/MAP%20138%20PHOTOS/138-006%20frnt.jpg)

## Founders Hall

Added as a fifteenth building. This section *was* written with matched
viewpoints, so unlike the fourteen above it needs no re-checking.

**References.** Street View on four sides, in
`~/Documents/wellesley-refs/founders-hall/`: NE 2012-07 at 66 m, E 2025-03 at
80 m, S 2017-07 at 45 m, W 2017-07 at 57 m. Public domain in
`_public-domain/founders-hall/`: Day & Klauder's drawn **north elevation of
1918 at 7690 × 2739**, and two Daderot photographs of 2011 at 4320 × 3240.

**Viewpoint compared.** Each render taken from the panorama's own position and
heading and cropped to its field of view. Sheet:
`~/Documents/wellesley-refs/sheets/founders-hall.jpg`.

**Differences, biggest first.**

1. **The stone retaining wall along College Road is absent entirely.** From the
   NE panorama at `x=54.0, z=33.2` heading 245.3°, the photograph shows a
   rough-faced coursed-ashlar wall roughly 4–5 m high running north–south along
   the west side of College Road, with an arched opening at its near end on a
   small columned surround. The simulator shows brick meeting flat grass. This
   is the wall the "9¾" passage is cut into.
2. **No stone base storey on the east end.** The photograph has a dark masonry
   base pierced by narrow slit windows under heavy ivy; the model is red brick
   full height.
3. **No steps on the south approach.** The photograph has a flight of stone
   steps with iron handrails climbing between trees, with an accessible-route
   sign at the foot. The model has unbroken lawn.

**What matches.** Brick colour, storey count and window rhythm on the south and
west elevations read correctly, and the ivy on the south bay is present.

**Confidence: high** for items 1–3, each seen in a photograph and its matched
render side by side. The 1918 elevation is a design drawing, not a survey, so
check anything taken from it against a photograph.

**Coverage gap.** North and north-west return HTTP 403 from the Street View
Static API on every attempt — the metadata endpoint reports panoramas, but they
are user-contributed photospheres the static endpoint will not serve. South-east
and south-west have no panorama at all. The quad-facing elevation is covered
from the south, so the important face is not lost.

### The "9¾" passage

Not a modelling difference so much as a thing that is missing. Students painted
"9¾" inside this arch from about 2006; in spring 2022 students painted a trans
flag over it, it was repainted, and the College power-washed both off. Sources:
The Wellesley News, 4 May 2022,
<https://thewellesleynews.com/15458/opinions/editorial-board-calls-for-keeping-up-trans-flag-murals/>,
which places it on "the staircase between the Science Center and Founders
Hall"; and the College's own news item of 19 November 2014, which calls it "a
mysterious-looking passageway near Green Hall".

It is a real passage, not a recess: in, turn right, up a staircase. The owner
knows the building and confirms a run of similar passages cut through walls.
Location roughly `x 55–65, z 25–40`, opening facing about 58° ENE onto College
Road, ±10 m — derived from one panorama's bearing and corroborated by a second.
Reference shots in `~/Documents/wellesley-refs/_details/platform-nine-three-quarters/`.

### Tupelo Point

Not a building, recorded here because it is missing from the model's furniture
rather than its geometry. The tip of the wooded peninsula running SSE into Lake
Waban at the end of Tupelo Lane, about **123 m from the TZE house on a bearing
of 142°**, at `x = −13, z = 445`. The simulator already has the landform: the
Lake Waban polygon tapers from about 60 m wide at `z=380` to a single 10 m
finger at `z=440`, ending at that vertex, with six trees mapped within 70 m. It
has no name, no landmark entry, and **no path reaches it** — the nearest mapped
way is 128 m off. A path certainly exists in reality: the Library of Congress
holds Detroit Publishing Company negatives titled *Path to Tupelo Point* c.1908
(<https://www.loc.gov/item/2016814680>) and *Tupelo Point*
(<https://www.loc.gov/item/2016795945>), both public domain, both showing a
broad path through woodland ending at the water. OSM maps neither the point nor
Tupelo Lane, which is why OSM-derived path data will never produce it.

## December 6 window counts: academic buildings

**Pendleton Hall.** The Quad front was already drawn from photographs: two window rows of four-light casements under six gables on the straight wing, the tall hall windows on the east range, and the centre tower with its door, two pairs of lights, a wide window and a gable light. The register reads five rows on the angled wall because the tower's levels and the gable lights sit between the two Quad rows; that is the photographed front, not extra storeys. The 1989 form gives three and four storeys on the north side and says every window is rectangular, in pairs, threes or fours. The north, east and west walls had narrow single arched lights. Each of their bays is now a pair of rectangular lights in a limestone surround, in the same place and rows. Trees hide the north side in every panorama from the drive, so the grouping per bay there is still unknown. A second look from two more north viewpoints (March 2025 and a summer view) found the wall too distant or behind leaves, so it is unchanged. A September 2012 panorama from the drive below the east end does see that gabled brick end through the leaves. A closer look shows the gable itself carries a single column of grouped windows: three lights in a stone surround on the ground floor, a projecting stone bay of four lights with angled cheeks on stone corbels at the middle floor, and four lights high in the gable. The pairs to its right, three rows of them, are on the side wall beyond a brick chimney breast. The model had given the gable two pairs on each of two floors. It now has the photographed column, and the side wall keeps its pairs. The chimney breast is not drawn. The west end is not seen from any panorama: every viewpoint tried towards it shows Jewett, Davis or Green Hall instead. [Quad entrance panorama](https://www.google.com/maps/@?api=1&map_action=pano&pano=DXpYl-jmYeRBM5JVbdibsA&heading=20&pitch=8&fov=100), [east end panorama](https://www.google.com/maps/@42.2934504,-71.3046831,3a,30y,312h,95t)

**Davis Museum.** Rafael Moneo's galleries are lit from the roof, so the brick is almost blind, but the north drive shows a few openings the model lacked. Near the west corner of the north wall a column of three tall single windows climbs the full height, about five metres apart. Near the east end of the gallery block there is a column of three small square lights. At the low east end there is one narrow light high up, and a flat concrete canopy over a grey loading door and a white service door. All of these are now drawn, and the register counts seven panes where it counted none. The service door stands on its concrete landing about 0.85 m up, reached by four steps along the wall toward the east corner that meet the landing under the canopy's east end, as the panorama shows, with a pipe rail along the open front and the west end over the loading bay; the walker climbs the steps to the door and the rail keeps it on the landing. From the south-west corner of the road a September 2012 panorama does see the cinema block below the galleries: its brick is blind but for one pale louvre on each face beside the corner, the west one higher and narrower, and a wide white door at grade towards the north end of the west wall. These three are now drawn at the stations their bearings give. From the west drive a July 2017 panorama shows the gallery block's west wall: a pale concrete base about three metres high, a white stone band where the lower wall meets the upper block, four pale strips rising from the base to the band about four metres apart, and a framed louvre box standing on the band. Those are now drawn too. The same view shows that the wall south of the stair passage is a low block of about two storeys with a large white panel and one small square window, standing in front of the taller cinema block. The laser survey agrees: the roof between the passage and the cinema block is at 47.3 m, about seven metres above the ground. That wall now stops at the surveyed roof, the steep step from it up to the cinema roof is laid in brick as the cinema block's north wall, and the panel and the window are drawn. In the photograph the low block's front runs on south past the corner of the footprint, in front of the cinema block's west wall, but the survey has the cinema roof reaching that wall, so the model keeps the mapped outline there. [North drive panorama](https://www.google.com/maps/@?api=1&map_action=pano&pano=K_hgLiFJUtIF1l3un0mQMw&heading=172&pitch=12&fov=60), [loading dock panorama](https://www.google.com/maps/@?api=1&map_action=pano&pano=DAy7gzQknXQZrs13Ie2amQ&heading=242&pitch=12&fov=60), [south-west corner panorama](https://www.google.com/maps/@42.293254,-71.3077483,3a,70y,61h,98t), [west drive panorama](https://www.google.com/maps/@42.2935713,-71.3079166,3a,70y,73h,98t)

**Jewett Arts Center.** The register's three rows and 140 panes hold: the visual arts wing has its low lights under the screens, the glazed storey behind the cross columns and the lantern glass, and the music wing has one row of eight lights on each long side, matching the eight bays seen from the east lawn. On that east side the lights were in the middle of the wall; the photograph shows a clerestory band right under the roof slab, filling each bay between the cross columns above a plain brick panel. They now sit there. A July 2017 panorama from the Davis court now shows the music wing's west side: the same clerestory band under the roof slab between the pale cross columns, over plain brick panels, so the west side's mid-wall lights have moved up to match the east. The south wall is still hidden in every panorama; two more south viewpoints are also blocked by trees. Below the west clerestory the photograph shows a pale projecting floor slab about 6 m above the court, with a dark ribbon of lower-level lights tucked under it, and a pale glazed bay that runs from the slab up to the roof slab. A July 2017 view from the drive at the north-west corner settles where the bay is: it wraps the north corner behind a pale corner pier, and right beside it a brick stair tower rises about 3 m over the roof. The slab, the ribbon (stopping at the Davis link, where the drive passes under), the glazed bay with its white mullions and the stair tower are now drawn, the tower taking the place of the second clerestory light; Jewett reads 148 panes. The north-west drive view also shows the wall under the slab as plain brick, with no cross columns below the slab, so on the west side the columns now start at the slab. Under the stair tower a pair of white doors opens at grade onto the yard, and those are now drawn. A September 2012 view from the drive under the link shows the lower brick wall standing well back under the upper storey on thin round pale columns. That recess is now drawn across the three bays round the link, about 1.8 m deep, with the two columns under the overhang, and the walk follows it: a walker can step in under the upper storey and is held off the back wall and each column. The depth and the columns' places are estimates from the view. A low strip along the base of the east wing, possibly lower-level windows, is too shaded to read and is not drawn. [East lawn panorama](https://www.google.com/maps/@42.2935471,-71.3061622,3a,80y,289h,96t), [Davis court panorama](https://www.google.com/maps/@42.2935415,-71.3072051,3a,90y,108h,98t), [north-west drive panorama](https://www.google.com/maps/@42.293899,-71.307037,3a,100y,115h,98t), [drive under the link](https://www.google.com/maps/@42.2936862,-71.3069435,3a,70y,59h,98t)

**Houghton Memorial Chapel.** The transepts' north walls were generic. A July 2017 view from the north entrance walk shows the east transept's north wall square on, to the left of the entrance gable: three tall pointed lancets over a stone string course. That wall now has them, in the exposed stretch east of the north arm, through the shared sill rule, which takes the register from 35 panes to 36. The outline leaves that stretch narrower than the photograph suggests, so the lancets sit closer together than they should. No view shows the west transept's north wall, so it keeps the generic treatment. [North entrance walk panorama](https://www.google.com/maps/@42.2918996,-71.3043177,3a,45y,200h,90t)

**Keohane Sports Center.** The generic walls gave every face two rows of windows, 239 panes in all. Hardy Holzman Pfeiffer's 1985 recladding is almost blind. The long south front has no windows at all: two louvred gables, two low pent roofs and one central door. The west gable is blank metal over a brick base, the north side along Central Street is blank, and the old brick east gable is blank too. Those five walls now draw no window grid, which leaves 164 panes. The east faces behind the trees and the walls inside the court are not covered by any panorama and keep their grids. A 2012 view shows one of the court walls really does have a large red-framed window. The four photographed cladding walls are now pale warm grey over a 0.9 m brick base, and so are the roof's upright gable faces. The south front has its central entrance: a pale portal around red-framed glazed doors. It also has a standing-seam pent roof on each side, one running from beside the portal to the east end and one west of the second gable, and a square louvre under each gable apex. The east faces and the court walls keep their colour and their grids: no photograph or plan available here shows them. [South lawn panorama](https://www.google.com/maps/@42.2949726,-71.311968,3a,80y,352h,98t), [west gable panorama](https://www.google.com/maps/@42.295482,-71.3128076,3a,80y,82h,98t)

**Margaret Clapp Library.** The register's four rows are right. The 1916 south block shows three rows on nine bays (small lights at grade, the tall main storey, the attic lights), matching the model. Each end of the 1975 wings shows four rows of five bays: the glazed ground floor and three bands under the concrete balconies, over the pool on the west and over the entrance on the east. The model draws the same. The 1909 form's two storeys describe the old block only. The north wall is blank limestone under ivy in both. Two small differences are now fixed. The east wing's south lights alternate in the south-east photograph: a narrow slot, a square, a slot, a square and a slot in each of the three rows. They now do, where the model had five squares. The south block's west return shows a real bottom row of windows in the south-west photograph, where the model had small vents. That row now runs round the west return as it does on the south and east, seated by the shared sill rule. The register reads 141 panes in four rows. [South-east panorama](https://www.google.com/maps/@42.2911447,-71.3060443,3a,60y,323h,102t), [south-west panorama](https://www.google.com/maps/@42.2910991,-71.3068737,3a,60y,39h,102t), [West end panorama](https://www.google.com/maps/@42.2918923,-71.3070233,3a,60y,130h,102t)

**Science Center.** The register used to read no window rows: the science hill drew the building outside the per-footprint loop, so its panes had no owner, and its glass is a curtain-wall mesh the counter did not read. Both are fixed. The hill now walks the footprints the way the counter can follow, and the checks count a mesh named for a curtain wall as glass rows without asking for a wall behind each pane, since the glass is the wall. It now reads four rows and 186 panes. Every Street View of the building predates the 2020s rebuilding and shows Sage Hall instead; three more on the road side (2012 and 2017) do too, and a 2020 one is inside Global Flora. Skidmore, Owings & Merrill's completed-project photograph shows the zinc block with four rows of about thirteen punched windows, a glazed stair tower and a timber entrance. The model draws four rows of thirteen on that face, so they agree. The zinc lights now go through the shared sill rule. The glazed screen of the east timber door stands on the higher of its two jambs' ground.

**Lulu Chow Wang Campus Center.** The register's one row and two panes was a counter limit: the glass is drawn as curtain walls, and naming that mesh as windows makes every head fail the wall check, because the glass is the wall. The curtain-wall rule now counts it: four rows, the same four levels the photographs show (the open undercroft on pilotis and three floors above). The west front (edges 17 to 23) was wrapped in continuous glass bands with three angled glass bays. The 2020 west lawn view and the 2017 south-west view show brick boxes with separate openings, and they are now drawn that way. The lower box has a ribbon at its head with a dark recess under it, a small square light, and one projecting glazed box. The upper box has one tall window and glazed corners. Over the dining room at the south end there is a row of punched lights. With the curtain-wall rule it reads 268 panes in four rows. A third look changed the reading. The west lawn panorama is a visitor's photosphere placed about 35 m too close; from where it was really taken, the fold's high point stands over the corner of edges 22 and 23. So the left box in the photograph is edges 23 and 24, and the middle front under the fold is edge 22. The front still read as a solid stepped wall down to the lawn, and it is now drawn as the photograph shows it. The ground storey under the boxes is dark: a brown base wall under the middle front, and under the left box the open undercroft, dark behind round pilotis. It stands on the line the walker already stops at, so the walk is unchanged. Pilotis on edge 24 stand against that wall, within the 35 cm the walker keeps from it. The lower box stands 0.45 m out and runs to about 48.3 m. The upper box stands 1.25 m out, overhanging it on a pale soffit, and rises right up under the fold with no blank wall between them. The run is mitred at every corner from edge 17 to edge 24, and closed at the prow flank and at the north-west corner. Openings: the ribbon with the slatted recess under it now sits on the left box, which also has a glazed north-west corner. The projecting glazed box and the small square light sit on the middle front, with a tall glazed corner beside the fold's high point. From the south-west, edge 17 is a two-storey frame of tall lights, five bays wide, under a roof terrace with a glass rail and no upper box. The register reads 247 panes in four rows, and its lowest wall top is now the terrace at 9.68 m. Both panoramas south of the building, on the lake side, look at the Physical Plant; trees and the hill hide Wang, so its south and lake faces are unchanged. The undercroft under the north-west box is now open the way the photograph sees it, with planting showing through. The enclosed ground storey stops on a line 6 m in from edge 24: the wall under edge 23 runs on to it, and it turns north to the wall under edge 0. A walker can go in from the west lawn, between four freestanding round pilotis in two staggered rows, and out on the north side under edge 0, where the ground stays level for a few metres before the College Road bank. Each piloti is a collision block, the strip is paving rather than planting, and a dark soffit covers it. The projecting glazed box on the middle front was an angled prism; it is now the rectangular box the photograph shows. It stands a metre out of the lower box, with glass on its front and both sides, a dark base band and a bronze cap; the register now reads 249 panes. From the south-west the edge 17 terrace box is the same red-brown brick as the rest, with only its glass parapet pale, so it keeps its colour. [West lawn panorama](https://www.google.com/maps/@42.294535,-71.3095864,3a,90y,91h,98t), [south-west panorama](https://www.google.com/maps/@42.294309,-71.3095189,3a,90y,66h,98t)

**Nehoiden golf house, December 2026 count.** The nearest panorama, on Washington Street by the club car park (August 2023), looks across the lot into trees; the house is not visible from any road, so the club's sixth-fairway photograph is the only view. Brightened, it shows the fairway face as a flush fieldstone wall with one door at the west end, then three posts with curved shoulders framing two dark openings, the small light panel between them and the open east corner. The model had carried the porch along the whole face behind a fifth post; the west third is now solid wall with its door, and the porch starts at the first shouldered post. The hipped roof stays on the 2021 survey. [Club course photograph](https://nehoidengolf.com/sites/default/files/nehoiden_web_tour6th_1300px.jpg), [Washington Street, August 2023](https://www.google.com/maps/@42.2894428,-71.3004666,3a,90y,128h,93t)

**Global Flora, December 2026 count.** No change. The only new panorama tried, on the path east of the building (March 2020), is a construction-fence view before the conservatory was finished; with the earlier eight-sided search it leaves no Street View of the finished building. The model keeps the architect's courtyard photograph as its reference. [East path, March 2020](https://www.google.com/maps/@42.2937111,-71.3012776,3a,90y,270h,93t)

**Nehoiden House.** No change. The house at 91 Dover Road has no Street View coverage from either road, and the College's page has no photograph. The model keeps one row of twelve generic windows under a 6.4 m LiDAR eave.

**The nine unnamed footprints.** Footprints 284, 285, 286, 288, 304, 305, 307, 308 and 309 have no name in the map data or the College's buildings layer, and OpenStreetMap tags them only as buildings (285 carries the address 741 Washington Street). Three can be seen in Street View, and they are now drawn from it by a module of their own, dist/campus-outbuildings.js. All three are stained timber with vertical boards, not brick. Every opening is placed from oblique views and is approximate; the faces no panorama shows (309's south and ends, 308's north and west, 288's east) have none. The other six cannot be seen. 284 and 305 stand in woods that hide them from the nearest trail panoramas. 307 is behind trees and the batting cage at the softball field. 286 is hidden by planting from the only panorama near it, a 2020 photosphere on the brick path beside it. 285 and 304 have no panorama within 100 m, and from Washington Street they are behind trees. Those six keep the generic walls.

**Footprint 288, the field house.** It stands by the west campus track. From the car park (September 2012) its north gable end has an overhead door with a row of small lights and a name board over it, and a lower west wing with one small window. From the south-west (July 2017) the north-west block has two small square lights high under its eave, the south block has a door under a small gable hood, and the south face has a square window with a smaller light above it. The surveyed walls and roof stay, and the roof is now brown shingle. [Car park panorama](https://www.google.com/maps/@42.2944416,-71.3149819,3a,35y,209h,94t), [field house south-west panorama](https://www.google.com/maps/@42.294095,-71.3152912,3a,55y,38h,102t)

**Footprint 308, the garage.** It is a long garage under a steep gable among the trees east of the Botanic Gardens (July 2017). The gable end facing the drive has a wide open bay, the wider west end has a lean-to, the boards stand on a low concrete base, and no windows show. [Garage drive panorama](https://www.google.com/maps/@42.2938311,-71.3010203,3a,100y,276h,95t)

**Footprint 309, the cabin.** It is a one-storey cabin under a low hipped roof of dark shingles above the softball field (September 2012). Where the ground falls away to the south a concrete foundation shows. Its north face has a door near the east end and two sash windows. The model-room entrance has been moved east to the photographed door, so the door is drawn there and both windows are back. [Cabin path panorama](https://www.google.com/maps/@42.294954,-71.3162368,3a,90y,180h,90t)

## December 6 facade counts: public buildings

**Billings Hall.** The College front photograph shows one sash column under each of the four outer gables and dormers. Each column has two storeys of sash, and the gable or dormer window above is its third. The centre column over the door has two more windows under its gable window. The model had spread seven evenly spaced columns of three rows across the front, out of line with the gables, which added a fourth window to every outer column. The front now draws those five columns under their gables. The towers keep their three tiers. With the main eave lowered to 44.3 m, the centre's third window no longer fitted under it and dropped out. In both photographs the centre bay rises between the towers to their cornice, and its plain gable stands on that cornice with its window a storey above the towers' top tier. The model now draws it that way, so the centre reads as door, two windows and gable window. The towers show two sash a tier toward the lawn, not four. The outer gables and dormers now have the photograph's shaped outline: a short kneeler, sides that swell out and draw in to a pointed finial. The outer columns were already right at two rows under their gable windows. [College front photograph](https://www.wellesley.edu/ajax/campus-map/drawer/billings) · [Street View, July 2017](https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=42.2915505,-71.3050584&heading=199&pitch=12&fov=90)

**Schneider Center west and south walls.** The September 2012 panoramas from the drive to the west and south-west, read with the College photograph, show the west wall as three brick gables with tall arched windows, the north one narrower, and the door between the middle and south gables. At the south end of this wall is a two-storey block whose gable stands about 2 m over the main eave. The gable has an oculus, with four narrow sash a storey below it. South of the block are four more narrow ground-floor sash. The model had one arched gable north of the door, one south of it, and a broad arched gable where the block stands. The block now carries its oculus, its raised gable and its eight sash, and the north side has the two gables the panorama shows. The south front shows two pairs of ground-floor sash either side of a chimney gable, where the model had three evenly spaced windows. The panorama also shows that front two storeys high under a hipped roof. Its upper floor has two sash at each end, and a chimney gable between them with an arched window each side of the stack. The roof revision now matches. The south 12.9 m of the range has a 43.6 m eave, about 6.7 m over the ground, and a hipped south end. Its ridge runs on at 48.6 m. A brick step closes each side where the block meets the lower 41.4 m eave to the north. The oculus gable now stands on the block's own eave. The south front has its six upper windows, its chimney gable and its stack. This also clears the register's pinned disagreement, under which these walls stood 2.9 m below the LiDAR eave. Two things remain unknown: the block's east wall, which no photograph shows, and the upper floor of the west wall south of the oculus gable, which is behind a tree. Both still draw ground-floor windows only. [Street View, west, September 2012](https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=42.2911157,-71.3056393&heading=120&pitch=8&fov=90) · [Street View, south-west, September 2012](https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=42.2907855,-71.3057415&heading=35&pitch=6&fov=90)

**Fiske House.** The January 2013 photograph from the Central Street gate shows the east face of the mansard block three bays wide. It has three dormers over three upper sashes, with the brick chimney beside the north dormer and a fire escape below it. The model had four bays on this face, with one dormer meeting the chimney. It now has three. The ground floor is hidden by the gate wall. Two September 2012 panoramas fill in the other sides. From Central Street, the east part of the long north wall shows the same shingled mansard over a cornice, with dormers over closely set upper sashes; trees hide the west half. The model had a third storey of plain wall there and wider bays. It now has the mansard, with dormers on the taller range the survey measures, and the two photographed columns at the east end. The same panorama shows the flat-roofed one-storey block at the east end of the ground floor, which the outline already carries as the north projection, with its two windows. Above it, the east block's north face had been a blank wall. The photograph shows the mansard continuing across it, with two upper sashes, each under a dormer; the 2013 gate photograph adds a third column on its east return. The model now draws that face. The lower west range keeps two plain rows. From the west, the end of the west ell has a blank upper storey and one small window at the stair landing. The model had two full windows there; it now has the landing window. [Street photograph, January 2013](https://wellesleyhistory.wordpress.com/2013/01/18/original-hunnewell-schools/)

**Physical Plant south wall.** The July 2017 panorama from the road to the south shows the long south wall of the lower wing. It is plain brick with one full-height glazed bay, about 5.7 m to 26.4 m from its west end, with a louvred band at the head. Blank brick runs on to the corner under the stack. The west approach panorama sees the same bay end-on. The model had a 5 m glazed strip and three rows of six punched windows. It now has the single full-height bay and no punched windows. The 10.7 m east end keeps its three rows because foliage hides it in every view. Sanborn 1912 and 1919 mark two storeys at most. [Street View, July 2017](https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=42.2936137,-71.308508&heading=28&pitch=10&fov=90)

**Wellesley College Club north wing.** The July 2022 panorama from the drive shows the north wing's east wall. It has two tiers of separately framed white sash, with low ground-floor sills. The model drew one row of broad ribbon windows here, because a second row did not fit its 3.2 m storey rule under the 6.3 m wall. The wall now has two tiers of five framed sashes. The window widths and spacing in the photograph vary, so even spacing is used. The wing's north wall is not in view and keeps its ribbons; the west wall is covered below. The main block's concrete frame, recessed ground floor and three curtain-glazed bays are still drawn as two ribbon rows. [Street View, July 2022](https://www.google.com/maps/@?api=1&map_action=pano&pano=7ECSpopIcidpA4KnEhNbTA&heading=235&pitch=6&fov=90)

**Wellesley College Club main block.** The same panorama shows the main block's east front as a concrete frame between brick end piers. Its upper storey has three bays of curtain glazing, four lights wide and three high, behind a balcony rail, under a deep concrete fascia. That storey is carried forward on its floor slab over a recessed ground floor. Below, the two outer bays are glazed and the middle bay is a brick panel with the door. The model drew this front as two rows of eight brick-walled ribbon windows. It now draws the frame, the slab and fascia standing 0.95 m forward, the three curtain bays and the ground floor beneath. At walking height the piers and columns stand only 0.45 m proud, within the outline a visitor meets. Storey heights are fractions of the measured 8.9 m wall, read from the panorama. [Street View, July 2022](https://www.google.com/maps/@?api=1&map_action=pano&pano=7ECSpopIcidpA4KnEhNbTA&heading=235&pitch=0&fov=90)

**Child Study Center.** The July 2017 campus-walk panorama shows the north wall beside the portico. Its tall classroom windows each have an upper sash over a many-light lower sash. They run from about 0.9 m over the portico floor nearly to the cornice, about 1.8 m wide and 3.3 m tall. The model drew small 1.1 by 1.7 m sashes 0.67 m over the ground, so they sat low on the wall. The main-floor windows now take the photographed size and are measured from the portico floor. The 1989 form records a basement. A basement row stays only where the ground falls more than about 1.6 m below the floor, on the south and east. The panorama may show three windows on the north wall where the model has two. The south and east walls are not in view. [Campus walk, July 2017](https://www.google.com/maps/@?api=1&map_action=pano&pano=06LbNwA9CY0pWfEaTMuuHw&heading=112&pitch=4&fov=90)

**French House Carriage House.** The March 2025 panorama from Dover Road matches the model's openings: two upper sash on the forecourt front, pairs of low windows beneath them, the glazed loft doors over the carriage doors, and three narrow sash on the south-east return. The register had read no panes here, because the photographed dark glass is greyer than the blue-green tones the exterior check counts as glass. The check now names that tone as well. The house reads 11 panes, which the check groups as one row because the low and upper sills lie within 1.5 m of each other. No other building's figures moved. [Street View, March 2025](https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=42.2883029,-71.2968667&heading=244&pitch=6&fov=70)

**Wellesley Community Children’s Center.** The September 2012 panorama from the path to the west shows one storey of grey siding under a hipped roof. A central front gable stands over a recessed porch, with a railed play deck in front. One sash shows on the set-back north wing, and a door and two windows under the porch gable. That is near enough to the model's two windows on each of these walls that nothing was changed. The roof did not match. The surveyed roof rose to a 62 m spike along the north-west wing's east wall, where the photograph shows a plain hip, and walls followed it up. The wing's rim now stands on its measured 54.1 m eave. Its roof is rebuilt as a hip to a 57.0 m ridge, the height of the surveyed ridges beside it, and closed against the main roof. One of the two window heads the check found over the wall goes with the spike. The other, on the south front, comes from a separate rim height that no photograph shows. Panoramas from the north, east and south show only trees or neighbouring buildings. [Street View, west, September 2012](https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=42.2949091,-71.2996&heading=88&pitch=3&fov=45)

**Harambee House.** The September 2012 panorama from the drive to the north-east shows the north front. It has a four-column portico, a door between two windows under it, one window on the east wing and a diamond-paned window on the west wing, all on one floor over a low plinth. This matches the model. The east side, where the model draws two rows because the ground falls about 1.5 m from the front, is hidden by shrubs in that view. In the July 2017 panoramas from the south it is hidden by trees, so those rows are unchanged. [Street View, north-east, September 2012](https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=42.2910326,-71.3064962&heading=205&pitch=8&fov=90)

## December 6 facade counts: houses

**President’s House.** The College lawn photograph, taken from the lake lawn to the south-west, shows two full storeys under a cornice and roof balustrade, three dormers on the lake slope and one on the sunroom end, five bays on the main lake front (a glazed centre door between tall ground-floor windows with flat caps, shuttered windows above), the lower north wing at the left, and the one-storey sunroom at the right with a terrace and rail on its roof, a glazed door five risers above the lawn on its lake side and one wide window of three sashes on its end. The ground floor, at 39.62 m, used to lose every window on the uphill walls, where the ground reaches 40.25 m. It now stands at 40.42 m, 0.8 m higher, so every ground-floor sill clears by the 0.15 m rule; the upper row moved to 44.58 m, behind the terrace rail as in the photograph, under the surveyed 47.70 m eave. A grey plinth runs below the floor, deepest on the downhill north end where the ground falls to 36.8 m (Sanborn’s “2B”, the part over a basement). The main block gained its roof balustrade, the sunroom-end dormer, a third window over the terrace and the grouped sunroom window. The surveyed eaves are unchanged. The photograph shows the north wing with two rows of windows and a cornice only a little below the main one; the survey puts that wing’s eave at 44.20 m, too low for a second row, so the wing keeps one row until a photograph from the north settles it. [College lawn view](https://www.wellesley.edu/ajax/campus-map/drawer/presidents-house)

**Zeta Alpha House.** The society’s photographs and the July 2017 Street View from Tupelo Lane show one storey on every side, as Sanborn 1912 and 1919 mark it; the upper pane the register counted on the front is the transom over the door and sidelights, which the photograph has too. The ground falls about 1.3 m to the back, where a fieldstone basement shows. The rear gable, blank before, now has its two triple windows with three transom lights each, two small gable lights beside a blind oval, corner pilasters and two cellar windows; the east wing side has three shuttered windows (two before), every wing window has dark green shutters, the portico has four round columns beside its two end piers (two before), the wings have low hipped roofs, and a painted chimney stands at the back of the ridge. The west wing side and its terrace were not photographed and are unchanged. [East side Street View](https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=42.2907204,-71.3059815&heading=245) · [Society photographs](https://www.societyzetaalpha.org/alumnae)

**Slater International Center.** The July 2017 Street View on the front walk, the 2016 Historical Commission profile photograph and the College campus-map photograph all show one storey, as Sanborn 1919 marks it; the upper pane the register counted is the lattice transom over the door, which the photographs have too. The two Palladian windows are large: the round-headed centre light rises nearly to the frieze between tall sidelights under small entablatures. They were drawn small, under a wide blank band; the centre light is now 2.45 m tall with a 0.53 m fan, the sidelights 2.18 m, on an apron course. The walls are pale aqua (`#a4d9da`) as in the College photograph. Still different: the portico has one round Ionic column and one square anta a side (the model has two round columns a side, set in `dist/slater-entry-site.js`), a broad timber deck has replaced the stone steps since 2017, and the roof is hidden behind the front cornice where the survey roof shows as a gable. The north and east faces were not photographed. [Front Street View](https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=42.290558,-71.3070854&heading=71) · [College photograph](https://www.wellesley.edu/ajax/campus-map/drawer/slater-international-center)

**Tau Zeta Epsilon.** The July 2017 Street View from the lawn west of the entrance matches the model’s counts: the two-storey entry tower with its round arch, a narrow window each side and one window above; one window on the west end of the north block and three on the north face; both chimneys. What it adds is now drawn: a small white gabled dormer on the west slope against the tower, a low dark roof light on the north slope toward the east end, red board shutters (brown louvres before) and white window frames, and an open arch: plastered reveals and soffit with the red panelled door set back left of centre, where a brown door filled the arch. The east side and the south gable were not photographed. [West lawn Street View](https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=42.290091,-71.3068006&heading=95)

**Weaver House.** The College admission photograph from the drive, the campus-map photograph and the July 2017 Street View on the circular drive show the three-bay shingled entrance block with two half-towers: three-sided bays corbelled out on brackets over the ground storey, three windows on the second storey (one per facet), one on the third, each under a flared turret hip. The middle bay has two columns, a window over a small attic window on the east and the tall round-headed stair window on the west; inside the portico a glazed red-brown door stands left of a large stair window, and two windows sit under the east half-tower. The model had a flat front with one window per storey in each bay, two doors and a single middle stack; it now has the half-towers, the two middle columns, the door and stair window and the two ground-storey windows. The clapboarded east block has two pairs of sashes in each of its three rows, in dark red-brown frames (three single windows a row before). Walls, porch and pediment are sage shingle (`#b4c1b1`) as photographed. Not changed: the centred hipped dormer and the gambrel itself (the survey roof is kept), the west ell’s prow bay and fieldstone basement, and the lake side, which no photograph shows (the 1989 form describes three dormers and a polygonal bay there). [Drive Street View](https://www.google.com/maps/@?api=1&map_action=pano&pano=UY_YixuX0GbgGmu3idohDg&heading=178&pitch=0&fov=90) · [Admission photograph](https://www.wellesley.edu/admission-aid/connect-with-wellesley/on-campus/directions-and-parking)

**Cheever House.** The 1978 inventory photograph (MHC WEL.135) and the 2015 photograph from the curved drive show the front in three bays between four full-height pilasters: two shuttered windows in each side bay on the ground storey beside the porch, one capped and shuttered window in each side bay above with a Palladian window (an arched centre light between narrow side lights) over the porch, and two short windows in each bay under the cornice, each pair framed by three shutters; one dormer of three lights is centred on the front slope, and two tall stacks and two shorter ones rise from the main block. The model had one window a side bay below, three wide windows under the cornice, a single round-headed light, no pilasters, no dormer and two stacks; all of these are now as photographed. The porch now has the photograph's four columns across its front, in two pairs either side of the door, and each column, with the outer pair's partners at the wall, has its own collision block, so the walker stops at it instead of passing through. The porch deck and its three steps, which the walker's feet used to pass through, are now footing at their drawn heights. Not changed: the north end, where the survey roof runs to the ground with no wall, the wing’s dormer and chimneys, and the two-level side and rear porches the 1978 form describes. [2015 drive photograph](https://theswellesleyreport.com/2015/04/wellesley-trails-walk-on-may-2-cheever-house-sudbury-path/) · [MHC WEL.135](https://mhc-macris.net/#!/details?mhcid=WEL.135)

**Horton House.** The August 2023 Street View from Washington Street shows the road side. The tall pavilion gable is plain brick: two windows on each storey over a string course and a triple window in the gable. The model had a projecting cast-stone bay of three windows a storey there; that bay belongs to a face no photograph reaches (the College faculty-housing photograph shows one, probably on the garden side) and is no longer drawn on the road. The set-back wing to the north-east has a small front gable at its south-west end (a wide ground window, two windows above, an attic window), the round-arched entrance, two rows of windows under its low eave and two gabled dormers; it had one row and no door, gable or dormers. The south-east side and both ends were not photographed. [Washington Street Street View](https://www.google.com/maps/@?api=1&map_action=pano&pano=oCpj0aqJvfUsbjxNMjKBtg&heading=162&pitch=0&fov=45)

**Shepard House (668 Washington Street).** The College faculty-housing photograph of 668 Washington Street shows four steep gables on the drive front, the middle two over one-storey dark bays; its gable rhythm matches this footprint, though no source found names it Shepard. The two middle gables are hung dark with a wide three-light window (they were pale with a two-light window); a small gabled dormer stands on each of the two front roofs beside them (none before); three brick stacks rise, not one. No Street View reaches the house; the south-west side and both ends are unphotographed. [Faculty housing photographs](https://sites.google.com/wellesley.edu/faculty-housing/faculty-housing-facilities/apartment-buildings)

**Shakespeare House.** The 2011 and 2006 Commons photographs (front from the south-east, the north-east gable from the road) and the College campus-map photograph show the front ground row as five separate leaded casements with posts between them; it was drawn as one six-light strip. The front and back dormers have three-by-two lights about as tall as they are wide, high under each gable; they were half again too tall and now sit over a timber rail. The north-east gable has a three-light window (two before), a small stair light near its north corner, and a brick chimney on the gable wall south of the ridge, now drawn proud of the wall there instead of inside the roof (it stops at the wall line so walkers meet the house, not a stack they pass through). Not changed: the east end of the front, where the main roof sweeps down over an enclosed bay with an arched door and four leaded casements; the model keeps its open porch, whose walk and steps lead to the door. [Commons front](https://commons.wikimedia.org/wiki/File:Shakespeare_House_-_Wellesley_College_-_DSC09671.JPG) · [Commons back](https://commons.wikimedia.org/wiki/File:Wellesley_College_Shakespeare_House_back.jpg)

**Ridgeway Apartments.** The July 2022 Street View frames from Norfolk Terrace show the two street wings with two window groups on each of three storeys, each group a narrow, a wide and a narrow sash with the wide centre unsplit; the model split the centre, so each group read as four lights, and now draws three. The north-east wing's fieldstone has two basement windows, a three-sash one under the group by the recess and a single one under the far group; both are now drawn, seated above the measured grade. The roof's street side carries two hipped dormers the model lacked: one with a single window over the recess and one with two windows on the north-east wing. The gallery columns are stout square posts and are now twice as thick. Not changed: the south-west wing's single basement window (the measured grade there stands within 0.15 m of the floor, leaving no room for it), the stair's left handrail (the photo shows one on the right only, but the railing is also a walking barrier in `ridgeway-entry-site.js`), the deep boxed eaves, and the back faces, which no street photograph shows. [Street View](https://www.google.com/maps/@?api=1&map_action=pano&pano=_AjaY2TXWoqZfhEt3YdYvA&heading=140&pitch=0)

**Stone Center (Simpson Cottage) and the Kao Center.** The College's campus-map photograph of the cottage front shows two windows side by side in the west wing's timbered storey, where the model had one, and a gabled roof dormer with one window over the east section beside the tower; both are now drawn. The tower's single arched ground window and single windows above already matched. Its campus-map photograph of the Kao Center's west front shows an upper ribbon of eleven storey-high panes, wide and narrow in turn (the model had six equal ones), the ground glazing ending a couple of panes past the lobby door, then dark gray stacked masonry stepping into the slope, and a flat glass canopy over the door; all three are now drawn. Not changed: the tower is drawn about 5.9 m wide where the photograph shows it about as wide as the west wing, but its roof follows the survey; and the Kao road and back faces, which no current photograph shows. [Campus map: Simpson Cottage](https://www.wellesley.edu/ajax/campus-map/drawer/wcw) · [Campus map: Health Service](https://www.wellesley.edu/ajax/campus-map/drawer/health-service)

**West Lodge.** The College archive photograph from Central Street, a 2014 street view and a March 2025 Street View through bare trees show the north side with two cross gables: the larger, west of centre, has a pale painted three-sided bay window at the ground storey, three sashes across its front under a slate hood, where the model had a blank stone front; the smaller, over the entrance, has one window in its peak above the hooded door, where the model had no gable. Both are now drawn, and the ground window between them moves clear of the new bay. The roof slates are laid in red and green bands across the gray, now drawn as two bands on each long slope, and the chimney now stands on the ridge rather than on the north slope. The bay now stands about 0.7 m out from the wall, as a three-sided bay of its proportions does in the photographs, and the walking outline is widened to the gable front and the bay's faces, so the walker stops at the glass. Not changed: the south side (a possible cross gable near the east end, hidden by trees) and the west gable, which no photograph shows. [Street View](https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=42.2958847,-71.3130625&heading=167)

**Hallowell House.** The only photograph is the small winter view on the College's Faculty Housing page for 670 Washington Street, taken from the south through a tree. Window counts cannot be read from it, so none change. What it does show is a tall, steep brick gable standing directly beside the dormered eaves of the next wall, rising nearly to the ridge; the model had a low, shallow gable centred on that wall. The survey's eave climbs to 54.3 m about 3.4 m from that corner, so the gable now stands there, 4.6 m wide and as tall as the survey allows, with its window and a small light in the peak. Not changed: the north-east end, which the photograph may show as a second big gable but the survey draws hipped; the north-west side and south-west end. [Faculty Housing apartment buildings](https://sites.google.com/wellesley.edu/faculty-housing/faculty-housing-facilities/apartment-buildings)

**President's House, second look.** Against the College lawn photograph again: the walls are pale blue-gray clapboard, not cream, under white trim and a deep white cornice with modillions, and every upper window has black shutters reaching its full height. The lake front's upper row is five single six-over-six sashes, each between its pair of shutters. Its ground row is four tall six-over-six windows under caps, with a glazed door at the centre, a black lantern on either side and stone steps down to the lawn; the model had a fifth window there and grid sashes everywhere. The three roof dormers behind the balustrade have flat, corniced tops in the photograph and six-over-six lights. The terrace end, recounted from the second crop: three shuttered windows over the balustraded sunroom roof; below them, from the lake front, one window, a glazed door whose steps run down along the wall behind a white rail, a lantern, and a wide window of two sashes. The model had one group of three sashes there. Not changed: the north wing still has one row under its surveyed 44.2 m eave, though the photograph shows two.

**Slater International Center, portico.** The College's campus-map photograph shows the four supports of the portico standing in one line along the landing's front: a round Ionic column either side of the door and a square anta at each outer corner. The model had four round columns, an inner pair close to the wall and an outer pair forward. The two round columns now stand forward beside the door and the outer pair are square, with the walking barrier moved with them. [Campus map: Slater International Center](https://www.wellesley.edu/ajax/campus-map/drawer/slater-international-center)

**Ridgeway Apartments, stair rail.** The July 2022 view up the entrance stair shows a single black iron rail, on the right as one climbs; the left side of the steps is open to the planting. The model drew a rail on each side, and the walking barrier held both. Now one rail is drawn and only that one stops a walker; from the open side a walker steps down to the lawn. [Street View](https://www.google.com/maps/@?api=1&map_action=pano&pano=_AjaY2TXWoqZfhEt3YdYvA&heading=140&pitch=0)

**Weaver House, roof.** The College's photograph from the drive shows the central block under a gambrel: a steep, slightly flared lower slope breaking to a shallow upper one, hipped at the ends, with one hipped dormer holding a single window centred over the middle bay between the half-towers. The block's front roof was one plain slope with no dormer. It now breaks into the gambrel profile, its ends are closed, and the dormer stands on it. The surveyed roof behind it is unchanged. The register's three storeys stand, and the dormer's window is pinned as the fourth row.

**Global Flora, glasshouse bays.** The architect's evening photograph from the visitor courtyard shows the whole north slope of the roof: seventeen bays of film between the two gables, and along the top an opening vent in every other bay, nine in all, with one at each end. Their interior photographs show deep galvanized portals, each long south cushion running unbroken from the ridge to the eave, and the glass wall between the two biomes meeting one of the portal columns. The walk-in conservatory had twenty bays and two purlins across every south cushion. It now has seventeen portals and no purlins, with the vents framed in the upper row of the north slope and the biome wall on the eleventh portal. The outside of the glasshouse already had seventeen bays, but it opened a vent in every bay and drew the north slope as one sheet. Outside, the vents now open in alternate bays, nine in all, and the north slope has the two photographed rows. Interiors are closed in the public build, so the inside changes will show only when they reopen. [Architect's project page](https://www.kvarch.net/projects/wellesley-college-global-flora)

**Whitin Observatory, west side.** The July 2017 view from the west lawn shows the white centre wing with five windows north of its recessed door and one south of it. The middle three of the five are taller and share one sill. Each window has an upper sash of small lights over a single pane, and every head sits just under the cornice. The cornice height in the view matches the model to a few centimetres on the surveyed ground. The model had two windows and a glazed door on that face; it now has the six windows, each placed through the sill rule. In the notch at the north end of the face, beside the big dome's wing, the same view shows an aluminium entrance: glass doors between two fixed lights under a thin flat canopy. The model had plain marble there, and that entrance is now drawn. The architect's night view from the north-west shows one narrow barred light high in the short step of the big wing's north wall, which was missing and is now drawn. The three domes, the wings and the west door agree with the photographs. No photograph of the west side after the 2019–21 renovation was found. [West lawn, July 2017](https://www.google.com/maps/@42.2949693,-71.3027934,3a,90y,90h,90t) · [Architect's project page](https://www.designlabarch.com/whitin-observatory)

**Shepard House, roof shard.** A dark shard stood up beside the first front gable. The laser rim there jumps to 54.3 m at the gable's east corner, 1.2 m above the points either side, and the slate return drawn on that rim rose to it. That one corner is now seated at the higher of its neighbours, in a copy used for both the roof and its walls, so they still meet; the survey file is unchanged.

**Cheever House, north wing end.** No photograph shows the north end; the drive is private and the 1978 form's photograph shows only the front and the south porch. In the model the wing had no wall there at all: the laser rim along the north end reads the ground, so the roof ran down to the lawn as a brown mass, and the east end of the wing was a sloping triangle. Whatever the end looks like, it has a wall. The wing's own eave on its long west side, 50.9 m, now runs round the north and east ends, and the roof samples within 6 m of the north wall are raised to it, so the end stands two storeys under a hipped slope with the same plain sash as the wing's other faces. This is a copy used for the walls and the roof; the survey file is unchanged.

**Services Building, all six faces.** Street View from the south drive (July 2017), the west lot and the east yard (September 2012) and the College's 2024 yard photograph show one storey of dark brown lapped metal panels in uneven courses, with parapets rising into prows at the corners. The model had five garage doors under a projecting canopy on the east and south faces, a door and three windows on the west block's south face, and blank north, west and return faces. Now the south face of the east part has no garage doors: a glazed door with a sidelight beside a railed walk, a brown steel door, a fire bell and a standpipe, under the tall south-east prow. The short return holds a five-light storefront entrance with a transom row. The west block's south face has one ribbon of six lights in a group of two and a group of four, and no door, under a parapet that climbs east, with a pier at the south-west corner. The west face has nine two-light windows in one row, six in the southern part and three further north, under the slightly taller north block. On the east loading front, one overhead door stands just north of the prow and a long shaded loading bay with posts runs under the parapet, which slopes up over the southern part only. The north face is hidden by conifers in every view; a covered bay with posts at its west end is drawn from the one glimpse. The roof stays at the surveyed 53.13 m. The steel stair to the roof at the north end of the east front is not drawn. The College's walk-in door is still on the west block's south face, about 3.6 m west of the storefront. [South drive, July 2017](https://www.google.com/maps/@42.2950355,-71.3140076,3a,90y,315h,90t) · [West lot, September 2012](https://www.google.com/maps/@42.2950848,-71.3146459,3a,90y,30h,90t) · [East yard, September 2012](https://www.google.com/maps/@42.2951086,-71.3137207,3a,90y,300h,90t)

**Modular buildings, east side.** The College's campus-map photograph from the east path shows the south block's east entrance: a double door beside an "East Entry" sign, a wooden deck with four risers straight out to the path, a long ramp running north along the wall, and two sliding windows north of the door. Each block is one solid colour over a dark skirt: a muted sage green, a butter yellow with a rooftop unit near its east end, and a blue block further north. No Street View shows the buildings; every nearby view dates from 2012, when the site was a parking lot. The model had the same deck, ramp and stair on all four east faces, four-pane windows every 4 m on every wall, and paler colours with a sage third block. Now only the south block has the deck, with a 9.6 m ramp running north past its corner. The second block keeps a single door with a landing where the College's walk-in door is, north of the part the photograph shows bare. The other east faces carry a group of three windows at the north end, as DRA's 2017 elevation draws. Every window is a two-light slider about 1.2 by 0.95 m, and other walls have one about every 7 m. The floor stands up to 0.75 m over the grade, but the surveyed roof over the south block is only 2.5 to 2.9 m above the east path, so there the floor is held low enough for the door to fit and the steps are fewer than the photograph's four. The roof heights are unchanged. [College campus map](https://www.wellesley.edu/ajax/campus-map/drawer/modulars) · [DRA project page](https://www.draws.com/portfolio/wellesley-college-temporary-science-center/)

**Horton House, wing chimney.** The August 2023 view from Washington Street, looking up past the drive, shows one plain brick chimney on the set-back north-east wing. It rises just behind the south-west of the wing's two dormers under a pale cap with a round metal rain cap, about a metre clear of the ridge; the satellite view puts it just south-east of the ridge. The wing had no chimney; it now has one, about 1.0 by 0.7 m. No photograph shows the south-east side, and the satellite shows no projecting bay there, so that side stays plain. [Washington Street, August 2023](https://www.google.com/maps/@?api=1&map_action=pano&pano=oCpj0aqJvfUsbjxNMjKBtg&heading=128&pitch=10&fov=35)

**Hallowell House, north-east end.** No ground photograph shows this end; the campus drive past it has no Street View. From above, the satellite view shows the main ridge running straight out to a gable end: both slopes stop on one straight verge across the end, with no hip, and the shadow on the lawn has a pointed top. The laser samples there are torn into two peaks, and the end wall followed them. The last 3.5 m of roof are now one gable, rising from the long side's 53.3 m eave and the lower 51.7 m south-east eave to a 55.6 m ridge. This is a copy used for the walls and the roof; the survey file is unchanged. The end keeps its three rows: two full rows, with the single top window now centred under the ridge. [Satellite view](https://www.google.com/maps/@42.2906,-71.2965,60m/data=!3m1!1e3)

**Tau Zeta Epsilon House, north-east corner.** A July 2017 trekker view from just north of the north-east corner shows the short east end of the north block holding a recessed door, a dark red door in a cream reveal, over one step, with no window. The model had a narrow shuttered window there; it now has the door and its step. The same view shows a white boarded lean-to shed with a slate roof in the corner beside it, and a low brick garden wall running east from the east block. Neither is drawn, because the walker would pass through both without collision blocks. No viewpoint reaches the east faces or the south gable: the trekker path ends at the north-west corner and the house stands on the point with the lake to the west, south and east. Their counts are unchanged. [North-east corner, July 2017](https://www.google.com/maps/@42.2902252,-71.3065584,3a,70y,170h,95t)

**President's House, north wing.** No Street View reaches the drive, the forecourt or the lake path. Google Earth's 2022 mesh, seen from the gravel court to the north, shows the wing's north end standing two storeys over the lower grade there: two panelled garage doors with a lamp beside each, under three shuttered windows at the main floor, and a white rail on the flat roof. The model had two plain windows over a blank grey plinth. The north end now has the garage storey in clapboard, the three shuttered windows, and the rail, which runs round the wing's roof edge. All of it sits under the surveyed 44.2 m eave, which the same views confirm: the rail's top is level with the upper sills of the two-storey link beside it. The two-row section with a lower cornice in the College's lawn photograph is that link, between the main block and the wing, not the wing. The link, the main block's drive front with its centre door under a portico, and the wing's drive face are not changed in this pass. [Google Earth, from the north](https://earth.google.com/web/@42.288602,-71.302635,42a,150d,14y,190h,58t,0r)

**President's House, link and lake front.** Read against the plan, the College's lawn photograph shows three blocks north of the sunroom, not two. The square main block runs 13 m along the lake front, with five bays round the central door. Beyond its corner, a two-storey link about 5.8 m long has its own lower cornice and roof balustrade, two windows on the ground floor and one shuttered double window above. The survey's returns inside the link read 47.6 to 48.1 m, between the main hip and the wing. Google Earth's 2022 mesh shows the link's low pale roof, two shuttered windows on its drive face, and its north wall rising a storey over the wing with two windows. The model had carried the main block and its 47.7 m cornice over the link, with the five bays and the door spread over both. Now the link is its own block, with a 47.0 m cornice, a low hipped roof and its balustrade, and the windows above. The main block's bays, door and three lake dormers are centred on its own 13 m, with the door about 11.3 m along. The hedge breaks for the door's steps. The main roof is one hip over the square block, and both white stacks stand on it. The wing's roof is flat at the surveyed 44.2 m, as the survey and the mesh both show, with its two skylights; it had been drawn as a hip rising to 45.4 m. The ground floor stays at 40.42 m and the upper row at 44.58 m. [College campus map](https://www.wellesley.edu/ajax/campus-map/drawer/presidents-house) · [Google Earth, from the south-east](https://earth.google.com/web/@42.288602,-71.302635,42a,150d,16y,320h,48t,0r)

**President's House, drive front.** No Street View reaches the drive. Google Earth's 2022 mesh from the east-south-east is coarse, but clear enough to count. The main block's drive front has five shuttered windows above, two windows either side of a centre door below, and three dormers on its slope. The door stands under a small portico, a pale green metal roof on two front columns, with steps down to the drive. The model had four bays in both rows, no door and no dormers on that side. It now has the five bays, the door under the portico on two round columns with its steps, and the three drive dormers over the same bays as on the lake side. The portico's columns and steps have no collision or footing of their own yet. [Google Earth, from the east-south-east](https://earth.google.com/web/@42.288602,-71.302635,42a,150d,16y,300h,58t,0r)
