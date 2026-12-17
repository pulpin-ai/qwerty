/*
 * Interfaz: formulario, gráficas (Chart.js + lienzo 3D propio) y paso a paso (KaTeX).
 * Toda la matemática vive en solver.js.
 */
"use strict";

// ====================================================================== ejercicios
const EJERCICIOS = [
  { grupo: "Cauchy", id: "1", nombre: "Ejercicio 1", metodo: "cauchy", vars: "x1, x2",
    f: "x1^2 + x1*x2 + x2^2 + 3*x1 - 3*x2 + 4", x0: "0, 0", maxIter: 3, eps: "0" },
  { grupo: "Cauchy", id: "2", nombre: "Ejercicio 2", metodo: "cauchy", vars: "x1, x2",
    f: "x1^2 + 3/2*x1*x2 + 3*x2^2 - 6*x1 + 3*x2 - 6", x0: "1, 1", maxIter: 3, eps: "0" },
  { grupo: "Cauchy", id: "3", nombre: "Ejercicio 3", metodo: "cauchy", vars: "x1, x2",
    f: "x1^4 + x2^4 - x1^2 - 2*x1*x2 - x2^2", x0: "1.5, 1.5", maxIter: 3, eps: "0" },

  { grupo: "Newton", id: "4", nombre: "Ejercicio 4", metodo: "newton", vars: "x, y",
    f: "exp(x) - x + exp(y) - 2*y + x^2 + y^2", x0: "0, 0", maxIter: 3, eps: "0" },
  { grupo: "Newton", id: "5", nombre: "Ejercicio 5", metodo: "newton", vars: "x, y",
    f: "x*log(x) + y^2 - cos(y) - 2*x", x0: "2, 1", maxIter: 3, eps: "0",
    xlim: "0.2, 4", ylim: "-1.5, 1.5" },
  // en el enunciado aparece "ε^x": se interpreta como e^x
  { grupo: "Newton", id: "6", nombre: "Ejercicio 6", metodo: "newton", vars: "x, y",
    f: "exp(x) + cos(y) + x*y + x^2", x0: "0, 1", maxIter: 3, eps: "0" },

  { grupo: "Cauchy y Newton", id: "7a-c", nombre: "Ej. 7a", metodo: "cauchy", vars: "x1, x2",
    f: "x1^2 + 4*x2^2 - 4*x1 - 8*x2 + 8", x0: "0, 0", maxIter: 200, eps: "0.05" },
  { grupo: "Cauchy y Newton", id: "7a-n", nombre: "Ej. 7a", metodo: "newton", vars: "x1, x2",
    f: "x1^2 + 4*x2^2 - 4*x1 - 8*x2 + 8", x0: "0, 0", maxIter: 200, eps: "0.05" },
  { grupo: "Cauchy y Newton", id: "7b-c", nombre: "Ej. 7b", metodo: "cauchy", vars: "x1, x2",
    f: "(x1 - 2)^4 + (x1 - 2*x2)^2", x0: "0, 3", maxIter: 500, eps: "0.05" },
  { grupo: "Cauchy y Newton", id: "7b-n", nombre: "Ej. 7b", metodo: "newton", vars: "x1, x2",
    f: "(x1 - 2)^4 + (x1 - 2*x2)^2", x0: "0, 3", maxIter: 200, eps: "0.05" },
  { grupo: "Cauchy y Newton", id: "7c-c", nombre: "Ej. 7c", metodo: "cauchy", vars: "x1, x2",
    f: "exp(x1 - 1) + exp(-x2 + 1) + (x1 - x2)^2", x0: "0, 0", maxIter: 500, eps: "1e-4" },
  { grupo: "Cauchy y Newton", id: "7c-n", nombre: "Ej. 7c", metodo: "newton", vars: "x1, x2",
    f: "exp(x1 - 1) + exp(-x2 + 1) + (x1 - x2)^2", x0: "0, 0", maxIter: 200, eps: "1e-4" },

  { grupo: "Lagrange", id: "8a", nombre: "Ej. 8a", metodo: "lagrange", vars: "x, y",
    f: "x^2 + y^2", g: "2*x + y - 5", tipo: "min" },
  { grupo: "Lagrange", id: "8b", nombre: "Ej. 8b", metodo: "lagrange", vars: "x, y",
    f: "sqrt(x)*sqrt(y)", g: "4*x + 9*y - 72", tipo: "max", dominio: "x > 0 and y > 0",
    xlim: "0.1, 18", ylim: "0.1, 8" },
  { grupo: "Lagrange", id: "8c", nombre: "Ej. 8c", metodo: "lagrange", vars: "x, y",
    f: "exp(x + 2*y)", g: "x^2 + y^2 - 5", tipo: "ambos" },
  { grupo: "Lagrange", id: "9", nombre: "Ejercicio 9", metodo: "lagrange", vars: "x, y",
    f: "x^2 + y^2 - 9", g: "x + y - 3", tipo: "min" },
  { grupo: "Lagrange", id: "10", nombre: "Ejercicio 10", metodo: "lagrange", vars: "x, y",
    f: "x^2 + (y - 2)^2", g: "x^2 - y^2 - 1", tipo: "min", xlim: "-3, 3", ylim: "-3, 3" },
];

const MAX_DETALLE = 8;              // iteraciones mostradas como tarjeta (el resto, en la tabla)

// ============================================================================ estilo
const C = {
  tinta: "#191919", tinta2: "#666666", linea: "#e4e4e0", rejilla: "#efefec",
  serie: "#257de0", tray: "#f47230", sup: "#ffffff", fuera: "#ececec",
};
// rampa secuencial de un solo tono (azul), claro = f bajo, oscuro = f alto
const RAMPA = ["#f3f8fe", "#cce3fd", "#b6d5f8", "#9dc8f7", "#84b9f3", "#6aabf1", "#519ced",
  "#338ced", "#257de0", "#2370cd", "#1b64be", "#1757ac", "#0f4a96", "#0e3d7e"]
  .map((h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)));

function colorRampa(t) {
  t = Math.min(1, Math.max(0, t)) * (RAMPA.length - 1);
  const i = Math.min(RAMPA.length - 2, Math.floor(t)), u = t - i;
  return RAMPA[i].map((c, j) => c + u * (RAMPA[i + 1][j] - c));
}

Chart.defaults.font.family = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
Chart.defaults.font.size = 12;
Chart.defaults.color = C.tinta2;
Chart.defaults.animation = false;

const TOOLTIP = {
  backgroundColor: C.sup, titleColor: C.tinta, bodyColor: C.tinta, borderColor: C.linea,
  borderWidth: 1, padding: 10, cornerRadius: 6, boxPadding: 4, usePointStyle: true,
  bodyFont: { family: "ui-monospace, Menlo, Consolas, monospace" },
};

// ======================================================================= formato
const $ = (s) => document.querySelector(s);

