"""Pack the 81 named street-level simulator captures into the guide's image grid."""
import argparse
import json
from pathlib import Path
import subprocess
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("captures", type=Path, help="Directory of PNGs named for exterior-lookouts.js keys")
args = parser.parse_args()
ids = json.loads(subprocess.check_output([
    "node", "--input-type=module", "-e",
    "import {exteriorLookouts} from './dist/exterior-lookouts.js';console.log(JSON.stringify(Object.keys(exteriorLookouts)))"
], cwd=ROOT))
if len(ids) > 81:
    raise ValueError("Expand the 9-by-9 guide grid for the new exterior views")
width, height = 160, 96
sheet = Image.new("RGB", (9 * width, 9 * height))
for n, key in enumerate(ids):
    with Image.open(args.captures / (key + ".png")) as photo:
        sheet.paste(photo.resize((width, height), Image.Resampling.LANCZOS),
                    (width * (n % 9), height * (n // 9)))
sheet.save(ROOT / "dist/assets/facade-views.webp", quality=66, method=6)
