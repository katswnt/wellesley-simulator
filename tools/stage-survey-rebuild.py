"""Stage a survey rebuild beside the map and measure what it would change.

python tools/stage-survey-rebuild.py --rebuilt /tmp/map-copy.js --unfixed /tmp/old/dist/map-data.js
Requires numpy, scipy and matplotlib. Distances and elevations are metres.

--rebuilt is a copy of dist/map-data.js after build-terrain.py, build-trees.py and
build-roofs.py have run on it with --map. --unfixed is a copy the builders from
before the north–south fix have rewritten; it tells apart the roofs today's tool
reproduces from the ones that reached the map another way.

Writes survey/rebuilt-layers.json and survey/terrain-2m.i16 and prints the figures
SURVEY-REBUILD.md reports. Nothing under dist/ is read for writing or changed.
"""

import argparse
import hashlib
import json
from importlib import import_module
from pathlib import Path

import numpy as np
from matplotlib.path import Path as Polygon
from matplotlib.tri import LinearTriInterpolator, Triangulation
from scipy.ndimage import gaussian_filter, map_coordinates
from scipy.spatial import cKDTree

survey = import_module("build-trees")
STRETCH = survey.EARTH * np.pi / 180 / survey.SOUTH - 1
BANDS = [(-510, -250), (-250, 0), (0, 300), (300, 600), (600, 900), (900, 1200)]


def read(path):
    return json.loads(path.read_text().split(survey.EXPORT, 1)[1].strip().removesuffix(";"))


def sample(grid, x, z):
    return map_coordinates(
        np.reshape(grid["heights"], (grid["rows"], grid["cols"])),
        [(np.atleast_1d(z) - grid["z"]) / grid["step"], (np.atleast_1d(x) - grid["x"]) / grid["step"]],
        order=1,
        mode="nearest",
    )


def roof_surface(mesh):
    v = np.array(mesh["v"]).reshape(-1, 3) / 10
    faces = np.array(mesh["t"]).reshape(-1, 3)
    return LinearTriInterpolator(Triangulation(v[:, 0], v[:, 2], faces), v[:, 1])


def inside(building, step=1.0):
    ring = np.array(building["poly"])
    lo, hi = ring.min(0), ring.max(0)
    xx, zz = np.meshgrid(np.arange(lo[0] + step / 2, hi[0], step), np.arange(lo[1] + step / 2, hi[1], step))
    points = np.c_[xx.ravel(), zz.ravel()]
    keep = Polygon(ring).contains_points(points)
    for hole in building.get("holes", []):
        keep &= ~Polygon(np.array(hole)).contains_points(points)
    return points[keep]


def roof_difference(a, b, points, south=0.0):
    """Median, 90th percentile and share over 0.5 m of |a(x, z) − b(x, z + south)|."""
    gap = np.ma.abs(a(points[:, 0], points[:, 1]) - b(points[:, 0], points[:, 1] + south)).compressed()
    if len(gap) < 6:
        return None
    return float(np.median(gap)), float(np.percentile(gap, 90)), float((gap > 0.5).mean())


def crowns(trees):
    rows = np.array(trees)
    return rows[:, :2] + rows[:, 8:10], rows[:, 2]


def compare_trees(label, before, after):
    (a, ha), (b, hb) = crowns(before), crowns(after)
    distance, index = cKDTree(b).query(a)
    near = distance < 3
    print(
        f"\ntrees, {label}: {len(a)} → {len(b)};",
        f"{(distance < 1).mean():.0%} of crowns have a counterpart within 1 m, {near.mean():.0%} within 3 m;",
        "height change among those, 10th/50th/90th percentile",
        np.round(np.percentile((hb[index] - ha)[near], [10, 50, 90]), 2),
    )
    for lo, hi in BANDS:
        band = near & (a[:, 1] >= lo) & (a[:, 1] < hi)
        if band.sum():
            print(
                f"   z {lo:5d}..{hi:5d}: {band.sum():4d} crowns, median move south",
                f"{np.median((b[index, 1] - a[:, 1])[band]):+.2f}, the fix predicts {-STRETCH * (lo + hi) / 2:+.2f}",
            )


