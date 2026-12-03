# Campus passages

An intersection between a map line and a roof can mean a bridge, an entrance or a small error between surveys. This audit compares the public walking and service network with the roof footprints and open courtyards in the simulator. Evidence for a through route comes from its continuation, its mapped use and corroborating imagery.

The December 2026 source snapshot contains 591 OpenStreetMap highway records within the extraction and its connecting ways. Of these, 258 eligible lines intersect the College boundary. Eight have a covered or tunnel tag. Fifteen way/footprint pairs have at least four centimetres of linear overlap at eight College buildings or building complexes. The directory and campus-boundary test includes 75 of the 406 foreground and surrounding footprints. One complex can represent several separately named halls. The independently simplified game network yields 11 intersecting path/footprint pairs at five complexes. The different totals reflect clipping, rounding, the Science Center’s newer roof outline and the omission of some entrance-ended source paths. [OSM extraction](https://api.openstreetmap.org/api/0.6/map?bbox=-71.3212,42.2822,-71.2936,42.2980) · [MassGIS spring 2025 imagery](https://www.mass.gov/info-details/massgis-data-2025-aerial-imagery)

| Site | What crosses or meets the footprint | Treatment in the simulator |
| --- | --- | --- |
| Davis Museum and Collins Cinema | An east–west public footway runs 14.24 m under the connector. A different path clips a southern corner by 0.21 m. | The connector has a visible pedestrian stair, lower landing and passage. The corner remains solid. [College visitor directions](https://www1.wellesley.edu/art/events/node/202791) · [stair route](https://www.openstreetmap.org/way/543827740) · [corner](https://www.openstreetmap.org/way/1042544256) |
| Jewett Arts Center | The same footway runs 18.93 m through Jewett beneath its raised gallery. A separate 2.7 m tagged service segment near the arts courtyard crosses no current roof polygon. | The gallery approach and service segment are open in both renderers. [Gallery footway](https://www.openstreetmap.org/way/543827740) · [nearby service segment](https://www.openstreetmap.org/way/1125555078) |
| Green Hall and Founders Hall | Three tagged service passages cross the footprint for 4.71, 8.36 and 9.88 m. A fourth, pedestrian passage covers 10.82 m. | Four openings connect the mapped drives and courtyard. The turn inside the pedestrian line remains walkable. [Service](https://www.openstreetmap.org/way/1232826380) · [service](https://www.openstreetmap.org/way/1232826382) · [service](https://www.openstreetmap.org/way/1232826384) · [pedestrian](https://www.openstreetmap.org/way/1232826379) |
| Tower Court, Claflin Hall and Severance Hall | One tagged service crossing runs 6.08 m under the footprint. The southern footway passes under an 8.19 m section. | Both passages and the central open court remain accessible. [Drive](https://www.openstreetmap.org/way/516403407) · [southern footway](https://www.openstreetmap.org/way/1205665101) |
| Munger Hall | A path touches approximately 0.06 m of the mapped boundary. | The edge stays solid. The rounded game path clears it. [Path](https://www.openstreetmap.org/way/281664778) |
| Keohane Sports Center | The public entry walk passes under two enclosed links separated by an open court. The western roof covers 6.56 m. The eastern roof spans 2.69 m of the tagged way and 1.86 m of its continuation. | Both links have open ground-level passages beneath visible enclosed glazing. The steps and rail in the courtyard follow the photographed change in level. The opening widths, headroom and step count are illustrative. [Covered walk](https://www.openstreetmap.org/way/1233235760) · [east continuation](https://www.openstreetmap.org/way/1233235761) · [original court photographs, printed pp. 92–93](https://www.usmodernist.org/AR/AR-1987-08.pdf#page=46) · [College Athletics](https://wellesleyblue.com/sports/2024/4/24/information-facilities-ksc-index.aspx) |
| Bates, Freeman and McAfee Halls | A path clips 0.07 m at one point on the shared footprint. | The rounded game path clears the building. [Footway](https://www.openstreetmap.org/way/253407425) |
| Science Center | A service approach and an asphalt footway end 6.79 m and 4.10 m inside the newer footprint. Both stop at the building. Neither has a continuation or covered tag. The 2025 imagery shows roofs above both endpoints. | No public through passage could be corroborated at either point. [Service approach](https://www.openstreetmap.org/way/524388702) · [footway](https://www.openstreetmap.org/way/543827809) · [College building overview](https://magazine.wellesley.edu/issues/spring-2022/science-made-visible) |

In a Chromium run, the WebGL world and the Canvas map each allowed passage at 18 cm intervals along every positively tagged way plus the Davis, Jewett and Keohane continuation segments. The regular walking controller covered the full 45 m Keohane approach eastbound and westbound in both modes. A mesh regression checks sightlines, retained jambs and overhead roofs at both ends of the court and the visible elevation of the modeled steps. This is an audit of modeled public circulation. It does not establish vehicle clearance, accessibility, opening times or access to private rooms.

## Openings drawn on the buildings

The table above starts from mapped ways. A second inventory starts from the modeled exteriors: every arch, colonnade, portico, porch and covered way that is drawn open on a College building outside the Hazard Quad. `tests/support/campus-openings.mjs` lists each one as a line from open ground to open ground. `tests/campus-passages.test.mjs` walks every line in both directions with the game's own collision: the walking rules exported from `world.js` as `campusCollision`, the occupancy test in `parkour.js` and a 6 cm stride. Before December 2026, 16 of the 33 lines were open in both directions. All 33 are open now. The Hazard Quad halls are audited separately.

| Structure | Openings walked | State |
| --- | --- | --- |
| Green Hall and Founders Hall | Three drive arches and the bent foot passage | Open before and after. |
| Tower Court | The drive through the porte cochère, the step to its rear door and the Claflin garden foot passage | Open before and after. |
| Keohane Sports Center | West and east links | Open before and after. |
| Davis Museum | The covered stair beneath the Davis–Collins link | Open before and after. |
| Jewett Arts Center | The passage beneath the gallery bridge | Open before and after. |
| Jewett Arts Center, art wing | The overhang on all four sides: nine bays between the cross columns, both colonnades from end to end behind the columns, and both end overhangs | Closed by the footprint before. Open now. The columns, the set-back glazing and the bridge pier stay solid. |
| Pendleton West | Two crossings beneath the Arts Passage bridge | Open before and after. |
| Wang Campus Center | The east ramp to the door | Open before and after. |
| Nehoiden Golf House | The porch, from the lawn and from end to end | Open before and after. |
| Harambee House | The four-column portico, 1.28 m deep | Closed before. Open now, between the columns, to the rear wall. |
| Weaver House | The entrance porch between its cheek walls | Closed before. Open now, on the drawn platform 17 cm above the ground. |
| Shakespeare House | The west and east half-timbered porches | Closed before. Open now, on the drawn decks 21 cm above the ground. The bench bay of the west porch stays closed. |

These are drawn but stay closed:

| Structure | What is drawn | Reason |
| --- | --- | --- |
| Tower Court, north arch of the porte cochère | An open pointed arch facing College Road | The stone figure and its basin fill the arch from jamb to jamb. The test keeps it closed. |
| Wang Campus Center | The ground storey is set back 1.05 to 1.65 m beneath the upper floors on every side, and 5.15 m beneath the south prow, with slender piers | Not registered. The prow meets the southwest entrance stair and landing, and that junction needs its own survey of walls and levels. |
| Child Study Center | A two-column portico 0.61 m deep | Too shallow for a walker with the 35 cm clearance kept at walls. |
| Alumnae Hall, the music building, Green Hall doors, Founders entry | Arches modeled as relief on a flat wall | No void is drawn behind them. |
| Faculty houses, Acorns House, Continuing Education | Porches and canopies that project beyond the footprint | Already open ground. No record is needed. |

The canvas walking map in `walk-map.js` has its own collision and does not read the Jewett colonnade or the porch records.

## Hazard Quad and Green–Founders

Chromium walked the eight Hazard Quad lawn arches, the covered gallery, the pedestrian gate and all four Green–Founders routes in both directions in WebGL and Canvas. The checks also used the keyboard and touch pad at a lawn arch, the gate and a segment of the bent pointed passage. The Canvas map now draws and blocks the Quad's turret shafts and northern flues, and keeps the same 35 cm clearance as WebGL beside the Quad masonry and Green–Founders jambs. The regression compares the turret surrounds, pier edges and pointed passage jambs with the 3D walking rules.

## Reproducing the audit

Use a public OpenStreetMap XML map extract covering the campus, Node and Python with GDAL/OGR and GEOS. The script accepts overlapping extracts and merges ways by OSM ID. It combines the campus polygon with directory footprints, preserves courtyard holes, and reports independently for the OSM network and the simulator’s simplified network. Positive tunnel or covered tags are checked even when a line misses a roof. The pedestrian and service filter also considers tracks, steps, cycleways, residential and unclassified approaches. Explicit restrictions are respected unless a way explicitly allows pedestrians. All source-map coordinates and derived distances are approximate.

```sh
curl -fsS 'https://api.openstreetmap.org/api/0.6/map?bbox=-71.3212,42.2822,-71.2936,42.2980' -o /tmp/wellesley-public.osm
/usr/bin/python3 tools/audit-campus-passages.py /tmp/wellesley-public.osm --json /tmp/wellesley-passages.json
node --test tests/keohane-court.test.mjs
```

OpenStreetMap contributors provide the mapped ways under the [ODbL](https://www.openstreetmap.org/copyright). MassGIS provides the orthoimagery. Historical architectural photographs are linked as research references. The simulator uses original modeled geometry.
