"""Render the Tower Court field-guide figure from the roof builder's 2021 class-6 returns."""

import argparse
from importlib import import_module
import io
from pathlib import Path

import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from matplotlib.colors import Normalize
import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
survey = import_module("build-trees")


def render(cache, points_path, destination):
    _, geo = survey.read_map()
    building = next(b for b in geo["buildings"] if b["name"].startswith("Tower Court /"))
    outline = np.array(building["poly"])
    west, north = outline.min(axis=0) - 4
    east, south = outline.max(axis=0) + 4
    if points_path:
        cloud = np.load(points_path, mmap_mode="r")
    else:
        cache.mkdir(parents=True, exist_ok=True)
        cloud = survey.ept_points(cache, [west, north, east, south], max_depth=11, classification=6)
    x, z, elevation, kind = cloud
    keep = (kind == 6) & (x >= west) & (x <= east) & (z >= north) & (z <= south)
    roof = building["roofSurvey"]
    vx, vy, vz = np.array(roof["v"]).reshape(-1, 3).T / 10
    faces = np.array(roof["t"]).reshape(-1, 3)

    paper = "#f7f5ed"
    ink = "#263733"
    colors = {"cmap": "viridis", "norm": Normalize(45, 70, clip=True)}
    fig, axes = plt.subplots(1, 2, figsize=(8, 4.25), facecolor=paper)
    fig.subplots_adjust(left=.025, right=.975, top=.88, bottom=.20, wspace=.045)
    for ax, title in zip(axes, ["USGS laser returns", "Simulator roof"]):
        ax.set(xlim=(west, east), ylim=(south, north), aspect="equal")
        ax.set_axis_off()
        ax.set_title(title, color=ink, fontsize=14, fontweight="medium", pad=4)
    # Each scatter point is one observed return. Display higher returns on top.
    order = np.argsort(elevation[keep])
    observed = axes[0].scatter(x[keep][order], z[keep][order], c=elevation[keep][order],
                               s=.45, linewidths=0, **colors)
    axes[1].tripcolor(vx, vz, faces, vy, shading="gouraud", **colors)
    bar = fig.colorbar(observed, cax=fig.add_axes([.23, .139, .54, .028]),
                       orientation="horizontal", ticks=[45, 50, 55, 60, 65, 70])
    bar.outline.set_visible(False)
    bar.set_ticklabels(["≤45", "50", "55", "60", "65", "≥70"])
    bar.ax.tick_params(colors=ink, labelsize=10, length=2)
    bar.set_label("Elevation in metres (NAVD88)", fontsize=11, color=ink)
    image = io.BytesIO()
    fig.savefig(image, format="png", dpi=125, facecolor=paper)
    plt.close(fig)
    image.seek(0)
    Image.open(image).convert("RGB").save(destination, format="WEBP", quality=84, method=6)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--cache", type=Path, default=Path("/tmp/wellesley-roofs"))
    parser.add_argument("--points", type=Path, help="Use build-roofs.py’s core return matrix in place of EPT tiles")
    parser.add_argument("--output", type=Path, default=ROOT / "dist/assets/tower-court-roof-survey.webp")
    args = parser.parse_args()
    render(args.cache, args.points, args.output)
