"""Makes the pictures in img/ from Servier Medical Art (CC BY 4.0).

The list is IMAGES in js/data.js: name -> {src: the original PNG on smart.servier.com, title}.
Each picture is downloaded once, cropped to its drawing, fitted into 480x480 and saved
as img/<name>.webp with its transparency. Only missing pictures are made again.

Run:
    python tools/make_images.py           (--force to make all again)
Needs Pillow (python -m pip install pillow).
"""
import argparse
import io
import json
import os
import subprocess
import sys
import urllib.request

from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "img")
CACHE = os.path.join(os.environ.get("LOCALAPPDATA", ROOT), "wortkarten-medizin-servier")
SIZE = 480
DUMP = "process.stdout.write(JSON.stringify(require('./js/data.js').IMAGES))"


def fetch(url):
    """The original file, from the cache or the site."""
    if not url.startswith("https://smart.servier.com/"):
        raise ValueError("not a Servier Medical Art address: " + url)
    os.makedirs(CACHE, exist_ok=True)
    path = os.path.join(CACHE, url.rsplit("/", 1)[-1])
    if not os.path.exists(path):
        req = urllib.request.Request(url, headers={"User-Agent": "image-fetch/1.0"})
        with urllib.request.urlopen(req, timeout=60) as r:
            data = r.read()
        with open(path, "wb") as f:
            f.write(data)
    with open(path, "rb") as f:
        return f.read()


def make(data, out):
    im = Image.open(io.BytesIO(data))
    im.load()
    im = im.convert("RGBA")
    # crop to the drawing: what is not transparent and not white
    alpha = im.getchannel("A")
    box = alpha.point(lambda a: 255 if a > 8 else 0).getbbox()
    if box is None or box == (0, 0) + im.size:
        gray = im.convert("L").point(lambda v: 255 if v < 245 else 0)
        box = gray.getbbox() or (0, 0) + im.size
    im = im.crop(box)
    im.thumbnail((SIZE, SIZE), Image.LANCZOS)
    im.save(out, "WEBP", quality=82, method=6)
    return im.size


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--force", action="store_true")
    args = ap.parse_args()
    images = json.loads(subprocess.check_output(["node", "-e", DUMP], cwd=ROOT).decode("utf-8"))
    os.makedirs(OUT, exist_ok=True)
    made = 0
    for name, info in sorted(images.items()):
        out = os.path.join(OUT, name + ".webp")
        if os.path.exists(out) and not args.force:
            continue
        size = make(fetch(info["src"]), out)
        made += 1
        print(f"{name}: {size[0]}x{size[1]}, {os.path.getsize(out) // 1024} KB")
    # pictures no longer listed
    for f in os.listdir(OUT):
        if f.endswith(".webp") and f[:-5] not in images:
            os.remove(os.path.join(OUT, f))
            print("removed", f)
    total = sum(os.path.getsize(os.path.join(OUT, f)) for f in os.listdir(OUT))
    print(f"made {made}, pictures {len(os.listdir(OUT))}, {total / 1e6:.2f} MB")


if __name__ == "__main__":
    sys.exit(main())
