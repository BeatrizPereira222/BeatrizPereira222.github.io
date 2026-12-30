/* Snail tracking game: a shell button that opens an interactive exercise.
   The snail moves along a ruler, pausing at every second and leaving a dot.
   The student reads the positions into a table; correct values turn green,
   and a position–time plot is drawn as the table is filled.

   In the Markdown:
     ```snailgame
     {"title": "Track Rewsna", "unit": "cm", "max": 90, "minor": 5, "major": 10, "tol": 2,
      "t": [0, 1, 2, ...], "d": [0, 10, 25, ...]}
     ```
   t and d: the time (s) and position at each mark. tol: how far from the right value still counts as right. */
(function () {
  const NS = "http://www.w3.org/2000/svg";
  const HOLD = 0, MOVE = 1.0;                 // no pause at the marks; one second of motion takes one second
  // Smooth curve through the measured points that never overshoots (monotone cubic, like scipy's PCHIP)
  function pchip(xs, ys) {
    const n = xs.length, h = [], dl = [], m = new Array(n).fill(0);
    for (let i = 0; i < n - 1; i++) { h[i] = xs[i + 1] - xs[i]; dl[i] = (ys[i + 1] - ys[i]) / h[i]; }
    for (let i = 1; i < n - 1; i++) if (dl[i - 1] * dl[i] > 0) { const w1 = 2 * h[i] + h[i - 1], w2 = h[i] + 2 * h[i - 1]; m[i] = (w1 + w2) / (w1 / dl[i - 1] + w2 / dl[i]); }
    if (n > 1) { m[0] = dl[0]; m[n - 1] = dl[n - 2]; }
    return (x) => {
      let i = 0; while (i < n - 2 && x > xs[i + 1]) i++;
      const t = Math.max(0, Math.min(1, (x - xs[i]) / h[i])), t2 = t * t, t3 = t2 * t;
      return (2 * t3 - 3 * t2 + 1) * ys[i] + (t3 - 2 * t2 + t) * h[i] * m[i] + (-2 * t3 + 3 * t2) * ys[i + 1] + (t3 - t2) * h[i] * m[i + 1];
    };
  }
  const el = (tag, attrs = {}, parent) => {
    const e = document.createElementNS(NS, tag);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  };
  const html = (s) => { const d = document.createElement("div"); d.innerHTML = s.trim(); return d.firstChild; };
  const ease = (u) => u * u * (3 - 2 * u);

  // A snail drawn around (0, 0): its foot rests on y = 0 and its middle is at x = 0. It faces right.
  function drawSnail(g, shellColor) {
    const body = "#e3d9c6";
    el("ellipse", { cx: 0, cy: -5, rx: 30, ry: 6, fill: body }, g);                         // foot
    el("ellipse", { cx: 26, cy: -12, rx: 7, ry: 9, fill: body }, g);                        // head
    el("path", { d: "M26 -18 L32 -36 M29 -17 L39 -32", stroke: body, "stroke-width": 2.4, "stroke-linecap": "round", fill: "none" }, g);
    el("circle", { cx: 32, cy: -36, r: 2.6, fill: body }, g);
    el("circle", { cx: 39, cy: -32, r: 2.6, fill: body }, g);
    el("circle", { cx: -6, cy: -24, r: 17, fill: shellColor }, g);                          // shell
    el("path", { d: spiral(-6, -24, 14), stroke: "#1a1d2b", "stroke-width": 1.6, fill: "none", opacity: .7 }, g);
  }
  function spiral(cx, cy, r) {
    let d = "";
    for (let i = 0; i <= 90; i++) {
      const th = (i / 90) * 3.2 * Math.PI, rr = r * (1 - th / (3.6 * Math.PI));
      d += (i ? "L" : "M") + (cx + rr * Math.cos(th + 0.6)).toFixed(2) + " " + (cy + rr * Math.sin(th + 0.6)).toFixed(2);
    }
    return d;
  }

  function mount(box, spec) {
    const css = getComputedStyle(document.documentElement);
    const v = (n, f) => css.getPropertyValue(n).trim() || f;
    const GOLD = v("--accent-2", "#f3c88b"), MUTED = v("--muted", "#9097b3"), TEXT = v("--text", "#e8eaf4");
    const GOOD = "#8fe3b0", BAD = "#ff8a7a";
    const T = spec.t, D = spec.d, N = T.length, unit = spec.unit || "cm";
    const max = spec.max || Math.max(...D) * 1.1, minor = spec.minor || 5, major = spec.major || 10, tol = (spec.tol ?? minor / 2) + 1e-9;   // tol 0 = the exact value
    const uniform = !!spec.uniform, sym = spec.symbol || (uniform ? "x" : "d");
    const V = (D[N - 1] - D[0]) / (T[N - 1] - T[0]), tolV = Math.max(1e-3 * Math.abs(V), 1e-9);   // uniform: the true velocity
    const choices = (k, opts) => `<div class="sg-choices" data-c="${k}">${opts.map(([tex, ok, why]) =>
      `<button type="button" class="sg-choice" data-ok="${ok}" data-why="${why.replace(/"/g, "&quot;")}">$${tex}$</button>`).join("")}</div>`;
    const inp = (k, ph) => `<input type="text" inputmode="decimal" class="sg-in" data-k="${k}" placeholder="${ph.replace("_", "")}" aria-label="${ph}">`;

    // ---------- the shell button ----------
    box.innerHTML = "";
    const btn = html(`<button class="sg-button" type="button" aria-expanded="false">
        <svg class="sg-shell" viewBox="-60 -60 120 70" aria-hidden="true"></svg>
        <span class="sg-label"><span class="mono sg-kicker">Interactive exercise</span><span>${spec.title || "Track the snail"}</span><span class="muted sg-hint">Tap the shell</span></span>
      </button>`);
    box.appendChild(btn);
    const sv = btn.querySelector("svg");
    const out = el("g", { class: "sg-body" }, sv);       // the part that comes out of the shell
    const bodyC = "#e3d9c6";
    el("ellipse", { cx: 4, cy: -5, rx: 30, ry: 6, fill: bodyC }, out);
    el("ellipse", { cx: 30, cy: -12, rx: 7, ry: 9, fill: bodyC }, out);
    const eyes = el("g", { class: "sg-eyes" }, out);
    el("path", { d: "M30 -18 L36 -36 M33 -17 L43 -32", stroke: bodyC, "stroke-width": 2.4, "stroke-linecap": "round", fill: "none" }, eyes);
    el("circle", { cx: 36, cy: -36, r: 2.6, fill: bodyC }, eyes);
    el("circle", { cx: 43, cy: -32, r: 2.6, fill: bodyC }, eyes);
    el("circle", { cx: -6, cy: -24, r: 22, fill: GOLD }, sv);
    el("path", { d: spiral(-6, -24, 18), stroke: "#1a1d2b", "stroke-width": 2, fill: "none", opacity: .7 }, sv);

    // ---------- the panel ----------
    const panel = html(`<div class="sg-panel" hidden>
        <div class="sg-stage"></div>
        <div class="sg-controls">
          <button type="button" class="sg-ctl" data-a="play">▶ Play</button>
          <button type="button" class="sg-ctl" data-a="step">+1 s</button>
          <button type="button" class="sg-ctl" data-a="restart">↺ Restart</button>
          <span class="muted sg-tip">Read the position of the middle of the snail at every second.</span>
        </div>
        ${uniform ? `<p class="sg-step-title"><b>1. Track the snail.</b> Fill in the table with Rewsna's position at every second.</p>` : ""}
        <div class="sg-table-wrap"><table class="sg-table"><tbody>
          <tr><th>$t$ (s)</th>${T.map((t) => `<td>${t}</td>`).join("")}</tr>
          <tr><th>$${sym}$ (${unit})</th>${T.map((t, i) => `<td><input type="text" inputmode="decimal" aria-label="position at ${t} s" data-i="${i}"></td>`).join("")}</tr>
        </tbody></table></div>
        <p class="sg-score mono"></p>
        <div class="sg-plot"></div>
        ${uniform ? `
        <div class="sg-step" data-step="expr" hidden>
          <p class="sg-step-title"><b>2. The velocity.</b> In a uniform motion, the distance travelled is proportional to the time taken, and the
            constant of proportionality is the velocity. Which expression gives it?</p>
          ${choices("expr", [
            [`v = \\dfrac{${sym}}{t} = \\dfrac{${sym}_f}{t_f}`, 0, `That only works if Rewsna starts at 0. Look at your table at $t = 0$.`],
            [`v = \\dfrac{\\Delta ${sym}}{\\Delta t} = \\dfrac{${sym}_f - ${sym}_i}{t_f - t_i}`, 1, ""],
            [`v = \\dfrac{\\Delta t}{\\Delta ${sym}} = \\dfrac{t_f - t_i}{${sym}_f - ${sym}_i}`, 0, `Upside down: that is the time Rewsna needs for each ${unit}.`],
            [`v = \\Delta ${sym} \\cdot \\Delta t = (${sym}_f - ${sym}_i)(t_f - t_i)`, 0, "The faster Rewsna is, the more distance it covers in less time. Does multiplying give that?"],
          ])}
          <p class="sg-msg"></p>
        </div>
        <div class="sg-step" data-step="vals" hidden>
          <p class="sg-step-title"><b>3. Calculate it.</b> Choose <b>any two moments</b> of the journey (they don't have to be the start
            and the end) and put their times and positions in the expression.</p>
          <div class="sg-formula">
            <span>$v = \\dfrac{${sym}_f - ${sym}_i}{t_f - t_i} =$</span>
            <span class="sg-frac"><span>${inp("xf", sym + "_f")} − ${inp("xi", sym + "_i")}</span><span>${inp("tf", "t_f")} − ${inp("ti", "t_i")}</span></span>
            <span>=</span> ${inp("v", "v")} <span>${unit}/s</span>
          </div>
          <p class="sg-msg"></p>
        </div>
        <div class="sg-step" data-step="form" hidden>
          <p class="sg-step-title"><b>4. Build the equation of motion.</b> Drag the pieces into the box (or tap them) to build
            Rewsna's position at any time. Tap a piece in the box to take it out.</p>
          <div class="sg-build">
            <span class="sg-build-lhs">$${sym}(t) =$</span>
            <div class="sg-slot" aria-label="your equation"><span class="sg-slot-empty muted">drop pieces here</span></div>
          </div>
          <div class="sg-bank">${[[sym + "0", `${sym}_0`], ["v", "v"], ["t", "t"], ["+", "+"], ["-", "-"], ["*", "\\cdot"], ["/", "\\div"]]
            .map(([k, t]) => `<button type="button" class="sg-tile" data-tok="${k}">$${t}$</button>`).join("")}</div>
          <div class="sg-why"></div>
          <p class="sg-msg"></p>
        </div>
        <div class="sg-step" data-step="eq" hidden>
          <p class="sg-step-title"><b>5. Write Rewsna's equation.</b> Fill in the values of $${sym}_0$ and $v$.</p>
          <div class="sg-formula"><span>$${sym}(t) = ${sym}_0 + v\\,t =$</span> ${inp("x0", sym + "_0")} <span>+</span> ${inp("v2", "v")} <span>$\\cdot\\, t$</span></div>
          <p class="sg-msg"></p>
          <div class="sg-plot sg-eq-plot" hidden></div>
        </div>` : ""}
      </div>`);
    box.appendChild(panel);
    if (window.katex) panel.querySelectorAll("th, .sg-step-title, .sg-formula > span, .sg-choice, .sg-tile, .sg-build-lhs").forEach((n) =>
      n.innerHTML = n.innerHTML.replace(/\$(.+?)\$/g, (_, m) => katex.renderToString(m, { throwOnError: false })));

    // ---------- the track ----------
    const W = 820, H = 170, X0 = 40, X1 = 790, Y = 112;
    const xOf = (d) => X0 + (d / max) * (X1 - X0);
    const svg = el("svg", { viewBox: `0 0 ${W} ${H}`, class: "sg-svg", role: "img", "aria-label": "A snail moving along a ruler" }, panel.querySelector(".sg-stage"));
    el("line", { x1: X0, x2: X1, y1: Y, y2: Y, stroke: MUTED, "stroke-width": 1.2 }, svg);
    for (let q = 0; q <= max + 1e-9; q += minor) {
      const big = Math.abs(q / major - Math.round(q / major)) < 1e-9;
      el("line", { x1: xOf(q), x2: xOf(q), y1: Y, y2: Y + (big ? 12 : 6), stroke: MUTED, "stroke-width": big ? 1.2 : .7 }, svg);
      if (big) { const tx = el("text", { x: xOf(q), y: Y + 30, fill: MUTED, "font-size": 13, "text-anchor": "middle" }, svg); tx.textContent = q; }
    }
    const ut = el("text", { x: X1 + 8, y: Y + 30, fill: MUTED, "font-size": 13 }, svg); ut.textContent = unit;
    const clock = el("text", { x: 14, y: 30, fill: TEXT, "font-size": 20, "font-family": "ui-monospace, monospace" }, svg);
    const dots = el("g", {}, svg);
    const snailPos = el("g", {}, svg), snailFlip = el("g", {}, snailPos);
    drawSnail(snailFlip, GOLD);

    // ---------- animation ----------
    const P = HOLD + MOVE, END = (N - 1) * P + HOLD;
    let a = 0, playing = false, last = 0, dir = 1, placed = 0, stepTo = null;
    function simTime(a) {
      const k = Math.min(N - 1, Math.floor(a / P)), r = a - k * P;
      if (k >= N - 1) return { k: N - 1, u: 0 };
      return { k, u: Math.min(1, r / MOVE) };
    }
    const path = pchip(T, D);                                  // smooth motion through the measured points
    function draw() {
      const { k, u } = simTime(a);
      const t = k < N - 1 ? T[k] + (T[k + 1] - T[k]) * u : T[N - 1], d = path(t);
      const slope = path(Math.min(T[N - 1], t + 0.02)) - path(Math.max(T[0], t - 0.02));
      if (Math.abs(slope) > 1e-6) dir = slope > 0 ? 1 : -1;
      const moving = k < N - 1 && Math.abs(slope) > 1e-6;
      const s = moving ? 1 + 0.05 * Math.sin(a * 14) : 1;
      snailPos.setAttribute("transform", `translate(${xOf(d)} ${Y})`);
      snailFlip.setAttribute("transform", `scale(${dir * s} 1)`);
      clock.textContent = `t = ${t.toFixed(1)} s`;
      const want = Math.min(N, k + 1);                         // marks reached so far
      while (placed < want) {
        const same = [...dots.children].filter((c) => Math.abs(+c.dataset.d - D[placed]) < tol).length;   // stack repeated visits
        const c = el("circle", { cx: xOf(D[placed]), cy: Y - 4 - same * 9, r: 4.5, fill: GOLD, stroke: "#05060a", "stroke-width": 1 }, dots);
        c.dataset.d = D[placed]; placed++;
      }
      while (placed > want) { dots.lastChild.remove(); placed--; }
    }
    const playBtn = panel.querySelector('[data-a="play"]');
    function setPlaying(p) { playing = p; playBtn.textContent = p ? "❚❚ Pause" : "▶ Play"; if (p) { last = performance.now(); requestAnimationFrame(tick); } }
    function tick(now) {
      if (!playing) return;
      a += (now - last) / 1000; last = now;
      if (stepTo !== null && a >= stepTo) { a = stepTo; stepTo = null; draw(); setPlaying(false); return; }
      if (a >= END) { a = END; draw(); setPlaying(false); return; }
      draw(); requestAnimationFrame(tick);
    }
    panel.querySelector(".sg-controls").addEventListener("click", (e) => {
      const b = e.target.closest("[data-a]"); if (!b) return;
      if (b.dataset.a === "play") { stepTo = null; if (a >= END) { a = 0; placed = 0; dots.innerHTML = ""; } setPlaying(!playing); }
      if (b.dataset.a === "restart") { a = 0; dots.innerHTML = ""; placed = 0; dir = 1; stepTo = null; draw(); setPlaying(false); }
      if (b.dataset.a === "step") {                            // go to the next mark and wait there
        const k = Math.floor(a / P + 1e-6); if (k >= N - 1) return;
        stepTo = (k + 1) * P; setPlaying(true);
      }
    });
    draw();

    // ---------- table, score and plot ----------
    const inputs = [...panel.querySelectorAll(".sg-table input")], score = panel.querySelector(".sg-score"), plotBox = panel.querySelector(".sg-plot");
    const extra = Object.fromEntries([...panel.querySelectorAll(".sg-in")].map((e) => [e.dataset.k, e]));
    if (!uniform) inputs[0].value = String(D[0]);             // the first value is given as an example
    const parse = (s) => { const x = parseFloat(String(s).replace(",", ".").replace("−", "-")); return Number.isFinite(x) ? x : null; };
    const mark = (e, good) => { e.classList.remove("sg-good", "sg-bad"); if (good !== null) e.classList.add(good ? "sg-good" : "sg-bad"); };
    const fmt = (x) => String(+x.toFixed(3));

    // Uniform steps, one after the other: each opens when the previous one is solved
    const done = { table: false, expr: false, vals: false, form: false, eq: false };
    const stepEl = (k) => panel.querySelector(`[data-step="${k}"]`);
    const tex = (s) => window.katex ? s.replace(/\$(.+?)\$/g, (_, m) => katex.renderToString(m, { throwOnError: false })) : s;
    const say = (k, text, good) => (stepEl(k).querySelector(".sg-msg").innerHTML = good ? `<span style="color:${GOOD}">${tex(text)}</span>` : tex(text));
    const REVEAL = {
      expr: `Right! The velocity is the change in position divided by the time it took. In a uniform motion it is the same for any two points.`,
      form: `Right! $${sym}_0$ is where Rewsna starts, and $v\\,t$ is the distance it has travelled since the clock started.`,
    };
    panel.querySelectorAll(".sg-choices").forEach((group) => group.addEventListener("click", (e) => {
      const b = e.target.closest(".sg-choice"), k = group.dataset.c;
      if (!b || done[k]) return;
      group.querySelectorAll(".sg-choice").forEach((x) => x.classList.remove("sg-bad"));
      if (b.dataset.ok === "1") {
        done[k] = true; b.classList.add("sg-good");
        group.querySelectorAll(".sg-choice").forEach((x) => { if (x !== b) x.classList.add("sg-off"); x.disabled = true; });
        say(k, REVEAL[k], true);
      } else { b.classList.add("sg-bad"); say(k, b.dataset.why, false); }
      check();
    }));
    // Step 4: build the equation by dragging (or tapping) pieces
    const slot = panel.querySelector(".sg-slot"), bank = panel.querySelector(".sg-bank"), why = panel.querySelector(".sg-why");
    const TEXOF = Object.fromEntries([...panel.querySelectorAll(".sg-bank .sg-tile")].map((b) => [b.dataset.tok, b.innerHTML]));
    let built = [];
    const texD = (m) => window.katex ? katex.renderToString(m, { displayMode: true, throwOnError: false }) : m;
    function drawSlot() {
      slot.innerHTML = built.length ? built.map((k, i) => `<button type="button" class="sg-tile sg-placed" data-i="${i}" data-tok="${k}">${TEXOF[k]}</button>`).join("")
        : '<span class="sg-slot-empty muted">drop pieces here</span>';
      judgeBuild();
    }
    function evalBuilt(x0, vv, tt) {                          // value of the built expression, or null if it is not one
      const val = { [sym + "0"]: `(${x0})`, v: `(${vv})`, t: `(${tt})` };
      let e = "", prevOperand = false;
      for (const k of built) {
        const operand = k in val;
        if (operand && prevOperand) e += "*";                 // "v t" means v times t
        e += operand ? val[k] : k; prevOperand = operand;
      }
      try { const y = new Function(`return (${e});`)(); return Number.isFinite(y) ? y : null; } catch (_) { return null; }
    }
    function judgeBuild() {
      if (!uniform || done.form) return;
      why.innerHTML = "";
      if (!built.length) return say("form", "");
      const sets = [[3, 2, 5], [7, 1.5, 2], [-4, 6, 3]];
      const vals = sets.map(([x0, vv, tt]) => evalBuilt(x0, vv, tt));
      if (vals.some((y) => y === null)) return say("form", "Keep going…");
      const is = (f) => sets.every(([x0, vv, tt], j) => Math.abs(vals[j] - f(x0, vv, tt)) < 1e-9);
      if (is((x0, vv, tt) => x0 + vv * tt)) {
        done.form = true;
        slot.classList.add("sg-good"); bank.querySelectorAll(".sg-tile").forEach((b) => (b.disabled = true));
        why.innerHTML = texD(`${sym}(t) = \\underbrace{${sym}_0}_{\\text{where it starts: not the origin}} + \\underbrace{v\\,t}_{\\text{distance travelled since } t = 0}`);
        say("form", `Right! We add $${sym}_0$ because Rewsna <b>does not start at the origin</b>: when the clock starts, it is already at $${sym}_0$. Then, every second, it moves $v$ further.`, true);
        return check();
      }
      if (is((x0, vv, tt) => vv * tt)) {
        why.innerHTML = texD(`${sym}(t) = \\underbrace{v\\,t}_{\\text{distance travelled since } t = 0}`);
        return say("form", `Good start: $v\\,t$ is the distance Rewsna travels. But at $t = 0$ this gives $${sym} = 0$, and Rewsna <b>did not start at the origin</b>. What is missing?`);
      }
      if (is((x0) => x0)) return say("form", `$${sym}_0$ is where Rewsna starts. But it doesn't stay there: what has to be added as time goes by?`);
      if (is((x0, vv, tt) => x0 - vv * tt)) return say("form", "Almost! Is Rewsna moving away from the start or back towards it?");
      say("form", `Not yet. Test it: at $t = 0$, where does your equation put Rewsna? And how much does it move each second?`);
    }
    // tap = add / remove; drag = move a piece into (or out of) the box
    let drag = null;
    function startDrag(e, tile) {
      if (tile.disabled || done.form) return;
      drag = { tile, x: e.clientX, y: e.clientY, moved: false, ghost: null, from: tile.classList.contains("sg-placed") ? +tile.dataset.i : null };
      tile.setPointerCapture?.(e.pointerId);
    }
    panel.addEventListener("pointerdown", (e) => { const t = e.target.closest(".sg-tile"); if (t && (slot.contains(t) || bank.contains(t))) startDrag(e, t); });
    panel.addEventListener("pointermove", (e) => {
      if (!drag) return;
      if (!drag.moved && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 6) return;
      if (!drag.moved) {
        drag.moved = true;
        drag.ghost = drag.tile.cloneNode(true); drag.ghost.classList.add("sg-ghost"); document.body.appendChild(drag.ghost);
        if (drag.from !== null) drag.tile.classList.add("sg-dragging");
      }
      drag.ghost.style.left = e.clientX + "px"; drag.ghost.style.top = e.clientY + "px";
      slot.classList.toggle("sg-over", inside(slot, e));
    });
    const inside = (el, e) => { const r = el.getBoundingClientRect(); return e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom; };
    function dropIndex(e) {                                   // where in the box the piece goes, from the pointer position
      const placed = [...slot.querySelectorAll(".sg-placed")];
      const i = placed.findIndex((p) => { const r = p.getBoundingClientRect(); return e.clientX < r.left + r.width / 2; });
      return i < 0 ? placed.length : i;
    }
    panel.addEventListener("pointerup", (e) => {
      if (!drag) return;
      const d = drag; drag = null; slot.classList.remove("sg-over");
      if (d.ghost) d.ghost.remove();
      const tok = d.tile.dataset.tok;
      if (!d.moved) {                                         // a tap
        if (d.from !== null) built.splice(d.from, 1); else built.push(tok);
        return drawSlot();
      }
      if (d.from !== null) built.splice(d.from, 1);
      if (inside(slot, e)) { let i = dropIndex(e); if (d.from !== null && d.from < i) i--; built.splice(Math.max(0, i), 0, tok); }
      drawSlot();
    });
    panel.addEventListener("pointercancel", () => { if (drag?.ghost) drag.ghost.remove(); drag = null; slot.classList.remove("sg-over"); });

    function unlock() {
      let prev = done.table;
      for (const k of ["expr", "vals", "form", "eq"]) {
        const el = stepEl(k);
        if (prev && el.hidden) { el.hidden = false; requestAnimationFrame(() => el.classList.add("sg-open")); }
        prev = prev && done[k];
      }
    }
    function checkSteps() {
      const out = { traces: [], notes: [] };
      if (!uniform) return out;
      const g = (k) => parse(extra[k].value);
      // step 3: the values in the expression. Any moment of the journey works, not only the times in the table
      const inTime = (t) => t !== null && t >= T[0] - 1e-9 && t <= T[N - 1] + 1e-9, line = (t) => D[0] + V * (t - T[0]);
      const ti = g("ti"), tf = g("tf"), xi = g("xi"), xf = g("xf"), v = g("v");
      const ii = inTime(ti) ? 0 : -1, fi = inTime(tf) ? 0 : -1;
      mark(extra.ti, ti === null ? null : ii >= 0); mark(extra.tf, tf === null ? null : fi >= 0 && tf !== ti);
      const xiOk = ii >= 0 && xi !== null && Math.abs(xi - line(ti)) <= tol, xfOk = fi >= 0 && xf !== null && Math.abs(xf - line(tf)) <= tol;
      mark(extra.xi, xi === null ? null : xiOk); mark(extra.xf, xf === null ? null : xfOk);
      const pts = xiOk && xfOk && tf !== ti, vOk = v !== null && Math.abs(v - V) <= tolV;
      mark(extra.v, v === null ? null : vOk);
      done.vals = pts && vOk;
      if (done.vals) say("vals", `Right! $v = \\dfrac{${fmt(xf)} - ${fmt(xi)}}{${fmt(tf)} - ${fmt(ti)}} = \\dfrac{${fmt(xf - xi)}}{${fmt(tf - ti)}} = ${fmt(V)}$ ${unit}/s. Try two other points: you get the same value.`, true);
      else if ((ti !== null && ii < 0) || (tf !== null && fi < 0)) say("vals", `Use times during the journey, between ${T[0]} and ${T[N - 1]} s.`);
      else if (tf !== null && ti !== null && tf === ti) say("vals", "Choose two different times.");
      else if (pts && v !== null) say("vals", "Your points are right. Now do the division.");
      else say("vals", "");
      if (pts) {                                                // the Δt and Δx triangle on the plot
        out.traces.push({ type: "scatter", mode: "lines", x: [ti, tf, tf], y: [xi, xi, xf], line: { color: GOOD, width: 2, dash: "dot" }, hoverinfo: "skip" });
        out.notes.push({ x: (ti + tf) / 2, y: xi, text: `Δt = ${fmt(tf - ti)} s`, showarrow: false, yshift: xf >= xi ? -14 : 14, font: { color: GOOD } },
                       { x: tf, y: (xi + xf) / 2, text: `Δ${sym} = ${fmt(xf - xi)} ${unit}`, showarrow: false, xanchor: tf > ti ? "left" : "right", xshift: tf > ti ? 6 : -6, font: { color: GOOD } });
      }
      // step 5: the values in the equation
      const x0 = g("x0"), v2 = g("v2"), x0Ok = x0 !== null && Math.abs(x0 - D[0]) <= tol, v2Ok = v2 !== null && Math.abs(v2 - V) <= tolV;
      mark(extra.x0, x0 === null ? null : x0Ok); mark(extra.v2, v2 === null ? null : v2Ok);
      done.eq = x0Ok && v2Ok;
      if (done.eq) {
        say("eq", `Well done! This is Rewsna's equation of motion: $${sym}(t) = ${fmt(D[0])} + ${fmt(V)}\\,t$. Below is its graph: the line passes through every point you measured.`, true);
        out.traces.push({ type: "scatter", mode: "lines", x: [T[0], T[N - 1]], y: [D[0], D[0] + V * (T[N - 1] - T[0])], line: { color: GOOD, width: 2 }, hoverinfo: "skip" });
        out.eqDone = true;
      } else if (x0 !== null && !x0Ok) say("eq", `$${sym}_0$ is the position when the clock starts. Look at your table.`);
      else if (v2 !== null && !v2Ok) say("eq", "$v$ is the velocity you calculated in step 3.");
      else say("eq", "");
      return out;
    }

    function check() {
      let ok = 0; const xs = [], ys = [], cs = [];
      inputs.forEach((inp, i) => {
        const x = parse(inp.value);
        inp.classList.remove("sg-good", "sg-bad");
        if (x === null) return;
        const good = Math.abs(x - D[i]) <= tol;
        inp.classList.add(good ? "sg-good" : "sg-bad"); if (good) ok++;
        xs.push(T[i]); ys.push(x); cs.push(good ? GOOD : BAD);
      });
      done.table = ok === N;
      const steps = checkSteps();
      if (uniform) unlock();
      score.innerHTML = ok === N ? `<span style="color:${GOOD}">All ${N} correct! You tracked Rewsna's whole journey.</span>` : `${ok} / ${N} correct`;
      if (window.Plotly) Plotly.react(plotBox, [...steps.traces, {
        type: "scatter", mode: uniform ? "markers" : "lines+markers", x: xs, y: ys, line: { color: GOLD, width: 2 },
        marker: { color: cs, size: 10, line: { color: "#05060a", width: 1 } },
        hovertemplate: `t = %{x} s<br>${sym} = %{y} ${unit}<extra></extra>`,
      }], {
        paper_bgcolor: "rgba(0,0,0,0)", plot_bgcolor: "rgba(0,0,0,0)", height: 340, margin: { l: 56, r: 20, t: 20, b: 52 },
        font: { family: "Space Grotesk, system-ui, sans-serif", color: TEXT, size: 13 }, showlegend: false, annotations: steps.notes,
        xaxis: { title: { text: "time t (s)" }, range: [T[0] - 0.3, T[N - 1] + 0.3], dtick: 1, gridcolor: "rgba(160,175,255,.12)", zeroline: false },
        yaxis: { title: { text: `position ${sym} (${unit})` }, range: [-max * 0.05, max * 1.05], gridcolor: "rgba(160,175,255,.12)", zerolinecolor: "rgba(160,175,255,.3)" },
      }, { responsive: true, displaylogo: false, displayModeBar: false });
      if (uniform) drawEquationPlot(steps.eqDone);
    }

    // After step 5: the graph of the equation of motion, with the measured points on it
    function drawEquationPlot(show) {
      const box = panel.querySelector(".sg-eq-plot");
      if (!show || !window.Plotly) { box.hidden = true; return; }
      const wasHidden = box.hidden; box.hidden = false;
      const ts = Array.from({ length: 101 }, (_, j) => T[0] + (T[N - 1] - T[0]) * j / 100);
      const eqTxt = `${sym}(t) = ${fmt(D[0])} + ${fmt(V)} t`;
      Plotly.react(box, [
        { type: "scatter", mode: "lines", x: ts, y: ts.map((t) => D[0] + V * (t - T[0])), line: { color: GOOD, width: 3 }, name: eqTxt,
          hovertemplate: `t = %{x:.1f} s<br>${sym} = %{y:.1f} ${unit}<extra>${eqTxt}</extra>` },
        { type: "scatter", mode: "markers", x: T, y: D, name: "your measurements", marker: { color: GOLD, size: 9, line: { color: "#05060a", width: 1 } },
          hovertemplate: `t = %{x} s<br>${sym} = %{y} ${unit}<extra>measured</extra>` },
      ], {
        paper_bgcolor: "rgba(0,0,0,0)", plot_bgcolor: "rgba(0,0,0,0)", height: 340, margin: { l: 56, r: 20, t: 40, b: 52 },
        font: { family: "Space Grotesk, system-ui, sans-serif", color: TEXT, size: 13 },
        legend: { orientation: "h", x: 0, y: 1.02, yanchor: "bottom", bgcolor: "rgba(0,0,0,0)" },
        xaxis: { title: { text: "time t (s)" }, range: [T[0] - 0.3, T[N - 1] + 0.3], dtick: 1, gridcolor: "rgba(160,175,255,.12)", zeroline: false },
        yaxis: { title: { text: `position ${sym} (${unit})` }, range: [-max * 0.05, max * 1.05], gridcolor: "rgba(160,175,255,.12)", zerolinecolor: "rgba(160,175,255,.3)" },
      }, { responsive: true, displaylogo: false, displayModeBar: false });
      if (wasHidden) { Plotly.Plots.resize(box); box.scrollIntoView?.({ behavior: "smooth", block: "nearest" }); }
    }
    panel.querySelectorAll("input").forEach((inp) => inp.addEventListener("input", check));

    // ---------- open / close ----------
    btn.addEventListener("click", () => {
      const open = btn.getAttribute("aria-expanded") !== "true";
      btn.setAttribute("aria-expanded", String(open));
      btn.classList.toggle("sg-out", open);
      if (open) setTimeout(() => {
        panel.hidden = false; requestAnimationFrame(() => panel.classList.add("sg-open"));
        check(); if (window.Plotly) Plotly.Plots.resize(plotBox);
      }, 650);
      else { panel.classList.remove("sg-open"); setPlaying(false); setTimeout(() => (panel.hidden = true), 350); }
    });
  }


  /* ======================================================================================
     Falling snail ("mode": "fall"): Rewsna falls off a ledge. Seven steps, each one opens
     when the previous one is solved:
       1 track the fall (table)        2 what kind of motion? (gravity g)
       3 build y(t) = ½ g t²           4 fill in the values (curve drawn)
       5 velocity by differentiating   6 velocity table (+ plot)       7 acceleration table (+ plot)
     ```snailgame
     {"mode": "fall", "title": "…", "H": 80, "g": 10, "t": [0, 1, 2, 3, 4], "tol": 0}
     ``` */
  function mountFall(box, spec) {
    const css = getComputedStyle(document.documentElement);
    const cv = (n, f) => css.getPropertyValue(n).trim() || f;
    const GOLD = cv("--accent-2", "#f3c88b"), MUTED = cv("--muted", "#9097b3"), TEXT = cv("--text", "#e8eaf4");
    const BLUE = cv("--accent", "#9fb4ff"), VIOLET = cv("--accent-3", "#c79bff");
    const GOOD = "#8fe3b0", BAD = "#ff8a7a";
    const G = spec.g || 10, T = spec.t || [0, 1, 2, 3, 4], N = T.length;
    const H = spec.H || 0.5 * G * T[N - 1] ** 2, Y = T.map((t) => H - 0.5 * G * t * t), tol = (spec.tol ?? 0) + 1e-9;
    const tolRead = (spec.tolRead ?? spec.tol ?? 0) + 1e-9;   // reading the ruler (step 1 and y0) can allow a small error
    const tex = (s) => window.katex ? s.replace(/\$(.+?)\$/g, (_, m) => katex.renderToString(m, { throwOnError: false })) : s;
    const texD = (m) => window.katex ? katex.renderToString(m, { displayMode: true, throwOnError: false }) : m;
    const parse = (s) => { const x = parseFloat(String(s).replace(",", ".").replace("−", "-")); return Number.isFinite(x) ? x : null; };
    const fmt = (x) => String(+x.toFixed(3));
    const mark = (e, good) => { e.classList.remove("sg-good", "sg-bad"); if (good !== null) e.classList.add(good ? "sg-good" : "sg-bad"); };
    const inp = (k, ph) => `<input type="text" inputmode="decimal" class="sg-in" data-k="${k}" placeholder="${ph}" aria-label="${ph}">`;
    const row = (k, label) => `<div class="sg-table-wrap"><table class="sg-table"><tbody>
        <tr><th>$t$ (s)</th>${T.map((t) => `<td>${t}</td>`).join("")}</tr>
        <tr><th>${label}</th>${T.map((t, i) => `<td><input type="text" inputmode="decimal" data-row="${k}" data-i="${i}" aria-label="${k} at ${t} s"></td>`).join("")}</tr>
      </tbody></table></div>`;
    const choices = (k, opts) => `<div class="sg-choices" data-c="${k}">${opts.map(([t, ok, why]) =>
      `<button type="button" class="sg-choice" data-ok="${ok}" data-why="${why.replace(/"/g, "&quot;")}">${t}</button>`).join("")}</div>`;

    // ---------- the shell button (same as the other games) ----------
    box.innerHTML = "";
    const btn = html(`<button class="sg-button" type="button" aria-expanded="false">
        <svg class="sg-shell" viewBox="-60 -60 120 70" aria-hidden="true"></svg>
        <span class="sg-label"><span class="mono sg-kicker">Interactive exercise</span><span>${spec.title || "Rewsna falls"}</span><span class="muted sg-hint">Tap the shell</span></span>
      </button>`);
    box.appendChild(btn);
    const sv = btn.querySelector("svg"), out = el("g", { class: "sg-body" }, sv), bodyC = "#e3d9c6";
    el("ellipse", { cx: 4, cy: -5, rx: 30, ry: 6, fill: bodyC }, out);
    el("ellipse", { cx: 30, cy: -12, rx: 7, ry: 9, fill: bodyC }, out);
    const eyes = el("g", { class: "sg-eyes" }, out);
    el("path", { d: "M30 -18 L36 -36 M33 -17 L43 -32", stroke: bodyC, "stroke-width": 2.4, "stroke-linecap": "round", fill: "none" }, eyes);
    el("circle", { cx: 36, cy: -36, r: 2.6, fill: bodyC }, eyes); el("circle", { cx: 43, cy: -32, r: 2.6, fill: bodyC }, eyes);
    el("circle", { cx: -6, cy: -24, r: 22, fill: GOLD }, sv);
    el("path", { d: spiral(-6, -24, 18), stroke: "#1a1d2b", "stroke-width": 2, fill: "none", opacity: .7 }, sv);

    // ---------- the panel ----------
    const panel = html(`<div class="sg-panel" hidden>
        <div class="sg-stage sg-stage-fall"></div>
        <div class="sg-controls">
          <button type="button" class="sg-ctl" data-a="play">▶ Play</button>
          <button type="button" class="sg-ctl" data-a="step">+1 s</button>
          <button type="button" class="sg-ctl" data-a="restart">↺ Restart</button>
          <span class="muted sg-tip">Read the height of the middle of the snail.</span>
        </div>
        <p class="sg-step-title"><b>1. Track the fall.</b> Rewsna slips off the edge of a ledge. We measure its <b>height</b> $y$:
          $y = 0$ on the floor, and $y$ grows upwards. Fill in the table.</p>
        ${row("y", "$y$ (m)")}
        <p class="sg-score mono"></p>
        <div class="sg-plot" data-p="y"></div>

        <div class="sg-step" data-step="vec" hidden>
          <p class="sg-step-title"><b>2. Draw the vectors</b> at the instant just before Rewsna touches the floor. Drag the tip of each arrow
            (or select it and use the arrow keys) to show its <b>direction</b> and how big it is compared with the other one.
            Then press <b>Check</b>.</p>
          <div class="sg-vec"></div>
          <div class="sg-controls"><button type="button" class="sg-ctl sg-check" data-a="checkvec">✓ Check</button></div>
          <p class="sg-msg"></p>
        </div>

        <div class="sg-step" data-step="kind" hidden>
          <p class="sg-step-title"><b>3. What kind of motion is this?</b> Look at how far Rewsna falls in each second.</p>
          ${choices("kind", [
            ["Uniform: it falls the same distance every second", 0, "Compare how much it falls in the first second with how much it falls in the last one."],
            ["Uniformly accelerated: its velocity grows by the same amount every second", 1, ""],
            ["Non-uniform, with no rule at all", 0, "Look again at how much it falls in each second: 1st, 2nd, 3rd… Is there a pattern?"],
          ])}
          <div class="sg-reveal" hidden>
            <div class="sg-note">${tex(`Every object falling near the Earth's surface (if we ignore the air) speeds up in the same way:
              its acceleration is the <b>acceleration of gravity</b>, $g \\approx 9.8\\ \\text{m/s}^2$, pointing <b>down</b>.
              Our axis points <b>up</b>, so the acceleration is negative: $a = -g$. Here we use
              $g = ${G}\\ \\text{m/s}^2$: every second, the velocity changes by ${G} m/s downwards.`)}</div>
          </div>
          <p class="sg-msg"></p>
        </div>

        <div class="sg-step" data-step="build" hidden>
          <p class="sg-step-title"><b>4. Build the equation of the position.</b> Rewsna starts at rest, at the height of the ledge,
            and its acceleration is $a = -g$. Drag the pieces (or tap them) to build $y(t)$.</p>
          <div class="sg-build"><span class="sg-build-lhs">$y(t) =$</span><div class="sg-slot"><span class="sg-slot-empty muted">drop pieces here</span></div></div>
          <div class="sg-bank">${[["y0", "y_0"], ["v0", "v_0"], ["half", "\\tfrac{1}{2}"], ["g", "g"], ["a", "a"], ["t", "t"], ["t2", "t^2"], ["+", "+"], ["-", "-"], ["*", "\\cdot"]]
            .map(([k, t]) => `<button type="button" class="sg-tile" data-tok="${k}">$${t}$</button>`).join("")}</div>
          <div class="sg-why"></div>
          <p class="sg-msg"></p>
        </div>

        <div class="sg-step" data-step="vals" hidden>
          <p class="sg-step-title"><b>5. Put in the numbers.</b></p>
          <div class="sg-formula"><span>$y(t) = y_0 - \\tfrac{1}{2}\\,g\\,t^2 =$</span> ${inp("y0", "y0")} <span>$-$</span> ${inp("k", "?")} <span>$t^2$</span></div>
          <p class="sg-msg"></p>
        </div>

        <div class="sg-step" data-step="deriv" hidden>
          <p class="sg-step-title"><b>6. The velocity.</b> The velocity is the derivative of the position. Using the power rule,
            $\\frac{\\mathrm{d}}{\\mathrm{d}t}\\,t^n = n\\,t^{n-1}$, which is the velocity?</p>
          ${choices("deriv", [
            ["$v(t) = g\\,t$", 0, "Our axis points up and Rewsna moves down. What sign should its velocity have?"],
            ["$v(t) = -\\tfrac{1}{2}\\,g\\,t$", 0, "Careful with the power rule: the exponent 2 comes down and multiplies."],
            ["$v(t) = y_0 - g\\,t$", 0, "The derivative of a constant is 0: the height of the ledge, $y_0$, does not change with time."],
            ["$v(t) = -g\\,t$", 1, ""],
          ])}
          <div class="sg-why"></div>
          <p class="sg-msg"></p>
        </div>

        <div class="sg-step" data-step="veq" hidden>
          <p class="sg-step-title"><b>7. The velocity equation.</b> Put the value of $g$ in $v(t) = -g\\,t$.</p>
          <div class="sg-formula"><span>$v(t) = -g\\,t =$</span> ${inp("vk", "?")} <span>$\\cdot\\, t$</span></div>
          <p class="sg-msg"></p>
          <div class="sg-plot" data-p="v" hidden></div>
        </div>

        <div class="sg-step" data-step="aeq" hidden>
          <p class="sg-step-title"><b>8. The acceleration equation.</b> The acceleration is the derivative of the velocity.</p>
          <div class="sg-formula"><span>$a(t) = \\dfrac{\\mathrm{d}}{\\mathrm{d}t}\\,v(t) =$</span> ${inp("ak", "?")} <span>m/s²</span></div>
          <p class="sg-msg"></p>
          <div class="sg-plot" data-p="a" hidden></div>
        </div>

        <div class="sg-step" data-step="floor" hidden>
          <p class="sg-step-title"><b>9. Reaching the floor.</b> When does Rewsna reach the floor? With what <b>intensity</b> of velocity, and of acceleration?
            (The intensity is the size of the vector, without its direction.)</p>
          <div class="sg-formula"><span>$t =$</span> ${inp("tf", "?")} <span>s</span></div>
          <div class="sg-formula"><span>$|v| =$</span> ${inp("vf", "?")} <span>m/s</span></div>
          <div class="sg-formula"><span>$|a| =$</span> ${inp("af", "?")} <span>m/s²</span></div>
          <p class="sg-msg"></p>
        </div>

        <div class="sg-step" data-step="finale" hidden>
          <p class="sg-step-title"><b>Watch the fall again</b>, now with its vectors. The velocity (blue) grows as Rewsna falls;
            the acceleration (violet) stays the same all the way down.</p>
          <div class="sg-finale"></div>
          <div class="sg-controls"><button type="button" class="sg-ctl" data-a="replay">↺ Replay</button></div>
        </div>
      </div>`);
    box.appendChild(panel);
    if (window.katex) panel.querySelectorAll("th, .sg-step-title, .sg-formula > span, .sg-choice, .sg-tile, .sg-build-lhs").forEach((n) => (n.innerHTML = tex(n.innerHTML)));

    // ---------- the scene: a ledge, a vertical ruler and the falling snail ----------
    const W = 560, HH = 410, TOP = 52, BOT = 360, XS = 330, XR = 450;
    const py = (y) => TOP + ((H - y) / H) * (BOT - TOP);        // height: 0 on the floor, H at the ledge
    const svg = el("svg", { viewBox: `0 0 ${W} ${HH}`, class: "sg-svg", role: "img", "aria-label": "A snail falling off a ledge next to a ruler" }, panel.querySelector(".sg-stage"));
    el("rect", { x: 0, y: py(H) + 15, width: XS - 22, height: HH, fill: "#2a2f45" }, svg);                       // the ledge
    el("rect", { x: 0, y: py(0) + 15, width: W, height: HH, fill: "#20253a" }, svg);                             // the floor
    el("line", { x1: XR, x2: XR, y1: py(0), y2: py(H), stroke: MUTED, "stroke-width": 1.2 }, svg);              // the ruler
    for (let q = 0; q <= H + 1e-9; q += 1) {                                                                  // a tick every metre
      const big = q % 10 === 0, mid = q % 5 === 0;
      el("line", { x1: XR, x2: XR + (big ? 12 : mid ? 8 : 4), y1: py(q), y2: py(q), stroke: MUTED, "stroke-width": big ? 1.2 : mid ? .8 : .5 }, svg);
      if (big) { const tx = el("text", { x: XR + 18, y: py(q) + 4, fill: MUTED, "font-size": 12 }, svg); tx.textContent = q; }
    }
    const ul = el("text", { x: XR - 6, y: TOP - 18, fill: MUTED, "font-size": 12 }, svg); ul.textContent = "height y (m)";
    const clock = el("text", { x: 14, y: 30, fill: TEXT, "font-size": 20, "font-family": "ui-monospace, monospace" }, svg);
    const dots = el("g", {}, svg), lines = el("g", {}, svg);
    const snailPos = el("g", {}, svg); drawSnail(el("g", {}, snailPos), GOLD);
    const plop = el("text", { x: XS + 40, y: py(0) - 10, fill: GOLD, "font-size": 16, "font-weight": 700, opacity: 0 }, svg); plop.textContent = "plop!";

    const P = HOLD + MOVE, END = (N - 1) * P + HOLD;
    let a = 0, playing = false, last = 0, placed = 0, stepTo = null;
    function simT(a) {
      const k = Math.min(N - 1, Math.floor(a / P)), r = a - k * P;
      if (k >= N - 1) return T[N - 1];
      return T[k] + (T[k + 1] - T[k]) * Math.max(0, Math.min(1, (r - HOLD) / MOVE));
    }
    function draw() {
      const t = simT(a), y = H - 0.5 * G * t * t, vel = G * t;
      snailPos.setAttribute("transform", `translate(${XS} ${py(y) + 15})`);
      lines.innerHTML = "";
      const moving = t > 0 && t < T[N - 1] && (a % P) > HOLD;
      if (moving) for (let j = 0; j < 3; j++)                     // speed lines, longer when faster
        el("line", { x1: XS - 18 + j * 14, x2: XS - 18 + j * 14, y1: py(y) - 22, y2: py(y) - 22 - 6 - vel * 1.2, stroke: TEXT, opacity: .35, "stroke-width": 1.5 }, lines);
      plop.setAttribute("opacity", t >= T[N - 1] - 1e-9 ? 1 : 0);
      clock.textContent = `t = ${t.toFixed(1)} s`;
      const want = Math.min(N, Math.floor(a / P + 1e-9) + 1);
      while (placed < want) {
        el("circle", { cx: XR - 22, cy: py(Y[placed]), r: 4.5, fill: GOLD, stroke: "#05060a", "stroke-width": 1 }, dots);
        el("line", { x1: XR - 17, x2: XR, y1: py(Y[placed]), y2: py(Y[placed]), stroke: GOLD, "stroke-width": 1, "stroke-dasharray": "2 3", opacity: .6 }, dots);
        placed++;
      }
      while (placed > want) { dots.lastChild.remove(); dots.lastChild.remove(); placed--; }
    }
    const playBtn = panel.querySelector('[data-a="play"]');
    function setPlaying(p) { playing = p; playBtn.textContent = p ? "❚❚ Pause" : "▶ Play"; if (p) { last = performance.now(); requestAnimationFrame(tick); } }
    function tick(now) {
      if (!playing) return;
      a += (now - last) / 1000; last = now;
      if (stepTo !== null && a >= stepTo) { a = stepTo; stepTo = null; draw(); setPlaying(false); return; }
      if (a >= END) { a = END; draw(); setPlaying(false); return; }
      draw(); requestAnimationFrame(tick);
    }
    panel.querySelector(".sg-controls").addEventListener("click", (e) => {
      const b = e.target.closest("[data-a]"); if (!b) return;
      if (b.dataset.a === "play") { stepTo = null; if (a >= END) { a = 0; placed = 0; dots.innerHTML = ""; } setPlaying(!playing); }
      if (b.dataset.a === "restart") { a = 0; dots.innerHTML = ""; placed = 0; stepTo = null; draw(); setPlaying(false); }
      if (b.dataset.a === "step") { const k = Math.floor(a / P + 1e-6); if (k >= N - 1) return; stepTo = (k + 1) * P; setPlaying(true); }
    });
    draw();

    // ---------- steps ----------
    const done = { y: false, kind: false, build: false, vals: false, deriv: false, veq: false, aeq: false, floor: false, vec: false };
    const stepEl = (k) => panel.querySelector(`[data-step="${k}"]`);
    const say = (k, text, good) => (stepEl(k).querySelector(".sg-msg").innerHTML = good ? `<span style="color:${GOOD}">${tex(text)}</span>` : tex(text));
    const ORDER = [["vec", "y"], ["kind", "vec"], ["build", "kind"], ["vals", "build"], ["deriv", "vals"], ["veq", "deriv"], ["aeq", "veq"], ["floor", "aeq"], ["finale", "floor"]];
    function unlock() {
      for (const [k, need] of ORDER) {
        const e = stepEl(k);
        if (done[need] && e.hidden) { e.hidden = false; requestAnimationFrame(() => e.classList.add("sg-open")); }
      }
    }

    // multiple choice (steps 2 and 5)
    const REVEAL = {
      kind: "Right! In each second it falls more than in the one before, by the same extra amount: its velocity grows steadily.",
      deriv: `Right! $\\frac{\\mathrm{d}}{\\mathrm{d}t}\\left(y_0 - \\tfrac{1}{2}\\,g\\,t^2\\right) = 0 - \\tfrac{1}{2}\\,g \\cdot 2\\,t = -g\\,t$. With $g = ${G}$ m/s²: $v(t) = -${G}\\,t$.`,
    };
    panel.querySelectorAll(".sg-choices").forEach((group) => group.addEventListener("click", (e) => {
      const b = e.target.closest(".sg-choice"), k = group.dataset.c;
      if (!b || done[k]) return;
      group.querySelectorAll(".sg-choice").forEach((x) => x.classList.remove("sg-bad"));
      if (b.dataset.ok === "1") {
        done[k] = true; b.classList.add("sg-good");
        group.querySelectorAll(".sg-choice").forEach((x) => { if (x !== b) x.classList.add("sg-off"); x.disabled = true; });
        say(k, REVEAL[k], true);
        const rv = stepEl(k).querySelector(".sg-reveal"); if (rv) rv.hidden = false;
        if (k === "deriv") stepEl("deriv").querySelector(".sg-why").innerHTML = texD(
          `\\underbrace{y(t) = y_0 - \\tfrac{1}{2}\\,g\\,t^2}_{\\text{position}} \\;\\xrightarrow{\\ \\mathrm{d}/\\mathrm{d}t\\ }\\; \\underbrace{v(t) = -g\\,t}_{\\text{velocity}} \\;\\xrightarrow{\\ \\mathrm{d}/\\mathrm{d}t\\ }\\; \\underbrace{a = -g}_{\\text{acceleration}}`);
      } else { b.classList.add("sg-bad"); say(k, b.dataset.why, false); }
      update();
    }));

    // step 3: build the equation by dragging or tapping pieces
    const slot = stepEl("build").querySelector(".sg-slot"), bank = stepEl("build").querySelector(".sg-bank"), why = stepEl("build").querySelector(".sg-why");
    const TEXOF = Object.fromEntries([...bank.querySelectorAll(".sg-tile")].map((b) => [b.dataset.tok, b.innerHTML]));
    let built = [];
    function drawSlot() {
      slot.innerHTML = built.length ? built.map((k, i) => `<button type="button" class="sg-tile sg-placed" data-i="${i}" data-tok="${k}">${TEXOF[k]}</button>`).join("")
        : '<span class="sg-slot-empty muted">drop pieces here</span>';
      judgeBuild();
    }
    function evalBuilt(g, t, v0, y0) {
      const val = { half: "(0.5)", g: `(${g})`, a: `(${-g})`, t: `(${t})`, t2: `(${t * t})`, v0: `(${v0})`, y0: `(${y0})` };
      let e = "", prev = false;
      for (const k of built) { const o = k in val; if (o && prev) e += "*"; e += o ? val[k] : k; prev = o; }
      try { const r = new Function(`return (${e});`)(); return Number.isFinite(r) ? r : null; } catch (_) { return null; }
    }
    function judgeBuild() {
      if (done.build) return;
      why.innerHTML = "";
      if (!built.length) return say("build", "");
      const sets = [[9.8, 2, 0, 30], [5, 3, 0, 50], [12, 1.5, 0, 7]];        // Rewsna starts at rest (v0 = 0) from the ledge (y0)
      const vals = sets.map((x) => evalBuilt(...x));
      if (vals.some((y) => y === null)) return say("build", "Keep going…");
      const is = (f) => sets.every(([g, t, , y0], j) => Math.abs(vals[j] - f(g, t, y0)) < 1e-9);
      if (is((g, t, y0) => y0 - 0.5 * g * t * t)) {
        done.build = true; slot.classList.add("sg-good"); bank.querySelectorAll(".sg-tile").forEach((b) => (b.disabled = true));
        why.innerHTML = texD(`y(t) = \\underbrace{y_0}_{\\text{the ledge}} + \\underbrace{v_0\\,t}_{0:\\ \\text{starts at rest}} + \\tfrac{1}{2}\\,\\underbrace{a}_{-g}\\,t^2 = y_0 - \\tfrac{1}{2}\\,g\\,t^2`);
        say("build", "Right! Rewsna starts at the height of the ledge, $y_0$, and at rest, so $v_0\\,t = 0$. The acceleration points down, $a = -g$, so the height <b>decreases</b>: $y(t) = y_0 - \\tfrac{1}{2}\\,g\\,t^2$.", true);
        return update();
      }
      if (is((g, t, y0) => y0 + 0.5 * g * t * t)) return say("build", "Almost! Does Rewsna go up or down? Our $y$ axis points up, so what is the sign of the acceleration?");
      if (is((g, t) => -0.5 * g * t * t) || is((g, t) => 0.5 * g * t * t)) return say("build", "At $t = 0$ this puts Rewsna on the floor ($y = 0$). Where does it start?");
      if (is((g, t, y0) => y0 - g * t * t)) return say("build", "Almost! Check it at $t = 1$ s: does it give the height in your table?");
      if (is((g, t, y0) => y0 - g * t) || is((g, t, y0) => y0 - 0.5 * g * t)) return say("build", "This changes by the same amount every second, like a uniform motion. But Rewsna falls faster and faster: which power of $t$ do you need?");
      if (is((g, t, y0) => y0)) return say("build", "$y_0$ is where it starts. What has to be added as time goes by?");
      say("build", "Not yet. Where does Rewsna start, how fast is it going at the start, and what is $a$ for a falling object?");
    }
    let drag = null;
    const inside = (n, e) => { const r = n.getBoundingClientRect(); return e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom; };
    stepEl("build").addEventListener("pointerdown", (e) => {
      const t = e.target.closest(".sg-tile"); if (!t || t.disabled || done.build) return;
      drag = { tile: t, x: e.clientX, y: e.clientY, moved: false, ghost: null, from: t.classList.contains("sg-placed") ? +t.dataset.i : null };
      t.setPointerCapture?.(e.pointerId);
    });
    stepEl("build").addEventListener("pointermove", (e) => {
      if (!drag) return;
      if (!drag.moved && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 6) return;
      if (!drag.moved) { drag.moved = true; drag.ghost = drag.tile.cloneNode(true); drag.ghost.classList.add("sg-ghost"); document.body.appendChild(drag.ghost); if (drag.from !== null) drag.tile.classList.add("sg-dragging"); }
      drag.ghost.style.left = e.clientX + "px"; drag.ghost.style.top = e.clientY + "px";
      slot.classList.toggle("sg-over", inside(slot, e));
    });
    stepEl("build").addEventListener("pointerup", (e) => {
      if (!drag) return;
      const d = drag; drag = null; slot.classList.remove("sg-over"); if (d.ghost) d.ghost.remove();
      const tok = d.tile.dataset.tok;
      if (!d.moved) { if (d.from !== null) built.splice(d.from, 1); else built.push(tok); return drawSlot(); }
      if (d.from !== null) built.splice(d.from, 1);
      if (inside(slot, e)) {
        const placedT = [...slot.querySelectorAll(".sg-placed")];
        let i = placedT.findIndex((p) => { const r = p.getBoundingClientRect(); return e.clientX < r.left + r.width / 2; });
        if (i < 0) i = placedT.length; if (d.from !== null && d.from < i) i--;
        built.splice(Math.max(0, i), 0, tok);
      }
      drawSlot();
    });
    stepEl("build").addEventListener("pointercancel", () => { if (drag?.ghost) drag.ghost.remove(); drag = null; slot.classList.remove("sg-over"); });

    // ---------- tables, inputs and plots ----------
    const truth = { y: Y };
    const cells = (r) => [...panel.querySelectorAll(`input[data-row="${r}"]`)];
    const plotBox = (p) => panel.querySelector(`.sg-plot[data-p="${p}"]`);
    function readRow(r) {
      let ok = 0; const xs = [], ys = [], cs = [];
      cells(r).forEach((c, i) => {
        const x = parse(c.value); if (x === null) return mark(c, null);
        const good = Math.abs(x - truth[r][i]) <= (r === "y" ? tolRead : tol); mark(c, good); if (good) ok++;
        xs.push(T[i]); ys.push(x); cs.push(good ? GOOD : BAD);
      });
      return { ok, xs, ys, cs };
    }
    function plot(p, traces, ytitle, yr) {
      const b = plotBox(p); if (!window.Plotly || b.closest("[hidden]")) return;
      Plotly.react(b, traces, {
        paper_bgcolor: "rgba(0,0,0,0)", plot_bgcolor: "rgba(0,0,0,0)", height: 300, margin: { l: 60, r: 20, t: 20, b: 50 },
        font: { family: "Space Grotesk, system-ui, sans-serif", color: TEXT, size: 13 }, showlegend: false,
        xaxis: { title: { text: "time t (s)" }, range: [T[0] - 0.2, T[N - 1] + 0.2], dtick: 1, gridcolor: "rgba(160,175,255,.12)", zeroline: false },
        yaxis: { title: { text: ytitle }, range: yr, gridcolor: "rgba(160,175,255,.12)", zerolinecolor: "rgba(160,175,255,.3)" },
      }, { responsive: true, displaylogo: false, displayModeBar: false });
    }
    const pts = (r, c) => ({ type: "scatter", mode: "markers", x: r.xs, y: r.ys, marker: { color: r.cs, size: 10, line: { color: "#05060a", width: 1 } }, hovertemplate: "t = %{x} s<br>%{y}<extra></extra>" });
    const curve = (f, c, name) => { const ts = Array.from({ length: 81 }, (_, j) => T[0] + (T[N - 1] - T[0]) * j / 80); return { type: "scatter", mode: "lines", x: ts, y: ts.map(f), line: { color: c, width: 2.5 }, name, hovertemplate: `${name}<br>t = %{x:.2f} s<br>%{y:.1f}<extra></extra>` }; };

    function update() {
      // step 1
      const ry = readRow("y"); done.y = ry.ok === N;
      panel.querySelector(".sg-score").innerHTML = done.y ? `<span style="color:${GOOD}">All ${N} correct!</span>` : `${ry.ok} / ${N} correct`;
      // step 4
      const ein = Object.fromEntries([...panel.querySelectorAll(".sg-in")].map((e) => [e.dataset.k, e]));
      const y0 = parse(ein.y0.value), k = parse(ein.k.value), y0Ok = y0 !== null && Math.abs(y0 - H) <= tolRead, kOk = k !== null && Math.abs(k - G / 2) < 1e-9;
      mark(ein.y0, y0 === null ? null : y0Ok); mark(ein.k, k === null ? null : kOk);
      done.vals = y0Ok && kOk;
      if (done.vals) say("vals", `Right! $y(t) = ${fmt(H)} - ${fmt(G / 2)}\\,t^2$. Its curve is now drawn on the first plot: it passes through all your points.`, true);
      else if (y0 !== null && !y0Ok) say("vals", "$y_0$ is the height when the clock starts. Look at your table.");
      else if (k !== null && !kOk) say("vals", "It is half of $g$.");
      else say("vals", "");
      // step 6: v(t) = -g t
      const val = (k) => parse(ein[k].value), near = (x, y, e = 1e-6) => x !== null && Math.abs(x - y) <= e;
      const vk = val("vk"); done.veq = near(vk, -G); mark(ein.vk, vk === null ? null : done.veq);
      if (done.veq) say("veq", `Right! $v(t) = -${G}\\,t$: a straight line going down. Every second, Rewsna goes ${G} m/s faster, downwards.`, true);
      else if (near(vk, G)) say("veq", "Check the sign: Rewsna moves down, and our axis points up.");
      else say("veq", "");
      // step 7: a = dv/dt = -g
      const ak = val("ak"); done.aeq = near(ak, -G); mark(ein.ak, ak === null ? null : done.aeq);
      if (done.aeq) say("aeq", `Right! $a(t) = \\dfrac{\\mathrm{d}}{\\mathrm{d}t}(-${G}\\,t) = -${G}$ m/s². It does not depend on $t$: the acceleration is the same at every moment.`, true);
      else if (near(ak, G)) say("aeq", "Check the sign: gravity pulls down.");
      else if (ak !== null) say("aeq", "The derivative of $k\\,t$ is $k$.");
      else say("aeq", "");
      // step 8: at the floor
      const tf = val("tf"), vf = val("vf"), af = val("af"), VF = G * T[N - 1];
      const tOk = near(tf, T[N - 1], 1e-9), vOk = near(vf, VF, 1e-6), aOk = near(af, G, 1e-6);
      mark(ein.tf, tf === null ? null : tOk); mark(ein.vf, vf === null ? null : vOk); mark(ein.af, af === null ? null : aOk);
      done.floor = tOk && vOk && aOk;
      if (done.floor) say("floor", `Right! At $t = ${fmt(T[N - 1])}$ s: $|v| = ${G} \\times ${fmt(T[N - 1])} = ${fmt(VF)}$ m/s (about ${Math.round(VF * 3.6)} km/h!) and $|a| = ${G}$ m/s², the same as at any other moment. Position: a parabola. Velocity: a straight line. Acceleration: a constant.`, true);
      else if (tf !== null && !tOk) say("floor", "When is the height $y = 0$? Look at your table.");
      else if (near(vf, -VF) || near(af, -G)) say("floor", "The intensity is the size of the vector: it has no sign. The sign told us the direction.");
      else if (vf !== null && !vOk) say("floor", "Use $v(t)$ at the moment Rewsna reaches the floor.");
      else if (af !== null && !aOk) say("floor", "Does the acceleration change as Rewsna falls?");
      else say("floor", "");
      drawVectors();                                           // step 2 (it decides done.vec)
      unlock();
      if (done.floor && !finale.started) { finale.started = true; finale.play(); }
      // plots
      plot("y", [...(done.vals ? [curve((t) => H - 0.5 * G * t * t, GOOD, `y(t) = ${fmt(H)} − ${fmt(G / 2)} t²`)] : []), pts(ry)], "height y (m)", [-H * 0.05, H * 1.08]);
      showPlot("v", done.veq, () => [curve((t) => -G * t, GOOD, `v(t) = −${G} t`)], "velocity v (m/s)", [-G * T[N - 1] * 1.1, G * T[N - 1] * 0.08]);
      showPlot("a", done.aeq, () => [curve(() => -G, GOOD, `a = −${G} m/s²`)], "acceleration a (m/s²)", [-G * 1.6, G * 0.4]);
    }
    function showPlot(p, on, traces, ytitle, yr) {
      const b = plotBox(p); b.hidden = !on;
      if (on) plot(p, traces(), ytitle, yr);
    }

    // ---------- step 9: draw the vectors (velocity and acceleration) just before the floor ----------
    const VS = 10, AS = 5, DIV = 34;                           // scales: 1 division = 10 m/s, and 1 division = 5 m/s²
    const vecBox = stepEl("vec").querySelector(".sg-vec");
    const VW = 420, VH = 330, OY = 100, XV = 200, XA = 320;      // the arrows start at the snail, at height OY
    const vsvg = el("svg", { viewBox: `0 0 ${VW} ${VH}`, class: "sg-svg sg-vec-svg", role: "img", "aria-label": "Drag the tips of the velocity and acceleration arrows" }, vecBox);
    for (let k = -1; k <= 4; k++) el("line", { x1: 150, x2: VW - 20, y1: OY + k * DIV, y2: OY + k * DIV, stroke: "#2a3150", "stroke-width": k ? .8 : 1.4 }, vsvg);
    el("rect", { x: 0, y: OY + 22, width: VW, height: 8, fill: "#20253a" }, vsvg);                                  // the floor, just below
    const fl = el("text", { x: 14, y: OY + 44, fill: MUTED, "font-size": 12 }, vsvg); fl.textContent = "floor";
    const sn = el("g", { transform: `translate(80 ${OY + 22})` }, vsvg); drawSnail(el("g", {}, sn), GOLD);
    el("line", { x1: 100, x2: VW - 20, y1: OY, y2: OY, stroke: MUTED, "stroke-width": 1, "stroke-dasharray": "3 4" }, vsvg);
    const vec = {};
    const MAXX = 110, UP = 90, DOWN = 215;                     // how far a tip can go (in drawing units)
    function makeArrow(key, x, color, name) {
      const g = el("g", {}, vsvg);
      const line = el("line", { x1: x, x2: x, y1: OY, y2: OY, stroke: color, "stroke-width": 4, "stroke-linecap": "round" }, g);
      const head = el("path", { d: "", fill: color }, g);
      const handle = el("circle", { cx: x, cy: OY, r: 11, fill: color, "fill-opacity": .25, stroke: color, "stroke-width": 2, tabindex: 0, class: "sg-handle", "aria-label": `${name} arrow: use the arrow keys` }, g);
      const title = el("text", { x, y: 20, fill: color, "font-size": 14, "text-anchor": "middle", "font-weight": 700 }, g); title.textContent = name;
      vec[key] = { dx: 0, dy: 0, line, head, handle, x };
      const set = (dx, dy) => { const o = vec[key]; o.dx = Math.max(-MAXX, Math.min(MAXX, Math.round(dx))); o.dy = Math.max(-UP, Math.min(DOWN, Math.round(dy))); drawVectors(); };
      const KEYS = { ArrowDown: [0, 4], ArrowUp: [0, -4], ArrowLeft: [-4, 0], ArrowRight: [4, 0] };
      handle.addEventListener("keydown", (e) => {
        if (done.vec || !KEYS[e.key]) return;
        const [kx, ky] = KEYS[e.key]; set(vec[key].dx + kx, vec[key].dy + ky); e.preventDefault();
      });
      handle.addEventListener("pointerdown", (e) => {
        if (done.vec) return;
        handle.setPointerCapture?.(e.pointerId);
        const move = (ev) => {
          const r = vsvg.getBoundingClientRect();
          set((ev.clientX - r.left) * (VW / r.width) - x, (ev.clientY - r.top) * (VH / r.height) - OY);
        };
        const up = () => { handle.removeEventListener("pointermove", move); handle.removeEventListener("pointerup", up); };
        handle.addEventListener("pointermove", move); handle.addEventListener("pointerup", up);
      });
      vec[key].set = set;
    }
    makeArrow("v", XV, BLUE, "velocity");
    makeArrow("a", XA, VIOLET, "acceleration");
    function drawVectors() {
      for (const k in vec) {
        const o = vec[k], len = Math.hypot(o.dx, o.dy), tx = o.x + o.dx, ty = OY + o.dy;
        o.handle.setAttribute("cx", tx); o.handle.setAttribute("cy", ty);
        if (len < 14) { o.line.setAttribute("x2", o.x); o.line.setAttribute("y2", OY); o.head.setAttribute("d", ""); continue; }
        const ux = o.dx / len, uy = o.dy / len, bx = tx - ux * 14, by = ty - uy * 14;     // the head points along the arrow
        o.line.setAttribute("x2", tx - ux * 10); o.line.setAttribute("y2", ty - uy * 10);
        o.head.setAttribute("d", `M${bx - uy * 9} ${by + ux * 9} L${bx + uy * 9} ${by - ux * 9} L${tx} ${ty} Z`);
      }
    }
    function checkVectors() {                                  // runs when the student presses Check
      if (done.vec) return;
      const v = vec.v, a_ = vec.a, lv = Math.hypot(v.dx, v.dy), la = Math.hypot(a_.dx, a_.dy);
      const straightDown = (o) => o.dy > 0 && Math.abs(o.dx) <= Math.tan(12 * Math.PI / 180) * o.dy;   // within 12° of vertical
      if (lv < 14 && la < 14) return say("vec", "Drag the tips of the arrows first.");
      if (lv < 14) return say("vec", "Draw the velocity too.");
      if (la < 14) return say("vec", "Draw the acceleration too.");
      if (v.dy <= 0) return say("vec", "Not yet. Which way is Rewsna moving just before it lands?");
      if (a_.dy <= 0) return say("vec", "Not yet. Which way does gravity pull?");
      if (!straightDown(v)) return say("vec", "Almost! Rewsna falls in a straight line: does it move sideways? Look at the animation again.");
      if (!straightDown(a_)) return say("vec", "Almost! Gravity pulls towards the centre of the Earth: straight down, not sideways.");
      if (lv <= la) return say("vec", "The directions are right! But after falling for a few seconds, Rewsna is going very fast, while gravity pulls the same as always. Which arrow should be longer?");
      done.vec = true;
      vsvg.querySelectorAll(".sg-handle").forEach((h) => h.removeAttribute("tabindex"));
      say("vec", `Right! Both vectors point <b>down</b>: the velocity because Rewsna is falling, and the acceleration because gravity pulls it
        towards the floor. The velocity is the bigger one: it has been growing for the whole fall. Now let's find out how big they are.`, true);
      update();
    }
    stepEl("vec").querySelector('[data-a="checkvec"]').addEventListener("click", checkVectors);

    // ---------- the end: the fall again, with the velocity and acceleration vectors ----------
    const finale = (() => {
      const FW = 600, FH = 530, F0 = 52, F1 = 360, FX = 250;
      const fy = (y) => F0 + ((H - y) / H) * (F1 - F0);
      const VSC = 130 / (G * T[N - 1]), ASC = 4.5;              // drawing units per m/s, and per m/s²
      const fsvg = el("svg", { viewBox: `0 0 ${FW} ${FH}`, class: "sg-svg sg-finale-svg", role: "img", "aria-label": "Rewsna falling with its velocity and acceleration vectors" }, stepEl("finale").querySelector(".sg-finale"));
      el("rect", { x: 0, y: fy(H) + 15, width: FX - 22, height: FH, fill: "#2a2f45" }, fsvg);
      el("rect", { x: 0, y: fy(0) + 15, width: FW, height: FH, fill: "#20253a" }, fsvg);
      const clockF = el("text", { x: 14, y: 30, fill: TEXT, "font-size": 20, "font-family": "ui-monospace, monospace" }, fsvg);
      const sn = el("g", {}, fsvg); drawSnail(el("g", {}, sn), GOLD);
      const arrow = (color) => ({ line: el("line", { stroke: color, "stroke-width": 4, "stroke-linecap": "round" }, fsvg), head: el("path", { fill: color }, fsvg),
        lab: el("text", { fill: color, "font-size": 14, "font-weight": 700 }, fsvg) });
      const av = arrow(BLUE), aa = arrow(VIOLET); aa.left = true;
      function drawArrow(o, x, y0, len, text) {
        const tip = y0 + len;
        o.line.setAttribute("x1", x); o.line.setAttribute("x2", x); o.line.setAttribute("y1", y0); o.line.setAttribute("y2", len > 14 ? tip - 10 : y0);
        o.head.setAttribute("d", len > 14 ? `M${x - 8} ${tip - 14} L${x + 8} ${tip - 14} L${x} ${tip} Z` : "");
        o.lab.setAttribute("x", o.left ? x - 12 : x + 12); o.lab.setAttribute("text-anchor", o.left ? "end" : "start");
        o.lab.setAttribute("y", y0 + Math.max(len, 0) / 2 + 5); o.lab.textContent = text;
      }
      let t0 = null, raf = 0;
      function frame(now) {
        if (t0 === null) t0 = now;
        const t = Math.min(T[N - 1], (now - t0) / 1000), y = H - 0.5 * G * t * t, v = G * t, py0 = fy(y);
        sn.setAttribute("transform", `translate(${FX} ${py0 + 15})`);
        drawArrow(av, FX + 62, py0, v * VSC, `v = −${v.toFixed(1)} m/s`);
        drawArrow(aa, FX + 310, py0, G * ASC, `a = −${G} m/s²`);
        clockF.textContent = `t = ${t.toFixed(1)} s`;
        if (t < T[N - 1]) raf = requestAnimationFrame(frame);
      }
      stepEl("finale").querySelector('[data-a="replay"]').addEventListener("click", () => play());
      function play() { cancelAnimationFrame(raf); t0 = null; raf = requestAnimationFrame(frame); }
      return { started: false, play };
    })();
    panel.querySelectorAll("input").forEach((i) => i.addEventListener("input", update));

    btn.addEventListener("click", () => {
      const open = btn.getAttribute("aria-expanded") !== "true";
      btn.setAttribute("aria-expanded", String(open)); btn.classList.toggle("sg-out", open);
      if (open) setTimeout(() => { panel.hidden = false; requestAnimationFrame(() => panel.classList.add("sg-open")); update(); }, 650);
      else { panel.classList.remove("sg-open"); setPlaying(false); setTimeout(() => (panel.hidden = true), 350); }
    });
  }


  /* ======================================================================================
     Braking snail ("mode": "brake"): Rewsna starts with a velocity v0 and slows down at a
     constant rate until it stops. How far does it go?
     ```snailgame
     {"mode": "brake", "title": "…", "v0": 20, "a": -4, "unit": "cm", "max": 60, "t": [0, 1, 2, 3, 4, 5], "tolRead": 0.5, "vecT": [0, 2, 4]}
     ``` */
  function mountBrake(box, spec) {
    const css = getComputedStyle(document.documentElement);
    const cv = (n, f) => css.getPropertyValue(n).trim() || f;
    const GOLD = cv("--accent-2", "#f3c88b"), MUTED = cv("--muted", "#9097b3"), TEXT = cv("--text", "#e8eaf4");
    const BLUE = cv("--accent", "#9fb4ff"), VIOLET = cv("--accent-3", "#c79bff");
    const GOOD = "#8fe3b0", BAD = "#ff8a7a";
    const V0 = spec.v0 ?? 20, A = spec.a ?? -4, U = spec.unit || "cm", TS = -V0 / A, XS = V0 * TS + 0.5 * A * TS * TS;   // stops at TS, after XS
    const T = spec.t || [0, 1, 2, 3, 4, 5], N = T.length, max = spec.max || Math.ceil(XS * 1.2 / 10) * 10;
    const pos = (t) => { const tt = Math.min(Math.max(t, 0), TS); return V0 * tt + 0.5 * A * tt * tt; };
    const vel = (t) => (t >= TS ? 0 : V0 + A * t);
    const VT = spec.vecT || [0, TS * 0.4, TS * 0.8];
    const XB = spec.torrX ?? pos(VT[1] ?? TS * 0.4), VB = Math.sqrt(Math.max(0, V0 * V0 + 2 * A * XB));   // step 7 b
    const tex = (s) => window.katex ? s.replace(/\$(.+?)\$/g, (_, m) => katex.renderToString(m, { throwOnError: false })) : s;
    const parse = (s) => { const x = parseFloat(String(s).replace(",", ".").replace("−", "-")); return Number.isFinite(x) ? x : null; };
    const fmt = (x) => String(+x.toFixed(3));
    const near = (x, y, e = 1e-6) => x !== null && Math.abs(x - y) <= e;
    const mark = (e, good) => { e.classList.remove("sg-good", "sg-bad"); if (good !== null) e.classList.add(good ? "sg-good" : "sg-bad"); };
    const inp = (k) => `<input type="text" inputmode="decimal" class="sg-in" data-k="${k}" placeholder="?" aria-label="${k}">`;
    const choices = (k, opts) => `<div class="sg-choices" data-c="${k}">${opts.map(([t, ok, why]) =>
      `<button type="button" class="sg-choice" data-ok="${ok}" data-why="${why.replace(/"/g, "&quot;")}">${t}</button>`).join("")}</div>`;

    // ---------- shell button ----------
    box.innerHTML = "";
    const btn = html(`<button class="sg-button" type="button" aria-expanded="false">
        <svg class="sg-shell" viewBox="-60 -60 120 70" aria-hidden="true"></svg>
        <span class="sg-label"><span class="mono sg-kicker">Interactive exercise</span><span>${spec.title || "Rewsna brakes"}</span><span class="muted sg-hint">Tap the shell</span></span>
      </button>`);
    box.appendChild(btn);
    const sv = btn.querySelector("svg"), out = el("g", { class: "sg-body" }, sv), bodyC = "#e3d9c6";
    el("ellipse", { cx: 4, cy: -5, rx: 30, ry: 6, fill: bodyC }, out);
    el("ellipse", { cx: 30, cy: -12, rx: 7, ry: 9, fill: bodyC }, out);
    const eyes = el("g", { class: "sg-eyes" }, out);
    el("path", { d: "M30 -18 L36 -36 M33 -17 L43 -32", stroke: bodyC, "stroke-width": 2.4, "stroke-linecap": "round", fill: "none" }, eyes);
    el("circle", { cx: 36, cy: -36, r: 2.6, fill: bodyC }, eyes); el("circle", { cx: 43, cy: -32, r: 2.6, fill: bodyC }, eyes);
    el("circle", { cx: -6, cy: -24, r: 22, fill: GOLD }, sv);
    el("path", { d: spiral(-6, -24, 18), stroke: "#1a1d2b", "stroke-width": 2, fill: "none", opacity: .7 }, sv);

    // ---------- panel ----------
    const panel = html(`<div class="sg-panel" hidden>
        <div class="sg-note">${tex(`Rewsna is crawling along a ruler. When the clock starts it is at $x_0 = 0$, moving forwards at
          $v_0 = ${fmt(V0)}$ ${U}/s. But it is getting tired and slows down with a constant acceleration $a = ${fmt(A)}$ ${U}/s².
          <b>When and where does it stop?</b>`)}</div>

        <div class="sg-step sg-open" data-step="xeq">
          <p class="sg-step-title"><b>1. The equation of the position.</b> For a constant acceleration,
            $x(t) = x_0 + v_0\\,t + \\tfrac{1}{2}\\,a\\,t^2$. Put in Rewsna's values.</p>
          <div class="sg-formula"><span>$x(t) =$</span> ${inp("x0")} <span>$+$</span> ${inp("v0")} <span>$t\\ +$</span> ${inp("half")} <span>$t^2$</span></div>
          <p class="sg-msg"></p>
          <div class="sg-plot" data-p="x" hidden></div>
        </div>

        <div class="sg-step" data-step="veq" hidden>
          <p class="sg-step-title"><b>2. The equation of the velocity.</b> The velocity is the derivative of the position:
            $v(t) = \\dfrac{\\mathrm{d}}{\\mathrm{d}t}\\,x(t)$.</p>
          <div class="sg-formula"><span>$v(t) =$</span> ${inp("v0b")} <span>$+$</span> ${inp("ab")} <span>$t$</span></div>
          <p class="sg-msg"></p>
          <div class="sg-plot" data-p="v" hidden></div>
        </div>

        <div class="sg-step" data-step="stop" hidden>
          <p class="sg-step-title"><b>3. When does Rewsna stop?</b> When it stops, its velocity is zero.</p>
          <div class="sg-formula"><span>$t_{\\text{stop}} =$</span> ${inp("ts")} <span>s</span></div>
          <p class="sg-msg"></p>
        </div>

        <div class="sg-step" data-step="where" hidden>
          <p class="sg-step-title"><b>4. Where does it stop?</b> Use the equation of the position at that moment.</p>
          <div class="sg-formula"><span>$x(t_{\\text{stop}}) =$</span> ${inp("xs")} <span>${U}</span></div>
          <p class="sg-msg"></p>
        </div>

        <div class="sg-step" data-step="vec" hidden>
          <p class="sg-step-title"><b>5. Draw the vectors</b> of the velocity (blue) and of the acceleration (violet) at three moments of the path.
            Drag the tip of each arrow (or select it and use the arrow keys) to show its direction and its size compared with the
            arrows of the same colour. Then press <b>Check</b>.</p>
          <div class="sg-vecpad"></div>
          <div class="sg-controls"><button type="button" class="sg-ctl" data-a="checkvec">✓ Check</button></div>
          <p class="sg-msg"></p>
        </div>

        <div class="sg-step" data-step="dist" hidden>
          <p class="sg-step-title"><b>6. Check it another way.</b> The distance travelled is also the area under the velocity line,
            from the start until it stops. That area is a triangle.</p>
          <div class="sg-formula"><span>$d = \\dfrac{1}{2} \\times$</span> ${inp("base")} <span>s $\\times$</span> ${inp("height")} <span>${U}/s $=$</span> ${inp("d")} <span>${U}</span></div>
          <p class="sg-msg"></p>
        </div>

        <div class="sg-step" data-step="torr" hidden>
          <p class="sg-step-title"><b>7. Without the time.</b> There is another equation that links the velocity and the position directly,
            without $t$: $v^2 = v_0^2 + 2\\,a\\,(x - x_0)$.</p>
          <p class="sg-step-title">a) Use it to find again where Rewsna stops. When it stops, $v = 0$:</p>
          <div class="sg-formula"><span>$0 =$</span> ${inp("v0sq")} <span>$+\ 2 \\times$</span> ${inp("a2")} <span>$\\times\ (x - 0)$</span>
            <span>$\\Rightarrow\ x =$</span> ${inp("xt")} <span>${U}</span></div>
          <p class="sg-msg" data-m="a"></p>
          <p class="sg-step-title">b) How fast is Rewsna going when it passes $x = ${fmt(XB)}$ ${U}?</p>
          <div class="sg-formula"><span>$v^2 =$</span> ${inp("vsq")} <span>${U}²/s²</span> <span>$\\Rightarrow\ v =$</span> ${inp("vb")} <span>${U}/s</span></div>
          <p class="sg-msg" data-m="b"></p>
        </div>

        <div class="sg-step" data-step="finale" hidden>
          <p class="sg-step-title"><b>Watch it</b> with its vectors. The velocity (blue) shrinks until it is zero;
            the acceleration (violet) points backwards, against the motion, and stays the same.</p>
          <div class="sg-finale"></div>
          <div class="sg-controls"><button type="button" class="sg-ctl" data-a="replay">↺ Replay</button></div>
        </div>
      </div>`);
    box.appendChild(panel);
    if (window.katex) panel.querySelectorAll("th, .sg-step-title, .sg-formula > span").forEach((n) => (n.innerHTML = tex(n.innerHTML)));
    const stepEl = (k) => panel.querySelector(`[data-step="${k}"]`);
    const say = (k, text, good) => (stepEl(k).querySelector(".sg-msg").innerHTML = good ? `<span style="color:${GOOD}">${tex(text)}</span>` : tex(text));

    // ---------- a horizontal track with a ruler (used by the animation and by the replay) ----------
    function track(parent, W, Hh, Y, X0, X1) {
      const s = el("svg", { viewBox: `0 0 ${W} ${Hh}`, class: "sg-svg", role: "img", "aria-label": "A snail on a ruler" }, parent);
      const xOf = (x) => X0 + (x / max) * (X1 - X0);
      el("line", { x1: X0, x2: X1, y1: Y, y2: Y, stroke: MUTED, "stroke-width": 1.2 }, s);
      for (let q = 0; q <= max + 1e-9; q += 1) {
        const big = q % 10 === 0, mid = q % 5 === 0;
        el("line", { x1: xOf(q), x2: xOf(q), y1: Y, y2: Y + (big ? 12 : mid ? 8 : 4), stroke: MUTED, "stroke-width": big ? 1.2 : mid ? .8 : .5 }, s);
        if (big) { const tx = el("text", { x: xOf(q), y: Y + 28, fill: MUTED, "font-size": 13, "text-anchor": "middle" }, s); tx.textContent = q; }
      }
      const ut = el("text", { x: X1 + 8, y: Y + 28, fill: MUTED, "font-size": 13 }, s); ut.textContent = U;
      return { s, xOf };
    }

    const W = 820, X0 = 40, X1 = 790;

    // ---------- step 5: vectors at three moments ----------
    const PW = 820, PH = 270, PY = 150, VY = 62, AY = 222;     // the track, the row of velocity arrows and the row of acceleration arrows
    const pad = el("svg", { viewBox: `0 0 ${PW} ${PH}`, class: "sg-svg sg-vecpad-svg", role: "img", "aria-label": "Draw the velocity and acceleration at three moments" }, stepEl("vec").querySelector(".sg-vecpad"));
    const pxOf = (x) => 70 + (x / max) * (PW - 140);
    el("line", { x1: pxOf(0), x2: pxOf(max), y1: PY, y2: PY, stroke: MUTED, "stroke-width": 1 }, pad);
    const lv = el("text", { x: 8, y: VY + 4, fill: BLUE, "font-size": 12, "font-weight": 700 }, pad); lv.textContent = "v";
    const la = el("text", { x: 8, y: AY + 4, fill: VIOLET, "font-size": 12, "font-weight": 700 }, pad); la.textContent = "a";
    const arrows = [];
    const MAXL = 150;
    function makeArrow(x0, y0, color, name) {
      const g = el("g", {}, pad);
      el("circle", { cx: x0, cy: y0, r: 3, fill: color }, g);
      const line = el("line", { x1: x0, y1: y0, x2: x0, y2: y0, stroke: color, "stroke-width": 4, "stroke-linecap": "round" }, g);
      const head = el("path", { fill: color }, g);
      const handle = el("circle", { cx: x0, cy: y0, r: 10, fill: color, "fill-opacity": .25, stroke: color, "stroke-width": 2, tabindex: 0, class: "sg-handle", "aria-label": `${name}: use the arrow keys` }, g);
      const o = { x0, y0, dx: 0, dy: 0, line, head, handle };
      const set = (dx, dy) => { const L = Math.hypot(dx, dy), k = L > MAXL ? MAXL / L : 1; o.dx = Math.round(dx * k); o.dy = Math.round(dy * k); drawArrow(o); };
      o.set = set;
      const KEYS = { ArrowRight: [4, 0], ArrowLeft: [-4, 0], ArrowUp: [0, -4], ArrowDown: [0, 4] };
      handle.addEventListener("keydown", (e) => { if (done.vec || !KEYS[e.key]) return; set(o.dx + KEYS[e.key][0], o.dy + KEYS[e.key][1]); e.preventDefault(); });
      handle.addEventListener("pointerdown", (e) => {
        if (done.vec) return; handle.setPointerCapture?.(e.pointerId);
        const move = (ev) => { const r = pad.getBoundingClientRect(); set((ev.clientX - r.left) * (PW / r.width) - x0, (ev.clientY - r.top) * (PH / r.height) - y0); };
        const up = () => { handle.removeEventListener("pointermove", move); handle.removeEventListener("pointerup", up); };
        handle.addEventListener("pointermove", move); handle.addEventListener("pointerup", up);
      });
      return o;
    }
    function drawArrow(o) {
      const L = Math.hypot(o.dx, o.dy), tx = o.x0 + o.dx, ty = o.y0 + o.dy;
      o.handle.setAttribute("cx", tx); o.handle.setAttribute("cy", ty);
      if (L < 14) { o.line.setAttribute("x2", o.x0); o.line.setAttribute("y2", o.y0); o.head.setAttribute("d", ""); return; }
      const ux = o.dx / L, uy = o.dy / L, bx = tx - ux * 14, by = ty - uy * 14;
      o.line.setAttribute("x2", tx - ux * 10); o.line.setAttribute("y2", ty - uy * 10);
      o.head.setAttribute("d", `M${bx - uy * 8} ${by + ux * 8} L${bx + uy * 8} ${by - ux * 8} L${tx} ${ty} Z`);
    }
    VT.forEach((t) => {
      const x = pxOf(pos(t));
      el("line", { x1: x, x2: x, y1: VY - 22, y2: AY + 18, stroke: "#2a3150", "stroke-width": 1, "stroke-dasharray": "3 4" }, pad);
      const g = el("g", { transform: `translate(${x} ${PY})`, opacity: .9 }, pad); drawSnail(el("g", {}, g), GOLD);
      const lab = el("text", { x, y: 18, fill: TEXT, "font-size": 13, "text-anchor": "middle" }, pad); lab.textContent = `t = ${fmt(t)} s`;
      arrows.push({ t, v: makeArrow(x, VY, BLUE, `velocity at ${fmt(t)} s`), a: makeArrow(x, AY, VIOLET, `acceleration at ${fmt(t)} s`) });
    });
    const len = (o) => Math.hypot(o.dx, o.dy);
    const flat = (o) => Math.abs(o.dy) <= Math.tan(15 * Math.PI / 180) * Math.abs(o.dx);
    function checkVectors() {
      if (done.vec) return;
      if (arrows.some((p) => len(p.v) < 14 && p.t < TS)) return say("vec", "Draw all the velocity arrows first.");
      if (arrows.some((p) => len(p.a) < 14)) return say("vec", "Draw all the acceleration arrows too.");
      if (arrows.some((p) => p.v.dx <= 0)) return say("vec", "Not yet. Which way is Rewsna moving?");
      if (arrows.some((p) => !flat(p.v))) return say("vec", "Almost! Rewsna moves along the ruler: does its velocity point up or down at all?");
      if (arrows.some((p) => p.a.dx >= 0)) return say("vec", "Not yet. Rewsna is slowing down: does the acceleration push it forwards, or hold it back?");
      if (arrows.some((p) => !flat(p.a))) return say("vec", "Almost! The acceleration is along the ruler too.");
      for (let i = 1; i < arrows.length; i++) if (len(arrows[i].v) >= len(arrows[i - 1].v) - 4)
        return say("vec", "The directions are right! But Rewsna is slowing down: what happens to the size of its velocity as time goes by?");
      const ls = arrows.map((p) => len(p.a));
      if (Math.max(...ls) > 1.35 * Math.min(...ls)) return say("vec", "The directions are right! But Rewsna slows down by the same amount every second: should the acceleration arrows have different sizes?");
      done.vec = true;
      pad.querySelectorAll(".sg-handle").forEach((h) => h.removeAttribute("tabindex"));
      say("vec", "Right! The velocity points <b>forwards</b> and gets <b>shorter</b>, because Rewsna slows down. The acceleration points <b>backwards</b>, against the motion, and has the <b>same size</b> at every moment. When velocity and acceleration point in opposite directions, the object slows down.", true);
      update();
    }
    stepEl("vec").querySelector('[data-a="checkvec"]').addEventListener("click", checkVectors);

    const done = { xeq: false, veq: false, stop: false, where: false, vec: false, dist: false, torr: false };

    // ---------- plots ----------
    const plotBox = (p) => panel.querySelector(`.sg-plot[data-p="${p}"]`);
    function plot(p, traces, ytitle, yr, extra = {}) {
      const b = plotBox(p); if (!window.Plotly || b.closest("[hidden]")) return;
      Plotly.react(b, traces, Object.assign({
        paper_bgcolor: "rgba(0,0,0,0)", plot_bgcolor: "rgba(0,0,0,0)", height: 300, margin: { l: 60, r: 20, t: 20, b: 50 },
        font: { family: "Space Grotesk, system-ui, sans-serif", color: TEXT, size: 13 }, showlegend: false,
        xaxis: { title: { text: "time t (s)" }, range: [T[0] - 0.2, T[N - 1] + 0.2], dtick: 1, gridcolor: "rgba(160,175,255,.12)", zeroline: false },
        yaxis: { title: { text: ytitle }, range: yr, gridcolor: "rgba(160,175,255,.12)", zerolinecolor: "rgba(160,175,255,.3)" },
      }, extra), { responsive: true, displaylogo: false, displayModeBar: false });
    }
    const curve = (f, c, name, fill) => { const ts = Array.from({ length: 81 }, (_, j) => T[0] + (T[N - 1] - T[0]) * j / 80);
      return { type: "scatter", mode: "lines", x: ts, y: ts.map(f), line: { color: c, width: 2.5 }, name, fill: fill || "none", fillcolor: "rgba(143,227,176,.18)",
        hovertemplate: `${name}<br>t = %{x:.2f} s<br>%{y:.2f}<extra></extra>` }; };

    // ---------- update: checks every input, opens the next steps, draws the plots ----------
    const ein = Object.fromEntries([...panel.querySelectorAll(".sg-in")].map((e) => [e.dataset.k, e]));
    const val = (k) => parse(ein[k].value);
    const ORDER = [["veq", "xeq"], ["stop", "veq"], ["where", "stop"], ["vec", "where"], ["dist", "vec"], ["torr", "dist"], ["finale", "torr"]];
    const sgn = (x) => (x < 0 ? "-" : "+");
    function update() {
      // step 1: x(t) = x0 + v0 t + ½ a t²
      const x0 = val("x0"), v0 = val("v0"), h = val("half");
      const x0Ok = near(x0, 0), v0Ok = near(v0, V0), hOk = near(h, A / 2);
      mark(ein.x0, x0 === null ? null : x0Ok); mark(ein.v0, v0 === null ? null : v0Ok); mark(ein.half, h === null ? null : hOk);
      done.xeq = x0Ok && v0Ok && hOk;
      if (done.xeq) say("xeq", `Right! $x(t) = ${fmt(V0)}\\,t ${sgn(A)} ${fmt(Math.abs(A / 2))}\\,t^2$. Its graph is a parabola: Rewsna moves forwards, more and more slowly.`, true);
      else if (near(h, A)) say("xeq", "Careful: the number in front of $t^2$ is <b>half</b> of the acceleration.");
      else if (near(h, -A / 2)) say("xeq", "Check the sign: the acceleration is negative.");
      else if (x0 !== null && !x0Ok) say("xeq", "Where is Rewsna when the clock starts?");
      else say("xeq", "");
      // step 2: v(t) = v0 + a t
      const v0b = val("v0b"), ab = val("ab");
      mark(ein.v0b, v0b === null ? null : near(v0b, V0)); mark(ein.ab, ab === null ? null : near(ab, A));
      done.veq = near(v0b, V0) && near(ab, A);
      if (done.veq) say("veq", `Right! $\\dfrac{\\mathrm{d}}{\\mathrm{d}t}\\left(${fmt(V0)}\\,t ${sgn(A)} ${fmt(Math.abs(A / 2))}\\,t^2\\right) = ${fmt(V0)} ${sgn(A)} ${fmt(Math.abs(A))}\\,t$. A straight line going down: the velocity decreases by ${fmt(-A)} ${U}/s every second.`, true);
      else if (near(ab, A / 2)) say("veq", "Use the power rule: the derivative of $t^2$ is $2\\,t$.");
      else if (near(v0b, 0)) say("veq", "The derivative of $" + fmt(V0) + "\\,t$ is " + fmt(V0) + ", not 0.");
      else say("veq", "");
      // step 3: v(t) = 0
      const ts = val("ts"); done.stop = near(ts, TS); mark(ein.ts, ts === null ? null : done.stop);
      if (done.stop) say("stop", `Right! $${fmt(V0)} ${sgn(A)} ${fmt(Math.abs(A))}\\,t = 0$, so $t_{\\text{stop}} = \\dfrac{${fmt(V0)}}{${fmt(Math.abs(A))}} = ${fmt(TS)}$ s.`, true);
      else if (ts !== null) say("stop", "Make $v(t) = 0$ and solve for $t$.");
      else say("stop", "");
      // step 4: x(t_stop)
      const xs = val("xs"); done.where = near(xs, XS); mark(ein.xs, xs === null ? null : done.where);
      if (done.where) say("where", `Right! $x(${fmt(TS)}) = ${fmt(V0)} \\times ${fmt(TS)} ${sgn(A)} ${fmt(Math.abs(A / 2))} \\times ${fmt(TS)}^2 = ${fmt(V0 * TS)} - ${fmt(Math.abs(A / 2) * TS * TS)} = ${fmt(XS)}$ ${U}. Rewsna stops at ${fmt(XS)} ${U}, after ${fmt(TS)} s.`, true);
      else if (xs !== null) say("where", `Put $t = ${fmt(TS)}$ s in $x(t)$.`);
      else say("where", "");
      // step 6: area under v(t)
      const bs = val("base"), hg = val("height"), d = val("d");
      const bOk = near(bs, TS), hOk2 = near(hg, V0), dOk = near(d, XS);
      mark(ein.base, bs === null ? null : bOk); mark(ein.height, hg === null ? null : hOk2); mark(ein.d, d === null ? null : dOk);
      done.dist = bOk && hOk2 && dOk;
      if (done.dist) say("dist", `Well done! $d = \\tfrac{1}{2} \\times ${fmt(TS)} \\times ${fmt(V0)} = ${fmt(XS)}$ ${U}: the same as you found with $x(t)$. The area under the velocity line is the distance travelled.`, true);
      else if (bs !== null && !bOk) say("dist", "The base of the triangle is the time it takes to stop.");
      else if (hg !== null && !hOk2) say("dist", "The height of the triangle is the velocity at the start.");
      else if (d !== null && !dOk && bOk && hOk2) say("dist", "Now multiply: half of the base times the height.");
      else say("dist", "");
      // step 7: v² = v0² + 2a(x − x0)
      const sayM = (m, text, good) => (stepEl("torr").querySelector(`[data-m="${m}"]`).innerHTML = good ? `<span style="color:${GOOD}">${tex(text)}</span>` : tex(text));
      const v0sq = val("v0sq"), a2 = val("a2"), xt = val("xt"), vsq = val("vsq"), vbv = val("vb");
      const sqOk = near(v0sq, V0 * V0), a2Ok = near(a2, A), xtOk = near(xt, XS), vsqOk = near(vsq, VB * VB), vbOk = near(vbv, VB, 1e-3);
      mark(ein.v0sq, v0sq === null ? null : sqOk); mark(ein.a2, a2 === null ? null : a2Ok); mark(ein.xt, xt === null ? null : xtOk);
      mark(ein.vsq, vsq === null ? null : vsqOk); mark(ein.vb, vbv === null ? null : vbOk);
      const partA = sqOk && a2Ok && xtOk, partB = vsqOk && vbOk;
      if (partA) sayM("a", `Right! $0 = ${fmt(V0 * V0)} ${sgn(A)} ${fmt(Math.abs(2 * A))}\\,x$, so $x = \\dfrac{${fmt(V0 * V0)}}{${fmt(Math.abs(2 * A))}} = ${fmt(XS)}$ ${U}: the same place, found without knowing the time.`, true);
      else if (near(v0sq, V0)) sayM("a", "Careful: it is $v_0^2$, the initial velocity squared.");
      else if (near(a2, -A)) sayM("a", "Check the sign of the acceleration.");
      else if (xt !== null && !xtOk && sqOk && a2Ok) sayM("a", "Solve for $x$: move the term with $x$ to the other side and divide.");
      else sayM("a", "");
      if (partB) sayM("b", `Right! $v^2 = ${fmt(V0 * V0)} ${sgn(A)} ${fmt(Math.abs(2 * A))} \\times ${fmt(XB)} = ${fmt(VB * VB)}$, so $v = \\sqrt{${fmt(VB * VB)}} = ${fmt(VB)}$ ${U}/s. Check it with $v(t)$: Rewsna is at ${fmt(XB)} ${U} at $t = ${fmt((V0 - VB) / -A)}$ s, and $v(${fmt((V0 - VB) / -A)}) = ${fmt(VB)}$ ${U}/s.`, true);
      else if (vsq !== null && !vsqOk) sayM("b", `Put $x = ${fmt(XB)}$ in $v^2 = ${fmt(V0 * V0)} ${sgn(A)} ${fmt(Math.abs(2 * A))}\\,x$.`);
      else if (vbv !== null && !vbOk && vsqOk) sayM("b", "You found $v^2$: now take the square root.");
      else sayM("b", "");
      done.torr = partA && partB;

      // open the next steps
      for (const [k, need] of ORDER) { const e = stepEl(k); if (done[need] && e.hidden) { e.hidden = false; requestAnimationFrame(() => e.classList.add("sg-open")); } }
      if (done.torr && !finale.started) { finale.started = true; finale.play(); }
      // plots: x(t) after step 1, v(t) after step 2; the stopping point and the area appear as they are found
      const stopNote = (y, text) => ({ x: TS, y, text, showarrow: true, arrowcolor: GOOD, ax: 0, ay: -34, font: { color: GOOD } });
      const xb = plotBox("x"); xb.hidden = !done.xeq;
      if (done.xeq) plot("x", [curve(pos, GOOD, "x(t)"), ...(done.where ? [{ type: "scatter", mode: "markers", x: [TS], y: [XS], marker: { color: GOLD, size: 12 }, hoverinfo: "skip" }] : [])],
        `position x (${U})`, [-max * 0.04, max * 1.05], done.where ? { annotations: [stopNote(XS, `stops at x = ${fmt(XS)} ${U}`)] } : {});
      const vb = plotBox("v"); vb.hidden = !done.veq;
      if (done.veq) plot("v", [curve(vel, GOOD, "v(t)", done.vec ? "tozeroy" : "none"), ...(done.stop ? [{ type: "scatter", mode: "markers", x: [TS], y: [0], marker: { color: GOLD, size: 12 }, hoverinfo: "skip" }] : [])],
        `velocity v (${U}/s)`, [-V0 * 0.08, V0 * 1.15],
        { annotations: [...(done.stop ? [stopNote(0, `v = 0 at t = ${fmt(TS)} s`)] : []), ...(done.vec ? [{ x: TS / 3, y: V0 / 4, text: done.dist ? `area = ${fmt(XS)} ${U}` : "area = ?", showarrow: false, font: { color: GOOD, size: 14 } }] : [])] });
    }
    panel.querySelectorAll("input").forEach((i) => i.addEventListener("input", update));

    // ---------- the end: the motion again, with its vectors ----------
    const finale = (() => {
      const { s: fs, xOf: fx } = track(stepEl("finale").querySelector(".sg-finale"), W, 230, 150, X0, X1);
      const clk = el("text", { x: 14, y: 30, fill: TEXT, "font-size": 20, "font-family": "ui-monospace, monospace" }, fs);
      const sn = el("g", {}, fs); drawSnail(el("g", {}, sn), GOLD);
      const mk = (c) => ({ line: el("line", { stroke: c, "stroke-width": 4, "stroke-linecap": "round" }, fs), head: el("path", { fill: c }, fs), lab: el("text", { fill: c, "font-size": 14, "font-weight": 700 }, fs) });
      const av = mk(BLUE), aa = mk(VIOLET), VSC = 150 / V0, ASC = 60 / Math.abs(A);
      function arrowH(o, x, y, L, text) {
        const tip = x + L, s = Math.sign(L) || 1;
        o.line.setAttribute("x1", x); o.line.setAttribute("y1", y); o.line.setAttribute("y2", y); o.line.setAttribute("x2", Math.abs(L) > 14 ? tip - s * 10 : x);
        o.head.setAttribute("d", Math.abs(L) > 14 ? `M${tip - s * 14} ${y - 8} L${tip - s * 14} ${y + 8} L${tip} ${y} Z` : "");
        o.lab.setAttribute("x", L >= 0 ? x + Math.max(L, 0) + 8 : x + L - 8); o.lab.setAttribute("text-anchor", L >= 0 ? "start" : "end"); o.lab.setAttribute("y", y + 5); o.lab.textContent = text;
      }
      let t0 = null, raf = 0;
      function frame(now) {
        if (t0 === null) t0 = now;
        const t = Math.min(T[N - 1], (now - t0) / 1000), x = fx(pos(t)), v = vel(t), moving = t < TS;
        sn.setAttribute("transform", `translate(${x} 150)`);
        arrowH(av, x, 62, v * VSC, `v = ${v.toFixed(1)} ${U}/s`);
        arrowH(aa, x, 98, moving ? A * ASC : 0, moving ? `a = ${fmt(A).replace("-", "−")} ${U}/s²` : "a = 0 (stopped)");
        clk.textContent = `t = ${t.toFixed(1)} s`;
        if (t < T[N - 1]) raf = requestAnimationFrame(frame);
      }
      function play() { cancelAnimationFrame(raf); t0 = null; raf = requestAnimationFrame(frame); }
      stepEl("finale").querySelector('[data-a="replay"]').addEventListener("click", play);
      return { started: false, play };
    })();

    btn.addEventListener("click", () => {
      const open = btn.getAttribute("aria-expanded") !== "true";
      btn.setAttribute("aria-expanded", String(open)); btn.classList.toggle("sg-out", open);
      if (open) setTimeout(() => { panel.hidden = false; requestAnimationFrame(() => panel.classList.add("sg-open")); update(); }, 650);
      else { panel.classList.remove("sg-open"); setTimeout(() => (panel.hidden = true), 350); }
    });
  }

  /* Explorer: sliders for x0, v0 and a; the graphs of x(t), v(t) and a(t) change as they move.
     ```snailgame
     {"mode": "explore", "title": "…", "unit": "cm", "tMax": 10}
     ``` */
  function mountExplore(box, spec) {
    const css = getComputedStyle(document.documentElement);
    const cv = (n, f) => css.getPropertyValue(n).trim() || f;
    const GOLD = cv("--accent-2", "#f3c88b"), MUTED = cv("--muted", "#9097b3"), TEXT = cv("--text", "#e8eaf4");
    const BLUE = cv("--accent", "#9fb4ff"), VIOLET = cv("--accent-3", "#c79bff"), GOOD = "#8fe3b0";
    const U = spec.unit || "cm", TM = spec.tMax || 10, XR = spec.xRange || 100, VR = spec.vRange || 30, AR = spec.aRange || 3;
    const tex = (s) => window.katex ? s.replace(/\$(.+?)\$/g, (_, m) => katex.renderToString(m, { throwOnError: false })) : s;
    const fmt = (x) => String(+(+x).toFixed(2)).replace("-", "−");
    const texNum = (x) => String(+(+x).toFixed(2));
    // A sum of terms written the way you would write it by hand: no "+ −", no "0 t"
    function sum(terms) {
      let s = "";
      for (const [c, tail] of terms) {
        if (Math.abs(c) < 1e-9) continue;
        const abs = Math.abs(c), num = tail && abs === 1 ? "" : texNum(abs);
        s += (s ? (c < 0 ? " - " : " + ") : (c < 0 ? "-" : "")) + num + (tail ? (num ? "\\," : "") + tail : "");
      }
      return s || "0";
    }

    const PRESETS = {
      uniform: [["$v > 0$", { x0: 20, v0: 6, a: 0 }], ["$v < 0$", { x0: 60, v0: -8, a: 0 }], ["$v = 0$", { x0: 30, v0: 0, a: 0 }]],
      accel: [["$v_0 > 0,\\ a > 0$", { x0: 20, v0: 2, a: 1.2 }], ["$v_0 > 0,\\ a < 0$", { x0: 20, v0: 12, a: -1.4 }],
               ["$v_0 < 0,\\ a > 0$", { x0: 40, v0: -10, a: 1.6 }], ["$v_0 = 0,\\ a < 0$", { x0: 80, v0: 0, a: -1.6 }]],
    };
    const S = { mode: spec.start === "accel" ? "accel" : "uniform", x0: 20, v0: 6, a: 0, show: "x", t: 0, playing: false };

    box.innerHTML = "";
    const panel = html(`<div class="sg-panel sg-open sg-explore">
        <p class="mono sg-kicker">Explore</p>
        <p class="sg-step-title"><b>${spec.title || "Move the sliders and watch the graph"}</b></p>
        <div class="sg-tabs" role="tablist">
          <button type="button" class="sg-ctl" data-mode="uniform">Uniform motion</button>
          <button type="button" class="sg-ctl" data-mode="accel">Uniformly accelerated motion</button>
        </div>
        <div class="sg-eqline">
          <div class="sg-eq-general"></div>
          <div class="sg-eq-numbers"></div>
        </div>
        <div class="sg-sliders">
          <label data-s="x0"><span class="sg-sl-name">${tex("$x_0$")}</span><input type="range" min="${-XR / 2}" max="${XR / 2 + 30}" step="5" data-k="x0"><span class="sg-sl-val"></span></label>
          <label data-s="v0"><span class="sg-sl-name"></span><input type="range" min="-12" max="12" step="1" data-k="v0"><span class="sg-sl-val"></span></label>
          <label data-s="a"><span class="sg-sl-name">${tex("$a$")}</span><input type="range" min="-2" max="2" step="0.2" data-k="a"><span class="sg-sl-val"></span></label>
        </div>
        <div class="sg-presets"><span class="muted">Try:</span> <span class="sg-preset-list"></span></div>
        <svg class="sg-svg sg-ex-track" viewBox="0 0 640 96" aria-label="Rewsna on the ruler"></svg>
        <div class="sg-controls">
          <button type="button" class="sg-ctl" data-a="play">▶ Play the motion</button>
          <span class="sg-graph-tabs">
            <button type="button" class="sg-ctl" data-show="x">${tex("$x(t)$")}</button>
            <button type="button" class="sg-ctl" data-show="v">${tex("$v(t)$")}</button>
            <button type="button" class="sg-ctl" data-show="a">${tex("$a(t)$")}</button>
          </span>
        </div>
        <div class="sg-plot" data-p="ex"></div>
        <p class="sg-msg sg-ex-msg"></p>
      </div>`);
    box.appendChild(panel);
    const q = (s) => panel.querySelector(s), qa = (s) => [...panel.querySelectorAll(s)];
    const sl = Object.fromEntries(qa(".sg-sliders input").map((e) => [e.dataset.k, e]));

    // ---------- the ruler with Rewsna ----------
    const svg = q(".sg-ex-track"), L = 40, R = 600, XMIN = -XR / 2, XMAX = XR / 2 + 30;
    const sx = (x) => L + (R - L) * (x - XMIN) / (XMAX - XMIN), BASE = 62;
    el("line", { x1: L, y1: BASE, x2: R, y2: BASE, stroke: MUTED, "stroke-width": 1.5 }, svg);
    for (let x = XMIN; x <= XMAX + 1e-9; x += 5) {
      const big = Math.abs(x % 20) < 1e-9;
      el("line", { x1: sx(x), y1: BASE, x2: sx(x), y2: BASE + (big ? 9 : 4), stroke: x === 0 ? GOLD : MUTED, "stroke-width": x === 0 ? 2 : 1 }, svg);
      if (big) el("text", { x: sx(x), y: BASE + 24, "text-anchor": "middle", fill: x === 0 ? GOLD : MUTED, "font-size": 12, "font-family": "JetBrains Mono, monospace" }, svg).textContent = String(x).replace("-", "−");
    }
    el("text", { x: R + 8, y: BASE + 4, fill: MUTED, "font-size": 13, "font-style": "italic" }, svg).textContent = `x (${U})`;
    const dots = el("g", {}, svg);
    const x0mark = el("path", { fill: BLUE }, svg);
    const snail = el("g", {}, svg), flip = el("g", {}, snail); drawSnail(flip, GOLD);
    const out = el("text", { y: 22, "font-size": 12, fill: MUTED, "text-anchor": "middle" }, svg);

    const pos = (t) => S.x0 + S.v0 * t + 0.5 * S.a * t * t, vel = (t) => S.v0 + S.a * t;
    function placeSnail(t) {
      const x = pos(t), v = vel(t), inside = x >= XMIN && x <= XMAX;
      const c = Math.max(XMIN, Math.min(XMAX, x));
      snail.setAttribute("transform", `translate(${sx(c)} ${BASE - 2}) scale(.62)`);
      snail.setAttribute("opacity", inside ? 1 : .3);
      if (Math.abs(v) > 1e-9) flip.setAttribute("transform", v < 0 ? "scale(-1 1)" : "");
      out.setAttribute("x", sx(c)); out.textContent = inside ? "" : (x > XMAX ? "off the ruler →" : "← off the ruler");
    }

    // ---------- the graph ----------
    const plotBox = q('.sg-plot[data-p="ex"]');
    function draw() {
      const ts = Array.from({ length: 101 }, (_, j) => TM * j / 100);
      const f = S.show === "x" ? pos : S.show === "v" ? vel : () => S.a;
      const col = S.show === "x" ? GOLD : S.show === "v" ? BLUE : VIOLET;
      const yr = S.show === "x" ? [XMIN - 20, XMAX + 20] : S.show === "v" ? [-VR, VR] : [-AR, AR];
      const yt = S.show === "x" ? `position x (${U})` : S.show === "v" ? `velocity v (${U}/s)` : `acceleration a (${U}/s²)`;
      const traces = [{ type: "scatter", mode: "lines", x: ts, y: ts.map(f), line: { color: col, width: 3 }, hovertemplate: `t = %{x:.1f} s<br>%{y:.1f}<extra></extra>` }];
      const notes = [], shapes = [];
      // start value on the vertical axis, like x0 in the textbook pictures
      const y0 = f(0), lab = S.show === "x" ? "x₀" : S.show === "v" ? (S.mode === "uniform" ? "v" : "v₀") : "a";
      traces.push({ type: "scatter", mode: "markers", x: [0], y: [y0], marker: { color: col, size: 9 }, hoverinfo: "skip" });
      notes.push({ x: 0, y: y0, text: lab, showarrow: false, xanchor: "right", xshift: -8, font: { color: col, size: 15 } });
      // the box with the signs
      const sg = (x) => (Math.abs(x) < 1e-9 ? "= 0" : x > 0 ? "> 0" : "< 0");
      const box1 = S.mode === "uniform" ? `v ${sg(S.v0)}` : `v₀ ${sg(S.v0)}<br>a ${sg(S.a)}`;
      notes.push({ xref: "paper", yref: "paper", x: .98, y: .96, xanchor: "right", yanchor: "top", text: box1, showarrow: false, align: "left",
        bgcolor: "rgba(160,175,255,.14)", bordercolor: "rgba(160,175,255,.35)", borderpad: 6, font: { size: 15, color: TEXT } });
      // where it turns back (x graph) or where v crosses zero (v graph)
      if (S.mode === "accel" && Math.abs(S.a) > 1e-9 && S.show !== "a") {
        const tt = -S.v0 / S.a;
        if (tt > 1e-9 && tt < TM) {
          const yy = f(tt);
          traces.push({ type: "scatter", mode: "markers", x: [tt], y: [yy], marker: { color: GOOD, size: 9, symbol: "diamond" }, hoverinfo: "skip" });
          notes.push({ x: tt, y: yy, text: S.show === "x" ? `turns back<br>t = ${fmt(tt)} s` : `v = 0 at t = ${fmt(tt)} s`, showarrow: true, arrowcolor: GOOD, ax: 0, ay: S.show === "x" ? (S.a < 0 ? -36 : 36) : -32, font: { color: GOOD, size: 12 } });
        }
      }
      if (S.playing || S.t > 0) {
        shapes.push({ type: "line", x0: S.t, x1: S.t, yref: "paper", y0: 0, y1: 1, line: { color: "rgba(232,234,244,.35)", width: 1, dash: "dot" } });
        traces.push({ type: "scatter", mode: "markers", x: [S.t], y: [f(S.t)], marker: { color: TEXT, size: 10, line: { color: col, width: 2 } }, hoverinfo: "skip" });
      }
      if (!window.Plotly) return;
      Plotly.react(plotBox, traces, {
        paper_bgcolor: "rgba(0,0,0,0)", plot_bgcolor: "rgba(0,0,0,0)", height: 340, margin: { l: 64, r: 20, t: 16, b: 50 },
        font: { family: "Space Grotesk, system-ui, sans-serif", color: TEXT, size: 13 }, showlegend: false, annotations: notes, shapes,
        xaxis: { title: { text: "time t (s)" }, range: [-0.3, TM + 0.2], dtick: 1, gridcolor: "rgba(160,175,255,.12)", zeroline: false },
        yaxis: { title: { text: yt }, range: yr, gridcolor: "rgba(160,175,255,.12)", zerolinecolor: "rgba(160,175,255,.45)", zerolinewidth: 1.5 },
      }, { responsive: true, displaylogo: false, displayModeBar: false });
    }

    // ---------- what the graph says ----------
    function explain() {
      const { x0, v0, a } = S, m = [];
      if (S.mode === "uniform" || Math.abs(a) < 1e-9) {
        if (S.show === "x") {
          m.push(`The graph of $x(t)$ is a <b>straight line</b> that crosses the vertical axis at $x_0 = ${texNum(x0)}$ ${U} and has slope $v = ${texNum(v0)}$ ${U}/s.`);
          if (v0 > 0) m.push("The line goes <b>up</b>: the position increases, Rewsna moves forwards. A bigger $v$ makes it steeper.");
          else if (v0 < 0) m.push("The line goes <b>down</b>: the position decreases, Rewsna moves backwards." + (x0 > 0 && -x0 / v0 <= TM ? ` It passes the origin at $t = ${texNum(-x0 / v0)}$ s.` : ""));
          else m.push("The line is <b>horizontal</b>: the position does not change, Rewsna is at rest.");
          if (S.mode === "accel") m.push("With $a = 0$ the parabola becomes a straight line: a uniform motion.");
        } else if (S.show === "v") m.push(`The velocity is <b>constant</b>: a horizontal line at $${texNum(v0)}$ ${U}/s.`);
        else m.push("The acceleration is <b>zero</b>: the velocity never changes.");
      } else {
        const tt = -v0 / a;
        if (S.show === "x") {
          m.push(`The graph of $x(t)$ is a <b>parabola</b>. It starts at $x_0 = ${texNum(x0)}$ ${U} with slope $v_0 = ${texNum(v0)}$ ${U}/s.`);
          m.push(a > 0 ? "With $a > 0$ it curves <b>upwards</b> (concave up)." : "With $a < 0$ it curves <b>downwards</b> (concave down).");
        } else if (S.show === "v") m.push(`The graph of $v(t) = ${sum([[v0, ""], [a, "t"]])}$ is a straight line with slope $a = ${texNum(a)}$ ${U}/s².`);
        else m.push(`The acceleration is constant: a horizontal line at $a = ${texNum(a)}$ ${U}/s². Its area up to $t$ is how much the velocity changed.`);
        if (Math.abs(v0) < 1e-9) m.push("Rewsna starts <b>from rest</b> and speeds up " + (a > 0 ? "forwards." : "backwards."));
        else if (v0 * a > 0) m.push("$v_0$ and $a$ have the <b>same sign</b>: Rewsna speeds up all the time.");
        else m.push(`$v_0$ and $a$ have <b>opposite signs</b>: Rewsna slows down` + (tt < TM ? `, stops for an instant at $t = ${texNum(tt)}$ s and then moves back, faster and faster.` : `; it would stop at $t = ${texNum(tt)}$ s, after the end of the graph.`));
      }
      q(".sg-ex-msg").innerHTML = tex(m.join(" "));
    }

    // ---------- equations, sliders, buttons ----------
    function refresh() {
      const acc = S.mode === "accel";
      qa("[data-mode]").forEach((b) => b.classList.toggle("sg-on", b.dataset.mode === S.mode));
      qa("[data-show]").forEach((b) => b.classList.toggle("sg-on", b.dataset.show === S.show));
      q('[data-s="a"]').hidden = !acc;
      q('[data-s="v0"] .sg-sl-name').innerHTML = tex(acc ? "$v_0$" : "$v$");
      for (const k of ["x0", "v0", "a"]) { sl[k].value = S[k]; q(`[data-s="${k}"] .sg-sl-val`).textContent = `${fmt(S[k])} ${k === "x0" ? U : k === "v0" ? U + "/s" : U + "/s²"}`; }
      q(".sg-eq-general").innerHTML = tex(acc ? "$x(t) = x_0 + v_0\\,t + \\tfrac{1}{2}\\,a\\,t^2 \\qquad v(t) = v_0 + a\\,t$" : "$x(t) = x_0 + v\\,t \\qquad v(t) = v$");
      q(".sg-eq-numbers").innerHTML = tex(`$x(t) = ${sum([[S.x0, ""], [S.v0, "t"], [acc ? S.a / 2 : 0, "t^2"]])} \\qquad v(t) = ${sum([[S.v0, ""], [acc ? S.a : 0, "t"]])}$`);
      q(".sg-preset-list").innerHTML = PRESETS[S.mode].map(([t], i) => `<button type="button" class="sg-ctl sg-preset" data-i="${i}">${tex(t)}</button>`).join(" ");
      x0mark.setAttribute("d", `M${sx(S.x0)} ${BASE + 2} l-5 8 h10 z`);
      dots.innerHTML = "";
      placeSnail(S.t); draw(); explain();
    }
    function stop() { S.playing = false; q('[data-a="play"]').textContent = "▶ Play the motion"; }
    panel.addEventListener("input", (e) => {
      const k = e.target.dataset && e.target.dataset.k; if (!k) return;
      S[k] = +e.target.value; stop(); S.t = 0; refresh();
    });
    panel.addEventListener("click", (e) => {
      const b = e.target.closest("button"); if (!b) return;
      if (b.dataset.mode) { stop(); S.mode = b.dataset.mode; S.t = 0; Object.assign(S, PRESETS[S.mode][S.mode === "accel" ? 1 : 0][1]); refresh(); }
      else if (b.dataset.show) { S.show = b.dataset.show; draw(); explain(); }
      else if (b.classList.contains("sg-preset")) { stop(); S.t = 0; Object.assign(S, PRESETS[S.mode][+b.dataset.i][1]); refresh(); }
      else if (b.dataset.a === "play") {
        if (S.playing) { stop(); return; }
        S.playing = true; b.textContent = "■ Stop"; S.t = 0; dots.innerHTML = "";
        let start = null, lastDot = -1;
        const frame = (now) => {
          if (!S.playing) return;
          if (start === null) start = now;
          S.t = Math.min(TM, (now - start) / 1000);
          const sec = Math.floor(S.t + 1e-9);
          for (let k = lastDot + 1; k <= sec; k++) {
            const x = pos(k); if (x >= XMIN && x <= XMAX) el("circle", { cx: sx(x), cy: BASE, r: 3.6, fill: GOLD, opacity: .85 }, dots);
            lastDot = k;
          }
          placeSnail(S.t); draw();
          if (S.t < TM) requestAnimationFrame(frame); else stop();
        };
        requestAnimationFrame(frame);
      }
    });
    if (S.mode === "accel") Object.assign(S, PRESETS.accel[1][1]);
    refresh();
  }

  window.SnailGame = { mount: (box, spec) => (spec.mode === "fall" ? mountFall(box, spec) : spec.mode === "brake" ? mountBrake(box, spec) : spec.mode === "explore" ? mountExplore(box, spec) : mount(box, spec)) };
})();
