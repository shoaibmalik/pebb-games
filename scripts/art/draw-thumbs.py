"""Draws the PLACEHOLDER thumbnails, games/<slug>/art/thumb.svg (800x600, 4:3).
Replace any SVG (or thumb.webp directly) with final art; `npm run thumbs` makes the webp."""
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
INK = "#2a2233"


def svg(body, defs=""):
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600" width="800" height="600"><defs>{defs}</defs>{body}</svg>'


def sky(id_, top, bottom):
    return f'<linearGradient id="{id_}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="{top}"/><stop offset="1" stop-color="{bottom}"/></linearGradient>'


def cloud(x, y, s=1, o=0.95):
    return (f'<g transform="translate({x} {y}) scale({s})" fill="#fff" opacity="{o}">'
            '<circle cx="0" cy="0" r="34"/><circle cx="38" cy="-14" r="44"/><circle cx="82" cy="2" r="32"/>'
            '<rect x="-20" y="0" width="122" height="34" rx="17"/></g>')


def sparkle(x, y, s=1, c="#fff"):
    return (f'<path transform="translate({x} {y}) scale({s})" fill="{c}" '
            'd="M0-22C3-6 6-3 22 0C6 3 3 6 0 22C-3 6-6 3-22 0C-6-3-3-6 0-22Z"/>')


def star(x, y, r=40, rot=0, c="#ffd23f"):
    import math
    pts = []
    for i in range(10):
        rr = r if i % 2 == 0 else r * 0.48
        a = math.radians(-90 + i * 36 + rot)
        pts.append(f"{x + rr * math.cos(a):.1f},{y + rr * math.sin(a):.1f}")
    return (f'<polygon points="{" ".join(pts)}" fill="{c}" stroke="{c}" stroke-width="{r*0.28:.0f}" stroke-linejoin="round"/>'
            f'<circle cx="{x - r*0.22:.0f}" cy="{y - r*0.18:.0f}" r="{r*0.12:.0f}" fill="#fff" opacity=".7"/>')


def bubble(x, y, r, c):
    return (f'<circle cx="{x}" cy="{y}" r="{r}" fill="{c}" opacity=".82"/>'
            f'<circle cx="{x}" cy="{y}" r="{r}" fill="none" stroke="#fff" stroke-width="5" opacity=".9"/>'
            f'<ellipse cx="{x - r*.36:.0f}" cy="{y - r*.38:.0f}" rx="{r*.2:.0f}" ry="{r*.13:.0f}" fill="#fff" opacity=".9" transform="rotate(-30 {x - r*.36:.0f} {y - r*.38:.0f})"/>'
            f'<circle cx="{x + r*.42:.0f}" cy="{y + r*.4:.0f}" r="{r*.07:.0f}" fill="#fff" opacity=".7"/>')


def pebble(x, y, s=1, c="#ff7a45", arms=(), happy=True):
    """The Pebble mascot: a rounded body, dot eyes, and stick arms. arms = list of (dx, dy) hand offsets."""
    out = [f'<g transform="translate({x} {y}) scale({s})">']
    for dx, dy in arms:
        sx = -34 if dx < 0 else 34
        out.append(f'<path d="M{sx} -8 Q{(sx+dx)/2:.0f} {dy*0.3:.0f} {dx} {dy}" stroke="{c}" stroke-width="16" stroke-linecap="round" fill="none"/>'
                   f'<circle cx="{dx}" cy="{dy}" r="13" fill="{c}"/>')
    out.append(f'<ellipse cx="0" cy="88" rx="58" ry="10" fill="{INK}" opacity=".12"/>'
               f'<path d="M-50 30C-58-30-30-70 4-70C42-70 62-34 54 26C50 66 22 84-4 84C-30 84-46 64-50 30Z" fill="{c}"/>'
               '<path d="M-30-40C-20-56 0-60 14-58" stroke="#fff" stroke-width="9" stroke-linecap="round" fill="none" opacity=".45"/>'
               f'<circle cx="-16" cy="-6" r="7" fill="{INK}"/><circle cx="18" cy="-6" r="7" fill="{INK}"/>'
               '<circle cx="-14" cy="-9" r="2.4" fill="#fff"/><circle cx="20" cy="-9" r="2.4" fill="#fff"/>'
               '<circle cx="-30" cy="12" r="8" fill="#ff5d8f" opacity=".35"/><circle cx="34" cy="12" r="8" fill="#ff5d8f" opacity=".35"/>')
    out.append(f'<path d="M-10 14Q2 {28 if happy else 18} 14 14" stroke="{INK}" stroke-width="5" stroke-linecap="round" fill="none"/>')
    out.append('</g>')
    return "".join(out)


