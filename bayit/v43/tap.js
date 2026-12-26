// לחיצה מהירה וסלחנית. הכפתור נצבע ברגע הנגיעה, והפעולה רצה ברגע שהאצבע עולה.
// לחיצה ארוכה, לחיצה שזזה קצת ולחיצה מיד אחרי גרירה עובדות כמו כל לחיצה אחרת (הדפדפן עצמו בולע אותן).
let T = null, ate = -1e9, eaten = false, rolled = -1e9, roller = null;
const SCROLL = '#page,.scr,.houses,.pan,#gate,.rl,.pg,html.wide #sheet', on = (b, v) => b.classList.toggle('hit', v);
// הנגיעה הזאת כבר טופלה: הדפדפן לא ישלח אחריה גם לחיצה רגילה על מה שנפתח מתחת לאצבע
export const eat = e => { ate = e.timeStamp; eaten = e.pointerType !== 'mouse'; };
const off = () => { if (!T) return; clearTimeout(T.h); on(T.b, false); T = null; };
addEventListener('scroll', e => { rolled = e.timeStamp; roller = e.target; }, { capture: true, passive: true });
addEventListener('pointerdown', e => {
  off(); eaten = false; ate = -1e9; if (!e.isPrimary || e.pointerType === 'mouse') return; const b = e.target.closest?.('button'); if (!b || b.disabled) return;
  if (e.timeStamp - rolled < 90 && roller?.contains?.(b)) return; // נגיעה בזמן גלילה רק עוצרת אותה
  const s = !!b.closest(SCROLL); T = { b, id: e.pointerId, x: e.clientX, y: e.clientY, far: s ? 14 : 26, h: 0 }; if (s) T.h = setTimeout(() => T && on(T.b, true), 45); else on(b, true);
}, true);
addEventListener('pointermove', e => { if (T && e.pointerId === T.id && Math.hypot(e.clientX - T.x, e.clientY - T.y) > T.far) off(); }, true);
addEventListener('pointercancel', off, true); addEventListener('blur', off);
// כשהלוח נגרר הנגיעה היא גרירה ולא לחיצה
export const drag = off;
addEventListener('pointerup', e => {
  if (!T || e.pointerId !== T.id) return; const b = T.b; clearTimeout(T.h); T = null; if (!b.isConnected || b.disabled) return on(b, false);
  eat(e); on(b, true); setTimeout(() => on(b, false), 90); b.click();
});
addEventListener('touchend', e => { if (eaten) { eaten = false; if (e.cancelable) e.preventDefault(); } }, { capture: true, passive: false });
addEventListener('click', e => { if (e.isTrusted && e.detail && e.timeStamp - ate < 60) { e.stopImmediatePropagation(); e.preventDefault(); } }, true);
addEventListener('contextmenu', e => { if (!e.target.closest?.('textarea,input,.msg')) e.preventDefault(); });