function num(v, d = 6) {
  if (!Number.isFinite(v)) return Number.isNaN(v) ? "NaN" : v > 0 ? "∞" : "−∞";
  const a = Math.abs(v);
  if (a < 1e-12) return "0";
  if (a >= 1e6 || a < 1e-4) return v.toExponential(3);
  return String(Number(v.toFixed(d)));
}
const texNum = (v) => {
  const s = num(v);
  if (s === "∞") return "\\infty";
  const m = s.match(/^(-?[\d.]+)e([+-]\d+)$/);
  return m ? `${m[1]}\\times 10^{${Number(m[2])}}` : s;
};
const texVec = (v) => `\\left(${v.map(texNum).join(",\\; ")}\\right)`;
const texCol = (v) => `\\begin{pmatrix}${v.join("\\\\")}\\end{pmatrix}`;
const texMat = (A, f = texNum) => `\\begin{pmatrix}${A.map((r) => r.map(f).join(" & ")).join("\\\\")}\\end{pmatrix}`;
const txtVec = (v) => `(${v.map((t) => num(t, 4)).join(", ")})`;
const K = (tex, display = true) =>
  katex.renderToString(tex, { displayMode: display, throwOnError: false, output: "html" });
const formula = (tex) => `<div class="formula">${K(tex)}</div>`;
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

// estrella (óptimo): imagen nítida en pantallas HiDPI para Chart.js
function trazarEstrella(ctx, cx, cy, r) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5, rr = i % 2 ? r * 0.45 : r;
    ctx.lineTo(cx + rr * Math.cos(a), cy + rr * Math.sin(a));
  }
  ctx.closePath();
}
function imagenEstrella(r) {
  const s = 2 * r + 4, dpr = 3, c = document.createElement("canvas");
  c.width = c.height = s * dpr;
  const x = c.getContext("2d");
  x.scale(dpr, dpr);
  trazarEstrella(x, s / 2, s / 2, r);
  x.fillStyle = C.tinta; x.fill();
  x.lineWidth = 1.5; x.strokeStyle = "#fff"; x.stroke();
  const img = new Image(s, s);
  img.src = c.toDataURL();
  return img;
}
const ESTRELLA = imagenEstrella(11);
const ESTRELLA_CHICA = imagenEstrella(8);

// ===================================================================== formulario
const form = $("#form");

function construirLista() {
  const nav = $("#ejercicios");
  const grupos = [...new Set(EJERCICIOS.map((e) => e.grupo))];
  nav.innerHTML = grupos.map((g) => `<h3>${g}</h3>` + EJERCICIOS.filter((e) => e.grupo === g)
    .map((e) => `<button type="button" data-id="${e.id}">${e.nombre}<small>${
      g === "Cauchy y Newton" ? (e.metodo === "cauchy" ? "Cauchy" : "Newton") : ""}</small></button>`)
    .join("")).join("");
  nav.addEventListener("click", (ev) => {
    const b = ev.target.closest("button[data-id]");
    if (!b) return;
    if (location.hash === "#" + b.dataset.id) cargarEjercicio(b.dataset.id);
    else location.hash = b.dataset.id;        // hashchange → cargarEjercicio
  });
}

function cargarEjercicio(id) {
  const e = EJERCICIOS.find((t) => t.id === id);
  const valores = { g: "", tipo: "min", dominio: "", xlim: "", ylim: "", x0: "0, 0", maxIter: 3, eps: "0", ...e };
  for (const [k, v] of Object.entries(valores)) {
    const el = form.elements[k];
    if (!el) continue;
    if (el instanceof RadioNodeList) el.value = v; else el.value = v;
  }
  document.querySelectorAll("#ejercicios button").forEach((b) => b.setAttribute("aria-current", b.dataset.id === id));
  sincronizarForm();
  resolver();
}

function sincronizarForm() {
  form.dataset.metodo = form.elements.metodo.value;
  const el = $("#vista-f");
  try {
    let t = "f = " + Solver.tex(Solver.M.parse(form.elements.f.value));
    if (form.dataset.metodo === "lagrange" && form.elements.g.value.trim())
      t += "\\qquad \\text{s.a.}\\quad " + Solver.tex(Solver.M.parse(form.elements.g.value)) + " = 0";
    el.innerHTML = K(t, false);
  } catch { el.textContent = ""; }
}

function leerForm() {
  const F = form.elements;
  const lista = (s, nombre, n) => {
    const v = s.split(",").map((t) => t.trim()).filter(Boolean).map(Number);
    if (v.some(Number.isNaN) || (n && v.length !== n)) throw new Error(`«${nombre}» debe tener ${n} números separados por coma.`);
    return v;
  };
  const rango = (s, nombre) => {
    if (!s.trim()) return null;
    const r = lista(s, nombre, 2);
    if (!(r[0] < r[1])) throw new Error(`En «${nombre}» el primer valor debe ser menor que el segundo.`);
    return r;
  };
  const vars = F.vars.value.split(",").map((s) => s.trim()).filter(Boolean);
  if (vars.length !== 2) throw new Error("Indica exactamente 2 variables (las gráficas son en ℝ² y ℝ³).");
  const cfg = {
    metodo: F.metodo.value, vars, f: F.f.value.trim(),
    xlim: rango(F.xlim.value, "rango eje 1"), ylim: rango(F.ylim.value, "rango eje 2"),
  };
  if (!cfg.f) throw new Error("Escribe la función f.");
  if (cfg.metodo === "lagrange") {
    Object.assign(cfg, { g: F.g.value.trim(), tipo: F.tipo.value, dominio: F.dominio.value });
    if (!cfg.g) throw new Error("Escribe la restricción g(x) = 0.");
  } else {
    const maxIter = parseInt(F.maxIter.value, 10), eps = Number(F.eps.value);
    if (!(maxIter >= 1)) throw new Error("Máx. iteraciones debe ser un entero ≥ 1.");
    if (!(eps >= 0)) throw new Error("ε debe ser un número ≥ 0.");
    Object.assign(cfg, { x0: lista(F.x0.value, "x₀", 2), maxIter, eps });
  }
  return cfg;
}

function mostrarError(msg) {
  const e = $("#error");
  e.hidden = !msg;
  e.textContent = msg || "";
}

// ======================================================================== estado
let E = null;          // { res, cfg, mapa, charts: {}, vista3d, sel }

function resolver() {
  mostrarError("");
  let cfg, res;
  try {
    cfg = leerForm();
    res = Solver[cfg.metodo](cfg);
    if (cfg.metodo === "lagrange" && !res.puntos.length)
      throw new Error("No se encontraron puntos críticos en el dominio.");
    if (cfg.metodo !== "lagrange" && !res.x.every(Number.isFinite))
      throw new Error("El método divergió (aparecieron valores no finitos). Prueba otro x₀ o menos iteraciones.");
  } catch (e) {
    mostrarError(e.message);
    return;
  }
  if (E) Object.values(E.charts).forEach((c) => c.destroy());
  E = { res, cfg, charts: {}, sel: res.metodo === "lagrange" ? res.puntos.indexOf(res.optimos[0]) : res.tray.length - 1 };
  $("#resultado").hidden = false;

  const pts = res.metodo === "lagrange" ? res.puntos.map((p) => p.p) : res.tray;
  const auto = Solver.limites(pts.filter((p) => p.every(Number.isFinite)), res.metodo === "lagrange");
  E.lims = [cfg.xlim || auto[0], cfg.ylim || auto[1]];
  E.mapa = construirMapa(res, E.lims);

  renderResumen();
  renderContorno();
  E.vista3d = vista3D($("#g-3d"));
  renderSecundarias();
  renderPasos();
  seleccionar(E.sel);
}

