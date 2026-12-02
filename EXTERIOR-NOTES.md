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

## How the comparison was made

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

**Differences, biggest first**

1. **The eight stone pinnacles have no tops.** The real tower is crowned by a
   cluster of openwork stone pinnacles at each of the four corners and a
   further pinnacle at the centre of each face. Each one is a crocketed shaft
   with small gablets and a finial, and the corner ones rise roughly the height
   of a belfry opening again above the parapet — about a fifth of the tower's
   visible height. In the simulator every one of them ends in a plain
   flat-topped stone shaft that clears the parapet by a metre or two, with no
   crockets, gablets or finials.
2. **The parapet between the pinnacles is plain brick.** In the photograph the
   parapet panels carry diamond-pattern (diaper) brickwork with stone blind
   tracery panels set into it, running right round the tower. The simulator
   draws flat brick with a single stone string course.
3. **The belfry openings have no traceried head.** Each real opening is a tall
   two-light window whose pointed head is filled with perpendicular stone
   tracery and cusping. The simulator draws the opening and its vertical
   mullions but leaves the head as a plain arch.

**What matches:** the square brick shaft with limestone vertical strips, the proportions of the belfry stage, the openwork balustrade band below the belfry sills, and the narrow slit windows lower down — the tower is well modelled apart from its crown.

**Confidence:** high. The 2011 photograph is square on to the crown in good light, and nothing about the tower has changed since.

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

**What matches:** a lot — the massing, the five sawtooth roof lights, the brick colour and flatness, the pale lower block with its window band, the "DAVIS MUSEUM" lettering, the recessed glazed entrance and the bollards across the plaza. This is one of the closer buildings.

**Confidence:** medium. The square-on reference is from 2004 and the College photograph cannot be dated; Street View has no panorama on the east or west side, so only this one elevation was really checked.

---

## Houghton Memorial Chapel

