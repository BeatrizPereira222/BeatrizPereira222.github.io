# Beatriz Pereira · physics, astrophysics & science communication

A dark, astronomy-themed site with the menu on top and one long page to scroll through.
Plain HTML/CSS/JS, so it runs on GitHub Pages with no build step.

## Where everything is: one folder per tab
```
content/
  home/        site.json (links, contact, photo) · projects.json
  about/       timeline.json (education, timeline, what's next)
  research/    publications.json · posters/ · sky-lab/ (data for the sky simulator)
    articles/
      stokes-parameters/
        stokes-parameters.md     ← the article
        figures/                 ← its images, GIFs and plot files
        make_figures.py          ← (optional) the Python that draws them
      …one folder per article
  physics/     levels.json (the topic names and blurbs)
    1-movement/
      projectile-motion/
        projectile-motion.md
        figures/
    2-thermodynamics/  3-electromagnetism/  4-quantum/  5-particles/  6-sky/
```
The `index.json` files in `content/research/` and `content/physics/` are generated, so don't edit them by hand (see below).
The pages themselves (`index.html`, `research.html`, `physics.html`, `about.html`, `read.html`) stay at the top level so their web addresses don't change;
`assets/` holds the shared styling, scripts, logo and libraries.

Chapters and research notes open in `read.html` (e.g. `read.html?c=physics&s=projectile-motion`),
with a table of contents, previous/next links and shareable URLs.

## Before publishing
- `content/home/site.json`: replace the `YOUR-…` placeholders (LinkedIn, GitHub, ORCID, Patreon).
- `content/about/timeline.json`: replace every `YYYY` and the "replace" places with your real dates and institutions; check the roadmap dates.
- **Your photo:** put it in `assets/img/` (e.g. `portrait.jpg`, square, face centred, about 800×800 px) and set
  `"portrait": "assets/img/portrait.jpg"` in `content/home/site.json`. It appears in the orbit circle in the hero;
  until then the BP monogram shows there.

## Logo
- `assets/img/logo.png`: your BP monogram recoloured for the dark site (the black shadow is now gold). Used in the top bar and hero.
- `assets/img/favicon.png` and `apple-touch-icon.png`: browser tab and phone home-screen icons.
- `assets/img/logo-original.webp`: your original file, untouched.

## Weekly content: the short version
Each chapter or research note is **one folder** holding one Markdown file (same name as the folder) with a small header at the top, plus its `figures/`.
`tools/content.py` reads those headers and writes the `index.json` files for you, so you never touch JSON.

```bash
# 1. Start a post (creates its folder, the .md with a header and example text, as a draft)
python3 tools/content.py new research "Why is the Moon red?" --kind Story      # Topic | "Paper overview" | Story
python3 tools/content.py new physics "Newton's laws" --level movement       # add --figures for a Python figure script

# 2. Write, and preview while you write (refresh the browser to see changes; drafts show a "Draft" tag in the lists)
python3 tools/content.py serve

# 3. Publish: set  draft: no  in the header, then
python3 tools/content.py build
git add -A && git commit -m "New post: Why is the Moon red?" && git push
```

`python3 tools/content.py list` shows every post and whether it is a draft or published.

### The header
```yaml
---
title: Stokes parameters
kind: Topic                 # research: Topic | Paper overview | Story
date: 2026-10-11            # newest first on the site
summary: One or two sentences shown on the card.
tags: Polarimetry, Basics
draft: no                   # yes = hidden on the site, visible in the preview
---
```
Physics chapters belong to the topic folder they sit in (`1-movement/`, `2-thermodynamics/`, …), so to move a chapter
to another topic just move its folder; `order:` sets its position inside the topic. They don't use `kind`/`tags`.
Exercises are counted automatically. Paper overviews add an indented `paper:` block (title, authors, venue, year, url, arxiv).
The level names and blurbs themselves live in `content/physics/levels.json`.

