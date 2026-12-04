"""Build the campus height grid from the ground returns of the 2021 USGS survey.

python tools/build-terrain.py --cache /tmp/wellesley-survey --map /tmp/map-copy.js
Requires numpy, scipy, matplotlib and laspy[lazrs]. Distances and elevations are metres.

Each grid node takes the median of the ground and water returns nearest to it. Mapped
water with a measured level is set flat at that level. Nodes with no return (under
buildings and dense canopy) are interpolated from the measured nodes around the gap.
The grid keeps the published layout: absolute elevations, row-major north to south.

--map should name a copy; tools/apply-survey-rebuild.mjs puts a staged grid into the map.

survey/read-as-ground.json lists outlines where the survey classes a roof as ground. Nodes
inside them count as unmeasured. To apply an edited list to the staged grid without the
survey tiles: python tools/build-terrain.py --refill survey
"""

import argparse
import hashlib
import json
from importlib import import_module
from pathlib import Path

import numpy as np
from matplotlib.path import Path as Polygon
from scipy.interpolate import griddata
from scipy.ndimage import binary_dilation, map_coordinates

survey = import_module("build-trees")
GROUND, WATER = 2, 9
# Whole one-metre cells are kept out of the accuracy check's grid, so no
# withheld return has a neighbour from the same patch of ground in the fit.
WITHHELD_OF = 8
READ_AS_GROUND = Path(__file__).resolve().parent.parent / "survey" / "read-as-ground.json"


