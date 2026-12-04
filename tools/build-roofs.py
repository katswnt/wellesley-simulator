"""Fit campus roof surfaces to the 2021 USGS 3DEP survey, clipped at mapped roof edges.

Run with --cache PATH, optionally --points FILE (the core's class-6 point cloud)
and --structures FILE (MassGIS GeoJSON). Distances and elevations are metres.
--map names the map module to read and rewrite, so a rebuild can be staged on a copy.
"""

import argparse
from concurrent.futures import ThreadPoolExecutor
from importlib import import_module
import json
import math
from pathlib import Path
from urllib.parse import urlencode

import numpy as np
from scipy.spatial import cKDTree, Delaunay
import shapely
from shapely.geometry import Polygon

survey = import_module("build-trees")
CORE = [-610, -380, 525, 420]
# Continuous, fully sampled portions of the eastern perimeter outside the
# original detailed survey. Selection never extrapolates across a data gap.
EAST_EXTENTS = [[150, -510, 700, 1200], [700, -510, 830, 520]]
STRUCTURES = "https://services1.arcgis.com/hGdibHYSPO59RG1h/arcgis/rest/services/Building_Structures/FeatureServer/0"
COURTYARDS = {
    "Tower Court / Claflin Hall / Severance Hall": "215775_893604",
    "Keohane Sports Center": "215526_893920",
}


def add_courtyards(geo, features, cloud_xy):
    """Register the two mapped courtyard outlines to the local roof returns."""
    scale_x = 111320 * math.cos(math.radians(geo["origin"][1]))
    by_id = {f["properties"]["STRUCT_ID"]: f for f in features}
    for building in geo["buildings"]:
        key = COURTYARDS.get(building["name"])
        if not key:
            continue
        rings = []
        for ring in by_id[key]["geometry"]["coordinates"]:
            ll = np.asarray(ring[:-1])
            rings.append(
                np.c_[
                    (ll[:, 0] - geo["origin"][0]) * scale_x,
                    (geo["origin"][1] - ll[:, 1]) * 111132,
                ]
            )
        outline = Polygon(rings[0], rings[1:])
        x0, z0, x1, z1 = outline.bounds
        xx, zz = np.meshgrid(
            np.arange(x0 - 5, x1 + 5, 0.8), np.arange(z0 - 5, z1 + 5, 0.8)
        )
        occupied = (
            cloud_xy.query(np.c_[xx.ravel(), zz.ravel()])[0].reshape(xx.shape) < 0.75
        )
        best = (-1, 0, 0)
        for dx in np.arange(-4, 4.1, 0.5):
            for dz in np.arange(-4, 4.1, 0.5):
                covered = shapely.contains_xy(outline, xx - dx, zz - dz)
                score = (covered & occupied).sum() / (covered | occupied).sum()
                if score > best[0]:
                    best = (score, dx, dz)
        _, dx, dz = best
        building["holes"] = [np.round(r + [dx, dz], 1).tolist() for r in rings[1:]]
        building["courtyardStructureId"] = key
        if building["name"] == "Keohane Sports Center":
            # The OSM facade clips one corner of the mapped court. The full
            # state roofprint also matches more of this building's returns.
            building["poly"] = np.round(rings[0] + [dx, dz], 1).tolist()
            building["structureId"] = key


def cells(points, step=0.75):
    # Upper returns in each horizontal sample cell reject walls below the roof.
    xy = np.floor(points[:, :2] / step).astype(np.int32)
    cell = (xy[:, 0].astype(np.int64) << 32) + (xy[:, 1].astype(np.int64) & 0xFFFFFFFF)
    order = np.lexsort((points[:, 1], points[:, 0], points[:, 2], cell))
    _, starts, counts = np.unique(cell[order], return_index=True, return_counts=True)
    return points[order[starts + np.floor((counts - 1) * 0.85).astype(int)]]


