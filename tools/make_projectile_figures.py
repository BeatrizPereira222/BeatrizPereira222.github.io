"""Figures for 'Projectile motion'.
    python tools/make_projectile_figures.py

snail-horizontal-launch.gif (only the motion) and snail-horizontal-launch-vectors.gif: Rewsna crawls off the edge of a table with a horizontal velocity v0
and falls along a parabola. At two moments the velocity is split into its parts: the horizontal
part stays equal to v0, the vertical part grows; g always points down."""
import sys
from pathlib import Path
import numpy as np
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from matplotlib.animation import FuncAnimation
from matplotlib.patches import Ellipse, Circle, Rectangle, FancyArrowPatch
from matplotlib.transforms import Affine2D
sys.path.append(str(Path(__file__).parent))
from figures import dark_style, save_gif, article_figures, BG, TEXT, MUTED, GOLD, VIOLET as VIOL
OUT = article_figures("projectile-motion")
dark_style()
GREEN, RED, BODY, LINE = "#7fd67a", "#ff7a6e", "#e3d9c6", "#6fb3c4"

H, V0, G = 0.80, 2.0, 9.8                     # table height (m), launch speed (m/s), gravity (m/s²)
T = np.sqrt(2 * H / G); R = V0 * T            # time of flight and how far it lands
K = 0.075                                     # arrow length per m/s (s)
GLEN = 0.10                                   # length of the g arrow
STAMPS = [T / 3, 2 * T / 3]                   # moments where the velocity is split, like v1 and v2
x = lambda t: V0 * t
y = lambda t: H - 0.5 * G * t * t

FPS, CRAWL, FALL, PAUSE, END = 20, 30, 80, 18, 50
def make_frames(pauses):
    fr = [("crawl", i / (CRAWL - 1)) for i in range(CRAWL)]
    for i in range(FALL):
        t = T * i / (FALL - 1); fr.append(("fall", t))
        for s in STAMPS:                      # stop for a moment at v1 and v2
            if pauses and abs(t - s) < T / (FALL - 1) / 2: fr += [("fall", t)] * PAUSE
    return fr + [("land", T)] * END
PLAIN = False                                 # True: only the motion, no vectors



def snail(xc, yc, ang, alpha=1.0, centred=False):
    """Rewsna with the middle of its foot at (xc, yc) (or, centred, the middle of its body), turned by ang (degrees)."""
    tr = Affine2D().translate(0, -0.03 if centred else 0).scale(1.35).rotate_deg(ang).translate(xc, yc) + ax.transData
    parts = [Ellipse((0, 0.009), 0.095, 0.018, color=BODY), Ellipse((0.042, 0.022), 0.024, 0.03, color=BODY),
             Circle((0.054, 0.058), 0.0045, color=BODY), Circle((0.066, 0.05), 0.0045, color=BODY),
             Circle((-0.008, 0.04), 0.027, color=GOLD)]
    for p in parts: p.set_transform(tr); p.set_alpha(alpha); p.set_zorder(6); ax.add_patch(p)
    for x2, y2 in ((0.054, 0.058), (0.066, 0.05)):
        ax.plot([0.044, x2], [0.03, y2], color=BODY, lw=1.6, transform=tr, alpha=alpha, zorder=6)
    th = np.linspace(0, 3.2 * np.pi, 80); rr = 0.022 * (1 - th / (3.6 * np.pi))
    ax.plot(-0.008 + rr * np.cos(th + .6), 0.04 + rr * np.sin(th + .6), color="#1a1d2b", lw=1.1, alpha=.7 * alpha, transform=tr, zorder=7)


def arrow(x0, y0, dx, dy, c, lw=2.4, ls="-", z=8):
    ax.add_patch(FancyArrowPatch((x0, y0), (x0 + dx, y0 + dy), arrowstyle="-|>", mutation_scale=14, color=c, lw=lw, linestyle=ls, zorder=z,
                                 shrinkA=0, shrinkB=0))