// ============================================================ mapa de curvas de nivel
function construirMapa(res, lims) {
  const n = 200;
  const m = Solver.malla(res.P.f, lims[0], lims[1], n);
  const finitos = m.Z.flat().filter(Number.isFinite).sort((a, b) => a - b);
  // mismos niveles que la versión en Python: percentiles 0 … 90 (28 niveles)
  const niveles = [...new Set(Array.from({ length: 28 }, (_, i) => Solver.percentil(finitos, (90 * i) / 27)))];

  const lienzo = document.createElement("canvas");
  lienzo.width = lienzo.height = n;
  const ctx = lienzo.getContext("2d"), img = ctx.createImageData(n, n);
  let hayFuera = false;
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      const z = m.Z[i][j], o = ((n - 1 - i) * n + j) * 4;      // fila 0 de la imagen = y máximo
      let rgb;
      if (Number.isNaN(z)) { rgb = [236, 236, 236]; hayFuera = true; }
      else {
        let b = 0;
        while (b < niveles.length && niveles[b] <= z) b++;
        rgb = colorRampa((b - 1) / Math.max(1, niveles.length - 1));
      }
      img.data.set([...rgb, 255], o);
    }
  }
  ctx.putImageData(img, 0, 0);

  const isos = niveles.slice(1).map((L) => Solver.isolineas(m, L));
  let restr = null;
  if (res.metodo === "lagrange") restr = Solver.isolineas(Solver.malla(res.G.f, lims[0], lims[1], n), 0);
  return { ...m, n, niveles, lienzo, isos, restr, hayFuera };
}

// plugin: dibuja las bandas de color y las isolíneas bajo los datasets
const pluginMapa = {
  id: "mapa",
  beforeDatasetsDraw(chart) {
    const m = chart.options.plugins.mapa?.datos;
    if (!m) return;
    const { ctx, chartArea: a, scales: { x, y } } = chart;
    ctx.save();
    ctx.beginPath(); ctx.rect(a.left, a.top, a.width, a.height); ctx.clip();
    const x0 = x.getPixelForValue(m.xs[0]), x1 = x.getPixelForValue(m.xs[m.n - 1]);
    const y0 = y.getPixelForValue(m.ys[m.n - 1]), y1 = y.getPixelForValue(m.ys[0]);
    const sx = (x1 - x0) / (m.n - 1), sy = (y1 - y0) / (m.n - 1);
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(m.lienzo, x0 - sx / 2, y0 - sy / 2, sx * m.n, sy * m.n);

    ctx.lineWidth = 0.7;
    ctx.strokeStyle = "rgba(25,25,25,0.22)";
    for (const lineas of m.isos) {
      ctx.beginPath();
      for (const l of lineas) {
        l.forEach(([px, py], k) => {
          const X = x.getPixelForValue(px), Y = y.getPixelForValue(py);
          k ? ctx.lineTo(X, Y) : ctx.moveTo(X, Y);
        });
      }
      ctx.stroke();
    }
    ctx.restore();
  },
};

function polilineasADatos(lineas, extra = () => ({})) {
  const d = [];
  for (const l of lineas) {
    for (const p of l) d.push({ x: p[0], y: p[1], ...extra(p) });
    d.push({ x: null, y: null });              // corte entre polilíneas
  }
  return d;
}

function renderContorno() {
  const { res, cfg, mapa } = E;
  const [vx, vy] = cfg.vars;
  const f = res.P.f;
  const ds = [];

  if (res.metodo === "lagrange") {
    ds.push({
      label: "restricción g = 0", data: polilineasADatos(mapa.restr), showLine: true,
      borderColor: C.tray, backgroundColor: C.tray, borderWidth: 2.5, pointRadius: 0, pointHitRadius: 0,
      spanGaps: false, order: 3, rol: "restr",
    });
    ds.push({
      label: "puntos críticos",
      data: res.puntos.map((q, i) => ({ x: q.p[0], y: q.p[1], i,
        t: [`P${i + 1} = ${txtVec(q.p)}`, `f = ${num(q.fv)} · λ = ${num(q.lambda)}`, q.clase] })),
      pointStyle: "circle", pointRadius: 6, pointHoverRadius: 8, backgroundColor: C.sup,
      borderColor: C.tinta, borderWidth: 2, order: 2,
    });
    ds.push({
      label: res.optimos.length > 1 ? "óptimos" : "óptimo",
      data: res.optimos.map((q) => ({ x: q.p[0], y: q.p[1], i: res.puntos.indexOf(q),
        t: [`óptimo = ${txtVec(q.p)}`, `f = ${num(q.fv)}`, q.clase] })),
      pointStyle: ESTRELLA, pointRadius: 12, order: 1,
    });
  } else {
    ds.push({
      label: "trayectoria",
      data: res.tray.map((p, k) => ({ x: p[0], y: p[1], i: k, t: [`x${sub(k)} = ${txtVec(p)}`, `f = ${num(f(p))}`] })),
      showLine: true, borderColor: C.tray, borderWidth: 2, backgroundColor: C.tray,
      pointRadius: res.tray.length > 60 ? 2 : 4, pointHoverRadius: 6,
      pointBorderColor: "#fff", pointBorderWidth: 1.5, order: 3,
    });
    ds.push({
      label: "x₀ (inicio)", data: [{ x: res.tray[0][0], y: res.tray[0][1], i: 0, t: [`x₀ = ${txtVec(res.tray[0])}`, `f = ${num(f(res.tray[0]))}`] }],
      pointStyle: "rect", pointRadius: 6, pointHoverRadius: 8, backgroundColor: C.sup, borderColor: C.tinta, borderWidth: 2, order: 2,
    });
    const N = res.tray.length - 1;
    ds.push({
      label: "x* (última iteración)", data: [{ x: res.x[0], y: res.x[1], i: N, t: [`x* = ${txtVec(res.x)}`, `f = ${num(res.fx)}`] }],
      pointStyle: ESTRELLA, pointRadius: 12, order: 1,
    });
  }
  ds.push({ label: "", rol: "sel", data: [], pointRadius: 11, backgroundColor: "transparent",
    borderColor: C.tinta, borderWidth: 2, pointHitRadius: 0, order: 0 });

  E.charts.contorno = new Chart($("#g-contorno"), {
    type: "scatter",
    data: { datasets: ds },
    plugins: [pluginMapa],
    options: {
      responsive: true, maintainAspectRatio: false,
      layout: { padding: { right: 4 } },
      scales: {
        x: { type: "linear", min: E.lims[0][0], max: E.lims[0][1], title: { display: true, text: vx },
          grid: { display: false }, border: { color: C.linea } },
        y: { type: "linear", min: E.lims[1][0], max: E.lims[1][1], title: { display: true, text: vy },
          grid: { display: false }, border: { color: C.linea } },
      },
      interaction: { mode: "nearest", intersect: true },
      plugins: {
        mapa: { datos: mapa },
        legend: { position: "top", align: "start",
          labels: { usePointStyle: true, boxHeight: 8, color: C.tinta, filter: (it) => !!it.text } },
        tooltip: { ...TOOLTIP, filter: (c) => c.raw?.t,
          callbacks: { title: () => "", label: (c) => c.raw.t } },
      },
      onClick: (ev, els) => { const e = els.find((t) => t.element.$context.raw?.i !== undefined);
        if (e) seleccionar(e.element.$context.raw.i); },
    },
  });

  // barra de color
  const L = mapa.niveles;
  $("#barra").innerHTML =
    `<span>f = ${num(L[0], 3)}</span>` +
    `<div class="grad" style="background:linear-gradient(90deg, ${RAMPA.map((c) => `rgb(${c})`).join(",")})"></div>` +
    `<span>≥ ${num(L[L.length - 1], 3)}</span>` +
    (mapa.hayFuera ? `<span style="margin-left:8px">gris: f no definida</span>` : "");
}