def hills(c1, c2, y=500):
    return (f'<path d="M0 {y}C140 {y-50} 260 {y-46} 400 {y-10}S660 {y-60} 800 {y-24}V600H0Z" fill="{c1}"/>'
            f'<path d="M0 {y+40}C180 {y+10} 320 {y+20} 460 {y+44}S700 {y+20} 800 {y+36}V600H0Z" fill="{c2}"/>')


def basket(x, y, s=1):
    return (f'<g transform="translate({x} {y}) scale({s})">'
            '<ellipse cx="0" cy="70" rx="120" ry="14" fill="#2a2233" opacity=".14"/>'
            '<path d="M-70-40C-70-110 70-110 70-40" stroke="#a0612f" stroke-width="14" fill="none" stroke-linecap="round"/>'
            '<path d="M-118-30H118L96 56C92 66 84 70 74 70H-74C-84 70-92 66-96 56Z" fill="#c9803f"/>'
            '<path d="M-110 0H110M-102 30H102" stroke="#a0612f" stroke-width="8" stroke-linecap="round"/>'
            '<path d="M-60-30L-50 70M0-30V70M60-30L50 70" stroke="#a0612f" stroke-width="7" opacity=".6"/>'
            '<rect x="-126" y="-42" width="252" height="24" rx="12" fill="#dd9450"/></g>')


def apple(x, y, r=34, c="#ff4f5a", rot=0):
    return (f'<g transform="translate({x} {y}) rotate({rot})">'
            f'<path d="M0 {-r*.7:.0f}C{r*.9:.0f} {-r*1.2:.0f} {r*1.3:.0f} {-r*.1:.0f} {r*.8:.0f} {r*.7:.0f}C{r*.5:.0f} {r*1.1:.0f} {r*.15:.0f} {r*1:.0f} 0 {r*.85:.0f}C{-r*.15:.0f} {r*1:.0f} {-r*.5:.0f} {r*1.1:.0f} {-r*.8:.0f} {r*.7:.0f}C{-r*1.3:.0f} {-r*.1:.0f} {-r*.9:.0f} {-r*1.2:.0f} 0 {-r*.7:.0f}Z" fill="{c}"/>'
            f'<path d="M0 {-r*.7:.0f}Q2 {-r*1.1:.0f} {r*.12:.0f} {-r*1.25:.0f}" stroke="#6b3e1f" stroke-width="{r*.14:.0f}" stroke-linecap="round" fill="none"/>'
            f'<path d="M{r*.1:.0f} {-r*1.05:.0f}C{r*.4:.0f} {-r*1.4:.0f} {r*.85:.0f} {-r*1.2:.0f} {r*.8:.0f} {-r*1.05:.0f}C{r*.5:.0f} {-r*.9:.0f} {r*.25:.0f} {-r*.95:.0f} {r*.1:.0f} {-r*1.05:.0f}Z" fill="#4caf50"/>'
            f'<ellipse cx="{-r*.42:.0f}" cy="{-r*.2:.0f}" rx="{r*.16:.0f}" ry="{r*.28:.0f}" fill="#fff" opacity=".55" transform="rotate(20 {-r*.42:.0f} {-r*.2:.0f})"/></g>')


THUMBS = {}