def vectors(t, labels, k=None):
    """g and the velocity at time t, split into its horizontal and vertical parts."""
    px, py, vy = x(t), y(t), -G * t
    gx = px - (0.03 if t > 0 else 0)
    arrow(gx, py, 0, -GLEN, RED, lw=2.2, z=9)
    ax.text(gx - 0.015, py - GLEN * 0.6, r"$\vec{g}$", color=RED, ha="right", fontsize=13, zorder=9)
    arrow(px, py, V0 * K, 0, GREEN)
    sub = f"{k}x" if k else "x"
    if t == 0: ax.text(px + V0 * K / 2, py + 0.025, r"$\vec{v}_0$", color=GREEN, ha="center", fontsize=12, zorder=9)
    else: ax.text(px + V0 * K + 0.012, py + 0.012, rf"$\vec{{v}}_{{{sub}}} = \vec{{v}}_0$", color=GREEN, ha="left", fontsize=12, zorder=9)
    if t > 0:
        n = k if k is not None else ""
        arrow(px, py, 0, vy * K, GREEN, lw=2.2)
        arrow(px, py, V0 * K, vy * K, GREEN, lw=2.8)
        ax.plot([px + V0 * K, px + V0 * K, px], [py, py + vy * K, py + vy * K], color=MUTED, lw=1, ls=(0, (3, 3)), zorder=5)
        ax.text(px, py + vy * K - 0.012, rf"$\vec{{v}}_{{{n}y}}$", color=GREEN, ha="center", va="top", fontsize=12, zorder=9)
        ax.text(px + V0 * K + 0.015, py + vy * K, rf"$\vec{{v}}_{{{n}}}$" if n != "" else r"$\vec{v}$", color=GREEN, ha="left", va="top", fontsize=13, zorder=9)


def scene():
    ax.clear(); ax.set_aspect("equal"); ax.axis("off")
    if PLAIN: ax.set_xlim(-0.62, 1.06); ax.set_ylim(-0.1, 1.04)
    else: ax.set_xlim(-0.62, 1.5); ax.set_ylim(-0.42, 1.04)
    ax.add_patch(Rectangle((-0.6, H - 0.035), 0.6, 0.035, color="#5b5f78", zorder=2))         # table top
    ax.add_patch(Rectangle((-0.2, 0), 0.03, H - 0.035, color="#3c4057", zorder=1))             # table leg
    ax.add_patch(Rectangle((-0.56, 0), 0.03, H - 0.035, color="#3c4057", zorder=1))
    ax.plot([-0.6, 1.0], [0, 0], color=MUTED, lw=1.5, zorder=3)                               # floor = x axis
    ax.annotate("", (1.03, 0), (0.97, 0), arrowprops=dict(arrowstyle="-|>", color=MUTED, lw=1.5))
    ax.text(1.03, -0.06, r"$x$", color=TEXT, fontsize=14, ha="center")
    ax.plot([0, 0], [0, 0.96], color=MUTED, lw=1.5, zorder=3)                                   # y axis at the edge
    ax.annotate("", (0, 1.0), (0, 0.94), arrowprops=dict(arrowstyle="-|>", color=MUTED, lw=1.5))
    ax.text(-0.03, 0.99, r"$y$", color=TEXT, fontsize=14, ha="right")
    ax.text(-0.015, -0.05, "0", color=MUTED, fontsize=12, ha="right")
    ax.annotate("", (-0.07, 0), (-0.07, H - 0.035), arrowprops=dict(arrowstyle="<->", color=MUTED, lw=1.1))
    ax.text(-0.095, H / 2, r"$h$", color=TEXT, fontsize=14, ha="right", va="center")


def main_frame(i):
    kind, u = frames[i]
    scene()
    if kind == "crawl":
        xc = -0.4 + 0.4 * u
        snail(xc - 0.06, H, 0)
        if not PLAIN: arrow(xc, H + 0.015, V0 * K, 0, GREEN)
        if not PLAIN: ax.text(xc + V0 * K / 2, H + 0.04, r"$\vec{v}_0$", color=GREEN, ha="center", fontsize=12)
        ax.text(0.2, 1.0, "Rewsna crawls to the edge…", color=TEXT, fontsize=12, va="top")
        return
    t = u
    ts = np.linspace(0, t, 120)
    ax.plot(x(ts), y(ts), color=LINE, lw=2.4, zorder=4)                                         # the path so far
    if kind == "land":
        tt = np.linspace(0, T, 200); ax.plot(x(tt), y(tt), color=LINE, lw=2.4, zorder=4)
    snail(-0.06, H, 0, alpha=.25)                                                              # where it started
    if PLAIN:
        if kind == "fall": snail(x(t), y(t), np.degrees(np.arctan2(-G * t, V0)) if t > 0 else 0, centred=t > 0)
        else: snail(R, 0, 0)
        ax.text(0.2, 1.0, f"t = {t:.2f} s   (slow motion)", color=TEXT, fontsize=12, va="top", family="monospace")
        return
    vectors(0, None)
    for k, s in enumerate(STAMPS, 1):                                                          # v1 and v2, kept on the picture
        if t >= s:
            snail(x(s), y(s), np.degrees(np.arctan2(-G * s, V0)), alpha=.3, centred=True)
            vectors(s, None, k)
    if kind == "fall" and all(abs(t - s) > 1e-9 for s in STAMPS) and t > 0:
        px, py, vy = x(t), y(t), -G * t                                                       # moving: only v and g
        snail(px, py, np.degrees(np.arctan2(vy, V0)), centred=True)
        arrow(px, py, V0 * K, vy * K, GREEN, lw=2.8); arrow(px - 0.03, py, 0, -GLEN, RED, lw=2.2, z=9)
        ax.text(px + V0 * K + 0.015, py + vy * K, r"$\vec{v}$", color=GREEN, va="top", fontsize=13, zorder=9)
        ax.text(px - 0.045, py - GLEN * 0.6, r"$\vec{g}$", color=RED, ha="right", fontsize=13, zorder=9)
    elif kind == "fall" and t == 0:
        snail(-0.06, H, 0)
    if kind == "land": snail(R, 0, 0)
    ax.text(0.2, 1.0, f"t = {t:.2f} s   (slow motion)", color=TEXT, fontsize=12, va="top", family="monospace")
    ax.text(0.2, 0.94, r"horizontal: $v_x = v_0$ (constant)    vertical: $v_y = -g\,t$", color=MUTED, fontsize=11, va="top")