const sub = (k) => String(k).replace(/\d/g, (d) => "₀₁₂₃₄₅₆₇₈₉"[d]);

// ================================================================== superficie 3D
/*
 * Lienzo propio (Chart.js no tiene 3D): malla proyectada ortográficamente,
 * algoritmo del pintor, color por altura con el mismo mapa que las curvas de nivel
 * y un sombreado suave según la normal de cada cara.
 */
function vista3D(canvas) {
  const { res, lims } = E;
  const n = 46;
  const m = Solver.malla(res.P.f, lims[0], lims[1], n);
  const fin = m.Z.flat().filter(Number.isFinite).sort((a, b) => a - b);
  const zmin = fin[0], zcap = Solver.percentil(fin, 92);
  const zr = zcap - zmin || 1;
  const xm = (lims[0][0] + lims[0][1]) / 2, xh = (lims[0][1] - lims[0][0]) / 2;
  const ym = (lims[1][0] + lims[1][1]) / 2, yh = (lims[1][1] - lims[1][0]) / 2;
  const W0 = -0.55, W1 = 0.55;
  const nz = (z) => W0 + ((Math.min(Math.max(z, zmin), zcap) - zmin) / zr) * (W1 - W0);
  const nrm = (x, y, z) => [(x - xm) / xh, (y - ym) / yh, nz(z)];

  // caras de la malla (se omiten las que salen del recorte o no están definidas)
  const caras = [];
  for (let i = 0; i < n - 1; i++) for (let j = 0; j < n - 1; j++) {
    const zs = [m.Z[i][j], m.Z[i][j + 1], m.Z[i + 1][j + 1], m.Z[i + 1][j]];
    // se omite la cara solo si está entera por encima del recorte (borde superior sin escalones)
    if (zs.some((z) => !Number.isFinite(z)) || zs.every((z) => z > zcap)) continue;
    const v = [[j, i], [j + 1, i], [j + 1, i + 1], [j, i + 1]].map(([a, b], k) => nrm(m.xs[a], m.ys[b], zs[k]));
    const t = (zs.reduce((s, z) => s + z, 0) / 4 - zmin) / zr;
    // normal (para sombreado) a partir de las diagonales
    const d1 = v[2].map((c, k) => c - v[0][k]), d2 = v[3].map((c, k) => c - v[1][k]);
    const no = [d1[1] * d2[2] - d1[2] * d2[1], d1[2] * d2[0] - d1[0] * d2[2], d1[0] * d2[1] - d1[1] * d2[0]];
    const ln = Math.hypot(...no) || 1;
    const luz = Math.abs(no[0] * -0.35 + no[1] * -0.45 + no[2] * 0.82) / ln;
    const rgb = colorRampa(t).map((c) => Math.round(c * (0.72 + 0.28 * luz)));
    caras.push({ v, color: `rgb(${rgb})` });
  }

  // curvas y puntos a dibujar sobre la superficie
  const f = res.P.f;
  const curvas = [], puntos = [];
  if (res.metodo === "lagrange") {
    for (const l of E.mapa.restr) curvas.push(l.map((p) => { const z = f(p); return Number.isFinite(z) && z <= zcap ? nrm(p[0], p[1], z) : null; }));
    res.puntos.forEach((q, i) => puntos.push({ i, v: nrm(q.p[0], q.p[1], q.fv), tipo: res.optimos.includes(q) ? "opt" : "crit" }));
  } else {
    curvas.push(res.tray.map((p) => nrm(p[0], p[1], f(p))));
    res.tray.forEach((p, i) => puntos.push({ i, v: nrm(p[0], p[1], f(p)),
      tipo: i === 0 ? "ini" : i === res.tray.length - 1 ? "opt" : "it" }));
  }

  const vista = { az: -0.85, el: 0.5 };
  const ctx = canvas.getContext("2d");

  function dibujar() {
    const dpr = window.devicePixelRatio || 1;
    const W = canvas.clientWidth, H = canvas.clientHeight;
    if (!W || !H) return;
    canvas.width = W * dpr; canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    const s = Math.min(W / 3.1, H / 2.5), cx = W / 2, cy = H / 2 + 6;
    const ca = Math.cos(vista.az), sa = Math.sin(vista.az), ce = Math.cos(vista.el), se = Math.sin(vista.el);
    const P = ([u, v, w]) => {
      const X = u * ca - v * sa, Y = u * sa + v * ca;
      return [cx + X * s, cy - (w * ce + Y * se) * s, Y * ce - w * se];  // [px, py, profundidad]
    };

    // piso, eje vertical y rótulos
    const esq = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => P([u, v, W0]));
    ctx.strokeStyle = C.linea; ctx.lineWidth = 1;
    ctx.beginPath(); esq.forEach((p, k) => (k ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); ctx.closePath();
    ctx.fillStyle = "#fafaf8"; ctx.fill(); ctx.stroke();
    const kFondo = esq.reduce((b, p, k) => (p[2] > esq[b][2] ? k : b), 0);
    const base = [[-1, -1], [1, -1], [1, 1], [-1, 1]][kFondo];
    const ejeA = P([...base, W0]), ejeB = P([...base, W1]);
    ctx.beginPath(); ctx.moveTo(ejeA[0], ejeA[1]); ctx.lineTo(ejeB[0], ejeB[1]); ctx.stroke();
    ctx.fillStyle = C.tinta2; ctx.font = "11px ui-monospace, Menlo, monospace"; ctx.textAlign = "right";
    ctx.fillText(num(zmin, 3), ejeA[0] - 6, ejeA[1] + 4);
    ctx.fillText(num(zcap, 3), ejeB[0] - 6, ejeB[1] + 4);
    ctx.font = "italic 13px system-ui, sans-serif";
    ctx.fillText("f", ejeB[0] - 6, ejeB[1] - 10);

    // rótulos de ejes sobre las aristas delanteras del piso
    const rotEje = (aristas, txt, rango) => {
      const [a, b] = aristas.map((e) => [P([...e[0], W0]), P([...e[1], W0])])
        .reduce((x, y) => ((x[0][2] + x[1][2]) < (y[0][2] + y[1][2]) ? x : y));
      const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
      const dx = mx - cx, dy = my - cy, d = Math.hypot(dx, dy) || 1;
      ctx.textAlign = "center"; ctx.fillStyle = C.tinta;
      ctx.font = "italic 13px system-ui, sans-serif";
      ctx.fillText(txt, mx + (dx / d) * 22, my + (dy / d) * 22 + 4);
      ctx.fillStyle = C.tinta2; ctx.font = "11px ui-monospace, Menlo, monospace";
      // extremos rotulados un poco hacia adentro de la arista: en la esquina común no se pisan
      const en = (t) => [a[0] + (b[0] - a[0]) * t + (dx / d) * 14, a[1] + (b[1] - a[1]) * t + (dy / d) * 14 + 4];
      ctx.fillText(num(rango[0], 3), ...en(0.1));
      ctx.fillText(num(rango[1], 3), ...en(0.9));
    };
    rotEje([[[-1, -1], [1, -1]], [[-1, 1], [1, 1]]], E.cfg.vars[0], lims[0]);
    rotEje([[[-1, -1], [-1, 1]], [[1, -1], [1, 1]]], E.cfg.vars[1], lims[1]);

    // sombra de las curvas sobre el piso
    ctx.setLineDash([4, 4]); ctx.strokeStyle = "rgba(25,25,25,0.35)"; ctx.lineWidth = 1;
    for (const c of curvas) trazar(c.map((v) => v && [v[0], v[1], W0]));
    ctx.setLineDash([]);

    // superficie
    const proy = caras.map((c) => { const q = c.v.map(P); return { q, d: q.reduce((s, p) => s + p[2], 0), color: c.color }; });
    proy.sort((a, b) => b.d - a.d);
    ctx.lineWidth = 0.5; ctx.strokeStyle = "rgba(25,25,25,0.13)";
    for (const { q, color } of proy) {
      ctx.beginPath();
      ctx.moveTo(q[0][0], q[0][1]); ctx.lineTo(q[1][0], q[1][1]); ctx.lineTo(q[2][0], q[2][1]); ctx.lineTo(q[3][0], q[3][1]);
      ctx.closePath(); ctx.fillStyle = color; ctx.fill(); ctx.stroke();
    }

    // curvas (trayectoria / restricción) y puntos
    ctx.strokeStyle = C.tray; ctx.lineWidth = res.metodo === "lagrange" ? 3 : 2;
    for (const c of curvas) trazar(c);
    for (const p of puntos) {
      const [X, Y] = P(p.v);
      ctx.lineWidth = 2;
      if (p.tipo === "opt") { trazarEstrella(ctx, X, Y, 11); ctx.fillStyle = C.tinta; ctx.fill(); ctx.strokeStyle = "#fff"; ctx.lineWidth = 1.5; ctx.stroke(); }
      else if (p.tipo === "ini") { ctx.fillStyle = "#fff"; ctx.strokeStyle = C.tinta; ctx.fillRect(X - 5, Y - 5, 10, 10); ctx.strokeRect(X - 5, Y - 5, 10, 10); }
      else if (p.tipo === "crit") { ctx.beginPath(); ctx.arc(X, Y, 5, 0, 7); ctx.fillStyle = "#fff"; ctx.fill(); ctx.strokeStyle = C.tinta; ctx.stroke(); }
      else { ctx.beginPath(); ctx.arc(X, Y, puntos.length > 60 ? 1.5 : 3.5, 0, 7); ctx.fillStyle = C.tray; ctx.fill(); ctx.strokeStyle = "#fff"; ctx.lineWidth = 1; ctx.stroke(); }
      if (p.i === E.sel) { ctx.beginPath(); ctx.arc(X, Y, 12, 0, 7); ctx.strokeStyle = C.tinta; ctx.lineWidth = 2; ctx.stroke(); }
    }

    function trazar(c) {
      ctx.beginPath();
      let abierto = false;
      for (const v of c) {
        if (!v) { abierto = false; continue; }
        const [X, Y] = P(v);
        abierto ? ctx.lineTo(X, Y) : ctx.moveTo(X, Y);
        abierto = true;
      }
      ctx.stroke();
    }
  }

  // giro con el puntero
  let arrastre = null;
  canvas.onpointerdown = (e) => { arrastre = [e.clientX, e.clientY]; canvas.setPointerCapture(e.pointerId); };
  canvas.onpointermove = (e) => {
    if (!arrastre) return;
    vista.az -= (e.clientX - arrastre[0]) * 0.008;
    vista.el = Math.min(1.5, Math.max(0.02, vista.el + (e.clientY - arrastre[1]) * 0.006));
    arrastre = [e.clientX, e.clientY];
    dibujar();
  };
  canvas.onpointerup = canvas.onpointercancel = () => (arrastre = null);
  canvas.ondblclick = () => { vista.az = -0.85; vista.el = 0.5; dibujar(); };
  if (!canvas._ro) { canvas._ro = new ResizeObserver(() => E?.vista3d?.dibujar()); canvas._ro.observe(canvas); }
  return { dibujar };
}

