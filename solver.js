/*
 * OPTIMIZACIÓN NO LINEAL — núcleo numérico (sin DOM)
 * ===================================================
 *   cauchy(...)   máximo descenso con búsqueda lineal exacta
 *   newton(...)   método de Newton (Hessiana)
 *   lagrange(...) multiplicadores de Lagrange (1 restricción de igualdad, 2 variables)
 *
 * Usa math.js para derivar simbólicamente. Funciona en el navegador (math.js
 * cargado como <script>) y en Node (`globalThis.math = require('mathjs')`).
 */
const Solver = (function (mathjs) {
  "use strict";
  // predictable: log(-1), sqrt(-1) -> NaN en lugar de números complejos
  const M = mathjs.create(mathjs.all, { predictable: true });

  // ------------------------------------------------------------------ utilidades
  const norma = (v) => Math.hypot(...v);
  const TOL_MAQ = 1e-12;   // ||∇f|| por debajo de esto ya es cero numérico

  function evaluador(node) {
    const c = node.compile();
    return (scope) => {
      const r = c.evaluate(scope);
      return typeof r === "number" ? r : NaN;
    };
  }

  function alcance(vars, x) {
    const s = {};
    vars.forEach((v, i) => (s[v] = x[i]));
    return s;
  }

  // Redondea las constantes de un árbol a 6 cifras significativas (solo para mostrar)
  function redondear(node, cifras = 6) {
    return node.transform((n) =>
      n.isConstantNode && typeof n.value === "number"
        ? new M.ConstantNode(Number(n.value.toPrecision(cifras)))
        : n
    );
  }

  // x1 → x_{1} en LaTeX
  const subindice = (node) =>
    node.isSymbolNode && /^[a-zA-Z]+\d+$/.test(node.name)
      ? node.name.replace(/^([a-zA-Z]+)(\d+)$/, " $1_{$2}")
      : undefined;
  const tex = (node) => redondear(node).toTex({ parenthesis: "auto", implicit: "hide", handler: subindice });

  /** Prepara f: árbol, gradiente y Hessiana simbólicos + evaluadores numéricos. */
  function preparar(fStr, vars) {
    const f = M.parse(fStr);
    const libres = new Set(f.filter((n) => n.isSymbolNode && !(n.name in M)).map((n) => n.name));
    const extra = [...libres].filter((s) => !vars.includes(s));
    if (extra.length) throw new Error(`Símbolos desconocidos en f: ${extra.join(", ")}`);

    const grad = vars.map((v) => M.derivative(f, v));
    const hess = grad.map((gi) => vars.map((v) => M.derivative(gi, v)));
    const fE = evaluador(f);
    const gE = grad.map(evaluador);
    const hE = hess.map((fila) => fila.map(evaluador));
    return {
      vars,
      node: f,
      grad,
      hess,
      f: (x) => fE(alcance(vars, x)),
      g: (x) => gE.map((e) => e(alcance(vars, x))),
      H: (x) => hE.map((fila) => fila.map((e) => e(alcance(vars, x)))),
      tex: tex(f),
      gradTex: grad.map(tex),
      hessTex: hess.map((fila) => fila.map(tex)),
    };
  }

  // ------------------------------------------------- búsqueda lineal exacta (Cauchy)
  /**
   * Minimiza φ(α) = f(x + α d), α > 0. Devuelve el PRIMER mínimo local a lo
   * largo del rayo: primer cambio de signo − → + de φ'(α), refinado por bisección.
   */
  function pasoOptimo(P, x, d) {
    const punto = (a) => x.map((xi, i) => xi + a * d[i]);
    const phi = (a) => P.f(punto(a));
    // φ'(α) = ∇f(x + α d) · d   (regla de la cadena, con el gradiente ya compilado)
    const dphi = (a) => P.g(punto(a)).reduce((s, gi, i) => s + gi * d[i], 0);

    let a0 = 1e-10, alfa = NaN;
    for (let a1 = a0 * 1.15; a1 < 1e9; a0 = a1, a1 *= 1.15) {
      if (!(dphi(a1) < 0)) {         // ≥ 0 o NaN → hay mínimo en [a0, a1]
        let lo = a0, hi = a1;
        for (let i = 0; i < 200 && hi - lo > 1e-15 * hi; i++) {
          const m = 0.5 * (lo + hi);
          if (dphi(m) < 0) lo = m; else hi = m;
        }
        alfa = 0.5 * (lo + hi);
        break;
      }
    }
    if (!Number.isFinite(alfa)) throw new Error("φ(α) no tiene mínimo a lo largo de la dirección (no acotada).");
    return { alfa, phi, dphi };
  }

  // ---- polinomios en α como arreglos de coeficientes [c0, c1, c2, ...]
  const pRecortar = (a) => { while (a.length > 1 && a[a.length - 1] === 0) a.pop(); return a; };
  const pSumar = (a, b, s = 1) =>
    pRecortar(Array.from({ length: Math.max(a.length, b.length) }, (_, i) => (a[i] || 0) + s * (b[i] || 0)));
  const pMult = (a, b) => {
    const r = new Array(a.length + b.length - 1).fill(0);
    a.forEach((ai, i) => b.forEach((bj, j) => (r[i + j] += ai * bj)));
    return pRecortar(r);
  };

  /** Coeficientes de φ(α) = f(x + α d) si f es polinómica; si no, null. */
  function coeficientesPhi(P, x, d) {
    const rec = (n) => {
      if (n.isParenthesisNode) return rec(n.content);
      if (n.isConstantNode) return typeof n.value === "number" ? [n.value] : null;
      if (n.isSymbolNode) {
        const i = P.vars.indexOf(n.name);
        if (i >= 0) return pRecortar([x[i], d[i]]);
        return typeof M[n.name] === "number" ? [M[n.name]] : null;      // pi, e
      }
      if (!n.isOperatorNode) return null;
      const a = n.args.map(rec);
      if (a.some((t) => !t)) return null;
      switch (n.fn) {
        case "unaryMinus": return a[0].map((c) => -c);
        case "unaryPlus": return a[0];
        case "add": return a.reduce((s, t) => pSumar(s, t));
        case "subtract": return pSumar(a[0], a[1], -1);
        case "multiply": return a.reduce(pMult);
        case "divide": return a[1].length === 1 ? a[0].map((c) => c / a[1][0]) : null;
        case "pow": {
          const k = a[1].length === 1 ? a[1][0] : NaN;
          if (!Number.isInteger(k) || k < 0 || k > 40) return null;
          let r = [1];
          for (let j = 0; j < k; j++) r = pMult(r, a[0]);
          return r;
        }
        default: return null;
      }
    };
    return rec(P.node);
  }

  function texNumero(v) {
    const s = String(Number(v.toPrecision(6)));
    const m = s.match(/^([\d.]+)e([+-]\d+)$/);
    return m ? `${m[1]}\\times 10^{${Number(m[2])}}` : s;
  }

  function texPolinomio(c, varTex = "\\alpha") {
    const escala = Math.max(...c.map(Math.abs)) || 1;
    const terminos = [];
    for (let k = c.length - 1; k >= 0; k--) {
      if (Math.abs(c[k]) < 1e-13 * escala) continue;
      const v = Math.abs(c[k]);
      const coef = k > 0 && Number(v.toPrecision(6)) === 1 ? "" : texNumero(v);
      const pot = k === 0 ? "" : k === 1 ? varTex : `${varTex}^{${k}}`;
      terminos.push([c[k] < 0 ? "-" : "+", coef + pot]);
    }
    if (!terminos.length) return "0";
    return terminos.map(([s, t], i) => (i === 0 ? (s === "-" ? "-" : "") : ` ${s} `) + t).join("");
  }

  /**
   * Texto LaTeX de φ(α) y φ'(α) para mostrar un paso. Si f es polinómica se da
   * φ expandida; si no, la composición f(x + α d) y φ' queda null.
   */
  function textoPhi(P, x, d) {
    const c = coeficientesPhi(P, x, d);
    if (c) {
      const dc = c.slice(1).map((ck, k) => (k + 1) * ck);
      return { phiTex: texPolinomio(c), dphiTex: texPolinomio(dc.length ? dc : [0]) };
    }
    const sust = P.node.transform((n) => {
      const i = n.isSymbolNode ? P.vars.indexOf(n.name) : -1;
      if (i < 0) return n;
      const xi = Number(x[i].toPrecision(6)), di = Number(d[i].toPrecision(6));
      return M.parse(xi === 0 ? `(${di} alpha)` : `(${xi} ${di < 0 ? "-" : "+"} ${Math.abs(di)} alpha)`);
    });
    return { phiTex: tex(sust), dphiTex: null };
  }

  // ------------------------------------------------------------- método de Cauchy
  function cauchy({ f, vars, x0, maxIter = 3, eps = 0 }) {
    const P = preparar(f, vars);
    let x = x0.slice();
    const pasos = [], tray = [x.slice()];
    let convergio = false;
    for (let k = 0; k < maxIter; k++) {
      const g = P.g(x), ng = norma(g);
      if (ng <= Math.max(eps, TOL_MAQ)) { convergio = true; break; }
      const d = g.map((t) => -t);
      const ls = pasoOptimo(P, x, d);
      const xn = x.map((xi, i) => xi + ls.alfa * d[i]);
      pasos.push({ k, x, fx: P.f(x), g, ng, d, ...ls, xn, fxn: P.f(xn) });
      x = xn;
      tray.push(x.slice());
    }
    const g = P.g(x), ng = norma(g);
    if (ng <= Math.max(eps, TOL_MAQ)) convergio = true;
    return { metodo: "cauchy", P, pasos, tray, x, fx: P.f(x), g, ng, eps, maxIter, convergio };
  }

  // -------------------------------------------------------------- método de Newton
  function autovalores(H) {
    try {
      const v = M.eigs(H).values;
      return (Array.isArray(v) ? v : v.toArray()).map(Number).sort((a, b) => a - b);
    } catch { return H.map(() => NaN); }
  }

  function newton({ f, vars, x0, maxIter = 3, eps = 0 }) {
    const P = preparar(f, vars);
    let x = x0.slice();
    const pasos = [], tray = [x.slice()];
    let convergio = false;
    for (let k = 0; k < maxIter; k++) {
      const g = P.g(x), ng = norma(g);
      if (ng <= Math.max(eps, TOL_MAQ)) { convergio = true; break; }
      const H = P.H(x);
      const eig = autovalores(H);
      const det = M.det(H);
      let d, singular = false;
      try {
        d = M.flatten(M.lusolve(H, g.map((t) => -t))).map(Number);
        if (!d.every(Number.isFinite)) throw 0;
      } catch {
        singular = true;
        d = M.flatten(M.multiply(M.pinv(H), g.map((t) => -t))).map(Number);
      }
      const xn = x.map((xi, i) => xi + d[i]);
      pasos.push({ k, x, fx: P.f(x), g, ng, H, det, eig, defPos: eig.every((e) => e > 0), d, singular, xn, fxn: P.f(xn) });
      x = xn;
      tray.push(x.slice());
    }
    const g = P.g(x), ng = norma(g);
    if (ng <= Math.max(eps, TOL_MAQ)) convergio = true;
    const eig = autovalores(P.H(x));
    return { metodo: "newton", P, pasos, tray, x, fx: P.f(x), g, ng, eps, maxIter, convergio, eig, defPos: eig.every((e) => e > 0) };
  }

  // ---------------------------------------------------- multiplicadores de Lagrange
  function rng(semilla) {                       // mulberry32: multi-inicio reproducible
    return () => {
      semilla |= 0; semilla = (semilla + 0x6d2b79f5) | 0;
      let t = Math.imul(semilla ^ (semilla >>> 15), 1 | semilla);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  /** Newton-Raphson amortiguado sobre F(z) = 0 desde z0. */
  function resolverSistema(F, J, z0) {
    let z = z0.slice(), Fz = F(z), nF = norma(Fz);
    for (let it = 0; it < 100 && Number.isFinite(nF); it++) {
      if (nF < 1e-13) return z;
      let dz;
      try { dz = M.flatten(M.lusolve(J(z), Fz.map((t) => -t))).map(Number); } catch { return null; }
      if (!dz.every(Number.isFinite)) return null;
      let t = 1, zn, nFn;
      for (let b = 0; b < 30; b++, t /= 2) {
        zn = z.map((zi, i) => zi + t * dz[i]);
        nFn = norma(F(zn));
        if (nFn < nF) break;
      }
      if (!(nFn < nF)) return nF < 1e-9 ? z : null;
      z = zn; Fz = F(z); nF = nFn;
    }
    return nF < 1e-9 ? z : null;
  }

  function lagrange({ f, g, vars, tipo = "min", dominio = "" }) {
    if (vars.length !== 2) throw new Error("Lagrange está implementado para 2 variables.");
    const P = preparar(f, vars);
    const G = preparar(g, vars);
    const incog = [...vars, "lambda"];
    const L = M.parse(`(${f}) - lambda * (${g})`);
    const eqs = incog.map((v) => M.derivative(L, v));
    const jac = eqs.map((e) => incog.map((v) => M.derivative(e, v)));
    const eqE = eqs.map(evaluador), jacE = jac.map((r) => r.map(evaluador));
    const F = (z) => eqE.map((e) => e(alcance(incog, z)));
    const J = (z) => jacE.map((r) => r.map((e) => e(alcance(incog, z))));
    const enDominio = dominio.trim()
      ? (() => { const c = M.compile(dominio); return (p) => !!c.evaluate(alcance(vars, p)); })()
      : () => true;

    // multi-inicio: x, y ∈ [-8, 8], λ ∈ [-8, 8] y además λ en escala amplia
    const r = rng(12345), sols = [];
    for (let i = 0; i < 300; i++) {
      const escalaL = i % 3 === 2 ? 200 : 8;
      const z0 = [16 * r() - 8, 16 * r() - 8, escalaL * (2 * r() - 1)];
      const z = resolverSistema(F, J, z0);
      if (!z || !enDominio(z.slice(0, 2))) continue;
      if (!sols.some((s) => s.every((si, j) => Math.abs(si - z[j]) < 1e-6 * (1 + Math.abs(si))))) sols.push(z);
    }
    sols.sort((a, b) => a[0] - b[0] || a[1] - b[1]);

    const HL = preparar(L.toString(), incog);    // Hessiana de L (se usa el bloque x, y)
    const puntos = sols.map(([px, py, lv]) => {
      const p = [px, py];
      const [gx, gy] = G.g(p);
      const v = [-gy, gx];                         // tangente a g = 0
      const H = HL.H([px, py, lv]);
      const q = v[0] * (H[0][0] * v[0] + H[0][1] * v[1]) + v[1] * (H[1][0] * v[0] + H[1][1] * v[1]);
      const clase = q > 1e-9 ? "mínimo local" : q < -1e-9 ? "máximo local" : "indeterminado";
      return { p, lambda: lv, fv: P.f(p), v, q, clase };
    });

    let optimos = [];
    if (puntos.length) {
      const minP = (arr) => arr.reduce((a, b) => (b.fv < a.fv ? b : a));
      const maxP = (arr) => arr.reduce((a, b) => (b.fv > a.fv ? b : a));
      if (tipo === "min") {
        const pool = puntos.filter((t) => t.clase.startsWith("mín"));
        optimos = [minP(pool.length ? pool : puntos)];
      } else if (tipo === "max") {
        const pool = puntos.filter((t) => t.clase.startsWith("máx"));
        optimos = [maxP(pool.length ? pool : puntos)];
      } else {
        optimos = [minP(puntos), maxP(puntos)];
      }
    }
    return {
      metodo: "lagrange", P, G, tipo, puntos, optimos,
      Ltex: tex(L),
      eqsTex: eqs.map(tex),
      incog,
      HLtex: [[0, 0], [0, 1], [1, 0], [1, 1]].map(([i, j]) => tex(M.derivative(M.derivative(L, vars[i]), vars[j]))),
    };
  }

  // ----------------------------------------------------------- geometría de gráficas
  function percentil(ordenado, p) {
    if (!ordenado.length) return NaN;
    const i = (p / 100) * (ordenado.length - 1), lo = Math.floor(i), hi = Math.ceil(i);
    return ordenado[lo] + (ordenado[hi] - ordenado[lo]) * (i - lo);
  }

  /** Límites automáticos (misma regla que la versión en Python). */
  function limites(puntos, conRestriccion) {
    const mn = [0, 1].map((j) => Math.min(...puntos.map((p) => p[j])));
    const mx = [0, 1].map((j) => Math.max(...puntos.map((p) => p[j])));
    let span = [0, 1].map((j) => Math.max(mx[j] - mn[j], 1));
    if (conRestriccion) {
      const absMax = [0, 1].map((j) => Math.max(...puntos.map((p) => Math.abs(p[j]))));
      span = span.map((s, j) => Math.max(s, 2, absMax[j]));
    }
    // se redondea hacia afuera a un paso "bonito" (1, 2, 2.5, 5 ×10^k) para ticks limpios
    return [0, 1].map((j) => {
      const lo = mn[j] - 0.6 * span[j], hi = mx[j] + 0.6 * span[j];
      const bruto = (hi - lo) / 8, e = 10 ** Math.floor(Math.log10(bruto));
      const paso = [1, 2, 2.5, 5, 10].map((k) => k * e).find((p) => p >= bruto);
      return [Math.floor(lo / paso) * paso, Math.ceil(hi / paso) * paso];
    });
  }

  /** Evalúa fn en una malla n×n. Z[i][j] ↔ (xs[j], ys[i]). */
  function malla(fn, xlim, ylim, n) {
    const xs = Array.from({ length: n }, (_, j) => xlim[0] + ((xlim[1] - xlim[0]) * j) / (n - 1));
    const ys = Array.from({ length: n }, (_, i) => ylim[0] + ((ylim[1] - ylim[0]) * i) / (n - 1));
    const Z = ys.map((y) => xs.map((x) => { const z = fn([x, y]); return Number.isFinite(z) ? z : NaN; }));
    return { xs, ys, Z };
  }

  /** Marching squares: curvas Z = nivel encadenadas como polilíneas [[x,y],...]. */
  function isolineas({ xs, ys, Z }, nivel) {
    const segs = [];
    const interp = (x0, y0, z0, x1, y1, z1) => {
      const t = (nivel - z0) / (z1 - z0);
      return [x0 + t * (x1 - x0), y0 + t * (y1 - y0)];
    };
    for (let i = 0; i < ys.length - 1; i++) {
      for (let j = 0; j < xs.length - 1; j++) {
        const c = [
          [xs[j], ys[i], Z[i][j]], [xs[j + 1], ys[i], Z[i][j + 1]],
          [xs[j + 1], ys[i + 1], Z[i + 1][j + 1]], [xs[j], ys[i + 1], Z[i + 1][j]],
        ];
        if (c.some((p) => Number.isNaN(p[2]))) continue;
        const pts = [];
        for (let e = 0; e < 4; e++) {
          const a = c[e], b = c[(e + 1) % 4];
          if ((a[2] < nivel) !== (b[2] < nivel)) {
            // interpolar siempre desde el vértice "menor" para que celdas vecinas coincidan
            const [p, q] = a[0] < b[0] || (a[0] === b[0] && a[1] < b[1]) ? [a, b] : [b, a];
            pts.push(interp(...p, ...q));
          }
        }
        if (pts.length === 2) segs.push(pts);
        else if (pts.length === 4) { segs.push([pts[0], pts[1]]); segs.push([pts[2], pts[3]]); }
      }
    }
    // encadenar segmentos que comparten extremos
    const clave = (p) => p[0].toPrecision(10) + "," + p[1].toPrecision(10);
    const adj = new Map();
    segs.forEach((s, idx) => s.forEach((p) => {
      const k = clave(p);
      if (!adj.has(k)) adj.set(k, []);
      adj.get(k).push(idx);
    }));
    const usado = new Uint8Array(segs.length), lineas = [];
    const extender = (linea, desde) => {
      for (;;) {
        const fin = linea[linea.length - 1];
        const sig = (adj.get(clave(fin)) || []).find((s) => !usado[s]);
        if (sig === undefined) return;
        usado[sig] = 1;
        const [a, b] = segs[sig];
        linea.push(clave(a) === clave(fin) ? b : a);
      }
    };
    segs.forEach((s, idx) => {
      if (usado[idx]) return;
      usado[idx] = 1;
      const linea = [s[0], s[1]];
      extender(linea);
      linea.reverse();
      extender(linea);
      lineas.push(linea);
    });
    return lineas;
  }

  return { M, tex, preparar, textoPhi, cauchy, newton, lagrange, percentil, limites, malla, isolineas, norma };
})(typeof math !== "undefined" ? math : require("mathjs"));

if (typeof module !== "undefined") module.exports = Solver;
