"""Figures for the chapter 'Motion in one dimension' (Rewsna the snail).
    python tools/make_motion_figures.py"""
import json, sys
from pathlib import Path
import numpy as np
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from matplotlib.animation import FuncAnimation, PillowWriter
sys.path.append(str(Path(__file__).parent))
from figures import dark_style, BG, TEXT, MUTED, BLUE, GOLD, VIOLET, GREEN
from figures import article_figures
OUT = article_figures("motion-in-one-dimension")
RED = "#ff8a7a"

t1 = np.arange(11); d1 = np.array([0, 120, 400, 900, 1000, 1050, 1150, 1800, 1800, 1800, 2500])   # non-uniform
V_UNIFORM = 150                                                                                   # m/s, chapter table and blue snail
t2 = np.arange(11);  d2 = V_UNIFORM * t2                                                          # uniform: table and plot, 0–10 s (0–1500 m)
K_ACC = 25                                                                                        # d = 25 t²  →  v = 50 t, a = 50 m/s²
t3 = np.arange(11); d3 = K_ACC * t3 ** 2                                                         # uniformly accelerated, 0–10 s
tt = np.linspace(0, 10, 201)

def pts(x, y, c, name, unit="m"):
    return {"type": "scatter", "mode": "markers", "x": x.tolist(), "y": y.tolist(), "name": name,
            "marker": {"color": c, "size": 10, "line": {"color": "#05060a", "width": 1}},
            "hovertemplate": "t = %{x} s<br>" + ("d" if unit == "m" else "v") + f" = %{{y}} {unit}<extra></extra>"}
def curve(x, y, c, name, dash=None, w=2.5, show=True):
    d = {"type": "scatter", "mode": "lines", "x": np.round(x, 3).tolist(), "y": np.round(y, 3).tolist(), "name": name,
         "line": {"color": c, "width": w}, "hoverinfo": "skip", "showlegend": show}
    if dash: d["line"]["dash"] = dash
    return d
def save(name, data, xt="time t (s)", yt="distance d (m)", extra=None):
    lay = {"xaxis": {"title": {"text": xt}}, "yaxis": {"title": {"text": yt}}}
    if extra: lay.update(extra)
    json.dump({"data": data, "layout": lay}, open(OUT / name, "w"))

# 1. Non-uniform motion: the measured positions
seg = [(0, 2, "speeds up"), (2, 3, "fast"), (3, 6, "slows down"), (6, 7, "sprint"), (7, 9, "stopped"), (9, 10, "final dash")]
save("motion-nonuniform.json", [curve(t1, d1, MUTED, "joined points", dash="dot", w=1.5, show=False), pts(t1, d1, GOLD, "measured position")],
     extra={"annotations": [{"x": 2, "y": 400, "text": "speeds up", "showarrow": True, "ay": -45, "ax": -35, "font": {"color": TEXT}, "arrowcolor": MUTED},
                            {"x": 6.5, "y": 1475, "text": "speeds up again", "showarrow": True, "ay": -40, "ax": -55, "font": {"color": TEXT}, "arrowcolor": MUTED},
                            {"x": 4.5, "y": 1025, "text": "slows down", "showarrow": True, "ay": -45, "ax": -30, "font": {"color": TEXT}, "arrowcolor": MUTED},
                             {"x": 8, "y": 1800, "text": "stopped", "showarrow": True, "ay": -35, "ax": -40, "font": {"color": TEXT}, "arrowcolor": MUTED}]})

# 2. Uniform motion: d = 150 t
tu = np.linspace(0, 10, 200)
save("motion-uniform.json", [curve(tu, V_UNIFORM * tu, BLUE, f"d(t) = {V_UNIFORM} t"), pts(t2, d2, GOLD, "measured position")])

# 3. Uniformly accelerated: d = 25 t² (the tangent that follows the mouse is drawn by the site: "tangent" in the Markdown)
save("motion-accelerated.json", [curve(tt, K_ACC * tt ** 2, BLUE, f"d(t) = {K_ACC} t²"), pts(t3, d3, GOLD, "measured position")])

