/*
 * Returns, time series, indices: practice lab
 * ------------------------------------------------
 * Sections (search for the "----------" markers):
 *   helpers        random normals, mean/st.dev., formatting, chart helpers
 *   1 average return    arithmetic vs geometric mean, volatility drag
 *   2 drift vs sigma    Monte Carlo of drift and volatility estimates, game, Brownian bridge
 *   3 paths             geometric Brownian motion, lognormal terminal prices
 *   4 volatility        rolling window, EWMA, ACF, fat tails (Nasdaq-100 / simulated)
 *   5 AMM               constant-product pool, arbitrage, impermanent loss
 *   6 binomial          real-world tree, CRR option pricing vs Black-Scholes
 *   7 fat tails         mixture of normals, regime switching, GARCH(1,1)
 *   tabs                hash-based tab navigation
 * Charts: Chart.js 4.4.1 (loaded in index.html).
 */
{
  const $ = (id) => document.getElementById(id);
  const probe = document.createElement("i");
  probe.hidden = true;
  document.body.append(probe);
  const css = (v) => {
    probe.style.color = `var(${v})`;
    return getComputedStyle(probe).color || "rgb(128,128,128)";
  };
  const isDark = () => {
    const t = document.documentElement.dataset.theme;
    return t ? t === "dark" : matchMedia("(prefers-color-scheme: dark)").matches;
  };
  const C = {
    txt: () => (isDark() ? "rgb(225,225,230)" : "rgb(40,40,48)"),
    ink: () => "rgb(122,48,108)",
    red: () => "rgb(214,140,30)",
    sl: () => css("--sl"),
    mut: () => (isDark() ? "rgb(160,160,170)" : "rgb(115,115,125)"),
    grn: () => "rgb(40,128,86)",
    rule: () => (isDark() ? "rgba(255,255,255,0.10)" : "rgba(0,0,0,0.08)"),
  };
  let spare = null;
  const randn = () => {
    if (spare !== null) {
      const s = spare;
      spare = null;
      return s;
    }
    let u = 0,
      v = 0;
    while (u === 0) u = Math.random();
    v = Math.random();
    const r = Math.sqrt(-2 * Math.log(u));
    spare = r * Math.sin(2 * Math.PI * v);
    return r * Math.cos(2 * Math.PI * v);
  };
  const mean = (a) => a.reduce((s, x) => s + x, 0) / a.length;
  const sdp = (a) => {
    const m = mean(a);
    return Math.sqrt(a.reduce((s, x) => s + (x - m) ** 2, 0) / a.length);
  };
  const sds = (a) => {
    const m = mean(a);
    return Math.sqrt(a.reduce((s, x) => s + (x - m) ** 2, 0) / (a.length - 1));
  };
  const pct = (x, d = 1) => (isFinite(x) ? (x * 100).toFixed(d) + "%" : "n/a");
  const num = (x, d = 2) =>
    isFinite(x)
      ? x.toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d })
      : "n/a";
  const Phi = (x) => {
    const t = 1 / (1 + 0.2316419 * Math.abs(x)),
      d = 0.3989423 * Math.exp((-x * x) / 2),
      p = d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274))));
    return x > 0 ? 1 - p : p;
  };
  const tiles = (id, arr) => {
    $(id).innerHTML = arr
      .map(([v, l]) => `<div class="tile"><b>${v}</b><span>${l}</span></div>`)
      .join("");
  };
  const charts = {};
  const base = () => ({
    responsive: true,
    maintainAspectRatio: false,
    animation: false,
    plugins: { legend: { labels: { color: C.txt(), boxWidth: 14, font: { size: 12 } } } },
    scales: {
      x: { ticks: { color: C.mut(), maxTicksLimit: 8 }, grid: { color: C.rule() } },
      y: { ticks: { color: C.mut() }, grid: { color: C.rule() } },
    },
  });
  const draw = (id, type, data, opt = {}) => {
    if (!window.Chart) return;
    if (charts[id]) charts[id].destroy();
    const o = base();
    for (const k in opt) {
      if (k === "scales") {
        for (const a in opt.scales) o.scales[a] = Object.assign(o.scales[a] || {}, opt.scales[a]);
      } else if (k === "plugins") {
        Object.assign(o.plugins, opt.plugins);
      } else o[k] = opt[k];
    }
    charts[id] = new Chart($(id), { type, data, options: o });
  };
  const line = (label, data, color, extra = {}) =>
    Object.assign(
      {
        label,
        data,
        borderColor: color,
        backgroundColor: color,
        pointRadius: 0,
        borderWidth: 2,
        tension: 0,
      },
      extra,
    );
  const hist = (arr, lo, hi, n) => {
    const w = (hi - lo) / n,
      c = new Array(n).fill(0);
    for (const x of arr) {
      const i = Math.floor((x - lo) / w);
      if (i >= 0 && i < n) c[i]++;
    }
    return { c, w, mid: c.map((_, i) => lo + (i + 0.5) * w) };
  };
  const bind = (ids, fn) => ids.forEach((i) => $(i).addEventListener("input", fn));
  const show = (id, v) => {
    $(id).textContent = v;
  };

  /* ---------- 1 average return ---------- */
  function avg() {
    const r = $("a-in")
      .value.split(/[;,\s]+/)
      .filter((s) => s !== "")
      .map(Number)
      .filter(isFinite)
      .map((x) => Math.max(x / 100, -1));
    if (!r.length) return;
    const W = [100];
    r.forEach((x) => W.push(W[W.length - 1] * (1 + x)));
    const n = r.length,
      end = W[n],
      ar = mean(r),
      geo = end > 0 ? (end / 100) ** (1 / n) - 1 : -1,
      lg = end > 0 ? Math.log(end / 100) / n : -Infinity,
      s = sdp(r);
    tiles("a-tiles", [
      [pct(ar), "arithmetic mean"],
      [pct(geo), "geometric mean"],
      [end > 0 ? pct(lg) : "wiped out", "mean log return"],
      [pct(s), "σ (discrete)"],
      [num(end), "final wealth"],
    ]);
    const arW = W.map((_, t) => 100 * (1 + ar) ** t);
    $("a-txt").textContent =
      `Volatility drag: arithmetic − geometric = ${pct(ar - geo)}; the approximation σ²/2 = ${pct((s * s) / 2)}. Over ${n} years the arithmetic mean predicts final wealth of ${num(arW[n])}, but you actually end with ${num(end)}.`;
    draw(
      "a-ch",
      "line",
      {
        labels: W.map((_, i) => i),
        datasets: [
          line("actual wealth", W, C.ink(), { pointRadius: 3 }),
          line("at the arithmetic mean", arW, C.mut(), { borderDash: [6, 4] }),
          line(
            "at the geometric mean",
            W.map((_, t) => 100 * (1 + geo) ** t),
            C.red(),
            { borderDash: [2, 3] },
          ),
        ],
      },
      { scales: { x: { title: { display: true, text: "year", color: C.mut() } } } },
    );
    $("a-tab").innerHTML =
      "<tr><th>Year</th><th>Return</th><th>Log return</th><th>Wealth</th><th>Wealth at arithmetic mean</th></tr>" +
      W.map(
        (w, t) =>
          `<tr><td>${t}</td><td>${t ? pct(r[t - 1]) : ""}</td><td>${t && r[t - 1] > -1 ? pct(Math.log(1 + r[t - 1])) : ""}</td><td>${num(w)}</td><td>${num(arW[t])}</td></tr>`,
      ).join("");
  }
  const rnd = (s) => {
    $("a-in").value = Array.from({ length: 10 }, () => Math.round((0.08 + s * randn()) * 100)).join(
      ", ",
    );
    avg();
  };
  $("a-go").onclick = avg;
  const A0 = "20, -10, 30, -50, 20";
  $("a-reset").onclick = () => {
    $("a-in").value = A0;
    avg();
  };
  $("a-r20").onclick = () => rnd(0.2);
  $("a-r45").onclick = () => rnd(0.45);
  $("a-lev").onclick = () => {
    $("a-in").value = $("a-in")
      .value.split(/[;,\s]+/)
      .filter((s) => s !== "")
      .map((x) => +x * 3)
      .join(", ");
    avg();
  };
  $("a-in").addEventListener("keydown", (e) => {
    if (e.key === "Enter") avg();
  });

  /* ---------- 2 drift vs sigma ---------- */
  const dp = () => ({
    g: +$("d-g").value / 100,
    s: +$("d-s").value / 100,
    T: +$("d-T").value,
    f: +$("d-f").value,
  });
  const dLabels = () => {
    show("d-gv", $("d-g").value);
    show("d-sv", $("d-s").value);
    show("d-Tv", $("d-T").value);
  };
  function onePath(g, s, T, f) {
    const n = T * f,
      dt = 1 / f,
      P = [100];
    let ss = 0,
      sm = 0;
    for (let k = 0; k < n; k++) {
      const r = g * dt + s * Math.sqrt(dt) * randn();
      sm += r;
      ss += r * r;
      P.push(P[k] * Math.exp(r));
    }
    const m = sm / n;
    return { P, gh: Math.log(P[n] / 100) / T, sh: Math.sqrt(((ss - n * m * m) / (n - 1)) * f) };
  }
  function drawPath() {
    const { g, s, T, f } = dp(),
      o = onePath(g, s, T, f),
      step = Math.max(1, Math.floor(o.P.length / 1500)),
      idx = o.P.map((_, i) => i).filter((i) => i % step === 0 || i === o.P.length - 1);
    draw(
      "d-path",
      "line",
      {
        labels: idx.map((i) => (i / f).toFixed(2)),
        datasets: [
          line(
            "one path",
            idx.map((i) => o.P[i]),
            C.ink(),
            { borderWidth: 1.6 },
          ),
          line(
            "100·e^(gt), true drift",
            idx.map((i) => 100 * Math.exp((g * i) / f)),
            C.mut(),
            { borderDash: [6, 4] },
          ),
          line(
            "100·e^(ĝt), drift estimated from it",
            idx.map((i) => 100 * Math.exp((o.gh * i) / f)),
            C.red(),
            { borderDash: [2, 3] },
          ),
        ],
      },
      { scales: { x: { title: { display: true, text: "year", color: C.mut() } } } },
    );
    $("d-ptxt").textContent =
      `Estimated from this path: ĝ = ${pct(o.gh)} (true ${pct(g)}), σ̂ = ${pct(o.sh)} (true ${pct(s)}). ĝ comes only from the endpoint: ln(P_T/100)/T.`;
  }
  function driftSim() {
    const { g, s, T, f } = dp(),
      R = Math.min(5000, Math.max(100, +$("d-n").value || 2000)),
      n = T * f,
      dt = 1 / f,
      sq = Math.sqrt(dt),
      G = [],
      S = [],
      fast = n * R > 6e6;
    for (let i = 0; i < R; i++) {
      if (fast) {
        G.push(g + (s / Math.sqrt(T)) * randn());
        const k = n - 1,
          c = k * (1 - 2 / (9 * k) + randn() * Math.sqrt(2 / (9 * k))) ** 3;
        S.push(s * Math.sqrt(c / k));
        continue;
      }
      let sm = 0,
        ss = 0;
      for (let k = 0; k < n; k++) {
        const r = g * dt + s * sq * randn();
        sm += r;
        ss += r * r;
      }
      const m = sm / n;
      G.push(sm / T);
      S.push(n > 1 ? Math.sqrt(((ss - n * m * m) / (n - 1)) * f) : NaN);
    }
    const seG = s / Math.sqrt(T),
      seS = s / Math.sqrt(2 * n),
      wrong = G.filter((x) => (g >= 0 ? x < 0 : x > 0)).length / R,
      okS = n >= 2;
    tiles("d-tiles", [
      [`${pct(mean(G))} ± ${pct(sds(G))}`, `mean ± st.dev. of ĝ (true g = ${pct(g)})`],
      [pct(seG), "theory: SE(ĝ) = σ/√T"],
      [
        okS ? `${pct(mean(S))} ± ${pct(sds(S), 2)}` : "n/a",
        okS
          ? `mean ± st.dev. of σ̂ (true σ = ${pct(s)})`
          : "σ̂ needs at least 2 observations (raise T)",
      ],
      [pct(seS, 2), `theory: SE(σ̂) ≈ σ/√(2n), n = ${n}`],
      [pct(wrong), "P(ĝ has the wrong sign)"],
    ]);
    const gP = G.map((x) => x * 100),
      lo = Math.min(g - 4 * seG, -seG * 0.5) * 100,
      hi = Math.max(g + 4 * seG, seG * 0.5) * 100;
    histLin(
      "d-hg",
      hist(gP, lo, hi, 45),
      R,
      C.ink(),
      [
        ["0", 0, C.mut()],
        ["true g", g * 100, C.red()],
      ],
      "ĝ, % per year",
    );
    if (!okS) {
      if (charts["d-hs"]) charts["d-hs"].destroy();
      delete charts["d-hs"];
    } else {
      const sP = S.map((x) => x * 100),
        w = Math.max(4 * seS, 0.002) * 100;
      histLin(
        "d-hs",
        hist(sP, s * 100 - w, s * 100 + w, 40),
        R,
        C.grn(),
        [["true σ", s * 100, C.red()]],
        "σ̂, % per year",
      );
    }
    $("d-fast").hidden = !fast;
    drawPath();
  }
  $("d-go").onclick = driftSim;
  $("d-another").onclick = drawPath;
  bind(["d-g", "d-s", "d-T"], dLabels);

  let gm = null,
    score = [0, 0];
  $("gm-new").onclick = () => {
    const g = -0.05 + 0.2 * Math.random(),
      o = onePath(g, 0.2, 10, 252);
    gm = { g, done: false };
    const idx = o.P.map((_, i) => i).filter((i) => i % 2 === 0);
    draw(
      "gm-ch",
      "line",
      {
        labels: idx.map((i) => (i / 252).toFixed(1)),
        datasets: [
          line(
            "price",
            idx.map((i) => o.P[i]),
            C.ink(),
            { borderWidth: 1.2 },
          ),
        ],
      },
      { plugins: { legend: { display: false } } },
    );
    $("gm-txt").textContent = "Positive or negative?";
  };
  const guess = (pos) => {
    if (!gm || gm.done) return;
    gm.done = true;
    const ok = gm.g > 0 === pos;
    score[0] += ok;
    score[1]++;
    $("gm-txt").textContent = `${ok ? "Right" : "Wrong"}: the true drift was ${pct(gm.g)}.`;
    $("gm-score").textContent = `Score: ${score[0]} / ${score[1]}`;
  };
  $("gm-pos").onclick = () => guess(true);
  $("gm-neg").onclick = () => guess(false);

  let W = [];
  const newNoise = () => {
    W = [0];
    for (let k = 0; k < 2520; k++) W.push(W[k] + Math.sqrt(1 / 252) * randn());
    bridge();
  };
  function bridge() {
    const s = +$("b-s").value / 100;
    show("b-sv", $("b-s").value);
    const P = W.map((w, k) => {
      const t = k / 252;
      return 100 * Math.exp((Math.log(2) * t) / 10 + s * (w - (t / 10) * W[2520]));
    });
    const r = P.slice(1).map((p, i) => Math.log(p / P[i]));
    tiles("b-tiles", [
      [pct(Math.log(2) / 10), "ĝ = ln(200/100)/10, always"],
      [pct(sds(r) * Math.sqrt(252)), "σ̂ from the path"],
      [`${Math.round(Math.min(...P))} / ${Math.round(Math.max(...P))}`, "lowest / highest price"],
    ]);
    const idx = P.map((_, i) => i).filter((i) => i % 2 === 0 || i === 2520);
    draw(
      "b-ch",
      "line",
      {
        labels: idx.map((i) => (i / 252).toFixed(1)),
        datasets: [
          line(
            "bridge",
            idx.map((i) => P[i]),
            C.grn(),
            { borderWidth: 1.2 },
          ),
          line(
            "straight line in logs",
            idx.map((i) => 100 * 2 ** (i / 2520)),
            C.mut(),
            { borderDash: [6, 4] },
          ),
          line(
            "straight line",
            idx.map((i) => 100 + (100 * i) / 2520),
            C.ink(),
            { borderWidth: 1.5 },
          ),
          {
            type: "scatter",
            label: "endpoints",
            data: [
              { x: "0.0", y: 100 },
              { x: "10.0", y: 200 },
            ],
            backgroundColor: C.ink(),
            pointRadius: 5,
          },
        ],
      },
      { plugins: { legend: { display: false } } },
    );
  }
  $("b-s").addEventListener("input", bridge);
  $("b-new").onclick = newNoise;

  /* ---------- 3 paths ---------- */
  const alpha = (c, a) =>
    c.startsWith("rgb(") ? c.replace("rgb(", "rgba(").replace(")", `,${a})`) : c;
  const histLin = (id, h, N, color, vl, xl) => {
    const ys = h.c.map((c) => c / (N * h.w)),
      ymax = Math.max(...ys) * 1.12;
    draw(
      id,
      "line",
      {
        datasets: [
          {
            label: "density",
            data: h.mid.map((x, i) => ({ x, y: ys[i] })),
            stepped: "middle",
            fill: true,
            borderColor: color,
            backgroundColor: alpha(color, 0.8),
            pointRadius: 0,
            borderWidth: 1,
          },
        ].concat(
          vl.map(([lab, v, c]) => ({
            label: lab,
            vlabel: lab,
            data: [
              { x: v, y: 0 },
              { x: v, y: ymax },
            ],
            borderColor: c,
            pointRadius: 0,
            borderWidth: 2,
            borderDash: lab === "100" || lab === "0" ? [4, 4] : [],
          })),
        ),
      },
      {
        scales: {
          x: { type: "linear", title: { display: true, text: xl, color: C.mut() } },
          y: { min: 0, max: ymax },
        },
        plugins: { legend: { display: false } },
      },
    );
  };
  let vlabOn = 0;
  const vlab = () => {
    if (vlabOn || !window.Chart || !Chart.register) return;
    vlabOn = 1;
    Chart.register({
      id: "vlab",
      afterDatasetsDraw(ch) {
        const x = ch.ctx;
        ch.data.datasets.forEach((d, i) => {
          if (!d.vlabel) return;
          const m = ch.getDatasetMeta(i);
          if (!m.data[1]) return;
          const p = m.data[1];
          x.save();
          x.font = "12px Inter,sans-serif";
          x.fillStyle = d.borderColor;
          x.textBaseline = "top";
          x.fillText(d.vlabel, p.x + 4, p.y + 2 + (i % 2) * 14);
          x.restore();
        });
      },
    });
  };
  let P3 = null;
  function p3sim() {
    const g = +$("p-g").value / 100,
      s = +$("p-s").value / 100,
      T = +$("p-T").value,
      n = Math.min(300, Math.max(5, +$("p-n").value || 60)),
      f = 52,
      dt = 1 / f,
      steps = T * f,
      paths = [];
    for (let p = 0; p < n; p++) {
      const P = [100];
      for (let k = 0; k < steps; k++) P.push(P[k] * Math.exp(g * dt + s * Math.sqrt(dt) * randn()));
      paths.push(P);
    }
    const R = [],
      E = [];
    for (let i = 0; i < 20000; i++) {
      const r = g * T + s * Math.sqrt(T) * randn();
      R.push(r);
      E.push(100 * Math.exp(r));
    }
    $("p-w").max = T;
    $("p-w").value = T;
    P3 = { g, s, T, f, paths, R, E };
    p3draw();
    const mode = 100 * Math.exp((g - s * s) * T),
      med = 100 * Math.exp(g * T),
      ev = 100 * Math.exp((g + (s * s) / 2) * T);
    tiles("p-tiles", [
      [num(mode, 0), "mode"],
      [num(med, 0), "median 100·e^(gT)"],
      [num(ev, 0), "mean 100·e^((g+σ²/2)T)"],
      [num(mean(E), 0), "simulated mean"],
      [
        pct(E.filter((x) => x < 100).length / E.length),
        `P(P_T < 100), theory ${pct(Phi((-g * Math.sqrt(T)) / s))}`,
      ],
    ]);
    const sT = s * Math.sqrt(T);
    histLin(
      "p-h1",
      hist(R, g * T - 4.5 * sT, g * T + 4.5 * sT, 70),
      R.length,
      C.ink(),
      [
        ["gT", g * T, C.red()],
        ["0", 0, C.mut()],
      ],
      "Σr",
    );
    const srt = [...E].sort((a, b) => a - b);
    histLin(
      "p-h2",
      hist(E, 0, srt[Math.floor(E.length * 0.99)], 110),
      E.length,
      C.grn(),
      [
        ["100", 100, C.mut()],
        ["mode", mode, "rgb(52,104,170)"],
        ["median", med, C.red()],
        ["mean", ev, "rgb(70,20,58)"],
      ],
      "P_T",
    );
  }
  function p3draw() {
    show("p-gv", $("p-g").value);
    show("p-sv", $("p-s").value);
    show("p-Tv", $("p-T").value);
    if (!P3) return;
    const { g, s, f, paths } = P3,
      w = +$("p-w").value;
    show("p-wv", w.toFixed(1));
    const K = Math.round(w * f),
      lab = [];
    for (let k = 0; k <= K; k++) lab.push((k / f).toFixed(2));
    const cols = [C.ink(), C.sl(), C.grn(), C.mut()];
    const ds = paths.map((P, i) =>
      line("", P.slice(0, K + 1), alpha(cols[i % 4], 0.45), { borderWidth: 1 }),
    );
    const band = (m) =>
      lab.map((_, k) => {
        const t = k / f;
        return 100 * Math.exp(g * t + m * s * Math.sqrt(t));
      });
    ds.push(
      line("median", band(0), C.red(), { borderWidth: 2.5 }),
      line("+2σ√t", band(2), C.red(), { borderDash: [6, 4] }),
      line("−2σ√t", band(-2), C.red(), { borderDash: [6, 4] }),
    );
    draw(
      "p-ch",
      "line",
      { labels: lab, datasets: ds },
      {
        plugins: { legend: { display: false } },
        scales: {
          x: { title: { display: true, text: "year", color: C.mut() } },
          y: { type: $("p-log").checked ? "logarithmic" : "linear" },
        },
      },
    );
  }
  const paths = p3sim;
  $("p-go").onclick = p3sim;
  bind(["p-g", "p-s", "p-T"], p3draw);
  $("p-w").addEventListener("input", p3draw);
  $("p-log").addEventListener("change", p3draw);

  /* ---------- 4 volatility ---------- */
  let V = { dates: [], r: [], px: [] };
  const bizDates = (n) => {
    const d = new Date(2015, 9, 1),
      out = [];
    while (out.length < n) {
      const w = d.getDay();
      if (w && w < 6)
        out.push(
          `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`,
        );
      d.setDate(d.getDate() + 1);
    }
    return out;
  };
  function vgen() {
    const src = $("v-src").value;
    if (src === "ndx") {
      if (V.ndx) {
        setV(V.ndx.dates, V.ndx.px, true);
        return;
      }
      $("v-tiles").innerHTML = '<p class="note">Loading Nasdaq-100 data…</p>';
      fetch("ndx.csv")
        .then((r) => {
          if (!r.ok) throw 0;
          return r.text();
        })
        .then((t) => {
          const d = [],
            p = [];
          t.trim()
            .split(/\r?\n/)
            .slice(1)
            .forEach((l) => {
              const [a, b] = l.split(",");
              const v = parseFloat(b);
              if (v > 0) {
                d.push(a);
                p.push(v);
              }
            });
          V.ndx = { dates: d, px: p };
          if ($("v-src").value === "ndx") setV(d, p, true);
        })
        .catch(() => {
          $("v-tiles").innerHTML =
            '<p class="note">Could not load the Nasdaq-100 file; showing simulated GARCH data.</p>';
          simV("garch");
        });
      return;
    }
    simV(src);
  }
  function simV(src) {
    const n = 2521,
      px = [100];
    let v = (0.2 * 0.2) / 252,
      prev = 0;
    const a = 0.09,
      b = 0.9,
      om = v * (1 - a - b);
    for (let i = 1; i < n; i++) {
      let r;
      if (src === "iid") r = (0.2 / Math.sqrt(252)) * randn();
      else {
        v = om + a * prev * prev + b * v;
        r = Math.sqrt(v) * randn();
        prev = r;
      }
      px.push(px[i - 1] * Math.exp(r));
    }
    setV(bizDates(n), px);
  }
  function setV(dates, px, last10) {
    V.dates = dates;
    V.px = px;
    V.r = px.slice(1).map((p, i) => Math.log(p / px[i]));
    const m = V.r.length;
    $("v-s").max = m - 2;
    $("v-e").max = m;
    $("v-s").value = last10 ? Math.max(0, m - 2520) : 0;
    $("v-e").value = m;
    vol();
    vtails();
  }

  const acf = (x, L) => {
    const m = mean(x),
      v = x.reduce((s, y) => s + (y - m) ** 2, 0),
      o = [];
    for (let k = 1; k <= L; k++) {
      let c = 0;
      for (let i = k; i < x.length; i++) c += (x[i] - m) * (x[i - k] - m);
      o.push(c / v);
    }
    return o;
  };
  function vol() {
    const a = +$("v-a").value,
      l = +$("v-l").value,
      r = V.r;
    if (!r.length) return;
    let s0 = +$("v-s").value,
      e0 = +$("v-e").value;
    if (e0 <= s0 + 1) {
      e0 = s0 + 2;
    }
    show("v-av", a);
    show("v-lv", l.toFixed(3));
    show("v-sv", V.dates[s0 + 1].slice(0, 7));
    show("v-ev", V.dates[e0].slice(0, 7));
    const roll = [];
    let ss = 0;
    for (let i = 0; i < r.length; i++) {
      ss += r[i] * r[i];
      if (i >= a) ss -= r[i - a] ** 2;
      roll.push(i + 1 < a ? null : Math.sqrt((Math.max(ss, 0) / a) * 252) * 100);
    }
    let v = mean(r.slice(0, 60).map((x) => x * x));
    const ew = r.map((x) => {
      const o = Math.sqrt(v * 252) * 100;
      v = l * v + (1 - l) * x * x;
      return o;
    });
    const sig = sds(r) * Math.sqrt(252);
    tiles("v-tiles", [
      [pct(sig), "σ estimated from the full sample"],
      [pct(sig / Math.sqrt(2 * a)), "rolling window SE ≈ σ/√(2n)"],
      [num(Math.log(0.5) / Math.log(l), 1) + " days", "EWMA half-life"],
      [Math.round(1 / (1 - l)) + " days", "EWMA effective window 1/(1−λ)"],
    ]);
    const idx = [];
    const step = Math.max(1, Math.floor((e0 - s0) / 1500));
    for (let i = s0; i < e0; i += step) idx.push(i);
    const labs = idx.map((i) => V.dates[i + 1]),
      tk = {
        color: C.mut(),
        maxTicksLimit: 8,
        callback(v) {
          const t = this.getLabelForValue(v);
          return t ? t.slice(0, 7) : "";
        },
      };
    draw(
      "v-ch",
      "line",
      {
        labels: labs,
        datasets: [
          line(
            `rolling window, ${a} days`,
            idx.map((i) => roll[i]),
            C.red(),
            { borderWidth: 1.3 },
          ),
          line(
            `EWMA, λ = ${l.toFixed(3)}`,
            idx.map((i) => ew[i]),
            C.ink(),
            { borderWidth: 1.3 },
          ),
        ],
      },
      { scales: { x: { ticks: tk }, y: { min: 0 } } },
    );
    const p0 = V.px[s0 + 1];
    draw(
      "v-px",
      "line",
      {
        labels: labs,
        datasets: [
          line(
            "price",
            idx.map((i) => (100 * V.px[i + 1]) / p0),
            C.grn(),
            { borderWidth: 1.3 },
          ),
        ],
      },
      { plugins: { legend: { display: false } }, scales: { x: { ticks: tk } } },
    );
  }
  function vacf() {
    const r = V.r,
      b = 1.96 / Math.sqrt(r.length),
      L = [...Array(30)].map((_, i) => i + 1);
    const one = (id, a, c) =>
      draw(
        id,
        "bar",
        {
          labels: L,
          datasets: [
            { label: "ACF", data: a, backgroundColor: c },
            {
              type: "line",
              label: "±1.96/√N",
              data: L.map(() => b),
              borderColor: C.mut(),
              borderDash: [4, 4],
              pointRadius: 0,
              borderWidth: 1,
            },
            {
              type: "line",
              label: "",
              data: L.map(() => -b),
              borderColor: C.mut(),
              borderDash: [4, 4],
              pointRadius: 0,
              borderWidth: 1,
            },
          ],
        },
        {
          plugins: { legend: { display: false } },
          scales: {
            x: { title: { display: true, text: "lag (days)", color: C.mut() } },
            y: { suggestedMin: -0.1, suggestedMax: 0.3 },
          },
        },
      );
    one("v-acf", acf(r, 30), C.ink());
    one(
      "v-acf2",
      acf(
        r.map((x) => x * x),
        30,
      ),
      C.grn(),
    );
  }
  function vtails() {
    vacf();
    const r = V.r,
      sh = [...r];
    for (let i = sh.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [sh[i], sh[j]] = [sh[j], sh[i]];
    }
    const blocks = (x) => {
      const o = [];
      for (let i = 0; i + 21 <= x.length; i += 21) {
        let s = 0;
        for (let k = i; k < i + 21; k++) s += x[k];
        o.push(s);
      }
      return o;
    };
    const pane = (id, x, name) => {
      const m = mean(x),
        s = sdp(x),
        z = x.map((y) => (y - m) / s),
        k = mean(z.map((q) => q ** 4)) - 3,
        p3 = z.filter((q) => Math.abs(q) > 3).length / z.length,
        h = hist(z, -6, 6, 48);
      draw(
        id,
        "bar",
        {
          labels: h.mid.map((v) => v.toFixed(1)),
          datasets: [
            {
              type: "line",
              label: "normal",
              data: h.mid.map((v) => Math.exp((-v * v) / 2) / Math.sqrt(2 * Math.PI)),
              borderColor: C.red(),
              borderDash: [4, 4],
              pointRadius: 0,
              borderWidth: 1.5,
            },
            {
              label: "density",
              data: h.c.map((c) => (c ? c / (z.length * h.w) : null)),
              backgroundColor: C.ink(),
              barPercentage: 1,
              categoryPercentage: 1,
            },
          ],
        },
        {
          plugins: { legend: { display: false } },
          scales: {
            y: {
              type: "logarithmic",
              min: 1e-4,
              max: 1,
              ticks: {
                color: C.mut(),
                callback: (v) => ([1e-4, 1e-3, 0.01, 0.1, 1].includes(v) ? v : ""),
              },
            },
            x: {
              title: { display: true, text: "standardised return z", color: C.mut() },
              ticks: { color: C.mut(), maxTicksLimit: 7 },
            },
          },
        },
      );
      $(id + "t").innerHTML =
        `<b>${name}</b><br>n = ${z.length}, excess kurtosis ${num(k, 1)}, P(|z| > 3) = ${pct(p3, 2)} (normal: 0.27%)`;
    };
    pane("v-f1", r, "daily returns, real order");
    pane("v-f2", blocks(sh), "monthly return from shuffled days (iid)");
    pane("v-f3", blocks(r), "monthly return, real order");
  }
  $("v-src").addEventListener("change", vgen);
  bind(["v-a", "v-l", "v-s", "v-e"], vol);
  $("v-shuf").onclick = vtails;

  /* ---------- 5 AMM ---------- */
  let pool,
    mh,
    mlog = [];
  const mfee = () => Math.min(0.05, Math.max(0, (+$("m-fee").value || 0) / 100));
  const ppx = () => pool.y / pool.x;
  const logm = (t) => {
    mlog.unshift(t);
    $("m-log").textContent = mlog.slice(0, 200).join("\n");
  };
  function mreset() {
    pool = {
      x: 100,
      y: 200000,
      S: 100,
      s: 10,
      feeT: 0,
      dep: { x: 10, y: 20000 },
      P0: 2000,
      ext: 2000,
    };
    mh = { t: [0], pp: [2000], ep: [2000], lv: [40000], hv: [40000], fe: [0] };
    mlog = [];
    logm("Reset: 90 ETH / 180,000 USDC, the tracked LP deposits 10 ETH + 20,000 USDC (10%).");
    mdraw();
  }
  function swap(side, amt) {
    const f = mfee(),
      { x, y } = pool;
    if (!(amt > 0)) return 0;
    let out;
    if (side === "eth") {
      const e = amt * (1 - f);
      out = y - (x * y) / (x + e);
      pool.x += amt;
      pool.y -= out;
      pool.feeT += (pool.s / pool.S) * amt * f * (pool.y / pool.x);
    } else {
      const e = amt * (1 - f);
      out = x - (x * y) / (y + e);
      pool.y += amt;
      pool.x -= out;
      pool.feeT += (pool.s / pool.S) * amt * f;
    }
    return out;
  }
  function postPx(side, amt) {
    const f = mfee(),
      { x, y } = pool,
      e = amt * (1 - f);
    return side === "eth"
      ? (y - (y - (x * y) / (x + e))) / (x + amt)
      : (y + amt) / (x - (x - (x * y) / (y + e)));
  }
  function arbTo(P) {
    const p = ppx();
    if (Math.abs(p / P - 1) < 1e-9) return;
    const side = P > p ? "usdc" : "eth";
    let lo = 0,
      hi = side === "eth" ? pool.x * 20 : pool.y * 20;
    if (side === "usdc" ? postPx(side, hi) < P : postPx(side, hi) > P) return swap(side, hi);
    for (let i = 0; i < 70; i++) {
      const m = (lo + hi) / 2,
        q = postPx(side, m);
      if (side === "usdc" ? q < P : q > P) lo = m;
      else hi = m;
    }
    const f = mfee();
    if (Math.abs(P / p - 1) < f) return;
    return [side, lo, swap(side, lo)];
  }
  const lpVal = () => {
      const sh = pool.s / pool.S;
      return sh * (pool.y + pool.x * ppx());
    },
    holdVal = () => pool.dep.y + pool.dep.x * ppx();
  function rec() {
    const t = mh.t.length;
    mh.t.push(t);
    mh.pp.push(ppx());
    mh.ep.push(pool.ext);
    mh.lv.push(lpVal());
    mh.hv.push(holdVal());
    mh.fe.push(pool.feeT);
  }
  function mdraw() {
    const k = pool.x * pool.y,
      P = ppx(),
      sh = pool.s / pool.S;
    tiles("m-tiles", [
      [num(pool.x), "x: ETH"],
      [num(pool.y, 0), "y: USDC"],
      [num(P, 1), "price y/x"],
      [(k / 1e6).toFixed(2) + "·10⁶", "k = x·y"],
      [pct(sh), "tracked LP share"],
    ]);
    const pts = [];
    for (let i = 0; i <= 80; i++) {
      const xx = pool.x * (0.4 + i * 0.023);
      pts.push({ x: xx, y: k / xx / 1000 });
    }
    draw(
      "m-ch",
      "scatter",
      {
        datasets: [
          {
            label: "x·y = k",
            data: pts,
            showLine: true,
            borderColor: C.ink(),
            pointRadius: 0,
            borderWidth: 2,
          },
          {
            label: "pool",
            data: [{ x: pool.x, y: pool.y / 1000 }],
            backgroundColor: C.red(),
            pointRadius: 7,
          },
        ],
      },
      {
        plugins: { legend: { display: false } },
        scales: {
          x: {
            type: "linear",
            title: {
              display: true,
              text: "x: ETH in the pool (y in thousand USDC)",
              color: C.mut(),
            },
          },
        },
      },
    );
    const lv = lpVal(),
      hv = holdVal(),
      r = P / pool.P0,
      il = (2 * Math.sqrt(r)) / (1 + r) - 1;
    $("m-lp").innerHTML =
      `<tr><th></th><th>ETH</th><th>USDC</th><th>Value (USDC)</th></tr><tr><td>deposited</td><td>${num(pool.dep.x, 3)}</td><td>${num(pool.dep.y, 0)}</td><td>${num(hv, 0)} (holding, at today's price)</td></tr><tr><td>share now</td><td>${num(sh * pool.x, 3)}</td><td>${num(sh * pool.y, 0)}</td><td>${num(lv, 0)}</td></tr><tr><td>LP vs holding (with fees)</td><td></td><td></td><td>${pct(hv ? lv / hv - 1 : 0, 2)}</td></tr><tr><td>IL from the formula, no fees</td><td></td><td></td><td>${pct(il, 2)}</td></tr><tr><td>accumulated fees (estimate)</td><td></td><td></td><td>${num(pool.feeT, 0)}</td></tr>`;
    const step = Math.max(1, Math.floor(mh.t.length / 1500)),
      ix = mh.t.filter((_, i) => i % step === 0 || i === mh.t.length - 1);
    draw(
      "m-pp",
      "line",
      {
        labels: ix,
        datasets: [
          line(
            "pool price",
            ix.map((i) => mh.pp[i]),
            C.ink(),
            { borderWidth: 1.3 },
          ),
          line(
            "external price",
            ix.map((i) => mh.ep[i]),
            C.red(),
            { borderWidth: 1, borderDash: [4, 3] },
          ),
        ],
      },
      { scales: { x: { title: { display: true, text: "trade", color: C.mut() } } } },
    );
    draw(
      "m-lv",
      "line",
      {
        labels: ix,
        datasets: [
          line(
            "LP value",
            ix.map((i) => mh.lv[i]),
            C.ink(),
            { borderWidth: 1.3 },
          ),
          line(
            "holding",
            ix.map((i) => mh.hv[i]),
            C.mut(),
            { borderDash: [5, 4] },
          ),
          line(
            "fee income",
            ix.map((i) => mh.fe[i]),
            C.grn(),
            { yAxisID: "y1", borderWidth: 1.3 },
          ),
        ],
      },
      {
        scales: {
          x: { title: { display: true, text: "trade", color: C.mut() } },
          y1: { position: "right", grid: { display: false }, ticks: { color: C.mut() } },
        },
      },
    );
  }
  function step1(arb, sz, dr) {
    const dt = 1 / 365;
    pool.ext *= Math.exp((dr - 0.18) * dt + 0.6 * Math.sqrt(dt) * randn());
    const amt = Math.abs(randn()) * sz;
    if (Math.random() < 0.5) swap("eth", amt * pool.x);
    else swap("usdc", amt * pool.y);
    if (arb) arbTo(pool.ext);
    rec();
  }
  const mpar = () => ({
    n: Math.min(20000, Math.max(1, +$("m-n").value || 1500)),
    sz: +$("m-sz").value / 100,
    dr: +$("m-dr").value / 100,
    arb: $("m-arbon").checked,
  });
  $("m-run").onclick = () => {
    const p = mpar();
    for (let i = 0; i < p.n; i++) step1(p.arb, p.sz, p.dr);
    logm(
      `${p.n} random trades (size σ ${pct(p.sz)}, drift ${pct(p.dr, 0)}, arbitrage ${p.arb ? "on" : "off"}). Pool price ${num(ppx(), 1)}, LP vs holding ${pct(lpVal() / holdVal() - 1, 2)}.`,
    );
    mdraw();
  };
  $("m-one").onclick = () => {
    const p = mpar();
    step1(p.arb, p.sz, p.dr);
    logm(`One trade. Pool price ${num(ppx(), 1)}.`);
    mdraw();
  };
  let playing = 0;
  $("m-play").onclick = () => {
    if (playing) return;
    playing = 1;
    const p = mpar();
    let i = 0;
    const tick = () => {
      for (let k = 0; k < 4 && i < 200; k++, i++) step1(p.arb, p.sz, p.dr);
      mdraw();
      if (i < 200) setTimeout(tick, 30);
      else {
        playing = 0;
        logm(`Replayed 200 steps. Pool price ${num(ppx(), 1)}.`);
      }
    };
    tick();
  };
  $("m-sellb").onclick = () => {
    const a = +$("m-sell").value,
      o = swap("eth", a);
    logm(
      `Trader sold ${num(a, 3)} ETH for ${num(o, 2)} USDC (avg. price ${num(o / a, 2)}). New price ${num(ppx(), 2)}.`,
    );
    pool.ext = ppx();
    rec();
    mdraw();
  };
  $("m-buyb").onclick = () => {
    const a = +$("m-buy").value,
      o = swap("usdc", a);
    logm(
      `Trader paid ${num(a, 0)} USDC for ${num(o, 4)} ETH (avg. price ${num(a / o, 2)}). New price ${num(ppx(), 2)}.`,
    );
    pool.ext = ppx();
    rec();
    mdraw();
  };
  $("m-depb").onclick = () => {
    const e = +$("m-dep").value;
    if (!(e > 0)) return;
    const u = (e * pool.y) / pool.x,
      ns = (pool.S * e) / pool.x;
    pool.x += e;
    pool.y += u;
    pool.S += ns;
    logm(
      `New LP deposited ${num(e, 3)} ETH + ${num(u, 0)} USDC. Tracked share falls to ${pct(pool.s / pool.S, 2)}.`,
    );
    rec();
    mdraw();
  };
  $("m-wdb").onclick = () => {
    const q = Math.min(100, Math.max(0, +$("m-wd").value)) / 100;
    if (!pool.s) return;
    const ds = pool.s * q,
      fr = ds / pool.S,
      dx = pool.x * fr,
      dy = pool.y * fr;
    pool.x -= dx;
    pool.y -= dy;
    pool.S -= ds;
    pool.s -= ds;
    pool.dep.x *= 1 - q;
    pool.dep.y *= 1 - q;
    pool.feeT *= 1 - q;
    logm(`Tracked LP withdrew ${pct(q, 0)} of its share: ${num(dx, 3)} ETH + ${num(dy, 0)} USDC.`);
    rec();
    mdraw();
  };
  $("m-arb").onclick = () => {
    const P = +$("m-ext").value;
    if (!(P > 0)) return;
    pool.ext = P;
    const r = arbTo(P);
    logm(
      r
        ? `Arbitrageur ${r[0] === "eth" ? "sold " + num(r[1], 3) + " ETH" : "paid " + num(r[1], 0) + " USDC"}; pool price now ${num(ppx(), 2)} (external ${num(P, 0)}).`
        : "No profitable arbitrage (gap smaller than the fee).",
    );
    rec();
    mdraw();
  };
  $("m-reset").onclick = mreset;
  $("m-fee").addEventListener("input", mdraw);
  bind(["m-sz", "m-dr"], () => {
    show("m-szv", $("m-sz").value);
    show("m-drv", $("m-dr").value);
  });
  $("m-map").onclick = () => {
    const vols = [0.2, 0.4, 0.6, 0.8, 1],
      szs = [0.01, 0.02, 0.05, 0.1, 0.2],
      save = pool,
      saveH = mh;
    let h = "<tr><th>σ \\ size</th>" + szs.map((z) => `<th>${pct(z, 0)}</th>`).join("") + "</tr>";
    for (const v of vols) {
      h += `<tr><th>${pct(v, 0)}</th>`;
      for (const z of szs) {
        let acc = 0;
        for (let run = 0; run < 3; run++) {
          pool = {
            x: 100,
            y: 200000,
            S: 100,
            s: 10,
            feeT: 0,
            dep: { x: 10, y: 20000 },
            P0: 2000,
            ext: 2000,
          };
          mh = { t: [], pp: [], ep: [], lv: [], hv: [], fe: [] };
          for (let i = 0; i < 500; i++) {
            const dt = 1 / 365;
            pool.ext *= Math.exp(((-v * v) / 2) * dt + v * Math.sqrt(dt) * randn());
            const a = Math.abs(randn()) * z;
            if (Math.random() < 0.5) swap("eth", a * pool.x);
            else swap("usdc", a * pool.y);
            arbTo(pool.ext);
          }
          acc += lpVal() / (pool.dep.y + pool.dep.x * pool.ext) - 1;
        }
        const res = acc / 3;
        h += `<td style="background:${res >= 0 ? "rgba(31,122,77,.35)" : "rgba(227,18,11,.22)"}">${pct(res, 2)}</td>`;
      }
      h += "</tr>";
    }
    pool = save;
    mh = saveH;
    $("m-mapt").innerHTML = h;
    logm("Computed the fee vs IL map.");
  };
  function amm() {
    show("m-szv", $("m-sz").value);
    show("m-drv", $("m-dr").value);
    mreset();
  }

  /* ---------- 6 binomial ---------- */
  function btree() {
    const n = +$("bt-n").value,
      s = +$("bt-s").value / 100,
      g = +$("bt-g").value / 100;
    show("bt-nv", n);
    show("bt-sv", $("bt-s").value);
    show("bt-gv", $("bt-g").value);
    const dt = 1 / n,
      u = Math.exp(s * Math.sqrt(dt)),
      p = Math.min(1, Math.max(0, 0.5 * (1 + (g * Math.sqrt(dt)) / s)));
    const lc = [0];
    for (let k = 1; k <= n; k++) lc.push(lc[k - 1] + Math.log(k));
    const pr = [],
      px = [];
    for (let k = 0; k <= n; k++) {
      pr.push(
        Math.exp(
          lc[n] -
            lc[k] -
            lc[n - k] +
            (k ? k * Math.log(p) : 0) +
            (n - k ? (n - k) * Math.log(1 - p) : 0),
        ),
      );
      px.push(100 * u ** (2 * k - n));
    }
    tiles("bt-tiles", [
      [num(u, 4), "u = e^(σ√Δt)"],
      [num(1 / u, 4), "d = 1/u"],
      [pct(p), "p (up)"],
      [n + 1, "possible P₁ values"],
      [`${num(px[n], 0)} / ${num(px[0], 1)}`, "best / worst outcome"],
    ]);
    const svg = $("bt-svg"),
      W = svg.clientWidth,
      H = svg.clientHeight,
      ink = C.ink(),
      mut = C.mut(),
      gr = C.grn();
    if (n > 8) {
      svg.innerHTML = `<text x="${W / 2}" y="${H / 2}" text-anchor="middle" fill="${mut}" font-size="14">Tree drawn up to n = 8 (now n = ${n})</text>`;
    } else {
      const x = (i) => 30 + ((W - 110) * i) / n,
        y = (i, k) => H / 2 - ((2 * k - i) * (H - 40)) / (2 * Math.max(n, 1));
      let o = "";
      for (let i = 0; i < n; i++)
        for (let k = 0; k <= i; k++) {
          o += `<line x1="${x(i)}" y1="${y(i, k)}" x2="${x(i + 1)}" y2="${y(i + 1, k + 1)}" stroke="${mut}" stroke-opacity=".35"/><line x1="${x(i)}" y1="${y(i, k)}" x2="${x(i + 1)}" y2="${y(i + 1, k)}" stroke="${mut}" stroke-opacity=".35"/>`;
        }
      for (let i = 0; i <= n; i++)
        for (let k = 0; k <= i; k++) {
          const v = 100 * u ** (2 * k - i),
            last = i === n;
          if (last) {
            const r = 4 + 18 * Math.sqrt(pr[k]);
            o += `<circle cx="${x(i)}" cy="${y(i, k)}" r="${r}" fill="${gr}" fill-opacity=".4"/><text x="${x(i) + r + 4}" y="${y(i, k) - 2}" font-size="11" fill="${ink}">${v.toFixed(1)}</text><text x="${x(i) + r + 4}" y="${y(i, k) + 12}" font-size="10" fill="${mut}">${(pr[k] * 100).toFixed(1)}%</text>`;
          } else
            o += `<circle cx="${x(i)}" cy="${y(i, k)}" r="3.5" fill="${ink}"/><text x="${x(i)}" y="${y(i, k) - 8}" font-size="10.5" text-anchor="middle" fill="${ink}">${v.toFixed(1)}</text>`;
        }
      svg.innerHTML = o;
    }
    const sp = (k) =>
      n === 0
        ? 1
        : k === 0
          ? px[1] - px[0]
          : k === n
            ? px[n] - px[n - 1]
            : (px[k + 1] - px[k - 1]) / 2;
    const lo = 100 * Math.exp(g - 4 * s),
      hi = 100 * Math.exp(g + 4 * s),
      xs = [];
    for (let i = 0; i <= 200; i++) xs.push(lo + ((hi - lo) * i) / 200);
    const ld = (v) =>
      Math.exp(-((Math.log(v / 100) - g) ** 2) / (2 * s * s)) / (v * s * Math.sqrt(2 * Math.PI));
    draw(
      "bt-h1",
      "bar",
      {
        datasets: [
          {
            label: "binomial (prob / spacing)",
            data: px.map((v, k) => ({ x: v, y: pr[k] / sp(k) })),
            backgroundColor: C.ink(),
            barThickness: Math.max(2, Math.min(10, 300 / (n + 1))),
          },
          {
            type: "line",
            label: "lognormal density",
            data: xs.map((v) => ({ x: v, y: ld(v) })),
            borderColor: C.red(),
            pointRadius: 0,
            borderWidth: 2,
          },
        ],
      },
      {
        plugins: { legend: { display: false } },
        scales: {
          x: {
            type: "linear",
            min: lo,
            max: hi,
            title: { display: true, text: "P₁ (P₀ = 100)", color: C.mut() },
          },
          y: { min: 0 },
        },
      },
    );
    const w = 2 * s * Math.sqrt(dt),
      pts = [];
    px.forEach((v, k) => {
      const c = Math.log(v / 100),
        h = pr[k] / w;
      pts.push(
        { x: c - w / 2, y: 0 },
        { x: c - w / 2, y: h },
        { x: c + w / 2, y: h },
        { x: c + w / 2, y: 0 },
      );
    });
    const zs = [];
    for (let i = 0; i <= 200; i++) zs.push(g - 4 * s + (8 * s * i) / 200);
    draw(
      "bt-h2",
      "line",
      {
        datasets: [
          {
            label: "binomial",
            data: pts,
            borderColor: C.grn(),
            backgroundColor: alpha(C.grn(), 0.6),
            fill: true,
            pointRadius: 0,
            borderWidth: 1,
          },
          {
            label: "normal density",
            data: zs.map((z) => ({
              x: z,
              y: Math.exp(-((z - g) ** 2) / (2 * s * s)) / (s * Math.sqrt(2 * Math.PI)),
            })),
            borderColor: C.red(),
            pointRadius: 0,
            borderWidth: 2,
          },
        ],
      },
      {
        plugins: { legend: { display: false } },
        scales: {
          x: {
            type: "linear",
            min: g - 4 * s,
            max: g + 4 * s,
            title: { display: true, text: "ln(P₁/P₀)", color: C.mut() },
          },
          y: { min: 0 },
        },
      },
    );
  }
  bind(["bt-n", "bt-s", "bt-g"], btree);
  const btRO = new ResizeObserver(() => {
    if (done.tree) btree();
  });
  btRO.observe($("bt-fig"));

  function crr(S, K, r, s, T, N, type) {
    const dt = T / N,
      u = Math.exp(s * Math.sqrt(dt)),
      d = 1 / u,
      p = (Math.exp(r * dt) - d) / (u - d),
      D = Math.exp(-r * dt),
      st = [],
      V = [],
      ex = [];
    for (let i = 0; i <= N; i++) {
      st.push([]);
      for (let j = 0; j <= i; j++) st[i].push(S * u ** (i - j) * d ** j);
    }
    const pay = (x) => (type === "ec" ? Math.max(x - K, 0) : Math.max(K - x, 0));
    V[N] = st[N].map(pay);
    ex[N] = st[N].map((x) => pay(x) > 0 && type === "ap");
    for (let i = N - 1; i >= 0; i--) {
      V[i] = [];
      ex[i] = [];
      for (let j = 0; j <= i; j++) {
        const c = D * (p * V[i + 1][j] + (1 - p) * V[i + 1][j + 1]),
          e = pay(st[i][j]);
        if (type === "ap" && e > c) {
          V[i].push(e);
          ex[i].push(true);
        } else {
          V[i].push(c);
          ex[i].push(false);
        }
      }
    }
    return { st, V, ex, u, d, p, price: V[0][0] };
  }
  function tree() {
    const S = +$("o-S").value,
      K = +$("o-K").value,
      r = +$("o-r").value / 100,
      s = +$("o-s").value / 100,
      T = +$("o-T").value,
      N = +$("o-N").value,
      ty = $("o-ty").value;
    show("o-Sv", S);
    show("o-Kv", K);
    show("o-rv", $("o-r").value);
    show("o-sv", $("o-s").value);
    show("o-Tv", T);
    show("o-Nv", N);
    const d1 = (Math.log(S / K) + (r + (s * s) / 2) * T) / (s * Math.sqrt(T)),
      d2 = d1 - s * Math.sqrt(T),
      bc = S * Phi(d1) - K * Math.exp(-r * T) * Phi(d2),
      bp = K * Math.exp(-r * T) * Phi(-d2) - S * Phi(-d1);
    const t = crr(S, K, r, s, T, N, ty),
      ec = crr(S, K, r, s, T, N, "ec").price,
      ap = crr(S, K, r, s, T, N, "ap").price,
      ep = crr(S, K, r, s, T, N, "ep").price;
    tiles("o-tiles", [
      [num(t.u, 4), "u"],
      [num(t.d, 4), "d"],
      [num(t.p, 4), "p (risk-neutral)"],
      [num(ec), "European call, tree"],
      [num(bc), "call, Black–Scholes"],
      [num(ep), "European put, tree"],
      [num(bp), "put, Black–Scholes"],
      [num(ap), "American put, tree"],
    ]);
    let h =
      "<tr><td></td>" +
      t.st.map((_, i) => `<th style="text-align:center">step ${i}</th>`).join("") +
      "</tr>";
    for (let j = 0; j <= N; j++) {
      h += `<tr><th>${j} down</th>`;
      for (let i = 0; i <= N; i++)
        h +=
          i < j
            ? "<td></td>"
            : `<td><span class="n${t.ex[i][j] ? " ex" : ""}">${num(t.st[i][j])}<br><b>${num(t.V[i][j])}</b></span></td>`;
      h += "</tr>";
    }
    $("o-tab").innerHTML = h;
    const Ns = [],
      cv = [];
    for (let n = 1; n <= 100; n++) {
      Ns.push(n);
      cv.push(crr(S, K, r, s, T, n, ty === "ap" ? "ap" : ty).price);
    }
    draw(
      "o-ch",
      "line",
      {
        labels: Ns,
        datasets: [
          line("tree price", cv, C.ink(), { borderWidth: 1.5 }),
          line(
            ty === "ec" ? "Black–Scholes call" : "Black–Scholes (European) put",
            Ns.map(() => (ty === "ec" ? bc : bp)),
            C.red(),
            { borderDash: [6, 4] },
          ),
        ],
      },
      { scales: { x: { title: { display: true, text: "number of steps N", color: C.mut() } } } },
    );
  }
  bind(["o-S", "o-K", "o-r", "o-s", "o-T", "o-N", "o-ty"], tree);

  /* ---------- 7 fat tails ---------- */
  let MX = [],
    MXs = [];
  const nd = (x, s) => Math.exp((-x * x) / (2 * s * s)) / (s * Math.sqrt(2 * Math.PI));
  function mxDays(k) {
    const s = +$("mx-s").value / 100,
      d = +$("mx-d").value;
    for (let i = 0; i < k; i++) {
      const st = s * Math.exp(d * randn());
      MXs.push(st);
      MX.push((st / Math.sqrt(252)) * randn() * 100);
    }
    mxDraw();
  }
  function mxDraw() {
    show("mx-sv", $("mx-s").value);
    show("mx-dv", (+$("mx-d").value).toFixed(2));
    const xs = [];
    for (let i = 0; i <= 320; i++) xs.push(-8 + i * 0.05);
    const last = MXs.slice(-12).map((s) => (s / Math.sqrt(252)) * 100),
      ds = last.map((sd, i) => ({
        type: "line",
        label: i === last.length - 1 ? "today" : "",
        data: xs.map((x) => ({ x, y: nd(x, sd) })),
        borderColor: i === last.length - 1 ? C.red() : alpha(C.mut(), 0.35),
        borderWidth: i === last.length - 1 ? 2.5 : 1,
        pointRadius: 0,
      }));
    if (MX.length)
      ds.push({
        type: "scatter",
        label: "today's return",
        data: [{ x: Math.max(-8, Math.min(8, MX[MX.length - 1])), y: 0 }],
        backgroundColor: C.ink(),
        pointRadius: 7,
      });
    draw(
      "mx-bell",
      "line",
      { datasets: ds },
      {
        plugins: { legend: { display: false } },
        scales: {
          x: {
            type: "linear",
            min: -8,
            max: 8,
            title: { display: true, text: "daily return, %", color: C.mut() },
          },
          y: { min: 0, max: 0.9 },
        },
      },
    );
    const n = MX.length;
    if (!n) {
      $("mx-msg").textContent = 'Press "One day".';
      draw(
        "mx-h",
        "line",
        { datasets: [] },
        { scales: { x: { type: "linear", min: -8, max: 8 }, y: { min: 0, max: 1 } } },
      );
      return;
    }
    const sd = sdp(MX),
      m = mean(MX),
      k = n > 3 ? mean(MX.map((x) => ((x - m) / sd) ** 4)) - 3 : 0,
      p3 = MX.filter((x) => Math.abs(x - m) > 3 * sd).length / n,
      ts = MXs[n - 1];
    $("mx-msg").innerHTML =
      `Day ${n}: today's σ = ${pct(ts)} per year (${num((ts / Math.sqrt(252)) * 100, 2)}% per day), return ${num(MX[n - 1], 2)}%.<br>So far: st. dev. ${num(sd, 2)}% per day, excess kurtosis ${num(k, 2)}, P(|z| > 3) = ${pct(p3, 2)} (normal: 0.27%).`;
    const h = hist(MX, -8, 8, 64),
      lg = $("mx-log").checked;
    histLin("mx-h", h, n, C.ink(), [], "daily return, %");
    const ch = charts["mx-h"];
    if (ch) {
      ch.data.datasets.push({
        label: "normal",
        data: xs.map((x) => ({ x, y: nd(x - m, sd) })),
        borderColor: C.red(),
        borderDash: [6, 4],
        pointRadius: 0,
        borderWidth: 2,
      });
      ch.options.scales.x.min = -8;
      ch.options.scales.x.max = 8;
      if (lg) {
        ch.options.scales.y = {
          type: "logarithmic",
          min: 1e-4,
          ticks: {
            color: C.mut(),
            callback: (v) => ([1e-4, 1e-3, 0.01, 0.1, 1].includes(v) ? v : ""),
          },
          grid: { color: C.rule() },
        };
        ch.data.datasets[0].data = ch.data.datasets[0].data.map((p) => ({
          x: p.x,
          y: p.y || null,
        }));
      }
      ch.update();
    }
  }
  $("mx-1").onclick = () => mxDays(1);
  $("mx-100").onclick = () => mxDays(100);
  $("mx-5000").onclick = () => mxDays(5000);
  $("mx-clr").onclick = () => {
    MX = [];
    MXs = [];
    mxDraw();
  };
  bind(["mx-s", "mx-d"], mxDraw);
  $("mx-log").addEventListener("change", mxDraw);

  function tails() {
    const l = +$("f-l").value / 100,
      h = +$("f-h").value / 100,
      p = +$("f-p").value / 100,
      a = +$("f-a").value,
      b0 = +$("f-b").value,
      b = Math.min(b0, 0.995 - a);
    show("f-lv", $("f-l").value);
    show("f-hv", $("f-h").value);
    show("f-pv", $("f-p").value);
    show("f-av", a.toFixed(2));
    show("f-bv", b0.toFixed(2));
    const N = 5000,
      se = Math.sqrt(p * h * h + (1 - p) * l * l),
      c = [],
      m = [],
      g = [],
      lr = (0.2 * 0.2) / 252,
      om = lr * (1 - a - b);
    let v = lr,
      prev = 0;
    for (let i = 0; i < N; i++) {
      c.push((se / Math.sqrt(252)) * randn());
      m.push(((Math.random() < p ? h : l) / Math.sqrt(252)) * randn());
      v = om + a * prev * prev + b * v;
      prev = Math.sqrt(v) * randn();
      g.push(prev);
    }
    const st = (x) => {
      const mu = mean(x),
        s = sdp(x),
        k = mean(x.map((y) => ((y - mu) / s) ** 4)) - 3,
        o = x.filter((y) => Math.abs(y - mu) > 4 * s).length;
      return { s, k, o, min: Math.min(...x) };
    };
    const S = [st(c), st(m), st(g)];
    $("f-tab").innerHTML =
      "<tr><th></th><th>Constant σ</th><th>Regime switch</th><th>GARCH(1,1)</th></tr>" +
      [
        ["Annual σ", (q) => pct(q.s * Math.sqrt(252))],
        ["Excess kurtosis", (q) => num(q.k)],
        ["Days beyond ±4σ", (q) => q.o],
        ["Worst day", (q) => pct(q.min, 2)],
      ]
        .map(([n, f]) => `<tr><td>${n}</td>${S.map((q) => `<td>${f(q)}</td>`).join("")}</tr>`)
        .join("") +
      `<tr><td>Normal expects ±4σ</td><td colspan="3">${num(N * 2 * (1 - Phi(4)), 1)} days</td></tr>`;
    const z = (x, q) => x.map((y) => y / q.s),
      H = [hist(z(c, S[0]), -7, 7, 56), hist(z(m, S[1]), -7, 7, 56), hist(z(g, S[2]), -7, 7, 56)],
      w = H[0].w,
      nz = (k) => k.c.map((n) => (n ? n / (N * w) : null));
    draw(
      "f-h1",
      "line",
      {
        labels: H[0].mid.map((x) => x.toFixed(1)),
        datasets: [
          line(
            "normal",
            H[0].mid.map((x) => Math.exp((-x * x) / 2) / Math.sqrt(2 * Math.PI)),
            C.mut(),
            { borderDash: [6, 4] },
          ),
          line("constant σ", nz(H[0]), C.grn(), { pointRadius: 2, borderWidth: 1 }),
          line("regime switch", nz(H[1]), C.red(), { pointRadius: 2, borderWidth: 1.5 }),
          line("GARCH", nz(H[2]), C.ink(), { pointRadius: 2, borderWidth: 1 }),
        ],
      },
      {
        scales: {
          y: {
            type: "logarithmic",
            min: 1e-5,
            ticks: {
              color: C.mut(),
              callback: (v) => ([1e-5, 1e-4, 1e-3, 0.01, 0.1, 1].includes(v) ? v : ""),
            },
          },
          x: { title: { display: true, text: "standardised return z", color: C.mut() } },
        },
      },
    );
    draw(
      "f-ts",
      "line",
      {
        labels: c.slice(0, 1000).map((_, i) => i),
        datasets: [
          line("constant σ", c.slice(0, 1000), C.grn(), { borderWidth: 1 }),
          line("regime switch", m.slice(0, 1000), C.red(), { borderWidth: 1 }),
          line("GARCH", g.slice(0, 1000), C.ink(), { borderWidth: 1 }),
        ],
      },
      { scales: { y: { ticks: { color: C.mut(), callback: (v) => (v * 100).toFixed(0) + "%" } } } },
    );
  }
  $("f-go").onclick = tails;
  bind(["f-l", "f-h", "f-p", "f-a", "f-b"], tails);

  /* ---------- tabs ---------- */
  const done = {};
  const init = {
    average: avg,
    drift: () => {
      dLabels();
      driftSim();
      newNoise();
      $("gm-new").click();
    },
    paths,
    vol: vgen,
    amm,
    tree: () => {
      btree();
      tree();
    },
    tails: () => {
      mxDraw();
      tails();
    },
  };
  function route() {
    let h = location.hash.slice(1);
    if (!init[h]) h = "average";
    document.querySelectorAll(".tab").forEach((s) => s.classList.toggle("on", s.id === "t-" + h));
    document
      .querySelectorAll("#tabs a")
      .forEach((a) => a.toggleAttribute("aria-current", a.getAttribute("href") === "#" + h));
    if (!done[h]) {
      done[h] = 1;
      try {
        init[h]();
      } catch (e) {
        console.error(e);
      }
    }
  }
  window.addEventListener("hashchange", route);
  const start = () => {
    vlab();
    route();
  };
  if (window.Chart) start();
  else window.addEventListener("load", start);
  matchMedia("(prefers-color-scheme: dark)").addEventListener("change", () => {
    for (const k in done) delete done[k];
    route();
  });
}
