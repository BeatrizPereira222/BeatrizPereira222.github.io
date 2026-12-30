"""Figures for the exercises of 'Motion in one dimension'.
    python tools/make_motion_exercises.py

Animations (GIF): an object moves along a ruler; a clock runs, and at every whole
second (or step) the motion pauses briefly and leaves a mark, so the student can
read the position and fill in a table.
Plots (Plotly JSON): graphs the student reads values from.
Solution graphs (PNG): shown inside the solutions."""
import json, sys
from pathlib import Path
import numpy as np
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from matplotlib.animation import FuncAnimation, PillowWriter
from matplotlib.patches import Ellipse, FancyBboxPatch
sys.path.append(str(Path(__file__).parent))
from figures import dark_style, BG, TEXT, MUTED, BLUE, GOLD, VIOLET, GREEN, article_figures
OUT = article_figures("motion-in-one-dimension")
RED = "#ff8a7a"
dark_style()

FPS = 12          # frames per second of the GIF
HOLD = 0          # frames the object waits at each mark (0: it keeps moving)
END_PAUSE = 24    # frames it waits at the end, before the GIF starts again
MOVE = 10         # frames to go from one mark to the next


def timeline(steps):
    """Times for every frame: wait at each step time, then move to the next one."""
    ts = []
    for a, b in zip(steps[:-1], steps[1:]):
        ts += [a] * HOLD + list(np.linspace(a, b, MOVE, endpoint=False))
    return ts + [steps[-1]] * END_PAUSE


# ----------------------------------------------------------------------------------------------
# Horizontal tracks: snail and cars
# ----------------------------------------------------------------------------------------------
def draw_snail(ax, x, y, s, c):
    """Snail facing right, nose at x; s = size in x units, the y axis goes from about -1 to 1.6."""
    ax.add_patch(Ellipse((x - 0.45 * s, y + 0.09), 0.95 * s, 0.17, color="#e3d9c6", zorder=3))
    ax.add_patch(Ellipse((x - 0.05 * s, y + 0.2), 0.2 * s, 0.22, color="#e3d9c6", zorder=3))
    for dx, top in ((0.0, 0.55), (0.08, 0.5)):
        ax.plot([x - 0.02 * s, x + dx * s + 0.05 * s], [y + 0.25, y + top], color="#e3d9c6", lw=1.5, zorder=3)
    ax.add_patch(Ellipse((x - 0.55 * s, y + 0.38), 0.55 * s, 0.6, color=c, zorder=4))
    th = np.linspace(0, 3.2 * np.pi, 100); rr = 0.85 * (1 - th / (3.6 * np.pi))
    ax.plot(x - 0.55 * s + rr * 0.27 * s * np.cos(th), y + 0.38 + rr * 0.3 * np.sin(th), color="#1a1d2b", lw=1.1, alpha=.7, zorder=5)


def draw_car(ax, x, y, s, c):
    """Car facing right, front bumper at x."""
    ax.add_patch(FancyBboxPatch((x - s, y + 0.12), s, 0.32, boxstyle="round,pad=0,rounding_size=0.08", color=c, zorder=3,
                                mutation_aspect=1 / s))
    ax.add_patch(FancyBboxPatch((x - 0.75 * s, y + 0.4), 0.45 * s, 0.25, boxstyle="round,pad=0,rounding_size=0.06", color=c, zorder=3,
                                mutation_aspect=1 / s))
    ax.add_patch(Ellipse((x - 0.42 * s, y + 0.52), 0.15 * s, 0.13, color="#a9c6ff", zorder=4))
    for wx in (0.2, 0.78):
        ax.add_patch(Ellipse((x - wx * s, y + 0.12), 0.2 * s, 0.24, color="#1a1d2b", zorder=5))
        ax.add_patch(Ellipse((x - wx * s, y + 0.12), 0.08 * s, 0.1, color=MUTED, zorder=6))


