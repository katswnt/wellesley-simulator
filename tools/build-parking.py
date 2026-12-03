"""Build the parking areas from OpenStreetMap.

python tools/build-parking.py --cache /tmp/wellesley-paths
Requires numpy and shapely. Writes dist/parking-sites.js: every surface car park mapped as
an area inside the play area, in the map's metres, with building footprints and water cut
out. The geometry is OpenStreetMap's alone. The Town of Wellesley's parking polygons are
read only to print how far the two agree; none of their geometry is written.
--osm accepts a saved Overpass response in place of a fetch.
"""

import argparse
import json
from importlib.util import module_from_spec, spec_from_file_location
from pathlib import Path
from urllib.parse import urlencode

import shapely
from shapely.affinity import translate
from shapely.geometry import Polygon, box, shape
from shapely.ops import unary_union

HERE = Path(__file__).resolve().parent
spec = spec_from_file_location("path_facts", HERE / "build-path-facts.py")
survey = module_from_spec(spec)
spec.loader.exec_module(survey)

OUTPUT = survey.ROOT / "dist/parking-sites.js"
OVERPASS = (
    "https://overpass.private.coffee/api/interpreter",
    "https://overpass-api.de/api/interpreter",
)
SOUTH, WEST, NORTH, EAST = 42.282, -71.318, 42.299, -71.294
QUERY = (
    "[out:json][timeout:90];"
    f'(way["amenity"="parking"]({SOUTH},{WEST},{NORTH},{EAST});'
    f'relation["amenity"="parking"]({SOUTH},{WEST},{NORTH},{EAST});'
    f'way["amenity"="parking_space"]({SOUTH},{WEST},{NORTH},{EAST}););out body geom;'
)
COVERED = {"multi-storey", "underground", "rooftop", "carports", "garage_boxes", "sheds"}
WALL = 0.6  # metres kept clear of a mapped wall
SHORE = 1.5  # metres kept clear of mapped water
EDGE = 4.0  # the walkable play area stops this far inside the map bounds
SMALLEST = 25.0  # square metres; less is a sliver left by a cut


def overpass(folder, saved):
    if saved:
        return json.loads(saved.read_text())
    failure = None
    for server in OVERPASS:
        try:
            return json.loads(survey.fetch(folder, "osm-parking.json", server, urlencode({"data": QUERY}).encode()).read_text())
        except (OSError, ValueError) as error:
            failure = error
            (folder / "osm-parking.json").unlink(missing_ok=True)
    raise SystemExit(f"No Overpass server answered: {failure}")


def ring(nodes):
    return [((n["lon"] - survey.ORIGIN[0]) * survey.EAST, (survey.ORIGIN[1] - n["lat"]) * survey.SOUTH) for n in nodes]


def areas(elements):
    """Surface car parks as (way id, tags, polygon). Decks and garages are buildings."""
    for element in elements:
        tags = element.get("tags", {})
        if tags.get("amenity") != "parking" or tags.get("parking") in COVERED or "building" in tags:
            continue
        if element["type"] == "relation":
            raise SystemExit(f"Parking relation {element['id']} needs its rings assembled before it can be used.")
        nodes = element.get("geometry", [])
        if len(nodes) < 4 or nodes[0] != nodes[-1]:
            continue
        polygon = Polygon(ring(nodes))
        yield element["id"], tags, polygon if polygon.is_valid else polygon.buffer(0)


