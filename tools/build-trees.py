"""Build the offline tree geometry from USGS 3DEP and corroborating local inventories.

python tools/build-trees.py --cache /tmp/wellesley-trees
Requires numpy, scipy, matplotlib and laspy[lazrs]. An existing 4×N EPT array of
local x, z, absolute elevation and classification may be supplied via --points.
--map names the map module to read and rewrite, so a rebuild can be staged on a copy.
"""

import argparse
import json
import math
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from typing import NamedTuple
from urllib.parse import urlencode
from urllib.request import urlopen

import numpy as np
from matplotlib.path import Path as Polygon
from scipy.ndimage import gaussian_filter, map_coordinates, maximum_filter
from scipy.spatial import cKDTree

ROOT = Path(__file__).resolve().parents[1]
MODULE = ROOT / "dist/map-data.js"
EPT = "https://s3-us-west-2.amazonaws.com/usgs-lidar-public/MA_CentralEastern_1_2021"
TOWN = "https://services6.arcgis.com/f6G5SbcwuEVmR1CW/arcgis/rest/services/OpenDataLayers2/FeatureServer/0"
COLLEGE = "https://services1.arcgis.com/rYdMz5wrhDgWXPFk/arcgis/rest/services"
GARDEN = COLLEGE + "/WCBG_Map_26Oct2022_WFL1/FeatureServer/13"
CLASS = COLLEGE + "/PaulsonClassTreeSpring2023Update/FeatureServer/0"
EXPORT = "export const geo = "
ORIGIN = (-71.3055, 42.2932)
COS = math.cos(math.radians(ORIGIN[1]))
# The map's own frame, as DATA-SOURCES.md states it: metres per degree east and south.
EAST, SOUTH = 111320 * COS, 111132
EARTH = 6378137


def local_metres(mx, my):
    """Web Mercator metres (EPSG:3857, the survey's frame) to the map's x east, z south.

    Mercator stretches north–south distance by 1 / cos(latitude), and that factor
    changes with latitude. Multiplying a Mercator offset by cos(42.2932°) undoes it
    only at the origin and assumes 111,319.5 m per degree of latitude where the map
    uses 111,132: 0.17% too long, about 2 m at the south edge. Recover the latitude.
    """
    lon = np.degrees(np.asarray(mx, dtype="f8") / EARTH)
    lat = np.degrees(2 * np.arctan(np.exp(np.asarray(my, dtype="f8") / EARTH)) - np.pi / 2)
    return (lon - ORIGIN[0]) * EAST, (ORIGIN[1] - lat) * SOUTH


def read_map():
    header, source = MODULE.read_text().split(EXPORT, 1)
    return header, json.loads(source.strip().removesuffix(";"))


def cache_file(folder, key, url):
    path = folder / key
    if not path.exists():
        with urlopen(url, timeout=60) as response:
            data = response.read()
        part = path.with_suffix(".part")
        part.write_bytes(data)
        part.replace(path)
    return path


def ept_points(folder, bounds, max_depth=9, classification=None, omit_withheld=False):
    import laspy

    def get(key):
        return cache_file(folder, key.replace("/", "_"), f"{EPT}/{key}")

    box = json.loads(get("ept.json").read_text())["bounds"]
    west, north, east, south = bounds
    classes = None if classification is None else np.atleast_1d(classification)

    def intersects(key):
        depth, x, y, z = map(int, key.split("-"))
        side = (box[3] - box[0]) * 2**-depth
        x0, y0, z0 = box[0] + x * side, box[1] + y * side, box[2] + z * side
        left, bottom = local_metres(x0, y0)
        right, top = local_metres(x0 + side, y0 + side)
        return (
            depth <= max_depth
            and left < east
            and right > west
            and bottom > north
            and top < south
            and z0 < 130
            and z0 + side > 29
        )

    pending, tiles = ["0-0-0-0"], []
    while pending:
        key = pending.pop()
        hierarchy = json.loads(get(f"ept-hierarchy/{key}.json").read_text())
        for child, count in hierarchy.items():
            if intersects(child):
                if count == -1 and child != key:
                    pending.append(child)
                elif count > 0:
                    tiles.append(child)

    def read(tile):
        cloud = laspy.read(get(f"ept-data/{tile}.laz"))
        x, z = local_metres(cloud.x, cloud.y)
        mask = (x > west) & (x < east) & (z > north) & (z < south)
        if omit_withheld:
            mask &= ~np.asarray(cloud.withheld, dtype=bool)
        if classes is not None:
            mask &= np.isin(np.asarray(cloud.classification), classes)
        return np.array(
            [x[mask], z[mask], np.asarray(cloud.z)[mask], cloud.classification[mask]], dtype="f4"
        )

    with ThreadPoolExecutor(8) as executor:
        return np.hstack(list(executor.map(read, tiles)))