class RoofSurface:
    def __init__(self, points):
        self.points = cells(points)
        self.tree = cKDTree(self.points[:, :2])

    def heights(self, xy):
        # Local consensus planes preserve pitches, rejecting vertical facades,
        # roof-edge noise and small return clusters from equipment or foliage.
        n = min(32, len(self.points))
        distances, near = self.tree.query(xy, k=n)
        samples = self.points[near]
        delta = samples[:, :, :2] - xy[:, None, :]
        high = samples[:, :, 2]
        weights = 1 / (1 + (distances / 1.7) ** 2) ** 1.5
        ranks = np.argsort(high, axis=1)
        w = np.take_along_axis(weights, ranks, axis=1)
        median_rank = np.argmax(
            np.cumsum(w, axis=1) >= w.sum(axis=1, keepdims=True) * 0.62, axis=1
        )
        result = high[np.arange(len(xy)), ranks[np.arange(len(xy)), median_rank]].copy()
        best = np.zeros(len(xy))
        rng = np.random.default_rng(1945)
        for _ in range(52):
            a, b, c = rng.choice(min(n, 22), size=3, replace=False)
            ab = delta[:, b] - delta[:, a]
            ac = delta[:, c] - delta[:, a]
            h1 = high[:, b] - high[:, a]
            h2 = high[:, c] - high[:, a]
            det = ab[:, 0] * ac[:, 1] - ab[:, 1] * ac[:, 0]
            good = np.abs(det) > 0.12
            divisor = np.where(good, det, 1)
            sx = (h1 * ac[:, 1] - h2 * ab[:, 1]) / divisor
            sz = (h2 * ab[:, 0] - h1 * ac[:, 0]) / divisor
            good &= (sx * sx + sz * sz) < 3.4
            elev = high[:, a] - sx * delta[:, a, 0] - sz * delta[:, a, 1]
            err = high - (
                elev[:, None]
                + sx[:, None] * delta[:, :, 0]
                + sz[:, None] * delta[:, :, 1]
            )
            # Redescending support keeps adjacent roof levels distinct.
            support = weights * np.clip(1 - (err / 0.42) ** 2, 0, 1)
            score = support.sum(axis=1)
            keep = good & (score > best)
            best[keep] = score[keep]
            correction = (err * support).sum(axis=1) / np.maximum(score, 0.0001)
            result[keep] = (elev + correction)[keep]
        return result


def grid_points(shape, step):
    x0, z0, x1, z1 = shape.bounds
    x, z = np.meshgrid(
        np.arange(math.ceil(x0 / step) * step, x1, step),
        np.arange(math.ceil(z0 / step) * step, z1, step),
    )
    mask = shapely.contains_xy(shape, x, z)
    return np.c_[x[mask], z[mask]]


def densify(ring, step):
    result = []
    for a, b in zip(ring, np.roll(ring, -1, axis=0)):
        count = max(1, math.ceil(np.linalg.norm(b - a) / step))
        result.extend(a + t * (b - a) / count for t in range(count))
    return np.asarray(result)


def interpolate(tin, xy, heights):
    cells = tin.find_simplex(xy)
    trans = tin.transform[cells]
    bary = np.einsum("nij,nj->ni", trans[:, :2], xy - trans[:, 2])
    weights = np.c_[bary, 1 - bary.sum(axis=1)]
    return np.sum(heights[tin.simplices[cells]] * weights, axis=1)