def track_gif(name, pos, steps, xmax, unit, minor, major, draw, c, title, size, road=False, extra=None, dots=False):
    ts = timeline(steps)
    fig, ax = plt.subplots(figsize=(7.2, 2.5)); fig.subplots_adjust(0.03, 0.04, 0.97, 0.96)

    def frame(i):
        t = ts[i]; ax.clear(); ax.set_facecolor(BG); ax.axis("off")
        ax.set_xlim(-0.08 * xmax, 1.06 * xmax); ax.set_ylim(-1.05, 1.65)
        if road:
            ax.add_patch(plt.Rectangle((-0.08 * xmax, -0.08), 1.2 * xmax, 0.08, color="#2a2f45", zorder=1))
        ax.plot([0, xmax], [0, 0], color=MUTED, lw=1)
        for q in np.arange(0, xmax + 1e-9, minor):
            big = abs(q / major - round(q / major)) < 1e-9
            ax.plot([q, q], [0, -0.16 if big else -0.08], color=MUTED, lw=1 if big else .6)
            if big: ax.text(q, -0.42, f"{q:g}", color=MUTED, fontsize=9, ha="center")
        ax.text(1.03 * xmax, -0.42, unit, color=MUTED, fontsize=9, ha="left")
        for j, k in enumerate(steps):                       # a mark at every step already passed
            if k <= t + 1e-9:
                if dots:                                    # just a dot on the track
                    ax.scatter([pos(k)], [0], s=30, color=c, zorder=2, edgecolor=BG, linewidth=.8); continue
                low = j % 2 and abs(pos(k) - pos(steps[j - 1])) < 0.06 * xmax   # stagger labels that would touch
                ax.plot([pos(k)] * 2, [0, -0.95 if low else -0.7], color=c, lw=1, alpha=.5)
                ax.text(pos(k), -1.0 if low else -0.82, f"{k:g} s", color=c, fontsize=8, ha="center", va="top", alpha=.9)
        draw(ax, pos(t), 0, size, c)
        ax.text(-0.07 * xmax, 1.45, f"t = {t:4.1f} s", color=TEXT, fontsize=13, family="monospace", va="center")
        ax.text(1.05 * xmax, 1.45, title, color=MUTED, fontsize=10, ha="right", va="center")
        if extra: extra(ax, t)

    anim = FuncAnimation(fig, frame, frames=len(ts))
    anim.save(OUT / name, writer=PillowWriter(fps=FPS), dpi=80); plt.close(fig)


# Exercise: Rewsna on a ruler, uniform motion d = 4 + 3 t (cm), 0–8 s
def snail_centred(ax, x, y, s, c): draw_snail(ax, x + 0.4 * s, y, s, c)   # the position is the middle of the snail
track_gif("ex-snail-ruler.gif", lambda t: 4 + 3 * t, list(range(9)), 30, "cm", 1, 5, snail_centred, GOLD,
          "Rewsna on a ruler", size=3.2, dots=True)

# Exercise: a car starts from rest, x = t² (m), 0–6 s
def car_centred(ax, x, y, s, c): draw_car(ax, x + 0.5 * s, y, s, c)     # the position is the middle of the car
track_gif("ex-car-start.gif", lambda t: t ** 2, list(range(7)), 40, "m", 1, 5, car_centred, BLUE,
          "a car leaves the traffic light", size=4.2, road=True, dots=True)


# Exercise: a car brakes, x = 20 t − 2.5 t² (m), stops at 4 s
def braking_x(t): t = min(t, 4); return 20 * t - 2.5 * t ** 2
def braking_note(ax, t):
    if t < 0.05: ax.text(0.5 * 50, 1.45, "brakes!", color=RED, fontsize=12, ha="center", va="center", weight="bold")
track_gif("ex-car-brake.gif", braking_x, list(range(5)), 50, "m", 2.5, 10, draw_car, RED,
          "a car brakes", size=5, road=True, extra=braking_note)