WGS84 = {4326, 3857, 102100}


def degrees_frame(layer):
    """The code to ask an ArcGIS layer for longitude and latitude in, given its metadata.

    The survey is in NAD83 and the map treats NAD83 and WGS84 degrees as the same. A
    layer kept in State Plane (NAD83) and asked for WGS84 is moved by the server:
    the Town's comes back 0.96 m north. Ask such a layer for NAD83 degrees (4269).
    """
    native = layer["extent"]["spatialReference"]
    return 4326 if WGS84 & {native.get("wkid"), native.get("latestWkid")} else 4269


def inventory(folder, name, url, fields):
    frame = degrees_frame(json.loads(cache_file(folder, name + ".layer.json", url + "?f=json").read_text()))
    query = {
        "f": "geojson",
        "where": "1=1",
        "geometry": "-71.318,42.282,-71.294,42.299",
        "geometryType": "esriGeometryEnvelope",
        "inSR": 4326,
        "outSR": frame,
        "spatialRel": "esriSpatialRelIntersects",
        "outFields": fields,
        "returnGeometry": "true",
    }
    # The frame is in the cache name so a fetch made in the wrong one is not reused.
    response = json.loads(
        cache_file(folder, f"{name}-{frame}.geojson", url + "/query?" + urlencode(query)).read_text()
    )
    if response.get("exceededTransferLimit"):
        raise ValueError(f"{name} query clipped. Fetch remaining pages before using it.")
    return response["features"]


def valid_sites(points, geo):
    active = np.ones(len(points), dtype=bool)
    for feature in geo["buildings"] + geo["water"]:
        # Footprints are small relative to the play area. Pre-filtering avoids a full
        # polygon walk for every stem and path pixel.
        poly = np.asarray(feature["poly"])
        candidates = np.flatnonzero(
            np.all((points >= poly.min(0)) & (points <= poly.max(0)), axis=1)
        )
        active[candidates] &= ~Polygon(poly).contains_points(points[candidates])
    return active


class Observation(NamedTuple):
    x: float
    z: float
    source: str
    record_id: int
    taxon: str
    height_class: str


def records(facts, source, geo):
    west, north, east, south = geo["bounds"]
    for feature in facts:
        p = feature["properties"]
        if not feature.get("geometry"):
            continue
        lon, lat = feature["geometry"]["coordinates"][:2]
        x, z = (lon - ORIGIN[0]) * EAST, (ORIGIN[1] - lat) * SOUTH
        if not west + 0.1 < x < east - 0.1 or not north + 0.1 < z < south - 0.1:
            continue
        if source == "town":
            if p["Status"] != "Existing":
                continue
            name, key = p["ScientificName"], p["OBJECTID"]
        elif source == "garden":
            if (
                p["ACTIVE"] != 1
                or p["PLANTTYPE"] != "Tree"
                or p["LOCACCURAT"] != "Yes"
                or p["HEIGHT"] not in ("Large >35'", "Medium 15-35'")
            ):
                continue
            name, key = p["SPP_BOT"], p["OBJECTID"]
        else:
            name, key = p["scientific_name"], p["ObjectID"]
        if (
            isinstance(name, str)
            and name.strip()
            and name.lower().strip() not in ("unknown", "n/a", "none")
        ):
            yield Observation(x, z, source, int(key), " ".join(name.split()), p.get("HEIGHT", ""))


def projected_radius(projected, cell):
    lo, hi = np.percentile(projected, [4, 96])
    return max(1.1, min(15.2, float((hi - lo + cell) / 2)))