def triangulate(shape, rings, interior, surface):
    # Include every boundary edge using Steiner points where an unconstrained
    # Delaunay edge cut across a concave wing or an inner courtyard.
    # Triangulate the actual published coordinate lattice. Rounding a completed
    # mesh can invert long thin facets on nearly collinear eave segments.
    rings = [np.round(r, 1) for r in rings]
    rings = [r[np.any(r != np.roll(r, 1, axis=0), axis=1)] for r in rings]
    interior = np.unique(np.round(interior, 1), axis=0)
    for _ in range(10):
        shape = Polygon(rings[0], rings[1:])
        inner = shape.buffer(-0.08)
        interior = interior[shapely.contains_xy(inner, *interior.T)]
        boundary = np.vstack(rings)
        xy = np.vstack([boundary, interior])
        tin = Delaunay(xy)
        edges = set()
        for a, b, c in tin.simplices:
            edges.update(
                ((min(a, b), max(a, b)), (min(b, c), max(b, c)), (min(c, a), max(c, a)))
            )
        updated = []
        start = 0
        for ring in rings:
            result = []
            for i, a in enumerate(ring):
                j = (i + 1) % len(ring)
                result.append(a)
                if (min(start + i, start + j), max(start + i, start + j)) not in edges:
                    mid = np.round((a + ring[j]) / 2, 1)
                    if np.array_equal(mid, a) or np.array_equal(mid, ring[j]):
                        raise ValueError("Boundary edge shorter than export precision")
                    result.append(mid)
            updated.append(np.asarray(result))
            start += len(ring)
        if all(len(a) == len(b) for a, b in zip(rings, updated)):
            break
        rings = updated
    else:
        raise ValueError("could not recover boundary constraints")
    centers = xy[tin.simplices].mean(axis=1)
    faces = tin.simplices[shapely.contains_xy(shape, *centers.T)]
    heights = surface.heights(xy)
    # At a mapped outline, a small XY offset can make most nearby classified
    # points vertical wall returns. Check for this against the inboard plane.
    start = 0
    for ring in rings:
        before = ring - np.roll(ring, 1, axis=0)
        after = np.roll(ring, -1, axis=0) - ring
        tangent = before / np.maximum(
            1e-8, np.linalg.norm(before, axis=1)[:, None]
        ) + after / np.maximum(1e-8, np.linalg.norm(after, axis=1)[:, None])
        normal = np.c_[-tangent[:, 1], tangent[:, 0]] / np.maximum(
            1e-8, np.linalg.norm(tangent, axis=1)[:, None]
        )
        left = shapely.contains_xy(shape, *(ring + 0.6 * normal).T)
        normal = np.where(left[:, None], normal, -normal)
        near, far = ring + normal * 1.25, ring + normal * 2.25
        valid = shapely.contains_xy(shape, *near.T) & shapely.contains_xy(shape, *far.T)
        h1, h2 = surface.heights(near), surface.heights(far)
        projected = h1 - np.clip((h2 - h1) * 1.25, -1.8, 1.8)
        actual = heights[start : start + len(ring)]
        # Tall real parapets, gables and turrets remain where observed.
        fix = valid & (actual < projected - 2.3)
        actual[fix] = projected[fix]
        start += len(ring)
    return xy, heights, faces, rings


def step_vertices(shape, xy, heights, surface):
    """Bracket measured discontinuities so stacked terraces keep steep sides."""
    faces = Delaunay(xy).simplices
    pairs = np.unique(
        np.sort(
            np.vstack([faces[:, [0, 1]], faces[:, [0, 2]], faces[:, [1, 2]]]), axis=1
        ),
        axis=0,
    )
    a, b = pairs.T
    rise = np.abs(heights[b] - heights[a])
    chosen = (rise > 2.6) & (rise > 1.35 * np.linalg.norm(xy[b] - xy[a], axis=1))
    a, b = a[chosen], b[chosen]
    if not len(a):
        return np.empty((0, 2))
    fractions = np.arange(9) / 8
    q = xy[a, None, :] + (xy[b] - xy[a])[:, None, :] * fractions[None, :, None]
    h = surface.heights(q.reshape(-1, 2)).reshape(-1, 9)
    change = np.abs(np.diff(h, axis=1))
    k = np.argmax(change, axis=1)
    row = np.arange(len(k))
    keep = change[row, k] > np.maximum(1.6, rise[chosen] * 0.47)
    extra = np.vstack([q[row[keep], k[keep]], q[row[keep], k[keep] + 1]])
    extra = extra[shapely.contains_xy(shape.buffer(-0.15), *extra.T)]
    if len(extra):
        extra = extra[cKDTree(xy).query(extra)[0] > 0.26]
    if not len(extra):
        return extra
    # Shared edges often find the same break. Keep one sample per 0.35m bin.
    _, indices = np.unique(
        np.round(extra / 0.35).astype(int), axis=0, return_index=True
    )
    return extra[indices]


