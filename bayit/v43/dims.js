// המידות: מה מודדים (build) ואיך זה מצויר (STYLES). כל מידה נמדדת מהקירות והתקרות שיצאו מרוויט, אף מספר לא מוקלד ביד.
import { OUT, TOP, PARAPET, GRADE, LOT, FLOORS, ELEV, LOT_POLY, HEIGHTS, labelsOnly, axOf, rooms, openings, items, spans } from './model.js';

const [X0, Z0, W, D] = OUT, INF = 1e6, MEAS = ['מיטה', 'מיטת יחיד', 'ספה', 'שולחן אוכל', 'שולחן קפה', 'אמבטיה', 'שולחן גינה'];
const measured = (i, S) => !i.gone && !(S.photo && (i.user || i.edit)) && (MEAS.includes(i.n) || i.k === 'box');
// גבהים וקומות: רק מנתוני הבית. קומה מתחת לאפס היא מרתף
const LV = FLOORS.filter(f => f.k !== 'roof').map(f => f.y).concat(FLOORS.find(f => f.k === 'roof')?.y ?? []), UP = LV.filter(y => y >= 0), uniq = L => [...new Set(L)].sort((a, b) => a - b), RF = FLOORS.find(f => f.k === 'roof') ?? FLOORS.at(-1), under = o => FLOORS[o.f].y < 0;
// בתיק בית חדש שרשרת הגבהים כתובה בתיק. בתיק ישן היא מחושבת מהקומות
const SEC = HEIGHTS?.section ?? uniq([...LV, PARAPET, TOP]), ELE = HEIGHTS?.elevation ?? uniq([...UP, PARAPET, TOP]), MARK = HEIGHTS?.marks ?? UP;
/* צלעות המגרש: מגרש ישר נמדד לפי המלבן שלו, מגרש אחר לפי כל צלע */
const slanted = LOT_POLY && !(LOT_POLY.length === 4 && LOT_POLY.every(p => [0, 1].every(a => Math.min(Math.abs(p[a] - LOT[a]), Math.abs(p[a] - LOT[a + 2])) < 1)));
const lotEdges = () => { const n = LOT_POLY.length, area = LOT_POLY.reduce((q, p, i) => { const b = LOT_POLY[(i + 1) % n]; return q + p[0] * b[1] - b[0] * p[1]; }, 0), s = area > 0 ? 1 : -1; return LOT_POLY.map((a, i) => { const b = LOT_POLY[(i + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return { a, b, l, n: [s * (b[1] - a[1]) / l, -s * (b[0] - a[0]) / l] }; }).filter(e => e.l > 40); };
/* פיר שיש בו מעלית נשאר גלוי בחתך: שם אחד בראש הפיר, רוחב אחד בתחתיתו, והמדרגות נמדדות משני הצדדים שלו */
const LIFTS = rooms.filter(r => r.n === 'מעלית').map(r => ({ r, i: items.find(i => i.lift === 'ps' && [0, 1].every(a => i.bb[a * 2] > r.r[a] - 3 && i.bb[a * 2 + 3] < r.r[a + 2] + 3)) })).filter(q => q.i), WALL = 15;
export const planOf = m => FLOORS.findIndex(f => f.k === m);

/* ---------- אילו מידות יש במצב הנוכחי ---------- */
// S = מצב הדף, view = כיוון המצלמה. מחזיר {dims, labels, levels}
export function build(S, view) {
  const seen = new Set(), dims = [], labels = [], levels = [], frames = [], keep = [], G = S.groups, one = S.room && rooms.find(r => r.id === S.room), pf = planOf(S.mode);
  const add = (a, b, off, g, pr) => { if (G[g] || (one && g === 'rooms')) dims.push({ a, b, off, g, pr, v: Math.round(Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])) }); };
  const label = (r, p, box, tight) => { if (S.names && !seen.has(r) && r.n !== 'חלל ללא שם') labels.push({ r, p, box, tight }); seen.add(r); };
  const top = Math.abs(view.y) > 0.97, side = { s: top || view.z > 0.2, n: top || view.z < -0.2, e: top || view.x > 0.2, w: top || view.x < -0.2 }, has = r => !one || one === r;

  if (pf >= 0 && S.mode !== 'roof') {
    const F = FLOORS[pf], Y = F.y + S.pos, [x0, z0, x1, z1] = F.box;
    if (!one) {
      const put = (on, al, at, lo, hi, dir) => { if (!on) return; const P = u => al ? [u, Y, at] : [at, Y, u], O = k => al ? [0, 0, dir * k] : [dir * k, 0, 0], ps = [lo, hi]; add(P(lo), P(hi), O(150), 'outer', 0); for (const o of openings) if (o.f === pf && o.alongX === al && (Math.abs(o.w0 - at) < 6 || Math.abs(o.w1 - at) < 6)) ps.push(o.a, o.b); if (ps.length < 3) return; ps.sort((a, b) => a - b); for (let i = 1; i < ps.length; i++) add(P(ps[i - 1]), P(ps[i]), O(75), 'openings', 3); };
      put(side.s, true, z1, x0, x1, 1); put(side.n, true, z0, x0, x1, -1); put(side.e, false, x1, z0, z1, 1); put(side.w, false, x0, z0, z1, -1);
    }
    if (!one || one.n !== 'מעלית') for (const q of LIFTS) if (q.r.f === pf) { const [a, b, c, d] = q.r.r; keep.push([[a, Y, b], [c, Y, b], [c, Y, d], [a, Y, d]]); }
    for (const r of rooms) if (r.f === pf && has(r)) {
      const [a0, b0, a1, b1] = r.r, big = r.d > 230 && r.w > 200, y = r.out ? r.y : Y, zz = b0 + Math.min(big ? 46 : 26, r.d * 0.3), xx = a0 + Math.min(big ? 42 : 24, r.w * 0.3), cx = (a0 + a1) / 2, cz = (b0 + b1) / 2;
      label(r, [cx + (big ? 14 : 0), y, cz + (big ? 14 : 8)], [[a0, b0], [a1, b0], [a1, b1], [a0, b1]].map(q => [q[0], y, q[1]]), !one && LIFTS.some(q => q.r === r));
      const h = spans(r.poly, 0, zz).find(s => s[0] < cx && s[1] > cx), v = spans(r.poly, 1, xx).find(s => s[0] < cz && s[1] > cz); if (r.n === 'חלל ללא שם' && !one) continue; if (h) add([h[0], y, zz], [h[1], y, zz], [0, 0, 0], 'rooms', 1); if (v) add([xx, y, v[0]], [xx, y, v[1]], [0, 0, 0], 'rooms', 1);
    }
    if (!one) for (const l of labelsOnly) if (l.f === pf) label(l, [l.x, Y, l.z], [[-140, -80], [140, -80], [140, 80], [-140, 80]].map(q => [l.x + q[0], Y, l.z + q[1]]));
    for (const o of openings) { if (o.f !== pf || (o.kind === 'win' && !one)) continue; const m = (o.w0 + o.w1) / 2; if (one && !touches(one, o)) continue; o.alongX ? add([o.a, Y, m], [o.b, Y, m], [0, 0, 0], 'openings', 4) : add([m, Y, o.a], [m, Y, o.b], [0, 0, 0], 'openings', 4); }
    for (const i of items) if (measured(i, S) && i.f === pf && (!one || inside(one, i))) { const b = i.bb, y = Math.min(b[4], Y); add([b[0], y, b[5]], [b[3], y, b[5]], [0, 0, 12], 'furn', 5); add([b[3], y, b[2]], [b[3], y, b[5]], [12, 0, 0], 'furn', 6); }
  }
  if (S.mode === 'roof') { const [x0, z0, x1, z1] = RF.box, y = PARAPET; if (side.s) add([x0, y, z1], [x1, y, z1], [0, 0, 120], 'outer', 0); if (side.n) add([x0, y, z0], [x1, y, z0], [0, 0, -120], 'outer', 0); if (side.e) add([x1, y, z0], [x1, y, z1], [120, 0, 0], 'outer', 0); if (side.w) add([x0, y, z0], [x0, y, z1], [-120, 0, 0], 'outer', 0); }

  const cut = (ax, pos, s, lo, hi, main) => { // ax='z' חתך לאורך, ax='x' חתך לרוחב; s=1 כשמסירים את הצד הגדול
    const k = ax === 'z' ? 0 : 1, len = k ? D : W, st = k ? Z0 : X0, P = (u, y, q = pos) => ax === 'z' ? [u, y, q] : [q, y, u], vis = [];
    const cutsLift = LIFTS.filter(q => pos > q.r.r[k ? 0 : 1] && pos < q.r.r[k ? 2 : 3]), ends = q => [q.r.r[k ? 1 : 0], q.r.r[k ? 3 : 2]];
    const beside = (r, a, b) => { const q = cutsLift.find(q => q.r !== r && q.r.f === r.f && ends(q)[0] > a && ends(q)[1] < b); return q ? [[a, ends(q)[0] - WALL], [ends(q)[1] + WALL, b]] : [[a, b]]; };
    for (const q of cutsLift) if (!cutsLift.some(o => o.i === q.i && o.r.f > q.r.f)) { const [a, b] = ends(q); if (b > lo + 40 && a < hi - 40) keep.push([P(a, q.i.bb[1]), P(b, q.i.bb[1]), P(b, q.i.bb[4]), P(a, q.i.bb[4])]); }
    for (const r of rooms) if (has(r)) for (const s0 of spans(r.poly, k, pos)) for (const [a, b] of beside(r, ...s0)) if (b > lo + 40 && a < hi - 40) vis.push({ r, a: Math.max(a, lo), b: Math.min(b, hi), full: a >= lo - 1 && b <= hi + 1 });
    const wide = new Map(); for (const v of vis) if (!wide.has(v.r) || v.b - v.a > wide.get(v.r).b - wide.get(v.r).a) wide.set(v.r, v);
    const tall = FLOORS.map((_, f) => vis.filter(v => v.r.f === f && !v.r.out && !['מדרגות', 'מעלית'].includes(v.r.n)).sort((a, b) => (b.b - b.a) - (a.b - a.a))[0]);
    for (const v of vis) {
      const { r } = v, y = r.y, h = r.c - r.y, lift = !one && cutsLift.find(q => q.r === r); if (lift) { if (!cutsLift.some(q => q.i === lift.i && q.r.f > r.f)) { const u = lift.i.bb[1] + 95; label(r, P((v.a + v.b) / 2, y + h - 18), [P(v.a, y), P(v.b, y), P(v.b, y + h), P(v.a, y + h)]); if (v.full) add(P(v.a, u), P(v.b, u), [0, 0, 0], 'rooms', 1); } continue; } if (r.out) { if (v.full) add(P(v.a, y), P(v.b, y), [0, 26, 0], 'rooms', 1); label(r, P((v.a + v.b) / 2, y + 95), [P(v.a, y), P(v.b, y), P(v.b, y + 200), P(v.a, y + 200)]); continue; }
      if (v.full && v.b - v.a > 60) add(P(v.a, y + h - 38), P(v.b, y + h - 38), [0, 0, 0], 'rooms', 1);
      const again = seen.has(r); if (v === wide.get(r)) label(r, P((v.a + v.b) / 2, y + h - 95), [P(v.a, y), P(v.b, y), P(v.b, y + h), P(v.a, y + h)]); if (one ? v === wide.get(r) : v === tall[r.f]) add(P(v.b - 22, y), P(v.b - 22, y + h), [0, 0, 0], 'heights', 2);
      for (const o of openings) if (o.f === r.f && o.alongX === (ax === 'z') && o.a >= v.a - 1 && o.b <= v.b + 1) { const far = spans(r.poly, 1 - k, (o.a + o.b) / 2).find(q => q[0] < pos && q[1] > pos); if (!far || Math.abs(s > 0 ? o.w1 - far[0] : o.w0 - far[1]) > 4) continue; const q = s > 0 ? far[0] : far[1], c = o.a + 12, oy = o.y; add(P(o.a, oy + o.h, q), P(o.b, oy + o.h, q), [0, -14, 0], 'openings', 3); add(P(c, oy + o.s, q), P(c, oy + o.h, q), [0, 0, 0], 'openings', 4); if (o.s) add(P(c, oy, q), P(c, oy + o.s, q), [0, 0, 0], 'openings', 4); }
      for (const i of items) if (measured(i, S) && i.f === r.f && inside(r, i)) { const b = i.bb, a0 = b[k ? 2 : 0], a1 = b[k ? 5 : 3], c0 = b[k ? 0 : 2], c1 = b[k ? 3 : 5]; if ((s > 0 ? (c0 + c1) / 2 > pos + 5 : (c0 + c1) / 2 < pos - 5) || a0 < lo || a1 > hi) continue; const q = s > 0 ? Math.min(pos, c1) : Math.max(pos, c0); add(P(a0, b[4], q), P(a1, b[4], q), [0, 9, 0], 'furn', 5); add(P(a0, b[1], q), P(a0, b[4], q), ax === 'z' ? [-9, 0, 0] : [0, 0, -9], 'furn', 6); }
    }
    if (one || !main) return;
    if (lo < 0 && hi > len) add(P(st, TOP), P(len, TOP), [0, 60, 0], 'outer', 0);
    const e = lo < 0 ? st : len, d = lo < 0 ? -1 : 1, O = q => ax === 'z' ? [d * q, 0, 0] : [0, 0, d * q], ys = el ? ELE : SEC;
    for (let i = 1; i < ys.length; i++) add(P(e, ys[i - 1]), P(e, ys[i]), O(95), 'heights', 1); add(P(e, 0), P(e, TOP), O(190), 'outer', 0);
    if (G.heights && lo < 0) for (const y of el ? MARK : LV) levels.push({ p: P(len + (S.straight ? 170 : 110), y), h: P(len, y), y });
  };
  const s = S.flip ? -1 : 1, ax = axOf(S.mode), el = !!ELEV[S.mode]; if (ax) cut(ax, S.pos, s, -INF, INF, true);
  if (el && !one) { // חזית: רוחב המגרש, ורק פתחים שאין לפניהם חדר
    const k = ax === 'z' ? 0 : 1, P = (u, y, q) => ax === 'z' ? [u, y, q] : [q, y, u]; const wide = slanted ? spans(LOT_POLY, k, S.pos) : [], ends = wide.length ? [wide[0][0], wide.at(-1)[1]] : [LOT[k], LOT[k + 2]]; add(P(ends[0], GRADE, S.pos), P(ends[1], GRADE, S.pos), [0, -75, 0], 'outer', 0);
    for (const o of openings) {
      if (under(o) || o.alongX !== (ax === 'z')) continue; const f = s > 0 ? o.w1 : o.w0, mid = (o.a + o.b) / 2; if (s > 0 ? f > S.pos : f < S.pos) continue; if (rooms.some(r => r.f === o.f && !r.out && spans(r.poly, 1 - k, mid).some(q => s > 0 ? q[1] > f + 5 : q[0] < f - 5))) continue;
      if (!o.s) frames.push([P(o.a, o.y, f), P(o.a, o.y + o.h, f), P(o.b, o.y + o.h, f), P(o.b, o.y, f)]); // דלת בצבע הקיר לא נראית בלי קו מתאר
      add(P(o.a, o.y + o.h, f), P(o.b, o.y + o.h, f), [0, 14, 0], 'openings', 3); add(P(o.a, o.y + o.s, f), P(o.a, o.y + o.h, f), P(-14, 0, 0), 'openings', 4); if (o.s) add(P(o.a, o.y, f), P(o.a, o.y + o.s, f), P(-14, 0, 0), 'openings', 5);
    }
  }
  if (S.mode === 'corner') { cut('z', S.pos2, 1, S.pos, INF, true); cut('x', S.pos, 1, S.pos2, INF, false); if (!one) { add([X0, TOP, Z0], [RF.box[2], TOP, Z0], [0, 40, -40], 'outer', 0); add([X0, TOP, Z0], [X0, TOP, D], [-60, 30, 0], 'outer', 0); } }
  if (S.mode === 'whole') {
    const g = GRADE, x = side.e ? W : X0, sx = side.e ? 1 : -1, z = side.s ? D : Z0, sz = side.s ? 1 : -1;
    if (side.s || side.n) { add([X0, g, z], [W, g, z], [0, 0, sz * 120], 'outer', 0); const q = side.s ? LOT[3] : LOT[1]; if (!slanted) add([LOT[0], g, q], [LOT[2], g, q], [0, 0, sz * 70], 'outer', 0); }
    if (side.e || side.w) { add([x, g, Z0], [x, g, D], [sx * 110, 0, 0], 'outer', 0); const q = side.e ? LOT[2] : LOT[0]; if (!slanted) add([q, g, LOT[1]], [q, g, LOT[3]], [sx * 70, 0, 0], 'outer', 0); }
    if (slanted) for (const e of lotEdges()) if (top || e.n[0] * view.x + e.n[1] * view.z > 0.2) add([e.a[0], g, e.a[1]], [e.b[0], g, e.b[1]], [e.n[0] * 70, 0, e.n[1] * 70], 'outer', 0);
    const hx = side.e ? X0 : W, hz = side.s ? D : Z0, hs = side.e ? -1 : 1; add([hx, 0, hz], [hx, TOP, hz], [hs * 430, 0, 0], 'outer', 0); for (const [a, b] of ELE.map((y, i, q) => [y, q[i + 1]]).slice(0, -1)) add([hx, a, hz], [hx, b, hz], [hs * 70, 0, 0], 'heights', 1);
    for (const o of openings) { if (under(o)) continue; const q = o.alongX ? D : W, bx = FLOORS[o.f].box, own = (v, lim, all) => HEIGHTS && Math.abs(lim - all) > 6 && Math.abs(v - lim) < 17, lowSide = Math.abs(o.w0) < 6 || own(o.w0, bx[o.alongX ? 1 : 0], o.alongX ? Z0 : X0), hiSide = Math.abs(o.w1 - q) < 6 || own(o.w1, bx[o.alongX ? 3 : 2], q) || (!o.alongX && Math.abs(o.w1 - FLOORS[o.f].box[2]) < 6); if (!(o.alongX ? (lowSide && side.n) || (hiSide && side.s) : (lowSide && side.w) || (hiSide && side.e))) continue; const f = lowSide ? o.w0 : o.w1, P = (u, y) => o.alongX ? [u, y, f] : [f, y, u]; add(P(o.a, o.y + o.h), P(o.b, o.y + o.h), [0, -16, 0], 'openings', 3); add(P(o.a + 14, o.y + o.s), P(o.a + 14, o.y + o.h), [0, 0, 0], 'openings', 4); }
  }
  for (const [g, L] of [['free', S.free], ['near', S.near]]) for (const m of L || []) dims.push({ id: m.id, a: m.a, b: m.b, off: [0, 0, 0], g, pr: -1, v: Math.round(Math.hypot(m.a[0] - m.b[0], m.a[1] - m.b[1], m.a[2] - m.b[2])) });
  return { dims, labels, levels, notes: S.notes || [], frames, keep };
}
const inside = (r, i) => { const x = (i.bb[0] + i.bb[3]) / 2, z = (i.bb[2] + i.bb[5]) / 2; return spans(r.poly, 0, z).some(s => x > s[0] && x < s[1]); };
const touches = (r, o) => { const m = (o.a + o.b) / 2, k = o.alongX ? 1 : 0; return o.f === r.f && spans(r.poly, k, m).some(s => Math.abs(s[0] - o.w1) < 4 || Math.abs(s[1] - o.w0) < 4); };

