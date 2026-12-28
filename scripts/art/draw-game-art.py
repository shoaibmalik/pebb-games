"""Draws PLACEHOLDER in-game art (SVG) for the rebuilt games, in the same style as the
thumbnails. Replace any file in games/<slug>/art/ with final art of the same size and name."""
import importlib.util
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
spec = importlib.util.spec_from_file_location("thumbs", Path(__file__).with_name("draw-thumbs.py"))
T = importlib.util.module_from_spec(spec)
import sys
_argv = sys.argv
sys.argv = ["x"]
spec.loader.exec_module(T)  # reuses helpers (also redraws thumbnails, harmless)
sys.argv = _argv


def svg(w, h, body):
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" width="{w}" height="{h}">{body}</svg>'


def write(slug, name, data):
    d = ROOT / "games" / slug / "art"
    d.mkdir(parents=True, exist_ok=True)
    (d / name).write_text(data, encoding="utf-8")


BUBBLES = {"red": "#ff5a5f", "blue": "#3a86ff", "green": "#38b000", "yellow": "#ffc300", "pink": "#ff70c0", "purple": "#9d4edd"}

# ---- Bubble Pop ---------------------------------------------------------------
for name, c in BUBBLES.items():
    write("bubble-pop", f"bubble-{name}.svg", svg(220, 220,
        f'<circle cx="110" cy="110" r="100" fill="{c}" opacity=".78"/>'
        f'<circle cx="110" cy="110" r="100" fill="url(#g)" />'
        f'<defs><radialGradient id="g" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#fff" stop-opacity=".45"/><stop offset=".55" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#fff" stop-opacity=".25"/></radialGradient></defs>'
        '<circle cx="110" cy="110" r="100" fill="none" stroke="#fff" stroke-width="7" opacity=".95"/>'
        '<ellipse cx="72" cy="66" rx="22" ry="13" fill="#fff" opacity=".92" transform="rotate(-32 72 66)"/>'
        '<circle cx="152" cy="150" r="8" fill="#fff" opacity=".7"/>'))

PEB = "#ff7a45"
write("bubble-pop", "pebble-idle.svg", svg(260, 280, T.pebble(130, 150, 1.3, PEB, arms=[(-70, 40), (70, 40)])))
write("bubble-pop", "pebble-cheer.svg", svg(260, 280, T.pebble(130, 165, 1.3, PEB, arms=[(-80, -90), (80, -90)])))
write("bubble-pop", "cloud.svg", svg(240, 120, T.cloud(60, 70, 1.25, 1)))
write("bubble-pop", "hills.svg", svg(1600, 300,
    '<path d="M0 120C280 40 520 50 800 100S1320 20 1600 70V300H0Z" fill="#9be27a"/>'
    '<path d="M0 190C360 140 640 160 920 196S1400 150 1600 180V300H0Z" fill="#6cc551"/>'
    '<g fill="#fff" opacity=".9"><circle cx="220" cy="150" r="7"/><circle cx="236" cy="140" r="7"/><circle cx="1180" cy="120" r="7"/><circle cx="1196" cy="112" r="7"/></g>'
    '<g fill="#ffd23f"><circle cx="228" cy="146" r="5"/><circle cx="1188" cy="117" r="5"/></g>'))
write("bubble-pop", "sparkle.svg", svg(64, 64, T.sparkle(32, 32, 1.35, "#fff")))
write("bubble-pop", "dot.svg", svg(32, 32, '<circle cx="16" cy="16" r="14" fill="#fff"/>'))

# ---- Airplane Ride (2D bits; the 3D models are built in code) -------------------
write("airplane-ride", "star.svg", svg(128, 128, T.star(64, 66, 52, 0)))

INK = T.INK
HILLS = svg(1600, 300,
    '<path d="M0 120C280 40 520 50 800 100S1320 20 1600 70V300H0Z" fill="#9be27a"/>'
    '<path d="M0 190C360 140 640 160 920 196S1400 150 1600 180V300H0Z" fill="#6cc551"/>')
SHARED_BITS = {
    "cloud.svg": svg(240, 120, T.cloud(60, 70, 1.25, 1)),
    "sparkle.svg": svg(64, 64, T.sparkle(32, 32, 1.35, "#fff")),
    "dot.svg": svg(32, 32, '<circle cx="16" cy="16" r="14" fill="#fff"/>'),
}
BASKET = svg(260, 200, T.basket(130, 112, 1))


