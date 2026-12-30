"""
Manage the Physics book and the Research notes from the terminal.

Every chapter / note has its own folder with ONE Markdown file of the same name,
plus a figures/ folder (and, if you like, a make_figures.py script):

    content/research/articles/<slug>/<slug>.md
    content/physics/<n>-<topic>/<slug>/<slug>.md        e.g. content/physics/1-movement/projectile-motion/

Its details (title, summary, date, tags…) live in a small header at the top of the file,
between two '---' lines. For physics, the topic is the folder the chapter sits in.
This script reads those headers and writes the index.json files the website uses,
so you never edit JSON by hand.

    python3 tools/content.py new research "Why is the Moon red?" --kind Story
    python3 tools/content.py new physics "Newton's laws" --level movement
    python3 tools/content.py new research "Faraday rotation" --figures   # also a Python figure script
    python3 tools/content.py list          # everything, with draft / published status
    python3 tools/content.py build         # rewrite the index.json files (run before pushing)
    python3 tools/content.py serve         # preview at http://localhost:8000 (drafts included)

Only the standard library is used, so it runs with any Python 3.8+.
"""
import argparse
import datetime as dt
import http.server
import json
import re
import sys
import unicodedata
import webbrowser
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
CONTENT = ROOT / "content"
TEMPLATES = Path(__file__).resolve().parent / "templates"
KINDS = ["Topic", "Paper overview", "Story"]


# ----------------------------------------------------------------------------
# Header ("front matter") reading
# ----------------------------------------------------------------------------
def split_front_matter(text):
    """Return (header dict, body). Files without a header get ({}, text)."""
    m = re.match(r"^---[ \t]*\r?\n(.*?)\r?\n---[ \t]*\r?\n?", text, re.S)
    if not m:
        return {}, text
    return parse_header(m.group(1)), text[m.end():]


def parse_header(block):
    """Tiny YAML-like parser: 'key: value' lines, plus one level of indented sub-keys
    (used for 'paper:'). Text after two spaces and a '#' is a comment."""
    data, parent = {}, None
    for raw in block.splitlines():
        line = re.sub(r"\s{2,}#.*$", "", raw.rstrip())
        if not line.strip() or line.lstrip().startswith("#"):
            continue
        indented = line[0] in " \t"
        key, sep, value = line.strip().partition(":")
        if not sep:
            raise ValueError(f"header line without ':' → {raw.strip()!r}")
        key, value = key.strip(), clean(value.strip())
        if indented and parent is not None:
            data[parent][key] = value
        elif value == "":
            data[key], parent = {}, key
        else:
            data[key], parent = value, None
    return data


def clean(v):
    if len(v) >= 2 and v[0] == v[-1] and v[0] in "\"'":
        return v[1:-1]
    return v


def as_bool(v):
    return str(v).strip().lower() in ("yes", "true", "1", "on")


def as_tags(v):
    if isinstance(v, list):
        return v
    return [t.strip() for t in str(v or "").strip("[]").split(",") if t.strip()]


# ----------------------------------------------------------------------------
# Collect entries
# ----------------------------------------------------------------------------
def article_files(collection):
    """Every <folder>/<folder>.md under content/<collection>/ (an article and its folder share a name)."""
    root = CONTENT / collection
    return sorted(p for p in root.rglob("*.md") if p.stem == p.parent.name and not p.name.startswith("_"))


def level_folders():
    """{'movement': Path('content/physics/1-movement'), …} from levels.json."""
    levels = json.loads((CONTENT / "physics" / "levels.json").read_text(encoding="utf-8"))["levels"]
    return {lv["id"]: CONTENT / "physics" / f"{lv['number']}-{lv['id']}" for lv in levels}


def read_entries(collection):
    out, problems = [], []
    folders = {v: k for k, v in level_folders().items()} if collection == "physics" else {}
    stray = [p for p in (CONTENT / collection).rglob("*.md") if p.stem != p.parent.name and not p.name.startswith("_")]
    for p in stray:
        problems.append(f"{p.relative_to(ROOT)}: not picked up. Put it in a folder with the same name "
                        f"(…/{p.stem}/{p.name})")
    for path in article_files(collection):
        text = path.read_text(encoding="utf-8")
        try:
            meta, body = split_front_matter(text)
        except ValueError as e:
            problems.append(f"{path.name}: {e}")
            continue
        if not meta:
            problems.append(f"{path.name}: no header at the top (the '---' block), skipped")
            continue
        for field in ("title", "summary"):
            if not meta.get(field):
                problems.append(f"{path.name}: missing '{field}:' in the header")
        problems += check_links(path, body)
        meta["slug"] = path.stem
        meta["path"] = path.parent.relative_to(CONTENT / collection).as_posix()
        if collection == "physics":
            lv = folders.get(path.parent.parent)
            if lv is None:
                problems.append(f"{meta['path']}: not inside a topic folder ({', '.join(p.name for p in folders)})")
                continue
            meta["level"] = lv
        meta["_body"] = body
        out.append(meta)
    return out, problems