# ----------------------------------------------------------------------------------------------
# Vertical motion: a ball, with a "strobe photo" to the side (one photo per step)
# ----------------------------------------------------------------------------------------------
def vertical_gif(name, height, steps, H, title, c, ground_label):
    ts = timeline(steps)
    fig, ax = plt.subplots(figsize=(5.4, 4.6)); fig.subplots_adjust(0.03, 0.03, 0.97, 0.97)
    r = 0.045 * H

    def frame(i):
        t = ts[i]; ax.clear(); ax.set_facecolor(BG); ax.axis("off")
        ax.set_xlim(-1.6, 5.2); ax.set_ylim(-0.14 * H, 1.3 * H)
        ax.add_patch(plt.Rectangle((-1.6, -0.14 * H), 6.8, 0.14 * H, color="#2a2f45", zorder=1))
        ax.text(4.9, -0.07 * H, ground_label, color=MUTED, fontsize=9, ha="right", va="center")
        ax.plot([-0.6, -0.6], [0, H], color=MUTED, lw=1)                 # the ruler
        for q in np.arange(0, H + 1e-9, 1 if H <= 25 else 2.5):
            big = abs(q % 5) < 1e-9
            ax.plot([-0.6, -0.6 - (0.25 if big else 0.12)], [q, q], color=MUTED, lw=1 if big else .6)
            if big: ax.text(-0.95, q, f"{q:g}", color=MUTED, fontsize=9, ha="right", va="center")
        ax.text(-0.6, 1.08 * H, "height (m)", color=MUTED, fontsize=9, ha="center")
        ax.add_patch(Ellipse((0.4, height(t)), 0.5, 2 * r, color=c, zorder=4))   # the ball itself
        for j, k in enumerate(steps):                                      # strobe photos, side by side
            if k <= t + 1e-9:
                x = 1.5 + j * (3.3 / max(1, len(steps) - 1))
                ax.add_patch(Ellipse((x, height(k)), 0.32, 1.3 * r, color=c, alpha=.55, zorder=3))
                ax.plot([0.75, x], [height(k)] * 2, color=c, lw=.6, alpha=.3, ls=":")
                ax.text(x, height(k) + 1.8 * r, f"{k:g} s", color=c, fontsize=8, ha="center")
        ax.text(-1.5, 1.24 * H, f"t = {t:4.1f} s", color=TEXT, fontsize=13, family="monospace", va="center")
        ax.text(5.1, 1.24 * H, title, color=MUTED, fontsize=10, ha="right", va="center")

    anim = FuncAnimation(fig, frame, frames=len(ts))
    anim.save(OUT / name, writer=PillowWriter(fps=FPS), dpi=80); plt.close(fig)


G = 10   # m/s², rounded so the numbers stay simple
vertical_gif("ex-ball-drop.gif", lambda t: 45 - 0.5 * G * min(t, 3) ** 2, [0, 1, 2, 3], 45,
             "a ball dropped from a window", VIOLET, "ground")
vertical_gif("ex-ball-up.gif", lambda t: 20 * t - 0.5 * G * t ** 2, [0, 1, 2, 3, 4], 20,
             "a ball thrown straight up", GREEN, "your hand (height 0)")


# ----------------------------------------------------------------------------------------------
# Plots to read values from (Plotly)
# ----------------------------------------------------------------------------------------------
def save_plotly(name, data, xt, yt, extra=None):
    lay = {"xaxis": {"title": {"text": xt}}, "yaxis": {"title": {"text": yt}}, "showlegend": False}
    if extra: lay.update(extra)
    json.dump({"data": data, "layout": lay}, open(OUT / name, "w"))

# A bus on a straight street: position–time graph made of straight pieces
tb = [0, 20, 50, 80, 100]; xb = [0, 200, 200, 500, 300]
tb_all = np.arange(0, 101, 5); xb_all = np.interp(tb_all, tb, xb)
save_plotly("ex-bus-position.json", [
    {"type": "scatter", "mode": "lines", "x": tb, "y": xb, "line": {"color": GOLD, "width": 3}, "hoverinfo": "skip"},
    {"type": "scatter", "mode": "markers", "x": tb_all.tolist(), "y": xb_all.tolist(), "marker": {"color": GOLD, "size": 6},
     "hovertemplate": "t = %{x} s<br>x = %{y} m<extra></extra>"},
], "time t (s)", "position x (m)", {"xaxis": {"title": {"text": "time t (s)"}, "dtick": 10}, "yaxis": {"title": {"text": "position x (m)"}, "dtick": 100}})

# A scooter: velocity–time graph
ts_ = [0, 3, 8, 10]; vs_ = [0, 6, 6, 0]
ts_all = np.arange(0, 10.5, 0.5); vs_all = np.interp(ts_all, ts_, vs_)
save_plotly("ex-scooter-velocity.json", [
    {"type": "scatter", "mode": "lines", "x": ts_, "y": vs_, "line": {"color": BLUE, "width": 3}, "hoverinfo": "skip"},
    {"type": "scatter", "mode": "markers", "x": ts_all.tolist(), "y": vs_all.tolist(), "marker": {"color": BLUE, "size": 6},
     "hovertemplate": "t = %{x} s<br>v = %{y} m/s<extra></extra>"},
], "time t (s)", "velocity v (m/s)", {"xaxis": {"title": {"text": "time t (s)"}, "dtick": 1}, "yaxis": {"title": {"text": "velocity v (m/s)"}, "dtick": 1, "range": [0, 7]}})