def eyes(y=118, dx=28, awake=True, r=9, c=INK, white=False):
    out = ""
    for x in (120 - dx, 120 + dx):
        if awake:
            if white:
                out += f'<circle cx="{x}" cy="{y}" r="{r*1.5:.0f}" fill="#fff"/>'
            out += (f'<circle cx="{x}" cy="{y}" r="{r}" fill="{c}"/>'
                    f'<circle cx="{x + r*.3:.1f}" cy="{y - r*.35:.1f}" r="{r*.34:.1f}" fill="#fff"/>')
        else:
            sc = "#fff" if white else c
            out += f'<path d="M{x - r*1.2:.0f} {y}Q{x} {y + r*1.2:.0f} {x + r*1.2:.0f} {y}" stroke="{sc}" stroke-width="{max(5, r*.6):.0f}" stroke-linecap="round" fill="none"/>'
    return out


def cheeks(y=142, dx=50):
    return f'<circle cx="{120-dx}" cy="{y}" r="11" fill="#ff8fab" opacity=".45"/><circle cx="{120+dx}" cy="{y}" r="11" fill="#ff8fab" opacity=".45"/>'


def smile(y=160, w=14, c=INK):
    return f'<path d="M{120-w} {y}Q120 {y+w*.9:.0f} {120+w} {y}" stroke="{c}" stroke-width="5" stroke-linecap="round" fill="none"/>'


def nose(y=150, c=INK, rx=12, ry=8):
    return f'<ellipse cx="120" cy="{y}" rx="{rx}" ry="{ry}" fill="{c}"/>'


def muzzle(c, y=158, rx=44, ry=30):
    return f'<ellipse cx="120" cy="{y}" rx="{rx}" ry="{ry}" fill="{c}"/>'


def beak(y=140, c="#ff9f1c", w=16, h=18):
    return f'<path d="M{120-w} {y}L120 {y+h}L{120+w} {y}Q120 {y-6} {120-w} {y}Z" fill="{c}"/>'


def head(c, rx=78, ry=72, cy=128):
    return f'<ellipse cx="120" cy="{cy}" rx="{rx}" ry="{ry}" fill="{c}"/>'


def pair(fn):
    return fn(-1) + fn(1)


def whiskers(y=152, c=INK):
    return (f'<g stroke="{c}" stroke-width="3" stroke-linecap="round" opacity=".55">'
            f'<path d="M80 {y}H40M80 {y+10}L44 {y+20}M160 {y}H200M160 {y+10}L196 {y+20}"/></g>')


def ear(cx, cy, rx, ry, c, rot=0, inner=None):
    s = f'<ellipse cx="{cx}" cy="{cy}" rx="{rx}" ry="{ry}" fill="{c}" transform="rotate({rot} {cx} {cy})"/>'
    if inner:
        s += f'<ellipse cx="{cx}" cy="{cy}" rx="{rx*.55:.0f}" ry="{ry*.6:.0f}" fill="{inner}" transform="rotate({rot} {cx} {cy})"/>'
    return s


def tri_ear(side, c, inner, base_y=80, tip=(56, 20)):
    x0 = 120 + side * 30
    x1 = 120 + side * 74
    tx, ty = 120 + side * tip[0], tip[1]
    s = f'<path d="M{x0} {base_y}L{tx} {ty}L{x1} {base_y + 26}Z" fill="{c}" stroke="{c}" stroke-width="10" stroke-linejoin="round"/>'
    ix0, ix1 = 120 + side * 40, 120 + side * 66
    s += f'<path d="M{ix0} {base_y + 2}L{120 + side*(tip[0]-2)} {ty + 18}L{ix1} {base_y + 20}Z" fill="{inner}"/>'
    return s


