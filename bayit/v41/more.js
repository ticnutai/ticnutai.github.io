// "מה קורה בבית": איפה אנחנו, מה צריך מכם, עדכונים מהשטח, תשלומים ומסמכים. גם החתימה על אישור, ועדכון האפליקציה עצמה.
// השרת עוד לא מכיר את זה: הכול מוסתר, ושאר האפליקציה עובדת כמו קודם.
const money = n => Math.round(n).toLocaleString('he-IL') + ' ₪', day = t => new Date(t).toLocaleDateString('he-IL'), img = m => m.mime.startsWith('image/');
// שם חדר כמו שהמשרד בוחר באתר: "חדר שינה, קומה א׳ (14.2 מ״ר)". השטח השתנה מאז? מספיקים השם והקומה
export const label = (r, F) => `${r.n}, ${F[r.f].n} (${r.area.toFixed(1)} מ״ר)`; const short = t => String(t || '').replace(/ \([\d.]+ מ״ר\)$/, '');
const hex = async b => [...new Uint8Array(await crypto.subtle.digest('SHA-256', b))].map(x => x.toString(16).padStart(2, '0')).join('');
const b64 = b => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result.slice(r.result.indexOf(',') + 1)); r.onerror = () => no(r.error); r.readAsDataURL(b); });

// מסמך להדפסה מתמונה אחת, עמוד רגיל
export async function pdf(jpg, w, h) {
  const e = new TextEncoder(), P = [], at = []; let n = 0; const put = b => { b = typeof b === 'string' ? e.encode(b) : b; P.push(b); n += b.length; }, J = new Uint8Array(await jpg.arrayBuffer()), c = 'q 595 0 0 842 0 0 cm /I Do Q';
  put('%PDF-1.4\n'); const o = (i, ...x) => { at[i] = n; put(`${i} 0 obj\n`); x.forEach(put); put('\nendobj\n'); };
  o(1, '<</Type/Catalog/Pages 2 0 R>>'); o(2, '<</Type/Pages/Kids[3 0 R]/Count 1>>'); o(3, '<</Type/Page/Parent 2 0 R/MediaBox[0 0 595 842]/Contents 4 0 R/Resources<</XObject<</I 5 0 R>>>>>>'); o(4, `<</Length ${c.length}>>stream\n${c}\nendstream`);
  o(5, `<</Type/XObject/Subtype/Image/Width ${w}/Height ${h}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${J.length}>>stream\n`, J, '\nendstream'); const x = n;
  put(`xref\n0 6\n0000000000 65535 f \n${at.slice(1).map(v => String(v).padStart(10, '0') + ' 00000 n \n').join('')}trailer<</Size 6/Root 1 0 R>>\nstartxref\n${x}\n%%EOF`); return new Blob(P, { type: 'application/pdf' });
}