// ============================================================ gráficas secundarias
function figura(id, titulo, nota = "") {
  return `<figure class="panel"><figcaption id="${id}-tit"><span>${titulo}</span>${nota ? ` <span class="nota">${nota}</span>` : ""}</figcaption>
    <div class="lienzo"><canvas id="${id}"></canvas></div></figure>`;
}

function ejesBase(xTit, yTit, yLog = false) {
  return {
    x: { type: "linear", title: { display: true, text: xTit }, grid: { color: C.rejilla }, border: { color: C.linea },
      ticks: xTit.startsWith("iteración") ? { precision: 0 } : {} },
    y: { type: yLog ? "logarithmic" : "linear", title: { display: true, text: yTit }, grid: { color: C.rejilla }, border: { color: C.linea },
      ticks: yLog ? { callback: (v) => { const e = Math.log10(v); return Math.abs(e - Math.round(e)) < 1e-9 ? `1e${Math.round(e)}` : ""; } } : {} },
  };
}

function renderSecundarias() {
  const { res } = E;
  const cont = $("#secundarias");
  if (res.metodo === "lagrange") {
    cont.style.gridTemplateColumns = "1fr";
    cont.innerHTML = figura("g-restr", "f a lo largo de la restricción g = 0",
      "longitud de arco s dentro de la ventana graficada · cada tramo es una rama de la curva");
    graficaRestriccion();
    return;
  }
  cont.style.gridTemplateColumns = "";
  cont.innerHTML =
    figura("g-f", "f(x<sub>k</sub>) por iteración") +
    figura("g-grad", "‖∇f(x<sub>k</sub>)‖ por iteración", "escala logarítmica") +
    (res.metodo === "cauchy" ? figura("g-phi", "Búsqueda lineal", "") : "");

  const N = res.tray.length;
  const fk = res.tray.map((p) => res.P.f(p));
  const gk = [...res.pasos.map((s) => s.ng), res.ng];
  const radio = (c) => (c.dataIndex === E.sel ? 6 : N > 60 ? 0 : 3);
  const comunes = {
    responsive: true, maintainAspectRatio: false,
    interaction: { mode: "index", intersect: false, axis: "x" },
    onClick: (ev, els) => els.length && seleccionar(els[0].index),
  };
  const serie = (label, data) => ({
    label, data: data.map((y, k) => ({ x: k, y })), borderColor: C.serie, backgroundColor: C.serie,
    borderWidth: 2, pointRadius: radio, pointHoverRadius: 6, pointBorderColor: "#fff", pointBorderWidth: 1.5,
  });

  E.charts.f = new Chart($("#g-f"), {
    type: "line",
    data: { datasets: [serie("f(x_k)", fk)] },
    options: { ...comunes, scales: ejesBase("iteración k", "f(xₖ)"),
      plugins: { legend: { display: false },
        tooltip: { ...TOOLTIP, callbacks: { title: (c) => `k = ${c[0].raw.x}`, label: (c) => `f(x${sub(c.raw.x)}) = ${num(c.raw.y)}` } } } },
  });

  const piso = 1e-16;
  const dsGrad = [serie("‖∇f(xₖ)‖", gk.map((g) => Math.max(g, piso)))];
  if (res.eps > 0) dsGrad.push({ label: `ε = ${res.eps}`, data: [{ x: 0, y: res.eps }, { x: N - 1, y: res.eps }],
    borderColor: C.tinta2, borderDash: [5, 4], borderWidth: 1.5, pointRadius: 0, pointHoverRadius: 0 });
  E.charts.grad = new Chart($("#g-grad"), {
    type: "line",
    data: { datasets: dsGrad },
    options: { ...comunes, scales: ejesBase("iteración k", "‖∇f(xₖ)‖", true),
      plugins: { legend: { display: res.eps > 0, align: "end", labels: { usePointStyle: true, pointStyle: "line", color: C.tinta } },
        tooltip: { ...TOOLTIP, filter: (c) => c.datasetIndex === 0,
          callbacks: { title: (c) => `k = ${c[0].raw.x}`, label: (c) => `‖∇f(x${sub(c.raw.x)})‖ = ${num(gk[c.raw.x])}` } } } },
  });

  if (res.metodo === "cauchy") {
    E.charts.phi = new Chart($("#g-phi"), {
      type: "line",
      data: { datasets: [
        { label: "φ(α)", data: [], borderColor: C.serie, borderWidth: 2, pointRadius: 0, pointHoverRadius: 4, backgroundColor: C.serie },
        { label: "α = 0", data: [], pointStyle: "rect", pointRadius: 6, backgroundColor: C.sup, borderColor: C.tinta, borderWidth: 2, showLine: false },
        { label: "α* (mínimo)", data: [], pointStyle: ESTRELLA_CHICA, pointRadius: 9, showLine: false },
      ] },
      options: { responsive: true, maintainAspectRatio: false,
        interaction: { mode: "nearest", intersect: false, axis: "x" },
        scales: ejesBase("α", "φ(α)"),
        plugins: { legend: { display: false },
          tooltip: { ...TOOLTIP, callbacks: { title: () => "", label: (c) => `α = ${num(c.raw.x)} · φ = ${num(c.raw.y)}` } } } },
    });
  }
}

