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
| The recorded sounds in [assets/sounds/](dist/assets/sounds/), listed in [sound-recordings.js](dist/sound-recordings.js) | Not MIT: each is a piece cut from someone else’s recording, listed under [Recorded sounds](#recorded-sounds) with its recordist and licence. Pieces cut from a CC BY-SA recording are under that same licence; credit the recordist as listed. [Recorded sounds](DATA-SOURCES.md#recorded-sounds) |
| Three.js, obscenity and the two typefaces | Their own licences, linked at the top of this file |

Four things are not ours to license, or are kept back:

- Wellesley College’s name, its buildings’ names and its marks belong to the College. Nothing here grants a right to them.
- The botanical names and record identifiers matched from the College’s and the Town’s tree inventories remain under those inventories’ terms. [Tree survey](DATA-SOURCES.md#tree-survey)
- The published depth map of Lake Waban is the College’s picture. It is not in this repository, and neither is any image made from it.
- The path widths and surface classes in [path-facts.js](dist/path-facts.js) are facts measured against the Town of Wellesley’s path and sidewalk layers and the College’s garden trail map, which keep their own terms. No geometry from either is included. [Path widths and surfaces](DATA-SOURCES.md#path-widths-and-surfaces)
- The W shield, [crest.svg](dist/assets/crest.svg), is this project’s own mark. A project built from this one should draw its own.

## Recorded sounds

The soundscape plays short pieces of these recordings, filtered, looped and levelled by `tools/build-sounds.mjs`. The list is written by that tool; the game links to the same list at [field-guide/sounds/](dist/field-guide/sounds/index.html).

<!-- recordings:start -->
- American robin: [American robin song, Goulds, Newfoundland, 8 May 2010](https://commons.wikimedia.org/wiki/File:Turdus_migratorius_-_American_Robin_XC570791.mp3), by Doug Hynes, xeno-canto XC570791. [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).
- American robin: [American robin song, Sandbanks Provincial Park, Ontario, May 2007](https://commons.wikimedia.org/wiki/File:Turdus-migratorius-003.ogg), by Mdf. [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/).
- Black-capped chickadee: [Black-capped chickadee “fee-bee” songs, Sandbanks Provincial Park, Ontario, May 2007](https://commons.wikimedia.org/wiki/File:Poecile-atricapilla-004.ogg), by Mdf. [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/).
- Northern cardinal: [Northern cardinal song, Wood Lake, Richfield, Minnesota, 9 April 2011](https://commons.wikimedia.org/wiki/File:Cardinalis_cardinalis_-_Northern_Cardinal_XC75501.mp3), by Jonathon Jongsma, xeno-canto XC75501. [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/).
- Mourning dove: [Mourning dove coos, Minnesota Valley National Wildlife Refuge, 31 March 2013](https://commons.wikimedia.org/wiki/File:Zenaida_macroura_-_Mourning_Dove_XC128006.ogg), by Jonathon Jongsma, xeno-canto XC128006. [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/).
- Canada goose: [Low flyover by five Canada geese, Okanagan, British Columbia](https://commons.wikimedia.org/wiki/File:Low_flyover_by_five_Canadian_Geese.flac), by Extemporalist. [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/).
- Canada goose: [Canada geese landing on a lagoon, Wild River State Park, Minnesota](https://commons.wikimedia.org/wiki/File:Branta_canadensis_-_Canada_Goose_XC178135.mp3), by Jonathon Jongsma, xeno-canto XC178135. [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/).
- Red-tailed hawk: [Red-tailed hawk scream, Sioux County, Iowa](https://commons.wikimedia.org/wiki/File:Buteo_jamaicensis_-_Red-tailed_Hawk_XC71575.mp3), by Jonathon Jongsma, xeno-canto XC71575. [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/).
- Owls: [Barred owl hoots, near Saint George, Vermont, 18 May 2017](https://commons.wikimedia.org/wiki/File:Strix_varia_-_Northern_Barred_Owl_XC375201.mp3), by Matthias Sirch, xeno-canto XC375201. [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).
- Owls: [Great horned owl hoots, near Cincinnati, Ohio](https://commons.wikimedia.org/wiki/File:Bubo_virginianus_-_Great_Horned_Owl_XC450919.mp3), by Michael and Katie LaTour, xeno-canto XC450919. [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).
- American bullfrog: [American bullfrog calling, from the USGS amphibian call library](https://umesc.usgs.gov/terrestrial/amphibians/armi/frog_calls.html), by U.S. Geological Survey, Upper Midwest Environmental Sciences Center. [Public domain](https://creativecommons.org/publicdomain/mark/1.0/).
- Spring peeper: [A spring peeper calling, 30 April 2016](https://commons.wikimedia.org/wiki/File:Spring_Peeper_(Pseudacris_crucifer).ogg), by Don Becker. [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/).
<!-- recordings:end -->

## Thanks

Building a campus from OpenStreetMap data and open elevation data follows techniques described by the [Stanford Simulator](https://stanfordsimulator.com/) project.