def check_links(path, body):
    """Warn about images / plot files that don't exist yet."""
    issues = []
    base, name = path.parent, path.name
    for src in re.findall(r"!\[[^\]]*\]\(([^)\s]+)", body):
        if not re.match(r"^(https?:|/|data:)", src) and not (base / src).exists():
            issues.append(f"{name}: image not found → {src}")
    for src in re.findall(r'"src"\s*:\s*"([^"]+)"', body):
        if not (base / src).exists():
            issues.append(f"{name}: plot data not found → {src}")
    return issues


def count_exercises(body):
    return len(re.findall(r"^:::\s*exercise\b", body, re.M))


def order_key(e):
    try:
        return float(e.get("order", 999))
    except ValueError:
        return 999


def research_index(include_drafts=False):
    entries, problems = read_entries("research")
    items = []
    for e in entries:
        draft = as_bool(e.get("draft", "no"))
        if draft and not include_drafts:
            continue
        kind = e.get("kind", "Topic")
        if kind not in KINDS:
            problems.append(f"{e['slug']}.md: kind '{kind}' is unusual (expected one of {', '.join(KINDS)})")
        item = {
            "slug": e["slug"],
            "path": e["path"],
            "kind": kind,
            "date": str(e.get("date", "")),
            "title": e.get("title", e["slug"]),
            "summary": e.get("summary", ""),
            "tags": as_tags(e.get("tags")),
        }
        if draft:
            item["draft"] = True          # only in the local preview; build leaves drafts out
        if isinstance(e.get("paper"), dict) and e["paper"].get("title"):
            item["paper"] = e["paper"]
        item["_order"] = order_key(e)
        items.append(item)
    # newest first; for the same date, the 'order:' number decides
    items.sort(key=lambda x: x["_order"])
    items.sort(key=lambda x: x["date"], reverse=True)
    for x in items:
        x.pop("_order")
    return items, problems


def physics_index(include_drafts=False):
    levels_file = CONTENT / "physics" / "levels.json"
    book = json.loads(levels_file.read_text(encoding="utf-8"))
    ids = {lv["id"]: lv for lv in book["levels"]}
    for lv in book["levels"]:
        lv["chapters"] = []
    entries, problems = read_entries("physics")
    for e in entries:
        draft = as_bool(e.get("draft", "no"))
        if draft and not include_drafts:
            continue
        lv = ids[e["level"]]
        ch = {
            "slug": e["slug"],
            "path": e["path"],
            "title": e.get("title", e["slug"]),
            "summary": e.get("summary", ""),
        }
        n = count_exercises(e["_body"])
        if n:
            ch["exercises"] = n
        if e.get("media"):
            ch["media"] = e["media"]
        if e.get("date"):
            ch["date"] = str(e["date"])
        if draft:
            ch["draft"] = True
        if str(e.get("status", "")).lower() == "soon":
            ch["status"] = "soon"
        ch["_order"] = order_key(e)
        lv["chapters"].append(ch)
    for lv in book["levels"]:
        lv["chapters"].sort(key=lambda c: c["_order"])
        for c in lv["chapters"]:
            c.pop("_order")
    return book, problems


def dump(obj):
    return json.dumps(obj, indent=2, ensure_ascii=False) + "\n"


def build(quiet=False):
    research, p1 = research_index()
    physics, p2 = physics_index()
    (CONTENT / "research" / "index.json").write_text(dump(research), encoding="utf-8")
    (CONTENT / "physics" / "index.json").write_text(dump(physics), encoding="utf-8")
    problems = p1 + p2
    if not quiet:
        n_ch = sum(len(lv["chapters"]) for lv in physics["levels"])
        print(f"✓ Research: {len(research)} published notes  →  content/research/index.json")
        print(f"✓ Physics:  {n_ch} published chapters    →  content/physics/index.json")
    for p in problems:
        print("  ⚠ " + p)
    return problems


# ----------------------------------------------------------------------------
# Commands
# ----------------------------------------------------------------------------
def slugify(title):
    s = unicodedata.normalize("NFKD", title).encode("ascii", "ignore").decode()
    return re.sub(r"[^a-z0-9]+", "-", s.lower()).strip("-")