function actualizarPhi() {
  const ch = E.charts.phi;
  if (!ch) return;
  const pasos = E.res.pasos;
  const tit = $("#g-phi-tit");
  if (!pasos.length) { tit.innerHTML = "Búsqueda lineal <span class='nota'>sin iteraciones</span>"; return; }
  const k = Math.min(E.sel, pasos.length - 1), s = pasos[k];
  tit.innerHTML = `<span>Búsqueda lineal · iteración ${k + 1}</span> <span class="nota">φ(α) = f(x<sub>${k}</sub> + α d<sub>${k}</sub>)${
    E.sel >= pasos.length ? " · (se muestra el último paso)" : ""}</span>`;
  const amax = 2 * s.alfa, datos = [];
  for (let i = 0; i <= 160; i++) { const a = (amax * i) / 160; datos.push({ x: a, y: s.phi(a) }); }
  const p0 = s.phi(0), pm = s.phi(s.alfa), caida = p0 - pm;
  ch.data.datasets[0].data = datos;
  ch.data.datasets[1].data = [{ x: 0, y: p0 }];
  ch.data.datasets[2].data = [{ x: s.alfa, y: pm }];
  ch.options.scales.x.max = amax;
  ch.options.scales.y.min = caida > 0 ? pm - 0.12 * caida : undefined;
  ch.options.scales.y.max = caida > 0 ? p0 + 0.6 * caida : undefined;
  ch.update("none");
}

function graficaRestriccion() {
  const { res, mapa } = E;
  const f = res.P.f;
  const total = mapa.restr.reduce((t, l) => t + l.reduce((s, p, i) => s + (i ? Math.hypot(p[0] - l[i - 1][0], p[1] - l[i - 1][1]) : 0), 0), 0);
  const datos = [];
  let s0 = 0;
  for (const l of mapa.restr) {
    let s = s0;
    l.forEach((p, i) => {
      if (i) s += Math.hypot(p[0] - l[i - 1][0], p[1] - l[i - 1][1]);
      datos.push({ x: s, y: f(p), p });
    });
    datos.push({ x: null, y: null });
    s0 = s + 0.04 * total;
  }
  const enCurva = (q) => {
    let mejor = null, dm = Infinity;
    for (const d of datos) if (d.p) { const dd = Math.hypot(d.p[0] - q.p[0], d.p[1] - q.p[1]); if (dd < dm) { dm = dd; mejor = d; } }
    return mejor && { x: mejor.x, y: q.fv };
  };
  const crit = res.puntos.map((q, i) => ({ ...enCurva(q), i, q }));
  const opt = crit.filter((c) => res.optimos.includes(c.q));

  E.charts.restr = new Chart($("#g-restr"), {
    type: "line",
    data: { datasets: [
      { label: "f sobre g = 0", data: datos, borderColor: C.serie, borderWidth: 2, pointRadius: 0, pointHoverRadius: 4,
        backgroundColor: C.serie, spanGaps: false, order: 3, pointStyle: "line" },
      { label: "puntos críticos", data: crit, showLine: false, pointStyle: "circle", backgroundColor: C.sup, borderColor: C.tinta, borderWidth: 2,
        pointRadius: (c) => (c.raw?.i === E.sel ? 8 : 6), order: 2 },
      // order menor = se dibuja encima
      { label: "óptimo", data: opt, showLine: false, pointStyle: ESTRELLA, pointRadius: 12, order: 1 },
    ] },
    options: {
      responsive: true, maintainAspectRatio: false,
      interaction: { mode: "nearest", intersect: false },
      scales: ejesBase("s (longitud de arco sobre g = 0)", "f"),
      onClick: (ev, els) => { const e = els.find((t) => t.element.$context.raw?.i !== undefined); if (e) seleccionar(e.element.$context.raw.i); },
      plugins: {
        legend: { position: "top", align: "start",
          labels: { usePointStyle: true, color: C.tinta, sort: (a, b) => a.datasetIndex - b.datasetIndex } },
        tooltip: { ...TOOLTIP, callbacks: { title: () => "",
          label: (c) => c.raw.q ? [`P${c.raw.i + 1} = ${txtVec(c.raw.q.p)}`, `f = ${num(c.raw.q.fv)} · ${c.raw.q.clase}`]
            : [`(${E.cfg.vars.join(", ")}) = ${txtVec(c.raw.p)}`, `f = ${num(c.raw.y)}`] } },
      },
    },
  });
}

