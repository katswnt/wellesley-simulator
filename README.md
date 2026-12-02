# Wellesley College Simulator

Explore Wellesley College from Galen Stone Tower to Lake Waban, on foot or by bicycle. The opening campus flyover leads to character customization and play. The aerial atlas and sourced field guide offer eight starting points. Browsers without WebGL can walk and cycle over a spring 2025 aerial photograph of Wellesley. The simulation runs locally in the browser, with optional multiplayer on a dedicated Cloudflare Workers target.

[Play the public simulator](https://wellesleysimulator.katswint.com/) · [Long-term roadmap](ROADMAP.md) · [Geography and accuracy](DATA-SOURCES.md) · [Credits and licenses](NOTICES.md)

**Exterior-only preview.** The public build shows the campus from outside for now, and interiors are coming soon. Doorways and room links start at the building’s door with an “Interiors coming soon” notice. The interior notes below describe what returns when `interiorsOpen` in `dist/release.js` is set to `true`.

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

WASD or arrow keys move, Shift runs, Space jumps, and B toggles the bicycle. Drag to look and scroll to zoom. Aim between the brackets and hold R or the touch web button. A diamond marks a swing anchor, and a circle marks a surface you can zip toward. Release to let go, jump again in midair for a double jump, or press X in the air to glide. C cycles five cameras. Camera, avatar appearance, graphics quality, and movement settings are available in the game. Touch devices get a joystick and on-screen actions. Walk into Lake Waban to wade and swim. Movement controls steer your stroke, and standing still in deep water treads water. Mapped footbridges remain walkable.

Open **Landmark circuit** or press H for a timed 1.08 km route through five campus landmarks. Regular and ability-assisted runs have separate records. Press M or tap the minimap to drop a pin and travel to a walkable point. On the expanded map, turn on **Trees** to identify 115 surveyed specimens by botanical name, find the one nearest you and read its inventory record. Y toggles north-up. The atlas and field guide also offer named starting locations. Each field-guide landmark links to a daytime walking view, the atlas and photographic references.

The default clock and sun follow the time in Wellesley. The gear menu also offers fixed lighting and optional National Weather Service observations from nearby Norwood Memorial Airport. Enabling weather requests the same public station for every player.

Open **Buildings & rooms** on the title screen or in the gear menu to search by hall, classroom, room number or building code. For example, `PNW312` finds the Dactyl Press Studio and `BEB314` finds Beebe room 314. Select a numbered room in the public field guide to enter it directly, or walk to a mapped doorway on foot. Inside, drag to look and use the movement keys or touch stick to walk. Use the room menu to visit another room in the building or **Go outside** to return to its entrance. Each room lists the evidence for its identity, features and layout. Use **F** or the on-screen door button at an interactive threshold. The Beebe bedroom and hall opens directly at `?visit=beebe-bedroom`. The two Science Center visits are `?visit=faroll-focus` and `?visit=science-lounge`. In **Customize character**, the in-game TZE affiliation opens the imaginary members’ landing in `?visit=tze-parlor`. [Interior sources](ROOM-SOURCES.md)

Enter [Butler’s shell bay](https://wellesleysimulator.katswint.com/?visit=butler-wet-bay), or see the [folded roof across the south pier at dusk](https://wellesleysimulator.katswint.com/?visit=butler-lakefront&light=dusk). A photo-based visit to the [Founders entry window](https://wellesleysimulator.katswint.com/?visit=founders-entry-window) sits alongside El Table and the five-window classroom. The [Whitin seminar room](https://wellesleysimulator.katswint.com/?visit=whitin-seminar) joins the glazed corridor and two historic telescope domes. Beebe’s string-lit double has two views of the same room. The [claret Great Hall](https://wellesleysimulator.katswint.com/?visit=tower-common-room) at Tower Court preserves the arrangement in an alum’s photographs, in addition to the restored hall and the separate dining room.

## Hosting and multiplayer

- Vercel serves the standalone static build from the `main` branch. [Domain and Search Console setup](DEPLOYMENT.md)
- The Cloudflare Worker target adds guest presence, remote avatars, tag, shared times, and verified `@wellesley.edu` sign-in for chat and place notes. Its local integration suite uses two WebSocket clients. [Run and deploy multiplayer](worker/README.md)
- The campus is an independent interpretation based on public map and survey data. The outdoor model combines aerial imagery, measured terrain and building models. [Data sources and limitations](DATA-SOURCES.md)

Walk straight into a marked doorway on foot to enter its building. The structure checklist links to each exterior approach, playable rooms, and the sources behind the models. Its architectural model rooms display a miniature of the individual mapped structure when public references do not establish its interior. [Campus checklist](https://wellesleysimulator.katswint.com/field-guide/structures/#checklist) · [Tower Court Princess Suite](https://wellesleysimulator.katswint.com/?visit=princess-suite)

A marked walk starts in the Davis courtyard, descends the stairs beneath the museum and ends at the Wang Campus Center. The field guide also links to the drive behind Green Hall and the Tower Court carriage entrance. At TZE, the stage view faces the red curtains and the gallery directly above them. [Campus walks](https://wellesleysimulator.katswint.com/field-guide/#campus-walks) · [TZE stage](https://wellesleysimulator.katswint.com/?visit=tze-stage)

## Measured release checks

The map used for the alum photograph studies preserves all 5,167 trees, roof triangles, path vertices and terrain samples. Reversible packing reduced the Brotli size of the map module from 356,436 to 312,821 bytes. Across eleven fresh Node processes, its median cold import took about 127 ms (previously 122 ms) and retained about 4.95 MB (previously 5.10 MB). In twelve fresh Chromium worker imports, median parsing and reconstruction took 63.6 ms (previously 57.4 ms). The release checks reconstruct the original map and compare every value, including signed zero. The room studies load on demand.


The build reports the transfer size of the complete static distribution, using Brotli for text. Earlier releases were held to the 2.96 MB transfer size of Stanford’s production build at commit `25970309`. That limit no longer applies. The first screen displays a still while the flyover loads. Browsers without a WebGL context skip the 3D engine and open a photographic walking map. A topographic map stays playable while the photograph loads, including when a connection cannot load it. The editor and gameplay controls load when opened.

In the paired measurement before the streetlamp, Beebe, Founders and society-house revisions, each project's own default High starting view rendered on the same 720 × 405 ANGLE SwiftShader renderer. Wellesley submitted 449,380 triangles in 82 draws. Two runs had three-frame medians of 371 and 787 ms. Stanford submitted 1,594,801 triangles in 124 draws, with a three-frame median of 3,204 ms. The campuses, rendering features and starting views differ. The offscreen renderer decodes the same photographic ground and facade textures as the browser before timing the frames. Timings characterize these software-rendered views. In fresh Chromium processes with a 390 × 844 touch viewport, the starting walk retained 44.6 MiB of JavaScript heap and 51.3 MiB of backing storage at Wellesley after garbage collection. Stanford retained 84.4 MiB and 204.4 MiB respectively. Hardware frame rates, peak memory and multiplayer latency across devices require separate measurement. [Reproduce the graphics checks](tools/render-test/README.md)

The version 26 starting views were also measured in portrait at 390 × 690 on the same High settings and native SwiftShader renderer. Wellesley submitted 299,210 triangles in 76 draws from its normal start. Stanford submitted 1,290,036 triangles in 97 draws from its own start. The complete Wellesley distribution was 2,955,410 bytes with Brotli for text. The counts describe these two views. Frame rates on a physical phone need a device measurement. [Portrait benchmark instructions](tools/render-test/README.md)

The photo-comparison release (v21) was also profiled at each game’s default High starting view on a 720 × 405 SwiftShader framebuffer. Wellesley submitted 420,163 triangles in 99 draws, with a three-frame median of 415 ms. Stanford submitted 1,594,801 triangles, with a median of 4,582 ms. These software-renderer measurements reproduce the comparison at the two starting points. The complete release transferred 2,914,493 bytes with Brotli text compression.

The graphics suite also rendered the tower in daylight, Lake Waban at dusk, and Whitin Observatory at night. The gameplay suites cover mapped arrivals, wall and water collisions, traversal, bicycle movement, camera modes, appearance, controls, 2D fallback, and circuit scoring. The optional Worker suite covers same-room movement, university sign-in by local test code, chat, tag, and note access. Live email delivery and Google OAuth require production provider credentials. The production code and font licenses, map accuracy notes, and deployment instructions ship with the source.