# 3b. The limit: a secant from t0 to t0 + Δt turns into the tangent as Δt shrinks (slider)
T0 = 4.0
dd = lambda t: K_ACC * t ** 2
D0, V0 = dd(T0), 2 * K_ACC * T0                                      # position and true velocity at t0
X0, X1, Y0, Y1 = 0, 10, -150, 2600                                   # fixed axes
DTS = [5, 4, 3, 2, 1.5, 1, 0.5, 0.25, 0.1, 0.01]

def limit_state(h):
    t1, d1_ = T0 + h, dd(T0 + h); m = (d1_ - D0) / h                   # secant slope = Δd/Δt
    data = {
        "x": [[X0, X1], [T0, t1, t1], [T0, T0, None, t1, t1], [t1]],
        "y": [[D0 + m * (X0 - T0), D0 + m * (X1 - T0)], [D0, D0, d1_], [Y0, D0, None, Y0, d1_], [d1_]],
    }
    ann = [
        {"x": (T0 + t1) / 2, "y": D0, "yshift": -16, "text": "Δt", "showarrow": False, "font": {"color": RED, "size": 14}},
        {"x": t1, "y": (D0 + d1_) / 2, "xshift": 20, "text": "Δd", "showarrow": False, "font": {"color": RED, "size": 14}},
        {"x": T0, "y": D0, "xshift": -34, "yshift": 14, "text": "d(t₀)", "showarrow": False, "font": {"color": GOLD, "size": 14}},
        {"xref": "paper", "yref": "paper", "x": 0.02, "y": 0.97, "xanchor": "left", "yanchor": "top", "align": "left", "showarrow": False,
         "text": (f"<b>Δt = {h:g} s</b><br>Δd = {f'{d1_ - D0:,.4f}'.rstrip('0').rstrip('.')} m<br>"
                  f"<span style='color:{RED}'>average velocity Δd/Δt = {f'{m:,.4f}'.rstrip('0').rstrip('.')} m/s</span><br>"
                  f"<span style='color:{GOLD}'>instantaneous velocity v(t₀) = {V0:g} m/s</span>"),
         "font": {"color": TEXT, "size": 13, "family": "JetBrains Mono, monospace"},
         "bgcolor": "rgba(10,12,20,.88)", "bordercolor": "rgba(160,175,255,.35)", "borderwidth": 1, "borderpad": 8},
    ]
    return data, ann

d_first, a_first = limit_state(DTS[0])
traces = [
    curve(tt, dd(tt), BLUE, f"d(t) = {K_ACC} t²"),
    {"type": "scatter", "mode": "lines", "x": [X0, X1], "y": [D0 + V0 * (X0 - T0), D0 + V0 * (X1 - T0)], "name": "tangent at t₀",
     "line": {"color": GOLD, "width": 2, "dash": "dash"}, "hoverinfo": "skip"},
    {"type": "scatter", "mode": "lines", "x": d_first["x"][0], "y": d_first["y"][0], "name": "secant", "line": {"color": RED, "width": 2.5}, "hoverinfo": "skip"},
    {"type": "scatter", "mode": "lines", "x": d_first["x"][1], "y": d_first["y"][1], "line": {"color": RED, "width": 1.5}, "hoverinfo": "skip", "showlegend": False},
    {"type": "scatter", "mode": "lines", "x": d_first["x"][2], "y": d_first["y"][2], "line": {"color": MUTED, "width": 1, "dash": "dot"}, "hoverinfo": "skip", "showlegend": False},
    {"type": "scatter", "mode": "markers", "x": d_first["x"][3], "y": d_first["y"][3], "marker": {"color": RED, "size": 11, "line": {"color": "#05060a", "width": 1}},
     "hoverinfo": "skip", "showlegend": False},
    {"type": "scatter", "mode": "markers", "x": [T0], "y": [D0], "marker": {"color": GOLD, "size": 12, "line": {"color": "#05060a", "width": 1}},
     "hoverinfo": "skip", "showlegend": False},
]
steps = []
for h in DTS:
    dat, ann = limit_state(h)
    steps.append({"label": f"{h:g} s", "method": "update", "args": [dat, {"annotations": ann}, [2, 3, 4, 5]]})