def animal(k, awake):
    e = lambda **kw: eyes(awake=awake, **kw)
    if k == "cow":
        return (pair(lambda s: f'<path d="M{120+s*44} 70Q{120+s*70} 40 {120+s*60} 22" stroke="#efe3c2" stroke-width="16" stroke-linecap="round" fill="none"/>')
                + ear(42, 98, 30, 14, "#f3ece4", -20, "#ffb3c1") + ear(198, 98, 30, 14, "#f3ece4", 20, "#ffb3c1")
                + head("#fbf7f1", 72, 74) + '<path d="M150 62C186 66 196 100 186 128C162 124 146 100 150 62Z" fill="#5a3c2e"/>'
                + e(y=112) + muzzle("#ffb3c1", 166, 50, 32)
                + '<ellipse cx="102" cy="166" rx="7" ry="10" fill="#e07a91"/><ellipse cx="138" cy="166" rx="7" ry="10" fill="#e07a91"/>')
    if k == "goat":
        return (pair(lambda s: f'<path d="M{120+s*30} 66Q{120+s*60} 26 {120+s*84} 46" stroke="#b9a98f" stroke-width="14" stroke-linecap="round" fill="none"/>')
                + ear(46, 110, 30, 12, "#e2dbd0", 25) + ear(194, 110, 30, 12, "#e2dbd0", -25)
                + '<path d="M106 190L120 228L134 190Z" fill="#cfc6b8"/>'
                + head("#efe9e0", 62, 78) + e(y=114) + muzzle("#e2dbd0", 170, 36, 26) + nose(160, "#8a7a6a", 10, 6) + smile(176, 10))
    if k == "dog":
        return (head("#c98a4b", 74, 70) + muzzle("#f1d3a8", 160, 42, 32)
                + ear(54, 120, 22, 46, "#7a4a2a", 12) + ear(186, 120, 22, 46, "#7a4a2a", -12)
                + e(y=114) + nose(146) + smile(164, 12) + '<path d="M114 172Q120 196 128 172Z" fill="#ff6b81"/>')
    if k == "cat":
        return (pair(lambda s: tri_ear(s, "#9aa3ad", "#ffb3c1")) + head("#9aa3ad", 76, 68, 132)
                + e(y=124) + '<path d="M112 146H128L120 156Z" fill="#ff8fab"/>' + smile(160, 10) + whiskers(152) + cheeks(146, 52))
    if k == "sheep":
        wool = "".join(f'<circle cx="{x}" cy="{y}" r="{r}" fill="#fbf7f1"/>' for x, y, r in
                       [(70, 80, 34), (110, 58, 36), (150, 58, 36), (184, 84, 32), (196, 124, 28), (44, 124, 28), (60, 168, 28), (182, 168, 28), (120, 44, 26)])
        return (wool + ear(54, 120, 26, 11, "#4a3b37", -15) + ear(186, 120, 26, 11, "#4a3b37", 15)
                + '<ellipse cx="120" cy="140" rx="50" ry="62" fill="#5b4a45"/>'
                + e(y=128, dx=22, white=True, r=7) + '<path d="M108 168Q120 178 132 168" stroke="#fff" stroke-width="5" stroke-linecap="round" fill="none"/>'
                + '<circle cx="120" cy="82" r="22" fill="#fbf7f1"/>')
    if k == "horse":
        return (pair(lambda s: f'<path d="M{120+s*24} 58L{120+s*36} 18L{120+s*48} 62Z" fill="#a0643a" stroke="#a0643a" stroke-width="8" stroke-linejoin="round"/>')
                + '<ellipse cx="120" cy="128" rx="58" ry="92" fill="#a0643a"/>'
                + '<path d="M96 40C110 26 140 24 150 44C140 46 136 64 124 70C116 58 104 62 96 40Z" fill="#4a2c1c"/>'
                + e(y=104, dx=30) + '<ellipse cx="120" cy="188" rx="50" ry="34" fill="#c98a5c"/>'
                + '<ellipse cx="100" cy="186" rx="7" ry="10" fill="#4a2c1c"/><ellipse cx="140" cy="186" rx="7" ry="10" fill="#4a2c1c"/>')
    if k == "hen":
        return ('<circle cx="100" cy="46" r="16" fill="#ff4f5a"/><circle cx="122" cy="40" r="18" fill="#ff4f5a"/><circle cx="142" cy="48" r="14" fill="#ff4f5a"/>'
                + head("#fff8ee", 70, 74, 130) + e(y=118, dx=26) + beak(138) + '<ellipse cx="120" cy="170" rx="9" ry="14" fill="#ff4f5a"/>' + cheeks(144, 46))
    if k == "rooster":
        return ('<path d="M196 150C230 110 226 70 206 52C214 90 196 120 178 136Z" fill="#2e9e4a"/>'
                '<path d="M200 170C236 150 240 110 226 92C224 126 206 146 186 156Z" fill="#3a86ff"/>'
                + "".join(f'<circle cx="{x}" cy="{y}" r="{r}" fill="#e0262f"/>' for x, y, r in [(90, 50, 16), (110, 36, 20), (134, 32, 20), (156, 44, 16)])
                + head("#e8743b", 70, 74, 130) + '<ellipse cx="120" cy="150" rx="56" ry="46" fill="#ffb347"/>'
                + e(y=116, dx=26) + beak(136, "#ffd23f") + '<ellipse cx="114" cy="172" rx="10" ry="16" fill="#e0262f"/><ellipse cx="128" cy="170" rx="8" ry="13" fill="#e0262f"/>')
    if k == "duck":
        return ('<path d="M112 52Q108 30 122 26Q118 40 126 50Z" fill="#ffd23f"/>' + head("#ffd23f", 72, 72, 124)
                + e(y=110, dx=28) + '<ellipse cx="120" cy="156" rx="46" ry="18" fill="#ff9f1c"/><path d="M80 156Q120 168 160 156" stroke="#e07f12" stroke-width="4" fill="none"/>' + cheeks(132, 54))
    if k == "turkey":
        fan = "".join(f'<ellipse cx="{120 + 100*math.cos(math.radians(a)):.0f}" cy="{150 + 100*math.sin(math.radians(a)):.0f}" rx="24" ry="44" fill="{c}" transform="rotate({a+90} {120 + 100*math.cos(math.radians(a)):.0f} {150 + 100*math.sin(math.radians(a)):.0f})"/>'
                      for a, c in zip(range(-170, 0, 24), ["#c0392b", "#ff9f1c", "#ffd23f", "#8a5a3c", "#c0392b", "#ff9f1c", "#ffd23f", "#8a5a3c"]))
        return (fan + head("#8a5a3c", 62, 66, 140) + '<ellipse cx="120" cy="116" rx="36" ry="34" fill="#a8c4e0"/>'
                + e(y=112, dx=18, r=7) + beak(126, "#ffd23f", 12, 14) + '<path d="M128 126C140 140 136 162 126 168C120 156 122 140 128 126Z" fill="#e0262f"/>')
    if k == "frog":
        return ('<circle cx="80" cy="76" r="34" fill="#3cc35f"/><circle cx="160" cy="76" r="34" fill="#3cc35f"/>'
                + '<ellipse cx="120" cy="140" rx="92" ry="66" fill="#3cc35f"/>'
                + (eyes(y=76, dx=40, awake=awake, r=11, white=True))
                + '<path d="M70 146Q120 186 170 146" stroke="#1d6b33" stroke-width="7" stroke-linecap="round" fill="none"/>' + cheeks(134, 64)
                + '<ellipse cx="120" cy="178" rx="44" ry="18" fill="#a8eab8" opacity=".7"/>')
    if k == "snake":
        return ('<ellipse cx="120" cy="196" rx="96" ry="30" fill="#2e9e4a"/><ellipse cx="120" cy="186" rx="76" ry="22" fill="#4cc463"/>'
                '<ellipse cx="120" cy="170" rx="70" ry="24" fill="#2e9e4a"/><ellipse cx="120" cy="162" rx="52" ry="16" fill="#4cc463"/>'
                '<path d="M150 150C150 120 140 104 130 96" stroke="#2e9e4a" stroke-width="30" stroke-linecap="round" fill="none"/>'
                + '<ellipse cx="120" cy="84" rx="54" ry="40" fill="#3cb556"/>' + e(y=78, dx=22, r=8)
                + '<circle cx="104" cy="98" r="4" fill="#1d6b33"/><circle cx="136" cy="98" r="4" fill="#1d6b33"/>'
                + ('<path d="M120 122V140M120 140L112 150M120 140L128 150" stroke="#e0262f" stroke-width="5" stroke-linecap="round" fill="none"/>' if awake else '')
                + '<g fill="#ffd23f" opacity=".8"><circle cx="70" cy="190" r="5"/><circle cx="170" cy="192" r="5"/><circle cx="100" cy="168" r="4"/><circle cx="150" cy="170" r="4"/></g>')
    if k == "bird":
        return ('<path d="M114 56Q104 30 124 30Q116 44 126 54Z" fill="#2f7fd6"/>' + head("#4da3ff", 72, 72, 128)
                + '<ellipse cx="120" cy="160" rx="46" ry="34" fill="#cfe6ff"/>'
                + '<ellipse cx="52" cy="150" rx="18" ry="36" fill="#2f7fd6" transform="rotate(20 52 150)"/><ellipse cx="188" cy="150" rx="18" ry="36" fill="#2f7fd6" transform="rotate(-20 188 150)"/>'
                + e(y=114, dx=26) + beak(130, "#ff9f1c", 12, 16) + cheeks(136, 46))
    if k == "parrot":
        return (head("#38b000", 70, 76, 126) + '<path d="M60 70C80 40 110 40 120 56C100 60 80 70 60 70Z" fill="#ffc300"/>'
                + '<ellipse cx="92" cy="114" rx="22" ry="20" fill="#fff"/><ellipse cx="148" cy="114" rx="22" ry="20" fill="#fff"/>'
                + e(y=114, dx=28, r=8) + '<path d="M100 132C110 120 150 122 146 152C144 176 126 182 120 172C132 164 132 148 112 146Z" fill="#ffd23f"/>'
                + '<path d="M120 172C126 182 140 176 144 164" stroke="#2a2233" stroke-width="5" fill="none" stroke-linecap="round"/>'
                + '<ellipse cx="120" cy="196" rx="40" ry="10" fill="#e0262f"/>')
    if k == "mouse":
        return (ear(56, 62, 44, 44, "#b7b0aa", 0, "#ffb3c1") + ear(184, 62, 44, 44, "#b7b0aa", 0, "#ffb3c1")
                + head("#c9c2bb", 68, 64, 138) + e(y=128, dx=26) + '<ellipse cx="120" cy="160" rx="12" ry="9" fill="#ff8fab"/>' + smile(172, 9) + whiskers(160) + cheeks(150, 46))
    if k == "rabbit":
        return (ear(90, 50, 18, 52, "#f5f0ea", -8, "#ffb3c1") + ear(150, 50, 18, 52, "#f5f0ea", 8, "#ffb3c1")
                + head("#f5f0ea", 70, 66, 148) + e(y=138, dx=26) + '<path d="M112 160H128L120 168Z" fill="#ff8fab"/>'
                + '<rect x="112" y="176" width="16" height="16" rx="3" fill="#fff" stroke="#d8cfc4" stroke-width="2"/><path d="M120 176V192" stroke="#d8cfc4" stroke-width="2"/>'
                + smile(172, 12) + whiskers(166, "#8a7a6a") + cheeks(158, 48))
    if k == "lion":
        mane = "".join(f'<circle cx="{120 + 86*math.cos(math.radians(a)):.0f}" cy="{128 + 86*math.sin(math.radians(a)):.0f}" r="34" fill="#d9822b"/>' for a in range(0, 360, 30))
        return (mane + '<circle cx="120" cy="128" r="90" fill="#d9822b"/>' + ear(70, 70, 16, 16, "#f2c14e", 0, "#d9822b") + ear(170, 70, 16, 16, "#f2c14e", 0, "#d9822b")
                + head("#f2c14e", 66, 64) + e(y=116, dx=24) + muzzle("#fbe3a6", 158, 34, 24) + '<path d="M108 144H132L120 156Z" fill="#6b3e1f"/>' + smile(166, 10))
    if k == "tiger":
        return (ear(58, 70, 22, 22, "#ff9f1c", 0, "#fff") + ear(182, 70, 22, 22, "#ff9f1c", 0, "#fff")
                + head("#ff9f1c", 80, 70) + '<ellipse cx="94" cy="160" rx="34" ry="26" fill="#fff"/><ellipse cx="146" cy="160" rx="34" ry="26" fill="#fff"/>'
                + '<g fill="#2a2233"><path d="M108 60L120 92L132 60Z"/><path d="M42 112L74 120L44 132Z"/><path d="M198 112L166 120L196 132Z"/><path d="M48 146L72 148L52 160Z"/><path d="M192 146L168 148L188 160Z"/></g>'
                + e(y=116, dx=28) + nose(146, "#ff6b81", 11, 8) + smile(164, 10))
    if k == "elephant":
        return (ear(52, 124, 46, 62, "#8896a5", -10, "#ffb3c1") + ear(188, 124, 46, 62, "#8896a5", 10, "#ffb3c1")
                + head("#9aa7b4", 62, 66, 116)
                + '<path d="M120 140C118 180 116 200 140 214" stroke="#9aa7b4" stroke-width="30" stroke-linecap="round" fill="none"/>'
                + '<path d="M96 154Q86 170 92 182M144 154Q154 170 148 182" stroke="#fff" stroke-width="9" stroke-linecap="round" fill="none"/>'
                + e(y=106, dx=26) + cheeks(128, 46))
    if k == "monkey":
        return (ear(46, 124, 24, 28, "#8a5a3c", 0, "#f1d3a8") + ear(194, 124, 24, 28, "#8a5a3c", 0, "#f1d3a8")
                + head("#8a5a3c", 72, 74)
                + '<path d="M120 100C134 80 176 86 172 122C170 140 160 150 152 156C168 172 156 204 120 204S72 172 88 156C80 150 70 140 68 122C64 86 106 80 120 100Z" fill="#f1d3a8"/>'
                + e(y=122, dx=24) + '<circle cx="112" cy="156" r="4" fill="#6b3e1f"/><circle cx="128" cy="156" r="4" fill="#6b3e1f"/>' + smile(172, 16, "#6b3e1f"))
    if k == "bear":
        return (ear(60, 64, 28, 28, "#9b6a3f", 0, "#d8a878") + ear(180, 64, 28, 28, "#9b6a3f", 0, "#d8a878")
                + head("#9b6a3f", 76, 72) + muzzle("#d8a878", 160, 38, 30) + e(y=114, dx=28) + nose(148, INK, 14, 10) + smile(166, 10))
    if k == "owl":
        return (pair(lambda s: f'<path d="M{120+s*40} 66L{120+s*70} 26L{120+s*74} 80Z" fill="#8a6a4f"/>')
                + head("#8a6a4f", 78, 80, 132) + '<ellipse cx="120" cy="180" rx="46" ry="30" fill="#c8a980"/>'
                + '<circle cx="88" cy="114" r="32" fill="#f6e7c8"/><circle cx="152" cy="114" r="32" fill="#f6e7c8"/>'
                + e(y=114, dx=32, r=13) + beak(134, "#ff9f1c", 10, 18)
                + '<g stroke="#8a6a4f" stroke-width="4" fill="none" stroke-linecap="round"><path d="M100 176q6 6 12 0M128 176q6 6 12 0M114 190q6 6 12 0"/></g>')
    if k == "camel":
        return (ear(66, 70, 14, 22, "#c79a5e", -30) + ear(174, 70, 14, 22, "#c79a5e", 30)
                + '<ellipse cx="120" cy="124" rx="60" ry="82" fill="#d8b27a"/>'
                + '<path d="M90 50C100 34 140 34 150 50C140 56 130 46 120 58C110 46 100 56 90 50Z" fill="#b5884e"/>'
                + e(y=104, dx=26) + '<ellipse cx="120" cy="178" rx="48" ry="32" fill="#ecd3a6"/>'
                + '<path d="M100 172q4-6 8 0M132 172q4-6 8 0" stroke="#6b3e1f" stroke-width="4" fill="none" stroke-linecap="round"/>' + smile(190, 12, "#6b3e1f"))
    if k == "bee":
        return ('<ellipse cx="80" cy="60" rx="32" ry="22" fill="#fff" opacity=".8" transform="rotate(-30 80 60)"/>'
                '<ellipse cx="160" cy="60" rx="32" ry="22" fill="#fff" opacity=".8" transform="rotate(30 160 60)"/>'
                + pair(lambda s: f'<path d="M{120+s*18} 70Q{120+s*28} 40 {120+s*40} 34" stroke="{INK}" stroke-width="5" fill="none" stroke-linecap="round"/><circle cx="{120+s*40}" cy="34" r="7" fill="{INK}"/>')
                + '<defs><clipPath id="b"><ellipse cx="120" cy="138" rx="80" ry="70"/></clipPath></defs>'
                + head("#ffd23f", 80, 70, 138)
                + '<g clip-path="url(#b)" fill="#2a2233"><rect x="30" y="168" width="180" height="20"/><rect x="30" y="196" width="180" height="20"/></g>'
                + e(y=124, dx=28) + smile(146, 12) + cheeks(142, 54))
    raise KeyError(k)