def node_medians(x, z, h, west, north, step, shape):
    """Median elevation of the returns nearest each node, and how many there were."""
    rows, cols = shape
    col = np.rint((x - west) / step).astype(np.int64)
    row = np.rint((z - north) / step).astype(np.int64)
    inside = (col >= 0) & (col < cols) & (row >= 0) & (row < rows)
    node, height = row[inside] * cols + col[inside], h[inside]
    order = np.lexsort((height, node))
    node, height = node[order], height[order]
    first = np.flatnonzero(np.r_[True, node[1:] != node[:-1]])
    count = np.diff(np.r_[first, len(node)])
    surface = np.full(rows * cols, np.nan)
    returns = np.zeros(rows * cols, dtype=np.int64)
    surface[node[first]] = (height[first + (count - 1) // 2] + height[first + count // 2]) / 2
    returns[node[first]] = count
    return surface.reshape(shape), returns.reshape(shape)


def level_water(geo, surface, west, north, step):
    """Set every node inside mapped water with a measured level to that level."""
    rows, cols = surface.shape
    flat = np.zeros(surface.shape, dtype=bool)
    for body in geo["water"]:
        if "surfaceElevation" not in body:
            continue
        ring = np.asarray(body["poly"])
        c0, r0 = np.maximum(np.floor((ring.min(0) - [west, north]) / step).astype(int), 0)
        c1, r1 = np.minimum(np.ceil((ring.max(0) - [west, north]) / step).astype(int), [cols - 1, rows - 1])
        if c1 < c0 or r1 < r0:
            continue
        cc, rr = np.meshgrid(np.arange(c0, c1 + 1), np.arange(r0, r1 + 1))
        nodes = np.c_[west + cc.ravel() * step, north + rr.ravel() * step]
        wet = Polygon(ring).contains_points(nodes)
        for island in body.get("holes", []):
            wet &= ~Polygon(np.asarray(island)).contains_points(nodes)
        surface[rr.ravel()[wet], cc.ravel()[wet]] = body["surfaceElevation"]
        flat[rr.ravel()[wet], cc.ravel()[wet]] = True
    return flat


def fill_gaps(surface):
    """Interpolate the nodes without a return from the measured nodes around each gap."""
    known = np.isfinite(surface)
    if known.all():
        return surface
    # Only the measured nodes on a gap's rim can influence a straight-line fill.
    rim = np.argwhere(known & binary_dilation(~known, np.ones((3, 3), bool)))
    missing = np.argwhere(~known)
    values = surface[rim[:, 0], rim[:, 1]]
    filled = griddata(rim, values, missing, method="linear")
    outside = np.isnan(filled)
    if outside.any():
        filled[outside] = griddata(rim, values, missing[outside], method="nearest")
    surface = surface.copy()
    surface[missing[:, 0], missing[:, 1]] = filled
    return surface


def read_as_ground(west, north, step, shape):
    """Nodes inside an outline where the survey's ground class is a roof."""
    rows, cols = np.mgrid[: shape[0], : shape[1]]
    nodes = np.column_stack([west + cols.ravel() * step, north + rows.ravel() * step])
    roofs = np.zeros(len(nodes), bool)
    for site in json.loads(READ_AS_GROUND.read_text())["sites"]:
        roofs |= Polygon(site["outline"]).contains_points(nodes)
    return roofs.reshape(shape)


def refill(staged):
    """Fill the listed outlines in a staged grid from the ground around them, in place."""
    layers = staged / "rebuilt-layers.json"
    text = layers.read_text()
    meta = json.loads(text)["terrain"]
    shape = (meta["rows"], meta["cols"])
    old = (staged / meta["file"]).read_bytes()
    assert hashlib.sha256(old).hexdigest() == meta["sha256"], "the staged grid does not match its recorded hash"
    surface = np.frombuffer(old, "<i2").reshape(shape) / 100
    roofs = read_as_ground(meta["x"], meta["z"], meta["step"], shape)
    filled = fill_gaps(np.where(roofs, np.nan, surface))
    cells = np.rint(filled * 100).astype("<i2").tobytes()
    (staged / meta["file"]).write_bytes(cells)
    layers.write_text(text.replace(meta["sha256"], hashlib.sha256(cells).hexdigest()))
    change = np.abs(filled - surface)[roofs]
    print(f"{int(roofs.sum())} nodes refilled; largest change {change.max():.2f} m, median {np.median(change):.2f} m")


def build(geo, cloud, step):
    west, north, east, south = geo["bounds"]
    shape = (round((south - north) / step) + 1, round((east - west) / step) + 1)
    x, z, h, _ = cloud
    surface, returns = node_medians(x, z, h, west, north, step, shape)
    flat = level_water(geo, surface, west, north, step)
    surface[read_as_ground(west, north, step, shape) & ~flat] = np.nan
    measured = np.isfinite(surface) & ~flat
    return fill_gaps(surface), measured, flat


def sample(grid, x, z):
    return map_coordinates(
        np.reshape(grid["heights"], (grid["rows"], grid["cols"])),
        [(z - grid["z"]) / grid["step"], (x - grid["x"]) / grid["step"]],
        order=1,
        mode="nearest",
    )


def as_grid(geo, surface, step):
    return dict(
        x=geo["bounds"][0],
        z=geo["bounds"][1],
        step=step,
        cols=surface.shape[1],
        rows=surface.shape[0],
        heights=np.round(surface, 2).ravel().tolist(),
    )


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--refill", type=Path, help="A folder holding a staged grid to correct in place")
    parser.add_argument("--cache", type=Path)
    parser.add_argument("--map", type=Path)
    parser.add_argument("--step", type=float, default=2)
    parser.add_argument(
        "--points",
        type=Path,
        help="An existing 4×N array of local x, z, elevation and class (ground and water)",
    )
    args = parser.parse_args()
    if args.refill:
        return refill(args.refill)
    if not (args.cache and args.map):
        parser.error("--cache and --map are required to build a grid")
    args.cache.mkdir(parents=True, exist_ok=True)
    survey.MODULE = args.map
    _, geo = survey.read_map()
    west, north, east, south = geo["bounds"]
    margin = args.step
    cloud = (
        np.load(args.points, mmap_mode="r")
        if args.points
        else survey.ept_points(
            args.cache,
            [west - margin, north - margin, east + margin, south + margin],
            max_depth=99,
            classification=(GROUND, WATER),
            omit_withheld=True,
        )
    )
    x, z, h, kind = cloud
    # The accuracy check: rebuild without one cell in eight, then compare the
    # withheld ground returns with that grid and with the published one.
    cell = np.floor(x).astype(np.int64) * 31 + np.floor(z).astype(np.int64) * 17
    held = cell % WITHHELD_OF == 0
    trial, _, flat = build(geo, cloud[:, ~held], args.step)
    check = held & (kind == GROUND) & (x > west) & (x < east) & (z > north) & (z < south)
    cx, cz, ch = x[check], z[check], h[check]
    on_land = ~flat[
        np.rint((cz - north) / args.step).astype(int), np.rint((cx - west) / args.step).astype(int)
    ]
    cx, cz, ch = cx[on_land], cz[on_land], ch[on_land]
    for name, grid in (
        ("published", geo["dem"]),
        ("rebuilt without them", as_grid(geo, trial, args.step)),
    ):
        error = np.abs(sample(grid, cx, cz) - ch)
        print(
            len(error),
            "withheld ground returns against the",
            name,
            "grid: median and 95th-percentile difference [m]",
            np.round(np.percentile(error, [50, 95]), 2),
        )
    surface, measured, flat = build(geo, cloud, args.step)
    dem = as_grid(geo, surface, args.step)
    print(
        f"{dem['cols']} × {dem['rows']} grid at {args.step:g} m from",
        int((kind == GROUND).sum()),
        "ground and",
        int((kind == WATER).sum()),
        "water returns;",
        int(measured.sum()),
        "nodes measured,",
        int(flat.sum()),
        "at a mapped water level,",
        int(surface.size - measured.sum() - flat.sum()),
        "interpolated",
    )
    # Read again because independent data builders can update other fields.
    header, latest = survey.read_map()
    latest["dem"] = dem
    latest["sources"]["terrain"] = survey.EPT + "/ept.json"
    output = args.map.with_suffix(".terrain.tmp")
    output.write_text(
        header
        + survey.EXPORT
        + json.dumps(latest, separators=(",", ":"), ensure_ascii=False)
        + ";\n"
    )
    output.replace(args.map)


if __name__ == "__main__":
    main()