def fit(building, points, detailed_check=False):
    rings = [np.array(r) for r in [building["poly"], *building.get("holes", [])]]
    # A few OSM ways have repeated adjacent survey nodes.
    rings = [r[np.any(r != np.roll(r, 1, axis=0), axis=1)] for r in rings]
    shape = Polygon(rings[0], rings[1:])
    if not shape.is_valid or shape.area < (22 if detailed_check else 70):
        return None
    # Keep near-edge observations. A mapped eave can be slightly displaced.
    expanded = shape.buffer(0.7)
    p = points[shapely.contains_xy(expanded, *points[:, :2].T)]
    if len(p) < (max(100, 3.5 * shape.area) if detailed_check else 70):
        return None
    if "Green Hall and Founders" in building["name"]:
        # The independent four-pinnacle tower model occupies this location.
        p = p[~((np.hypot(p[:, 0] - 16.6, p[:, 1] - 26) < 10) & (p[:, 2] > 68))]
    # Keep whole spatial cells out of training, including their upper returns.
    step = 1.0 if detailed_check else 1.5
    grid_id = np.floor(p[:, :2] / step).astype(int)
    bucket = grid_id[:, 0] * 31 + grid_id[:, 1] * 17
    held = bucket % 8 < 4 if detailed_check else bucket % 7 == 0
    train = p[~held]
    if len(train) < 65:
        return None
    surface = RoofSurface(train)
    targets = grid_points(shape, step)
    radius, coverage = (1.8, 0.85) if detailed_check else (3, 0.77)
    if len(targets) < 12 or np.mean(surface.tree.query(targets)[0] < radius) < coverage:
        return None
    target_h = surface.heights(targets)
    rings = [densify(r, 3.2) for r in rings]
    boundary = np.vstack(rings)
    edgetree = cKDTree(boundary)
    targets_good = edgetree.query(targets)[0] > 0.8
    candidates = targets[targets_good]
    target_h = target_h[targets_good]
    seeds = grid_points(shape, 5.4)
    interior = seeds[edgetree.query(seeds)[0] > 0.8]
    # Add well-separated vertices only where the measured surface departs
    # from its current faceted approximation.
    for radius, limit in [(3.5, 0.55), (2.6, 0.48), (1.75, 0.45)]:
        xy = np.vstack([boundary, interior])
        tin = Delaunay(xy)
        ys = surface.heights(xy)
        error = np.abs(target_h - interpolate(tin, candidates, ys))
        spacing = cKDTree(xy).query(candidates)[0]
        eligible = (error > limit) & (spacing > radius * 0.65)
        order = np.flatnonzero(eligible)
        if len(order) == 0:
            continue
        near = cKDTree(candidates).query_ball_point(candidates[order], radius)
        occupied = np.zeros(len(candidates), bool)
        take = []
        for k in np.argsort(-error[order], kind="stable"):
            ix = order[k]
            if not occupied[ix]:
                take.append(ix)
                occupied[near[k]] = True
        interior = np.vstack([interior, candidates[take]])
    xy = np.vstack([boundary, interior])
    extra = step_vertices(shape, xy, surface.heights(xy), surface)
    xy, ys, faces, rings = triangulate(
        shape, rings, np.vstack([interior, extra]), surface
    )
    verts = np.round(np.c_[xy[:, 0], ys, xy[:, 1]] * 10).astype(int)
    # Cross product in east/south must be negative to produce an upward normal.
    faces = faces[:, [0, 2, 1]]
    signed = (verts[faces[:, 1], 0] - verts[faces[:, 0], 0]) * (
        verts[faces[:, 2], 2] - verts[faces[:, 0], 2]
    ) - (verts[faces[:, 1], 2] - verts[faces[:, 0], 2]) * (
        verts[faces[:, 2], 0] - verts[faces[:, 0], 0]
    )
    faces = faces[signed < 0]
    edges = []
    start = 0
    for ring in rings:
        edges.append(list(range(start, start + len(ring))))
        start += len(ring)
    test = cells(p[held], step)
    test = (
        test[
            shapely.contains_xy(
                shape.buffer(-0.5 if detailed_check else -1), *test[:, :2].T
            )
        ]
        if len(test)
        else test
    )
    # Validation uses withheld cell returns and the published quantized vertices.
    result = dict(
        v=verts.ravel().tolist(),
        t=faces.ravel().tolist(),
        edges=edges,
        sourcePoints=len(p),
    )
    return result, test


