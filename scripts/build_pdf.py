"""Merge per-slide PDF exports into one deck and check the result, or split a deck back into NN.pdf.
usage: build_pdf.py <dir with NN.pdf> <out.pdf> [expected_page_count]
       build_pdf.py split <deck.pdf> <out_dir>     (e.g. from the published portfolio.pdf when the per-slide exports are gone)
Each NN.pdf is one Figma frame export (one 1920x1080 page, live text, link annotations).
"""
import glob
import os
import sys

import fitz

sys.stdout.reconfigure(encoding="utf-8")
if sys.argv[1] == "split":
    deck, out_dir = sys.argv[2], sys.argv[3]
    os.makedirs(out_dir, exist_ok=True)
    src = fitz.open(deck)
    for i in range(len(src)):
        one = fitz.open()
        one.insert_pdf(src, from_page=i, to_page=i)
        one.save(os.path.join(out_dir, f"{i + 1:02d}.pdf"))
    print(len(src), "pages ->", out_dir)
    sys.exit()
src_dir, out = sys.argv[1], sys.argv[2]
expected = int(sys.argv[3]) if len(sys.argv) > 3 else None

files = sorted(glob.glob(os.path.join(src_dir, "[0-9][0-9].pdf")))
if expected is not None:
    assert len(files) == expected, f"{len(files)} files, expected {expected}"
doc = fitz.open()
for f in files:
    s = fitz.open(f)
    assert len(s) == 1, f
    r = s[0].rect
    assert abs(r.width - 1920) < 1 and abs(r.height - 1080) < 1, (f, r)
    doc.insert_pdf(s)
doc.set_metadata({"title": os.environ.get("DECK_TITLE", "Portfolio"), "author": os.environ.get("DECK_AUTHOR", ""), "subject": os.environ.get("DECK_SUBJECT", "")})
doc.save(out, garbage=4, deflate=True)
doc.close()

# check what was written
d = fitz.open(out)
fonts, links, empty = set(), 0, []
for i, p in enumerate(d, 1):
    for f in p.get_fonts():
        fonts.add(f[3].split("+")[-1])
    links += sum(1 for l in p.get_links() if l.get("uri"))
    if not p.get_text().strip():
        empty.append(i)
print(f"{out}: {len(d)} pages, {os.path.getsize(out) / 1e6:.1f} MB, {links} links")
print("fonts:", sorted(fonts))
print("pages without text:", empty)