import math
ANIMALS = ["cow", "goat", "dog", "cat", "sheep", "horse", "hen", "rooster", "duck", "turkey", "frog", "snake",
           "bird", "parrot", "mouse", "rabbit", "lion", "tiger", "elephant", "monkey", "bear", "owl", "camel", "bee"]
for k in ANIMALS:
    for awake in (True, False):
        write("animal-wake-up", f"{k}-{'awake' if awake else 'asleep'}.svg",
              svg(240, 240, '<ellipse cx="120" cy="226" rx="80" ry="10" fill="#000" opacity=".15"/>' + animal(k, awake)))
write("animal-wake-up", "moon.svg", svg(120, 120, '<circle cx="60" cy="60" r="50" fill="#ffe9a8"/><circle cx="84" cy="44" r="44" fill="#1f2b58"/>'))
write("animal-wake-up", "sun.svg", svg(160, 160,
    '<g stroke="#ffc300" stroke-width="10" stroke-linecap="round">' + "".join(
        f'<path d="M{80 + 56*math.cos(math.radians(a)):.0f} {80 + 56*math.sin(math.radians(a)):.0f}L{80 + 74*math.cos(math.radians(a)):.0f} {80 + 74*math.sin(math.radians(a)):.0f}"/>' for a in range(0, 360, 45))
    + '</g><circle cx="80" cy="80" r="44" fill="#ffd23f"/><circle cx="66" cy="66" r="10" fill="#fff" opacity=".5"/>'))