def improves_profile(old, new):
    return (
        len(new) >= 3
        and np.median(new) <= 0.65
        and np.percentile(new, 90) <= 1.5
        and np.median(old) - np.median(new) >= 0.18
    )


def extend_roofs(geo, dense, coverage, full_density=False):
    """Use disjoint one-metre cells for fitting, screening and validation."""
    tree = cKDTree(dense[:, :2])
    added = []
    for index, b in enumerate(geo["buildings"]):
        if b.get("roofSurvey"):
            continue
        polygon = Polygon(b["poly"], b.get("holes", []))
        if not coverage.covers(polygon):
            continue
        x0, z0, x1, z1 = polygon.bounds
        center = [(x0 + x1) / 2, (z0 + z1) / 2]
        nearby = tree.query_ball_point(center, math.hypot(x1 - x0, z1 - z0) / 2 + 2)
        candidate = fit(b, dense[nearby], detailed_check=True)
        if candidate is None:
            continue
        mesh, test = candidate
        if len(test) < 6:
            continue
        cell = np.floor(test[:, :2]).astype(int)
        buckets = (31 * cell[:, 0] + 17 * cell[:, 1]) % 8
        screening = buckets < 2
        if min(screening.sum(), (~screening).sum()) < 3:
            continue
        old, new = errors(geo, b, mesh, test[screening])
        if not improves_profile(old, new):
            continue
        independent = test[~screening]
        if full_density:
            # Require the full-density result to improve twice, then
            # measure accuracy on a final set never consulted for thresholds.
            confirmation = test[buckets == 2]
            independent = test[buckets == 3]
            if min(len(confirmation), len(independent)) < 3:
                continue
            old, new = errors(geo, b, mesh, confirmation)
            if not improves_profile(old, new):
                continue
            mesh["fullDensity"] = True
        old, new = errors(geo, b, mesh, independent)
        if len(new) < 3:
            continue
        mesh["validationCells"] = len(new)
        b["roofSurvey"] = mesh
        added.append((index, independent, polygon.area < 70, old, new))
    for small in (False, True):
        rows = [r for r in added if r[2] == small]
        if rows:
            old = np.concatenate([r[3] for r in rows])
            new = np.concatenate([r[4] for r in rows])
            print(
                len(rows),
                "added roofs",
                ("under" if small else "at least"),
                "70 square metres;",
                len(new),
                "independent cells; old/new median, P90",
                np.round(
                    [
                        np.median(old),
                        np.median(new),
                        np.percentile(old, 90),
                        np.percentile(new, 90),
                    ],
                    2,
                ),
            )
    return [(index, test) for index, test, _, _, _ in added]