def rounded(coords):
    points = []
    for x, z in list(coords)[:-1]:
        point = [round(x, 1), round(z, 1)]
        if not points or point != points[-1]:
            points.append(point)
    if len(points) > 1 and points[0] == points[-1]:
        points.pop()
    return points


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--cache", type=Path, required=True)
    parser.add_argument("--osm", type=Path)
    parser.add_argument("--map", type=Path, default=survey.MODULE)
    parser.add_argument("--output", type=Path, default=OUTPUT)
    args = parser.parse_args()
    args.cache.mkdir(parents=True, exist_ok=True)
    _, geo = survey.read_map(args.map)
    west, north, east, south = geo["bounds"]
    play = box(west + EDGE, north + EDGE, east - EDGE, south - EDGE)
    # Square corners: a rounded one would add an arc of points to every cut.
    walls = unary_union([Polygon(b["poly"], b.get("holes") or []).buffer(0) for b in geo["buildings"]]).buffer(WALL, join_style="mitre")
    water = unary_union([Polygon(w["poly"]).buffer(0) for w in geo["water"]]).buffer(SHORE, join_style="mitre")

    sites, skipped = [], 0
    response = overpass(args.cache, args.osm)
    for way, tags, polygon in areas(response["elements"]):
        open_ground = polygon.intersection(play).difference(walls).difference(water).simplify(0.05)
        pieces = [p for p in getattr(open_ground, "geoms", [open_ground]) if p.geom_type == "Polygon" and p.area >= SMALLEST]
        skipped += not pieces
        for piece in pieces:
            # Rounding to the map's decimetre can pinch a narrow neck; keep only sound rings.
            site = {"osmWay": way, "poly": rounded(piece.exterior.coords)}
            holes = [rounded(h.coords) for h in piece.interiors if Polygon(h).area >= 1]
            if holes:
                site["holes"] = holes
            if tags.get("surface") in ("asphalt", "paved", "concrete"):
                site["surface"] = tags["surface"]
            if tags.get("name"):
                site["name"] = tags["name"]
            check = Polygon(site["poly"], site.get("holes"))
            if not check.is_valid or check.area < SMALLEST:
                raise SystemExit(f"Way {way} does not survive rounding; cut it by hand or raise SMALLEST.")
            sites.append(site)
    sites.sort(key=lambda s: (s["osmWay"], s["poly"][0]))

    lines = ",\n".join(json.dumps(site, separators=(",", ":"), ensure_ascii=False) for site in sites)
    args.output.write_text(
        "// Generated by tools/build-parking.py. Do not edit.\n"
        "// Surface car parks from OpenStreetMap. © OpenStreetMap contributors, Open Database License 1.0:\n"
        "// https://www.openstreetmap.org/copyright | https://opendatacommons.org/licenses/odbl/1-0/\n"
        f"// Overpass extract of {response.get('osm3s', {}).get('timestamp_osm_base', 'unknown date')}. Metres, x east and z south, as in map-data.js.\n"
        "// Mapped building footprints and water are cut out. See DATA-SOURCES.md, Parking areas.\n"
        f"export const parkingSites=[\n{lines}\n];\n"
    )
    area = sum(Polygon(s["poly"], s.get("holes")).area for s in sites)
    print(f"{len(sites)} parking areas from {len({s['osmWay'] for s in sites})} ways, {area:,.0f} m²; {skipped} ways outside the play area or under a roof")

    # A check only: how the Town's own parking polygons compare. Nothing below is written.
    try:
        town = [
            translate(survey.local(shape(f["geometry"])), -survey.SLIDE[0], -survey.SLIDE[1]).buffer(0)
            for f in survey.survey_layer(args.cache, "town-parking", f"{survey.TOWN}/18", "TYPE")
        ]
    except OSError as error:
        print("Town comparison skipped:", error)
        return
    town_area = unary_union(town).intersection(play)
    drawn = unary_union([Polygon(s["poly"], s.get("holes")) for s in sites])
    print(f"Town parking polygons in the play area: {len(town)} features, {town_area.area:,.0f} m²")
    print(f"share of the OpenStreetMap area that the Town also calls parking: {drawn.intersection(town_area).area / drawn.area:.0%}")
    print(f"share of the Town's parking that OpenStreetMap has mapped: {drawn.intersection(town_area).area / town_area.area:.0%}")
    for site in sites:
        polygon = Polygon(site["poly"], site.get("holes"))
        share = polygon.intersection(town_area).area / polygon.area
        if share < 0.5:
            x, z = polygon.representative_point().coords[0]
            print(f"  way {site['osmWay']} at ({x:.0f}, {z:.0f}), {polygon.area:,.0f} m²: {share:.0%} inside a Town parking polygon")


if __name__ == "__main__":
    main()