/* ---------- עיצוב: כל סגנון הוא צירוף של קו, סימון בקצה וטקסט, ואפשר להחליף כל חלק בנפרד ---------- */
let WK = 1, EK = 1; // עובי הקו וגודל הסימון בקצוות
const L = (a, b, w = 1, x = '') => `<line x1="${a[0].toFixed(1)}" y1="${a[1].toFixed(1)}" x2="${b[0].toFixed(1)}" y2="${b[1].toFixed(1)}" stroke-width="${(w * WK).toFixed(2)}" ${x}/>`;
const mv = (p, u, k, n = [0, 0], j = 0) => [p[0] + u[0] * k + n[0] * j, p[1] + u[1] * k + n[1] * j];
const poly = (pts, x) => `<polygon points="${pts.map(p => p.map(v => v.toFixed(1)).join()).join(' ')}" ${x}/>`;
const FILL = 'fill="currentColor" stroke="none"', wob = o => i => Math.sin(o.v * 12.9 + i * 78.2) * 2.4;
// קטעי הקו שנשארים אחרי שמורידים את המקום של המספר ושל שמות החדרים: קו לא עובר דרך טקסט
const segs = o => { const X = [...(o.cuts || [])]; if (o.tw > 0) { const g = o.tw / 2 + 5, c = o.t * o.len; X.push([c - g, c + g]); } if (!X.length) return [[o.p, o.q]]; X.sort((a, b) => a[0] - b[0]); const r = []; let k = 0; for (const [a, b] of [...X, [o.len, o.len]]) { if (a - k > 2) r.push([mv(o.p, o.u, k), mv(o.p, o.u, Math.min(a, o.len))]); k = Math.max(k, b); } return r; };
// איפה קו חוצה מלבן ישר [x0,y0,x1,y1]: מרחקים לאורך הקו, או כלום
const cross = (p, u, len, [x0, y0, x1, y1]) => { let a = 0, b = len; for (const [s, v, lo, hi] of [[p[0], u[0], x0, x1], [p[1], u[1], y0, y1]]) { if (Math.abs(v) < 1e-6) { if (s < lo || s > hi) return null; continue; } const m = (lo - s) / v, n = (hi - s) / v; a = Math.max(a, Math.min(m, n)); b = Math.min(b, Math.max(m, n)); } return b > a ? [a, b] : null; };
export const LINES = {
  solid: { n: 'רציף', d: (o, w) => segs(o).map(s => L(...s, w)).join('') },
  double: { n: 'כפול', d: (o, w) => segs(o).map(([a, b]) => [1.5, -1.5].map(k => L(mv(a, o.n, k), mv(b, o.n, k), w * 0.7)).join('')).join('') },
  dash: { n: 'מקווקו', d: (o, w) => segs(o).map(s => L(...s, w, 'stroke-dasharray="7 5"')).join('') },
  dot: { n: 'נקודות', d: (o, w) => segs(o).map(s => L(...s, w * 1.7, 'stroke-dasharray="0.1 5"')).join('') },
  hand: { n: 'ביד', d: (o, w) => { const r = wob(o), f = (k, j) => `<path d="M${mv(o.p, o.u, -r(j + 2))} C${mv(mv(o.p, o.u, o.len * 0.35), o.n, r(j))} ${mv(mv(o.p, o.u, o.len * 0.7), o.n, r(j + 1))} ${mv(o.q, o.u, r(j + 3))}" fill="none" stroke-width="${k * WK}"/>`; return f(1.6 * w, 1) + f(0.8 * w, 6); } },
  tape: { n: 'סרט מדידה', d(o) { const h = 6.5, st = o.len / o.v * 10, k = st > 3.4 ? 1 : st > 0.8 ? 5 : 10; let t = ''; for (let i = k; i * 10 < o.v; i += k) { const big = i % (k === 1 ? 5 : 10) === 0, p = mv(o.p, o.u, i * st); t += L(mv(p, o.n, -h), mv(p, o.n, -h + (big ? 7 : 3.6)), big ? 1.1 : 0.7); } return poly([mv(o.p, o.n, h), mv(o.q, o.n, h), mv(o.q, o.n, -h), mv(o.p, o.n, -h)], 'fill="#f6e9cd" stroke="currentColor" stroke-width=".9"') + t; } },
};
const arrow = (p, s, o) => poly([p, mv(p, o.u, 10 * s * EK, o.n, 3.2 * EK), mv(p, o.u, 10 * s * EK, o.n, -3.2 * EK)], FILL), bar = (p, o) => L(mv(p, o.n, 7 * EK), mv(p, o.n, -7 * EK), 1.3);
export const ENDS = {
  slash: { n: 'קו אלכסוני', d: (p, s, o) => L(p, mv(p, o.u, -6 * s * EK), 1) + L(mv(p, o.u, -4.5 * EK, o.n, 4.5 * EK), mv(p, o.u, 4.5 * EK, o.n, -4.5 * EK), 2) },
  ring: { n: 'עיגול ריק', d: p => `<circle cx="${p[0]}" cy="${p[1]}" r="${3.6 * EK}" fill="var(--halo)" stroke-width="${2 * WK}"/>` },
  disc: { n: 'נקודה', d: p => `<circle cx="${p[0]}" cy="${p[1]}" r="${3.4 * EK}" ${FILL}/>` },
  arrow: { n: 'חץ מלא', d: arrow },
  open: { n: 'חץ פתוח', d: (p, s, o) => [4.5, -4.5].map(b => L(p, mv(p, o.u, 9 * s * EK, o.n, b * EK), 1.3)).join('') },
  bar: { n: 'קו ניצב', d: (p, s, o) => bar(p, o) },
  arrowbar: { n: 'חץ וקו', d: (p, s, o) => arrow(p, s, o) + bar(p, o) },
  diamond: { n: 'מעוין', d: (p, s, o) => poly([mv(p, o.u, 5.5 * EK), mv(p, o.n, 4 * EK), mv(p, o.u, -5.5 * EK), mv(p, o.n, -4 * EK)], FILL) },
  block: { n: 'קצה סרט', d: (p, s, o) => poly([mv(p, o.n, 8.5 * EK), mv(p, o.u, 4 * s * EK, o.n, 8.5 * EK), mv(p, o.u, 4 * s * EK, o.n, -8.5 * EK), mv(p, o.n, -8.5 * EK)], FILL) },
  hand: { n: 'חץ ביד', d: (p, s, o) => { const r = wob(o); return `<path d="M${mv(p, o.u, 11 * s * EK, o.n, (5 + r(4)) * EK)} Q${mv(p, o.u, 3 * s, o.n, 1)} ${p} Q${mv(p, o.u, 4 * s, o.n, -1)} ${mv(p, o.u, 12 * s * EK, o.n, (-5.5 + r(5)) * EK)}" fill="none" stroke-width="${1.7 * WK}"/>`; } },
  none: { n: 'בלי סימון', d: () => '' },
};
export const STYLES = {
  classic: { n: 'אדריכלי קלאסי', font: "600 13px Heebo, Arial, sans-serif", c: '#18181b', cn: '#ffffff', above: 9, line: 'solid', lw: 1, end: 'slash', ew: 0.7 },
  pill: { n: 'כמוסה נקייה', font: "500 12.5px Heebo, Arial, sans-serif", c: '#5353cf', cn: '#a5a5ff', above: 0, upright: 1, pill: 1, line: 'solid', lw: 2, end: 'ring', ew: 0.6, ed: '2 3' },
  lux: { n: 'יוקרתי', font: "500 17px 'Frank Ruhl Libre', Georgia, serif", c: '#86592a', cn: '#f0c98f', above: 11, line: 'double', lw: 1, end: 'diamond', ew: 0.6 },
  tape: { n: 'סרט מדידה', font: "700 13px Rubik, Arial, sans-serif", c: '#1d1d20', cn: '#1d1d20', above: 0, box: '#f6e9cd', line: 'tape', lw: 1, end: 'block', ew: 0.8, ed: '2 3' },
  sketch: { n: 'סקיצה ביד', font: "700 24px 'Amatic SC', cursive", c: '#3d3547', cn: '#efe7ff', above: 11, line: 'hand', lw: 1, end: 'hand', ew: 0.9 },
  tech: { n: 'טכני מודגש', font: "600 12.5px 'IBM Plex Mono', Consolas, monospace", c: '#a3246f', cn: '#ff9ad2', above: 0, gap: 1, frame: 1, line: 'solid', lw: 1.3, end: 'arrowbar', ew: 0.7, ed: '6 3' },
};
// העיצוב האישי: auto = כמו בסגנון. t = המספרים, n = שמות החדרים וההערות
const TXT = () => ({ bg: 'auto', col: '', op: 1, shape: 'auto', edge: false });
export const PLAIN = () => ({ line: 'auto', end: 'auto', w: 1, ek: 1, col: '', ext: true, pos: 'auto', off: 1, t: TXT(), n: TXT() });
// קריאה בטוחה של עיצוב שנשמר בדפדפן
export function clean(o) {
  const D = PLAIN(), hex = v => /^#[0-9a-f]{6}$/i.test(v), num = (v, a, b, d) => typeof v === 'number' && v >= a && v <= b ? v : d; if (!o || typeof o !== 'object') return D;
  if (LINES[o.line]) D.line = o.line; if (ENDS[o.end]) D.end = o.end; if (hex(o.col)) D.col = o.col; if (['above', 'on'].includes(o.pos)) D.pos = o.pos; D.ext = o.ext !== false; D.w = num(o.w, 0.3, 4, 1); D.ek = num(o.ek, 0.3, 3, 1); D.off = num(o.off, 0.3, 3, 1);
  for (const k of ['t', 'n']) { const s = o[k] || {}, d = D[k]; if (hex(s.bg) || ['none', 'halo', 'chip'].includes(s.bg)) d.bg = s.bg; if (hex(s.col)) d.col = s.col; if (['square', 'round', 'pill'].includes(s.shape)) d.shape = s.shape; d.edge = !!s.edge; d.op = num(s.op, 0, 1, 1); } return D;
}
const pickOf = (D, k, st) => D[k] !== 'auto' ? D[k] : st[k];
function compose(st, D, o) { const e = ENDS[pickOf(D, 'end', st)]; const at = k => !o.cuts?.some(([a, b]) => k >= a && k <= b); return (D.ext ? ext(o, st.ew, st.ed) : '') + LINES[pickOf(D, 'line', st)].d(o, st.lw) + (at(0) ? e.d(o.p, 1, o) : '') + (at(o.len) ? e.d(o.q, -1, o) : ''); }
function ext(o, w, dash) { let r = ''; for (const [e, p] of [[o.e0, o.p], [o.e1, o.q]]) { const dx = p[0] - e[0], dy = p[1] - e[1], k = Math.hypot(dx, dy); if (k < 5) continue; r += L([e[0] + dx / k * 4, e[1] + dy / k * 4], [p[0] + dx / k * 6, p[1] + dy / k * 6], w, `opacity=".7"${dash ? ` stroke-dasharray="${dash}"` : ''}`); } return r; }
export const onColor = h => { const [r, g, b] = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)); return r * 0.299 + g * 0.587 + b * 0.114 > 150 ? '#1c1c22' : '#ffffff'; };
export const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/* ---------- ציור לשכבה שמעל הדגם ---------- */
const ctx = document.createElement('canvas').getContext('2d');
const rect = (c, w, h, a) => { const x = Math.cos(a), y = Math.sin(a); return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => [c[0] + i * w / 2 * x - j * h / 2 * y, c[1] + i * w / 2 * y + j * h / 2 * x]); };
const hit = (A, B) => { for (const P of [A, B]) for (let i = 0; i < 2; i++) { const ax = [P[i + 1][0] - P[i][0], P[i + 1][1] - P[i][1]], pr = Q => Q.map(p => p[0] * ax[0] + p[1] * ax[1]), a = pr(A), b = pr(B); if (Math.max(...a) < Math.min(...b) || Math.max(...b) < Math.min(...a)) return false; } return true; };
export const fmt = (v, unit) => unit === 'm' ? (v / 100).toFixed(2) : String(v);

