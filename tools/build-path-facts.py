"""Measure each mapped walk's width and surface against public surveys.

python tools/build-path-facts.py --cache /tmp/wellesley-paths
Requires numpy and shapely. Writes dist/path-facts.js: a width and a surface class for
each path where one could be measured. Only those two facts are written, keyed by the
map's own path index and first point. No source geometry leaves the cache folder.
Sources, method and limits are in DATA-SOURCES.md under "Path widths and surfaces".
"""

import argparse
import json
import math
from collections import Counter
from pathlib import Path
from urllib.parse import urlencode
from urllib.request import Request, urlopen

import numpy as np
import shapely
from shapely.affinity import translate
from shapely.geometry import LineString, shape
from shapely.strtree import STRtree

ROOT = Path(__file__).resolve().parents[1]
MODULE = ROOT / "dist/map-data.js"
OUTPUT = ROOT / "dist/path-facts.js"
EXPORT = "export const geo = "
AGENT = "campus-survey-check"
TOWN = "https://services6.arcgis.com/f6G5SbcwuEVmR1CW/arcgis/rest/services/Open_Data_Layers/FeatureServer"
GARDEN = "https://services1.arcgis.com/rYdMz5wrhDgWXPFk/arcgis/rest/services/WCBG_Map_26Oct2022_WFL1/FeatureServer/3"
EXTENT = "-71.318,42.282,-71.294,42.299"
ORIGIN = (-71.3055, 42.2932)
EAST, SOUTH = 111320 * math.cos(math.radians(ORIGIN[1])), 111132
WGS84 = {4326, 3857, 102100}

# The Town's path polygons sit 0.30 m east and 0.80 m south of the map's footway and
# path centrelines, by the same amount in every part of the map. The polygons are slid
# back by that much before a centreline is measured against them. No path is moved.
SLIDE = (0.30, 0.80)

# Widths are measured for walks that still carry their class default. A walk with any
# other width, a traced pavement or a bridge deck was measured on its own evidence.
DEFAULTS = {"footway": 2.2, "path": 1.8, "track": 3.0}
STEP = 1.0  # metres between perpendicular chords
REACH = 8.0  # half-length of a chord; a chord that reaches this far is a plaza
NEAR = 1.0  # a centreline within this of a polygon is running along it
COVERED = 0.6  # share of a walk's length that must run along a polygon
AGREE = 0.5  # share of chords that must agree with their median
RANGE = (0.9, 6.0)  # a credible walk; wider is a forecourt drawn as a line

TOWN_PATHS = {"Paved": "paved", "Unpaved": "unpaved", "Permeable": "permeable", "BOARDWALK": "boardwalk"}
TOWN_WALKS = {"ASPHALT": "asphalt", "CONCRETE": "concrete"}
TAGS = {"asphalt": "asphalt", "concrete": "concrete", "paving_stones": "pavers", "paved": "paved"}
TRAILS = {
    "Wide Paved": "paved",
    "Sidewalk": "paved",
    "Wide Grassy": "grass",
    "Narrow Dirt": "unpaved",
    "Mulch": "mulch",
    "Gravel": "gravel",
}
MATERIALS = {"asphalt", "concrete", "pavers", "boardwalk", "permeable"}
SOFT = {"grass", "mulch", "gravel"}


def read_map(module=MODULE):
    header, source = module.read_text().split(EXPORT, 1)
    return header, json.loads(source.strip().removesuffix(";"))


def fetch(folder, name, url, data=None):
    """Fetch once into the cache folder. Cached files are data: parse them, never run them."""
    path = folder / name
    if not path.exists():
        request = Request(url, data=data, headers={"User-Agent": AGENT})
        with urlopen(request, timeout=90) as response:
            body = response.read()
        part = path.with_suffix(path.suffix + ".part")
        part.write_bytes(body)
        part.replace(path)
    return path


def survey_layer(folder, name, url, fields):
    """Features of an ArcGIS layer in the map's degrees.

    The map treats NAD83 and WGS84 degrees as the same. A layer kept in State Plane
    (NAD83) and asked for WGS84 is moved by the server: the Town's comes back 0.96 m
    north. Such a layer is asked for NAD83 degrees (4269); a Web Mercator one for 4326.
    """
    native = json.loads(fetch(folder, name + ".layer.json", url + "?f=json").read_text())["extent"]["spatialReference"]
    frame = 4326 if WGS84 & {native.get("wkid"), native.get("latestWkid")} else 4269
    query = {
        "f": "geojson",
        "where": "1=1",
        "geometry": EXTENT,
        "geometryType": "esriGeometryEnvelope",
        "inSR": 4326,
        "outSR": frame,
        "spatialRel": "esriSpatialRelIntersects",
        "outFields": fields,
        "returnGeometry": "true",
    }
    # The frame is in the cache name so a fetch made in the wrong one is not reused.
    response = json.loads(fetch(folder, f"{name}-{frame}.geojson", url + "/query?" + urlencode(query)).read_text())
    if response.get("exceededTransferLimit") or response.get("properties", {}).get("exceededTransferLimit"):
        raise ValueError(f"{name} query clipped. Fetch remaining pages before using it.")
    return [f for f in response["features"] if f.get("geometry")]