write("animal-wake-up", "hills.svg", svg(1600, 300,
    '<path d="M0 120C280 40 520 50 800 100S1320 20 1600 70V300H0Z" fill="#4c8c4a"/>'
    '<path d="M0 190C360 140 640 160 920 196S1400 150 1600 180V300H0Z" fill="#3c7a3e"/>'))
write("animal-wake-up", "sparkle.svg", SHARED_BITS["sparkle.svg"])

# ---- Fruit (Fruit Basket and Apple Picking) --------------------------------------
FRUIT = {
    "apple": T.apple(80, 88, 44),
    "banana": ('<g transform="translate(80 84) rotate(-20)"><path d="M-62-10C-36 46 36 46 62-18C44 10-26 18-54-18Z" fill="#ffd23f"/>'
               '<path d="M-62-10C-66-20-64-28-56-30" stroke="#6b3e1f" stroke-width="8" stroke-linecap="round" fill="none"/>'
               '<path d="M-34 12C-8 28 18 28 42 10" stroke="#fff" stroke-width="6" stroke-linecap="round" fill="none" opacity=".5"/></g>'),
    "orange": ('<g transform="translate(80 86)"><circle r="52" fill="#ff9f1c"/><circle cx="-18" cy="-18" r="11" fill="#fff" opacity=".5"/>'
               '<path d="M0-52C6-70 24-74 34-66C24-56 12-52 0-52Z" fill="#4caf50"/></g>'),
    "grapes": ('<g transform="translate(80 84)">' + "".join(f'<circle cx="{x}" cy="{y}" r="17" fill="#9d4edd"/><circle cx="{x-5}" cy="{y-6}" r="4" fill="#fff" opacity=".45"/>'
               for x, y in [(-30, -24), (0, -28), (30, -24), (-16, 2), (16, 2), (0, 28), (-30, 22), (30, 22), (0, 54)])
               + '<path d="M0-44V-62" stroke="#6b3e1f" stroke-width="7" stroke-linecap="round"/><path d="M2-56C14-70 34-66 34-58C22-52 12-52 2-56Z" fill="#4caf50"/></g>'),
    "mango": ('<g transform="translate(80 86) rotate(-25)"><path d="M0-58C40-58 56-20 50 16C44 50 14 62-10 56C-40 50-54 20-46-12C-40-40-24-58 0-58Z" fill="#ffb627"/>'
              '<path d="M0-58C30-56 50-30 50 0C40-20 20-40 0-58Z" fill="#ff7a45" opacity=".7"/>'
              '<path d="M-4-58C-10-72 4-80 18-74" stroke="#4caf50" stroke-width="7" stroke-linecap="round" fill="none"/>'
              '<ellipse cx="-22" cy="-10" rx="8" ry="16" fill="#fff" opacity=".45"/></g>'),
    "strawberry": ('<g transform="translate(80 90)"><path d="M0 58C-40 40-56 0-48-24C-40-44-16-46 0-38C16-46 40-44 48-24C56 0 40 40 0 58Z" fill="#ff4f5a"/>'
                   + "".join(f'<ellipse cx="{x}" cy="{y}" rx="3" ry="5" fill="#ffe9a8"/>' for x, y in [(-24, -10), (0, -14), (24, -10), (-30, 12), (-8, 8), (14, 10), (32, 10), (-16, 30), (8, 32)])
                   + '<path d="M-30-36L-14-48L0-58L14-48L30-36L12-38L0-30L-12-38Z" fill="#38b000"/></g>'),
}
for name, body in FRUIT.items():
    write("fruit-basket", f"fruit-{name}.svg", svg(160, 160, body))