save("motion-limit.json", traces, extra={
    "annotations": a_first, "hovermode": False,
    "xaxis": {"title": {"text": "time t (s)"}, "range": [X0, X1], "tickvals": [0, 2, T0, 6, 8, 10], "ticktext": ["0", "2", "t₀ = 4", "6", "8", "10"]},
    "yaxis": {"title": {"text": "distance d (m)"}, "range": [Y0, Y1]},
    "sliders": [{"active": 0, "steps": steps, "currentvalue": {"prefix": "Δt = ", "font": {"color": TEXT}}, "pad": {"t": 50},
                 "font": {"color": MUTED}, "bgcolor": "rgba(160,175,255,.15)", "activebgcolor": RED, "bordercolor": "rgba(160,175,255,.3)"}]})

# 4. Velocity of the accelerated snail: v = 50 t
save("motion-velocity.json", [curve(tt, 2 * K_ACC * tt, VIOLET, f"v(t) = {2 * K_ACC} t"), pts(t3, 2 * K_ACC * t3, GOLD, "slope of each tangent", unit="m/s")],
     yt="velocity v (m/s)")

# 4b. Position, velocity and acceleration of the same motion, switched with buttons
A_ACC = 2 * K_ACC
views = [  # (button, curve y, points y, colour, name, unit, axis title, y range)
    ("Position d(t)", K_ACC * tt ** 2, K_ACC * t3 ** 2, GOLD, f"d(t) = {K_ACC} t²", "m", "position d (m)", [-100, 2650]),
    ("Velocity v(t)", A_ACC * tt, A_ACC * t3, VIOLET, f"v(t) = {A_ACC} t", "m/s", "velocity v (m/s)", [-20, 530]),
    ("Acceleration a(t)", A_ACC + 0 * tt, A_ACC + 0 * t3, GREEN, f"a(t) = {A_ACC}", "m/s²", "acceleration a (m/s²)", [0, 80]),
]
traces, buttons = [], []
for j, (lab, yc, yp, c, name, unit, yt, yr) in enumerate(views):
    cv = curve(tt, yc, c, name); cv["visible"] = j == 0
    p = pts(t3, yp, c, name, unit=unit); p["visible"] = j == 0; p["showlegend"] = False
    sym = name[0]
    p["hovertemplate"] = f"t = %{{x}} s<br>{sym} = %{{y}} {unit}<extra></extra>"
    traces += [cv, p]