# ---------- the axes drawn again: y on the right, x below, with the "shadow" of Rewsna on each ----------
YX = 1.22                     # where the copy of the y axis stands (m)
XY = -0.27                    # where the copy of the x axis lies (m)
MARKS = np.arange(0, T + 1e-9, 0.05)          # a mark every 0.05 s


def copies(i):
    kind, u = frames[i]
    t = None if kind == "crawl" else u
    # the copied y axis
    ax.plot([YX, YX], [-0.02, 0.96], color=MUTED, lw=1.5, zorder=3)
    ax.annotate("", (YX, 1.0), (YX, 0.94), arrowprops=dict(arrowstyle="-|>", color=MUTED, lw=1.5))
    ax.text(YX + 0.03, 0.99, r"$y$", color=TEXT, fontsize=14)
    ax.text(YX + 0.03, -0.01, "0", color=MUTED, fontsize=11, va="center")
    ax.text(YX + 0.03, H, r"$h$", color=MUTED, fontsize=12, va="center")
    # the copied x axis
    ax.plot([-0.05, 1.0], [XY, XY], color=MUTED, lw=1.5, zorder=3)
    ax.annotate("", (1.03, XY), (0.97, XY), arrowprops=dict(arrowstyle="-|>", color=MUTED, lw=1.5))
    ax.text(1.05, XY, r"$x$", color=TEXT, fontsize=14, va="center")
    ax.text(0, XY - 0.035, "0", color=MUTED, fontsize=11, ha="center", va="top")
    ax.text(0.45, XY - 0.055, "horizontal: equal steps in equal times  →  uniform", color=GOLD, fontsize=10.5, ha="center", va="top")
    ax.text(YX + 0.045, 0.5, "vertical:\nthe steps\nget longer\n↓\naccelerated", color=VIOL, fontsize=10.5, va="center")
    if t is None: return
    # the positions every 0.05 s, marked on each axis
    for tk in MARKS[MARKS <= t + 1e-9]:
        ax.plot([YX - 0.018, YX + 0.018], [y(tk), y(tk)], color=VIOL, lw=2, zorder=5)
        ax.plot([x(tk), x(tk)], [XY - 0.018, XY + 0.018], color=GOLD, lw=2, zorder=5)
    # the shadows and their velocity: v_y on the y axis, v_x on the x axis
    px, py, vy = x(t), y(t), -G * t
    ax.plot([px, YX], [py, py], color=VIOL, lw=1, ls=(0, (3, 3)), alpha=.6, zorder=2)
    ax.plot([px, px], [py, XY], color=GOLD, lw=1, ls=(0, (3, 3)), alpha=.6, zorder=2)
    ax.plot([YX], [py], "o", color=VIOL, ms=8, zorder=7); ax.plot([px], [XY], "o", color=GOLD, ms=8, zorder=7)
    if t > 0:
        arrow(YX, py, 0, vy * K, GREEN, lw=2.6)
        ax.text(YX - 0.025, py + vy * K / 2, r"$\vec{v}_y$", color=GREEN, ha="right", va="center", fontsize=13, zorder=9)
    arrow(px, XY, V0 * K, 0, GREEN, lw=2.6)
    ax.text(px + V0 * K / 2, XY + 0.025, r"$\vec{v}_x$", color=GREEN, ha="center", fontsize=13, zorder=9)


def frame(i):
    main_frame(i)
    if not PLAIN: copies(i)


for PLAIN, name in ((True, "snail-horizontal-launch.gif"), (False, "snail-horizontal-launch-vectors.gif")):
    frames = make_frames(pauses=not PLAIN)
    fig, ax = plt.subplots(figsize=(8, 5.4) if PLAIN else (9.8, 6.9)); fig.subplots_adjust(0, 0, 1, 1)
    save_gif(FuncAnimation(fig, frame, frames=len(frames), blit=False), OUT / name, fps=FPS, dpi=90)
    print("wrote", OUT / name, f"(T = {T:.3f} s, R = {R:.3f} m)")