def cmd_new(args):
    coll = args.collection
    slug = args.slug or slugify(args.title)
    existing = [p for c in ("research", "physics") for p in article_files(c) if p.stem == slug]
    if existing:
        sys.exit(f"✗ {existing[0].relative_to(ROOT)} already exists. Pick another title or use --slug.")
    today = dt.date.today().isoformat()
    tpl = (TEMPLATES / f"{coll}.md").read_text(encoding="utf-8")
    fields = {"title": args.title, "date": today, "slug": slug}

    if coll == "research":
        if args.kind not in KINDS:
            sys.exit(f"✗ --kind must be one of: {', '.join(KINDS)}")
        fields["kind"] = args.kind
        paper = ("paper:\n  title: \n  authors: \n  venue: \n  year: \n  url: \n  arxiv: \n"
                 if args.kind == "Paper overview" else "")
        fields["paper"] = paper
        folder = CONTENT / "research" / "articles" / slug
    else:
        lf = level_folders()
        if args.level not in lf:
            sys.exit(f"✗ --level must be one of: {', '.join(lf)}")
        same = [e for e in read_entries("physics")[0] if e.get("level") == args.level]
        folder = lf[args.level] / slug
        fields["order"] = str(int(max([order_key(e) for e in same if order_key(e) < 999] or [0])) + 1)

    text = tpl
    for k, v in fields.items():
        text = text.replace("{{" + k + "}}", v)
    (folder / "figures").mkdir(parents=True, exist_ok=True)
    path = folder / f"{slug}.md"
    path.write_text(text, encoding="utf-8")
    print(f"✓ Created {folder.relative_to(ROOT)}/")
    print(f"    {slug}.md      ← write here (draft: yes, so it isn't public yet)")
    print(f"    figures/       ← its images and plot files")

    if args.figures:
        script = folder / "make_figures.py"
        s = (TEMPLATES / "figures.py").read_text(encoding="utf-8")
        script.write_text(s.replace("{{slug}}", slug), encoding="utf-8")
        print(f"    make_figures.py ← Python that draws them:  python3 \"{script.relative_to(ROOT)}\"")

    print("\nNext: write the text, preview with  python3 tools/content.py serve,")
    print("then set 'draft: no' in the header and run  python3 tools/content.py build  before pushing.")


def cmd_list(_args):
    for coll in ("physics", "research"):
        entries, _ = read_entries(coll)
        print(f"\n{coll.upper()}")
        if coll == "physics":
            entries.sort(key=lambda e: (e["path"].split("/")[0], order_key(e)))
        else:
            entries.sort(key=lambda e: str(e.get("date", "")), reverse=True)
        for e in entries:
            state = "draft    " if as_bool(e.get("draft", "no")) else "published"
            print(f"  {state}  {str(e.get('date', '')):10}  {e.get('kind', ''):15} content/{coll}/{e['path']}/")


def cmd_build(_args):
    problems = build()
    if problems:
        print("\nFix the ⚠ lines above if they matter (the site is still built).")


def cmd_serve(args):
    build()

    class Handler(http.server.SimpleHTTPRequestHandler):
        """Serves the site; the two index.json files are rebuilt on every request
        (drafts included, with a 'Draft' tag in the lists) so a browser refresh shows your edits."""
        def __init__(self, *a, **kw):
            super().__init__(*a, directory=str(ROOT), **kw)

        def do_GET(self):
            path = self.path.split("?")[0]
            live = {"/content/research/index.json": lambda: research_index(True)[0],
                    "/content/physics/index.json": lambda: physics_index(True)[0]}
            if path in live:
                try:
                    body = dump(live[path]()).encode()
                except Exception as e:  # keep serving even if a header is broken
                    print("  ⚠", e)
                    return super().do_GET()
                self.send_response(200)
                self.send_header("Content-Type", "application/json; charset=utf-8")
                self.send_header("Cache-Control", "no-store")
                self.send_header("Content-Length", str(len(body)))
                self.end_headers()
                self.wfile.write(body)
                return
            super().do_GET()

        def end_headers(self):
            self.send_header("Cache-Control", "no-store")
            super().end_headers()

        def log_message(self, *a):
            pass

    url = f"http://localhost:{args.port}"
    print(f"\nPreview at {url}  (drafts show a 'Draft' tag in the lists; Ctrl+C to stop)")
    if not args.no_browser:
        webbrowser.open(url)
    try:
        http.server.ThreadingHTTPServer(("", args.port), Handler).serve_forever()
    except KeyboardInterrupt:
        print("\nStopped. Remember: python3 tools/content.py build  before pushing.")


def main():
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = p.add_subparsers(dest="cmd", required=True)

    n = sub.add_parser("new", help="start a new chapter or research note")
    n.add_argument("collection", choices=["physics", "research"])
    n.add_argument("title")
    n.add_argument("--kind", default="Topic", help="research only: Topic, 'Paper overview' or Story")
    n.add_argument("--level", default="movement", help="physics only: which topic folder it goes in (maths, movement, thermodynamics, …)")
    n.add_argument("--slug", help="file name (default: made from the title)")
    n.add_argument("--figures", action="store_true", help="also create a Python script for its figures")
    n.set_defaults(func=cmd_new)

    sub.add_parser("list", help="show every chapter and note").set_defaults(func=cmd_list)
    sub.add_parser("build", help="rewrite the index.json files").set_defaults(func=cmd_build)

    s = sub.add_parser("serve", help="build, then preview locally")
    s.add_argument("--port", type=int, default=8000)
    s.add_argument("--no-browser", action="store_true")
    s.set_defaults(func=cmd_serve)

    args = p.parse_args()
    args.func(args)


if __name__ == "__main__":
    main()
