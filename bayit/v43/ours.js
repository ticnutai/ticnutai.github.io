// תמונות שנוספות מהטלפון (בקשת המשתמש, 25.12.2026).
// משפחה: "התמונות שלנו". תמונה ומשפט מגיעים למשרד, ולא נכנסים לבד לאלבום. מנהל: תמונה חדשה נכנסת ישר לאלבום, ועל תמונה מהמשפחה הוא מחליט: לאלבום, תשובה, או "ראינו".
// השרת עוד לא מכיר את זה: הכול מוסתר, ושאר האפליקציה עובדת כמו קודם.
const PART = 400000, MAX = 3e6;
const b64 = b => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result.slice(r.result.indexOf(',') + 1)); r.onerror = () => no(r.error); r.readAsDataURL(b); });

// שני עותקים, גדול וקטן, מצוירים מחדש: עולים מהר גם ברשת חלשה, ומקום הצילום שרשום בתוך הקובץ לא יוצא מהטלפון
async function ready(f) {
  let m; try { m = await createImageBitmap(f, { imageOrientation: 'from-image' }); } catch { throw { code: 'type' }; }
  const make = async (side, q) => {
    const k = Math.min(1, side / Math.max(m.width, m.height)), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(m.width * k)); c.height = Math.max(1, Math.round(m.height * k)); const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.imageSmoothingQuality = 'high'; g.drawImage(m, 0, 0, c.width, c.height);
    const to = t => new Promise(z => c.toBlob(z, t, q)); let b = await to('image/webp'); if (b?.type !== 'image/webp') b = await to('image/jpeg'); if (!b) throw { code: 'type' }; return b;
  };
  try { let b; for (const q of [0.82, 0.7, 0.5]) { b = await make(2100, q); if (b.size <= MAX) break; } if (b.size > MAX) throw { code: 'size' }; return { b, s: await make(520, 0.76), type: b.type, ar: m.width / m.height }; } finally { m.close(); }
}

