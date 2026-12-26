// הליכה בתוך הבית: איפה מותר לעמוד, לאן אפשר להגיע ומאיפה הכי נעים להסתכל על כל חדר. הכול מהחדרים ומהפתחים של רוויט, בס"מ.
import { rooms, openings, items, FLOORS } from './model.js';
const C = 10, G = new Map();
const inside = (P, x, z) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const a = P[i], b = P[j]; if (a[1] > z !== b[1] > z && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
export function grid(f) { // רשת של 10 ס"מ לכל קומה: מספר החדר, 255 בפתח, 0 בקיר. לידה: איפה עומד ריהוט
  if (G.has(f)) return G.get(f); const L = rooms.map((r, i) => [r, i + 1]).filter(q => q[0].f === f && q[0].poly?.length > 2); if (!L.length) { G.set(f, null); return null; }
  const P = L.flatMap(q => q[0].poly), x0 = Math.min(...P.map(p => p[0])) - 60, z0 = Math.min(...P.map(p => p[1])) - 60, w = Math.ceil((Math.max(...P.map(p => p[0])) + 60 - x0) / C), h = Math.ceil((Math.max(...P.map(p => p[1])) + 60 - z0) / C), a = new Uint8Array(w * h), s = new Uint8Array(w * h), y = L[0][0].y;
  const each = (X0, Z0, X1, Z1, fn) => { for (let j = Math.max(0, Math.floor((Z0 - z0) / C)); j < Math.min(h, Math.ceil((Z1 - z0) / C)); j++) for (let i = Math.max(0, Math.floor((X0 - x0) / C)); i < Math.min(w, Math.ceil((X1 - x0) / C)); i++) fn(j * w + i, x0 + (i + 0.5) * C, z0 + (j + 0.5) * C); };
  for (const [r, n] of L) { const X = r.poly.map(p => p[0]), Z = r.poly.map(p => p[1]); each(Math.min(...X), Math.min(...Z), Math.max(...X), Math.max(...Z), (k, x, z) => { if (inside(r.poly, x, z)) a[k] = n; }); }
  for (const o of openings) if (o.f === f && (o.kind === 'door' || (o.s <= 15 && o.h >= 195))) { const q = o.alongX ? [o.a, o.w0 - 16, o.b, o.w1 + 16] : [o.w0 - 16, o.a, o.w1 + 16, o.b]; each(...q, k => { a[k] ||= 255; }); }
  for (const i of items) if ((i.k === 'furn' || i.k === 'san') && i.f === f) { const b = i.bb; if (b[4] - y > 38 && b[1] - y < 110) each(b[0], b[2], b[3], b[5], k => { s[k] = 1; }); }
  for (const i of items) if (i.inn && i.f === f) { const [u0, v0, u1, v1] = i.inn, r = L.find(q => inside(q[0].poly, (u0 + u1) / 2, (v0 + v1) / 2) && q[0].n === 'מעלית'); /* תא המעלית מחכה בקומה שבה עומדים: נכנסים מהדלת הפתוחה, ולא הולכים בפיר שמסביבו או דרך הקירות שלו */ if (r) { const X = r[0].poly.map(p => p[0]), Z = r[0].poly.map(p => p[1]); each(Math.min(...X) - 14, Math.min(...Z) - 14, Math.max(...X) + 14, Math.max(...Z) + 14, (k, x, z) => { if (x < u0 || x > u1 || z < v0 || z > v1) a[k] = 0; }); } each(...i.gate, k => { a[k] ||= 255; }); }
  const g = { x0, z0, w, h, a, s, y, at(x, z, S = a) { const i = Math.floor((x - x0) / C), j = Math.floor((z - z0) / C); return i < 0 || j < 0 || i >= w || j >= h ? 0 : S[j * w + i]; } }; G.set(f, g); return g;
}
// רחוק מכל חדר סגור ביותר מ-35 ס"מ: זה בחוץ. עובי מחיצה תמיד קטן מזה
export function outside(f, x, z) { const g = grid(f); if (!g) return true; for (let a = 0; a < 8; a++) for (const r of [0, 17, 34]) { const v = g.at(x + Math.cos(a * Math.PI / 4) * r, z + Math.sin(a * Math.PI / 4) * r); if (v && v !== 255 && !rooms[v - 1].out) return false; } return true; }
export const roomOf = (f, x, z) => { const v = grid(f)?.at(x, z); return v && v !== 255 ? rooms[v - 1] : null; };
// ישר לכיוון שנגעו בו, עד קיר, ריהוט או סוף הבית. מחזיר את הנקודה האחרונה שמותר לעמוד בה
export function march(f, x, z, X, Z, furn) {
  const g = grid(f), d = Math.hypot(X - x, Z - z), u = (X - x) / (d || 1), v = (Z - z) / (d || 1); let k = 0, stop = false; const start = furn && g.at(x, z, g.s); let left = !start;
  for (let q = 5; q <= d; q += 5) { const a = x + u * q, b = z + v * q; if (!g.at(a, b)) { stop = true; break; } const s = furn && g.at(a, b, g.s); if (!s) left = true; else if (left) { stop = true; break; } k = q; }
  if (stop && g.at(x + u * k, z + v * k) !== 255) k = Math.max(0, k - 28); return { x: x + u * k, z: z + v * k, d: k };
}
export function clear(f, x, z, r = 24) { const g = grid(f); for (let n = 0; n < 2; n++) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (!g.at(x + a * r, z + b * r) && g.at(x - a * 8, z - b * 8)) { x -= a * 8; z -= b * 8; } return { x, z }; }
// נקודת כניסה: המקום בחדר שממנו רואים הכי הרבה ממנו, ולאן מסתכלים
const POSE = new Map();
export function pose(r, furn) {
  const key = r.id + !!furn; if (POSE.has(key)) return POSE.get(key); const f = r.f, g = grid(f), id = rooms.indexOf(r) + 1, X = r.poly.map(p => p[0]), Z = r.poly.map(p => p[1]), b = [Math.min(...X), Math.min(...Z), Math.max(...X), Math.max(...Z)], step = Math.max(20, Math.sqrt((b[2] - b[0]) * (b[3] - b[1])) / 14); let best = null;
  for (const [gap, S] of [[38, furn], [25, false], [0, false]]) { for (let x = b[0] + step / 2; x < b[2]; x += step) for (let z = b[1] + step / 2; z < b[3]; z += step) {
    if (g.at(x, z) !== id || (S && g.at(x, z, g.s)) || [[1, 0], [-1, 0], [0, 1], [0, -1]].some(q => g.at(x + q[0] * gap, z + q[1] * gap) !== id)) continue; const D = [], F = [];
    for (let i = 0; i < 24; i++) { const a = i * Math.PI / 12, u = Math.sin(a) * 15, v = Math.cos(a) * 15; let n = 0; while (n < 60 && g.at(x + u * (n + 1), z + v * (n + 1)) === id) n++; D.push(Math.min(n * 15, 700)); let q = 0; while (q < 12 && q < n && !(S && g.at(x + u * (q + 1), z + v * (q + 1), g.s))) q++; F.push(q * 15); }
    for (let i = 0; i < 24; i++) { let s = D[i] * 1.2 + (F[i] - Math.min(180, D[i])) * 1.6; for (const [k, m] of [[1, 1], [2, 0.7]]) s += (D[(i + k) % 24] + D[(i + 24 - k) % 24]) * m; if (!best || s > best.s) best = { s, x, z, yaw: i * Math.PI / 12 }; }
  } if (best) break; }
  best ??= { x: (b[0] + b[2]) / 2, z: (b[1] + b[3]) / 2, yaw: 0 }; const p = { f, y: r.y, x: best.x, z: best.z, yaw: best.yaw, pitch: -0.1, room: r.id }; POSE.set(key, p); return p;
}
export const walkable = r => r.poly?.length > 2 && r.area > 1.4 && r.n !== 'חלל ללא שם' && r.n !== 'מעלית' && FLOORS[r.f].kind !== 'roof';
