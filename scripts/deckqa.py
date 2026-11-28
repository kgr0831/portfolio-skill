"""QA material from the merged deck (one 1920x1080 page per slide).
usage: deckqa.py split <deck.pdf> <qa_dir>                    -> qa_dir/slides/slide_NN.png, qa_dir/text/slide_NN.txt
       deckqa.py zoom <deck.pdf> <qa_dir> <no> <x> <y> <w> <h> [scale=2]   -> qa_dir/zoom/...png
       deckqa.py contact <deck.pdf> <qa_dir> <first> <last>    -> qa_dir/zoom/contact_FF-LL.png
"""
import os
import sys

import fitz

sys.stdout.reconfigure(encoding="utf-8")
mode, deck, qa = sys.argv[1], sys.argv[2], sys.argv[3]
doc = fitz.open(deck)


def text_dump(page, no):
    out = []
    for b in page.get_text("dict")["blocks"]:
        if b.get("type") != 0:
            continue
        lines, size = [], 0
        for ln in b["lines"]:
            s = "".join(sp["text"] for sp in ln["spans"]).strip()
            if s:
                lines.append(s)
                size = max(size, max(sp["size"] for sp in ln["spans"]))
        if lines:
            out.append((b["bbox"][1], b["bbox"][0], size, " ".join(lines)))
    # hard-wrapped lines of one text node come out as separate blocks: same x and size, next line directly below
    out.sort(key=lambda t: (round(t[1]), t[0]))
    merged = []
    for y, x, size, s in out:
        p = merged[-1] if merged else None
        if p and abs(p[1] - x) < 2 and abs(p[2] - size) < 0.5 and 0 < y - p[4] <= size * 1.8:
            p[3] += " " + s
            p[4] = y
        else:
            merged.append([y, x, size, s, y])
    rows = sorted(((y, x, size, s) for y, x, size, s, _ in merged), key=lambda t: (round(t[0] / 6), t[1]))
    lines = [f"# slide {no:02d}"]
    lines += [f"[x{round(x):4d} y{round(y):4d} {round(size):3d}pt] {s}" for y, x, size, s in rows]
    for l in page.get_links():
        if l.get("uri"):
            r = fitz.Rect(l["from"])
            lines.append(f"[link x{round(r.x0)} y{round(r.y0)}] {l['uri']}")
    return "\n".join(lines) + "\n"


if mode == "split":
    for d in ("slides", "text"):
        os.makedirs(os.path.join(qa, d), exist_ok=True)
    for i, page in enumerate(doc, 1):
        page.get_pixmap(alpha=False).save(os.path.join(qa, "slides", f"slide_{i:02d}.png"))
        with open(os.path.join(qa, "text", f"slide_{i:02d}.txt"), "w", encoding="utf-8") as f:
            f.write(text_dump(page, i))
    print(len(doc), "slides ->", qa)
elif mode == "zoom":
    no, x, y, w, h = (int(float(v)) for v in sys.argv[4:9])
    scale = float(sys.argv[9]) if len(sys.argv) > 9 else 2.0
    os.makedirs(os.path.join(qa, "zoom"), exist_ok=True)
    out = os.path.join(qa, "zoom", f"slide_{no:02d}_{x}_{y}_{w}_{h}.png")
    doc[no - 1].get_pixmap(clip=fitz.Rect(x, y, min(x + w, 1920), min(y + h, 1080)), matrix=fitz.Matrix(scale, scale), alpha=False).save(out)
    print(os.path.normpath(out))
elif mode == "contact":
    first, last = int(sys.argv[4]), int(sys.argv[5])
    cols, tw, th, gap = 4, 480, 270, 12
    n = last - first + 1
    rows = (n + cols - 1) // cols
    sheet = fitz.open()
    pg = sheet.new_page(width=cols * (tw + gap) + gap, height=rows * (th + gap + 18) + gap)
    pg.draw_rect(pg.rect, color=None, fill=(0.6, 0.6, 0.6))
    for k in range(n):
        x, y = gap + (k % cols) * (tw + gap), gap + (k // cols) * (th + gap + 18)
        pix = doc[first + k - 1].get_pixmap(matrix=fitz.Matrix(tw / 1920, tw / 1920), alpha=False)
        pg.insert_image(fitz.Rect(x, y + 18, x + tw, y + 18 + th), pixmap=pix)
        pg.insert_text((x, y + 13), f"{first + k:02d}", fontsize=12, color=(0, 0, 0))
    os.makedirs(os.path.join(qa, "zoom"), exist_ok=True)
    out = os.path.join(qa, "zoom", f"contact_{first:02d}-{last:02d}.png")
    pg.get_pixmap(alpha=False).save(out)
    print(os.path.normpath(out))