# ----------------------------------------------------------------------------------------------
# Solution graphs (SVG: vector images, sharp at any size)
# ----------------------------------------------------------------------------------------------
def solution_png(name, panels, figsize=(9, 3.2)):
    """panels: list of (t, y, colour, y label, points t, points y)."""
    fig, axs = plt.subplots(1, len(panels), figsize=figsize)
    for ax, (t, y, c, yl, pt, py) in zip(np.atleast_1d(axs), panels):
        ax.plot(t, y, color=c); ax.scatter(pt, py, color=c, s=22, zorder=3)
        ax.axhline(0, color=MUTED, lw=.8); ax.set_xlabel("time t (s)"); ax.set_ylabel(yl)
    fig.tight_layout(); fig.savefig(OUT / name.replace(".png", ".svg")); plt.close(fig)

t = np.linspace(0, 8, 200); k = np.arange(9)
solution_png("sol-snail.png", [(t, 4 + 3 * t, GOLD, "position d (cm)", k, 4 + 3 * k)], figsize=(5, 3.2))
t = np.linspace(0, 6, 200); k = np.arange(7)
solution_png("sol-car-start.png", [(t, t ** 2, BLUE, "position x (m)", k, k ** 2),
                                   (t, 2 * t, BLUE, "velocity v (m/s)", k[:-1] + 0.5, (k[1:] ** 2 - k[:-1] ** 2))])
t = np.linspace(0, 4, 200); k = np.arange(5)
solution_png("sol-car-brake.png", [(t, 20 * t - 2.5 * t ** 2, RED, "position x (m)", k, 20 * k - 2.5 * k ** 2),
                                   (t, 20 - 5 * t, RED, "velocity v (m/s)", k, 20 - 5 * k)])
t = np.linspace(0, 3, 200); k = np.arange(4)
solution_png("sol-ball-drop.png", [(t, 45 - 5 * t ** 2, VIOLET, "height y (m)", k, 45 - 5 * k ** 2),
                                   (t, -10 * t, VIOLET, "velocity v (m/s)", k, -10 * k)])
t = np.linspace(0, 4, 200); k = np.arange(5)
solution_png("sol-ball-up.png", [(t, 20 * t - 5 * t ** 2, GREEN, "height y (m)", k, 20 * k - 5 * k ** 2),
                                 (t, 20 - 10 * t, GREEN, "velocity v (m/s)", k, 20 - 10 * k),
                                 (t, -10 + 0 * t, GREEN, "acceleration a (m/s²)", k, -10 + 0 * k)], figsize=(11, 3.2))
t = np.linspace(0, 6, 200); k = np.arange(7)
solution_png("sol-function.png", [(t, 5 + 12 * t - 2 * t ** 2, GOLD, "position x (m)", k, 5 + 12 * k - 2 * k ** 2),
                                  (t, 12 - 4 * t, GOLD, "velocity v (m/s)", k, 12 - 4 * k)])
t = np.linspace(0, 10, 300)
xs = np.where(t < 3, t ** 2, np.where(t < 8, 9 + 6 * (t - 3), 39 + 6 * (t - 8) - 1.5 * (t - 8) ** 2))
solution_png("sol-scooter.png", [(t, xs, BLUE, "position x (m)", [0, 3, 8, 10], [0, 9, 39, 45])], figsize=(5, 3.2))
# Exercise 1: Rewsna's second race, the data plotted (not a straight line)
tr = np.arange(9); dr = np.array([0, 100, 250, 450, 450, 450, 600, 900, 1000])
# plain version (question 1) and version with the phases marked (question 4)
PHASES = [(0, 3, "accelerates", GREEN), (3, 5, "at rest", MUTED), (5, 7, "accelerates", GREEN), (7, 8, "decelerates", RED)]
for name, phases in (("sol-rewsna-race.svg", False), ("sol-rewsna-race-phases.svg", True)):
    fig, ax = plt.subplots(figsize=(9, 4.3))
    ax.grid(alpha=.5)
    if phases:
        for t0, t1_, lab, c in PHASES:
            ax.axvspan(t0, t1_, ymax=0.9, color=c, alpha=.10, lw=0)
            ax.axvline(t0, ymax=0.9, color=c, lw=.8, alpha=.6, ls=":")
            ax.text((t0 + t1_) / 2, 1145, lab, color=c, fontsize=10.5, ha="center", va="center", weight="bold")
    ax.plot(tr, dr, color=GOLD, lw=2.2); ax.scatter(tr, dr, color=GOLD, s=40, zorder=3, edgecolor=BG, linewidth=1.2)
    ax.set_xlim(-0.2, 8.2); ax.set_ylim(-40, 1210 if phases else 1060); ax.set_xticks(range(9))
    ax.set_xlabel("time t (s)"); ax.set_ylabel("position d (m)")
    fig.tight_layout(); fig.savefig(OUT / name); plt.close(fig)
print("ok")