def fit_trees(geo, cloud, surveys):
    west, north, east, south = geo["bounds"]
    d = geo["dem"]
    surface = np.reshape(d["heights"], (d["rows"], d["cols"]))
    x, z, h, c = cloud
    veg = c == 5
    x, z, h = x[veg], z[veg], h[veg]
    h = h - map_coordinates(
        surface, [(z - d["z"]) / d["step"], (x - d["x"]) / d["step"]], order=1, mode="nearest"
    )
    valid = (h > 2.6) & (h < 48)
    x, z, h = x[valid], z[valid], h[valid]
    # A local crown maximum supplies an independently observed anchor. Narrow
    # saplings use a smaller search window than mature canopy in closed stands.
    cell = 1.5
    shape = (math.ceil((south - north) / cell), math.ceil((east - west) / cell))
    rows, cols = ((z - north) / cell).astype(int), ((x - west) / cell).astype(int)
    canopy = np.zeros(shape, dtype="f4")
    np.maximum.at(canopy, (rows, cols), h)
    smooth = gaussian_filter(np.maximum(canopy, maximum_filter(canopy, 3) * 0.78), 0.95)
    tops = np.where(
        smooth < 11, smooth == maximum_filter(smooth, 5), smooth == maximum_filter(smooth, 9)
    )
    rr, cc = np.where(tops & (smooth > 4.6))
    blocked = np.zeros(shape, dtype=bool)
    seeds = []
    for index in np.argsort(-smooth[rr, cc], kind="stable"):
        row, col = rr[index], cc[index]
        if blocked[row, col]:
            continue
        seeds.append([west + (col + 0.5) * cell, north + (row + 0.5) * cell])
        size = max(3, round(smooth[row, col] * 0.22 / cell))
        blocked[max(0, row - size) : row + size + 1, max(0, col - size) : col + size + 1] = True
    seeds = np.asarray(seeds)
    within = (
        (seeds[:, 0] > west + 0.1)
        & (seeds[:, 0] < east - 0.1)
        & (seeds[:, 1] > north + 0.1)
        & (seeds[:, 1] < south - 0.1)
    )
    seeds = seeds[within & valid_sites(seeds, geo)]
    index = cKDTree(seeds)
    # Each inventory/crown association is one-to-one per source. Nearby inventory
    # candidates that could explain the same peak equally well are left unlabelled.
    claimed = {}
    for source in ("town", "garden", "class"):
        items = list(records(surveys[source], source, geo))
        if not items:
            continue
        distances, indices = index.query([(r.x, r.z) for r in items], k=2)
        choices = {}
        limit = {"town": 5.5, "garden": 3.5, "class": 3.5}[source]
        for rec, (d1, d2), (i, _) in zip(items, distances, indices):
            if d1 < limit and d2 > d1 + 1.5:
                choices.setdefault(i, []).append((d1, rec))
        for i, candidates in choices.items():
            candidates.sort(key=lambda v: v[0])
            if i not in claimed and (
                len(candidates) == 1 or candidates[1][0] - candidates[0][0] > 1.5
            ):
                claimed[i] = candidates[0][1]
    # Assign observed canopy samples to the nearest candidate only within a
    # bounded catchment. A small local stem need not inherit a distant crown.
    pts = np.c_[x, z]
    distance, cluster = index.query(pts, workers=2)
    order = np.argsort(cluster, kind="stable")
    ordered = cluster[order]
    start = np.searchsorted(ordered, np.arange(len(seeds) + 1))
    trees, verified, taxa = [], {}, []
    for i, seed in enumerate(seeds):
        ix = order[start[i] : start[i + 1]]
        ix = ix[distance[ix] <= 16]
        if len(ix) < 20:
            continue
        # Estimate tip and body from actual returns. High percentiles resist
        # single stray hits from the next tree in a mixed crown.
        inner = ix[distance[ix] < 3.5]
        if len(inner) < 6:
            continue
        height = float(np.percentile(h[inner], 96))
        body = ix[
            (h[ix] > 0.31 * height)
            & (h[ix] < 1.12 * height)
            & (distance[ix] < min(16, max(3.5, height * 0.78)))
        ]
        if height < 4 or len(body) < 15:
            continue
        origin = seed.copy()
        rec = claimed.get(i)
        if rec:
            if rec.source == "garden":
                too_tall = rec.height_class == "Medium 15-35'" and height > 13.0
                too_short = rec.height_class == "Large >35'" and height < 8.5
                if too_tall or too_short:
                    rec = None
            elif rec.source == "town":
                stem = np.array([rec.x, rec.z])
                if valid_sites(np.array([stem]), geo)[0]:
                    origin = stem
                else:
                    rec = None
        # Count occupied area rather than laser-return density for the crown
        # outline. Estimate its major and minor axes with robust projected spans.
        pix = np.unique(rows[body] * shape[1] + cols[body])
        cy, cx = np.divmod(pix, shape[1])
        cells = np.c_[west + (cx + 0.5) * cell, north + (cy + 0.5) * cell]
        if len(cells) < 5:
            continue
        center = cells.mean(0)
        _, axes = np.linalg.eigh(np.cov((cells - center).T))
        axis = axes[:, -1]
        across = axes[:, 0]

        offsets = cells - center
        a = projected_radius(offsets @ axis, cell)
        b = projected_radius(offsets @ across, cell)
        angle = math.degrees(math.atan2(-axis[1], axis[0])) % 180
        if b > a:
            a, b = b, a
            axis, across = across, axis
            angle = (angle + 90) % 180
        base = max(0.5, min(height * 0.64, float(np.percentile(h[body], 12)) * 0.72))
        norm = np.hypot(((pts[body] - center) @ axis) / a, ((pts[body] - center) @ across) / b)
        crown = norm[h[body] >= height * 0.83]
        middle = norm[h[body] < height * 0.83]
        taper = (
            float(
                np.clip(np.percentile(crown, 80) / max(0.3, np.percentile(middle, 85)), 0.2, 1.15)
            )
            if len(crown) > 4 and len(middle) > 4
            else 0.75
        )
        offset = np.clip(center - origin, -a, a)
        pos = [round(float(v), 1) for v in origin]
        row = [
            *pos,
            round(height, 1),
            round(a, 1),
            round(b, 1),
            round(angle),
            round(base, 1),
            round(taper, 2),
            *np.round(offset, 1).tolist(),
        ]
        if rec:
            if rec.taxon not in taxa:
                taxa.append(rec.taxon)
            verified[str(len(trees))] = [rec.source, rec.record_id, taxa.index(rec.taxon)]
        trees.append(row)
    return trees, verified, taxa