### Writing the text: LaTeX or Markdown, both work
| What | LaTeX style | Markdown style |
|---|---|---|
| Section / subsection | `\section{Title}`, `\subsection{Title}` | `## Title`, `### Title` |
| Inline maths | `\(E = mc^2\)` | `$E = mc^2$` |
| Displayed maths | `\[ ... \]`, `\begin{equation} ... \end{equation}` | `$$ ... $$` |
| Aligned equations | `\begin{align} a &= b \\ c &= d \end{align}` (also `gather`, `multline`, starred) | |
| Bold / italic / code | `\textbf{}`, `\emph{}`, `\textit{}`, `\texttt{}` | `**bold**`, `*italic*`, `` `code` `` |
| Link | `\href{https://…}{text}`, `\url{https://…}` | `[text](https://…)` |
| Image or GIF | | `![alt text](figures/file.gif "Caption shown under it")` |
| Interactive plot from Python | | ` ```plot ` then `{"src": "figures/file.json", "caption": "…", "height": 400}` then ` ``` ` |
| Quick function plot | | ` ```plot ` then `{"fn": [{"y": "sin(x)", "name": "sin x"}], "x": [0, 6.28]}` then ` ``` ` |
| Snail tracking game (shell button → animation, table that turns green, live plot) | | ` ```snailgame ` then `{"title": "…", "unit": "cm", "max": 90, "minor": 5, "major": 10, "tol": 2, "t": [0, 1, 2], "d": [0, 10, 25]}` then ` ``` ` |
| Exercise with hidden solution | | `:::exercise Title` … `:::solution` … `:::` … `:::` |
| Note / warning box | | `:::note Title` … `:::`  or  `:::warning Title` … `:::` |

Maths is rendered with KaTeX (most of amsmath works; `\label` is ignored, `\ref` is not supported).
Write `\%` for a percent sign in LaTeX style; a plain `%` is just a percent sign, not a comment.

## Figures from Python
`--figures` on `new` puts a `make_figures.py` in the article's folder, already set up to save into its `figures/`.
Run it with `.venv/bin/python content/…/<slug>/make_figures.py` (needs `pip install -r requirements.txt` once in the `.venv`).
In other scripts, `article_figures("<slug>")` gives you any article's figures folder, and `share(path, "<other-slug>")` copies a figure
that two articles both use.
It uses the helpers in `tools/figures.py`, which match the site's colours:

```python
from figures import dark_style, save_png, save_gif, save_plot_json
dark_style()                                    # matplotlib in the site's dark style
save_png(fig, OUT / "x.png")                    # static plot     → ![...](figures/x.png "Caption")
save_gif(anim, OUT / "x.gif")                   # FuncAnimation   → ![...](figures/x.gif "Caption")
save_plot_json(traces, layout, OUT / "x.json")  # interactive     → ```plot {"src": "figures/x.json"} ```
```
The older `tools/make_*.py` scripts build the existing figures; `tools/make_sample_figures.py` builds the example figures, so it's a working reference.
`build` warns you if a post points to an image or plot file that doesn't exist.

## Run it locally
`python3 tools/content.py serve` (above), or just `python3 -m http.server 8000` in this folder and open http://localhost:8000.
Double-clicking `index.html` doesn't work: browsers block loading the content files from disk.

## Publish on GitHub Pages
1. Create a repository named **`beatrizpereira222.github.io`** (site at `https://beatrizpereira222.github.io`).
2. Upload the contents of this folder to the repository root, so `index.html` is at the top level.
3. Repository → **Settings → Pages** → Source: *Deploy from a branch* → `main` / `/ (root)` → Save.
4. Wait a minute or two, then visit the URL.

Libraries (marked for Markdown, KaTeX for maths, Plotly for plots) are bundled in `assets/vendor/`,
so nothing depends on outside services. Plotly only downloads on pages that contain a plot.