def full_density_roofs(geo, folder):
    """Read every EPT node intersecting a candidate, including all descendants."""
    import laspy

    boxes = [
        Polygon(b["poly"]).envelope.buffer(2)
        for b in geo["buildings"]
        if not b.get("roofSurvey")
    ]
    if not boxes:
        return []
    search = shapely.union_all(boxes)
    shapely.prepare(search)

    def source(key):
        return survey.cache_file(folder, key.replace("/", "_"), f"{survey.EPT}/{key}")

    bounds = json.loads(source("ept.json").read_text())["bounds"]
    span = bounds[3] - bounds[0]

    def intersects(node):
        depth, x, y, _ = map(int, node.split("-"))
        side = span / 2**depth
        x0, y0 = bounds[0] + x * side, bounds[1] + y * side
        west, south = survey.local_metres(x0, y0)
        east, north = survey.local_metres(x0 + side, y0 + side)
        return search.intersects(shapely.box(west, north, east, south))

    pending = ["0-0-0-0"]
    nodes = set()
    while pending:
        key = pending.pop()
        hierarchy = json.loads(source(f"ept-hierarchy/{key}.json").read_text())
        for child, count in hierarchy.items():
            if not intersects(child):
                continue
            if count == -1 and child != key:
                pending.append(child)
            elif count > 0:
                nodes.add(child)
    nodes = sorted(nodes, key=lambda key: tuple(map(int, key.split("-"))))

    def read(key):
        tile = laspy.read(source(f"ept-data/{key}.laz"))
        roof = (np.asarray(tile.classification) == 6) & ~np.asarray(
            tile.withheld, dtype=bool
        )
        x, z = survey.local_metres(np.asarray(tile.x)[roof], np.asarray(tile.y)[roof])
        h = np.asarray(tile.z)[roof]
        inside = shapely.contains_xy(search, x, z)
        return np.c_[x[inside], z[inside], h[inside]].astype("f4")

    with ThreadPoolExecutor(3) as pool:
        points = np.vstack(list(pool.map(read, nodes)))
    print(
        len(nodes),
        "complete EPT nodes,",
        len(points),
        "non-withheld building returns",
        flush=True,
    )
    return extend_roofs(geo, points, search, full_density=True)


