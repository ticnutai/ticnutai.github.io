// הבית על המגרש: המצלמה מאחור, והבית מהדגם לפניה, לפי הכיוון של הטלפון. שום תמונה לא יוצאת מהטלפון, אלא אם לוחצים על שליחה.
import * as THREE from 'three';
export function make({ H, LOT, LOT_POLY, OUT, road, video, ic, toast, repaint, share, floors }) {
  let on = false, stream = null, why = '', sensor = false, see = 1, at = null; const Q = new THREE.Quaternion(), Z = new THREE.Vector3(0, 0, 1), E = new THREE.Euler(), FLAT = new THREE.Quaternion(-Math.SQRT1_2, 0, 0, Math.SQRT1_2), T = new THREE.Quaternion();
  const mid = [(LOT[0] + LOT[2]) / 2, (LOT[1] + LOT[3]) / 2], start = { x1: [LOT[2] + 1000, mid[1]], x0: [LOT[0] - 1000, mid[1]], z1: [mid[0], LOT[3] + 1000], z0: [mid[0], LOT[1] - 1000] }[road] || [mid[0], LOT[3] + 1000];
  const EV = 'ondeviceorientationabsolute' in window ? 'deviceorientationabsolute' : 'deviceorientation';
  function tilt(e) {
    if (e.alpha == null || !on) return; const d = Math.PI / 180, o = (screen.orientation?.angle || 0) * d; Q.setFromEuler(E.set(e.beta * d, e.alpha * d, -e.gamma * d, 'YXZ')).multiply(FLAT).multiply(T.setFromAxisAngle(Z, -o));
    if (!sensor) { sensor = true; H.plot({ free: false, q: Q.clone(), turn: Math.PI }); repaint(); } else { const q = H.ar?.q; if (q) H.plot({ q: q.slerp(Q, 0.3) }); }
  }
  async function camera() {
    try { if (!navigator.mediaDevices) throw new Error('אין מצלמה'); const s = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: 'environment', width: { ideal: 1920 }, height: { ideal: 1080 } } }); if (!on) return s.getTracks().forEach(t => t.stop()); stream = s; video.srcObject = s; await video.play(); video.hidden = false; why = ''; }
    catch (e) { console.warn(e.message); why = e.name === 'NotAllowedError' ? 'המצלמה לא אושרה. אפשר לאשר אותה בהגדרות הטלפון. בינתיים רואים את הבית בלי הרקע.' : 'המצלמה לא נפתחה. רואים את הבית בלי הרקע.'; } repaint();
  }
  const off = () => { stream?.getTracks().forEach(t => t.stop()); stream = null; video.srcObject = null; video.hidden = true; };
  document.addEventListener('visibilitychange', () => { if (!on) return; if (document.hidden) off(); else camera(); });
  // המפה הקטנה: צפון למעלה, ולכן מזרח בצד ימין
  const M = 1300, B = [LOT[0] - M, LOT[1] - M, LOT[2] + M, LOT[3] + M], X = x => B[2] - x, Y = z => B[3] - z;
  const map = () => `<svg id="pmap" viewBox="0 0 ${B[2] - B[0]} ${B[3] - B[1]}" role="img" aria-label="מפת המגרש. נוגעים במקום שבו עומדים"><polygon points="${(LOT_POLY || [[LOT[0], LOT[1]], [LOT[2], LOT[1]], [LOT[2], LOT[3]], [LOT[0], LOT[3]]]).map(p => `${X(p[0])},${Y(p[1])}`).join(' ')}" class="lot"/>${floors.map(r => `<polygon points="${r.poly.map(p => `${X(p[0])},${Y(p[1])}`).join(' ')}" class="hs"/>`).join('')}<circle cx="${X(at[0])}" cy="${Y(at[1])}" r="110" class="me"/></svg>`;
  return {
    get on() { return on; },
    go() { at ||= start; if (!on) { on = true; sensor = false; H.plot({ x: at[0], z: at[1], see }); H.face(); addEventListener(EV, tilt); camera(); } },
    stop() { if (!on) return; on = false; removeEventListener(EV, tilt); off(); H.plot(null); },
    panel: () => `<div class="pm">${map()}<div><p>נוגעים במפה במקום שבו אתם עומדים. הצפון למעלה.</p><div class="row wr"><button class="chip" data-act="face">${ic('fit')}הבית מולי</button><button class="chip" data-act="see" aria-pressed="${see < 1}">שקוף</button><button class="chip" data-act="shoot">${ic('cam')}צילום</button></div></div></div>${why ? `<p class="fine" style="margin:0">${why}</p>` : ''}`,
    sub: () => sensor ? 'מזיזים את הטלפון ומסתכלים' : 'גוררים כדי להסתכל',
    tap(e, b) { at = [B[2] - (e.clientX - b.left) / b.width * (B[2] - B[0]), B[3] - (e.clientY - b.top) / b.height * (B[3] - B[1])]; H.plot({ x: at[0], z: at[1] }); if (!sensor) H.face(); repaint(); },
    ACT: {
      face() { H.face(); if (sensor) toast('הבית הועבר למרכז המסך'); }, see() { see = see < 1 ? 1 : 0.55; H.plot({ see }); repaint(); },
      async shoot() { const g = H.frame(), c = document.createElement('canvas'), x = c.getContext('2d'), w = c.width = g.width, h = c.height = g.height; if (stream) { const a = video.videoWidth, b = video.videoHeight, k = Math.max(w / a, h / b); x.drawImage(video, (w - a * k) / 2, (h - b * k) / 2, a * k, b * k); } else { x.fillStyle = '#d5dbe2'; x.fillRect(0, 0, w, h); } x.globalAlpha = see; x.drawImage(g, 0, 0); const b = await new Promise(q => c.toBlob(q, 'image/jpeg', 0.9)); try { await share(b, 'הבית על המגרש.jpg', true); } catch (e) { console.warn(e.message); toast('התמונה לא נשמרה. נסו שוב.'); } },
    },
  };
}
