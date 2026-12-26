// תמונה גדולה (בקשת המשתמש, 25.12.2026: "המבט מאוד קרוב, צריך להתרחק"): נפתחת שלמה, בלי חיתוך.
// שתי אצבעות או נגיעה כפולה מגדילות, אצבע אחת מזיזה, והחלקה לצד עוברת לתמונה הבאה. turn: התמונה שוכבת על כל המסך, והטלפון מסתובב.
const MAX = 5, GAP = 18, EASE = 'cubic-bezier(.2,.8,.2,1)';
export function zoomer(box, v, { peek, next, calm }) {
  const rail = box.querySelector('.rail'), el = box.querySelector('[data-pan]'), im = el.querySelector('img'), P = new Map();
  let W = 1, H = 1, w = 1, h = 1, iw = 1, ih = 1, c = 1, s = 1, x = 0, y = 0, r = 0, g = null, tap = 0, tx = 0, ty = 0, side = null, busy = false;
  const T = !!v.turn, fix = () => !!(v.pin || v.ask), end = (q, m) => Math.max(-m, Math.min(m, q)), lim = z => [Math.max(0, (w * z - W) / 2), Math.max(0, (h * z - H) / 2)];
  const soft = (q, m) => Math.abs(q) <= m ? q : Math.sign(q) * (m + (Math.abs(q) - m) * 0.3); // מעבר לקצה התמונה נגררת לאט, ואז חוזרת
  const css = () => `translate3d(${x}px,${y}px,0) ${T ? 'rotate(90deg) ' : ''}scale(${s / c})`, slip = q => T ? `translate3d(0,${q}px,0)` : `translate3d(${q}px,0,0)`;
  const put = () => { el.style.transform = css(); }, shape = (e, k) => { e.style.width = iw * k + 'px'; e.style.height = ih * k + 'px'; e.style.margin = `${-ih * k / 2}px 0 0 ${-iw * k / 2}px`; };
  // בזמן הצביטה התמונה רק נמתחת. כשעוזבים היא מצוירת מחדש בגודל האמיתי, ולכן נשארת חדה
  const settle = () => { c = s; shape(el, c); put(); v.z = s > 1.01 ? { s, x, y } : null; box.classList.toggle('near', s > 1.01); };
  const go = (S, X, Y, ms = 210) => { const a = css(); s = S; const [mx, my] = lim(S); x = end(X, mx); y = end(Y, my); const b = css(); put(); if (calm || a === b) return settle(); el.animate([{ transform: a }, { transform: b }], { duration: ms, easing: EASE }).onfinish = () => { if (!P.size) settle(); }; };
  function fit() {
    W = box.clientWidth || 1; H = box.clientHeight || 1; const a = im.naturalWidth / im.naturalHeight || 1.5; iw = T ? Math.min(H, W * a) : Math.min(W, H * a); ih = iw / a;[w, h] = T ? [ih, iw] : [iw, ih];
    if (v.z) { s = v.z.s; const m = lim(s); x = end(v.z.x, m[0]); y = end(v.z.y, m[1]); } else { s = 1; x = y = 0; } settle(); el.style.opacity = 1;
  }
  im.complete && im.naturalWidth ? fit() : im.addEventListener('load', fit, { once: true }); const ro = new ResizeObserver(() => { if (!box.isConnected) return ro.disconnect(); if ((W !== box.clientWidth || H !== box.clientHeight) && im.naturalWidth) fit(); }); ro.observe(box);
  // נגיעה כפולה: מתקרבים למקום שנגעו בו עד שהתמונה ממלאת את המסך, ושוב כדי לחזור לתמונה השלמה
  const twice = (px, py) => { if (s > 1.05) return go(1, 0, 0); const S = Math.min(MAX, Math.max(1.8, W / w, H / h)); go(S, px - (px - x) / s * S, py - (py - y) / s * S); };
  const at = () => { const b = box.getBoundingClientRect(), L = [...P.values()], n = L.length || 1; return [L.reduce((q, p) => q + p[0], 0) / n - b.left - W / 2, L.reduce((q, p) => q + p[1], 0) / n - b.top - H / 2, L.length > 1 ? Math.hypot(L[0][0] - L[1][0], L[0][1] - L[1][1]) || 1 : 0]; };
  const grip = moved => { const [a, b, d] = at(); g = { a, b, d, s, x, y, moved, t: performance.now(), va: 0, vb: 0, la: a, lb: b }; };
  // התמונה הקודמת והבאה מחכות משני הצדדים כבר בזמן ההחלקה
  function wings() { if (side) return; side = {}; for (const k of [1, -1]) { const p = peek(k); if (!p) continue; const m = new Image(); m.src = p; m.className = 'wing'; m.alt = ''; const set = () => { const a = m.naturalWidth / m.naturalHeight || 1.5, W1 = T ? Math.min(H, W * a) : Math.min(W, H * a), H1 = W1 / a, o = -k * ((T ? H : W) + GAP); m.style.width = W1 + 'px'; m.style.height = H1 + 'px'; m.style.margin = `${-H1 / 2}px 0 0 ${-W1 / 2}px`; m.style.transform = `${slip(o)}${T ? ' rotate(90deg)' : ''}`; }; m.complete ? set() : m.onload = set; rail.append(m); side[k] = m; } }
  box.addEventListener('pointerdown', e => { if (busy || e.target.closest('button') || P.size > 1) return; el.getAnimations().forEach(a => a.finish()); rail.getAnimations().forEach(a => a.finish()); P.set(e.pointerId, [e.clientX, e.clientY]); grip(P.size > 1 || !!g?.moved && P.size > 1); });
  box.addEventListener('pointermove', e => {
    if (!P.has(e.pointerId) || !g) return; P.set(e.pointerId, [e.clientX, e.clientY]); const [a, b, d] = at(), n = performance.now(), q = Math.max(1, n - g.t); if (q > 12) { g.va = (a - g.la) / q * 0.6 + g.va * 0.4; g.vb = (b - g.lb) / q * 0.6 + g.vb * 0.4; g.la = a; g.lb = b; g.t = n; }
    if (!g.moved) { if (Math.hypot(a - g.a, b - g.b) < 8) return; g.moved = true; } try { box.setPointerCapture(e.pointerId); } catch { }
    if (P.size > 1) { const S = Math.max(0.7, Math.min(MAX * 1.15, g.s * d / g.d)); r = 0; rail.style.transform = ''; s = S; x = a - (g.a - g.x) / g.s * S; y = b - (g.b - g.y) / g.s * S; return put(); }
    if (s > 1.01) { const m = lim(s); x = soft(g.x + a - g.a, m[0]); y = soft(g.y + b - g.b, m[1]); return put(); }
    if (fix()) return; wings(); r = T ? b - g.b : a - g.a; if (!side[r > 0 ? 1 : -1]) r *= 0.25; rail.style.transform = slip(r);
  });
  const up = e => {
    if (!P.delete(e.pointerId) || !g) return; if (P.size) return grip(true); const q = g; g = null;
    if (!q.moved) { const n = performance.now(), b = box.getBoundingClientRect(), a = e.clientX - b.left - W / 2, d = e.clientY - b.top - H / 2; if (!fix() && e.type === 'pointerup' && n - tap < 320 && Math.hypot(a - tx, d - ty) < 40) { tap = 0; twice(a, d); } else { tap = n; tx = a; ty = d; } return; }
    if (performance.now() - q.t > 90) q.va = q.vb = 0;
    if (r) { const k = r > 0 ? 1 : -1, f = T ? q.vb : q.va, L = T ? H : W, yes = e.type === 'pointerup' && side?.[k] && (Math.abs(r) > L * 0.22 || f * k > 0.45), to = yes ? k * (L + GAP) : 0, from = r; r = 0; rail.style.transform = slip(to); if (yes) busy = true; const done = () => { if (yes) next(k); else rail.style.transform = ''; }; return calm ? done() : void (rail.animate([{ transform: slip(from) }, { transform: slip(to) }], { duration: yes ? 170 : 200, easing: EASE }).onfinish = done); }
    if (s < 1.04) return go(1, 0, 0); if (s > MAX) { const S = MAX; return go(S, x / s * S, y / s * S); } go(s, x + q.va * 170, y + q.vb * 170, 330);
  };
  box.addEventListener('pointerup', up); box.addEventListener('pointercancel', up); box.addEventListener('wheel', e => { e.preventDefault(); const b = box.getBoundingClientRect(), a = e.clientX - b.left - W / 2, d = e.clientY - b.top - H / 2, S = Math.max(1, Math.min(MAX, s * (e.deltaY < 0 ? 1.2 : 1 / 1.2))); x = a - (a - x) / s * S; y = d - (d - y) / s * S; s = S; const m = lim(s); x = end(x, m[0]); y = end(y, m[1]); settle(); }, { passive: false });
  return { get s() { return s; }, get x() { return x; }, get y() { return y; }, fit, twice };
}