export function render({ dims, labels, levels, notes = [], frames = [], keep = [] }, S, proj, vw, vh, night) {
  const st = STYLES[S.style], D = S.d, nar = vw < 560, K = S.size * (nar ? 0.82 : 1), nk = S.nsize ?? 1, /* מסך צר: קודם שמות החדרים */ first = nar ? 1 : 2, fontAt = k => st.font.replace(/([\d.]+)px/, (_, n) => (n * k).toFixed(2) + 'px'), steps = K > 1 ? [K, K * 0.8, Math.max(0.9, K * 0.62)] : [K], used = [], put2 = [], NR = [], /* המקום של שמות החדרים */ col = D.col || (night ? st.cn : st.c); let out = '', tags = '', names = '';
  for (const f of frames) { const q = f.map(proj); if (q.every(Boolean)) out += `<polyline points="${q.map(p => p[0].toFixed(1) + ',' + p[1].toFixed(1)).join(' ')}" fill="none" stroke="currentColor" stroke-width="1.1" opacity=".7"/>`; }
  WK = D.w; EK = D.ek * Math.min(1, 0.45 + 0.55 * K); const B = D.t, hex = B.bg[0] === '#', soft = B.bg === 'chip', plate = hex || soft || (B.bg === 'auto' && !!(st.pill || st.box || st.frame)), pill = plate && (B.shape === 'pill' || (B.shape === 'auto' && !!st.pill)), above = D.pos === 'auto' ? st.above : D.pos === 'above' ? st.above || 9 : 0, gap = !above && (D.pos === 'on' || !!st.gap);
  const paint = hex ? B.bg : soft ? 'var(--chip)' : st.pill ? D.col || '#5353cf' : st.box || 'var(--halo)', ink = B.col || (hex ? onColor(B.bg) : soft ? 'currentColor' : plate && st.pill ? onColor(D.col || '#5353cf') : 'currentColor'), edge = B.edge || (B.bg === 'auto' && plate && !st.pill);
  const free = R => R.every(p => p[0] > 3 && p[0] < vw - 3 && p[1] > 3 && p[1] < vh - 3) && !used.some(u => hit(u, R));
  // מידה שלא נכנסת בגודל שנבחר מנסה גודל קטן יותר לפני שמוותרים עליה
  const put = d => steps.some(k => one(d, k));
  const one = (d, k) => {
    const font = fontAt(k), fs = parseFloat(font.match(/([\d.]+)px/)[1]), kk = Math.min(1, k), ok = d.g === 'outer' || d.g === 'heights' || d.g === 'openings' ? D.off : 1; ctx.font = font;
    const p = proj(d.a.map((v, i) => v + d.off[i] * ok)), q = proj(d.b.map((v, i) => v + d.off[i] * ok)), e0 = proj(d.a), e1 = proj(d.b); if (!p || !q || !e0 || !e1) return;
    let P = p, Q = q, E0 = e0, E1 = e1; if (Q[0] < P[0] - 0.5 || (Math.abs(Q[0] - P[0]) <= 0.5 && Q[1] > P[1])) [P, Q, E0, E1] = [Q, P, E1, E0];
    const len = Math.hypot(Q[0] - P[0], Q[1] - P[1]), txt = fmt(d.v, S.unit), tw = ctx.measureText(txt).width, pad = plate ? (pill ? 16 : 11) * kk : 4 * kk, H = fs + (plate ? (pill ? 7 : 5) * kk : 0), need = above ? Math.max(18 * kk, tw * 0.75) : tw + pad + 12 * kk, short = len < need; if (len < 13 * kk) return true;
    const u = [(Q[0] - P[0]) / len, (Q[1] - P[1]) / len], n = [u[1], -u[0]], ang = Math.atan2(u[1], u[0]), a = st.upright ? 0 : ang;
    const up = above ? (plate ? H / 2 + 5 : above * (0.6 + 0.4 * k)) : 0, alt = (above && !plate ? fs * 0.8 : H / 2 + 7 * kk) + (short && !above ? 3 * kk : 0);
    for (const [t, no] of short ? [[0.5, up || alt], [0.5, -alt], [0.5, alt + H]] : [[0.5, up], [0.36, up], [0.64, up], [0.24, up], [0.76, up], [0.5, -alt]]) {
      const c = mv(P, u, len * t, n, no), R = rect(c, tw + pad, H, a); if ((t !== 0.5 && len * Math.min(t, 1 - t) < tw / 2 + 8 * kk) || !free(R)) continue; used.push(R);
      const o = { p: P, q: Q, e0: E0, e1: E1, u, n, len, v: d.v, t, tw: gap && !no ? tw : -10 }; put2.push([d, o]); let s = ''; const T = `transform="translate(${c[0].toFixed(1)} ${c[1].toFixed(1)}) rotate(${(a * 180 / Math.PI).toFixed(1)})"`;
      if (plate) s += `<rect ${T} x="${-(tw + pad) / 2}" y="${-H / 2}" width="${tw + pad}" height="${H}" rx="${pill ? H / 2 : B.shape === 'square' ? 0 : B.shape === 'round' || hex || st.box ? 4 * kk : 0}" style="fill:${paint};fill-opacity:${B.op};stroke:${edge ? 'currentColor' : 'none'};stroke-width:1"/>`;
      s += `<text ${T} dy=".35em" style="fill:${ink};${plate || B.bg === 'none' ? 'stroke:none' : `stroke-opacity:${B.op};stroke-width:${(4 * kk).toFixed(1)}px`}">${txt}</text>`; tags += `<g style="font:${font}">${s}</g>`; return true;
    }
  };
  const N = D.n, nh = N.bg[0] === '#', bare = N.bg === 'none' || N.bg === 'halo', chip = (w, h) => bare ? `<rect x="${-w / 2}" y="${-h / 2}" width="${w}" height="${h}" style="fill:transparent"/>` : `<rect x="${-w / 2}" y="${-h / 2}" width="${w}" height="${h}" rx="${N.shape === 'square' ? 0 : N.shape === 'pill' ? h / 2 : 7 * Math.min(1, nk)}" style="${nh ? `fill:${N.bg};` : ''}fill-opacity:${N.op};${N.edge ? 'stroke:currentColor;stroke-width:1' : ''}"/>`, nink = `${N.col || nh ? `fill:${N.col || onColor(N.bg)};` : ''}${N.bg === 'halo' ? `stroke:var(--halo);stroke-width:${(4 * Math.min(1, nk)).toFixed(1)}px;stroke-opacity:${N.op}` : 'stroke:none'}`;
  const by = [...dims].sort((a, b) => a.pr - b.pr); const LVS = levels.map(l => ({ y: l.y, p: proj(l.p), h: proj(l.h), dx: 0 })).filter(l => l.p).sort((a, b) => b.p[1] - a.p[1]), box4 = R => [0, 1].map(i => Math.min(...R.map(p => p[i]))).concat([0, 1].map(i => Math.max(...R.map(p => p[i])))), meet = (a, b) => a[0] <= b[2] && b[0] <= a[2] && a[1] <= b[3] && b[1] <= a[3];
  for (const [i, l] of LVS.entries()) { const s = l.h && l.h[0] > l.p[0] ? -1 : 1, at = () => rect([l.p[0] + 24 * K + l.dx, l.p[1] - 8 * K], 46 * K, 15 * K, 0); /* שני מפלסים קרובים: השני זז הצידה, הרחק מהבית */ if (HEIGHTS) for (let j = 0; j < 4 && LVS.slice(0, i).some(q => meet(box4(q.R), box4(at()))); j++) l.dx += s * 52 * K; used.push(l.R = at()); }
  notes.forEach(m => { const p = proj(m.p); if (!p) return; const f = 14 * nk, nf = `600 ${f}px Rubik, Arial, sans-serif`, rows = m.t.split('\n'); ctx.font = nf; const w = Math.max(f * 2, ...rows.map(r => ctx.measureText(r).width)) + f * 1.3, h = f * 1.35 * rows.length + f * 0.6, c = [Math.min(vw - w / 2 - 4, Math.max(w / 2 + 4, p[0])), p[1] - h / 2 - f * 1.4]; used.push(rect(c, w, h, 0)); names += `<g class="rm note" data-id="${m.id}"><line x1="${p[0]}" y1="${p[1]}" x2="${c[0]}" y2="${c[1] + h / 2}" stroke="currentColor" stroke-width="${1.2 * WK}"/><circle cx="${p[0]}" cy="${p[1]}" r="3" fill="currentColor"/><g transform="translate(${c[0].toFixed(1)} ${c[1].toFixed(1)})">${chip(w, h)}${rows.map((r, j) => `<text y="${((j - (rows.length - 1) / 2) * f * 1.35 + f * 0.35).toFixed(1)}" style="font:${nf};${nink}">${esc(r)}</text>`).join('')}</g></g>`; });
  by.filter(d => d.pr < first).forEach(put);
  // שם חדר מחפש קודם מקום שאף קו מידה לא עובר בו. אין מקום כזה: הקו נקטע מאחורי השם
  const bars = labels.length ? dims.map(d => { const p = proj(d.a.map((v, i) => v + d.off[i])), q = proj(d.b.map((v, i) => v + d.off[i])); if (!p || !q) return null; const n = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; return { p, u: [(q[0] - p[0]) / n, (q[1] - p[1]) / n], n }; }).filter(Boolean) : [];
  const clearOf = keep.map(q => q.map(proj)).filter(q => q.every(Boolean)); // הפיר של המעלית: אף שם אחר לא מכסה אותו
  for (const l of labels) {
    const p = proj(l.p); if (!p) continue; const own = l.r.n === 'מעלית'; const bx = l.box.map(proj).filter(Boolean), xs = bx.map(q => q[0]), ys = bx.map(q => q[1]), within = (x, y) => x > Math.min(...xs) + 8 && x < Math.max(...xs) - 8 && y > Math.min(...ys) + 8 && y < Math.max(...ys) - 8; const F = [14, 12.5, 11, ...(nk > 1.2 || nar ? [9.5, 8.4] : []), ...(HEIGHTS && nar ? [7.2] : [])].map(v => v * nk); for (const [f, alone] of [...F.slice(0, 2).map(v => [v, 1]), ...F.map(v => [v, 0])]) { const g = f / 14; const nf = `600 ${f}px Rubik, Arial, sans-serif`, area = l.r.only ? '' : l.r.area.toFixed(1) + ' מ״ר'; ctx.font = nf; const w = Math.max(ctx.measureText(l.r.n).width, 46 * g) + 14 * g; let c = null; if (l.tight && (Math.max(...xs) - Math.min(...xs)) * (Math.max(...ys) - Math.min(...ys)) < w * f * 2.5 * 5) continue;
    for (const [dx, dy] of [[0, 0], [0, 22], [0, -22], [26, 0], [-26, 0], [0, 42], [0, -42], [44, 12], [-44, 12], [40, 34], [-40, 34], [0, 62], [0, -62], [62, 0], [-62, 0], [30, -34], [-30, -34]].map(o => o.map(v => v * Math.max(1, g)))) { const R = rect([p[0] + dx, p[1] + dy], w, f * 2.5, 0); if ((!dx && !dy || within(p[0] + dx, p[1] + dy)) && free(R) && (own || !clearOf.some(q => hit(q, R))) && !(alone && bars.some(b => cross(b.p, b.u, b.n, [R[0][0] - 4, R[0][1] - 4, R[2][0] + 4, R[2][1] + 4])))) { used.push(R); NR.push([R[0][0] - 3, R[0][1] - 3, R[2][0] + 3, R[2][1] + 3]); c = [p[0] + dx, p[1] + dy]; break; } } if (!c) continue;
    names += `<g class="rm"${l.r.only ? '' : ` data-room="${l.r.id}"`} transform="translate(${c[0].toFixed(1)} ${c[1].toFixed(1)})">${chip(w, f * 2.5)}<text y="${l.r.only ? f * 0.35 : -f * 0.22}" style="font:${nf};${nink}">${esc(l.r.n)}</text><text y="${f * 0.92}" style="font:400 ${f * 0.88}px Rubik, Arial, sans-serif;${nink}">${area}</text></g>`; break; }
  }
  by.filter(d => d.pr >= first).forEach(put);
  for (const [d, o] of put2) { o.cuts = NR.map(r => cross(o.p, o.u, o.len, r)).filter(Boolean); const line = compose(st, D, o); out += `<g class="d ${d.g}"${d.id ? ` data-id="${d.id}"` : ''}>` + (pickOf(D, 'line', st) === 'tape' ? '' : `<g class="under">${line}</g>`) + line + '</g>'; }
  for (const { y, p: p0, dx } of LVS) { const l = { y }, p = [p0[0] + dx, p0[1]]; out += `<g class="lv">${L([p[0] - 16 * K, p[1]], [p[0] + 46 * K, p[1]], 1)}${poly([p, [p[0] - 6 * K, p[1] - 9 * K], [p[0] + 6 * K, p[1] - 9 * K]], FILL)}<text x="${p[0] + 26 * K}" y="${p[1] - 6 * K}" style="font:600 ${13 * K}px Rubik, Arial, sans-serif">${l.y > 0 ? '+' : l.y ? '−' : '±'}${(Math.abs(l.y) / 100).toFixed(2)}</text></g>`; }
  let sel = ''; if (S.sel) { const b = S.sel, c = [0, 1, 2, 3, 4, 5, 6, 7].map(k => proj([b[k & 1 ? 3 : 0], b[k & 2 ? 4 : 1], b[k & 4 ? 5 : 2]])); if (c.every(Boolean)) sel = '<g class="sel">' + [[0, 1], [1, 5], [5, 4], [4, 0], [2, 3], [3, 7], [7, 6], [6, 2], [0, 2], [1, 3], [5, 7], [4, 6]].map(([i, j]) => `<line x1="${c[i][0].toFixed(1)}" y1="${c[i][1].toFixed(1)}" x2="${c[j][0].toFixed(1)}" y2="${c[j][1].toFixed(1)}"/>`).join('') + '</g>'; }
  if (S.mark) { const p = proj(S.mark); if (p) sel += `<g class="sel"><circle cx="${p[0]}" cy="${p[1]}" r="6"/></g>`; }
  return { svg: `${sel}<g style="color:${col};font:${fontAt(K)};--uw:${(2.6 + D.w).toFixed(1)}px" stroke="currentColor" stroke-linecap="round">${out}${tags}</g>${names}`, count: (out.match(/class="d /g) || []).length };
}
const demo = (p, q, y, tw) => ({ p, q, e0: [p[0], y], e1: [q[0], y], u: [1, 0], n: [0, -1], len: q[0] - p[0], v: 320, t: 0.5, tw });
export function preview(id, D = PLAIN()) { // דוגמה קטנה לכרטיס הבחירה
  WK = EK = 1; const st = STYLES[id]; ctx.font = st.font; const tw = ctx.measureText('320').width, y = 34 - st.above, H = 18, plate = st.pill || st.box || st.frame;
  return `<svg viewBox="0 0 120 56" aria-hidden="true"><g style="color:${st.box ? st.c : `light-dark(${st.c},${st.cn})`};font:${st.font}" stroke="currentColor" stroke-linecap="round">${compose(st, D, demo([12, 34], [108, 34], 52, st.gap ? tw : -10))}${plate ? `<rect x="${60 - tw / 2 - 7}" y="${y - H / 2}" width="${tw + 14}" height="${H}" rx="${st.pill ? 9 : st.box ? 3 : 0}" fill="${st.pill ? '#5353cf' : st.box || 'var(--card)'}" stroke="${st.pill ? 'none' : 'currentColor'}"/>` : ''}<text x="60" y="${y}" dy=".35em" text-anchor="middle" stroke="none" fill="${st.pill ? '#fff' : 'currentColor'}">320</text></g></svg>`;
}
export function part(kind, id) { WK = EK = 1; const o = demo([12, 14], [68, 14], 14, -10), e = kind === 'end' ? ENDS[id] : null; return `<svg viewBox="0 0 80 28" aria-hidden="true"><g stroke="currentColor" stroke-linecap="round" fill="none">${kind === 'line' ? LINES[id].d(o, 1.4) : LINES.solid.d(o, 1.2) + e.d(o.p, 1, o) + e.d(o.q, -1, o)}</g></svg>`; }