def local(geometry):
    """Longitude and latitude to the map's x east and z south, in metres."""
    return shapely.transform(
        geometry, lambda c: np.column_stack([(c[:, 0] - ORIGIN[0]) * EAST, (ORIGIN[1] - c[:, 1]) * SOUTH])
    )


def town_polygons(folder):
    shapes, classes = [], []
    for name, layer, field, table in (("town-paths", 15, "SURFACE", TOWN_PATHS), ("town-sidewalks", 14, "SURFACE", TOWN_WALKS)):
        for feature in survey_layer(folder, name, f"{TOWN}/{layer}", field):
            polygon = translate(local(shape(feature["geometry"])), -SLIDE[0], -SLIDE[1])
            if not polygon.is_valid:
                polygon = polygon.buffer(0)
            shapes.append(polygon)
            classes.append(table.get((feature["properties"].get(field) or "").strip()))
    return shapes, classes


def garden_trails(folder):
    lines, classes = [], []
    for feature in survey_layer(folder, "garden-trails", GARDEN, "TrailMaterial1"):
        material = TRAILS.get((feature["properties"].get("TrailMaterial1") or "").strip())
        if material:
            lines.append(local(shape(feature["geometry"])))
            classes.append(material)
    return lines, classes


def stations(line, step):
    """Points along a centreline with the unit normal at each."""
    count = max(1, int(line.length / step))
    for d in (np.arange(count) + 0.5) * line.length / count:
        q = line.interpolate(d)
        a, b = line.interpolate(max(0, d - 0.5)), line.interpolate(min(line.length, d + 0.5))
        tx, tz = b.x - a.x, b.y - a.y
        span = math.hypot(tx, tz) or 1
        yield q.x, q.y, tz / span, -tx / span


def chords(line, shapes, tree):
    """The polygon chord nearest each station: (distance from the centreline, length, closed, polygon)."""
    found = []
    for x, z, nx, nz in stations(line, STEP):
        normal = LineString([(x - nx * REACH, z - nz * REACH), (x + nx * REACH, z + nz * REACH)])
        best = None
        for index in tree.query(normal, predicate="intersects"):
            cut = normal.intersection(shapes[index])
            for part in getattr(cut, "geoms", [cut]):
                if part.geom_type != "LineString":
                    continue
                c = np.asarray(part.coords)
                s = (c[:, 0] - x) * nx + (c[:, 1] - z) * nz
                low, high = s.min(), s.max()
                away = 0.0 if low <= 0 <= high else min(abs(low), abs(high))
                if best is None or away < best[0]:
                    best = (away, high - low, low > -REACH + 0.01 and high < REACH - 0.01, int(index))
        found.append(best)
    return found


def measure(line, shapes, classes, tree):
    """A walk's width and surface from the polygons it runs along, or the reason there is none."""
    found = chords(line, shapes, tree)
    hits = [c for c in found if c and c[0] <= NEAR]
    inside = sum(1 for c in found if c and c[0] == 0) / len(found)
    result = {"covered": len(hits) / len(found), "inside": inside, "width": None, "surface": None}
    tally = Counter(classes[c[3]] for c in hits if classes[c[3]])
    if tally and len(hits) >= 0.4 * len(found):
        surface, votes = tally.most_common(1)[0]
        if votes >= 0.7 * sum(tally.values()):
            result["surface"] = surface
    if len(hits) < COVERED * len(found):
        result["why"] = "off the polygons"
        return result
    closed = np.array([c[1] for c in hits if c[2]])
    if len(closed) < max(3, 0.5 * len(hits)):
        result["why"] = "open paving"
        return result
    median = float(np.median(closed))
    if not RANGE[0] <= median <= RANGE[1]:
        result["why"] = "out of range"
        return result
    if np.mean(np.abs(closed - median) <= max(0.3, 0.2 * median)) < AGREE:
        result["why"] = "chords disagree"
        return result
    result["width"] = round(median, 1)
    return result


def trail_surface(line, trails, materials, tree):
    """The garden map's material for a walk that follows one of its trails."""
    votes, count = Counter(), 0
    for x, z, _, _ in stations(line, 2.0):
        count += 1
        point = shapely.Point(x, z)
        near = tree.query(point, predicate="dwithin", distance=2.0)
        if len(near):
            votes[materials[min(near, key=lambda i: trails[i].distance(point))]] += 1
    if not votes or sum(votes.values()) < COVERED * count:
        return None
    material, top = votes.most_common(1)[0]
    return material if top >= 0.7 * sum(votes.values()) else None