THUMBS["bubble-pop"] = svg(
    '<rect width="800" height="600" fill="url(#s)"/>' + cloud(60, 110, .9) + cloud(560, 70, .7, .8)
    + hills("#9be27a", "#6cc551", 520)
    + bubble(560, 190, 82, "#3a86ff") + bubble(690, 330, 58, "#ff70c0") + bubble(380, 120, 52, "#ffc300")
    + bubble(250, 250, 44, "#38b000") + bubble(640, 500, 40, "#9d4edd")
    + '<g opacity=".95">' + "".join(sparkle(410 + dx, 300 + dy, s, "#fff") for dx, dy, s in [(0, 0, 1.3), (60, -40, .8), (-30, -70, .6), (70, 40, .55)]) + '</g>'
    + '<g fill="none" stroke="#ff5a5f" stroke-width="10" stroke-linecap="round">'
      '<path d="M440 270l22-22M470 312l30-4M402 252l-6-28"/></g>'
    + pebble(250, 450, 1.25, "#ff7a45", arms=[(110, -120), (-70, 30)]),
    sky("s", "#7cc8ff", "#e6f7ff"))

THUMBS["animal-wake-up"] = svg(
    '<rect width="800" height="600" fill="url(#s)"/>'
    + "".join(f'<circle cx="{x}" cy="{y}" r="{r}" fill="#fff" opacity=".85"/>' for x, y, r in
              [(80, 70, 3), (180, 140, 2), (260, 60, 4), (420, 110, 2), (520, 50, 3), (700, 90, 3), (620, 170, 2), (340, 190, 2), (740, 220, 3)])
    + '<circle cx="660" cy="110" r="52" fill="#ffe9a8"/><circle cx="684" cy="92" r="46" fill="#2c3a72"/>'
    + hills("#3c6b4a", "#2f5a3d", 500)
    # sleeping cow
    + '<g transform="translate(330 330)">'
      '<ellipse cx="0" cy="190" rx="190" ry="20" fill="#000" opacity=".2"/>'
      '<ellipse cx="-150" cy="-70" rx="56" ry="26" fill="#f3ece4" transform="rotate(-24 -150 -70)"/>'
      '<ellipse cx="150" cy="-70" rx="56" ry="26" fill="#f3ece4" transform="rotate(24 150 -70)"/>'
      '<path d="M-92-118Q-110-170-74-176M92-118Q110-170 74-176" stroke="#e8d7b0" stroke-width="22" stroke-linecap="round" fill="none"/>'
      '<path d="M-130-20C-140-130-60-160 0-160S140-130 130-20C124 70 80 150 0 150S-124 70-130-20Z" fill="#fbf7f1"/>'
      '<path d="M40-150C90-150 120-110 114-60C80-60 50-90 40-150Z" fill="#5a3c2e"/>'
      '<path d="M-120-40C-110-80-80-90-60-70C-70-40-90-20-120-40Z" fill="#5a3c2e"/>'
      '<path d="M-66-30Q-46-14-26-30M26-30Q46-14 66-30" stroke="#2a2233" stroke-width="8" stroke-linecap="round" fill="none"/>'
      '<ellipse cx="0" cy="70" rx="96" ry="66" fill="#ffb3c1"/>'
      '<ellipse cx="-34" cy="66" rx="14" ry="20" fill="#e07a91"/><ellipse cx="34" cy="66" rx="14" ry="20" fill="#e07a91"/>'
      '<ellipse cx="-30" cy="34" rx="22" ry="10" fill="#fff" opacity=".5"/></g>'
    + '<g fill="#ffe9a8" font-family="Arial Rounded MT Bold, Nunito, sans-serif" font-weight="900">'
      '<path d="M500 200h46l-46 52h46" stroke="#ffe9a8" stroke-width="12" stroke-linejoin="round" stroke-linecap="round" fill="none"/>'
      '<path d="M570 140h32l-32 36h32" stroke="#ffe9a8" stroke-width="9" stroke-linejoin="round" stroke-linecap="round" fill="none" opacity=".8"/>'
      '<path d="M624 96h22l-22 24h22" stroke="#ffe9a8" stroke-width="7" stroke-linejoin="round" stroke-linecap="round" fill="none" opacity=".6"/></g>'
    # sleeping chick
    + '<g transform="translate(640 470)"><ellipse cx="0" cy="44" rx="60" ry="9" fill="#000" opacity=".2"/>'
      '<path d="M-52 10C-52-34-20-52 6-52S56-30 52 10C48 40 24 48 0 48S-52 40-52 10Z" fill="#ffd23f"/>'
      '<path d="M-18-8Q-10 0-2-8M14-8Q22 0 30-8" stroke="#2a2233" stroke-width="5" stroke-linecap="round" fill="none"/>'
      '<path d="M2 4L16 8L2 14Z" fill="#ff9f1c"/><path d="M-50 0C-70-6-74 14-56 22Z" fill="#f4b81c"/></g>',
    sky("s", "#1c2550", "#3b4f8f"))