def write_roofs(geo, original_polygons, path, selected=None):
    # Other offline builders may have refreshed independent layers while this
    # fit was running. Preserve their updates and merge only roof fields.
    header, latest = survey.read_map()
    if len(latest["buildings"]) != len(geo["buildings"]):
        raise ValueError("Building inventory changed during processing")
    for index, (before, after, original) in enumerate(
        zip(latest["buildings"], geo["buildings"], original_polygons, strict=True)
    ):
        if selected is not None and index not in selected:
            continue
        if before["poly"] != original:
            raise ValueError("Footprint changed during processing")
        before.pop("roofSurvey", None)
        if "roofSurvey" in after:
            before["roofSurvey"] = after["roofSurvey"]
        if after.get("courtyardStructureId"):
            before.update(
                holes=after["holes"], courtyardStructureId=after["courtyardStructureId"]
            )
        if after.get("structureId") in COURTYARDS.values():
            before.update(poly=after["poly"], structureId=after["structureId"])
    output = path.with_suffix(".roof.tmp")
    output.write_text(
        header
        + survey.EXPORT
        + json.dumps(latest, separators=(",", ":"), ensure_ascii=False)
        + ";\n"
    )
    output.replace(path)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--cache", type=Path, required=True)
    parser.add_argument("--points", type=Path)
    parser.add_argument("--background-points", type=Path)
    parser.add_argument(
        "--supplement-points",
        type=Path,
        help="Classified depth-11 cloud covering EAST_EXTENTS",
    )
    parser.add_argument("--structures", type=Path)
    parser.add_argument(
        "--full-density-only",
        action="store_true",
        help="Rebuild only the complete-coverage EPT additions",
    )
    parser.add_argument("--map", type=Path, default=survey.MODULE)
    parser.add_argument("--output", type=Path, help="Defaults to --map")
    args = parser.parse_args()
    args.cache.mkdir(parents=True, exist_ok=True)
    survey.MODULE = args.map
    args.output = args.output or args.map
    if args.full_density_only:
        _, geo = survey.read_map()
        original_polygons = [b["poly"] for b in geo["buildings"]]
        # Retain the earlier regional fits when rebuilding from a published map.
        selected = set()
        for index, b in enumerate(geo["buildings"]):
            if b.get("roofSurvey", {}).get("fullDensity"):
                del b["roofSurvey"]
                selected.add(index)
        checks = full_density_roofs(geo, args.cache)
        selected.update(index for index, _ in checks)
        write_roofs(geo, original_polygons, args.output, selected)
        if checks:
            evaluate(geo, checks)
        return
    cloud = (
        np.load(args.points)
        if args.points
        else survey.ept_points(args.cache, CORE, max_depth=11, classification=6)
    )
    core = cloud[:3, cloud[3] == 6].T
    _, initial = survey.read_map()
    background = (
        np.load(args.background_points, mmap_mode="r")
        if args.background_points
        else survey.ept_points(args.cache, initial["bounds"], classification=6)
    )
    out = (
        (background[0] < CORE[0])
        | (background[1] < CORE[1])
        | (background[0] > CORE[2])
        | (background[1] > CORE[3])
    )
    surrounding = background[:3, out & (background[3] == 6)].T
    p = np.vstack([core, surrounding])
    tree = cKDTree(p[:, :2])
    ids = ",".join("'" + key + "'" for key in COURTYARDS.values())
    query = urlencode(
        dict(
            f="geojson",
            where=f"STRUCT_ID IN ({ids})",
            outFields="STRUCT_ID",
            outSR=4269,  # NAD83, the layer's own datum. See degrees_frame in build-trees.py.
        )
    )
    features = json.loads(
        (
            args.structures
            or survey.cache_file(
                args.cache, "roof-courtyards.geojson", STRUCTURES + "/query?" + query
            )
        ).read_text()
    )["features"]
    header, geo = survey.read_map()
    original_polygons = [b["poly"] for b in geo["buildings"]]
    add_courtyards(geo, features, tree)
    count = ntris = 0
    comparison = []
    for i, b in enumerate(geo["buildings"]):
        b.pop("roofSurvey", None)
        ring = np.asarray(b["poly"])
        lo, hi = ring.min(0), ring.max(0)
        idx = np.asarray(
            tree.query_ball_point((lo + hi) / 2, np.linalg.norm(hi - lo) / 2 + 2),
            dtype=int,
        )
        if not len(idx):
            continue
        model = fit(b, p[idx])
        if model is None:
            continue
        b["roofSurvey"], test = model
        count += 1
        ntris += len(b["roofSurvey"]["t"]) // 3
        if len(test):
            comparison.append((i, test))
    if args.supplement_points:
        extra = np.load(args.supplement_points, mmap_mode="r")
        keep = np.zeros(extra.shape[1], dtype=bool)
        for x0, z0, x1, z1 in EAST_EXTENTS:
            keep |= (
                (extra[0] > x0) & (extra[0] < x1) & (extra[1] > z0) & (extra[1] < z1)
            )
        dense = extra[:3, keep & (extra[3] == 6)].T
    else:
        dense = np.vstack(
            [
                survey.ept_points(args.cache, box, max_depth=11, classification=6)[:3].T
                for box in EAST_EXTENTS
            ]
        )
    eastern_area = shapely.union_all([shapely.box(*box) for box in EAST_EXTENTS])
    extra_checks = extend_roofs(geo, dense, eastern_area)
    extra_checks.extend(full_density_roofs(geo, args.cache))
    for i, test in extra_checks:
        count += 1
        ntris += len(geo["buildings"][i]["roofSurvey"]["t"]) // 3
    comparison.extend(extra_checks)
    write_roofs(geo, original_polygons, args.output)
    print(
        count,
        "roof meshes;",
        ntris,
        "triangles;",
        len(core),
        "core returns;",
        len(surrounding),
        "surrounding building returns",
        flush=True,
    )
    evaluate(geo, comparison)


