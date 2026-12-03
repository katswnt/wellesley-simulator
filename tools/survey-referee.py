"""Check where the 2021 survey sits against two sources that owe it nothing.

python tools/survey-referee.py --cache /tmp/wellesley-survey --rebuilt /tmp/map-copy.js
Requires numpy, scipy, shapely, pyproj and laspy[lazrs]. Distances are metres.

The first referee is the 2010 FEMA survey, a different flight by a different vendor,
read here through its own chain: UTM zone 19N to longitude and latitude with pyproj,
then the map's documented formula. Its returns are slid over the 2021 surface (roofs
from the building-class returns, ground from the rebuilt grid) to find where the two
agree best. The second is the Town of Wellesley's building outlines, drawn from the
Town's own aerial photography. They are asked for in NAD83, the survey's datum: asked
for in WGS84, the Town's server moves them 0.96 m north.

--rebuilt is a copy of the map after build-terrain.py has run on it. Reads the map
and writes only to --cache. The Town layer has no open licence: nothing from it is kept.
"""

import argparse
import json
from concurrent.futures import ThreadPoolExecutor
from importlib import import_module
from pathlib import Path
from urllib.parse import urlencode
from urllib.request import Request, urlopen

import numpy as np
import shapely
from scipy.ndimage import binary_dilation, map_coordinates
from scipy.spatial import cKDTree
from shapely.affinity import translate
from shapely.geometry import Polygon, shape

survey = import_module("build-trees")
outlines = import_module("survey-outline-offsets")
EARLIER = "https://noaa-nos-coastal-lidar-pds.s3.amazonaws.com/entwine/geoid18/2557"
TOWN = "https://services6.arcgis.com/f6G5SbcwuEVmR1CW/arcgis/rest/services/Open_Data_Layers/FeatureServer/12"
CELL = 0.5
SLIDES = np.arange(-3, 3.01, 0.25)


def fetch(folder, key, url):
    path = folder / key.replace("/", "_")
    if not path.exists():
        with urlopen(Request(url, headers={"User-Agent": "campus-survey-check"}), timeout=120) as response:
            data = response.read()
        part = path.with_name(path.name + ".part")
        part.write_bytes(data)
        part.replace(path)
    return path


def local_degrees(lon, lat):
    return (np.asarray(lon) - survey.ORIGIN[0]) * survey.EAST, (survey.ORIGIN[1] - np.asarray(lat)) * survey.SOUTH


def earlier_survey(folder, bounds):
    """Local x, z and elevation of the 2010 returns over the map, without its noise class."""
    import laspy
    from pyproj import Transformer

    # EPSG:3726 is the 2010 survey's NAD83 UTM zone 19N; 4759 is the same datum in degrees.
    degrees = Transformer.from_crs(3726, 4759, always_xy=True)
    utm = Transformer.from_crs(4759, 3726, always_xy=True)
    west, north, east, south = bounds
    corners = [
        utm.transform(survey.ORIGIN[0] + x / survey.EAST, survey.ORIGIN[1] - z / survey.SOUTH)
        for x in (west, east)
        for z in (north, south)
    ]
    (e0, n0), (e1, n1) = np.min(corners, 0), np.max(corners, 0)
    box = json.loads(fetch(folder, "ept.json", EARLIER + "/ept.json").read_text())["bounds"]

    def touches(key):
        depth, x, y, z = map(int, key.split("-"))
        side = (box[3] - box[0]) * 2.0**-depth
        x0, y0, z0 = box[0] + x * side, box[1] + y * side, box[2] + z * side
        return x0 < e1 and x0 + side > e0 and y0 < n1 and y0 + side > n0 and z0 < 130 and z0 + side > 25

    pending, tiles = ["0-0-0-0"], []
    while pending:
        key = pending.pop()
        index = json.loads(fetch(folder, f"ept-hierarchy/{key}.json", f"{EARLIER}/ept-hierarchy/{key}.json").read_text())
        for child, count in index.items():
            if not touches(child):
                continue
            if count == -1 and child != key:
                pending.append(child)
            elif count > 0:
                tiles.append(child)

    def read(tile):
        cloud = laspy.read(fetch(folder, f"ept-data/{tile}.laz", f"{EARLIER}/ept-data/{tile}.laz"))
        x, z = local_degrees(*degrees.transform(np.asarray(cloud.x), np.asarray(cloud.y)))
        h = np.asarray(cloud.z)
        keep = (x > west) & (x < east) & (z > north) & (z < south) & (cloud.classification != 7) & (h > 25) & (h < 130)
        return np.array([x[keep], z[keep], h[keep]])

    with ThreadPoolExecutor(8) as executor:
        return np.hstack(list(executor.map(read, tiles)))


