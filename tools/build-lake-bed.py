"""Build dist/lake-bed.js, a depth grid for Lake Waban, from the published 2012 depth map.

python tools/build-lake-bed.py /path/outside/the/repository/depth-map.pdf

The source is the colour-banded bathymetric map in the College news story of
21 December 2012 (https://www1.wellesley.edu/news/stories/node/32231): an
echo-sounder survey by a GEOS-304 class, more than 12,000 soundings, drawn in
1 m classes from 0 to 13 m with grey "unsurveyed" areas. The picture belongs to
the College. Keep it, and any raster made from it, out of the repository: this
tool refuses a source inside the repository and writes only the derived grid.

Needs numpy, scipy, matplotlib and Pillow. --debug DIR (outside the repository)
saves diagnostic pictures.
"""
import argparse
import base64
import hashlib
import io
import json
import math
import re
from pathlib import Path

import numpy as np
from matplotlib.path import Path as Polygon
from PIL import Image
from scipy import ndimage as ndi
from scipy import sparse
from scipy.optimize import least_squares
from scipy.sparse.linalg import splu
from scipy.spatial import cKDTree

ROOT = Path(__file__).resolve().parents[1]
STORY = 'https://www1.wellesley.edu/news/stories/node/32231'
CLASSES = 13          # legend rows 0-1 m … 12-13 m, then one "unsurveyed" row
FINE = 3.0            # metres: the grid the bed is solved on
STEP = 6.0            # metres: the grid that ships (every second solved cell)
COLLAR = 4            # solved cells kept beyond the shoreline
SLIVER = 15.0         # metres: mapped water this close to a sounded cell counts as surveyed
TENSION = 0.001
BANK = 0.6            # steepest bank allowed where a deep class is drawn against the shore
UNIT = 14             # stored byte = (depth + DRY) * UNIT; 255 = no survey
DRY = 4               # metres: dry ground is stored down to this far above the water


def outside_repository(path):
    path = path.resolve()
    if path == ROOT or ROOT in path.parents:
        raise SystemExit(f'{path} is inside the repository. Keep the source picture outside it.')
    return path


def read_picture(source):
    raw = source.read_bytes()
    if raw[:4] != b'%PDF':
        return np.asarray(Image.open(io.BytesIO(raw)).convert('RGB')).astype(int), raw
    # The map is the one JPEG stream in the saved story.
    streams = re.findall(rb'stream\r?\n(\xff\xd8.*?)\r?\nendstream', raw, re.S)
    if not streams:
        raise SystemExit('No JPEG picture found in the PDF.')
    picture = Image.open(io.BytesIO(max(streams, key=len))).convert('RGB')
    return np.asarray(picture).astype(int), raw


