# Wellesley College Simulator

Explore Wellesley College from Galen Stone Tower to Lake Waban, on foot or by bicycle. From the first screen you can start walking, edit your character or open the campus map. The map and the sourced field guide offer eight named starting points. Browsers without WebGL walk and cycle over a drawn map of the campus instead. Everything runs in the browser from a static site, with no server and no account.

[Play the public simulator](https://wellesleysimulator.katswint.com/) · [Design](DESIGN.md) · [Long-term roadmap](ROADMAP.md) · [Geography and accuracy](DATA-SOURCES.md) · [Credits and licenses](NOTICES.md)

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

WASD or arrow keys move, Shift runs, Space jumps, and B toggles the bicycle. Drag to look. Touch devices get on-screen controls. Walk into Lake Waban to wade and swim. Mapped footbridges remain walkable. Jump at a low wall to catch its edge, then Space climbs up and Z lets go. Hoop rolling, the College's spring tradition, starts from the first screen or the in-game Menu: roll a wooden hoop down Tupelo Lane against the clock without letting it fall. Camera, character, graphics quality and movement settings are available in the game.

The campus map drops a pin and travels to any walkable point. Its tree mode identifies 115 surveyed specimens by botanical name, finds the one nearest you and shows its inventory record. Each field-guide landmark links to a daytime walking view, the campus map and its sources. [Campus checklist](https://wellesleysimulator.katswint.com/field-guide/structures/#checklist) · [Campus walks](https://wellesleysimulator.katswint.com/field-guide/#campus-walks)

The default clock and sun follow the time in Wellesley. The Menu rings the carillon in Galen Stone Tower, which plays “America the Beautiful” on synthesised bells. It also offers fixed lighting and a choice of weather: clear, rain, snow, or the latest National Weather Service observation from nearby Norwood Memorial Airport. Rain darkens and snow whitens the lawns, paths, trees and roofs. Choosing the live observation requests the same public station for every visitor.

## Hosting

- Vercel serves the static build from the `main` branch. [Deployment, rollback and the checks before every deploy](DEPLOYMENT.md)
- The campus is an independent interpretation based on public map and survey data. The outdoor model combines measured terrain, surveyed roofs and building models. [Data sources and limitations](DATA-SOURCES.md)
- The code is released under the [MIT License](LICENSE) and the writing under Creative Commons Attribution 4.0. The campus database stays under the Open Database License. [What you may reuse](NOTICES.md#reuse)

## Checks

`npm run check` runs the unit tests, the production build and the release check, which follows every link, bundle, canonical URL, sitemap entry and asset in `build/`. The release check also reconstructs the packed map and compares every survey value with the source module. The build reports the transfer size of the complete static distribution, using Brotli for text.

`node tools/boot-check.mjs` opens the built site in headless Chromium on a desktop and a touch phone, enters the campus, and repeats the phone run without WebGL. It fails on any script error, console error or failed request. It runs on every pull request and every push to `main`. [Before every deploy](DEPLOYMENT.md#before-every-deploy)

Longer browser walks live in [tests/browser](tests/browser/README.md). An optional offscreen renderer captures fixed views and draw counts. [Graphics checks](tools/render-test/README.md)