**References**
- [Commons, 2 July 2011](https://commons.wikimedia.org/wiki/File:Houghton_Memorial_Chapel_-_Wellesley_College_-_DSC09615.JPG) — the north-east flank with the steeple.
- [Commons, 2 July 2011](https://commons.wikimedia.org/wiki/File:Houghton_Memorial_Chapel_-_Wellesley_College_-_DSC09617.JPG) — the entrance front, the gable and its porch.
- [Commons, 2 July 2011](https://commons.wikimedia.org/wiki/File:Houghton_Memorial_Chapel_-_Wellesley_College_-_DSC09620.JPG) — the steeple close up.
- Street View, seven sides (September 2012 to August 2020). **No coverage NW.**
- The College campus map has no drawer page for the chapel; several likely slugs all return HTTP 500.

**Viewpoint compared:** `?facade=houghton-chapel`, looking east-south-east at the north-west flank.

**Differences, biggest first**

1. **The steeple is a bare cone.** The real steeple stands on a square lantern
   whose four faces are filled with green-painted louvred and glazed panels,
   with a crocketed pinnacle carrying a cross at each of its four corners, and a
   weathervane above the spire. The simulator draws a smooth red cone straight
   on the ridge: no lantern stage, no corner pinnacles, no weathervane.
2. **The steeple is far too small.** In the photographs the lantern and spire
   together stand about as tall again as the nave roof is deep. In the simulator
   the cone rises roughly a quarter of that, so the chapel loses its skyline.
3. **No buttresses.** A stepped stone buttress stands between each pair of
   windows along the real flank and at every corner. The simulator's walls are
   flat from ground to eaves.
4. **The windows have no tracery and no mullions.** Each real window is a tall
   two-light opening divided by a stone mullion, with cusped tracery in its
   pointed head. The simulator draws a single pointed opening glazed with a
   plain rectangular grid.
5. **The gable facing the viewpoint is blank.** The real gable ends carry a
   large traceried window over a deep recessed pointed-arch doorway reached by
   stone steps with iron railings. In the simulator the gable is unbroken
   ashlar, with no window, doorway or steps.

**What matches:** the long gabled nave with a lower wing to one side, the red tile roof colour, the lancet window shape and their spacing along the flank, and the position of the spire on the ridge.

**Confidence:** high for the steeple and buttresses — three square-on 2011 photographs in good light. Medium on the window count per bay, because mature trees screen part of the flank in all three.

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

**Differences, biggest first**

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
- Street View, **March 2025 north-west** and **September 2023 north-east** — the newest imagery in the whole pass — plus four older sides. **No coverage N.**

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

**Confidence:** high. The four College photographs are dated to two days in October 2017 and show each hall square on, and the 2023 and 2025 Street View panoramas confirm nothing has changed since.

---

## Diana Chapman Walsh Alumnae Hall

You flagged this facade as wrong. It is, and the specific omissions are below.

**References**
- [College campus map](https://www.wellesley.edu/ajax/campus-map/drawer/diana-chapman-walsh-alumnae-hall) — the arcaded front square on, in sunlight; date unknown. The decisive reference.
- [Commons, 12 April 2014](https://commons.wikimedia.org/wiki/File:Alumnae_Hall,_Wellesley_College,_Wellesley_MA.jpg) — the **opposite** side, above the Hay Outdoor Theatre steps, by John Phelan, CC BY-SA 3.0.
- Street View, seven sides (September 2012 and July 2017). **No coverage NW.**

**Viewpoint compared:** `?facade=alumnae-hall`, which looks west-north-west at the arcaded front — the same face as the College photograph.

**Differences, biggest first**

1. **The central gable is missing entirely.** Above the three bay windows the
   real building rises into a tall triangular pediment, its field filled with
   diamond-pattern (diaper) brickwork and carrying a carved stone cartouche near
   the apex. In the simulator the centre bay simply stops at a flat brick
   parapet: no gable, no patterned brick, no cartouche. This is the single
   biggest reason the facade does not read as Alumnae Hall.
2. **The roof is a jagged grey mass.** Behind the parapet the simulator draws a
   dark grey form rising about a full storey, with four or five irregular
   saw-tooth peaks across the building's width. The real roof is low and barely
   visible from the lawn — almost nothing shows above the pediment. The drawn
   shape looks like an unresolved survey artefact rather than a roof.
3. **The three centre windows are flat rectangles.** Each real opening is a
   projecting two-storey bay window under a carved stone pediment — triangular
   on the outer two, segmental on the centre — subdivided by mullions and
   transoms into many small panes. The simulator draws three flush rectangular
   windows, each a plain three-by-two pane grid, with no surround, no projection
   and no pediment.
4. **No chequered quoining on the centre piers.** The two piers flanking the
   central bay carry a bold chequerboard of pale stone and red brick running
   their full height from the arcade cornice to the gable, each capped by a small
   stone gablet. The simulator draws them as plain brick.
5. **The row of small windows and the oculus is missing.** Between the bay-window
   pediments and the gable the real wall carries four small rectangular windows
   and a round oculus on the centre line. The simulator leaves that band blank.

**What matches:** the three round-arched openings of the arcade and their proportions, the balcony railing above them, the brick colour, the two-bay flanking wings, the overall three-storey massing, and the patches of climbing foliage beside the arcade.

**Confidence:** high. The College's own photograph shows this face square on in good light, and the Street View panoramas on the east and south-east agree with it.

---

## Summary for the modeller

If the entries were worked in order of how much each would change the
simulator's likeness, I would start here:

1. **Alumnae Hall** — add the central gable with its cartouche, and work out
   where the jagged grey roof mass comes from. Two changes, large effect.
2. **Dormers and roof pitch across the Collegiate Gothic halls** — Tower Court,
   Hazard Quadrangle and Green Hall all share the same two faults: no dormers in
   the long roof slopes, and roofs too shallow. One fix likely serves all three.
3. **Wang Campus Center** — the cantilevered roof and the canted bays are the
   whole character of the building and neither is drawn.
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

---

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
