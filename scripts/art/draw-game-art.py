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
print("game art drawn")