def roof_raster(cloud, bounds):
    """Highest building-class return in each half-metre cell, with pinholes closed."""
    west, north, east, south = bounds
    shape_ = (int((south - north) / CELL) + 1, int((east - west) / CELL) + 1)
    roof = np.full(shape_, -np.inf, dtype="f4")
    np.maximum.at(roof, (((cloud[1] - north) / CELL).astype(int), ((cloud[0] - west) / CELL).astype(int)), cloud[2])
    for _ in range(2):
        pad = np.pad(roof, 1, constant_values=-np.inf)
        around = np.array([pad[1 + r : 1 + r + shape_[0], 1 + c : 1 + c + shape_[1]] for r in (-1, 0, 1) for c in (-1, 0, 1)])
        hole = ~np.isfinite(roof) & (np.isfinite(around).sum(0) >= 5)
        roof[hole] = around.max(0)[hole]
    return roof


def compare_surveys(folder, geo, ground, roofs):
    west, north, east, south = geo["bounds"]
    roof = roof_raster(roofs, geo["bounds"])
    covered = np.isfinite(roof)
    terrain = np.reshape(ground["heights"], (ground["rows"], ground["cols"]))

    def cell(x, z):
        return (
            np.clip(((z - north) / CELL).astype(int), 0, roof.shape[0] - 1),
            np.clip(((x - west) / CELL).astype(int), 0, roof.shape[1] - 1),
        )

    def surface(x, z):
        on_ground = map_coordinates(
            terrain, [(z - ground["z"]) / ground["step"], (x - ground["x"]) / ground["step"]], order=1, mode="nearest"
        )
        return np.where(covered[cell(x, z)], roof[cell(x, z)], on_ground)

    x, z, h = earlier_survey(folder, [west, north, east, south])
    near = binary_dilation(covered, iterations=10)[cell(x, z)]  # within 5 m of a 2021 roof
    x, z, h = x[near], z[near], h[near]
    h = h - np.median(h - surface(x, z))

    def sits(chosen):
        """How far east and south the 2010 returns sit of the 2021 surface."""
        cost = np.array(
            [
                [np.minimum(np.abs(h[chosen] - surface(x[chosen] - dx, z[chosen] - dz)), 2).mean() for dx in SLIDES]
                for dz in SLIDES
            ]
        )
        south_, east_ = np.unravel_index(cost.argmin(), cost.shape)

        def refine(axis, i):
            if not 0 < i < len(SLIDES) - 1:
                return SLIDES[i]
            a, b, c = (cost[south_, i + k] if axis else cost[i + k, east_] for k in (-1, 0, 1))
            return SLIDES[i] + (0.125 * (a - c) / (a - 2 * b + c) if a - 2 * b + c > 0 else 0)

        return refine(1, east_), refine(0, south_)

    print(f"{len(x)} returns of the 2010 survey lie within 5 m of a 2021 roof")
    print("   the 2010 survey sits %+.2f m east and %+.2f m south of the 2021 survey" % sits(np.ones(len(x), bool)))
    for label, chosen in (
        ("north-west", (x < 0) & (z < 300)),
        ("north-east", (x >= 0) & (z < 300)),
        ("south-west", (x < 0) & (z >= 300)),
        ("south-east", (x >= 0) & (z >= 300)),
    ):
        print("   %s quarter (%d returns): %+.2f east, %+.2f south" % (label, chosen.sum(), *sits(chosen)))


