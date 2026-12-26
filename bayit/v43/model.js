// הבית כפי שיצא מרוויט: גופי בנייה (build), רכיבים (items), חדרים ופתחים. קואורדינטות בס"מ: x מזרח→מערב, y גובה, z דרום→צפון.
import * as THREE from 'three';
import { at } from './net.js';
import { normalise } from './plan.js';

const get = async (u, k) => { const r = await fetch(at(u)); if (!r.ok) throw new Error(u + ' ' + r.status); return r[k](); };
const pack = async u => { const s = atob((await get(u, 'json')).gz), a = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) a[i] = s.charCodeAt(i); return new Response(new Blob([a]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(); };
const [K0, B, I, bb, ib] = await Promise.all([get('plan.json', 'json'), get('build.json', 'json'), get('items.json', 'json'), pack('build-data.json'), pack('items-data.json')]);
// W,D: קצה התקרות (מרכז הדגם). OUT: פני הקירות מבחוץ. הכול שייך לבית ונמצא בתיק שלו, לא בקוד
// תיק בית מהסוג החדש (format 2) משלים לבד גבהים ומבטים. תיק ישן נשאר בדיוק כמו שהוא
const NEW = K0.format === 2, K = NEW ? normalise(K0, B) : K0; B.solids = B.solids.filter(s => !s.dem); // מה שמיועד להריסה לא שייך לבית הגמור
export const { W, D, OUT, TOP, PARAPET, GRADE, LOT, FLOORS, MODES, PHOTO } = K, LOT_POLY = K.LOT_POLY || null, HEIGHTS = NEW ? K.HEIGHTS : null;
export const labelsOnly = (B.labels || []).map(l => ({ ...l, only: true })); // שם מהתוכנית בלי חדר ברוויט: בלי שטח
export const rooms = B.rooms, openings = B.openings, items = I.items, colors = NEW ? { ...B.cols, ...I.cols } : I.cols;
export const hasFurn = items.some(i => !['win', 'door', 'swing', 'car', 'light', 'plant', 'lift', 'mez'].includes(i.k));
let pos = new Float32Array(bb);
/* הסביבה: אדמה, מדרכה, כביש ודשא מסביב למגרש. להמחשה בלבד, לא מרוויט */
{
  const [x0, z0, x1, z1] = LOT, F = 3000, g = GRADE, S = K.STREET, low = -2000, v = [], bot = Math.min(...B.solids.filter(s => s.k === 'earth').map(s => s.b[1])) + 1;
  if (!NEW) for (const s of B.solids) if (s.k === 'earth') { for (const [, o, n] of s.f) for (let i = o; i < o + n; i++) if (pos[i * 3 + 1] < bot) pos[i * 3 + 1] = low; if (s.b[1] < bot) s.b[1] = low; }
  const box = (a, b, c, d, y0, y1, mat, cap, k) => { const o = (pos.length + v.length) / 3, q = [[a, y0, b], [c, y0, b], [c, y0, d], [a, y0, d], [a, y1, b], [c, y1, b], [c, y1, d], [a, y1, d]]; for (const f of [[0, 1, 2, 3], [7, 6, 5, 4], [4, 5, 1, 0], [5, 6, 2, 1], [6, 7, 3, 2], [7, 4, 0, 3]]) for (const i of [0, 1, 2, 0, 2, 3]) v.push(...q[f[i]]); B.solids.push({ k, c: cap, f: [[mat, o, 36]], b: [a, y0, b, c, y1, d] }); };
  // בתיק חדש האדמה של המגרש נשארת כמו שהיא, ומתחתיה שכבה אחת עמוקה
  if (NEW) box(x0 - F, z0 - F, x1 + F, z1 + F, -6000, bot, 'soil', 'cap_soil', 'earth');
  // מגרש שאינו מלבן: ממלאים את מה שבינו לבין המלבן שסביבו
  if (LOT_POLY) {
    const V2 = L => L.map(p => new THREE.Vector2(p[0], p[1])), C = V2([[x0 - 5, z0 - 5], [x1 + 5, z0 - 5], [x1 + 5, z1 + 5], [x0 - 5, z1 + 5]]), H = V2(LOT_POLY); if (!THREE.ShapeUtils.isClockWise(H)) H.reverse(); const T = THREE.ShapeUtils.triangulateShape(C, [H]), mx = (x0 + x1) / 2, mz = (z0 + z1) / 2, In = H.map(p => new THREE.Vector2(p.x + Math.sign(mx - p.x) * 2, p.y + Math.sign(mz - p.y) * 2));
    const prism = (A, y0, y1, mat, cap, k) => { const o = (pos.length + v.length) / 3; let n = 0; const put = (i, y) => { v.push(A[i].x, y, A[i].y); n++; }; for (const [a, b, c] of T) { put(a, y1); put(c, y1); put(b, y1); put(a, y0); put(b, y0); put(c, y0); } for (const [s, m] of [[0, 4], [4, H.length]]) for (let i = 0; i < m; i++) { const a = s + i, b = s + (i + 1) % m; put(a, y0); put(a, y1); put(b, y1); put(a, y0); put(b, y1); put(b, y0); } B.solids.push({ k, c: cap, f: [[mat, o, n]], b: [x0 - 5, y0, z0 - 5, x1 + 5, y1, z1 + 5] }); };
    prism([...C, ...In], bot - 2, g, 'soil', 'cap_soil', 'earth'); /* האדמה נכנסת שני סנטימטרים מתחת למגרש, שלא יישאר סדק */ prism([...C, ...H], g, g + 6, 'ngrass', 'cap_topsoil', 'near');
  }
  // כבישים לפי מפת המדידה: צמודים לגדר, עם איים מגוננים. התיק כותב באיזה צד ובאיזה רוחב
  const RD = NEW && K.ROAD;
  if (RD) {
    const X0 = x0 - 3, X1 = x1 + 3, Z0 = z0 - 3, Z1 = z1 + 3, a = RD.x0 || 0, b = RD.x1 || 0, c = RD.z0 || 0, d = RD.z1 || 0;
    const put = (r, road) => { if (r[2] - r[0] < 1 || r[3] - r[1] < 1) return; box(...r, bot - 2, g, 'soil', 'cap_soil', 'earth'); box(...r, g, g + (road ? 1 : 6), road ? 'npave' : 'ngrass', road ? 'cap_metal' : 'cap_topsoil', 'near'); };
    const row = (u, w, all) => all ? put([X0 - F, u, X1 + F, w], 1) : [[X0 - F, X0 - a], [X0 - a, X0, 1], [X0, X1], [X1, X1 + b, 1], [X1 + b, X1 + F]].forEach(q => put([q[0], u, q[1], w], q[2]));
    put([X0 - a, Z0, X0, Z1], 1); put([X0 - F, Z0, X0 - a, Z1]); put([X1, Z0, X1 + b, Z1], 1); put([X1 + b, Z0, X1 + F, Z1]);
    d ? (row(Z1, Z1 + d, 1), put([X0 - F, Z1 + d, X1 + F, Z1 + F])) : row(Z1, Z1 + F); c ? (row(Z0 - c, Z0, 1), put([X0 - F, Z0 - F, X1 + F, Z0 - c])) : row(Z0 - F, Z0);
    const slab = (L, y0, y1, mat, cap) => { const A = L.map(p => new THREE.Vector2(p[0], p[1])); if (THREE.ShapeUtils.isClockWise(A)) A.reverse(); const o = (pos.length + v.length) / 3; let n = 0; const w = (p, y) => { v.push(p.x, y, p.y); n++; }; for (const t of THREE.ShapeUtils.triangulateShape(A, [])) { const [i, j, k] = t.map(q => A[q]); w(i, y1); w(k, y1); w(j, y1); w(i, y0); w(j, y0); w(k, y0); } A.forEach((p, i) => { const q = A[(i + 1) % A.length]; w(p, y0); w(p, y1); w(q, y1); w(p, y0); w(q, y1); w(q, y0); }); const xs = L.map(p => p[0]), zs = L.map(p => p[1]); B.solids.push({ k: 'near', c: cap, f: [[mat, o, n]], b: [Math.min(...xs), y0, Math.min(...zs), Math.max(...xs), y1, Math.max(...zs)] }); };
    for (const s of RD.isles || []) { slab(s.out, g, g + 13, 'nkerb', 'cap_conc'); slab(s.in, g + 2, g + 17, 'ngrass', 'cap_topsoil'); }
  }
  const q5 = LOT_POLY ? 3 : 0; const ring = (([x0, z0, x1, z1]) => ({ x0: [x0 - F, z0 - F, x0, z1 + F], x1: [x1, z0 - F, x1 + F, z1 + F], z0: [x0, z0 - F, x1, z0], z1: [x0, z1, x1, z1 + F] }))([x0 - q5, z0 - q5, x1 + q5, z1 + q5]);
  for (const [k, r] of RD ? [] : Object.entries(ring)) {
    box(...r, NEW ? bot - 2 : low, g, 'soil', 'cap_soil', 'earth'); if (k !== S) { box(...r, g, g + 6, 'ngrass', 'cap_topsoil', 'near'); continue; }
    const at = (a, b) => k === 'x1' ? [r[0] + a, r[1], r[0] + b, r[3]] : k === 'x0' ? [r[2] - b, r[1], r[2] - a, r[3]] : k === 'z1' ? [r[0] - F, r[1] + a, r[2] + F, r[1] + b] : [r[0] - F, r[3] - b, r[2] + F, r[3] - a];
    box(...at(0, 170), g, g + 8, 'nwalk', 'cap_screed', 'near'); box(...at(170, 185), g, g + 8, 'nkerb', 'cap_conc', 'near'); box(...at(185, 785), g, g + 1, 'nroad', 'cap_metal', 'near'); box(...at(785, F), g, g + 6, 'ngrass', 'cap_topsoil', 'near');
  }
  const P = new Float32Array(pos.length + v.length); P.set(pos); P.set(v, pos.length); pos = P;
  // עצים אצל השכנים: אותם עצים שכבר בגינה
  for (const [fam, x, z, t] of [['a_tree40s', -640, 150, 1], ['a_tree40s', -720, 1230, 2.4], ['a_tree40s', 420, -640, .6], ['a_tree40s', 1750, -700, 3], ['a_conf', 1080, -560, 1], ['a_tree40s', 700, 1980, 2], ['a_tree40s', 1900, 2060, .2], ['a_conf', -560, 720, 2]]) { const q = I.items.find(i => i.fam.startsWith(fam)); if (!q) continue; const c = Math.cos(t), s = Math.sin(t); I.items.push({ ...q, n: 'להמחשה', near: 1, m: [c, 0, s, s, 0, -c, 0, 1, 0, x, g + 5, z], bb: [x - 240, g, z - 240, x + 240, 430, z + 240] }); }
}
const base = pos, nBase = B.solids.length;
// חזיתות: ציר ההסתכלות. east ו-south מסתכלים מהצד ההפוך
export const ELEV = { west: 'x', east: 'x', north: 'z', south: 'z' }, axOf = m => m === 'long' ? 'z' : m === 'cross' ? 'x' : ELEV[m];
/* גופים שהמשתמש הוסיף: נכנסים לרשימת הגופים, ולכן גם הם נחתכים ומתמלאים */
export function setBoxes(list) {
  B.solids.length = nBase; const v = [];
  for (const b of list) {
    const c = Math.cos(b.r * Math.PI / 180), s = Math.sin(b.r * Math.PI / 180), q = [], o = (base.length + v.length) / 3; for (const y of [b.y, b.y + b.h]) for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const x = i * b.w / 2, z = j * b.d / 2; q.push([b.x + x * c + z * s, y, b.z - x * s + z * c]); }
    for (const f of [[0, 1, 2, 3], [7, 6, 5, 4], [4, 5, 1, 0], [5, 6, 2, 1], [6, 7, 3, 2], [7, 4, 0, 3]]) for (const k of [0, 1, 2, 0, 2, 3]) v.push(...q[f[k]]);
    b.s = { k: 'house', c: b.cap || 'cap_item', f: [[b.mat, o, 36]], b: [0, 1, 2].map(a => Math.min(...q.map(p => p[a]))).concat([0, 1, 2].map(a => Math.max(...q.map(p => p[a])))) }; B.solids.push(b.s);
  }
  pos = new Float32Array(base.length + v.length); pos.set(base); pos.set(v, base.length);
}