export function make({ Net, D, save, esc, ic, chip, when, toast, repaint, gone, OFF, DEMO, family, by, BK, X, layer, view, settle, show, newer, going = () => false }) {
  // up: תמונה שנבחרה ועוד לא הגיעה, או תמונה של המשפחה שנכנסת לאלבום (fam). ways: פתוחה הבחירה בין צילום לתמונה מהטלפון. ans: תשובה שנכתבת, לכל תמונה בנפרד. del: שאלה לפני מחיקה. act: התמונה שעליה נעשית פעולה
  let up = null, ways = false, all = false, del = null, act = '', stale = false, inp = null, seq = 0, got = 0; const was = new Map(), url = new Map(), ar = new Map(), busy = new Set(), Q = [], $ = i => document.getElementById(i);
  // תשובה שהתחילו לכתוב נשמרת בטלפון: טעינה מחדש, מעבר לבית אחר או סגירת האפליקציה לא מוחקים אותה. rid נשמר גם הוא, כדי שניסיון נוסף לא יישלח פעמיים
  const ans = new Map((Array.isArray(D.ans) ? D.ans : []).filter(q => Array.isArray(q) && typeof q[1]?.t === 'string').map(([id, a]) => [id, { t: a.t, was: a.was, rid: a.rid }]));
  const keepAns = () => { const A = [...ans].filter(([, a]) => a.t.trim()).map(([id, a]) => [id, { t: a.t, was: a.was, rid: a.rid }]); if (A.length) D.ans = A; else delete D.ans; save(); }, draft = p => OFF && !!ans.get(p.id)?.t.trim();
  const L = () => D.pics || [], has = () => Array.isArray(D.pics), find = id => L().find(p => p.id === id), waits = () => OFF ? L().filter(p => p.s === 'sent').length : 0, keep = () => Net.keepPics(L().map(p => p.id)); keep();
  const LOST = 'המשפחה כבר מחקה את התמונה הזאת.', FIRST = 'קודם שולחים או מבטלים את התמונה הזאת', SWITCH = 'בית אחר נפתח עכשיו. מוסיפים את התמונה אחרי שהוא ייפתח.';
  const WHY = { type: 'אי אפשר לפתוח את התמונה הזאת. בוחרים תמונה אחרת.', size: 'התמונה גדולה מדי. בוחרים תמונה אחרת.', full: OFF ? 'המאגר של הבית מלא. מוחקים באתר תמונות ישנות, גם מסל המחזור, ומנסים שוב.' : 'הגעתם למגבלת התמונות. מוחקים תמונה ישנה, או מנסים שוב מחר.', broken: 'התמונה נפגמה בדרך. מנסים שוב.', lost: LOST, net: OFF ? 'התמונה לא נוספה. בודקים את הרשת ומנסים שוב.' : 'התמונה לא נשלחה. בודקים את הרשת ומנסים שוב.' };
  const cut = (t, n) => { const a = [...t]; return a.length > n ? a.slice(0, n - 1).join('').trimEnd() + '…' : t; }; // לפי תווים שלמים, כדי לא לחצות סמל באמצע
  const SAY = p => OFF ? { sent: 'מחכה לתשובה שלכם', seen: 'ראיתם', album: 'באלבום' }[p.s] : { sent: DEMO && p.mine ? 'נשמרה בטלפון' : 'נשלחה למשרד', seen: 'המשרד ראה', album: 'נכנסה לאלבום' }[p.s], mark = p => `<small class="${p.s === 'album' ? 'k' : OFF && p.s === 'sent' ? 'w' : ''}">${p.s === 'album' ? ic('ok') : ''}${SAY(p)}</small>`;
  // תמונה שלי שנבחרה ועוד לא הגיעה לשרת. כל עוד יש כזאת האפליקציה לא נטענת מחדש, ולא מחליפה בית. on: 1 בדרך לשרת, 2 השרת כבר אישר ונשאר רק לרענן.
  // תמונה של המשפחה שנכנסת לאלבום לא נועלת: היא שמורה בשרת בכל מקרה
  const holds = () => !!up && !up.fam && (up.on === 1 || !up.on && (!!up.b || !up.err)), here = id => view()?.t === 'fam' && view().id === id, other = id => view()?.t === 'fam' && view().id !== id;
  const stop = () => { if (!holds()) return false; if (view()?.t !== 'newpic') layer({ t: 'newpic', from: view() }); toast(up.on ? 'התמונה עוד בדרך. מחכים שתגיע, או מבטלים אותה.' : FIRST); return true; };

  // בקשות שהתחילו קודם וענו מאוחר לא מחזירות את הרשימה אחורה
  async function pull() {
    if (!OFF && D.undo?.length) unsend(); const n = ++seq; let r; try { r = await Net.pics(); } catch (e) { if (n > got && / 404$/.test(e.message) && has()) { delete D.pics; save(); repaint(); } return false; } if (r.gone) return gone(); if (n < got) return true; got = n;
    if (JSON.stringify(r.pics) !== JSON.stringify(D.pics)) {
      D.pics = r.pics; keep(); for (const id of [...ans.keys()]) if (!find(id) && !ans.get(id).on) { ans.delete(id); if (here(id)) toast(LOST); } keepAns();
      repaint(); again();
    } else fill(); return true;
  }
  /* התמונות יורדות פעם אחת ונשמרות בטלפון. קודם הקטנה, ובמסך של תמונה אחת גם הגדולה */
  const src = async (p, big) => { const k = (big ? 'b' : 's') + p.id; if (!url.has(k)) url.set(k, URL.createObjectURL(await Net.pic(p, big))); return url.get(k); };
  async function work() { if (work.on > 1) return; work.on = (work.on || 0) + 1; for (let q; q = Q.shift();) { try { await src(q.p, q.big); } catch (e) { console.warn(e.message); } busy.delete(q.k); fill(true); } work.on--; }
  function fill(more) {
    if (up?.on) prog();
    document.querySelectorAll('#app img[data-our]').forEach(e => { const id = e.dataset.our, big = !!e.dataset.big, k = (big ? 'b' : 's') + id, u = url.get(k) || (big && url.get('s' + id)); if (u && e.getAttribute('src') !== u) { e.onload = () => ar.set(id, e.naturalWidth / e.naturalHeight); e.src = u; } const p = !url.has(k) && !busy.has(k) && !(more && e.dataset.no) && find(id); if (!p) return; if (more) e.dataset.no = 1; if (big && !url.has('s' + id) && !busy.has('s' + id)) { busy.add('s' + id); Q.push({ p, k: 's' + id }); } busy.add(k); Q.push({ p, big, k }); work(); });
  }

  /* ---------- בעמוד התמונות ---------- */
  const WAYS = () => ways ? `<div class="ways"><button data-snap="cam">${ic('cam')}לצלם</button><button data-snap="file">${ic('pics')}מהטלפון</button></div>` : '';
  // שורה לתמונה שעוד לא הגיעה. המספר שרץ נכתב אחרי הציור, כדי שהדף שנשמר לא יישאר עם מספר ישן
  const strip = () => !up || up.fam || up.err && !up.b ? '' : `<button class="line ups" data-act="picup"><img src="${up.url}" alt=""><span class="grow"><b ${up.on ? 'data-upsay' : ''}>${up.on ? OFF ? 'מעלה…' : 'שולח…' : up.err ? 'התמונה לא הגיעה' : OFF ? 'התמונה עוד לא נוספה' : 'התמונה עוד לא נשלחה'}</b><small>${esc(cut(OFF ? up.n : up.t, 60))}</small></span><i>${up.on ? '' : up.err ? 'לנסות שוב' : 'להמשיך'}</i></button>`;
  const grid = G => { const n = G.length, S = all ? G : G.slice(0, Math.max(2, waits() + G.filter(p => draft(p) && p.s !== 'sent').length)); return n ? `<div class="g2">${S.map(p => `<button data-ourpic="${p.id}"><img data-our="${p.id}" alt=""><span>${esc(cut(p.t, 70)) || 'תמונה בלי משפט'}${mark(p)}${draft(p) ? '<small class="w">יש תשובה שלא נשלחה</small>' : ''}</span></button>`).join('')}</div>${n > S.length ? `<button class="btn two wide" data-act="allours">כל התמונות (${n})</button>` : ''}` : ''; };
  // full: מוצגים כל סוגי התמונות. בסינון אחר נשארת רק השורה של תמונה שעוד לא הגיעה
  const sect = full => { if (!has()) return ''; if (!full) return !OFF && strip() ? `<section class="our">${strip()}</section>` : ''; if (!OFF) return `<section class="our"><h2>התמונות שלנו</h2><p>${DEMO ? 'תמונה שאהבתם, צילום מהמגרש או רעיון. בבית לדוגמה היא נשארת רק בטלפון.' : 'תמונה שאהבתם, צילום מהמגרש או רעיון. המשרד יראה ויענה.'}</p><button class="btn wide" data-act="addpic" aria-expanded="${ways}">${ic('cam')}הוספת תמונה</button>${WAYS()}${strip()}${grid(L())}</section>`;
    const n = waits(); return L().length ? `<section class="our"><h2>תמונות מהמשפחה</h2><p>${n ? n === 1 ? 'תמונה אחת מחכה לתשובה שלכם.' : `${n} תמונות מחכות לתשובה שלכם.` : 'עניתם על כל התמונות.'}</p>${grid([...L()].sort((a, b) => (b.s === 'sent' || draft(b)) - (a.s === 'sent' || draft(a))))}</section>` : ''; };
  // מנהל: הוספה ישר לאלבום, ליד "בחירת כמה"
  const adder = () => `<div class="row pair"><button class="btn" data-act="addpic" aria-expanded="${ways}">${ic('cam')}הוספת תמונה</button><button class="btn two" data-act="many">בחירת כמה</button></div>${WAYS()}${strip()}`;

  /* ---------- מסכים ---------- */
  const upsay = () => OFF && (up.fam || up.p >= 1) ? 'מכניס לאלבום…' : `${OFF ? 'מעלה' : 'שולח'}… ${Math.round((up.p || 0) * 100)}%`;
  const prog = () => { document.querySelectorAll('[data-upsay]').forEach(e => { e.textContent = upsay(); }); document.querySelectorAll('[data-upbar]').forEach(e => { e.style.width = Math.max(4, (up.p || 0) * 100) + '%'; }); };
  const shape = a => a ? `style="aspect-ratio:${a.toFixed(4)}"` : '', lost = t => `<div class="pg"><div class="row hd">${BK()}<h1 class="grow">${t}</h1></div></div>`;
  const LAY = {
    newpic: () => { const u = up; if (!u) return lost('אין תמונה שמחכה'); const bad = !!u.err && (u.fam ? u.err === 'lost' : !u.b); // אין מה לנסות שוב
      return `<div class="pg nw"><div class="row hd">${BK()}<h1 class="grow">${u.fam ? 'לאלבום של הבית' : 'תמונה חדשה'}</h1></div>${bad && !u.fam ? '' : `<img class="big" decoding="sync" ${shape(u.fam ? ar.get(u.fam) : u.ar)} ${u.fam ? `data-our="${u.fam}" data-big="1"` : `src="${u.url}"`} alt="התמונה שנוספת">`}${bad ? '' : OFF ? `<div><label for="pnm">שם התמונה</label><input id="pnm" class="fld" maxlength="60" autocomplete="off" enterkeyhint="done" placeholder="למשל: המטבח מכיוון הסלון" value="${esc(u.n)}" ${u.on ? 'disabled' : ''}></div><div class="row" role="group" aria-label="איפה זה בבית">${chip('side', 'in', 'בפנים', u.g === 'in')}${chip('side', 'out', 'בחוץ', u.g === 'out')}</div><button class="tg" role="switch" aria-checked="${u.home}" data-act="pichome"><span class="grow"><b>להציג גם בעמוד הראשי</b><small>התמונה תיכנס לתמונות שמתחלפות</small></span><i class="sw"></i></button>` : `<div><label for="pnt">מה תרצו לומר עליה?</label><textarea id="pnt" rows="3" maxlength="300" placeholder="למשל: אהבנו את הספה הזאת. אפשר ככה גם אצלנו?" ${u.on ? 'disabled' : ''}>${esc(u.t)}</textarea></div>`}${u.on && !u.fam ? `<div class="prog" role="progressbar"><i data-upbar style="width:${Math.max(4, (u.p || 0) * 100)}%"></i></div>` : ''}${u.err ? `<p class="err" role="alert">${WHY[u.err]}</p>` : ''}${bad ? '' : `<button class="btn wide" data-act="picgo" ${u.on ? 'disabled' : ''}><span ${u.on ? 'data-upsay' : ''}>${u.on ? upsay() : u.err ? 'לנסות שוב' : OFF ? 'הוספה לבית' : DEMO ? 'שמירה' : 'שליחה למשרד'}</span></button>`}${u.on === 2 || u.fam && (u.on || !bad) ? '' : `<button class="btn two wide" data-act="picno">${bad ? 'סגירה' : 'ביטול'}</button>`}${bad ? '' : `<p class="fine">${OFF ? u.fam ? 'התמונה תופיע מיד גם אצל המשפחה, והיא תקבל התראה.' : 'התמונה תופיע מיד גם אצל המשפחה' : DEMO ? 'בבית לדוגמה שום דבר לא נשלח מהטלפון.' : 'התמונה נשארת ב״תמונות שלנו״. המשרד יכול להכניס אותה לאלבום של הבית.'}</p>`}</div>`; },
    fam: v => { const p = find(v.id); if (!p) return lost('התמונה הזאת כבר לא מוצגת'); const off = act ? 'disabled' : '', mine = act === p.id, w = ans.get(p.id);
      const a = p.s !== 'album' ? '' : by(p.k) ? `<button class="btn two wide" data-pic="${p.k}">${ic('pics')}לראות באלבום</button>` : `<p class="fine" style="margin:0">${newer() ? OFF ? 'כאן היא תופיע באלבום אחרי שהתוכניות החדשות ייפתחו.' : 'היא תופיע באלבום אחרי שתפתחו את התוכניות החדשות.' : 'היא תופיע באלבום בעוד רגע.'}</p>`;
      const top = `<div class="pg"><div class="row hd">${BK()}<h1 class="grow">${OFF ? 'תמונה מהמשפחה' : 'התמונה שלנו'}</h1></div><div class="fam"><button data-bigpic="${p.id}" aria-label="הגדלת התמונה"><img decoding="sync" ${shape(ar.get(p.id))} data-our="${p.id}" data-big="1" alt="${esc(p.t) || 'התמונה'}"></button><div>${p.t ? `<p class="q">״${esc(p.t)}״</p>` : ''}<span class="wh">${OFF ? `משפחת ${esc(family)}, ` : ''}${when(Date.parse(p.at))}</span>`;
      if (!OFF) return `${top}<div class="stt">${mark(p)}</div>${a}${p.s === 'album' ? '' : del === p.id ? `<div class="ways ask1"><p>למחוק את התמונה? אי אפשר להחזיר אותה.</p><div class="row pair"><button class="btn" data-act="okdel" ${off}>${mine ? 'מוחק…' : 'מחיקה'}</button><button class="btn two" data-act="nodel" ${off}>ביטול</button></div></div>` : `<button class="btn two wide" data-act="picdel">${ic('bin')}מחיקה</button>`}</div></div></div>`;
      const say = w ? `<div class="ways ask1"><textarea id="pans" rows="3" maxlength="1500" placeholder="מה לענות? המשפחה תקבל את זה בהודעות" aria-label="תשובה למשפחה" ${w.on ? 'disabled' : ''}>${esc(w.t)}</textarea><div class="row"><button class="btn grow" data-act="sendans" ${w.on ? 'disabled' : ''}>${ic('send')}${w.on ? 'שולח…' : 'שליחה למשפחה'}</button><button class="btn two" data-act="noans" ${w.on ? 'disabled' : ''}>ביטול</button></div></div>` : `<div class="row pair"><button class="btn two" data-act="picans">תשובה למשפחה</button>${p.s === 'sent' ? `<button class="btn two" data-act="picseen" ${off}>${mine ? 'רגע…' : 'ראינו'}</button>` : ''}</div>`;
      return `${top}${p.s === 'sent' ? '' : `<div class="stt">${mark(p)}</div>`}${p.s === 'album' ? a : `<button class="btn wide" data-act="toalbum" ${w?.on ? 'disabled' : ''}>להכניס לאלבום של הבית</button>`}${say}</div></div><p class="fine">${p.s === 'album' ? 'המשפחה רואה שהתמונה נכנסה לאלבום.' : 'המשפחה רואה מה החלטתם. עד שתחליטו, התמונה נשארת רק ב״תמונות שלנו״.'}</p></div>`; },
    bigpic: v => { const p = find(v.id); return p ? `<div class="view">${BK()}<div class="ttl"><b>${OFF ? 'תמונה מהמשפחה' : 'התמונה שלנו'}</b>${p.t ? `<small>${esc(cut(p.t, 40))}</small>` : ''}</div>${X}<div class="pan"><div class="rail"><div data-pan><img data-our="${p.id}" data-big="1" draggable="false" alt="${esc(p.t) || 'התמונה'}"></div></div></div></div>` : lost('התמונה הזאת כבר לא מוצגת'); },
  };
  // אותו מסך מחדש, באותו מקום בגלילה, ועם מה שכבר נכתב
  const redo = focus => { const v = view(); if (!v || !LAY[v.t]) return; const y = document.querySelector('#over .pg')?.scrollTop || 0; layer(v); const p = document.querySelector('#over .pg'); if (p) p.scrollTop = y; if (focus) { const e = $(focus); e?.focus(); e?.scrollIntoView({ block: 'center' }); } }, both = () => { if (view()?.t === 'newpic') { stale = true; redo(); } else repaint(); }; // stale: הדף שמאחורי המסך השתנה, ונבנה מחדש כשחוזרים אליו
  // המסך הפתוח מתאים את עצמו לרשימה ולאלבום החדשים. בזמן שכותבים תשובה הוא לא נבנה מחדש, כדי שהמקלדת לא תיסגר
  const again = () => { const v = view(); if (v?.t === 'fam' && !act && !(ans.has(v.id) && find(v.id))) redo(); };
  document.addEventListener('input', e => { const t = e.target; if (t.id === 'pnm' && up) up.n = t.value; else if (t.id === 'pnt' && up) up.t = t.value; else if (t.id === 'pans' && ans.has(view()?.id)) { ans.get(view().id).t = t.value; stale = true; keepAns(); } });

  /* ---------- הוספה ---------- */
  function free() { if (up?.url) { const u = up.url; setTimeout(() => URL.revokeObjectURL(u), 2000); } up = null; }
  function pick(cam) { if (going()) return toast(SWITCH); if (stop()) return; inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'image/*'; if (cam) inp.setAttribute('capture', 'environment'); inp.onchange = () => { const f = inp.files[0]; inp = null; if (f) take(f); }; inp.click(); }
  async function take(f) {
    free(); ways = false; const u = up = { id: Net.uid(), url: URL.createObjectURL(f), t: '', n: '', g: 'in', home: D.addHome !== false, p: 0, on: 0, err: null }; layer({ t: 'newpic' }); repaint();
    // ההקטנה קורית בזמן שכותבים את השם, ולכן הלחיצה שולחת מיד. המסך לא נבנה מחדש כשהיא נגמרת
    u.ready = ready(f).then(r => { Object.assign(u, r); }, e => { u.err = WHY[e.code] ? e.code : 'type'; u.on = 0; if (up === u) { both(); if (view()?.t !== 'newpic') toast(WHY[u.err]); } });
  }
  // u.off: התמונה בוטלה בזמן שהייתה בדרך. מה שכבר יצא לשרת ממשיך לבד, וכאן עוצרים בשקט
  const twice = async (f, u) => { for (let t = 0; ; t++) try { const r = await f(); if (u?.off) throw { off: 1 }; return r; } catch (e) { if (e?.off || u?.off) throw { off: 1 }; if (t > 1 || / 4\d\d$/.test(e.message)) throw e; await new Promise(q => setTimeout(q, 700 * (t + 1))); if (u?.off) throw { off: 1 }; } };
  // ביטול אחרי שכבר ניסו לשלוח. משפחה: מה שהספיק להגיע למשרד נמחק שם, גם אם הרשת חוזרת רק מאוחר יותר. מנהל: אם התמונה כבר נכנסה לאלבום היא תופיע בו, ואומרים זאת
  async function unsend() { if (unsend.on) return; unsend.on = 1; try { for (const id of [...(D.undo || [])]) { const r = await Net.picDrop(id); if (r?.gone) return; D.undo = (D.undo || []).filter(x => x !== id); if (!D.undo.length) delete D.undo; save(); } } catch { return; } finally { unsend.on = 0; } pull(); }
  const took = u => { if (!OFF) { const drop = () => { (D.undo ||= []).includes(u.id) || D.undo.push(u.id); save(); unsend(); }; drop(); return setTimeout(drop, 8000); /* פעם שנייה: בקשה שיצאה לפני הביטול אולי מגיעה אחריו */ } if (u.sent) { toast('ביטלתם. אם התמונה כבר הספיקה להיכנס לאלבום, היא תופיע בו, ואפשר למחוק אותה שם.'); Promise.all([pull(), settle()]).catch(() => { }); } };
  async function send(u) { // בחלקים. ניתוק באמצע: ממשיכים מהחלק שנעצר
    const n = Math.ceil(u.b.size / PART), small = await b64(u.s), o = await twice(() => Net.picOpen({ p_id: u.id, p_note: u.t.trim() || null, p_mime: u.type, p_size: u.b.size, p_parts: n, p_small: small }), u); if (o.gone) throw { gone: 1 }; if (o.error) throw { code: o.error };
    const have = new Set(o.have); let ok = o.ready; for (let i = 0; i < n && !ok; i++) { if (!have.has(i)) { const s = await b64(u.b.slice(i * PART, (i + 1) * PART)), r = await twice(() => Net.picPart(u.id, i, s), u); if (r.gone) throw { gone: 1 }; if (r.error) { u.id = Net.uid(); throw { code: r.error }; } ok = r.ready; } u.p = (i + 1) / n; if (up === u) prog(); } if (!ok) throw { code: 'net' };
  }
  async function go() {
    const u = up; if (!u || u.on) return; if (OFF && !u.n.trim()) { $('pnm')?.focus(); return toast('כותבים שם לתמונה'); } u.on = 1; u.tried = 1; u.err = null; u.p = 0; both();
    try {
      let r = {}; const n = u.n.trim(); if (!u.fam) { await u.ready; if (u.off || !u.b) return; /* התמונה לא נפתחה, וההסבר כבר על המסך */ await send(u); u.p = 1; if (up === u) prog(); }
      if (OFF) { u.sent = 1; r = await twice(() => Net.picDo(u.fam || u.id, 'album', { p_name: n, p_side: u.g, p_home: u.home }), u); if (r.gone) throw { gone: 1 }; if (r.error) throw { code: r.error }; if (!r.ok) throw { code: u.fam ? 'lost' : 'net' }; if (!u.fam) { D.addHome = u.home; save(); } }
      else await Net.picKeep(u.id, u.b, u.s);
      if (u.off) return; u.on = 2; if (up === u) both(); // השרת אישר: מכאן שום דבר לא הולך לאיבוד, ולכן האפליקציה לא ננעלת בזמן הרענון
      show.skip = r.k; await Promise.all([pull(), OFF && settle()]); show.skip = null; const mine = up === u && view()?.t === 'newpic', k = r.k; // אחרי ההמתנה: בינתיים אולי עברו למסך אחר, או בחרו תמונה נוספת
      was.delete(u.fam); if (up === u) free(); if (mine) { stale = true; layer(null); } else repaint(); if (!OFF) return toast(DEMO ? 'התמונה נשמרה. בבית לדוגמה שום דבר לא נשלח.' : 'התמונה הגיעה למשרד');
      const real = by(k)?.n; toast(r.was && real && real !== n ? `התמונה כבר באלבום, בשם ״${real}״. את השם משנים באתר.` : !real ? newer() ? `״${n}״ נוספה. כאן היא תופיע אחרי שהתוכניות החדשות ייפתחו.` : `״${n}״ נוספה. היא תופיע כאן בעוד רגע.` : u.home ? `״${n}״ נוספה לאלבום ולעמוד הראשי` : `״${n}״ נוספה לאלבום של הבית`);
      if (mine) { if (ans.get(u.fam)?.t.trim()) layer({ t: 'fam', id: u.fam }); /* תשובה שהתחילו לכתוב עוד מחכה */ else if (real) show(k); }
    } catch (e) { show.skip = null; if (e?.off || u.off) return; u.on = 0; if (e?.gone) return gone(); console.warn(e?.message || e?.code); u.err = WHY[e?.code] ? e.code : 'net'; if (up === u) both(); if (view()?.t !== 'newpic') toast(WHY[u.err]); }
  }
  // שם התחלתי מהמשפט הראשון של המשפחה. נקודה בתוך מספר או כתובת לא חותכת אותו
  const guess = t => { const q = t.split(/[.?!](?=\s|$)|\n/).map(x => x.trim()).find(Boolean) || ''; return [...q].length > 60 ? [...q].slice(0, 60).join('').replace(/\s+\S*$/, '') : q; };
  // פעולה אחת בכל פעם. תשובה מאוחרת לא נוגעת במסך אחר, ותשובה שלא הגיעה לא משנה כלום
  async function one(f, good) {
    if (act) return; const id = act = view().id; redo(); let r; try { r = await f(id); } catch (e) { console.warn(e.message); } if (r?.gone) return gone();
    if (!r) { act = ''; again(); return toast('לא נשמר. בודקים את הרשת ומנסים שוב.'); }
    await pull(); act = ''; if (here(id) && r.ok && !ans.has(id)) layer(null); else again(); toast(r.ok ? good : !OFF ? 'המשרד הכניס אותה לאלבום בינתיים. כדי להוריד אותה פונים למשרד.' : other(id) ? 'המשפחה כבר מחקה את התמונה הקודמת, שעליה סימנתם.' : LOST);
  }

  return {
    pull, fill, has, sect, adder, waits, LAY, holds, stop, again,
    // מההתראה. מנהל: תמונה אחת נפתחת מיד, וכמה תמונות נראות יחד. משפחה: כל התמונות, כדי שתיראה גם ישנה שנכנסה לאלבום
    go() { const W = L().filter(p => p.s === 'sent'); if (!OFF) { if (!all && L().length > 2) { all = true; repaint(); } } else if (W.length === 1 && !view()) layer({ t: 'fam', id: W[0].id }); },
    shown(v) {
      if (v?.t !== 'newpic' && up && !up.on) { if (up.fam) { was.set(up.fam, up); up = null; } else if (up.err && !up.b) { free(); stale = true; } } // תמונה שנבחרה נשארת בשורה שבדף, עד ששולחים או מבטלים
      for (const [id, w] of ans) if (!w.on && !w.t.trim() && !here(id)) ans.delete(id);
      if (v?.t !== 'fam') del = null; if (!v && (stale || up)) { stale = false; repaint(); } fill();
    },
    ACT: {
      addpic() { if (going()) return toast(SWITCH); if (stop()) return; ways = !ways; repaint(); }, picup() { layer({ t: 'newpic' }); }, picgo: go, picno() { const u = up; if (!u) return layer(null); if (u.on === 2 || u.on && u.fam) return; u.off = 1; free(); stale = true; layer(null); if (u.tried && !u.fam) took(u); }, pichome() { if (!up || up.on) return; up.home = !up.home; document.querySelector('#over [data-act=pichome]')?.setAttribute('aria-checked', up.home); }, allours() { all = true; repaint(); },
      toalbum() { const p = find(view().id); if (!p) return toast(LOST); if (stop()) return; const w = was.get(p.id); up = { fam: p.id, n: w ? w.n : guess(p.t), t: '', g: w?.g || 'in', home: !!w?.home, on: 0, err: null }; layer({ t: 'newpic', from: view() }); },
      picseen: () => one(id => Net.picDo(id, 'seen'), 'סומן. המשפחה רואה שראיתם.'), picans() { const id = view().id; ans.has(id) || ans.set(id, { t: '' }); redo('pans'); }, noans() { ans.delete(view().id); stale = true; keepAns(); redo(); },
      async sendans() {
        const id = view().id, a = ans.get(id), t = a?.t.trim(); if (!a || a.on) return; if (!find(id)) return toast(LOST); if (!t) return $('pans')?.focus(); if (a.was !== t) { a.was = t; a.rid = Net.uid(); } keepAns(); a.on = 1; redo();
        let r; try { r = await Net.picDo(id, 'answer', { p_reply: a.rid, p_text: t }); } catch (e) { console.warn(e.message); } a.on = 0; if (r?.gone) return gone();
        if (!r) { if (here(id)) redo(); return toast(other(id) ? 'התשובה הקודמת לא נשלחה. היא שמורה בתמונה שלה, ואפשר לנסות שוב.' : 'לא נשלח. התשובה שמורה כאן, ואפשר לנסות שוב.'); } ans.delete(id); stale = true; keepAns(); if (r.ok && !(D.replies || []).some(q => q.id === a.rid)) { (D.replies ||= []).push({ id: a.rid, t: r.body, at: Date.now(), read: false }); save(); }
        await pull(); if (here(id)) redo(); toast(r.ok ? 'התשובה נשלחה למשפחה' : other(id) ? 'התשובה לא נשלחה: המשפחה מחקה את התמונה שעליה עניתם.' : LOST);
      },
      picdel() { del = view().id; redo(); }, nodel() { del = null; redo(); }, okdel: () => one(id => Net.picDrop(id), 'התמונה נמחקה'),
    },
    ON: { snap: k => pick(k === 'cam'), side: k => { if (!up || up.on) return; up.g = k; document.querySelectorAll('#over [data-side]').forEach(e => e.setAttribute('aria-pressed', e.dataset.side === k)); }, ourpic: id => layer({ t: 'fam', id }), bigpic: id => layer({ t: 'bigpic', id, from: view() }) },
  };
}