def town_outlines(folder):
    query = dict(
        where="1=1",
        geometry="-71.3185,42.2820,-71.2935,42.2985",
        geometryType="esriGeometryEnvelope",
        inSR=4326,
        spatialRel="esriSpatialRelIntersects",
        outFields="OBJECTID",
        outSR=4269,  # NAD83. Asked for in 4326, this server shifts the datum.
        f="geojson",
    )
    response = json.loads(fetch(folder, "town-buildings-nad83.json", TOWN + "/query?" + urlencode(query)).read_text())
    if response.get("exceededTransferLimit"):
        raise ValueError("The town outlines came back clipped")
    rings = []
    for feature in response["features"]:
        whole = shape(feature["geometry"])
        for part in whole.geoms if whole.geom_type == "MultiPolygon" else [whole]:
            ring = lambda r: np.c_[local_degrees(*np.array(r.coords).T[:2])]
            outline = Polygon(ring(part.exterior), [ring(r) for r in part.interiors])
            if outline.is_valid and outline.area >= 120:
                rings.append(outline)
    return rings


def compare_outlines(folder, geo, roofs):
    town = town_outlines(folder)
    xz = roofs[:2].T.astype("f8")
    near = cKDTree(xz)
    slides = []
    for outline in town:
        lo, hi = np.array(outline.bounds[:2]), np.array(outline.bounds[2:])
        points = xz[near.query_ball_point((lo + hi) / 2, np.linalg.norm(hi - lo) / 2 + 4)]
        points = points[shapely.contains_xy(outline.buffer(3.5), points[:, 0], points[:, 1])]
        if len(points) < 250:
            continue
        east, south, _ = outlines.best_slide(outline, points)
        if max(abs(east), abs(south)) <= 2.7:
            slides.append((east, south))
    slides = np.array(slides)
    print(
        f"{len(slides)} town outlines: the 2021 roof returns sit %+.2f m east and %+.2f m south of them (median)"
        % tuple(np.median(slides, 0))
    )
    index = shapely.STRtree(town)
    steps = outlines.SLIDES
    rows = []
    for building in geo["buildings"]:
        mapped = Polygon(building["poly"], building.get("holes", []))
        if not mapped.is_valid or mapped.area < 120:
            continue
        overlap, match = max(((mapped.intersection(town[i]).area, i) for i in index.query(mapped)), default=(0, None))
        if match is None or overlap / mapped.union(town[match]).area < 0.6:
            continue
        score = np.array([[mapped.intersection(translate(town[match], -dx, -dz)).area for dx in steps] for dz in steps])
        south, east = np.nonzero(score >= score.max() * 0.999)
        rows.append((steps[east].mean(), steps[south].mean(), bool(building.get("structureId"))))
    east, south, state = np.array(rows).T
    state = state.astype(bool)
    print(f"{len(rows)} mapped outlines matched to a town outline:")
    for label, chosen in (("all", state | ~state), ("state roofprints", state), ("OpenStreetMap outlines", ~state)):
        print(
            f"   {label} ({chosen.sum()}): the town outline sits {np.median(east[chosen]):+.2f} m east and"
            f" {np.median(south[chosen]):+.2f} m south of the mapped one"
        )


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--cache", type=Path, required=True)
    parser.add_argument("--rebuilt", type=Path, required=True)
    parser.add_argument("--map", type=Path, default=survey.MODULE)
    parser.add_argument("--points", type=Path, help="An existing 4×N array of building-class returns")
    args = parser.parse_args()
    survey.MODULE = args.map
    _, geo = survey.read_map()
    ground = json.loads(args.rebuilt.read_text().split(survey.EXPORT, 1)[1].strip().removesuffix(";"))["dem"]
    referee = args.cache / "referees"
    referee.mkdir(parents=True, exist_ok=True)
    roofs = (
        np.load(args.points)
        if args.points
        else survey.ept_points(args.cache, geo["bounds"], max_depth=99, classification=6, omit_withheld=True)
    )
    compare_surveys(referee, geo, ground, roofs)
    compare_outlines(referee, geo, roofs)


if __name__ == "__main__":
    main()
