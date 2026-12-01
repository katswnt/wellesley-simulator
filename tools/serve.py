"""Serve the editable campus modules for local development or a Sites preview."""
import argparse
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("--host", default="127.0.0.1")
parser.add_argument("--port", type=int, default=3000)
# ThreadingHTTPServer always fails if the requested port is in use.
parser.add_argument("--strictPort", action="store_true", help=argparse.SUPPRESS)
args = parser.parse_args()

directory = Path(__file__).resolve().parents[1] / "dist"
handler = partial(SimpleHTTPRequestHandler, directory=directory)
with ThreadingHTTPServer((args.host, args.port), handler) as server:
    print(f"Serving Wellesley Simulator on http://{args.host}:{args.port}", flush=True)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