/* ---------- גופי הבנייה: רשת אחת לכל חומר ---------- */
/* משטחים שונים שנגמרים בדיוק באותו גובה (דשא, אדמה, ריצוף) הבהבו במשולשים. כאן נקבע סדר: אדמה למטה, ומשטח קטן מעל משטח גדול.
   ההפרש הוא עד תשעה מילימטרים ורק בציור. הנתונים, החתכים והמידות לא משתנים */
function lifts(solids) {
  const by = new Map(), out = new Map();
  solids.forEach((s, n) => { const T = new Map(); for (const [m, o, c] of s.f) for (let i = o; i < o + c; i += 3) {
    const a = i * 3, ax = pos[a], ay = pos[a + 1], az = pos[a + 2], ux = pos[a + 3] - ax, uy = pos[a + 4] - ay, uz = pos[a + 5] - az, vx = pos[a + 6] - ax, vy = pos[a + 7] - ay, vz = pos[a + 8] - az;
    if (Math.abs(uy) > 0.05 || Math.abs(vy) > 0.05) continue; const h = uz * vx - ux * vz; if (h <= 0) continue; const k = Math.round(ay * 5), t = T.get(k) || { n, m, a: 0, b: [1e9, 1e9, -1e9, -1e9], e: s.k === 'earth' }; t.a += h / 2;
    for (const j of [0, 3, 6]) { t.b[0] = Math.min(t.b[0], pos[a + j]); t.b[1] = Math.min(t.b[1], pos[a + j + 2]); t.b[2] = Math.max(t.b[2], pos[a + j]); t.b[3] = Math.max(t.b[3], pos[a + j + 2]); } T.set(k, t); }
    for (const [k, t] of T) (by.get(k) || by.set(k, []).get(k)).push(t); });
  for (const [k, L] of by) { L.sort((p, q) => q.e - p.e || q.a - p.a); for (const [i, t] of L.entries()) { t.r = 0; for (const q of L.slice(0, i)) if (q.m !== t.m && Math.min(q.b[2], t.b[2]) - Math.max(q.b[0], t.b[0]) > 1 && Math.min(q.b[3], t.b[3]) - Math.max(q.b[1], t.b[1]) > 1) t.r = Math.max(t.r, q.r + 1); if (t.r) out.set(t.n + '|' + k, Math.min(t.r, 6) * 0.15); } }
  return out;
}
export const SOLIDS = B.solids;
export function buildStruct(M, solids = B.solids) {
  const g = new THREE.Group(), by = {}, a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), up = NEW ? lifts(solids) : new Map();
  for (const [si, s] of solids.entries()) for (const [m, o, n] of s.f) (by[(s.k === 'earth' ? 'earth|' : s.k === 'near' ? 'near|' : s.k === 'rail' ? 'rail|' : 'house|') + m] ??= []).push([o, n, si]);
  for (const [k, L] of Object.entries(by)) {
    const n = L.reduce((q, l) => q + l[1], 0), P = new Float32Array(n * 3), N = new Float32Array(n * 3), U = new Float32Array(n * 2); let w = 0;
    for (const [o, c0, si] of L) for (let i = o; i < o + c0; i += 3) {
      a.fromArray(pos, i * 3); b.fromArray(pos, i * 3 + 3).sub(a); c.fromArray(pos, i * 3 + 6).sub(a); b.cross(c).normalize(); const x = Math.abs(b.x), y = Math.abs(b.y), z = Math.abs(b.z), ax = y >= x && y >= z ? 1 : x > z ? 0 : 2, dy = up.size && b.y > 0.99 ? up.get(si + '|' + Math.round(pos[i * 3 + 1] * 5)) || 0 : 0;
      for (let j = 0; j < 3; j++, w++) { const p = [pos[(i + j) * 3], pos[(i + j) * 3 + 1], pos[(i + j) * 3 + 2]]; P.set(dy ? [p[0], p[1] + dy, p[2]] : p, w * 3); N.set([b.x, b.y, b.z], w * 3); U.set(ax === 0 ? [p[2], p[1]] : ax === 1 ? [p[0], p[2]] : [p[0], p[1]], w * 2); }
    }
    const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.BufferAttribute(P, 3)); G.setAttribute('normal', new THREE.BufferAttribute(N, 3)); G.setAttribute('uv', new THREE.BufferAttribute(U, 2));
    const me = new THREE.Mesh(G, M[k.split('|')[1]] || M.plaster); me.receiveShadow = true; me.castShadow = !/^(earth|near)/.test(k); me.name = k; g.add(me);
  } return g;
}

