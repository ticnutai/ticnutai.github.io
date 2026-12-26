// השלמת נתוני הבית: סוגי קומות, שרשרת גבהים ומבטים. מה שכתוב בתיק הבית קובע, ומה שחסר מחושב מהמידות של הבית עצמו.
export const SIDES = { west: 'x', east: 'x', north: 'z', south: 'z' };
const SIDE_NAME = { west: 'חזית מערבית', east: 'חזית מזרחית', north: 'חזית צפונית', south: 'חזית דרומית' };
const ok = Number.isFinite, r5 = v => Math.round(v / 5) * 5, sorted = L => [...new Set(L.filter(ok))].sort((a, b) => a - b);
const heights = L => Array.isArray(L) ? sorted(L.map(v => typeof v === 'object' && v ? v.y : v)) : [];

// סוג הקומה: מהתיק, ואם לא נכתב - לפי הגובה ולפי מה שיש בה
function kinds(F, rooms) {
  if (F.every(f => f.kind)) return;
  const top = Math.max(...F.map(f => f.y)), zero = F.filter(f => f.y > -100).sort((a, b) => a.y - b.y)[0];
  F.forEach((f, i) => { f.kind ??= f === zero ? 'ground' : f.y < zero.y ? 'basement' : f.k === 'roof' || (f.y === top && F.length > 1 && !rooms.some(r => r.f === i)) ? 'roof' : 'upper'; });
}

export function normalise(K, B) {
  const S = B.solids, lim = a => [Math.min(...S.map(s => s.b[a])), Math.max(...S.map(s => s.b[a + 3]))], OUT = K.OUT ?? [0, 0, K.W, K.D];
  const F = K.FLOORS.map(f => ({ ...f, box: f.box ?? OUT })); kinds(F, B.rooms);
  const ground = Math.max(0, F.findIndex(f => f.kind === 'ground')), TOP = K.TOP ?? lim(1)[1], GRADE = K.GRADE ?? F[ground].y, LOT_POLY = K.LOT_POLY?.length > 2 ? K.LOT_POLY : null;
  const LOT = K.LOT ?? (LOT_POLY ? [0, 1].map(a => Math.min(...LOT_POLY.map(p => p[a]))).concat([0, 1].map(a => Math.max(...LOT_POLY.map(p => p[a])))) : [OUT[0] - 300, OUT[1] - 300, OUT[2] + 300, OUT[3] + 300]);
  const PARAPET = K.PARAPET ?? TOP, W = K.W, D = K.D, up = F.filter(f => f.kind !== 'basement').map(f => f.y), H = K.HEIGHTS || {};
  const HEIGHTS = { section: heights(H.section), elevation: heights(H.elevation) };
  if (HEIGHTS.section.length < 2) HEIGHTS.section = sorted([...F.map(f => f.y), PARAPET, TOP]);
  if (HEIGHTS.elevation.length < 2) HEIGHTS.elevation = sorted([...up, PARAPET, TOP]);
  if (heights(H.marks).length) HEIGHTS.marks = heights(H.marks); // מפלסים שמסמנים בחזית. לא נכתבו: לפי הקומות
  return { W, D, OUT, TOP, PARAPET, GRADE, LOT, LOT_POLY, ROAD: K.ROAD || null, FLOORS: F, HEIGHTS, ground, BASE: lim(1)[0], PHOTO: K.PHOTO || {}, ...views(K, { W, D, OUT, TOP, LOT, F, ground, PARAPET, GRADE, marks: !!HEIGHTS.marks }) };
}

