"""OG image + touch icon for The Mirror Ball: our own ball, drawn tile by tile with the hub's geometry."""
import os, sys, math
from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageChops
H = os.path.dirname(os.path.abspath(__file__))
OUT = os.environ.get("MIRRORBALL_OUT", "/home/claude/mirrorball")
F = lambda n, s: ImageFont.truetype(f"{H}/ttf/{n}.ttf", int(s))
GEL = [(255, 241, 214), (255, 233, 194), (255, 184, 77), (255, 125, 155), (127, 227, 210)]
v = (.62, .42, -.66); m = math.sqrt(sum(q * q for q in v)); L = [q / m for q in v]
TILES = []
for i in range(25):
    a = math.pi / 25; la = -math.pi / 2 + (i + .5) * a; n = max(3, round(2 * math.pi * math.cos(la) / a))
    for j in range(n): TILES.append((la, i * 1.7 + j / n * 2 * math.pi, a / 2 * .9, math.pi / n * .9, (i * 7 + j * 5 + j // 4) % 5, (i * 37 + j * 61) % 100 / 100))
def room(W, Q, X, Y, R, Z, spot, turn=.62, dim=0):
    im = Image.new("RGB", (W, Q), (4, 25, 23)); g = Image.new("L", (W // 8, Q // 8), 0); ImageDraw.Draw(g).ellipse([(X - R * 2.6) / 8, (Y - R * 2.2) / 8, (X + R * 2.6) / 8, (Y + R * 2.2) / 8], fill=150)
    im.paste((15, 62, 55), (0, 0), g.filter(ImageFilter.GaussianBlur(R / 14)).resize((W, Q), Image.BICUBIC)); lay = Image.new("RGB", (W, Q)); d = ImageDraw.Draw(lay)
    for la, lo, h, w, k, q in TILES:
        lo += turn; n = (math.cos(la) * math.sin(lo), math.sin(la), math.cos(la) * math.cos(lo)); dot = sum(x * y for x, y in zip(L, n))
        if dot >= -.2: continue
        r = [L[i] - 2 * dot * n[i] for i in range(3)]
        if r[2] > -.16: continue
        px, py = X + r[0] / -r[2] * Z, Y + r[1] / -r[2] * Z; st = min(2.2, 1 / -r[2]); an = math.atan2(r[1], r[0]); f = min(1, .5 - dot * .8) * max(.35, 1 - (st - 1) * .3)
        if dim and px < dim: f *= .2 + .3 * max(0, (px - dim * .75) / (dim * .25))
        pts = [(px + spot * (st * math.cos(t - an) * math.cos(an) - math.sin(t - an) * math.sin(an)), py + spot * (st * math.cos(t - an) * math.sin(an) + math.sin(t - an) * math.cos(an))) for t in [z * math.pi / 18 for z in range(36)]]
        d.polygon(pts, fill=tuple(int(c * f) for c in GEL[k]))
    im = ImageChops.lighter(im, lay.filter(ImageFilter.GaussianBlur(spot * .14))); d = ImageDraw.Draw(im)
    d.line([X, 0, X, Y - R], fill=(143, 163, 159), width=max(2, int(R * .014))); d.rectangle([X - R * .08, Y - R * 1.09, X + R * .08, Y - R * .96], fill=(42, 59, 56)); d.ellipse([X - R, Y - R, X + R, Y + R], fill=(8, 16, 15)); best = (0, 0, 0)
    for la, lo, h, w, k, q in TILES:
        lo += turn; nz = math.cos(la) * math.cos(lo)
        if nz < .02: continue
        nx, ny = math.cos(la) * math.sin(lo), math.sin(la); u = (2 * nz * nx, 2 * nz * ny, 2 * nz * nz - 1); s = -sum(x * y for x, y in zip(u, L))
        b = .16 + .28 * max(0, -u[1]) + .12 * q + .2 * max(0, math.sin(u[0] * 5 + u[1] * 3 + q * 1.4)) ** 3; c = (150, 180, 176)
        if s > .9: b, c = 1, (255, 248, 232)
        elif s > .55: b, c = b + (s - .55) * 1.5, (226, 214, 196)
        elif u[1] > .35: b, c = b + .08, (190, 96, 122)
        b = min(1, b); best = max(best, (s, X + R * nx, Y + R * ny))
        d.polygon([(X + R * math.cos(A) * math.sin(O), Y + R * math.sin(A)) for A, O in ((la - h, lo - w), (la - h, lo + w), (la + h, lo + w), (la + h, lo - w))], fill=tuple(int(x * b) for x in c))
    s, x, y = best; q = R * .42; w = max(2, int(R * .014)); d.line([x - q, y, x + q, y], fill=(255, 246, 228), width=w); d.line([x, y - q, x, y + q], fill=(255, 246, 228), width=w)
    return im
S = 2; im = room(1200 * S, 630 * S, 868 * S, 318 * S, 200 * S, 330 * S, 19 * S, dim=600 * S); d = ImageDraw.Draw(im)
n_src = sys.argv[1] if len(sys.argv) > 1 else ""; mono = F("ibm-plex-mono-latin-600-normal", 22 * S); f = F("gravitas-one-latin-400-normal", 114 * S)
d.text((60 * S, 56 * S), "COLD.FYI DEEP DIVE NO. 36", font=mono, fill=(255, 142, 168))
for i, t in enumerate(("The", "Mirror", "Ball")): d.text((54 * S, (112 + i * 118) * S), t, font=f, fill=(230, 239, 236))
d.text((60 * S, 550 * S), "MIRRORBALL.COLD.FYI" + (f"  -  {n_src} SOURCES" if n_src else ""), font=mono, fill=(230, 239, 236))
im.resize((1200, 630), Image.LANCZOS).save(f"{OUT}/og.png")
room(720, 720, 360, 376, 250, 300, 34).resize((180, 180), Image.LANCZOS).save(f"{OUT}/apple-touch-icon.png"); print("og ok")