def resolve(town, tag, garden):
    """One surface class from the three sources, and the letters of those that decided it.

    The Town's sidewalk survey names a material and its path survey says paved or not;
    both were drawn from the ground the walk lies on, so they come first. A mapper's
    surface tag then names the material of a walk the Town only calls paved. The garden
    map names what an unpaved garden trail is made of, and classes trails the Town and
    the mappers left out.
    """
    if town in MATERIALS:
        return town, "T"
    if town == "paved":
        return (tag, "TO") if tag in MATERIALS else ("paved", "T")
    if town == "unpaved":
        return (garden, "TG") if garden in SOFT else ("unpaved", "T")
    if tag:
        return tag, "O"
    if garden:
        return garden, "G"
    return None, ""


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--cache", type=Path, required=True)
    parser.add_argument("--map", type=Path, default=MODULE)
    parser.add_argument("--output", type=Path, default=OUTPUT)
    args = parser.parse_args()
    args.cache.mkdir(parents=True, exist_ok=True)
    _, geo = read_map(args.map)
    shapes, classes = town_polygons(args.cache)
    trails, materials = garden_trails(args.cache)
    town_tree, trail_tree = STRtree(shapes), STRtree(trails)

    rows, kept, moved, disagreements = [], Counter(), [], []
    strict = 0
    for index, path in enumerate(geo["paths"]):
        line = LineString(path["points"])
        walk = path["kind"] in ("footway", "path", "track", "steps")
        town = measure(line, shapes, classes, town_tree) if walk and line.length >= 2 else {}
        garden = trail_surface(line, trails, materials, trail_tree) if walk and line.length >= 2 else None
        tag = TAGS.get(path.get("surface"))
        surface, source = resolve(town.get("surface"), tag, garden)
        for other, letter in ((tag, "O"), (garden, "G")):
            generic = other == "paved" or (other == "unpaved" and surface in SOFT)
            if other and surface and other != surface and letter not in source and not generic:
                disagreements.append((index, surface, source, letter, other))
        width = None
        measurable = (
            path["kind"] in DEFAULTS
            and path["width"] == DEFAULTS[path["kind"]]
            and not any(path.get(flag) for flag in ("aerialWalk", "greenDrive", "bridge", "tunnel"))
        )
        if measurable and town.get("width"):
            width = town["width"]
            moved.append(width - path["width"])
            strict += town["inside"] >= COVERED
        elif measurable and "why" in town and town["covered"] >= 0.3:
            kept[town["why"]] += 1
        if width or surface:
            x, z = path["points"][0]
            rows.append([index, x, z, width or 0, surface or "", source])

    lines = ",\n".join(json.dumps(row, separators=(",", ":")) for row in rows)
    args.output.write_text(
        "// Generated by tools/build-path-facts.py. Do not edit.\n"
        "// A measured width and a surface class for mapped paths, as facts. Widths are the median\n"
        "// width of the Town of Wellesley's path and sidewalk polygons along each walk. Surfaces come\n"
        "// from those polygons (T), the path's own OpenStreetMap surface tag (O) and the Wellesley\n"
        "// College Botanic Gardens trail map (G). No source geometry is included: the two coordinates\n"
        "// in each row are the map's own first point of that path, kept to check the index.\n"
        "// See DATA-SOURCES.md, Path widths and surfaces.\n"
        "// Each row: [index in geo.paths, first x, first z, width in metres or 0, surface or '', sources]\n"
        f"export const pathFacts=[\n{lines}\n];\n"
    )

    widths = [row for row in rows if row[3]]
    print(len(rows), "paths with a fact;", len(widths), "measured widths,", strict, "of them with the centreline inside for 60%")
    change = np.array(moved)
    print(
        "width change from class default, metres: median %+.2f, quartiles %+.2f to %+.2f, extremes %+.2f to %+.2f; %d narrower, %d wider, %d within 0.1"
        % (
            np.median(change), *np.percentile(change, [25, 75]), change.min(), change.max(),
            (change < -0.1).sum(), (change > 0.1).sum(), (np.abs(change) <= 0.1).sum(),
        )
    )
    print("mean absolute change %.2f m" % np.abs(change).mean())
    print("left at the default:", dict(kept))
    print("surfaces:", dict(Counter(row[4] for row in rows if row[4])))
    print("decided by:", dict(Counter(row[5] for row in rows if row[4])))
    for index, surface, source, letter, other in disagreements:
        print(f"  path {index}: {surface} ({source}) against {other} ({letter})")


if __name__ == "__main__":
    main()
