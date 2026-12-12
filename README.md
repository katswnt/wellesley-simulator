# Wellesley College Simulator

Explore Wellesley College from Galen Stone Tower to Lake Waban, on foot or by bicycle. From the first screen you can start walking, edit your character or open the campus map. The map and the sourced field guide offer eight named starting points. Browsers without WebGL walk and cycle over a drawn map of the campus instead. Everything runs in the browser from a static site, with no server and no account.

[Play the public simulator](https://wellesleysimulator.katswint.com/) · [Design](DESIGN.md) · [Long-term roadmap](ROADMAP.md) · [Geography and accuracy](DATA-SOURCES.md) · [Credits and licenses](NOTICES.md) · [Notes for other campus builders](#notes-for-other-campus-builders)

This is an unofficial fan project. It is not affiliated with or endorsed by Wellesley College. Map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), available under the Open Database License.

**Exterior-only preview.** The public build shows the campus from outside for now, and interiors are coming soon. Doorways and room links start at the building’s door with an “Interiors coming soon” notice. The interiors return when `interiorsOpen` in `dist/release.js` is set to `true`. [Interior sources](ROOM-SOURCES.md)

## Run the project

No install is needed for local exploration. From the repository root:

```sh
python3 -m http.server 3000 --bind 127.0.0.1 --directory dist
```

Open http://localhost:3000. For a production build and regression checks, use Node 22 or later:

```sh
npm ci
npm run check
npm run bench
```

The editable browser modules live in `dist/`. The build generates the standalone HTML field guide, bundles and minifies the JavaScript, splits interactive features into on-demand chunks, and writes deployable assets to `build/`. Map data remain downloadable as a separate, licensed module. Production includes no npm runtime dependency or external map, font, or texture service.

## Explore

Use `?visit=scavenger-hunt` or Menu → Explore campus → Scavenger hunt & journal. Start the hunt and take the eight clues in any order. Collect the postcard at the landmark. Each image downloads without your notes. The journal, challenges and discoveries stay in this browser at this address. Restart clears discoveries and keeps your notes.

For orientation in College Hall, choose Modern outlines or open `?visit=college-hall&ghost=1`. Blue forms use present-day survey geometry. Rust on the north-up map shows the reconstructed hall. It is possible to walk through the outlines. Evidence links to period photographs and describes the estimates. For present-day rooms, the public and preview builds both keep unverified interiors closed.

In the preview, select Menu → Explore campus for Tupelo Point, both Hunnewell views, Clapp Library references and the College Hall walk. Open `?visit=rare-books` for the Special Collections sources or `?visit=college-hall` for the historical reconstruction. Pick a viewpoint, walk using WASD or touch, then select See today at a matching location. Escape returns to your previous spot. Devices without WebGL get an illustrated tour.

WASD or arrow keys move, Shift runs, 1 to 5 choose a pace from a stroll to a sprint, Space jumps, and B toggles the bicycle. "Find a place…" in the Menu marks the walk to any building or landmark, and `?to=` shares it. Drag to look. Touch devices get on-screen controls. Walk into Lake Waban to wade and swim. Mapped footbridges remain walkable. Jump at a low wall to catch its edge, then Space climbs up and Z lets go. Hoop rolling, the College's spring tradition, starts from the first screen or the in-game Menu: roll a wooden hoop down Tupelo Lane against the clock without letting it fall. Camera, character, graphics quality and movement settings are available in the game.

In Menu → Explore campus, choose Quiet, Lively or Off for the simulated campus population. Visit the Academic Quad during a clear day and wave to a group. These characters are separate from live visitors.

In the preview, choose a class year in explorer settings to wear its colour. Find a class stone under Menu → Explore campus → Class trees. Near a bench, choose Sit or press V. Move to stand. Finish the hoop race to see your explorer at Lake Waban. Reduced motion and the 2D map go straight to the result.