/* מבטים. בסיס מחושב, מעליו המבטים שבתיק הבית, ומעליהם הכיוונון למסך מחשב אם נכתב */
function views(K, { W, D, OUT, TOP, LOT, F, ground, PARAPET, GRADE, marks }) {
  const low = Math.min(...F.map(f => f.y)), H = TOP - low, my = (TOP + low) / 2, cx = (LOT[0] + LOT[2]) / 2, cz = (LOT[1] + LOT[3]) / 2, lw = LOT[2] - LOT[0], ld = LOT[3] - LOT[1], half = (...v) => Math.hypot(...v) / 200;
  const A = { whole: { n: 'בית שלם', t: [W * 0.51, my - 80, D * 0.57], dir: [0.8, 0.5, 1], r: half(lw, ld, H) * 1.05, str: [0, 0, 1], sr: half(lw, H) * 0.97 } };
  const px = r5(W * 0.4), pz = r5(D * 0.3), cp = r5(W * 0.59);
  A.corner = { n: 'חתך פינתי', t: [W * 0.51, my - 150, D * 0.5], dir: [0.9, 0.62, 1.05], r: half(W, D, H) * 1.26, min: r5(W * 0.14), max: r5(W * 0.95), pos: px, min2: r5(D * 0.05), max2: r5(D * 0.95), pos2: pz, str: [1, 0.7, 1], sr: half(W, D, H) };
  A.long = { n: 'חתך לאורך', t: [W / 2, my - 90, pz], dir: [0.12, 0.13, 1], r: half(W, H) * 1.21, min: 40, max: r5(D - 26), pos: pz, str: [0, 0, 1], sr: half(W, H) * 1.27 };
  A.cross = { n: 'חתך לרוחב', t: [cp, my - 100, D / 2], dir: [1, 0.12, 0.14], r: half(D, H) * 1.41, min: 40, max: r5(W - 46), pos: cp, str: [1, 0, 0], sr: half(D, H) * 1.25 };
  for (const f of F) {
    const b = f.box, roof = f.kind === 'roof', o = roof ? 240 : 300, r = Math.max(half(b[2] - b[0], b[3] - b[1]) * 1.17, 1.06 * Math.max((b[3] - b[1] + o) / 172, (b[2] - b[0] + o) / 189.2)), tall = ok(f.ceil) && f.ceil > f.y ? f.ceil - f.y : 285;
    A[f.k] = { n: f.n, t: [(b[0] + b[2]) / 2, f.y + 60, (b[1] + b[3]) / 2], dir: roof ? [0.35, 1, 0.9] : [0.04, 1.25, 0.55], r, sr: r, min: 20, max: Math.max(60, r5(tall - 25)), pos: roof ? null : ok(f.slice) ? f.slice : 140, str: [0, 1, 0.0008] };
  }
  const y = TOP * 0.45, ew = { r: half(ld, TOP) * 1.1, sr: half(ld, TOP) * 1.1 }, ns = { r: half(lw, TOP) * 1.1, sr: half(lw, TOP) * 1.1 }, far = (p, s, lim) => { const e = r5(p + s * 10), q = r5(lim - s * 10), z = (q - e) * s < 40 ? e + s * 200 : q; return { min: Math.min(e, z), max: Math.max(e, z), pos: e + s * 30 }; };
  const E = (n, t, d, z, s) => ({ n: SIDE_NAME[n], t, dir: [d[0], 0.1, d[1]], str: [d[0], 0, d[1]], ...z, ...s });
  const w = far(OUT[2], 1, LOT[2]), e = far(OUT[0], -1, LOT[0]), n = far(OUT[3], 1, LOT[3]), s = far(OUT[1], -1, LOT[1]);
  A.west = E('west', [w.pos, y, cz], [1, 0], ew, w); A.east = { ...E('east', [e.pos, y, cz], [-1, 0], ew, e), flip: true }; A.north = E('north', [cx, y, n.pos], [0, 1], ns, n); A.south = { ...E('south', [cx, y, s.pos], [0, -1], ns, s), flip: true };
  /* fit: הנקודות שחייבות להיכנס למסך, כולל קווי המידה החיצוניים. null = המישור שמסתכלים אליו. רק בבית שהמבטים שלו מחושבים; מבט שכוון ביד לא משתנה */
  const B = (x0, y0, z0, x1, y1, z1) => [x0, x1].flatMap(x => [y0, y1].flatMap(y => [z0, z1].map(z => [x, y, z]))), [X0, Z0, X1, Z1] = OUT, tag = marks ? 420 : 260;
  A.whole.fit = [...B(LOT[0] - 70, GRADE, LOT[1] - 70, LOT[2] + 70, GRADE, LOT[3] + 70), [X0 - 430, GRADE, Z1], [X0 - 430, TOP, Z1]]; A.corner.fit = [...B(X0 - 60, low, Z0 - 40, X1, TOP + 40, Z1), [X1 + 190, low, null], [X1 + 190, TOP, null]];
  A.long.fit = B(X0 - 190, low, null, X1 + 260, TOP + 60, null); A.cross.fit = B(null, low, Z0 - 190, null, TOP + 60, Z1 + 260);
  for (const f of F) { const [a, b, c, d] = f.box, roof = f.kind === 'roof', o = roof ? 120 : 150, y = roof ? PARAPET : f.y; A[f.k].fit = B(a - o, y, b - o, c + o, roof ? y : y + 140, d + o); }
  for (const k of ['west', 'east']) A[k].fit = B(null, GRADE - 75, Math.min(LOT[1], Z0 - 190), null, TOP + 60, Math.max(LOT[3], Z1 + tag)); for (const k of ['north', 'south']) A[k].fit = B(Math.min(LOT[0], X0 - 190), GRADE - 75, null, Math.max(LOT[2], X1 + tag), TOP + 60, null);
  const V = K.VIEWS?.desktop ?? {}, desk = V.MODES ?? V, MODES = {};
  for (const k of Object.keys(A)) { MODES[k] = { ...A[k], ...K.MODES?.[k], ...desk[k] }; if (!K.FIT && (K.MODES?.[k] || desk[k])) delete MODES[k].fit; if (SIDES[k] && !/חזית/.test(MODES[k].n)) MODES[k].n = SIDE_NAME[k]; }
  const want = K.START?.mode, START = { mode: MODES[want] ? want : 'corner' }, m = MODES[START.mode];
  START.pos = ok(K.START?.pos) && MODES[want] ? K.START.pos : m.pos ?? 0; START.pos2 = ok(K.START?.pos2) && MODES[want] ? K.START.pos2 : m.pos2 ?? A.corner.pos2;
  return { MODES, START };
}
