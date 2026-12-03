"""Measure how far the survey's roof returns sit from the mapped building outlines.

python tools/survey-outline-offsets.py --cache /tmp/wellesley-survey
Requires numpy, scipy, shapely and laspy[lazrs]. Distances are metres.

For each outline of at least 120 m², try the building-class returns moved back west
and north in 0.2 m steps and keep the move that puts the most of them inside. The
figure reported is where the returns sit: +1.2 m east means the survey's roof is
1.2 m east of the outline, and would have to move 1.2 m west to fit it. A frame
error shows as a figure that grows with distance from the origin; an offset between
two sources shows as the same figure everywhere. Reads the map, writes nothing.
"""

import argparse
from importlib import import_module
from pathlib import Path

import numpy as np
import shapely
from scipy.spatial import cKDTree
from shapely.geometry import Polygon

survey = import_module("build-trees")
SLIDES = np.arange(-3, 3.01, 0.2)
BANDS = [(-510, -250), (-250, 0), (0, 300), (300, 600), (600, 1250)]


def best_slide(outline, points):
    score = np.array(
        [
            [shapely.contains_xy(outline, points[:, 0] - dx, points[:, 1] - dz).sum() for dx in SLIDES]
            for dz in SLIDES
        ]
    )
    # The count is flat across the eave. Take the middle of the flat top.
    south, east = np.nonzero(score >= score.max() * 0.997)
    return SLIDES[east].mean(), SLIDES[south].mean(), score[len(SLIDES) // 2, len(SLIDES) // 2] / score.max()


def robust_slope(along, value):
    i, j = np.triu_indices(len(along), 1)
    apart = np.abs(along[i] - along[j]) > 150
    return np.median((value[i] - value[j])[apart] / (along[i] - along[j])[apart])


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--cache", type=Path, required=True)
    parser.add_argument("--map", type=Path, default=survey.MODULE)
    parser.add_argument("--points", type=Path, help="An existing 4×N array of building-class returns")
    args = parser.parse_args()
    survey.MODULE = args.map
    _, geo = survey.read_map()
    cloud = (
        np.load(args.points)
        if args.points
        else survey.ept_points(args.cache, geo["bounds"], max_depth=10, classification=6, omit_withheld=True)
    )
    xz = cloud[:2].T.astype("f8")
    near = cKDTree(xz)
    rows = []
    for building in geo["buildings"]:
        ring = np.array(building["poly"])
        outline = Polygon(ring, building.get("holes", []))
        if not outline.is_valid or outline.area < 120:
            continue
        lo, hi = ring.min(0), ring.max(0)
        points = xz[near.query_ball_point((lo + hi) / 2, np.linalg.norm(hi - lo) / 2 + 4)]
        points = points[shapely.contains_xy(outline.buffer(3.5), points[:, 0], points[:, 1])]
        if len(points) < 250:
            continue
        east, south, already = best_slide(outline, points)
        if max(abs(east), abs(south)) > 2.7:
            continue
        rows.append((*((lo + hi) / 2), east, south, already, building["height"], bool(building.get("structureId"))))
    x, z, east, south, already, height, state = np.array(rows).T
    state = state.astype(bool)
    print(
        f"{len(rows)} outlines: the returns sit {np.median(east):+.2f} m east and {np.median(south):+.2f} m south of them;",
        f"{np.median(already):.0%} of the best count is inside without any slide",
    )
    print(
        f"   trend of the south slide with z: {robust_slope(z, south):+.3%}; of the east slide with x: {robust_slope(x, east):+.3%};",
        f"correlation of the east slide with eave height: {np.corrcoef(height, east)[0, 1]:+.2f}",
    )
    for label, chosen in (("state roofprints", state), ("OpenStreetMap outlines", ~state)):
        print(f"   {label} ({chosen.sum()}): east {np.median(east[chosen]):+.2f}, south {np.median(south[chosen]):+.2f}")
    for lo, hi in BANDS:
        band = (z >= lo) & (z < hi)
        if band.sum():
            print(f"   z {lo:5d}..{hi:5d}: {band.sum():3d} outlines, returns sit {np.median(south[band]):+.2f} south")


if __name__ == "__main__":
    main()