The campus map drops a pin and travels to any walkable point. Its tree mode identifies 115 surveyed specimens by botanical name, finds the one nearest you and shows its inventory record. Each field-guide landmark links to a daytime walking view, the campus map and its sources. [Campus checklist](https://wellesleysimulator.katswint.com/field-guide/structures/#checklist) · [Campus walks](https://wellesleysimulator.katswint.com/field-guide/#campus-walks)

The default clock and sun follow the time in Wellesley. The Menu rings the carillon in Galen Stone Tower, which plays “America the Beautiful” on synthesised bells. It also offers fixed lighting and a choice of weather: clear, rain, snow, after snow, or the latest National Weather Service observation from nearby Norwood Memorial Airport. After snow gives a clear sky, covered lawns, dusted branches and patches of glaze on cleared paths. A shared scene can set a weather preset for that visit with, for example, `?season=winter&weather=after-snow`. Choosing the live observation requests the same public station for every visitor.

## Hosting

- Vercel serves the static build from the `main` branch. [Deployment, rollback and the checks before every deploy](DEPLOYMENT.md)
- The campus is an independent interpretation based on public map and survey data. The outdoor model combines measured terrain, surveyed roofs and building models. [Data sources and limitations](DATA-SOURCES.md)
- The code is released under the [MIT License](LICENSE) and the writing under Creative Commons Attribution 4.0. The campus database stays under the Open Database License. [What you may reuse](NOTICES.md#reuse)

## Checks

`npm run check` runs the unit tests, the production build and the release check, which follows every link, bundle, canonical URL, sitemap entry and asset in `build/`. The release check also reconstructs the packed map and compares every survey value with the source module. The build reports the transfer size of the complete static distribution, using Brotli for text.

`node tools/boot-check.mjs` opens the built site in headless Chromium on a desktop and a touch phone, enters the campus, and repeats the phone run without WebGL. It fails on any script error, console error or failed request. It runs on every pull request and every push to `main`. [Before every deploy](DEPLOYMENT.md#before-every-deploy)

Longer browser walks live in [tests/browser](tests/browser/README.md). An optional offscreen renderer captures fixed views and draw counts. [Graphics checks](tools/render-test/README.md)

## Notes for other campus builders

This campus is one of 42 on the [Stanford Simulator world map](https://stanfordsimulator.com/world) as of 2 December 2026. That project publishes its method as a [campus-simulator skill](https://stanfordsimulator.com/skill): OpenStreetMap for the layout, an open elevation model for the ground, extruded buildings that share one façade shader, a hand-built model for each landmark, and a loop that compares each landmark with photographs and fixes the three biggest differences. Wellesley started from those techniques and departed from them wherever the owner asked for fidelity first. Read the skill before these notes. They begin where it stops.

### What this project does differently

- **Roofs are measured meshes with a stated error.** The skill reads an eave height and a ridge height for each footprint and builds a hip or gable over the outline. Here 290 of the 406 buildings carry a roof mesh fitted to the building returns of the 2021 USGS LiDAR survey. For the first 203 roofs, cells withheld from the fit put the median height error at 0.10 m. An eave-and-ridge profile scored 1.93 m on the same cells. [Surveyed roofs](DATA-SOURCES.md#surveyed-roofs)
- **Walls are geometry, building by building.** The skill draws every ordinary building with one shader and models only the landmarks. Here windows, porches, dormers and arcades are triangles, and `node tools/exterior-checks.mjs` follows 72 College buildings to the module that draws each one. They still merge into a few dozen meshes. [Hand-built exteriors](DESIGN.md#buildings-with-hand-built-exteriors)
- **Trees stand where the survey found them.** Each of 5,167 crowns has its own height, elliptical spread and orientation, fitted to the vegetation returns. Public inventories give 115 of them a botanical name. [Tree survey](DATA-SOURCES.md#tree-survey)
- **The data and the geometry have unit tests.** The skill’s gate is a headless boot check, which this project also runs. More than 300 unit tests run before each build as well. They check, for example, that each of 33 drawn arches and porches can be walked through in both directions and that a surveyed roof keeps every measured slope. [Checks](#checks)
- **Each claim has a source and a stated limit.** [DATA-SOURCES.md](DATA-SOURCES.md) names the dataset behind each feature, how it was processed and what it cannot show. [EXTERIOR-NOTES.md](EXTERIOR-NOTES.md) records the photographs each building was compared with, their dates, the sides with no reference and how far the comparison can be trusted.
- **Every building has one register.** [BUILDING-REGISTER.md](BUILDING-REGISTER.md) lists, for each of the 72 College footprints, what the survey measured, what the model draws (read from the built triangles), what the records say, what was assumed and where the reference material is. `node tools/build-building-register.mjs` regenerates it, and a test fails when it is out of date or a new disagreement between model and survey appears.
- **The owner’s eyes count as a source.** The skill tells the agent never to ask the user for screenshots. That suits landmarks with many public photographs. Much of a residential campus appears in no public photograph. The owner walks each build, reports what looks wrong, and photographs places that no public source shows. Those photographs stay outside the repository.
- **Nothing is shipped as an image and the campus runs without a server.** No aerial photograph, map tile or imported model ships, and the renderer has no post-processing pass. Two small server functions sit beside it: one stores bug reports that explorers choose to send, and one counts how many people have the simulator open. There is no multiplayer yet. A browser without WebGL gets a drawn 2D map to walk on. [Art direction](DESIGN.md#art-direction)

### What we found out along the way

1. **A LiDAR roof is a height field, and a height field has no walls.** Where a tall block meets a lower roof, the fitted mesh joins them with a nearly upright triangle. Drawn as roof, it is a tall slab of smeared shingles. 189 of the 290 surveyed roofs hold more than 20 m² of such faces. The roof builder now treats a face steeper than 60° and taller than 2 m as a wall: it lays the face flat on the lower roof and stands a wall above it. [Roof drawing](dist/survey-roof.js)
2. **Clean the survey once, before anything reads it.** Branches over a roof leave single high points, gaps in the returns leave pits, and an outline a metre or two out reads its eave off the roof slope. One pass fills the pits, cuts the needles and levels each straight wall run. [Survey cleaning](dist/survey-clean.js)
3. **Keep corrections apart from the survey.** Where a photograph contradicts the laser, the roof is revised as it is drawn and the archived survey stays as measured, so the accuracy figures still describe the data. [Photograph-informed roofs](dist/reference-roofs.js)
4. **A before-and-after sweep only helps if someone looks at it.** When the roof rule changed, 24 buildings were photographed from the same viewpoint before and after. Nobody compared the pairs before the change merged, and three roofs had become worse. They were found and corrected later.
5. **A footprint does not say which wall is the front.** Clapp Library’s portico was built on the wrong wall, and the steps, forecourt and sculpture were laid out around it. One street-level view settled it. Check the facing of every building with an entrance before modelling the entrance.
6. **Map outlines merge buildings and fall behind them.** OpenStreetMap carries Green Hall and Founders Hall as one outline, and its greenhouse outline predated the Global Flora conservatory. Comparing every outline with the state’s roofprints and the College’s building map found both. [Accuracy checks](DATA-SOURCES.md#accuracy-checks)
7. **The walker must stand on what is drawn.** Paths are drawn a little above the terrain. A walker placed on the terrain sinks into them to the shins. The same triangles now make the visible pavement and its footing. Flat tree shade has the same fault on a slope and has to lie on the ground. [Path surface](dist/path-surface.js)
8. **Street-level imagery is patchy on a private campus.** Probing all eight sides of each building and writing down the blank ones keeps a one-sided check from passing as a full one. Whitin Observatory has coverage on three sides of eight. [How the comparison was made](EXTERIOR-NOTES.md#how-the-comparison-was-made)
9. **One commit for every screenshot in a batch.** Views rendered from different branches cannot be compared, so the notes name the build they reviewed. Each agent also works in a git worktree of its own, because two sessions in one checkout switch branches under each other.
10. **Cheaper models look and capable ones judge.** Gathering sources and matching a photograph to a viewpoint suit a low-cost model with image understanding. Architectural interpretation, collision and changes that cross systems need a stronger reviewer. [Exterior review batches](tools/dev/README.md#exterior-review-batches)

### Sources worth looking for at your own school

- **The LiDAR point cloud, not only the elevation model.** USGS publishes its surveys as Entwine tiles that can be read one node at a time. The classes are the useful part: 2 is ground, 3 to 5 vegetation, 6 building, 9 water and 17 bridge deck. They gave this project its roofs, tree crowns, water levels and bridge heights. [Find a survey](https://apps.nationalmap.gov/lidar-explorer/) · [Public point clouds](https://registry.opendata.aws/usgs-lidar/)
- **State and city GIS.** Massachusetts publishes building roofprints and aerial photography, which are newer than many OpenStreetMap outlines. Some cities publish 3D building models and their own LiDAR. [MassGIS structures](https://www.mass.gov/info-details/massgis-data-building-structures-2-d)
- **The school’s own ArcGIS services.** A search of arcgis.com for the College’s name found its building map, the Botanic Gardens inventory and a map of class trees. The town publishes its street trees. Read the terms of each one. Several are viewable with no stated licence to redistribute.
- **Outside the United States, the national equivalents.** [Imperial](https://imperial-simulator.pages.dev/) credits Environment Agency LiDAR, [UBC](https://github.com/andrewhuhh/ubc-sim) reads Canada’s HRDEM elevation model, and [Manipal](https://manipal-walk.vercel.app/) credits the Copernicus elevation model and Google’s Open Buildings heights.
- **Architectural records.** The Library of Congress holds architects’ elevation drawings, SAH Archipedia describes materials and styles, and the College’s master plan and landscape plan name courts and terraces that no map labels. [Library of Congress prints and photographs](https://www.loc.gov/pictures/) · [SAH Archipedia](https://sah-archipedia.org/)
- **Dated photographs.** Wikimedia Commons gives a date and a licence for each image. The school’s campus-map pages often show the one square-on view of a building. Local history sites cover the buildings nobody else photographs.
- **Survey metadata.** NOAA’s record for the survey gives its acquisition dates and vertical datum, which every stated elevation depends on. [Survey lineage](https://www.fisheries.noaa.gov/inport/item/69417)
- **Live weather with no key.** The National Weather Service API returns the latest observation from the nearest station. [API documentation](https://www.weather.gov/documentation/services-web-api)

### What other campuses did

These notes come from the public repositories and shipped pages as they stood on 2 December 2026.

- Two Harvard projects used the same 2021 LiDAR survey and state aerial photography as this one, each on its own. [One](https://github.com/dev1niscool/harvard-simulator) also checks fitted roofs against withheld returns. [The other](https://github.com/yashvirsabharwal/harvard-simulator) replaces extruded footprints with the City of Cambridge’s published 3D building meshes and reads bridge decks from LiDAR class 17.
- [Penn](https://github.com/vedhramesh/pennsim) takes footprints and LiDAR-measured heights from the City of Philadelphia and keeps a numbered log of design decisions. Its look is a stated choice: the scene is drawn at 448 lines and scaled up.
- [One MIT project](https://github.com/rivkalipko/mitsimulator) adds City of Cambridge survey data to OpenStreetMap and needs no build step. [Another](https://mitsimulator.vercel.app) grades its picture with one shader of its own and takes its weather from a live observation.
- [UT Austin](https://github.com/JackGreezy/longhorn-simulator) imports a class schedule and rehearses the walk between classes with a shortest-path search.
- [Georgia Tech](https://github.com/saahilshah178/georgiatech_simulator) samples roof colours from public-domain aerial imagery.
- [UBC](https://github.com/andrewhuhh/ubc-sim) reads Canada’s 2 m elevation model over HTTP range requests, with no full download, and has a unit-test suite.
- [NYU](https://github.com/yuyanghu06/nyu-simulator) builds its massing from New York City’s 3-D Building Model and documents where each imported asset came from.
- [DTU](https://github.com/doSwayamCode/dtu-3d) fills gaps in OpenStreetMap with [Overture Maps](https://overturemaps.org/) footprints.
- [UIUC](https://github.com/VictorLiwentao/uiuc-simulator) runs multiplayer between browsers over WebRTC, with no game server.
- Several sites with no public repository credit their sources on screen. [Michigan](https://umichsimulator.com/) names USGS LiDAR and USDA NAIP imagery. [Texas A&M](https://am-simulator.vercel.app/) draws terrain, rooftops and tree crowns from 3DEP LiDAR. [Northeastern](https://nusimulator.keivalya.com/) credits 3DEP elevation and MBTA transit data. [Waterloo](https://waterloo-simulator.vercel.app/) credits KartaView street-level images.