/* ---------- אור המנורות בערב: רק על הקיר והקרקע שלידן. חתיכות של המשטחים עצמם, שמכפילות את הצבע שמתחת, ולכן כל חומר מואר בגוון שלו ---------- */
export const WASH = { w: [95, 175], g: 150 };
export function buildWash(M) {
  const L = items.filter(i => i.k === 'light' && /אור קיר|אור על עמוד|עמודון/.test(i.fam)).map(i => { const b = i.bb; return { t: /אור קיר/.test(i.fam) ? 'w' : /עמודון/.test(i.fam) ? 'b' : 'p', c: [0, 1, 2].map(a => (b[a] + b[a + 3]) / 2), y: b[1], n: [-i.m[3], -i.m[5]] }; }), out = { washw: [], washg: [] };
  const clip = (P, lo, hi) => { for (const [k, v, s] of [[3, lo[0], 1], [3, hi[0], -1], [4, lo[1], 1], [4, hi[1], -1]]) { const R = []; P.forEach((a, i) => { const b = P[(i + 1) % P.length], p = (a[k] - v) * s, q = (b[k] - v) * s; if (p >= 0) R.push(a); if (p >= 0 !== q >= 0) { const t = p / (p - q); R.push(a.map((x, j) => x + (b[j] - x) * t)); } }); P = R; if (P.length < 3) return []; } return P; };
  const put = (k, P, sx, sy, a) => { for (let i = 1; i + 1 < P.length; i++) for (const q of [P[0], P[i], P[i + 1]]) out[k].push(q[0], q[1], q[2], q[3] / sx / 2 + 0.5, q[4] / sy / 2 + 0.5, a); };
  if (L.length) for (const s of B.solids) for (const [m, o, n] of s.f) if (!/glass/.test(m)) for (let i = o; i < o + n; i += 3) {
    const T = [0, 1, 2].map(j => [pos[(i + j) * 3], pos[(i + j) * 3 + 1], pos[(i + j) * 3 + 2]]), [a, b, c] = T, u = b.map((v, k) => v - a[k]), v = c.map((q, k) => q - a[k]), N = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...N) || 1, nx = N[0] / l, ny = N[1] / l, nz = N[2] / l;
    for (const q of L) {
      if (q.t === 'w' && nx * q.n[0] + nz * q.n[1] > 0.95) { const d = (a[0] - q.c[0]) * q.n[0] + (a[2] - q.c[2]) * q.n[1]; if (d < -6 || d > 1) continue; const [w, h] = WASH.w; put('washw', clip(T.map(p => [...p, (p[0] - q.c[0]) * -q.n[1] + (p[2] - q.c[2]) * q.n[0], p[1] - q.c[1]]), [-w, -h], [w, h]), w, h, 1); }
      else if (ny > 0.9) { const dy = q.y - a[1], r = WASH.g, k = q.t === 'w' ? (dy > 120 && dy < 330 ? 0.22 : 0) : q.t === 'b' ? (Math.abs(dy) < 8 ? 1 : 0) : dy > -2 && dy < 3 ? 0.9 : dy > 130 && dy < 175 ? 0.4 : 0; if (!k) continue; const ox = q.t === 'w' ? q.c[0] + q.n[0] * 22 : q.c[0], oz = q.t === 'w' ? q.c[2] + q.n[1] * 22 : q.c[2]; put('washg', clip(T.map(p => [...p, p[0] - ox, p[2] - oz]), [-r, -r], [r, r]), r, r, k); }
    }
  }
  const g = new THREE.Group(); for (const [k, V] of Object.entries(out)) if (V.length) { const n = V.length / 6, P = new Float32Array(n * 3), U = new Float32Array(n * 2), C = new Float32Array(n * 3); for (let i = 0; i < n; i++) { P.set(V.slice(i * 6, i * 6 + 3), i * 3); U.set(V.slice(i * 6 + 3, i * 6 + 5), i * 2); C.fill(V[i * 6 + 5], i * 3, i * 3 + 3); } const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.BufferAttribute(P, 3)); G.setAttribute('uv', new THREE.BufferAttribute(U, 2)); G.setAttribute('color', new THREE.BufferAttribute(C, 3)); const me = new THREE.Mesh(G, M[k]); me.name = k; me.renderOrder = 3; g.add(me); }
  return g;
}