write("fruit-basket", "basket.svg", BASKET)
write("fruit-basket", "hills.svg", HILLS)
for n, d in SHARED_BITS.items():
    write("fruit-basket", n, d)

# ---- Apple Picking ------------------------------------------------------------------
write("apple-picking", "apple.svg", svg(160, 160, FRUIT["apple"]))
write("apple-picking", "basket.svg", BASKET)
write("apple-picking", "hills.svg", HILLS)
for n, d in SHARED_BITS.items():
    write("apple-picking", n, d)

# ---- Puddle Jumping -----------------------------------------------------------------
FROG_BODY = ('<path d="M-90 10C-90-60-50-90 0-90S90-60 90 10C90 60 50 90 0 90S-90 60-90 10Z" fill="#3cc35f"/>'
             '<circle cx="-46" cy="-80" r="34" fill="#3cc35f"/><circle cx="46" cy="-80" r="34" fill="#3cc35f"/>'
             '<circle cx="-46" cy="-82" r="22" fill="#fff"/><circle cx="46" cy="-82" r="22" fill="#fff"/>'
             '<circle cx="-42" cy="-80" r="11" fill="#2a2233"/><circle cx="50" cy="-80" r="11" fill="#2a2233"/>'
             '<circle cx="-38" cy="-85" r="4" fill="#fff"/><circle cx="54" cy="-85" r="4" fill="#fff"/>'
             '<path d="M-40-10Q0 30 40-10" stroke="#1d6b33" stroke-width="8" stroke-linecap="round" fill="none"/>'
             '<ellipse cx="0" cy="40" rx="50" ry="34" fill="#a8eab8"/>'
             '<circle cx="-60" cy="-6" r="10" fill="#ff8fab" opacity=".5"/><circle cx="60" cy="-6" r="10" fill="#ff8fab" opacity=".5"/>')