def compare_roofs(published, unfixed, rebuilt):
    staged, moved, other = [], [], []
    unroofed = sum("roofSurvey" in b and "roofSurvey" not in p for p, b in zip(published["buildings"], rebuilt["buildings"]))
    for index, building in enumerate(published["buildings"]):
        now = building.get("roofSurvey")
        new = rebuilt["buildings"][index].get("roofSurvey")
        if not now:
            continue
        points = inside(building)
        z = float(np.array(building["poly"])[:, 1].mean())
        entry = dict(
            index=index,
            name=building["name"],
            poly=building["poly"],
            holes=building.get("holes", []),
            predictedShift=round(-STRETCH * z, 2),
        )
        old = unfixed and unfixed["buildings"][index].get("roofSurvey")
        if old and len(points) >= 6:
            same = now == old or (lambda d: d and d[0] < 0.03 and d[2] < 0.03)(
                roof_difference(roof_surface(now), roof_surface(old), points)
            )
            entry["route"] = "reproduced" if same else "other"
            if not same:
                other.append(index)
        if new and old and len(points) >= 6:
            fresh, stale = roof_surface(new), roof_surface(old)
            plain = roof_difference(fresh, stale, points)
            shifted = roof_difference(fresh, stale, points, STRETCH * z)
            if plain and shifted:
                moved.append((z, *plain, *shifted))
        if new:
            staged.append(dict(entry, roofSurvey=new))
    moved = np.array(moved)
    print(
        f"\nroofs: {sum('roofSurvey' in b for b in published['buildings'])} published,",
        f"{len(staged)} refitted, {unroofed} more the builder would add (not staged);",
        f"{len(other)} published roofs are not what today's builder produces" if unfixed else "",
    )
    if len(moved):
        print("   refit against the unfixed fit, share of roof area changing by more than 0.5 m")
        print("   (second figure: after sliding the unfixed surface by the predicted amount)")
        for lo, hi in BANDS:
            band = (moved[:, 0] >= lo) & (moved[:, 0] < hi)
            if band.sum():
                print(f"   z {lo:5d}..{hi:5d}: {band.sum():3d} roofs, {moved[band, 3].mean():.0%} → {moved[band, 6].mean():.0%}")
    return staged


