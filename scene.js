// The banknote behind the assistant: guilloches, engraved portrait and parallax. Purely decorative: the page works
// the same without it. No image is generated on the server and no library is used.
//   Scene.go(1 | 2 | 3 | "chat")  moves the camera to an onboarding step, or opens the medallion on the conversation
//   Scene.scroll(top, progress)   the parallax follows the scroll of the step or of the conversation
//   Scene.calm(true | false)      stops the parallax while the AI needs the graphics card
(function () {
  "use strict";
  const root = document.documentElement, $ = s => document.querySelector(s);
  const scene = $(".scene");
  if (!scene) return;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  const TEAL = "#1d7a78", ROSE = "#c23a63", RED = "#d3371f";
  const el = { waves: $(".s-waves"), a: $(".s-a"), b: $(".s-b"), corner: $(".s-corner"), portal: $(".portal"), deep: $(".s-deep"), ring: $(".s-ring"), drift: $(".s-drift"), face: $(".s-face"), thread: $(".thread i") };
  const light = [el.waves, el.a, el.b, el.corner];
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const mix = (a, b, t) => a + (b - a) * t;
  const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

  let W = 0, H = 0, small = false, TILE = 0;
  let name = null, from = null, to = null, start = 0, duration = 0;
  let scrollTo = 0, scrolled = 0, mx = 0, my = 0, px = 0, py = 0, calm = false, queued = false, lightDrawn = false;

  // ---------- Drawing ----------
  function prep(c, w, h) {
    // Capped resolution: the AI model needs the graphics memory more than the scenery does.
    const k = Math.min(devicePixelRatio || 1, small ? 1.5 : 2, 1700 / Math.max(w, h));
    c.width = Math.round(w * k); c.height = Math.round(h * k);
    c.style.width = w + "px"; c.style.height = h + "px";
    const g = c.getContext("2d");
    g.scale(k, k);
    return g;
  }
  function gradient(g, x0, y0, x1, y1, colors) {
    const gr = g.createLinearGradient(x0, y0, x1, y1);
    colors.forEach((c, i) => gr.addColorStop(i / (colors.length - 1), c));
    return gr;
  }
  // bands: [mean radius, amplitude, petals, lines, second frequency]
  function rosette(c, size, bands, colors, line) {
    const g = prep(c, size, size), R = size / 2;
    g.translate(R, R);
    g.lineWidth = line;
    g.strokeStyle = gradient(g, -R, -R, R, R, colors);
    for (const [r0, amp, petals, lines, f2] of bands) {
      const steps = Math.max(360, petals * 26);
      for (let k = 0; k < lines; k++) {
        const ph = k / lines * Math.PI * 2;
        g.beginPath();
        for (let i = 0; i <= steps; i++) {
          const t = i / steps * Math.PI * 2;
          const r = R * (r0 + amp * Math.sin(petals * t + ph) * (.72 + .28 * Math.cos(f2 * t + ph)));
          g[i ? "lineTo" : "moveTo"](r * Math.cos(t), r * Math.sin(t));
        }
        g.stroke();
      }
    }
  }
  function drawLight() {
    const w = W * 1.3, h = H * 1.3, g = prep(el.waves, w, h), n = small ? 60 : 88;
    g.lineWidth = 1;
    g.strokeStyle = gradient(g, 0, 0, w, h * .3, ["#1d7a7866", "#8f9a6a55", "#c23a6366"]);
    for (let k = 0; k < n; k++) {
      const u = k / n;
      g.beginPath();
      for (let x = 0; x <= w; x += 6) {
        const t = x / w * Math.PI * 2;
        g[x ? "lineTo" : "moveTo"](x, h * (u * 1.3 - .15) + h * .09 * Math.sin(t * 1.5 + u * 5) + h * .035 * Math.sin(t * 4 - u * 9));
      }
      g.stroke();
    }
    const r = place(1).r;
    rosette(el.a.firstElementChild, r * (small ? 5 : 4.3), [[.86, .12, 24, 14, 6], [.68, .13, 18, 14, 0]], [TEAL + "cc", ROSE + "bb", RED + "99"], .8);
    rosette(el.b.firstElementChild, r * 2.75, [[.87, .11, 32, 12, 8]], [ROSE, TEAL], .9);
    rosette(el.corner.firstElementChild, small ? W * .8 : Math.max(W, H) * .3, [[.8, .18, 14, 16, 0], [.5, .16, 10, 14, 5], [.22, .12, 7, 9, 0]], [TEAL, ROSE], .9);
    lightDrawn = true;
  }
  function drawDark() {
    // The lines repeat every TILE pixels, so the conversation can scroll over them for ever.
    const n = small ? 14 : 18;
    TILE = small ? 280 : 360;
    const w = W * 1.08, h = H + TILE, g = prep(el.deep, w, h);
    g.lineWidth = 1;
    g.strokeStyle = gradient(g, 0, 0, w, 0, ["#1f5a5c", "#2c6365", "#5a4557"]);
    for (let k = -n; k < h / TILE * n + n; k++) {
      const ph = k / n * Math.PI * 2;
      g.beginPath();
      for (let x = 0; x <= w; x += 7) {
        const t = x / w * Math.PI * 2;
        g[x ? "lineTo" : "moveTo"](x, k * TILE / n + 46 * Math.sin(t * 1.5 + ph) + 16 * Math.sin(t * 4 - ph));
      }
      g.stroke();
    }
    rosette(el.ring.firstElementChild, (small ? place(1).r : place("chat").pr) * 3.3, [[.86, .12, 28, 12, 8], [.66, .12, 20, 12, 0]], ["#3d8f8a", "#a85a77"], 1);
    rosette(el.drift.firstElementChild, Math.min(W, H) * (small ? 1 : .85), [[.82, .16, 16, 14, 0], [.5, .17, 12, 12, 4], [.2, .13, 8, 8, 0]], ["#2f7472", "#7d4a60"], 1);
  }
  // Small pictures used by the style sheet: one strip per model "banknote", and the rosette of the seal and the cheque.
  function drawPrints() {
    const strip = document.createElement("canvas"), g = strip.getContext("2d");
    strip.width = 700; strip.height = 150;
    [[TEAL, "#8f9a6a"], [ROSE, RED], ["#8a7a2c", TEAL], ["#6b5a86", ROSE]].forEach((cols, i) => {
      g.clearRect(0, 0, 700, 150);
      g.lineWidth = 1.5;
      g.strokeStyle = gradient(g, 0, 0, 700, 0, cols);
      for (let k = 0; k < 18; k++) {
        const ph = k / 18 * Math.PI * 2;
        g.beginPath();
        for (let x = 0; x <= 700; x += 4) {
          const t = x / 700 * Math.PI * 2;
          g[x ? "lineTo" : "moveTo"](x, 75 + (42 + 24 * Math.cos(t * [2, 3, 1, 4][i])) * Math.sin(t * [5, 4, 7, 3][i] + ph));
        }
        g.stroke();
      }
      root.style.setProperty(`--strip${i}`, `url(${strip.toDataURL()})`);
    });
    const c = document.createElement("canvas");
    rosette(c, 320, [[.82, .16, 16, 16, 0], [.5, .17, 12, 14, 4], [.2, .13, 8, 9, 0]], [TEAL, ROSE], 1);
    root.style.setProperty("--rosette", `url(${c.toDataURL()})`);
  }

  // ---------- Camera ----------
  // cx, cy: centre of the medallion; r: its opening; pr: radius of the portrait; cam: position along the note.
  function place(n) {
    const far = Math.hypot(W, H) * 1.02;
    if (small) {
      const r = Math.min(W * .3, H * .135), s = { cx: W / 2, cy: 72 + 84 + r, r, pr: r, cam: 0, face: 1 };
      if (n === 2) return { ...s, cx: W * .36, cam: 1 };
      if (n === 3) return { ...s, cx: W * .64, cam: 2 };
      if (n === "chat") return { ...s, r: far, pr: r * 1.6, cam: 3, face: 0 };
      return s;
    }
    if (n === 2) { const r = Math.min(W * .185, H * .35); return { cx: W * .215, cy: H * .55, r, pr: r, cam: 1.4, face: 1 }; }
    if (n === 3) { const r = Math.min(W * .185, H * .34); return { cx: W * .785, cy: H * .56, r, pr: r, cam: 2.4, face: 1 }; }
    if (n === "chat") { const pr = clamp((H - 360) / 3.3, 60, W * .115); return { cx: W * .165, cy: 60 + pr * 1.5, r: far, pr, cam: 4, face: 1 }; }
    const r = Math.min(W * .19, H * .35);
    return { cx: W * .795, cy: H * .55, r, pr: r, cam: 0, face: 1 };
  }
  // Each layer reaches its place at its own pace: that is what gives depth to the move.
  function at(now, lag) {
    if (!from) return to;
    const t = ease(clamp((now - start - lag * duration) / (duration * .72), 0, 1)), s = {};
    for (const k in to) s[k] = mix(from[k], to[k], k === "r" && to.r > from.r ? t * t : t);
    return s;
  }
  const move = (e, x, y, extra = "") => { e.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0) ${extra}`; };

  function frame(now) {
    queued = false;
    if (!to) return;
    const moving = from && now < start + duration;
    if (from && !moving) { from = null; settled(); }
    if (reduce.matches) { scrolled = 0; px = py = 0; }
    else if (!calm) {
      scrolled += (scrollTo - scrolled) * .16;
      if (Math.abs(scrollTo - scrolled) < .4) scrolled = scrollTo;
      px += (mx - px) * .1; py += (my - py) * .1;
    }
    const chat = name === "chat", s = chat ? 0 : scrolled, A = at(now, .28), B = at(now, .16), P = at(now, .06);
    const up = small ? .55 : .1;
    if (lightDrawn) {
      move(el.waves, -W * .15 - P.cam * W * .035 - px * 10, -H * .15 - s * .04 - py * 10);
      move(el.a, A.cx - px * 22, A.cy - s * (up + .06) - py * 22, `rotate(${(s * .03 + A.cam * 24).toFixed(2)}deg)`);
      move(el.b, B.cx - px * 34, B.cy - s * (up + .02) - py * 34, `rotate(${(-s * .06 - B.cam * 46).toFixed(2)}deg) scale(${(B.pr / place(1).pr).toFixed(3)})`);
      move(el.corner, W * .02 - A.cam * W * .16 - px * 60, H * .98 - s * .32 - py * 60, `rotate(${(A.cam * 60 + s * .05).toFixed(2)}deg)`);
    }
    const y = P.cy - s * up, grow = small || chat ? 1 : 1 + Math.min(.08, s / H * .08);
    el.portal.style.clipPath = P.r > Math.hypot(W, H) ? "none" : `circle(${(P.r * grow).toFixed(1)}px at ${P.cx.toFixed(1)}px ${y.toFixed(1)}px)`;
    const c = chat ? scrolled : 0;
    move(el.deep, -W * .04 - px * 8, -(((c * .18) % TILE) + TILE) % TILE);
    // Around the portrait, the rosette turns with the conversation; another one drifts by, over and over.
    move(el.ring, B.cx - px * 14, B.cy - s * up - py * 14, `rotate(${(c * .05 + B.cam * 30).toFixed(2)}deg) scale(${(B.pr / (small ? place(1).r : place("chat").pr)).toFixed(3)})`);
    const D = el.drift.firstElementChild.offsetWidth || 1, span = H + D;
    move(el.drift, W * (small ? .85 : .86) - px * 26, (((H * .8 + D / 2 - c * .42) % span) + span) % span - D / 2 - py * 26, `rotate(${(c * .07).toFixed(2)}deg)`);
    move(el.face, P.cx - px * 6, y + P.pr * .06 - py * 6, `scale(${(P.pr * grow / 300).toFixed(4)})`);
    el.face.style.opacity = P.face;
    el.ring.style.opacity = P.face;
    const settling = !calm && !reduce.matches && (Math.abs(scrollTo - scrolled) > .4 || Math.abs(mx - px) + Math.abs(my - py) > .006);
    if (moving || settling) request();
  }
  function request() { if (!queued) { queued = true; requestAnimationFrame(frame); } }

  // Once the conversation is open, the light side of the note is hidden, and its memory is given back on small screens.
  function settled() {
    if (name !== "chat") return;
    light.forEach(e => { e.style.visibility = "hidden"; });
    if (small) {
      light.forEach(e => { const c = e.matches("canvas") ? e : e.firstElementChild; c.width = c.height = 0; });
      lightDrawn = false;
    }
  }
  function go(n) {
    if (n === name) return;
    const now = performance.now();
    const cur = to && { ...at(now, .06) };
    // The new step starts at the top: the move begins from where the scroll had carried the medallion.
    if (cur && name !== "chat") cur.cy -= scrolled * (small ? .55 : .1);
    scrolled = 0;
    name = n;
    root.dataset.scene = n;
    if (n !== "chat") {
      if (!lightDrawn) drawLight();
      light.forEach(e => { e.style.visibility = ""; });
    }
    to = place(n);
    scrollTo = 0;
    if (cur && !reduce.matches) { from = cur; start = now; duration = n === "chat" ? 1500 : 1250; }
    else { from = null; settled(); }
    request();
  }
  function resize() {
    const w = innerWidth, h = innerHeight;
    // On phones the address bar and the keyboard change the height all the time: only a new width counts.
    if (w === W && (small || Math.abs(h - H) < 2)) return;
    W = w; H = h; small = W < 900;
    root.style.setProperty("--medal", small ? `${Math.round(place(1).r * 2 + 28)}px` : "0px");
    drawDark();
    if (name !== "chat") drawLight();
    else { lightDrawn = false; }
    if (name) { to = place(name); from = null; }
    request();
  }

  drawPrints();
  resize();
  addEventListener("resize", resize);
  if (matchMedia("(hover: hover)").matches) addEventListener("pointermove", e => {
    mx = e.clientX / innerWidth * 2 - 1; my = e.clientY / innerHeight * 2 - 1;
    if (!calm && !reduce.matches) request();
  }, { passive: true });

  window.Scene = {
    go,
    scroll(top, progress) { scrollTo = top; if (el.thread) el.thread.style.transform = `scaleY(${clamp(progress, 0, 1)})`; if (!calm) request(); },
    calm(on) { if (calm !== on) { calm = on; if (!on) request(); } },
  };
})();