def main():
    global MODULE
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--cache", type=Path, required=True)
    parser.add_argument("--points", type=Path)
    parser.add_argument("--map", type=Path, default=MODULE)
    args = parser.parse_args()
    args.cache.mkdir(parents=True, exist_ok=True)
    MODULE = args.map
    _, geo = read_map()
    surveys = {
        "town": inventory(args.cache, "town", TOWN, "OBJECTID,Status,ScientificName"),
        "garden": inventory(
            args.cache, "garden", GARDEN, "OBJECTID,ACTIVE,PLANTTYPE,LOCACCURAT,HEIGHT,SPP_BOT"
        ),
        "class": inventory(args.cache, "class", CLASS, "ObjectID,scientific_name"),
    }
    points = (
        np.load(args.points, mmap_mode="r")
        if args.points
        else ept_points(args.cache, geo["bounds"])
    )
    trees, verified, taxa = fit_trees(geo, points, surveys)
    # Read again because independent data builders can update other fields.
    header, latest = read_map()
    latest.update(trees=trees, treeInventory=verified, treeTaxa=taxa)
    latest["sources"].update(townTrees=TOWN, gardenTrees=GARDEN, classTrees=CLASS)
    latest["attribution"] = (
        latest["attribution"].split(" Tree inventory:")[0]
        + " Tree inventory: Wellesley Park & Tree; taxonomic references: Wellesley College Botanic Gardens and Paulson Ecology of Place Initiative."
    )
    header = header.replace(
        "trees are [x,z,height,radius].",
        "see DATA-SOURCES.md for tree geometry and observation fields.",
    )
    output = MODULE.with_suffix(".tmp")
    output.write_text(
        header + EXPORT + json.dumps(latest, separators=(",", ":"), ensure_ascii=False) + ";\n"
    )
    output.replace(MODULE)
    from collections import Counter

    print(
        len(trees),
        "canopies;",
        Counter(v[0] for v in verified.values()),
        len(taxa),
        "distinct taxon labels",
    )


if __name__ == "__main__":
    main()