// ======================================================================== resumen
function tile(k, v, s = "", clase = "") {
  return `<div class="tile"><div class="k">${k}</div><div class="v">${v}</div>${s ? `<div class="s ${clase}">${s}</div>` : ""}</div>`;
}

function renderResumen() {
  const { res } = E;
  let h = "";
  if (res.metodo === "lagrange") {
    for (const q of res.optimos)
      h += tile(`Óptimo (${q.clase})`, txtVec(q.p), `f = ${num(q.fv)} · λ = ${num(q.lambda)}`);
    h += tile("Puntos críticos", res.puntos.length, `${res.puntos.filter((q) => q.clase.startsWith("mín")).length} mín · ${
      res.puntos.filter((q) => q.clase.startsWith("máx")).length} máx`);
  } else {
    const it = res.pasos.length;
    const motivo = res.convergio
      ? `convergió: ‖∇f‖ ≤ ${res.eps > 0 ? `ε = ${res.eps}` : "precisión numérica"}`
      : `se detuvo en el máximo (${res.maxIter})`;
    h += tile("x*", txtVec(res.x));
    h += tile("f(x*)", num(res.fx, 8));
    h += tile("‖∇f(x*)‖", num(res.ng), motivo, `estado ${res.convergio ? "ok" : "alerta"}`);
    h += tile("Iteraciones", it, res.metodo === "cauchy" ? "máximo descenso" : "Newton");
    if (res.metodo === "newton")
      h += tile("Autovalores H(x*)", res.eig.map((e) => num(e, 4)).join(" · "),
        res.defPos ? "H definida positiva → mínimo local" : "H no es definida positiva → no se garantiza mínimo",
        `estado ${res.defPos ? "ok" : "alerta"}`);
  }
  $("#resumen").innerHTML = h;
}

// ==================================================================== paso a paso
function renderPasos() {
  const { res, cfg } = E;
  const cont = $("#pasos");
  const V = cfg.vars.map((v) => Solver.tex(Solver.M.parse(v)));
  if (res.metodo === "lagrange") return renderPasosLagrange(cont, V);

  const N = res.tray.length - 1;
  let h = `<div class="bloque"><h3>Planteamiento</h3>`;
  h += formula(`f(${V.join(", ")}) = ${res.P.tex}`);
  h += formula(`\\nabla f = ${texCol(res.P.gradTex)}`);
  if (res.metodo === "newton") h += formula(`H(${V.join(", ")}) = ${texMat(res.P.hessTex, (t) => t)}`);
  h += formula(res.metodo === "cauchy"
    ? `x_{k+1} = x_k - \\alpha_k \\nabla f(x_k), \\qquad \\alpha_k = \\arg\\min_{\\alpha > 0} \\; f\\big(x_k - \\alpha \\nabla f(x_k)\\big)`
    : `x_{k+1} = x_k + d_k, \\qquad H(x_k)\\, d_k = -\\nabla f(x_k)`);
  h += formula(`x_0 = ${texVec(res.tray[0])}, \\quad f(x_0) = ${texNum(res.P.f(res.tray[0]))}
    \\qquad \\text{criterio: } \\|\\nabla f\\| \\le ${texNum(res.eps)} \\;\\text{ o }\\; ${res.maxIter} \\text{ iteraciones}`);
  h += `</div>`;

  if (res.pasos.length) {
    h += `<div class="bloque"><h3>Iteraciones${res.pasos.length > MAX_DETALLE
      ? ` <span class="nota">(detalle de las primeras ${MAX_DETALLE}; la tabla tiene todas)</span>` : ""}</h3><div class="tarjetas">`;
    h += res.pasos.slice(0, MAX_DETALLE).map((s) => res.metodo === "cauchy" ? tarjetaCauchy(s) : tarjetaNewton(s)).join("");
    h += `</div></div>`;
  }

  // tabla completa
  const gk = [...res.pasos.map((s) => s.ng), res.ng];
  h += `<div class="bloque"><h3>Tabla de iteraciones</h3><div class="tabla-scroll"><table><thead><tr>
    <th>k</th><th>${esc(cfg.vars[0])}</th><th>${esc(cfg.vars[1])}</th><th>f(xₖ)</th><th>‖∇f(xₖ)‖</th>
    ${res.metodo === "cauchy" ? "<th>αₖ</th>" : "<th>det H(xₖ)</th><th>H ≻ 0</th>"}</tr></thead><tbody>`;
  for (let k = 0; k <= N; k++) {
    const p = res.tray[k], s = res.pasos[k];
    h += `<tr data-i="${k}"><td>${k}</td><td>${num(p[0])}</td><td>${num(p[1])}</td><td>${num(res.P.f(p), 8)}</td><td>${num(gk[k])}</td>${
      res.metodo === "cauchy" ? `<td>${s ? num(s.alfa) : "—"}</td>` : `<td>${s ? num(s.det) : "—"}</td><td>${s ? (s.defPos ? "sí" : "no") : "—"}</td>`}</tr>`;
  }
  h += `</tbody></table></div></div>`;
  cont.innerHTML = h;

  // φ(α) simbólico: costoso, se completa después de pintar
  if (res.metodo === "cauchy") {
    res.pasos.slice(0, MAX_DETALLE).forEach((s, k) => setTimeout(() => {
      const el = cont.querySelector(`[data-phi="${k}"]`);
      if (!el || E.res !== res) return;
      const { phiTex, dphiTex } = Solver.textoPhi(res.P, s.x, s.d);
      el.innerHTML = formula(`\\varphi(\\alpha) = f(x_{${k}} + \\alpha d_{${k}}) = ${phiTex}`) +
        formula(dphiTex
          ? `\\varphi'(\\alpha) = ${dphiTex} = 0 \\;\\Rightarrow\\; \\alpha_{${k}} = ${texNum(s.alfa)}`
          : `\\text{(no polinómica: mínimo numérico de } \\varphi) \\;\\Rightarrow\\; \\alpha_{${k}} = ${texNum(s.alfa)}`);
    }, 0));
  }
  enlazarSeleccion(cont);
}