THUMBS["fruit-basket"] = svg(
    '<rect width="800" height="600" fill="url(#s)"/>' + cloud(90, 80, .7) + cloud(600, 120, .6, .85)
    + hills("#a6e07f", "#7cc95c", 510)
    + '<g stroke="#fff" stroke-width="8" stroke-linecap="round" opacity=".8"><path d="M430 60v50M430 140v20M250 140v40M620 210v40"/></g>'
    + apple(430, 230, 46)
    # banana
    + '<g transform="translate(250 270) rotate(-20)"><path d="M-70-10C-40 50 40 50 70-20C50 10-30 20-60-20Z" fill="#ffd23f"/>'
      '<path d="M-70-10C-74-20-72-28-64-30" stroke="#6b3e1f" stroke-width="8" stroke-linecap="round" fill="none"/>'
      '<path d="M-40 12C-10 30 20 30 46 10" stroke="#fff" stroke-width="6" stroke-linecap="round" fill="none" opacity=".5"/></g>'
    # orange
    + '<g transform="translate(620 300)"><circle r="44" fill="#ff9f1c"/><circle cx="-14" cy="-14" r="9" fill="#fff" opacity=".5"/>'
      '<path d="M0-44C6-60 22-64 30-58C22-48 10-44 0-44Z" fill="#4caf50"/></g>'
    + basket(430, 450, 1.05)
    + apple(400, 405, 26, rot=-12) + apple(456, 400, 24, "#ff6b6b", 14),
    sky("s", "#9fdcff", "#eaf8ff"))

THUMBS["airplane-ride"] = svg(
    '<rect width="800" height="600" fill="url(#s)"/>' + cloud(40, 440, 1.1) + cloud(580, 470, 1.3) + cloud(520, 90, .6, .8) + cloud(120, 140, .5, .7)
    + star(170, 270, 34, 8) + star(640, 230, 44, -10) + star(500, 90, 26, 20)
    + '<g stroke="#fff" stroke-width="10" stroke-linecap="round" opacity=".75" fill="none"><path d="M130 360H250M160 400H300M110 320H200"/></g>'
    + '<g transform="translate(410 320) rotate(-12)">'
      '<path d="M-40-10L-130-110C-140-120-130-130-118-126L40-30Z" fill="#e0394a"/>'
      '<path d="M-150-34C-150-60-120-70-60-70H120C170-70 200-44 200-14C200 14 170 34 120 34H-90C-130 34-150 10-150-34Z" fill="#ff5a5f"/>'
      '<path d="M-150-40L-196-120C-200-130-190-136-182-130L-110-62Z" fill="#e0394a"/>'
      '<path d="M-30 10L-120 120C-130 132-118 140-108 134L60 20Z" fill="#ff7a7e"/>'
      '<path d="M120-56C150-56 176-40 182-20H110Z" fill="#bfe9ff"/>'
      + "".join(f'<circle cx="{x}" cy="-28" r="13" fill="#bfe9ff"/>' for x in (-60, -20, 20, 60))
      + '<path d="M-100-54H140" stroke="#fff" stroke-width="8" stroke-linecap="round" opacity=".5"/>'
      '<circle cx="206" cy="-14" r="10" fill="#2a2233"/></g>'
    + sparkle(700, 340, 1.2) + sparkle(310, 200, .8),
    sky("s", "#47b7e6", "#d9f3ff"))