def read_legend(im):
    """Fourteen flat swatches in one column, top to bottom: 13 depth classes, then grey."""
    height, width, _ = im.shape
    best = []
    for x in range(width // 2, width - 2):
        column = im[:, x]
        flat = (np.abs(np.diff(column, axis=0)).max(1) <= 6) & (column[:-1].min(1) < 240)
        runs, start = [], None
        for y, ok in enumerate(np.r_[flat, False]):
            if ok and start is None:
                start = y
            elif not ok and start is not None:
                if y - start >= 8:
                    runs.append(np.median(column[start + 1:y], axis=0))
                start = None
        if len(runs) == CLASSES + 1:
            best.append(runs)
    if not best:
        raise SystemExit('The legend with 13 depth classes and an unsurveyed swatch was not found.')
    legend = np.median(np.array(best), axis=0)      # across the swatch, so its drawn border does not count
    grey = legend[-1]
    if grey.max() - grey.min() > 8:
        raise SystemExit('The last legend swatch is not grey.')
    light = legend[:CLASSES] @ [.299, .587, .114]
    if np.any(np.diff(light) >= 0):
        raise SystemExit('The depth swatches do not darken with depth as the legend should.')
    return legend


def lake_mask(im):
    ink = im.min(2) < 235
    labels, count = ndi.label(ink)
    sizes = ndi.sum(ink, labels, range(1, count + 1))
    return ndi.binary_fill_holes(labels == 1 + int(np.argmax(sizes))), labels, sizes


def classify(im, lake, legend):
    """Depth class per lake pixel: 0-12, 13 for grey. Outline and blended pixels take the nearest sure class."""
    distance = np.linalg.norm(im[:, :, None, :] - legend[None, None], axis=3)
    nearest = distance.argmin(2)
    spacing = min(np.linalg.norm(a - b) for i, a in enumerate(legend) for b in legend[:i])
    sure = lake & (distance.min(2) < spacing / 2)
    _, (iy, ix) = ndi.distance_transform_edt(~sure, return_indices=True)
    classes = nearest[iy, ix]
    # A 3 x 3 majority vote removes single-pixel compression noise on band edges.
    votes = np.stack([ndi.uniform_filter((classes == k).astype(float), 3) for k in range(CLASSES + 1)])
    classes = votes.argmax(0)
    classes[~lake] = -1
    return classes, sure.sum() / lake.sum()


def densify(poly, step):
    out = []
    for a, b in zip(poly, np.roll(poly, -1, 0)):
        n = max(1, int(np.hypot(*(b - a)) / step))
        out.append(a + (b - a) * (np.arange(n) / n)[:, None])
    return np.vstack(out)


def register(lake, shore):
    """Lay the drawn shoreline on the mapped one. Returns (sx, sy, rotation, tx, ty) and residuals.

    The published map is drawn in unprojected degrees, so east-west and north-south
    have different scales. A single-scale similarity is fitted too, for the record.
    """
    inside = ndi.distance_transform_edt(lake)
    ys, xs = np.where((inside > 1) & (inside <= 2))      # the centre of the drawn outline
    drawn = np.c_[xs, ys].astype(float)
    tree = cKDTree(shore)

    def place(p, points):
        sx, sy, turn, tx, ty = p
        c, s = math.cos(turn), math.sin(turn)
        return np.c_[sx * c * points[:, 0] - sy * s * points[:, 1] + tx,
                     sx * s * points[:, 0] + sy * c * points[:, 1] + ty]

    def residual(p):
        placed = place(p, drawn)
        return np.r_[tree.query(placed)[0], cKDTree(placed).query(shore[::3])[0]]

    def fit(single):
        widen = (lambda q: [q[0], q[0], *q[1:]]) if single else (lambda q: q)
        scale = 2.3
        start = [scale, 0, shore[:, 0].mean() - scale * xs.mean(), shore[:, 1].mean() - scale * ys.mean()]
        if not single:
            start = [scale, *start]
        steps = [.01] * (len(start) - 2) + [10, 10]
        solved = least_squares(lambda q: residual(widen(q)), start, loss='soft_l1', f_scale=8, x_scale=steps)
        p = widen(list(solved.x))
        both = residual(p)
        to_map = both[:len(drawn)]
        return p, {'median': float(np.median(both)), 'p90': float(np.percentile(both, 90)),
                   'rms': float(np.sqrt((both ** 2).mean())), 'drawn_to_map_median': float(np.median(to_map)),
                   'drawn_to_map_p90': float(np.percentile(to_map, 90))}

    similarity = fit(True)
    return fit(False), similarity, place


def scale_bar(im):
    """Metres per pixel from the bar's eight 62.5 m divisions, read along the row of tick marks."""
    dark = im.sum(2) < 240
    best = None
    for y in range(int(im.shape[0] * .8), im.shape[0]):
        xs = np.where(dark[y])[0]
        if len(xs) < 6:
            continue
        ticks = [run.mean() for run in np.split(xs, np.where(np.diff(xs) > 1)[0] + 1) if len(run) <= 2]
        gaps = np.diff(ticks)
        if len(ticks) >= 7 and gaps.std() < 1 and (best is None or len(ticks) > best[0]):
            best = (len(ticks), float(gaps.mean()))
    return None if best is None else 62.5 / best[1]


def north_arrow(labels, sizes, lake):
    """Degrees the arrow leans east of straight up, from its tip and the middle of its base."""
    below = np.where(lake.any(1))[0]
    middle = (below[0] + below[-1]) / 2
    for index in np.argsort(sizes)[::-1][:40]:
        ys, xs = np.where(labels == index + 1)
        tall, wide = np.ptp(ys) + 1, np.ptp(xs) + 1
        if lake[ys[0], xs[0]] or not (20 <= tall <= 60 and 10 <= wide <= 30 and tall > 1.3 * wide) or ys.mean() < middle:
            continue
        tip = xs[ys == ys.min()].mean()
        base = xs[ys >= ys.max() - 2]
        return math.degrees(math.atan2(tip - (base.min() + base.max()) / 2, tall))
    return None


def boathouse_marker(im, labels, sizes, lake):
    """Centre of the small solid black square drawn beside the lake."""
    for index in np.argsort(sizes)[::-1][:80]:
        ys, xs = np.where(labels == index + 1)
        tall, wide = np.ptp(ys) + 1, np.ptp(xs) + 1
        if lake[ys[0], xs[0]] or not (6 <= tall <= 12 and abs(tall - wide) <= 1) or len(ys) < .85 * tall * wide:
            continue
        if im[ys, xs].sum(1).mean() < 120:
            return float(xs.mean()), float(ys.mean())
    return None


def solve_bed(classes, wet, signed, debug=None):
    """A smooth surface through the band edges, zero on the shoreline and inside every cell's own band.

    Unknowns are the solved cells in and just outside the lake. The surface minimises
    curvature with a little tension. Each edge between two depth classes fixes the depth
    there, each crossing of the shoreline fixes zero, and a cell that leaves its 1 m class
    is pulled back to the class limit. Within a few metres of the shore the lower limit is
    a bank of slope BANK instead, so the bed can still reach zero.
    """
    rows, cols = classes.shape
    domain = ndi.binary_dilation(wet, iterations=COLLAR)
    index = -np.ones(domain.shape, int)
    index[domain] = np.arange(domain.sum())
    n = int(domain.sum())
    r, c, v, rhs = [], [], [], []

    def add(cells, weights, value, weight):
        row = len(rhs)
        for cell, w in zip(cells, weights):
            r.append(row); c.append(cell); v.append(w * weight)
        rhs.append(value * weight)

    iy, ix = np.where(domain)
    for y, x in zip(iy, ix):
        me = index[y, x]
        around = [(y - 1, x), (y + 1, x), (y, x - 1), (y, x + 1)]
        ok = [0 <= a < rows and 0 <= b < cols and domain[a, b] for a, b in around]
        if all(ok):
            add([me, *[index[a, b] for a, b in around]], [4, -1, -1, -1, -1], 0, 1)
        for (a, b), inside in zip(around[1::2], ok[1::2]):   # each neighbouring pair once
            if not inside:
                continue
            other = index[a, b]
            add([me, other], [1, -1], 0, math.sqrt(TENSION))
            if wet[y, x] != wet[a, b]:
                t = signed[y, x] / (signed[y, x] - signed[a, b])
                add([me, other], [1 - t, t], 0, 10)
            k, m = classes[y, x], classes[a, b]
            if wet[y, x] and wet[a, b] and k != m and 0 <= k < CLASSES and 0 <= m < CLASSES:
                add([me, other], [.5, .5], (min(k, m) + 1 + max(k, m)) / 2, 10)
    fixed = len(rhs)
    banded = wet & (classes >= 0) & (classes < CLASSES)
    # A sounded class drawn against the shore is a steep bank: let it climb to the waterline.
    low = np.where(banded, np.minimum(classes, BANK * np.maximum(signed, 0)), -np.inf)[domain]
    high = np.where(banded, classes + 1, np.inf)[domain]
    low = np.where(wet[domain] & ~banded[domain], 0, low)
    held = {}
    for attempt in range(4):
        rr, cc, vv, bb = list(r), list(c), list(v), list(rhs)
        for row, (cell, value) in enumerate(held.items()):
            rr.append(fixed + row); cc.append(cell); vv.append(10.0); bb.append(value * 10.0)
        A = sparse.csr_matrix((vv, (rr, cc)), shape=(len(bb), n))
        u = splu((A.T @ A).tocsc()).solve(A.T @ np.array(bb))
        under, over = u < low - .03, u > high + .03
        worst = max(float((low - u)[np.isfinite(low)].max()), float((u - high)[np.isfinite(high)].max()))
        if debug is not None:
            debug.append((attempt, int(under.sum() + over.sum()), worst))
        if not (under.any() or over.any()):
            break
        for cell in np.where(under)[0]:
            held[cell] = low[cell] + .02
        for cell in np.where(over)[0]:
            held[cell] = high[cell] - .02
    u = np.clip(u, low, high)
    bed = np.full(domain.shape, np.nan)
    bed[domain] = u
    return bed, domain


def encode(grid):
    """Rows as [first column, count] spans over one base64 string of bytes."""
    spans, data = [], bytearray()
    for row in grid:
        used = np.where(row != 0)[0]          # byte 0 is dry ground
        if len(used) == 0:
            spans.append([0, 0])
            continue
        spans.append([int(used[0]), int(used[-1] - used[0] + 1)])
        data.extend(row[used[0]:used[-1] + 1].tolist())
    return spans, base64.b64encode(bytes(data)).decode()


RUNTIME = r'''
const cells=Uint8Array.from(atob(data),c=>c.charCodeAt(0));
const starts=[];{let n=0;for(const [,count] of spans){starts.push(n);n+=count;}}
// Stored byte: below dry*unit is dry ground, 255 is water the survey did not cover.
function node(col,row){
  if(row<0||row>=spans.length)return 0;
  const [first,count]=spans[row];
  return col<first||col>=first+count?0:cells[starts[row]+col-first];
}
/** Depth of Lake Waban in metres below its surface at map point (x east, z south), or null where the 2012 survey has none. */
export function lakeDepth(x,z){
  const fx=(x-lakeBedGrid.x)/lakeBedGrid.step,fz=(z-lakeBedGrid.z)/lakeBedGrid.step;
  const ix=Math.floor(fx),iz=Math.floor(fz),u=fx-ix,v=fz-iz;
  let sum=0,weight=0,missing=0,wet=false;
  for(const [col,row,w] of [[ix,iz,(1-u)*(1-v)],[ix+1,iz,u*(1-v)],[ix,iz+1,(1-u)*v],[ix+1,iz+1,u*v]]){
    const b=node(col,row);
    if(b===255){missing+=w;continue;}
    if(b>=dry*unit)wet=true;
    sum+=w*(b/unit-dry);weight+=w;
  }
  if(!wet||missing>.5)return null;
  return Math.max(0,sum/weight);
}
'''


def main():
    parser = argparse.ArgumentParser(description=__doc__.split('\n')[0])
    parser.add_argument('source', type=Path, help='the saved news story (PDF) or its map picture, outside the repository')
    parser.add_argument('--map', type=Path, default=ROOT / 'dist/map-data.js')
    parser.add_argument('--output', type=Path, default=ROOT / 'dist/lake-bed.js')
    parser.add_argument('--debug', type=Path, help='a folder outside the repository for diagnostic pictures')
    args = parser.parse_args()
    source = outside_repository(args.source)
    debug = outside_repository(args.debug) if args.debug else None
    geo = json.loads(args.map.read_text().split('export const geo = ', 1)[1].strip().removesuffix(';'))
    lake_body = next(body for body in geo['water'] if body.get('name') == 'Lake Waban')
    poly = np.array(lake_body['poly'], float)
    boathouse = next((b for b in geo['buildings'] if b.get('name') == 'Boat House'), None)

    im, raw = read_picture(source)
    legend = read_legend(im)
    lake, labels, sizes = lake_mask(im)
    classes, sure = classify(im, lake, legend)
    shore = densify(poly, 2.0)
    (p, fit), (single, single_fit), place = register(lake, shore)
    sx, sy, turn, tx, ty = p
    report = {
        'picture': list(im.shape[1::-1]), 'sure_pixels': round(float(sure), 3),
        'east_west_m_per_px': round(sx, 4), 'north_south_m_per_px': round(sy, 4),
        'rotation_degrees': round(math.degrees(turn), 3),
        'shoreline_residual_m': {k: round(val, 2) for k, val in fit.items()},
        'single_scale_similarity': {'m_per_px': round(single[0], 4), 'rotation_degrees': round(math.degrees(single[2]), 2),
                                    **{k: round(val, 2) for k, val in single_fit.items()}},
    }
    bar = scale_bar(im)
    if bar:
        report['scale_bar_m_per_px'] = round(bar, 4)
        report['scale_bar_vs_north_south'] = round(bar / sy, 4)
    latitude = geo['origin'][1]
    report['east_west_stretch'] = round(sy / sx, 4)
    report['stretch_of_unprojected_degrees'] = round(1 / math.cos(math.radians(latitude)), 4)
    lean = north_arrow(labels, sizes, lake)
    if lean is not None:
        report['north_arrow_lean_degrees'] = round(lean, 2)
    marker = boathouse_marker(im, labels, sizes, lake)
    if marker and boathouse:
        at = place(p, np.array([marker]))[0]
        house = np.array(boathouse['poly'], float)
        gap = 0.0 if Polygon(house).contains_point(at) else float(cKDTree(densify(house, .5)).query(at)[0])
        report['boathouse_marker'] = {'map': [round(float(at[0]), 1), round(float(at[1]), 1)], 'metres_from_boat_house': round(gap, 1)}

    # Solve on a fine grid in map metres. Cell centres sit on multiples of FINE.
    x0 = math.floor((poly[:, 0].min() - 2 * STEP) / STEP) * STEP
    z0 = math.floor((poly[:, 1].min() - 2 * STEP) / STEP) * STEP
    cols = int(math.ceil((poly[:, 0].max() + 2 * STEP - x0) / STEP)) * 2 + 1
    rows = int(math.ceil((poly[:, 1].max() + 2 * STEP - z0) / STEP)) * 2 + 1
    gx, gz = np.meshgrid(x0 + np.arange(cols) * FINE, z0 + np.arange(rows) * FINE)
    points = np.c_[gx.ravel(), gz.ravel()]
    wet = Polygon(poly).contains_points(points).reshape(rows, cols)
    signed = cKDTree(densify(poly, .5)).query(points)[0].reshape(rows, cols) * np.where(wet, 1, -1)
    # Each map cell reads the picture through the inverse of the fitted placement.
    c, s = math.cos(turn), math.sin(turn)
    dx, dz = points[:, 0] - tx, points[:, 1] - ty
    px = np.rint((c * dx + s * dz) / sx).astype(int)
    py = np.rint((-s * dx + c * dz) / sy).astype(int)
    seen = (px >= 0) & (px < im.shape[1]) & (py >= 0) & (py < im.shape[0])
    drawn = -np.ones(len(points), int)
    drawn[seen] = classes[py[seen], px[seen]]
    drawn = drawn.reshape(rows, cols)
    drawn[~wet] = -1
    sounded = (drawn >= 0) & (drawn < CLASSES)
    near = ndi.distance_transform_edt(~sounded) * FINE <= SLIVER
    surveyed = wet & (sounded | ((drawn < 0) & near))
    log = []
    bed, domain = solve_bed(drawn, wet, signed, log)
    report['band_limit_passes'] = [{'pass': a, 'cells_outside_band': b, 'worst_m': round(w, 2)} for a, b, w in log]

    # Ship every second cell. Dry ground carries the solved value below zero so the
    # interpolated depth crosses zero on the shoreline.
    every = (slice(0, rows, 2), slice(0, cols, 2))
    out_bed, out_wet, out_surveyed, out_domain = bed[every], wet[every], surveyed[every], domain[every]
    stored = np.zeros(out_bed.shape, np.uint8)
    depth = np.where(out_domain, out_bed, -float(DRY))
    depth = np.where(out_wet, np.maximum(depth, 0), np.clip(depth, -DRY, -1 / UNIT))
    stored[:] = np.clip(np.rint((depth + DRY) * UNIT), 0, 254)
    stored[out_wet & ~out_surveyed] = 255
    spans, data = encode(stored)

    measured = out_wet & out_surveyed
    values = stored[measured] / UNIT - DRY
    fine = bed[surveyed]
    def basins(level):
        deep, count = ndi.label(np.where(surveyed, bed, 0) > level)
        found = sorted(((float(bed[deep == k].max()), int((deep == k).sum() * FINE * FINE),
                         [round(float(v)) for v in (gx[deep == k].mean(), gz[deep == k].mean())]) for k in range(1, count + 1)), reverse=True)
        return [{'deepest_m': round(d, 2), 'area_m2': a, 'centre': at} for d, a, at in found]
    report['grid'] = {'x': x0, 'z': z0, 'cols': stored.shape[1], 'rows': stored.shape[0], 'step': STEP}
    report['depth'] = {
        'surveyed_area_m2': int(surveyed.sum() * FINE * FINE), 'mapped_lake_area_m2': int(wet.sum() * FINE * FINE),
        'deepest_m': round(float(fine.max()), 2), 'mean_m': round(float(fine.mean()), 2),
        'mean_m_shipped_grid': round(float(values.mean()), 2),
        'volume_m3': int(fine.sum() * FINE * FINE),
        'basins_below_9_m': basins(9), 'basins_below_10_m': basins(10), 'basins_below_11_m': basins(11),
        'share_of_cells_in_class': [round(float(((drawn == k) & wet).sum() / sounded.sum()), 3) for k in range(CLASSES)],
    }
    edge = sounded & ndi.binary_dilation(wet & (drawn == CLASSES))
    if edge.any():
        report['depth']['at_unsurveyed_edge_m'] = {'median': round(float(np.median(bed[edge])), 2), 'max': round(float(bed[edge].max()), 2)}

    digest = hashlib.sha256(raw).hexdigest()
    text = (
        '// Lake Waban depth grid. Generated by tools/build-lake-bed.py; do not edit by hand.\n'
        '// Depths are read from the colour-banded depth map of the 2012 echo-sounder survey (GEOS-304\n'
        f'// Sedimentology, more than 12,000 soundings) in the Wellesley College news story of 21 December 2012: {STORY}\n'
        f'// Source file SHA-256 {digest}. No part of the picture is stored here.\n'
        f'// Shoreline fit: median {fit["median"]:.1f} m, 90% within {fit["p90"]:.1f} m. Depths are good to about half a metre.\n'
        f'// Each stored byte is (depth in metres + {DRY}) x {UNIT}. See DATA-SOURCES.md.\n'
        f'export const lakeBedGrid={json.dumps({"x": x0, "z": z0, "cols": int(stored.shape[1]), "rows": int(stored.shape[0]), "step": STEP}, separators=(",", ":"))};\n'
        f'const unit={UNIT},dry={DRY};\n'
        f'const spans={json.dumps(spans, separators=(",", ":"))};\n'
        f"const data='{data}';" + RUNTIME)
    args.output.write_text(text)
    report['output'] = {'file': str(args.output.relative_to(ROOT)) if ROOT in args.output.resolve().parents else str(args.output), 'bytes': len(text.encode())}
    print(json.dumps(report, indent=1))

    if debug:
        import matplotlib
        matplotlib.use('Agg')
        import matplotlib.pyplot as plt
        debug.mkdir(parents=True, exist_ok=True)
        extent = [x0 - FINE / 2, x0 + (cols - .5) * FINE, z0 + (rows - .5) * FINE, z0 - FINE / 2]
        fig, axes = plt.subplots(1, 2, figsize=(22, 12))
        shown = np.where(surveyed, bed, np.nan)
        for ax, field, title in [(axes[0], np.where(wet, drawn, np.nan).astype(float), 'depth class read from the map'), (axes[1], shown, 'solved depth, m')]:
            picture = ax.imshow(field, extent=extent, cmap='viridis_r', vmin=0, vmax=13)
            ax.plot(*np.vstack([poly, poly[:1]]).T, 'r-', lw=.6)
            ax.set_title(title); ax.set_aspect('equal'); fig.colorbar(picture, ax=ax, shrink=.7)
        axes[1].contour(gx, gz, shown, levels=range(1, 13), colors='k', linewidths=.4)
        fig.savefig(debug / 'lake-bed.png', dpi=70, bbox_inches='tight')
        fig, ax = plt.subplots(figsize=(14, 5))
        for z in (500, 560, 780):
            row = int(round((z - z0) / FINE))
            ax.plot(gx[row], -shown[row], label=f'z = {z} m')
            ax.step(gx[row], -np.where(sounded[row], drawn[row] + .5, np.nan), where='mid', lw=.5)
        ax.legend(); ax.grid(True); ax.set_xlabel('x east, m'); ax.set_ylabel('bed below surface, m')
        fig.savefig(debug / 'lake-sections.png', dpi=70, bbox_inches='tight')


if __name__ == '__main__':
    main()