function tarjetaCauchy(s) {
  const k = s.k;
  return `<article class="tarjeta" data-i="${k}">
    <header><b>Iteración ${k + 1}</b><span>α${sub(k)} = ${num(s.alfa)}</span></header>
    ${formula(`x_{${k}} = ${texVec(s.x)}, \\quad f(x_{${k}}) = ${texNum(s.fx)}`)}
    ${formula(`\\nabla f(x_{${k}}) = ${texVec(s.g)}, \\quad \\|\\nabla f\\| = ${texNum(s.ng)}`)}
    ${formula(`d_{${k}} = -\\nabla f(x_{${k}}) = ${texVec(s.d)}`)}
    <div data-phi="${k}">${formula(`\\varphi(\\alpha) = f(x_{${k}} + \\alpha d_{${k}}) \\;\\Rightarrow\\; \\alpha_{${k}} = ${texNum(s.alfa)}`)}</div>
    ${formula(`x_{${k + 1}} = x_{${k}} + \\alpha_{${k}} d_{${k}} = ${texVec(s.xn)}`)}
    ${formula(`f(x_{${k + 1}}) = ${texNum(s.fxn)}`)}
  </article>`;
}

function tarjetaNewton(s) {
  const k = s.k;
  return `<article class="tarjeta" data-i="${k}">
    <header><b>Iteración ${k + 1}</b><span class="chip ${s.defPos ? "ok" : "alerta"}">${s.defPos ? "H definida positiva" : "H no definida positiva: d puede no ser de descenso"}</span></header>
    ${formula(`x_{${k}} = ${texVec(s.x)}, \\quad f(x_{${k}}) = ${texNum(s.fx)}`)}
    ${formula(`\\nabla f(x_{${k}}) = ${texVec(s.g)}, \\quad \\|\\nabla f\\| = ${texNum(s.ng)}`)}
    ${formula(`H(x_{${k}}) = ${texMat(s.H)}`)}
    ${formula(`\\det H = ${texNum(s.det)}, \\qquad \\lambda(H) = ${s.eig.map(texNum).join(",\\ ")}`)}
    ${formula(`H(x_{${k}})\\, d_{${k}} = -\\nabla f(x_{${k}}) \\;\\Rightarrow\\; d_{${k}} = ${texVec(s.d)}${s.singular ? "\\;\\text{(H singular: pseudoinversa)}" : ""}`)}
    ${formula(`x_{${k + 1}} = x_{${k}} + d_{${k}} = ${texVec(s.xn)}`)}
    ${formula(`f(x_{${k + 1}}) = ${texNum(s.fxn)}`)}
  </article>`;
}

function renderPasosLagrange(cont, V) {
  const { res } = E;
  const inc = [...V, "\\lambda"];
  let h = `<div class="bloque"><h3>Planteamiento</h3>`;
  h += formula(`\\text{optimizar } f = ${res.P.tex} \\quad \\text{sujeto a} \\quad g = ${res.G.tex} = 0`);
  h += formula(`L(${inc.join(", ")}) = f - \\lambda\\, g = ${res.Ltex}`);
  h += `</div><div class="bloque"><h3>Condiciones de primer orden: ∇L = 0</h3>`;
  h += formula(`\\begin{aligned}${res.eqsTex.map((e, i) => `\\frac{\\partial L}{\\partial ${inc[i]}} &= ${e} = 0`).join("\\\\")}\\end{aligned}`);
  h += `<p class="nota">Sistema resuelto numéricamente con Newton–Raphson desde 300 puntos de partida; se conservan las soluciones distintas${
    E.cfg.dominio.trim() ? ` que cumplen «${esc(E.cfg.dominio)}»` : ""}.</p>`;
  h += `</div><div class="bloque"><h3>Clasificación (segundo orden)</h3>`;
  h += formula(`H_{L} = ${texMat([res.HLtex.slice(0, 2), res.HLtex.slice(2)], (t) => t)}, \\qquad v = (-g_{${V[1]}},\\; g_{${V[0]}}) \\text{ tangente a } g = 0`);
  h += formula(`v^{\\mathsf T} H_{L}\\, v > 0 \\Rightarrow \\text{mínimo local}, \\qquad v^{\\mathsf T} H_{L}\\, v < 0 \\Rightarrow \\text{máximo local}`);
  h += `</div><div class="bloque"><h3>Puntos críticos</h3><div class="tabla-scroll"><table><thead><tr>
    <th>P</th><th>${esc(E.cfg.vars[0])}</th><th>${esc(E.cfg.vars[1])}</th><th>λ</th><th>f(P)</th><th>v</th><th>vᵀ H<sub>L</sub> v</th><th>clase</th></tr></thead><tbody>`;
  res.puntos.forEach((q, i) => {
    h += `<tr data-i="${i}"><td>P${i + 1}${res.optimos.includes(q) ? " ★" : ""}</td><td>${num(q.p[0])}</td><td>${num(q.p[1])}</td><td>${num(q.lambda)}</td>
      <td>${num(q.fv)}</td><td>${txtVec(q.v)}</td><td>${num(q.q)}</td><td>${q.clase}</td></tr>`;
  });
  h += `</tbody></table></div><p class="nota">★ = óptimo elegido (${{ min: "mínimo", max: "máximo", ambos: "mínimo y máximo" }[res.tipo]}).</p></div>`;
  cont.innerHTML = h;
  enlazarSeleccion(cont);
}

function enlazarSeleccion(cont) {
  cont.onclick = (ev) => {
    const el = ev.target.closest("[data-i]");
    if (el) seleccionar(Number(el.dataset.i));
  };
}

// ===================================================================== selección
function seleccionar(i) {
  E.sel = i;
  const { res } = E;
  const p = res.metodo === "lagrange" ? res.puntos[i]?.p : res.tray[i];
  const c = E.charts.contorno;
  c.data.datasets.find((d) => d.rol === "sel").data = p ? [{ x: p[0], y: p[1] }] : [];
  c.update("none");
  E.vista3d.dibujar();
  ["f", "grad", "restr"].forEach((k) => E.charts[k]?.update("none"));
  actualizarPhi();
  document.querySelectorAll("#pasos [data-i]").forEach((el) => el.classList.toggle("activa", Number(el.dataset.i) === i));
}

// ======================================================================== inicio
construirLista();
form.addEventListener("submit", (e) => {
  e.preventDefault();
  document.querySelectorAll("#ejercicios button").forEach((b) => b.removeAttribute("aria-current"));
  resolver();
});
form.addEventListener("input", sincronizarForm);
const desdeHash = () => {
  const id = decodeURIComponent(location.hash.slice(1));
  cargarEjercicio(EJERCICIOS.some((e) => e.id === id) ? id : EJERCICIOS[0].id);
};
window.addEventListener("hashchange", desdeHash);
Promise.all([ESTRELLA.decode(), ESTRELLA_CHICA.decode()]).finally(desdeHash);
