# Credits and reuse

Three.js r160 and its geometry utility are distributed under the [MIT license](dist/vendor/THREE-LICENSE.txt). The word list that checks visitors’ names is [obscenity](https://github.com/jo3-l/obscenity) 0.4.6 by Joseph Liu, bundled unchanged as one module in [obscenity.module.min.js](dist/vendor/obscenity.module.min.js) and distributed under the [MIT license](dist/vendor/OBSCENITY-LICENSE.md). The site is set in Baskervville and DM Sans. Both typefaces are distributed under the SIL Open Font License 1.1. [Baskervville license](dist/assets/baskervville-license.txt) · [DM Sans license](dist/assets/dm-sans-license.txt)

The campus database is available in full in [map-data.js](dist/map-data.js). OpenStreetMap contributors are credited under ODbL 1.0. Survey sources, processing, uncertainties and attribution are documented in [DATA-SOURCES.md](DATA-SOURCES.md).

This is an independent simulator. Wellesley College names identify the campus and its landmarks. The campus map, the ground and all stonework are drawn from the map data; no photograph ships with the site. The W shield is a custom simulator mark. College source links in the field guide support the historical descriptions. The interior geometry and furnishings are original models informed by public records and reference photographs. [Interior sources](ROOM-SOURCES.md)

## Reuse

You are welcome to build on this project. What you may do depends on which part you take.

| Part | Licence |
| --- | --- |
| The simulator’s code: everything in `dist/`, `tools/` and `tests/` not listed below, including the building, interior and figure models, which are code | [MIT License](LICENSE). Keep the copyright notice. |
| The writing: this file, the README, the design, roadmap, source and exterior notes, and the field guide’s text | [Creative Commons Attribution 4.0](https://creativecommons.org/licenses/by/4.0/). Credit “Wellesley College Simulator by Kat Swint” with a link to this repository. |
| Views rendered from the simulator, in `dist/assets/` | Creative Commons Attribution 4.0, with the same credit |
| The campus database, [map-data.js](dist/map-data.js) | [Open Database License 1.0](https://opendatacommons.org/licenses/odbl/1-0/), as OpenStreetMap requires. Credit OpenStreetMap contributors and keep any database you derive from it under the same licence. |
| The parking areas, [parking-sites.js](dist/parking-sites.js) | [Open Database License 1.0](https://opendatacommons.org/licenses/odbl/1-0/), on the same terms as the campus database: they are OpenStreetMap’s areas. Credit OpenStreetMap contributors. [Parking areas](DATA-SOURCES.md#parking-areas) |
| The public building outlines kept for the outdoor-space audit, [outlines.json](tests/fixtures/outdoor-spaces/outlines.json) | Not MIT: it is other people’s data. The OpenStreetMap outlines are under the Open Database License 1.0, on the same terms as the campus database. The state roofprints are MassGIS Building Structures data; credit MassGIS (Bureau of Geographic Information), Commonwealth of Massachusetts. [Outdoor-space audit](OUTDOOR-AUDIT.md) |
| The staged survey rebuild in [survey/](survey/), described in [SURVEY-REBUILD.md](SURVEY-REBUILD.md) | Not MIT: it is derived from other people’s data. The height grid and trees come from public-domain USGS 3DEP observations. Each staged roof carries the outline it was fitted to, so `rebuilt-layers.json` is under the Open Database License 1.0 on the same terms as the campus database, with MassGIS credited for the state roofprints. |
| The loud-and-quiet grid, [sound-map.js](dist/sound-map.js) | Not MIT: it is derived from other people’s data. It is a coarse summary, the median level in each 100-metre square, of a sound-level survey made by a Wellesley College class in 2026. The survey layer states no licence. No reading, remark or name from it is included. [Campus sound levels](DATA-SOURCES.md#campus-sound-levels) |
| The train times, [train-times.js](dist/train-times.js) | Not MIT: the times are MBTA schedule data for the Framingham/Worcester Line at Wellesley Square, offered under the [MassDOT Developers License Agreement](https://www.mbta.com/developers). This project is not affiliated with or endorsed by the MBTA. [Commuter rail timetable](DATA-SOURCES.md#commuter-rail-timetable) |
| The railway line, [rail-line.js](dist/rail-line.js) | Not MIT: it is an extract of OpenStreetMap, under the [Open Database License 1.0](https://opendatacommons.org/licenses/odbl/1-0/) on the same terms as the campus database. Credit OpenStreetMap contributors. The train drawn on it is this project’s own code, in a plain livery. This project is not affiliated with or endorsed by the MBTA. [Railway line](DATA-SOURCES.md#railway-line) |
| The golf course and the courts, pitches and track, [golf-course.js](dist/golf-course.js) and [sport-grounds.js](dist/sport-grounds.js) | Not MIT: they are extracts of OpenStreetMap, under the [Open Database License 1.0](https://opendatacommons.org/licenses/odbl/1-0/) on the same terms as the campus database. Credit OpenStreetMap contributors. [Golf course](DATA-SOURCES.md#nehoiden-golf-course) |
| The building history facts, [building-history.mjs](tools/building-history.mjs) | Not MIT: they are records of the Massachusetts Historical Commission inventory, taken from the copy MassGIS publishes. Credit the Massachusetts Historical Commission and MassGIS (Bureau of Geographic Information), Commonwealth of Massachusetts EOTSS. [Building history](DATA-SOURCES.md#building-history-from-the-state-inventory) |
| The Lake Waban depth grid, [lake-bed.js](dist/lake-bed.js) | Not MIT: it is derived from other people’s data. The depths are read from the map of the 2012 GEOS-304 echo-sounder survey that Wellesley College published; credit that survey and link the [College’s story](https://www1.wellesley.edu/news/stories/node/32231). The grid is fitted to the OpenStreetMap shoreline, so keep it under the Open Database License 1.0 on the same terms as the campus database. [Water and bridges](DATA-SOURCES.md#water-and-bridges) |
| The evergreen canopy mask, [evergreen-mask.js](dist/evergreen-mask.js) | Not MIT: it is derived from other people’s data. It is a ten-metre grid of bits made from the Evergreen Forest class of MassGIS’s 2016 Land Cover/Land Use layer, which rests on NOAA Office for Coastal Management land cover. Credit MassGIS (Bureau of Geographic Information), Commonwealth of Massachusetts. [Seasons and evergreen canopy](DATA-SOURCES.md#seasons-and-evergreen-canopy) |
| The night-sky grid, [sky-map.js](dist/sky-map.js) | Not MIT: it is derived from other people’s data. It holds the median night-sky brightness in each hundred-metre square, from a Wellesley College class survey whose public layer states no licence. No reading, position, name or note from the survey is included. The survey keeps its own terms. [Night sky](DATA-SOURCES.md#night-sky) |
| The recorded positions of beaver-cut trees, bird houses and garden benches, [wildlife-sites.js](dist/wildlife-sites.js) | Not MIT: it is drawn from three Wellesley College field layers whose metadata states no licence for reuse. Only a position, a kind and a bench’s own name are kept; no collector’s name, note or photograph. The layers retain their own terms. [Wildlife](DATA-SOURCES.md#wildlife) |
| Three.js, obscenity and the two typefaces | Their own licences, linked at the top of this file |

Four things are not ours to license, or are kept back:

- Wellesley College’s name, its buildings’ names and its marks belong to the College. Nothing here grants a right to them.
- The botanical names and record identifiers matched from the College’s and the Town’s tree inventories remain under those inventories’ terms. [Tree survey](DATA-SOURCES.md#tree-survey)
- The published depth map of Lake Waban is the College’s picture. It is not in this repository, and neither is any image made from it.
- The path widths and surface classes in [path-facts.js](dist/path-facts.js) are facts measured against the Town of Wellesley’s path and sidewalk layers and the College’s garden trail map, which keep their own terms. No geometry from either is included. [Path widths and surfaces](DATA-SOURCES.md#path-widths-and-surfaces)
- The W shield, [crest.svg](dist/assets/crest.svg), is this project’s own mark. A project built from this one should draw its own.

## Thanks

Building a campus from OpenStreetMap data and open elevation data follows techniques described by the [Stanford Simulator](https://stanfordsimulator.com/) project.