write("puddle-jumping", "frog-sit.svg", svg(300, 260,
    '<g transform="translate(150 140)">'
    '<ellipse cx="-80" cy="76" rx="44" ry="24" fill="#2e9e4a"/><ellipse cx="80" cy="76" rx="44" ry="24" fill="#2e9e4a"/>'
    + FROG_BODY +
    '<path d="M-60 50C-70 70-60 86-40 90M60 50C70 70 60 86 40 90" stroke="#2e9e4a" stroke-width="18" stroke-linecap="round" fill="none"/></g>'))
write("puddle-jumping", "frog-jump.svg", svg(300, 260,
    '<g transform="translate(150 120) scale(.85)">'
    '<path d="M-70 60C-110 90-130 120-120 140M70 60C110 90 130 120 120 140" stroke="#2e9e4a" stroke-width="26" stroke-linecap="round" fill="none"/>'
    + FROG_BODY +
    '<path d="M-80-10C-120-40-140-70-130-100M80-10C120-40 140-70 130-100" stroke="#2e9e4a" stroke-width="18" stroke-linecap="round" fill="none"/></g>'))
write("puddle-jumping", "drop.svg", svg(64, 80, '<path d="M32 4C18 30 6 44 6 56a26 24 0 0 0 52 0C58 44 46 30 32 4Z" fill="#fff"/>'))
for n, d in SHARED_BITS.items():
    write("puddle-jumping", n, d)
print("game art drawn")
