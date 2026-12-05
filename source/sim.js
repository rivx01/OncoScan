// Demonstration data and the analysis that runs on it.
// The "measurements" are synthetic. The analysis (segmentation, normalisation, curve fit, statistics) is real code applied to them.
const DOSES = 5, FW = 400, FH = 300, UM = 2.5;                       // five doses + one control per cartridge; demo image size and scale (µm per pixel)
const HID = [{ ic: .35, h: 1.25, b: .06 }, { ic: 1.3, h: 1, b: .18 }, { ic: 45, h: .9, b: .3 }];   // hidden behaviour of the three demo drugs (µM)
const DEF = { sample: 'DEMO-PDO-001', tumor: 'Colorectal tumor organoids (demo)', passage: '4', operator: '', cart: 'six', control: 'Untreated control', reps: 3, tps: [0, 24, 48, 72],
  drugs: [{ n: 'Drug A', top: 10, f: 4 }, { n: 'Drug B', top: 10, f: 4 }, { n: 'Drug C', top: 10, f: 4 }], modes: { fl: true, abs: true, lum: true }, notes: '' };

function rng(key) { let h = 2166136261; for (const c of String(key)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return () => { h = h + 0x6D2B79F5 | 0; let t = Math.imul(h ^ h >>> 15, 1 | h); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const gs = r => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(6.283185 * r());
const mean = a => a.reduce((x, y) => x + y, 0) / a.length;
const sd = a => { if (a.length < 2) return 0; const m = mean(a); return Math.sqrt(a.reduce((x, y) => x + (y - m) ** 2, 0) / (a.length - 1)); };
const doseOf = (cfg, d, c) => c === 0 ? 0 : cfg.drugs[d].top / cfg.drugs[d].f ** (DOSES - c);      // c = 0 control, 1 lowest … 5 highest

function Run(cfg) {
  const R = { cfg }, fc = {}, sc = {}, mc = {}, T = cfg.tps, last = T.length - 1;
  const trueV = (d, c, t) => { const x = doseOf(cfg, d, c), p = HID[d]; return x ? 1 - (1 - p.b) * (x ** p.h / (x ** p.h + p.ic ** p.h)) * (1 - Math.exp(-t / 28)) / (1 - Math.exp(-72 / 28)) : 1; };
  // ---- raw optical readings of one chamber
  R.raw = (d, r, c, ti) => {
    const k = [d, r, c, ti].join(); if (mc[k]) return mc[k]; const g = rng('opt' + k), gc = rng('cart' + d + r + ti), t = T[ti], grow = 1 + .55 * t / 72, v = trueV(d, c, t) * grow * (1 + .045 * gs(g));
    const flb = 182 + 9 * gs(gc), i0 = 1000 + 14 * gs(gc), lub = 44 + 5 * gs(gc);
    return mc[k] = { fl: flb + 1480 * v * (1 + .03 * gs(g)), flb, i0, i: i0 * 10 ** -(.052 + .46 * v * (1 + .035 * gs(g))), ab: .052 + .003 * gs(gc), lum: ti === last ? lub + 5200 * v * (1 + .05 * gs(g)) : null, lub };
  };
  // ---- one synthetic field of view: organoids keep their identity over time
  R.field = (d, r, c, ti) => {
    const k = [d, r, c, ti].join(); if (fc[k]) return fc[k]; const p = rng('pos' + [d, r, c]), g = rng('cell' + k), v = trueV(d, c, T[ti]), hurt = 1 - v, orgs = [], slots = [0, 1, 2, 3, 4, 5].sort(() => p() - .5), n = 5 + (p() > .5);
    for (let i = 0; i < n; i++) {
      const sx = slots[i] % 3, sy = slots[i] / 3 | 0, sens = Math.min(1.3, Math.max(.35, 1 + .28 * gs(p))), h = Math.min(1, hurt * sens), r0 = 20 + 11 * p(), rad = r0 * Math.sqrt(1 + .5 * T[ti] / 72 * (1 - h) - .45 * h) * (1 + .012 * gs(g));
      const o = { id: i + 1, x: 66 + sx * 134 + (p() - .5) * 34, y: 76 + sy * 148 + (p() - .5) * 34, rad, ph: [p() * 6.28, p() * 6.28, p() * 6.28], am: [.05 + .05 * h, .035 + .09 * h, .02 + .09 * h], h, cells: [] };
      const m = Math.max(10, Math.round(rad * rad / 17)), live = Math.max(.03, .95 - h * .93);
      for (let j = 0; j < m; j++) { const q = Math.sqrt((j + .5) / m) * rad * .84, a = j * 2.39996 + i, L = g() < live; o.cells.push({ x: o.x + q * Math.cos(a) + (g() - .5) * 2, y: o.y + q * Math.sin(a) + (g() - .5) * 2, g: Math.max(0, (L ? .82 : .13) + .13 * gs(g)), r: Math.max(0, (L ? .1 : .78) + .13 * gs(g)), n: .7 + .2 * g() }); }
      orgs.push(o);
    }
    return fc[k] = orgs;
  };
  // classification rule: green share of the two fluorescence channels
  R.cells = (d, r, c, ti) => { let L = 0, D = 0; for (const o of R.field(d, r, c, ti)) for (const q of o.cells) q.g > q.r ? L++ : D++; return { L, D, f: L / (L + D) }; };
  R.image = (d, r, c, ti) => {
    const orgs = R.field(d, r, c, ti), g = rng('img' + [d, r, c, ti]), N = FW * FH, bf = new Float32Array(N), G = new Float32Array(N), Rd = new Float32Array(N), B = new Float32Array(N);
    const gx = 26 * (g() - .5) + 14, gy = 26 * (g() - .5) - 10;
    for (let y = 0, i = 0; y < FH; y++) for (let x = 0; x < FW; x++, i++) { const n = (g() + g() + g() - 1.5) * 9; bf[i] = 200 + gx * (x / FW - .5) * 2 + gy * (y / FH - .5) * 2 + n; G[i] = 11 + n * .5; Rd[i] = 9 + n * .4; B[i] = 10 + n * .4; }
    for (const o of orgs) {
      const R2 = Math.ceil(o.rad * 1.4);
      for (let y = Math.max(0, o.y - R2 | 0); y < Math.min(FH, o.y + R2); y++) for (let x = Math.max(0, o.x - R2 | 0); x < Math.min(FW, o.x + R2); x++) {
        const dx = x - o.x, dy = y - o.y, a = Math.atan2(dy, dx), b = o.rad * (1 + o.am[0] * Math.sin(2 * a + o.ph[0]) + o.am[1] * Math.sin(3 * a + o.ph[1]) + o.am[2] * Math.sin(5 * a + o.ph[2])), q = Math.hypot(dx, dy) / b, i = y * FW + x;
        if (q < 1) bf[i] -= 34 + 44 * Math.max(0, 1 - Math.abs(q - .93) / .1) + 26 * o.h + 9 * Math.sin(x * .9 + o.ph[0]) * Math.sin(y * .8 + o.ph[1]); else if (q < 1.1) bf[i] += 12 * (1.1 - q) / .1;
      }
      for (const u of o.cells) for (let y = Math.max(0, u.y - 6 | 0); y < Math.min(FH, u.y + 7); y++) for (let x = Math.max(0, u.x - 6 | 0); x < Math.min(FW, u.x + 7); x++) { const e = Math.exp(-((x - u.x) ** 2 + (y - u.y) ** 2) / 7), i = y * FW + x; G[i] += 165 * u.g * e; Rd[i] += 165 * u.r * e; B[i] += 150 * u.n * Math.exp(-((x - u.x) ** 2 + (y - u.y) ** 2) / 3); }
    }
    return { bf, G, R: Rd, B };
  };
  R.seg = (d, r, c, ti, im) => { const k = [d, r, c, ti].join(); return sc[k] || (sc[k] = segment(im || R.image(d, r, c, ti), FW, FH)); };

  // ---- background correction and normalisation
  R.corr = (s, d, r, c, ti) => { if (s === 'img') return R.cells(d, r, c, ti).f; const q = R.raw(d, r, c, ti); return s === 'fl' ? q.fl - q.flb : s === 'abs' ? -Math.log10(q.i / q.i0) - q.ab : q.lum === null ? null : q.lum - q.lub; };
  R.reps = [...Array(cfg.reps).keys()];
  R.norm = (s, d, ti) => { const ctl = mean(R.reps.map(r => R.corr(s, d, r, 0, ti))); return [0, 1, 2, 3, 4, 5].map(c => R.reps.map(r => R.corr(s, d, r, c, ti) / ctl)); };
  R.signals = () => [['fl', 'Fluorescence'], ['abs', 'Absorbance'], ['lum', 'Luminescence'], ['img', 'Image-based live fraction']].filter(([k]) => k === 'img' ? cfg.modes.fl : cfg.modes[k]);
  R.drug = (s, d, ti) => {
    const V = R.norm(s, d, ti), xs = [1, 2, 3, 4, 5].map(c => doseOf(cfg, d, c)), pts = []; xs.forEach((x, i) => V[i + 1].forEach(y => pts.push([x, y])));
    const fit = fit4(pts), lo = xs[0], hi = xs[4], m = V.map(mean), S = V.map(sd), ic = cross(fit, lo, hi); let why = '';
    if (T[ti] === 0) why = 'No drug exposure yet at 0 h'; else if (Math.min(...m.slice(1)) > .5) why = 'Response stays above 50% in the tested range'; else if (Math.max(...m.slice(1)) < .5) why = 'Response is already below 50% at the lowest concentration'; else if (fit.r2 < .9) why = 'Curve fit is too weak (R² below 0.90)'; else if (!ic) why = 'Curve does not cross 50% in the tested range';
    const perRep = why ? [] : R.reps.map(r => cross(fit4(xs.map((x, i) => [x, V[i + 1][r]])), lo, hi)).filter(Boolean);
    let auc = 0; const L = xs.map(Math.log10); for (let i = 0; i < 4; i++) auc += (m[i + 1] + m[i + 2]) / 2 * (L[i + 1] - L[i]); auc /= L[4] - L[0];
    const ps = [1, 2, 3, 4, 5].map(c => welch(V[c], V[0])), ord = ps.map((p, i) => [p, i]).sort((a, b) => a[0] - b[0]), adj = []; let mx = 0; ord.forEach(([p, i], k) => { mx = Math.max(mx, Math.min(1, p * (5 - k))); adj[i] = mx; });
    return { xs, V, m, S, fit, ic50: why ? null : ic, why, perRep, auc, p: adj };
  };
  // ---- quality checks; limits are demonstration values
  R.qc = (s, ti) => {
    const out = [];
    cfg.drugs.forEach((g, d) => { const V = R.norm(s, d, ti), cv = sd(V[0]) / mean(V[0]), w = Math.max(...V.slice(1).map(a => sd(a))); out.push([g.n + ': control variation (CV)', pct(cv, 1), cv <= .15, 'up to 15%']); out.push([g.n + ': largest replicate SD', w.toFixed(2), w <= .15, 'up to 0.15']); });
    if (s === 'fl' || s === 'lum') { const q = Math.min(...cfg.drugs.flatMap((_, d) => R.reps.map(r => { const a = R.raw(d, r, 0, ti); return s === 'fl' ? a.fl / a.flb : a.lum / a.lub; }))); out.push(['Lowest control signal to background', q.toFixed(1), q >= 3, 'at least 3']); }
    const t = R.env().map(e => e.temp), lo = Math.min(...t), hi = Math.max(...t); out.push(['Temperature range', lo.toFixed(1) + ' to ' + hi.toFixed(1) + ' °C', lo >= 36 && hi <= 38, '36 to 38 °C']); return out;
  };
  R.env = () => { const g = rng('env'), a = []; for (let h = 0; h <= T[last]; h += 2) { const dip = T.includes(h) && h ? .6 : 0; a.push({ h, temp: 37 + .07 * gs(g) - dip, ph: 7.4 - .0022 * h + .012 * gs(g), o2: 18.4 - .012 * h + .12 * gs(g) }); } return a; };
  // ---- organoid-level comparison with the same organoid at 0 h, from segmentation
  R.track = (d, c, ti) => R.reps.flatMap(r => { const a = R.seg(d, r, c, 0).objs, b = R.seg(d, r, c, ti).objs; return a.map(o => { const m = b.map(q => [Math.hypot(q.x - o.x, q.y - o.y), q]).sort((x, y) => x[0] - y[0])[0]; return m && m[0] < 24 ? { r, id: o.id, ratio: m[1].area / o.area, circ: m[1].circ } : null; }).filter(Boolean); });
  R.cls = o => o.circ < .86 ? 'Irregular' : o.ratio < .85 ? 'Shrunken' : 'Intact';
  return R;
}
const pct = (v, n = 0) => (100 * v).toFixed(n) + '%';

// bright-field segmentation: plane background, smoothing, Otsu threshold, hole filling, connected components
function segment(im, w, h) {
  const N = w * h, f = flatten(im.bf, w, h), hist = new Uint32Array(256); for (let i = 0; i < N; i++) hist[Math.max(0, Math.min(255, f[i] | 0))]++;
  let sum = 0, sB = 0, wB = 0, best = 0, th = 180; for (let i = 0; i < 256; i++) sum += i * hist[i];
  for (let i = 0; i < 256; i++) { wB += hist[i]; if (!wB) continue; const wF = N - wB; if (!wF) break; sB += i * hist[i]; const q = wB * wF * (sB / wB - (sum - sB) / wF) ** 2; if (q > best) { best = q; th = i; } }
  const M = new Uint8Array(N), st = new Int32Array(N); for (let i = 0; i < N; i++) M[i] = f[i] <= th ? 1 : 0;
  let sp = 0; const bg = i => { if (!M[i]) { M[i] = 2; st[sp++] = i; } }; for (let x = 0; x < w; x++) { bg(x); bg(N - w + x); } for (let y = 0; y < h; y++) { bg(y * w); bg(y * w + w - 1); }
  while (sp) { const i = st[--sp], x = i % w; if (x) bg(i - 1); if (x < w - 1) bg(i + 1); if (i >= w) bg(i - w); if (i < N - w) bg(i + w); }
  const lab = new Int32Array(N), objs = []; let id = 0;
  for (let s = 0; s < N; s++) {
    if (M[s] === 2 || lab[s]) continue; lab[s] = ++id; st[sp++] = s; let A = 0, X = 0, Y = 0, P = 0, gs_ = 0, rs = 0; const px = [];
    while (sp) { const i = st[--sp], x = i % w; A++; X += x; Y += i / w | 0; gs_ += im.G[i]; rs += im.R[i]; px.push(i); for (const [j, ok] of [[i - 1, x > 0], [i + 1, x < w - 1], [i - w, i >= w], [i + w, i < N - w]]) { if (!ok || M[j] === 2) P++; else if (!lab[j]) { lab[j] = id; st[sp++] = j; } } }
    if (A < 150) { for (const i of px) lab[i] = -1; continue; }
    const per = P * Math.PI / 4; objs.push({ lab: id, x: X / A, y: Y / A, area: A * UM * UM, diam: 2 * Math.sqrt(A / Math.PI) * UM, circ: Math.min(1, 4 * Math.PI * A / per ** 2), g: gs_ / A - 11, r: rs / A - 9 });
  }
  objs.sort((a, b) => (a.y > h / 2) - (b.y > h / 2) || a.x - b.x).forEach((o, i) => o.id = i + 1); return { lab, objs, th };
}
function flatten(a, w, h) { // remove the illumination gradient (plane through the bright pixels), then a 3 × 3 mean
  let A = [0, 0, 0], it = 0; const pts = []; for (let y = 4; y < h; y += 8) for (let x = 4; x < w; x += 8) pts.push([x / w - .5, y / h - .5, a[y * w + x]]);
  for (; it < 4; it++) { const u = it ? pts.filter(p => p[2] > A[0] + A[1] * p[0] + A[2] * p[1] - 14) : pts, n = u.length; let sx = 0, sy = 0, sz = 0, xx = 0, yy = 0, xy = 0, xz = 0, yz = 0; for (const [x, y, z] of u) { sx += x; sy += y; sz += z; xx += x * x; yy += y * y; xy += x * y; xz += x * z; yz += y * z; } const cxx = xx - sx * sx / n, cyy = yy - sy * sy / n, cxy = xy - sx * sy / n, cxz = xz - sx * sz / n, cyz = yz - sy * sz / n, D = cxx * cyy - cxy * cxy, b = (cxz * cyy - cyz * cxy) / D, c = (cyz * cxx - cxz * cxy) / D; A = [(sz - b * sx - c * sy) / n, b, c]; }
  const t = new Float32Array(w * h), o = new Float32Array(w * h); for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) t[i] = a[i] - (A[1] * (x / w - .5) + A[2] * (y / h - .5)) - A[0] + 200;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let s = 0, n = 0; for (let v = Math.max(0, y - 1); v <= Math.min(h - 1, y + 1); v++) for (let u = Math.max(0, x - 1); u <= Math.min(w - 1, x + 1); u++) { s += t[v * w + u]; n++; } o[y * w + x] = s / n; } return o;
}
// four-parameter logistic: grid over log10(EC50) and slope, upper and lower level by linear least squares at each grid point
function fit4(pts) {
  const X = pts.map(p => Math.log10(p[0])), Y = pts.map(p => p[1]), n = X.length, my = mean(Y), sst = Y.reduce((s, y) => s + (y - my) ** 2, 0); let b = null, c0 = (Math.min(...X) + Math.max(...X)) / 2, cw = (Math.max(...X) - Math.min(...X)) / 2 + 1, h0 = 1.8, hw = 1.5;
  for (let k = 0; k < 4; k++) {
    for (let i = -12; i <= 12; i++) for (let j = -8; j <= 8; j++) {
      const e = c0 + cw * i / 12, h = Math.max(.3, h0 + hw * j / 8), F = X.map(x => 1 / (1 + 10 ** (h * (x - e)))), mf = mean(F); let sxy = 0, sxx = 0; for (let q = 0; q < n; q++) { sxy += (F[q] - mf) * (Y[q] - my); sxx += (F[q] - mf) ** 2; } if (sxx < 1e-9) continue;
      let sl = sxy / sxx, lo = my - sl * mf, up = lo + sl; if (up > 1.15) { up = 1.15; } if (lo < 0) { lo = 0; } if (up < lo) up = lo; sl = up - lo;
      let s = 0; for (let q = 0; q < n; q++) s += (Y[q] - lo - sl * F[q]) ** 2; if (!b || s < b.s) b = { s, e, h, lo, up };
    } c0 = b.e; h0 = b.h; cw /= 5; hw /= 5;
  }
  b.r2 = sst > 0 ? 1 - b.s / sst : 0; b.f = x => b.lo + (b.up - b.lo) / (1 + 10 ** (b.h * (Math.log10(x) - b.e))); return b;
}
function cross(fit, lo, hi) { if (fit.f(lo) < .5 || fit.f(hi) > .5) return null; let a = Math.log10(lo), b = Math.log10(hi); for (let i = 0; i < 50; i++) { const m = (a + b) / 2; fit.f(10 ** m) > .5 ? a = m : b = m; } return 10 ** a; }
// Welch t-test, two-sided p from the incomplete beta function
function welch(a, b) {
  const va = sd(a) ** 2 / a.length, vb = sd(b) ** 2 / b.length, s = va + vb; if (!s) return 1; const t = (mean(a) - mean(b)) / Math.sqrt(s), v = s * s / (va * va / (a.length - 1) + vb * vb / (b.length - 1)); return ibeta(v / (v + t * t), v / 2, .5);
}
function lgam(x) { const c = [76.18009172947146, -86.50532032941677, 24.01409824083091, -1.231739572450155, .001208650973866179, -.000005395239384953]; let y = x, t = x + 5.5, s = 1.000000000190015; t -= (x + .5) * Math.log(t); for (const q of c) s += q / ++y; return -t + Math.log(2.5066282746310005 * s / x); }
function ibeta(x, a, b) {
  if (x <= 0) return 0; if (x >= 1) return 1; if (x > (a + 1) / (a + b + 2)) return 1 - ibeta(1 - x, b, a); const bt = Math.exp(lgam(a + b) - lgam(a) - lgam(b) + a * Math.log(x) + b * Math.log(1 - x));
  let c = 1, d = 1 / (1 - (a + b) * x / (a + 1)), h = d; for (let m = 1; m < 300; m++) { let q = m * (b - m) * x / ((a + 2 * m - 1) * (a + 2 * m)); d = 1 / (1 + q * d); c = 1 + q / c; h *= d * c; q = -(a + m) * (a + b + m) * x / ((a + 2 * m) * (a + 2 * m + 1)); d = 1 / (1 + q * d); c = 1 + q / c; const e = d * c; h *= e; if (Math.abs(e - 1) < 1e-10) break; } return bt * h / a;
}
