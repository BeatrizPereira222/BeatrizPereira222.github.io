"""Figures for {{slug}}.md (this folder). They are saved into ./figures/

Run it from anywhere:   python3 make_figures.py
(using the project's .venv:  .venv/bin/python <path to this file>)
"""
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = next(p for p in HERE.parents if (p / "tools" / "figures.py").exists())
sys.path.append(str(ROOT / "tools"))
import numpy as np
import matplotlib.pyplot as plt
from figures import dark_style, save_png, save_gif, save_plot_json

OUT = HERE / "figures"
OUT.mkdir(exist_ok=True)
dark_style()

# --- Static figure → ![...](figures/{{slug}}.png "Caption") ---------------
x = np.linspace(0, 2 * np.pi, 400)
fig, ax = plt.subplots(figsize=(7, 4))
ax.plot(x, np.sin(x), label=r"$\sin x$")
ax.set_xlabel(r"$x$")
ax.legend()
save_png(fig, OUT / "{{slug}}.png")

# --- Interactive plot → ```plot {"src": "figures/{{slug}}.json"} ``` -------
save_plot_json(
    [{"x": x, "y": np.cos(x), "name": "cos x", "mode": "lines"}],
    {"xaxis": {"title": {"text": "x"}}, "yaxis": {"title": {"text": "y"}}},
    OUT / "{{slug}}.json",
)
print("Figures saved in", OUT)