export function make({ Net, D, save, esc, ic, when, toast, repaint, gone, OFF, C, R, FL, STP, BK, X, back, tint, layer, view, waitLines, house, holds }) {
  let files = null, stale = false, build = 0, up = null, all = false; const url = new Map(), busy = new Set(), Q = [];
  const M = () => D.more || {}, has = () => !!D.more, posts = () => M().posts || [], papers = () => M().papers || [], seals = () => M().seals || [], seal = id => seals().find(s => s.id === id), post = id => posts().find(p => p.id === id);
  const media = id => [...posts().flatMap(p => p.pics), ...papers()].find(m => m.id === id), fresh = () => M().app && build && M().app.code > build ? M().app : null;
  const where = m => m?.room && (R().find(q => label(q, FL()) === m.room) || R().find(q => `${q.n}, ${FL()[q.f].n}` === short(m.room))) || null;
  const last = () => posts()[0], isNew = p => !OFF && Date.parse(p.at) > (D.seenPost || 0);

  async function pull() {
    let r; try { r = await Net.more(); } catch (e) { if (/ 404$/.test(e.message) && D.more) { delete D.more; save(); repaint(); } return false; } if (r.gone) return gone();
    if (JSON.stringify(r) !== JSON.stringify(D.more)) { D.more = r; save(); if (!OFF) Net.tidy([...posts().flatMap(p => p.pics), ...papers()].map(m => m.id)); repaint(); } return true;
  }
  /* תמונות ומסמכים: יורדים פעם אחת ונשמרים בטלפון */
  async function blob(m) { if (!url.has(m.id)) url.set(m.id, URL.createObjectURL(await Net.media(m))); return url.get(m.id); }
  async function work() { if (work.on > 1) return; work.on = (work.on || 0) + 1; for (let m; m = Q.shift();) { try { await blob(m); } catch (e) { console.warn(e.message); } busy.delete(m.id); fill(); } work.on--; }
  function fill() { document.querySelectorAll('#app img[data-m]').forEach(e => { const id = e.dataset.m, u = url.get(id); if (u) { if (e.getAttribute('src') !== u) e.src = u; return; } const m = media(id); if (m && !busy.has(id)) { busy.add(id); Q.push(m); work(); } }); }
  const shot = (m, a = '') => `<button class="ph" data-shotm="${m.id}" ${a}><img data-m="${m.id}" alt="${esc(short(m.room) || 'תמונה מהשטח')}">${m.room ? `<small>${esc(short(m.room))}</small>` : ''}</button>`;
  const card = p => `<div class="card up"><button class="tp in" data-post="${p.id}"><span class="grow"><b>${esc(p.t)}</b><small>${day(p.at)}</small></span>${isNew(p) ? '<span class="state ok">חדש</span>' : ''}</button>${p.b ? `<p class="bd">${esc(p.b)}</p>` : ''}${p.pics.length ? `<div class="phs n${Math.min(p.pics.length, 3)}">${p.pics.slice(0, 3).map((m, i) => shot(m, i === 2 && p.pics.length > 3 ? `data-more="+${p.pics.length - 3}"` : '')).join('')}</div>` : ''}</div>`;

  /* שורות בעמוד הבית: איפה אנחנו, ומה העדכון האחרון */
  const lineNow = () => { const s = STP.has() && STP.now(); return s ? `<button class="line" data-scr="now">${ic('list')}<span class="cut">${s.i < 0 ? 'כל השלבים הושלמו' : `שלב ${s.i + 1} מתוך ${s.all}: ${esc(s.n)}`}</span><i>מה קורה</i></button>` : posts().length || papers().length ? `<button class="line" data-scr="now">${ic('list')}מה קורה בבית<i>לפתוח</i></button>` : ''; };
  const linePost = () => { const p = last(); return p && (isNew(p) || Date.now() - Date.parse(p.at) < 12096e5) ? `<button class="line" data-post="${p.id}">${ic('cam')}<span class="cut">${esc(p.t)}, ${day(p.at)}</span><i>${isNew(p) ? 'חדש' : 'לראות'}</i></button>` : ''; };
  const lineApp = () => fresh() ? `<button class="line" data-act="upd">${ic('down')}גרסה חדשה של האפליקציה<i>לעדכן</i></button>` : '';

  const page = () => {
    const s = STP.has() && STP.now(), w = waitLines(), P = M().pay, next = P?.items.find(q => !q.paid), L = posts();
    return `<div class="row hd">${back()}<h1 class="grow">מה קורה בבית</h1>${tint}</div>
    ${s ? `<button class="sum2" data-scr="steps"><div class="rg">${STP.dial(s.c, s.all)}</div><div><b>${s.i < 0 ? 'כל השלבים הושלמו' : esc(s.n)}</b><small>${s.i < 0 ? `${s.c} מתוך ${s.all} שלבים הושלמו` : `שלב ${s.i + 1} מתוך ${s.all}${s.c ? `, ${s.c} הושלמו` : ''}`}</small></div></button>` : ''}
    <h2>מה צריך מכם</h2>${lineApp()}${w || (fresh() ? '' : '<p>אין כרגע שום דבר שמחכה לכם.</p>')}
    ${L.length ? `<h2>עדכונים מהשטח</h2>${(all ? L : L.slice(0, 3)).map(card).join('')}${L.length > 3 && !all ? `<button class="btn two wide" data-act="allposts">כל העדכונים (${L.length})</button>` : ''}` : ''}
    ${P && P.items.length ? `<h2>תשלומים</h2><div class="card pay"><div class="in"><b>${money(P.paid)}</b><small>שולמו מתוך ${money(P.total)}, כולל מע״מ</small><div class="prog"><i style="width:${P.total ? Math.min(100, P.paid / P.total * 100) : 0}%"></i></div>${next ? `<p>התשלום הבא: ${esc(next.n)}, ${money(next.sum - next.got)}</p>` : '<p>הכול שולם. תודה!</p>'}${P.items.map(q => `<div class="pl ${q.paid ? 'd' : ''}"><i>${q.paid ? ic('ok') : ''}</i><span>${esc(q.n)}<small>${q.paid ? `שולם${q.at ? ` ב־${day(q.at)}` : ''}` : q.got > 0 ? `שולם ${money(q.got)}` : 'עוד לא שולם'}</small></span><b>${money(q.sum)}</b></div>`).join('')}</div></div>` : ''}
    ${papers().length + seals().length ? `<h2>מסמכים</h2>${papers().map(m => `<button class="line" data-paper="${m.id}">${ic(img(m) ? 'pics' : 'doc')}<span class="cut">${esc(m.t || m.n)}</span><i>${busy.has(m.id) ? 'מביא…' : day(m.at)}</i></button>`).join('')}${seals().map(q => { const a = C.asks.find(z => D.asks[z.id]?.id === q.id); return `<button class="line" data-seal="${q.id}">${ic('pen')}<span class="cut">אישור חתום${a ? `: ${esc(a.n)}` : ''}</span><i>${day(q.at)}</i></button>`; }).join('')}` : ''}`;
  };

  /* ---------- חתימה ---------- */
  let ink = null;
  const LAY = {
    post: v => { const p = post(v.id); if (!p) return `<div class="pg">${BK()}<h1>העדכון הזה כבר לא מוצג</h1></div>`; return `<div class="pg"><div class="row hd">${BK()}<h1 class="grow">${esc(p.t)}</h1></div><p>${when(Date.parse(p.at))}</p>${p.b ? `<p class="ask">${esc(p.b)}</p>` : ''}<div class="phs one">${p.pics.map(m => shot(m)).join('')}</div></div>`; },
    // תמונה מהשטח. אם ידוע באיזה חדר צולמה, אפשר לראות מתחתיה את אותו חדר בדגם
    shot: v => { const m = media(v.id), r = where(m), S = v.two; return `<div class="view">${BK()}<div class="ttl"><b>${esc(short(m?.room) || m?.t || 'מהשטח')}</b>${m?.at ? `<small>${day(m.at)}</small>` : ''}</div>${X}${S ? `<div class="duo"><figure><img data-m="${m.id}" alt="מהשטח"><figcaption>מהשטח</figcaption></figure><figure>${v.pic ? `<img src="${v.pic}" alt="אותו חדר בדגם">` : '<span>מכין את החדר…</span>'}<figcaption>בדגם</figcaption></figure></div>` : `<div class="pan"><div class="rail"><div data-pan><img data-m="${m?.id}" draggable="false" alt="${esc(short(m?.room) || 'תמונה מהשטח')}"></div></div></div>`}<div class="vbar"><div class="row">${r && house() ? `<button class="chip" data-act="duo" aria-pressed="${!!S}">${ic('swap')}ליד הדגם</button><button class="chip" data-inroom="${r.id}">${ic('walk')}להיכנס לחדר</button>` : `<p>${m?.room ? esc(short(m.room)) : 'תמונה מהבית'}</p>`}</div></div></div>`; },
    sign: v => { const a = C.asks.find(q => q.id === v.id); return `<div class="pg sg"><div class="row hd">${BK()}<h1 class="grow">חתימה</h1></div><p class="ask">${esc(a.n)}: <b>${a.plan ? 'מאשרים את התוכנית' : esc(v.v)}</b></p><label for="signn">שם מלא של מי שחותם</label><input id="signn" maxlength="80" autocomplete="name" value="${esc(D.signer || '')}"><label>חותמים כאן עם האצבע</label><canvas id="signc" aria-label="מקום לחתימה"></canvas><div class="row"><button class="btn two" data-act="unsign">לנקות</button><button class="btn grow" data-act="oksign" disabled>${ic('ok')}חתימה ואישור</button></div><p class="fine">המשרד ואתם מקבלים מסמך עם התאריך ועם מה שאושר.</p></div>`; },
    seal: v => `<div class="pg"><div class="row hd">${BK()}<h1 class="grow">אישור חתום</h1></div>${v.pic ? `<img class="paper" src="${v.pic}" alt="${esc(v.alt)}"><button class="btn wide" data-act="sharedoc">${ic('send')}שמירה או שליחה</button>` : `<p>${v.err ? 'המסמך לא ירד. נסו שוב כשיש רשת.' : 'מכין את המסמך…'}</p>`}</div>`,
    upd: () => { const a = M().app; return `<div class="pg"><div class="row hd">${BK()}<h1 class="grow">גרסה ${esc(a?.name || '')}</h1></div>${a?.notes ? `<p class="ask">${esc(a.notes)}</p>` : ''}<p>ההורדה קטנה, ${((a?.size || 0) / 1e6).toFixed(1)} מגה. הבית, הבחירות וההודעות נשארים כמו שהם.</p>${up?.p !== undefined ? `<div class="prog" role="progressbar" aria-valuenow="${Math.round(up.p * 100)}"><i style="width:${Math.max(4, up.p * 100)}%"></i></div>` : ''}<p class="err" role="alert">${esc(up?.msg || '')}</p><button class="btn wide" data-act="goupd" ${up?.on ? 'disabled' : ''}>${up?.on ? up.p >= 1 ? 'מתקין…' : 'מוריד…' : up?.ask ? 'אישרתי, להמשיך' : 'עדכון עכשיו'}</button></div>`; },
  };
  const sayUp = o => { up = o && { ...up, ...o }; if (view()?.t === 'upd') layer(view()); };
  function board() { // לוח החתימה: קו חלק שמתעבה לאט, דיו כהה על לבן בכל ערכת צבעים
    const c = document.getElementById('signc'), n = document.getElementById('signn'), b = document.querySelector('[data-act=oksign]'); if (!c) { ink = null; return; } const k = 2, w = c.clientWidth, h = c.clientHeight; c.width = w * k; c.height = h * k; const g = c.getContext('2d'); g.scale(k, k); g.lineCap = g.lineJoin = 'round'; g.strokeStyle = '#14233f'; g.lineWidth = 2.6;
    ink = { c, len: 0 }; let p = null, m = null; const at = e => { const r = c.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }, ok = () => b.disabled = !(ink.len > 60 && n.value.trim()); ink.clear = () => { g.clearRect(0, 0, w, h); ink.len = 0; ok(); };
    c.onpointerdown = e => { if (!e.isPrimary) return; n.blur(); try { c.setPointerCapture(e.pointerId); } catch { } p = m = at(e); };
    c.onpointermove = e => { if (!p || !e.isPrimary) return; for (const q of e.getCoalescedEvents?.() || [e]) { const a = at(q), d = Math.hypot(a[0] - p[0], a[1] - p[1]); if (d < 0.8) continue; const z = [(a[0] + p[0]) / 2, (a[1] + p[1]) / 2]; g.beginPath(); g.moveTo(...m); g.quadraticCurveTo(...p, ...z); g.stroke(); p = a; m = z; ink.len += d; } ok(); }; c.onpointerup = c.onpointercancel = () => { p = null; ok(); }; n.oninput = ok; ok();
  }
  // המסמך עצמו: אותו ציור על המסך, בקובץ ובהדפסה
  async function paper(id) {
    const r = await Net.seal(id); if (!r) throw new Error('אין מסמך'); const s = JSON.parse(r.seal), good = await hex(new TextEncoder().encode(r.seal)) === r.sha; await Promise.all(['500 50px Frank', '400 30px Heebo', '500 30px Heebo'].map(f => document.fonts.load(f, 'א'))).catch(() => { });
    const c = document.createElement('canvas'), W = c.width = 1240, H = c.height = 1754, g = c.getContext('2d'), R = W - 130; g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); g.direction = 'rtl'; g.textAlign = 'right'; let y = 330; const t = (x, f, col, X = R) => { g.font = f; g.fillStyle = col; g.fillText(x, X, y); };
    const im = u => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = u; }); try { const l = await im('logo.webp'); g.save(); g.filter = 'brightness(0)'; const w = 330, h = w * l.naturalHeight / l.naturalWidth; g.globalAlpha = 0.85; g.drawImage(l, (W - w) / 2, 90, w, h); g.restore(); } catch { }
    t('אישור חתום', '500 74px Frank', '#241d18'); y += 58; t([s.family && `משפחת ${s.family}`, s.place].filter(Boolean).join(', '), '400 32px Heebo', '#6e6255'); y += 50;
    const wrap = (x, w) => { const L = []; let q = ''; g.font = '500 34px Heebo'; for (const z of String(x).split(/\s+/)) { if (g.measureText(q + ' ' + z).width > w && q) { L.push(q); q = z; } else q = q ? q + ' ' + z : z; } return [...L, q].slice(0, 14); };
    for (const [n, x] of [['הנושא', s.subject], ['מה אושר', s.answer], ['מתי', new Date(s.at).toLocaleString('he-IL', { dateStyle: 'long', timeStyle: 'short', timeZone: 'Asia/Jerusalem' })], ['מי חתם', s.name], ['גרסת התוכניות', s.version], ['הטלפון', s.phone]]) { if (!x) continue; g.strokeStyle = '#dbd0be'; g.lineWidth = 2; g.beginPath(); g.moveTo(130, y); g.lineTo(R, y); g.stroke(); y += 56; t(n, '400 30px Heebo', '#6e6255'); for (const l of wrap(x, 660)) { t(l, '500 34px Heebo', '#241d18', R - 300); y += 46; } y -= 18; }
    g.beginPath(); g.moveTo(130, y); g.lineTo(R, y); g.stroke(); y += 80; t('חתימה', '400 30px Heebo', '#6e6255'); const z = await im('data:image/png;base64,' + r.img), k = Math.min(620 / z.naturalWidth, 230 / z.naturalHeight), w = z.naturalWidth * k, h = z.naturalHeight * k; g.drawImage(z, R - 300 - w, y - 40, w, h); y += h; g.strokeStyle = '#241d18'; g.beginPath(); g.moveTo(R - 300 - 620, y); g.lineTo(R - 300, y); g.stroke(); y += 46; t(s.name, '400 30px Heebo', '#241d18', R - 300);
    y = H - 120; t(good ? 'טביעת המסמך. כל שינוי במסמך משנה אותה:' : 'טביעת המסמך לא תואמת. לפנות למשרד.', '400 24px Heebo', good ? '#6e6255' : '#b3261e'); y += 38; g.direction = 'ltr'; t(r.sha, '400 23px Heebo', '#6e6255');
    const b = await new Promise(q => c.toBlob(q, 'image/jpeg', 0.92)); return { b, w: W, h: H, name: `אישור חתום - ${s.subject}`.replace(/[\\/:*?"<>|]/g, ' '), alt: `${s.subject}: ${s.answer}. חתם: ${s.name}` };
  }
  let doc = null;
  async function openSeal(id, from) { layer({ t: 'seal', id, from }); const mine = v => v?.t === 'seal' && v.id === id; try { doc = await paper(id); if (mine(view())) layer({ ...view(), pic: URL.createObjectURL(doc.b), alt: doc.alt }); } catch (e) { console.warn(e.message); if (mine(view())) layer({ ...view(), err: 1 }); } }
  // קובץ יוצא מהאפליקציה: בטלפון דרך הטלפון עצמו, ובמחשב כהורדה
  async function out(b, name, share) {
    if (!files) { const u = URL.createObjectURL(b), a = document.createElement('a'); a.href = u; if (share) a.download = name; else a.target = '_blank'; a.click(); setTimeout(() => URL.revokeObjectURL(u), 60000); return; }
    for (let i = 0; i < b.size || !i; i += 600000) await files.put({ name, first: !i, b64: await b64(b.slice(i, i + 600000)) }); await files.open({ name, mime: b.type, share: !!share });
  }
  async function openPaper(id) {
    const m = media(id); if (!m) return; if (img(m)) return layer({ t: 'shot', id }); if (busy.has(id)) return; busy.add(id); repaint();
    try { const b = await (await fetch(await blob(m))).blob(); await out(new Blob([b], { type: m.mime }), (m.t || m.n).replace(/[\\/:*?"<>|]/g, ' ').replace(/\.pdf$/i, '') + '.pdf'); } catch (e) { toast(e.message === 'none' ? 'אין בטלפון אפליקציה שפותחת מסמכים להדפסה.' : 'המסמך לא ירד. נסו שוב כשיש רשת.'); } busy.delete(id); repaint();
  }
  async function update() {
    const a = M().app; if (!files || !a || up?.on) return; sayUp({ on: 1, msg: '', p: 0, ask: 0 });
    try {
      for (let i = 0; i < a.parts; i++) { let b; for (let t = 0; ; t++) try { b = await Net.release(a.code, i); if (!b) throw new Error('חסר חלק'); break; } catch (e) { if (t > 1) throw e; await new Promise(q => setTimeout(q, 700 * (t + 1))); } await files.put({ name: 'house.apk', first: !i, b64: b }); sayUp({ p: (i + 1) / a.parts }); }
      for (let said = 0; holds?.(); said = 1) { if (!said) sayUp({ msg: 'העדכון ירד. הוא יותקן אחרי ששולחים או מבטלים את התמונה שמחכה בעמוד התמונות.' }); await new Promise(q => setTimeout(q, 2000)); } sayUp({ msg: '' });
      const r = await files.install({ name: 'house.apk', sha: a.sha, code: a.code }); if (r.ask) sayUp({ on: 0, p: undefined, ask: 1, msg: 'הטלפון מבקש לאשר פעם אחת לאפליקציה להתקין עדכונים. מאשרים בהגדרות שנפתחו, חוזרים לכאן ולוחצים להמשיך.' });
    } catch (e) { console.warn(e.message); sayUp({ on: 0, p: undefined, msg: e.message === 'bad' ? 'הקובץ לא עבר את הבדיקה ולא הותקן. נסו שוב.' : 'ההורדה נעצרה. נסו שוב כשיש רשת.' }); }
  }
  return {
    page, pull, fill, has, out, LAY, seal, lineNow, linePost, lineApp, openSeal, posts,
    room: r => posts().flatMap(p => p.pics.map(m => ({ ...m, at: p.at }))).filter(m => where(m) === r),
    shown(v) { if (v?.t === 'sign') board(); else ink = null; if (v?.t === 'post') { const p = post(v.id); if (p && isNew(p)) { D.seenPost = Math.max(D.seenPost || 0, Date.parse(p.at)); save(); stale = true; } } if (!v && stale) { stale = false; repaint(); } fill(); },
    async connect(f, app) { files = f; f.addListener('install', e => { if (e.phase === 'error') sayUp({ on: 0, p: undefined, msg: e.message }); }); const { store } = f.from ? await f.from().catch(() => ({})) : {}; build = store ? 0 : +(await app.getInfo()).build || 0; repaint(); },
    signed() { const n = document.getElementById('signn').value.trim(), w = 640, h = Math.round(w * ink.c.height / ink.c.width), c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(ink.c, 0, 0, w, h); D.signer = n; return { n, i: c.toDataURL('image/png').split(',')[1] }; },
    ACT: { allposts() { all = true; repaint(); }, unsign() { ink?.clear(); }, upd() { layer({ t: 'upd' }); }, goupd: update, async sharedoc() { try { await out(await pdf(doc.b, doc.w, doc.h), doc.name + '.pdf', true); } catch (e) { console.warn(e.message); toast('המסמך לא נשמר. נסו שוב.'); } }, async duo() { const v = view(), two = !v.two; layer({ ...v, two }); if (!two || v.pic) return; const pic = await house().snap(where(media(v.id)).id); const w = view(); if (w?.t === 'shot' && w.id === v.id) layer({ ...w, pic }); } },
    ON: { post: id => layer({ t: 'post', id }), shotm: id => layer({ t: 'shot', id, from: view()?.t === 'post' ? view() : null }), paper: openPaper, seal: id => openSeal(id, view()) },
  };
}