def errors(geo, b, mesh, test):
    from scipy.ndimage import map_coordinates

    d = geo["dem"]
    terrain = np.reshape(d["heights"], (d["rows"], d["cols"]))
    verts = np.array(mesh["v"]).reshape(-1, 3) / 10
    faces = np.array(mesh["t"]).reshape(-1, 3)
    xy = verts[:, [0, 2]]
    # Quantization can give a very small corner triangle zero area; an
    # explicit face test also handles small gaps at the quantized boundary.
    cent = xy[faces].mean(1)
    near = cKDTree(cent)
    tri = xy[faces]
    ab = tri[:, 1] - tri[:, 0]
    ac = tri[:, 2] - tri[:, 0]
    det = ab[:, 0] * ac[:, 1] - ab[:, 1] * ac[:, 0]
    k = min(24, len(faces))
    _, hits = near.query(test[:, :2], k=k)
    pp = test[:, None, :2] - tri[hits, 0]
    u = (pp[:, :, 0] * ac[hits, 1] - pp[:, :, 1] * ac[hits, 0]) / det[hits]
    v = (pp[:, :, 1] * ab[hits, 0] - pp[:, :, 0] * ab[hits, 1]) / det[hits]
    inside = (u >= -1e-5) & (v >= -1e-5) & (u + v <= 1.00001)
    mask = inside.any(1)
    rows = np.arange(len(test))[mask]
    cols = np.argmax(inside[mask], axis=1)
    fi = hits[rows, cols]
    u = u[rows, cols]
    v = v[rows, cols]
    new = (
        verts[faces[fi, 0], 1] * (1 - u - v)
        + verts[faces[fi, 1], 1] * u
        + verts[faces[fi, 2], 1] * v
    )
    q = test[mask]
    ring = np.array(b["poly"])
    ground = map_coordinates(
        terrain,
        [(ring[:, 1] - d["z"]) / d["step"], (ring[:, 0] - d["x"]) / d["step"]],
        order=1,
        mode="nearest",
    ).mean()
    modern = any(
        w in b["name"].lower()
        for w in [
            "science center",
            "davis museum",
            "jewett",
            "campus center",
            "sport",
            "global flora",
            "greenhouses",
            "physical plant",
            "services",
            "parking facility",
            "distribution",
        ]
    )
    outline = Polygon(b["poly"], b.get("holes", [])).boundary
    dist = shapely.distance(shapely.points(q[:, :2]), outline)
    old = ground + b["height"] + 0.06 + (0 if modern else np.minimum(6.2, dist * 0.79))
    for upper in b.get("volumes", []):
        over = shapely.contains_xy(Polygon(upper["poly"]), *q[:, :2].T)
        old = np.where(over, upper["roofY"], old)
    new_err = np.abs(new - q[:, 2])
    old_err = np.abs(old - q[:, 2])
    return old_err, new_err


def evaluate(geo, checks):
    all_new = []
    all_old = []
    for i, test in checks:
        b = geo["buildings"][i]
        old_err, new_err = errors(geo, b, b["roofSurvey"], test)
        if len(new_err):
            all_new.extend(new_err)
            all_old.extend(old_err)
            if i in (43, 46, 48, 49, 51, 56, 57, 65, 73, 75, 76):
                print(
                    i,
                    b["name"],
                    len(new_err),
                    "withheld cells; old/new median and P90 [m]",
                    np.round(
                        [
                            np.median(old_err),
                            np.median(new_err),
                            np.percentile(old_err, 90),
                            np.percentile(new_err, 90),
                        ],
                        2,
                    ),
                )
    print(
        len(all_new),
        "withheld cells; overall old/new median, P90",
        np.round(
            [
                np.median(all_old),
                np.median(all_new),
                np.percentile(all_old, 90),
                np.percentile(all_new, 90),
            ],
            2,
        ),
    )


if __name__ == "__main__":
    main()