THUMBS["apple-picking"] = svg(
    '<rect width="800" height="600" fill="url(#s)"/>' + cloud(620, 60, .6, .85)
    + hills("#a6e07f", "#7cc95c", 520)
    + '<path d="M450 520C460 420 444 330 470 240H520C540 330 528 420 540 520Z" fill="#9b5b2c"/>'
    + '<path d="M480 340C460 300 430 290 400 300M520 330C540 290 570 280 600 290" stroke="#9b5b2c" stroke-width="18" stroke-linecap="round" fill="none"/>'
    + "".join(f'<circle cx="{x}" cy="{y}" r="{r}" fill="{c}"/>' for x, y, r, c in
              [(380, 230, 110, "#43a047"), (600, 220, 115, "#43a047"), (490, 140, 130, "#4caf50"), (470, 280, 100, "#4caf50"), (360, 150, 70, "#5cbf60"), (640, 130, 70, "#5cbf60")])
    + '<circle cx="450" cy="100" r="40" fill="#7ad37d" opacity=".6"/>'
    + apple(360, 220, 30) + apple(590, 170, 30, rot=10) + apple(500, 270, 28, rot=-8) + apple(660, 260, 28) + apple(430, 120, 26)
    + basket(640, 490, .75) + apple(620, 452, 20) + apple(660, 450, 20, "#ff6b6b")
    + pebble(220, 440, 1.25, "#7b5cff", arms=[(120, -190), (-80, 10)])
    + sparkle(345, 180, .7),
    sky("s", "#bfe7ff", "#f0faff"))

THUMBS["puddle-jumping"] = svg(
    '<rect width="800" height="600" fill="url(#s)"/>' + cloud(70, 90, .9, .9) + cloud(560, 60, 1, .9)
    + '<g stroke="#7fb4e6" stroke-width="7" stroke-linecap="round" opacity=".7">'
      + "".join(f'<path d="M{x} {y}l-10 26"/>' for x, y in [(100, 170), (190, 210), (300, 160), (640, 170), (720, 230), (560, 220), (400, 200)])
      + '</g>'
    + '<path d="M0 400C200 380 600 380 800 400V600H0Z" fill="#c49a6c"/><path d="M0 440C220 430 580 430 800 440V600H0Z" fill="#b08457"/>'
    + '<ellipse cx="400" cy="500" rx="300" ry="64" fill="#3a86ff"/><ellipse cx="400" cy="492" rx="270" ry="50" fill="#5aa0ff"/>'
    + '<ellipse cx="300" cy="480" rx="70" ry="12" fill="#fff" opacity=".45"/>'
    + "".join(f'<path d="M{x} {y}c-12 20-12 32 0 36c12-4 12-16 0-36Z" fill="#7fb8ff"/>' for x, y in [(200, 400), (600, 390), (260, 350), (550, 330), (150, 450), (650, 440)])
    # frog mid-jump
    + '<g transform="translate(400 300)">'
      '<path d="M-70 60C-110 90-130 120-120 140M70 60C110 90 130 120 120 140" stroke="#2e9e4a" stroke-width="26" stroke-linecap="round" fill="none"/>'
      '<path d="M-90 10C-90-60-50-90 0-90S90-60 90 10C90 60 50 90 0 90S-90 60-90 10Z" fill="#3cc35f"/>'
      '<circle cx="-46" cy="-80" r="34" fill="#3cc35f"/><circle cx="46" cy="-80" r="34" fill="#3cc35f"/>'
      '<circle cx="-46" cy="-82" r="22" fill="#fff"/><circle cx="46" cy="-82" r="22" fill="#fff"/>'
      '<circle cx="-42" cy="-80" r="11" fill="#2a2233"/><circle cx="50" cy="-80" r="11" fill="#2a2233"/>'
      '<path d="M-40-10Q0 30 40-10" stroke="#1d6b33" stroke-width="8" stroke-linecap="round" fill="none"/>'
      '<ellipse cx="0" cy="40" rx="50" ry="34" fill="#a8eab8"/>'
      '<circle cx="-60" cy="-6" r="10" fill="#ff8fab" opacity=".5"/><circle cx="60" cy="-6" r="10" fill="#ff8fab" opacity=".5"/>'
      '<path d="M-80-10C-120-40-140-70-130-100M80-10C120-40 140-70 130-100" stroke="#2e9e4a" stroke-width="18" stroke-linecap="round" fill="none"/></g>',
    sky("s", "#cfe6ff", "#f3f9ff"))

for slug, data in THUMBS.items():
    out = ROOT / "games" / slug / "art"
    out.mkdir(parents=True, exist_ok=True)
    (out / "thumb.svg").write_text(data, encoding="utf-8")
    print("drew", slug)
