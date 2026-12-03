"""Makes 720 px wide thumbnails for the Gallery grid (the lightbox opens the full file).
Run from the site folder:  python scripts/gallery-thumbs.py
Reads src/assets/images (copies of v2 files, never modified), writes src/assets/images/gallery/*.jpg and
src/_data/galleryDims.json (full-size width/height of each source, EXIF orientation applied).
Files that cannot be decoded (HEIC without a converted -web copy) are listed and skipped."""
import json, os
from PIL import Image, ImageOps
ROOT = os.path.join(os.path.dirname(__file__), "..", "src")
IMG = os.path.join(ROOT, "assets", "images")
OUT = os.path.join(IMG, "gallery")
os.makedirs(OUT, exist_ok=True)
names = ["project-%d" % i for i in range(1, 16)] + ["substrate-%d" % i for i in range(1, 9)] + ["cover-%d" % i for i in range(1, 9)] + ["drop-test-%d" % i for i in (1, 2, 3)] + ["team-fdr"]
dims, skipped = {}, []
for n in names:
    src = None
    for cand in (n + "-web.jpg", n + ".jpg"):
        p = os.path.join(IMG, cand)
        if os.path.exists(p):
            try:
                im = Image.open(p); im.load(); src = (cand, im); break
            except Exception:
                continue
    if not src:
        skipped.append(n); continue
    cand, im = src
    im = ImageOps.exif_transpose(im)
    if im.mode in ("RGBA", "LA", "P"):
        im = im.convert("RGBA"); bg = Image.new("RGBA", im.size, (255, 255, 255, 255)); bg.alpha_composite(im); im = bg
    im = im.convert("RGB")
    dims[n] = {"file": cand, "w": im.width, "h": im.height}
    t = im.copy(); t.thumbnail((720, 720 * 3))
    t.save(os.path.join(OUT, n + ".jpg"), "JPEG", quality=80, optimize=True)
json.dump({"dims": dims, "skipped": skipped}, open(os.path.join(ROOT, "_data", "galleryDims.json"), "w"), indent=1)
print("ok", len(dims), "skipped", skipped)