/* ---------- פני החתך: כל גוף נחתך במישור, והחתך מתמלא ---------- */
function loops(s, ax, c) {
  const i = (ax + 1) % 3, j = (ax + 2) % 3, nodes = [], grid = new Map(), node = (x, y) => { const gx = Math.floor(x * 5), gy = Math.floor(y * 5); for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (const n of grid.get((gx + a) + ',' + (gy + b)) || []) if (Math.abs(nodes[n].x - x) < 0.12 && Math.abs(nodes[n].y - y) < 0.12) return n; const n = nodes.push({ x, y, e: [] }) - 1, k = gx + ',' + gy; grid.has(k) ? grid.get(k).push(n) : grid.set(k, [n]); return n; };
  for (const [, o, n] of s.f) for (let t = o; t < o + n; t += 3) {
    const r = []; for (let k = 0; k < 3; k++) { const p = (t + k) * 3, q = (t + (k + 1) % 3) * 3, a = pos[p + ax] - c, b = pos[q + ax] - c; if (a < 0 !== b < 0) { const u = a / (a - b); r.push(pos[p + i] + (pos[q + i] - pos[p + i]) * u, pos[p + j] + (pos[q + j] - pos[p + j]) * u); } }
    if (r.length === 4) { const a = node(r[0], r[1]), b = node(r[2], r[3]); if (a !== b && !nodes[a].e.includes(b)) { nodes[a].e.push(b); nodes[b].e.push(a); } }
  }
  const out = []; for (let s0 = 0; s0 < nodes.length; s0++) while (nodes[s0].e.length) { const L = []; let k = s0, g = 0; do { L.push(new THREE.Vector2(nodes[k].x, nodes[k].y)); const n = nodes[k].e.pop(); if (n === undefined) break; nodes[n].e.splice(nodes[n].e.indexOf(k), 1); k = n; } while (k !== s0 && g++ < 5000); if (k === s0 && L.length > 2) out.push(L); }
  return out;
}
// חתך שנופל בדיוק על פני קיר זז מעט, כדי שהקיר ייראה שלם או מלא ולא חלול
const faces = [0, 1, 2].map(a => [...new Set(B.solids.flatMap(s => [s.b[a], s.b[a + 3]]))]);
export const safe = (a, p) => { for (let i = 0; i < 12 && faces[a].some(f => Math.abs(f - p) < 0.3); i++) p += 0.35; return p; };
const inside2 = (p, L) => { let r = false; for (let i = 0, j = L.length - 1; i < L.length; j = i++) if (L[i].y > p.y !== L[j].y > p.y && p.x < (L[j].x - L[i].x) * (p.y - L[i].y) / (L[j].y - L[i].y) + L[i].x) r = !r; return r; };
export function capsAt(ax, c, hi, buf) { // hi=1: הפן פונה לכיוון הגדל
  const i = (ax + 1) % 3, j = (ax + 2) % 3;
  for (const s of B.solids) {
    if (s.b[ax] >= c || s.b[ax + 3] <= c || s.k === 'rail') continue; const L = loops(s, ax, c).map(p => ({ p, a: Math.abs(THREE.ShapeUtils.area(p)) })).filter(l => l.a > 0.5).sort((a, b) => b.a - a.a);
    L.forEach((l, k) => { const m = l.p[0].clone().lerp(l.p[1], 0.5); l.up = L.slice(0, k).filter(q => inside2(m, q.p)); l.d = l.up.length; });
    for (const l of L) { if (l.d % 2) continue; const holes = L.filter(h => h.d === l.d + 1 && h.up.includes(l)).map(h => THREE.ShapeUtils.isClockWise(h.p) ? h.p : h.p.reverse()), P = THREE.ShapeUtils.isClockWise(l.p) ? l.p.reverse() : l.p, all = [P, ...holes].flat(), o = buf[s.c] ??= { p: [], n: [], u: [] };
      for (const t of THREE.ShapeUtils.triangulateShape(P, holes)) for (const q of hi ? t : [t[0], t[2], t[1]]) { const v = [0, 0, 0]; v[ax] = c + (hi ? 0.06 : -0.06); v[i] = all[q].x; v[j] = all[q].y; o.p.push(...v); o.n.push(ax === 0 ? (hi ? 1 : -1) : 0, ax === 1 ? (hi ? 1 : -1) : 0, ax === 2 ? (hi ? 1 : -1) : 0); o.u.push(...(ax === 0 ? [v[2], v[1]] : ax === 1 ? [v[0], v[2]] : [v[0], v[1]])); } }
  }
}