def compare_terrain(published, rebuilt, hand_set):
    old, new = published["dem"], rebuilt["dem"]
    zz, xx = np.meshgrid(
        old["z"] + np.arange(old["rows"]) * old["step"], old["x"] + np.arange(old["cols"]) * old["step"], indexing="ij"
    )
    nodes = np.c_[xx.ravel(), zz.ravel()]
    land = np.ones(len(nodes), bool)
    for body in published["water"]:
        land &= ~Polygon(np.array(body["poly"])).contains_points(nodes)
    x, z, was = nodes[land, 0], nodes[land, 1], np.array(old["heights"])[land]
    gap = np.abs(sample(new, x, z) - was)
    print(
        f"\nterrain: {new['cols']} × {new['rows']} at {new['step']:g} m. At the {land.sum()} published nodes on land the",
        "ground changes by a median of %.2f m, 95th percentile %.2f m, most %.2f m" % (np.median(gap), np.percentile(gap, 95), gap.max()),
    )
    # Does the published grid sit where the survey does? Slide the rebuilt one under it.
    smooth = dict(new, heights=gaussian_filter(np.reshape(new["heights"], (new["rows"], new["cols"])), 4).ravel())
    edge = (x > old["x"] + 40) & (x < xx.max() - 40) & (z > old["z"] + 40) & (z < zz.max() - 40)
    slides = np.arange(-8, 8.01, 1)
    rms = np.array(
        [[np.std(sample(smooth, x[edge] + dx, z[edge] + dz) - was[edge]) for dx in slides] for dz in slides]
    )
    iz, ix = np.unravel_index(rms.argmin(), rms.shape)
    print(
        "   the published grid fits the survey best %+.0f m east and %+.0f m south of where it is drawn" % (slides[ix], slides[iz]),
        "(rms %.2f m there, %.2f m in place)" % (rms[iz, ix], rms[len(slides) // 2, len(slides) // 2]),
    )
    if hand_set:
        rows = [h for h in hand_set if h["x"] is not None]
        was = np.array([h["y"] - sample(old, h["x"], h["z"])[0] for h in rows])
        now = np.array([h["y"] - sample(new, h["x"], h["z"])[0] for h in rows])
        print(
            f"   {len(rows)} hand-set heights: median gap to the published grid {np.median(np.abs(was)):.2f} m, to the rebuilt",
            f"one {np.median(np.abs(now)):.2f} m; within 0.15 m: {(np.abs(was) < 0.15).sum()} then, {(np.abs(now) < 0.15).sum()} now;",
            f"more than 0.3 m under the rebuilt ground: {(now < -0.3).sum()}",
        )
        sites = {}
        for h, a, b in zip(rows, was, now):
            sites.setdefault(h["site"], []).append((a, b))
        print("   site | points | height minus published ground | height minus rebuilt ground (medians)")
        for site, pairs in sites.items():
            pairs = np.array(pairs)
            print(f"   {site} | {len(pairs)} | {np.median(pairs[:, 0]):+.2f} | {np.median(pairs[:, 1]):+.2f}")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--published", type=Path, default=survey.MODULE)
    parser.add_argument("--rebuilt", type=Path, required=True)
    parser.add_argument("--unfixed", type=Path)
    parser.add_argument("--out", type=Path, default=survey.ROOT / "survey")
    args = parser.parse_args()
    published, rebuilt = read(args.published), read(args.rebuilt)
    unfixed = args.unfixed and read(args.unfixed)
    if [b["poly"] for b in published["buildings"]] != [b["poly"] for b in rebuilt["buildings"]]:
        raise ValueError("The rebuilt copy was made from a different set of footprints")
    print(f"north–south stretch removed: {STRETCH:.4%}")
    if unfixed:
        compare_trees("published → unfixed builder today", published["trees"], unfixed["trees"])
        compare_trees("unfixed → rebuilt", unfixed["trees"], rebuilt["trees"])
    compare_trees("published → rebuilt", published["trees"], rebuilt["trees"])
    stems = np.array(rebuilt["trees"])
    # Only a town record moves the tree to its recorded stem. For the garden and class
    # inventories the row keeps the canopy peak, so its crown offset says nothing here.
    rows = [int(k) for k, v in rebuilt["treeInventory"].items() if v[0] == "town"]
    print(f"   {len(rows)} town records: crown centre minus recorded stem, median east and south", np.median(stems[rows][:, 8:10], 0))
    roofs = compare_roofs(published, unfixed, rebuilt)
    hand_set = args.out / "hand-set-heights.json"
    compare_terrain(published, rebuilt, json.loads(hand_set.read_text()) if hand_set.exists() else None)
    args.out.mkdir(exist_ok=True)
    dem = rebuilt["dem"]
    cells = np.rint(np.array(dem["heights"]) * 100).astype("<i2").tobytes()
    (args.out / "terrain-2m.i16").write_bytes(cells)
    layers = dict(
        note="Staged by tools/stage-survey-rebuild.py. Not loaded by the simulator; see SURVEY-REBUILD.md.",
        survey=survey.EPT + "/ept.json",
        publishedMap=hashlib.sha256(args.published.read_bytes()).hexdigest(),
        terrain=dict(
            {k: dem[k] for k in ("x", "z", "step", "cols", "rows")},
            file="terrain-2m.i16",
            encoding="int16 little-endian centimetres, row-major north to south",
            sha256=hashlib.sha256(cells).hexdigest(),
        ),
        trees=rebuilt["trees"],
        treeInventory=rebuilt["treeInventory"],
        treeTaxa=rebuilt["treeTaxa"],
        roofs=roofs,
    )
    (args.out / "rebuilt-layers.json").write_text(json.dumps(layers, separators=(",", ":"), ensure_ascii=False) + "\n")
    print(f"\nstaged {len(layers['trees'])} trees, {len(roofs)} roofs and a {dem['cols']} × {dem['rows']} grid in {args.out}")


if __name__ == "__main__":
    main()