for j, (lab, yc, yp, c, name, unit, yt, yr) in enumerate(views):
    vis = [k // 2 == j for k in range(2 * len(views))]
    buttons.append({"label": lab, "method": "update",
                    "args": [{"visible": vis}, {"yaxis.title.text": yt, "yaxis.range": yr}]})
save("motion-dva.json", traces, yt=views[0][6], extra={
    "yaxis": {"title": {"text": views[0][6]}, "range": views[0][7]},
    "xaxis": {"title": {"text": "time t (s)"}, "range": [-0.3, 10.3]},
    "legend": {"x": 0.02, "y": 0.98},
    "margin": {"t": 70},
    "updatemenus": [{"type": "buttons", "direction": "right", "active": 0, "buttons": buttons,
                     "x": 0.5, "xanchor": "center", "y": 1.13, "yanchor": "bottom", "showactive": True,
                     "font": {"color": "#05060a"}, "bgcolor": "rgba(160,175,255,.55)", "bordercolor": "rgba(160,175,255,.3)"}]})

# 5. Distance as a sum of v·Δt: rectangles that approach the area under v(t) as Δt shrinks,
#    and a last step (Δt → 0) where the whole triangle is filled and its area is written out
DTS_R = [1.0, 0.5, 0.25, 0.1]
V_END = 2 * K_ACC * 10
traces = [curve(tt, 2 * K_ACC * tt, VIOLET, f"v(t) = {2 * K_ACC} t")]
for j, dt in enumerate(DTS_R):
    ti = np.arange(0, 10, dt); vi = 2 * K_ACC * ti; total = float((vi * dt).sum())
    traces.append({"type": "bar", "x": (ti + dt / 2).tolist(), "y": vi.tolist(), "width": [dt * 0.98] * len(ti),
                   "marker": {"color": "rgba(243,200,139,.45)", "line": {"color": GOLD, "width": 1}},
                   "name": f"Σ v(tᵢ) Δt = {total:.0f} m", "visible": j == 0, "hoverinfo": "skip"})
traces.append({"type": "scatter", "mode": "lines", "x": [0, 10, 10, 0], "y": [0, V_END, 0, 0], "fill": "toself",
               "fillcolor": "rgba(243,200,139,.45)", "line": {"color": GOLD, "width": 1.5},
               "name": f"area = {int(K_ACC * 100)} m", "visible": False, "hoverinfo": "skip"})
area_note = [{"x": 6.6, "y": 120, "xref": "x", "yref": "y", "showarrow": False, "align": "center",
              "text": f"area of the triangle<br><b>d = ½ × 10 s × {V_END} m/s = {int(K_ACC * 100)} m</b>",
              "font": {"color": TEXT, "size": 15}, "bgcolor": "rgba(5,6,10,.75)", "bordercolor": GOLD, "borderwidth": 1, "borderpad": 8}]
n = len(DTS_R) + 1
steps = []
for j, dt in enumerate(DTS_R):
    vis = [True] + [k == j for k in range(n)]
    steps.append({"label": f"Δt = {dt} s", "method": "update", "args": [{"visible": vis}, {"annotations": []}]})
steps.append({"label": "Δt → 0", "method": "update", "args": [{"visible": [True] + [k == n - 1 for k in range(n)]}, {"annotations": area_note}]})
save("motion-riemann.json", traces, yt="velocity v (m/s)",
     extra={"sliders": [{"active": 0, "steps": steps, "currentvalue": {"prefix": "", "font": {"color": TEXT}}, "pad": {"t": 50},
                         "font": {"color": MUTED}, "bgcolor": "rgba(160,175,255,.15)", "activebgcolor": GOLD, "bordercolor": "rgba(160,175,255,.3)"}],
            "xaxis": {"title": {"text": "time t (s)"}, "range": [-0.2, 10.4]}, "yaxis": {"title": {"text": "velocity v (m/s)"}, "range": [0, 530]},
            "bargap": 0, "legend": {"x": 0, "y": 1.02, "yanchor": "bottom"}})

# 6. Animation: three snails that all cover 2500 m in 10 s, in three different ways, leaving a mark every second
dark_style()
fig, ax = plt.subplots(figsize=(8, 3.6)); fig.patch.set_facecolor(BG); fig.subplots_adjust(0.02, 0.02, 0.98, 0.98)
from scipy.interpolate import PchipInterpolator
L = 2500                                                               # every track: 0–2500 m
lanes = [  # (label, position d(t) in metres, time it reaches 2500 m, colour)
    ("non-uniform motion: speeds up, brakes, stops", PchipInterpolator(t1, d1), 10, GOLD),   # the measured data, smoothed
    (f"uniform motion: d = {V_UNIFORM} t", lambda t: V_UNIFORM * t, L / V_UNIFORM, BLUE),                         # same speed all the time
    (f"uniformly accelerated: d = {K_ACC} t²", lambda t: K_ACC * t ** 2, (L / K_ACC) ** 0.5, VIOLET),                 # faster every second
]
T = max(end for _, _, end, _ in lanes) + 0.8                            # until the slowest one arrives, plus a short pause
FPS = 15; F = int(T * FPS)
from matplotlib.patches import Ellipse, Circle
# The axes stretch x and y differently, so sizes are given in inches and converted to data units.
KX = (1.06 + 0.11) / (8 * 0.96); KY = (2.9 + 0.7) / (3.6 * 0.96)
BODY, SPIRAL = "#e3d9c6", "#1a1d2b"

def snail(x, y, c, phase):
    """A snail facing right, its foot resting on the track at height y, its nose at x."""
    s = 1 + 0.04 * np.sin(phase)                                   # gentle stretch as it crawls
    ax.add_patch(Ellipse((x - 0.27 * KX, y + 0.07 * KY), 0.62 * s * KX, 0.12 * KY, color=BODY, zorder=3))   # foot
    ax.add_patch(Ellipse((x - 0.02 * KX, y + 0.13 * KY), 0.13 * KX, 0.15 * KY, color=BODY, zorder=3))       # head
    for dx, top in ((0.0, 0.36), (0.05, 0.33)):                                                              # eye stalks
        ex, ey = x + dx * KX + 0.03 * KX, y + top * KY
        ax.plot([x - 0.01 * KX, ex], [y + 0.17 * KY, ey], color=BODY, lw=1.6, solid_capstyle="round", zorder=3)
        ax.add_patch(Ellipse((ex, ey), 0.045 * KX, 0.045 * KY, color=BODY, zorder=4))
    cx, cy, r = x - 0.34 * KX, y + 0.26 * KY, 0.17                                                          # shell
    ax.add_patch(Ellipse((cx, cy), 2 * r * KX, 2 * r * KY, color=c, zorder=4))
    th = np.linspace(0, 3.2 * np.pi, 120); rr = r * 0.85 * (1 - th / (3.6 * np.pi))
    ax.plot(cx + rr * np.cos(th + 0.6) * KX, cy + rr * np.sin(th + 0.6) * KY, color=SPIRAL, lw=1.3, alpha=0.7, zorder=5)

def draw(i):
    t = T * i / (F - 1); ax.clear(); ax.set_facecolor(BG)
    for k, (lab, d, end, c) in enumerate(lanes):
        tc = min(t, end)                                               # after arriving, it waits at the end
        y = 2.2 - 1.1 * k; x = float(d(tc)) / L
        ax.plot([0, 1], [y, y], color=MUTED, lw=.8)
        for q in (0, 0.5, 1): ax.plot([q, q], [y - .05, y + .05], color=MUTED, lw=.8); ax.text(q, y - 0.2, f"{q * L:.0f} m", color=MUTED, fontsize=8, ha="center")
        marks = np.arange(0, np.floor(tc) + 1); ax.scatter(np.asarray(d(marks), float) / L, [y] * len(marks), s=18, color=c, alpha=.55, zorder=2)
        snail(x, y, c, x * 60)                                         # it only wiggles while it moves
        ax.text(0, y + 0.52, lab, color=c, fontsize=10.5)
    ax.text(1.0, -0.55, f"t = {min(t, T - 0.8):4.1f} s", color=TEXT, fontsize=11, ha="right", family="monospace")
    ax.text(0, -0.55, "dots: position every second", color=MUTED, fontsize=9)
    ax.set_xlim(-0.11, 1.06); ax.set_ylim(-0.7, 2.9); ax.axis("off")
anim = FuncAnimation(fig, draw, frames=F)
anim.save(OUT / "snails.gif", writer=PillowWriter(fps=FPS), dpi=80, savefig_kwargs={"facecolor": BG})
print("ok")

# 7. Animation: only the uniformly accelerated snail (the bottom lane of snails.gif), for the accelerated-motion section
fig, ax = plt.subplots(figsize=(8, 1.9)); fig.patch.set_facecolor(BG); fig.subplots_adjust(0.02, 0.02, 0.98, 0.98)
Y0, Y1 = -0.62, 0.85
KX = (1.06 + 0.11) / (8 * 0.96); KY = (Y1 - Y0) / (1.9 * 0.96)        # same snail size as in snails.gif
lab, d, end, c = lanes[2]
T = end + 1.2; F = int(T * FPS)

def draw_acc(i):
    t = T * i / (F - 1); ax.clear(); ax.set_facecolor(BG)
    tc = min(t, end); x = float(d(tc)) / L
    ax.plot([0, 1], [0, 0], color=MUTED, lw=.8)
    for q in (0, 0.5, 1): ax.plot([q, q], [-.05, .05], color=MUTED, lw=.8); ax.text(q, -0.2, f"{q * L:.0f} m", color=MUTED, fontsize=8, ha="center")
    marks = np.arange(0, np.floor(tc) + 1); ax.scatter(np.asarray(d(marks), float) / L, [0] * len(marks), s=18, color=c, alpha=.55, zorder=2)
    snail(x, 0, c, x * 60)
    ax.text(0, 0.52, lab, color=c, fontsize=10.5)
    ax.text(1.0, -0.5, f"t = {tc:4.1f} s", color=TEXT, fontsize=11, ha="right", family="monospace")
    ax.text(0, -0.5, "dots: position every second", color=MUTED, fontsize=9)
    ax.set_xlim(-0.11, 1.06); ax.set_ylim(Y0, Y1); ax.axis("off")
anim = FuncAnimation(fig, draw_acc, frames=F)
anim.save(OUT / "snail-accelerated.gif", writer=PillowWriter(fps=FPS), dpi=80, savefig_kwargs={"facecolor": BG})
print("ok")