let limits = [];
export function place(i) { i.mat = new THREE.Matrix4().makeBasis(new THREE.Vector3(...i.m.slice(0, 3)), new THREE.Vector3(...i.m.slice(3, 6)), new THREE.Vector3(...i.m.slice(6, 9))).setPosition(...i.m.slice(9)).multiply(new THREE.Matrix4().makeScale(0.05, 0.05, 0.05)); }
export function boxOf(i) { const b = limits[i.p], v = new THREE.Vector3(), r = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]; for (let k = 0; k < 8; k++) v.set(b[k & 1 ? 3 : 0], b[k & 2 ? 4 : 1], b[k & 4 ? 5 : 2]).applyMatrix4(i.mat).toArray().forEach((q, j) => { r[j] = Math.min(r[j], q); r[j + 3] = Math.max(r[j + 3], q); }); return r; }
/* ---------- רכיבים: כל הרכיבים מאותו חומר מצוירים בפעולה אחת, ורק מה שבתוך המסך ---------- */
export function buildItems(M) {
  const g = new THREE.Group(), P = new Int16Array(ib, 0, I.nv * 4), N = new Int8Array(ib, I.nv * 8, I.nv * 4), X = new Uint32Array(ib, I.nv * 12, I.ni), per = I.protos.map(() => []); items.forEach(i => { place(i); per[i.p].push(i); }); g.userData.per = per;
  limits = I.protos.map(parts => { const b = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]; for (const [, , , vo, nv] of parts) for (let k = vo * 4; k < (vo + nv) * 4; k += 4) for (let j = 0; j < 3; j++) { b[j] = Math.min(b[j], P[k + j]); b[j + 3] = Math.max(b[j + 3], P[k + j]); } return b; });
  const by = {}; I.protos.forEach((parts, p) => { const L = per[p]; for (const [m, io, ni, vo, nv, fill] of parts) {
    const up = limits[p][5] - limits[p][2] > 3000 && /^c_(6e523c|b08c62|543624)$/.test(m); // בארון גבוה סיבי העץ עומדים
    const G = new THREE.BufferGeometry(), q = new Float32Array(nv * 3), u = new Float32Array(nv * 2), n = new Float32Array(nv * 3); for (let k = 0; k < nv; k++) { const a = (vo + k) * 4; for (let j = 0; j < 3; j++) { q[k * 3 + j] = P[a + j]; n[k * 3 + j] = N[a + j] / 127; } const [x, y, z] = [Math.abs(N[a]), Math.abs(N[a + 1]), Math.abs(N[a + 2])]; u[k * 2] = P[a + (x > y && x > z ? 1 : 0)] / 20; u[k * 2 + 1] = P[a + (z >= x && z >= y ? 1 : 2)] / 20; if (up && z < 60) [u[k * 2], u[k * 2 + 1]] = [u[k * 2 + 1], u[k * 2]]; }
    G.setAttribute('position', new THREE.BufferAttribute(q, 3)); G.setAttribute('normal', new THREE.BufferAttribute(n, 3)); G.setAttribute('uv', new THREE.BufferAttribute(u, 2)); if (m === 'plant') G.setAttribute('color', new THREE.BufferAttribute(leafTint(q, L[0]), 3)); G.setIndex(new THREE.BufferAttribute(X.slice(io, io + ni), 1));
    if (L.length) (by[m + (fill ? '|' : '')] ||= { m, fill, L: [], n: 0, v: 0, x: 0 }).L.push([G, L]); const q0 = by[m + (fill ? '|' : '')]; if (L.length) { q0.n += L.length; q0.v += nv; q0.x += ni; }
  } });
  for (const q of Object.values(by)) { const me = new THREE.BatchedMesh(q.n, q.v, q.x, M[q.m] || M.metal), at = []; me.sortObjects = false; me.frustumCulled = false; for (const [G, L] of q.L) { const id = me.addGeometry(G); for (const i of L) { const k = me.addInstance(id); me.setMatrixAt(k, i.mat); at.push([k, i]); } G.dispose(); } me.castShadow = q.m !== 'glass' && !q.fill; me.receiveShadow = true; me.userData.at = at; g.add(me); }
  return g;
}
// צבע לצמח: גזע חום, עלים בגוונים שונים
function leafTint(q, it) {
  const c = new Float32Array(q.length); let h = 0, x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (let i = 0; i < q.length; i += 3) { h = Math.max(h, q[i + 2]); if (q[i + 2] < 400) { x0 = Math.min(x0, q[i]); x1 = Math.max(x1, q[i]); y0 = Math.min(y0, q[i + 1]); y1 = Math.max(y1, q[i + 1]); } }
  const tall = /tree|palm/.test(it.fam), stem = /palm/.test(it.fam) ? 0.62 : 0.34, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
  for (let i = 0; i < q.length; i += 3) { const wood = tall && q[i + 2] < h * stem && Math.hypot(q[i] - cx, q[i + 1] - cy) < h * 0.09, n = Math.sin(q[i] * 12.99 + q[i + 1] * 78.23 + q[i + 2] * 37.7) * 43758.5, v = 0.75 + (n - Math.floor(n)) * 0.5; c.set(wood ? [0.36 * v, 0.27 * v, 0.19 * v] : [0.24 * v, 0.43 * v, 0.11 * v], i); }
  return c;
}
export function showItems(g, on) { const y = new Map(items.map(i => [i, !i.gone && !!on(i)])); for (const me of g.children) { let c = 0; me.boundingSphere = null; for (const [k, i] of me.userData.at) { const v = y.get(i); me.setVisibleAt(k, v); if (v) c++; } me.visible = c > 0; } }

/* ---------- מדידה: מקיר לקיר בתוך החדר ---------- */
export function spans(poly, k, at) { // k=0: לאורך x בגובה z=at; k=1: לאורך z ב-x=at
  const r = []; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const a = poly[i], b = poly[j]; if (a[1 - k] > at !== b[1 - k] > at) r.push(a[k] + (b[k] - a[k]) * (at - a[1 - k]) / (b[1 - k] - a[1 - k])); }
  r.sort((a, b) => a - b); const o = []; for (let i = 0; i + 1 < r.length; i += 2) o.push([r[i], r[i + 1]]); return o;
}

// גופי הבית שיורדים מתחת לקרקע ונוגעים במישור החיתוך: סביבם מצוירת האדמה
export function deep(R) {
  const out = []; for (const a of [0, 2]) for (const c of [R[a], R[a + 3]]) { if (Math.abs(c) > 1e5) continue; const o = a === 0 ? 2 : 0; // loops מחזיר לפי (ציר+1, ציר+2)
    for (const s of B.solids) { if (s.k === 'earth' || s.k === 'near' || s.b[1] > GRADE - 40 || s.b[a] >= c || s.b[a + 3] <= c) continue; for (const L of loops(s, a, c)) { const u = L.map(p => a === 0 ? p.x : p.y), w = L.map(p => a === 0 ? p.y : p.x), b = [0, Math.min(...u), 0, 0, Math.max(...u), 0]; b[a] = c - 5; b[a + 3] = c + 5; b[o] = Math.min(...w); b[o + 3] = Math.max(...w); if (b[1] < GRADE - 40 && b[4] - b[1] + b[o + 3] - b[o] > 30) out.push(b); } } }
  return out.sort((p, q) => p[1] - q[1]);
}
