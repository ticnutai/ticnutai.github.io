// מאיפה מגיע הבית. עם server.json: מהמשרד, לפי קוד אישי, ונשמר בטלפון. בלעדיו: מהתיקייה house (דף לדוגמה ובדיקות).
let CF = null, urls = null, me = null, mgr = null, had = new Map(); /* איזו גרסה של כל קובץ מחוברת עכשיו לדף */ const KEY = 'bayit-net', MG = 'bayit-manager', $ = i => document.getElementById(i);
export const PRIVACY = 'https://ticnutai.github.io/bayit/privacy.html', demo = () => !!me?.demo;
export const at = p => me?.demo ? 'demo/' + p : urls ? urls.get(p) || '' : 'house/' + p;
export const live = () => !!CF;
export const uid = () => crypto.randomUUID ? crypto.randomUUID() : '10000000-1000-4000-8000-100000000000'.replace(/[018]/g, c => (+c ^ crypto.getRandomValues(new Uint8Array(1))[0] & 15 >> +c / 4).toString(16));

/* ---------- מסך רחב: טלוויזיה ---------- */
// בסטרימר האפליקציה רצה לרוחב. הסימון נקבע כאן, לפני שמשהו מצויר, ומתעדכן אם גודל המסך משתנה
const wideNow = () => !!(window.androidBridge || window.__bayitWide) && innerWidth >= 900 && innerWidth > innerHeight, markWide = () => document.documentElement.classList.toggle('wide', wideNow());
markWide(); addEventListener('resize', markWide);
export const wide = () => document.documentElement.classList.contains('wide');
/* ---------- גרסת הדפדפן: כניסה בקישור ---------- */
// הדף הציבורי מסמן את עצמו (window.__bayitPublic). שם אין חיבור של מנהל: דפדפן אינו טלפון אישי נעול
const WEB = !window.androidBridge, PUBLIC = WEB && !!window.__bayitPublic, codeIn = h => { const d = String(h || '').replace(/\D/g, ''); return d.length === 8 ? d : null; };
// הקוד שבקישור מגיע אחרי הסולמית, כך שהוא לא נשלח לשום שרת. הוא נקרא פעם אחת ונמחק מיד משורת הכתובת. בדף הציבורי זה נעשה עוד לפני שהקוד הזה נטען
let WL = null, enter = null, onBack = null, onLink = null, IGN = false;
export const backs = f => { onBack = f; }, links = f => { onLink = f; if (IGN) { IGN = false; f(); } };
if (WEB) {
  WL = window.__bayitCode || codeIn(location.hash); window.__bayitCode = null; const here = () => location.pathname + location.search;
  // כפתור החזרה של הטלפון, והחלקת החזרה באייפון, חוזרים מסך אחד במקום לצאת מהדף. הדף מחזיק כמה רשומות היסטוריה מדומות מעל הרשומה האמיתית.
  // הן נוספות רק בזמן נגיעה אמיתית, כי דפדפנים מדלגים על רשומות שדף הוסיף לבד. כשאין לאן לחזור: אם יש דף קודם יוצאים אליו, ואם אין חוזרים לרשומה האמיתית והלחיצה הבאה יוצאת כרגיל
  const N = 5; let base = history.state?.base, at = history.state?.bayit || 0, skip = false;
  try { if (base === undefined) { base = history.length; history.replaceState({ bayit: 0, base }, '', here()); } else if (location.hash) history.replaceState(history.state, '', here()); } catch { }
  const fill = e => { if (!e.isTrusted || navigator.userActivation?.isActive === false) return; try { while (at < N) history.pushState({ bayit: ++at, base }, ''); } catch { } };
  addEventListener('popstate', e => {
    const was = at; at = e.state?.bayit || 0; if (skip) { skip = false; return; } if (at > was) return; // קדימה בדפדפן: לא עושים כלום
    let did = false; try { did = !!onBack?.(); } catch (x) { console.warn(x.message); } if (did) return;
    const n = base > 1 ? at + 1 : at; if (n) { skip = at > 0 && base <= 1; at = 0; history.go(-n); }
  });
  for (const k of ['pointerup', 'click', 'keydown']) addEventListener(k, fill, true);
  // קישור שנפתח באותה לשונית, בלי טעינה מחדש: הדפדפן הוסיף רשומה, והיא נספרת כאחת המדומות. במסך הקוד הוא ממולא, ובבית פתוח רק נאמר שהטלפון כבר מחובר
  addEventListener('hashchange', () => { if (!location.hash) return; const q = codeIn(location.hash); try { history.replaceState({ bayit: ++at, base }, '', here()); } catch { } if (!q) return; if (enter) enter(q); else if (me && me.tail !== undefined && me.tail !== q.slice(-2)) onLink?.(); });
}
const keep = v => { me = v; v ? localStorage.setItem(KEY, JSON.stringify(v)) : localStorage.removeItem(KEY); };
const manager = v => { mgr = v; v ? localStorage.setItem(MG, JSON.stringify(v)) : localStorage.removeItem(MG); };
async function rpc(fn, a, ms = 20000) {
  if (a.p_token === 'demo') return (await import('./demo.js')).rpc(fn, a); // הבית לדוגמה לא מדבר עם השרת
  const c = new AbortController(), t = setTimeout(() => c.abort(), ms);
  try { const r = await fetch(`${CF.url}/rest/v1/rpc/${fn}`, { method: 'POST', cache: 'no-store', headers: { apikey: CF.key, Authorization: 'Bearer ' + CF.key, 'Content-Type': 'application/json' }, body: JSON.stringify(a), signal: c.signal }); if (!r.ok) throw new Error(fn + ' ' + r.status); return r.status === 204 ? null : await r.json(); } finally { clearTimeout(t); }
}

/* ---------- הקבצים של הבית בזיכרון הטלפון, לפי טביעת האצבע של כל קובץ ---------- */
const db = (n = 'bayit') => new Promise((ok, no) => { const r = indexedDB.open(n, 1); r.onupgradeneeded = () => r.result.createObjectStore('files'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
const box = async (mode, f, n) => { const d = await db(n); try { return await new Promise((ok, no) => { const t = d.transaction('files', mode), r = f(t.objectStore('files')); t.oncomplete = () => ok(r?.result); t.onerror = t.onabort = () => no(t.error); }); } finally { d.close(); } };
const MIME = { webp: 'image/webp', json: 'application/json', jpg: 'image/jpeg', png: 'image/png' };
// מעקות לבחירה מגיעים רק כשבוחרים בהם, ולא עם כל הבית
const lazy = p => /^rails\/\w+\.json$/.test(p) && p !== 'rails/index.json';
async function grab(f, who = me) {
  const t = await rpc('house_file', { p_token: who.token, p_sha: f.s }, 90000); if (!t) throw new Error('חסר ' + f.p); const b = atob(t), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i);
  if ([...new Uint8Array(await crypto.subtle.digest('SHA-256', u))].map(x => x.toString(16).padStart(2, '0')).join('') !== f.s) throw new Error('פגום ' + f.p); return u;
}
const MIME_OF = f => MIME[f.p.split('.').pop()] || 'application/octet-stream';
const get = async f => { let b = await box('readonly', q => q.get(f.s)).catch(() => null); if (!b) { b = new Blob([await grab(f)], { type: MIME_OF(f) }); box('readwrite', q => q.put(b, f.s)).catch(() => { }); } return b; };
export async function file(p) { const u = at(p), f = !u && me?.files?.find(q => q.p === p); if (!f) return u; const b = await get(f); urls.set(p, URL.createObjectURL(b)); return urls.get(p); }
async function pull(step = () => { }, who = me, quiet, s) { // מוריד רק מה שחסר. הבית מתחלף רק כשהכול הגיע
  s ||= await rpc('house_sync', { p_token: who.token }); if (s.gone) return s;
  const have = new Set(await box('readonly', q => q.getAllKeys())), L = [...new Map(s.files.filter(f => !have.has(f.s) && !lazy(f.p)).map(f => [f.s, f])).values()].sort((a, b) => b.n - a.n), all = L.reduce((a, f) => a + f.n, 0) || 1; let got = 0; step(0);
  const work = async () => { for (let f; f = L.shift();) {
    const u = await grab(f, who); await box('readwrite', q => q.put(new Blob([u], { type: MIME_OF(f) }), f.s)); got += f.n; step(got / all);
  } }; await Promise.all([work(), work(), work()]);
  if (quiet && me?.token !== who.token) return s; // בינתיים נפתח בית אחר
  const now = new Set(s.files.map(f => f.s)), old = me?.token === who.token ? (me.files || []).filter(f => !now.has(f.s)) : []; keep({ ...who, version: s.version, files: s.files });
  if (old.length) box('readwrite', q => old.forEach(f => q.delete(f.s))).catch(() => { }); return s; // מה שירד מהבית יורד גם מהזיכרון של הטלפון
}
async function stored() { // הבית השמור, או כלום אם חסר בו קובץ
  if (me?.demo) return true;
  if (!me?.files) return false; const m = new Map(), need = new Set(me.files.map(f => f.s)), old = [];
  await box('readonly', q => { const r = q.openCursor(); r.onsuccess = () => { const c = r.result; if (!c) return; need.has(c.key) ? m.set(c.key, c.value) : old.push(c.key); c.continue(); }; }); if (me.files.some(f => !m.has(f.s) && !lazy(f.p))) return false;
  if (old.length && !mgr) box('readwrite', q => old.forEach(k => q.delete(k))).catch(() => { }); const u = new Map([...m].map(([k, b]) => [k, URL.createObjectURL(b)])); urls = new Map(me.files.map(f => [f.p, u.get(f.s)])); had = new Map(me.files.map(f => [f.p, f.s])); return true;
}

/* ---------- מסך הקוד ---------- */
const SAY = { code: 'הקוד לא מתאים, או שעבר הזמן שלו. בדקו את הספרות, או בקשו קוד חדש מהמשרד.', wait: 'היו יותר מדי ניסיונות. נסו שוב בעוד שעה.', full: 'כבר מחוברים 8 טלפונים לבית הזה. המשרד יכול לנתק טלפון ישן.', net: 'אין חיבור לשרת. בדקו את הרשת ונסו שוב.' };
import './tap.js';
export const PREV = 'M5 12h14M13 6l6 6-6 6', arrow = (t, a) => `<button type="button" class="rnd prev" ${a} aria-label="${t}"><svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="${PREV}"/></svg></button>`;
const DRAWN = '<svg class="art" viewBox="0 0 360 300" aria-hidden="true"><path d="M-10 262H370M52 262V150h150v112M202 262V104h112v158M52 150v-10h158M202 104V94h120v68M226 94V66h60v28M76 178h40v38H76zM136 178h40v38h-40zM226 128h64v34h-64zM232 262v-66h30v66M96 178v38M156 178v38M258 128v34M278 196h22v26h-22z"/><path class="d" d="M52 292h150M202 292h112M52 286v12M202 286v12M314 286v12M340 104v158M334 104h12M334 262h12"/></svg>';
// בדפדפן המשרד רואה גם שזה דפדפן: שם אין התראות. דפדפן של אנדרואיד מסתיר את שם הדגם (כותב K)
const NAME = () => { const u = navigator.userAgent, m = (u.match(/Android [\d.]+; ([^;)]+?)(?: Build|\)|;)/) || [])[1]; if (!WEB) return m || 'טלפון'; return (/iPhone/.test(u) ? 'אייפון' : /iPad/.test(u) || /Macintosh/.test(u) && navigator.maxTouchPoints > 1 ? 'אייפד' : /Android/.test(u) ? m && m !== 'K' ? m : 'טלפון אנדרואיד' : 'מחשב') + ', בדפדפן'; }, esc = t => String(t ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
// שלושה מסכי קוד: קוד של משפחה (8 ספרות), קוד מנהל בטלפון שחובר כטלפון מנהל (4), ובחירת קוד המנהל בפעם הראשונה (4)
const ASK = {
  code: { n: 8, h: 'הבית שלי', p: 'הקוד נמצא בהודעה שקיבלתם מהמשרד. מקלידים אותו פעם אחת בלבד.', b: 'כניסה לבית', l: 'קוד אישי, 8 ספרות' },
  pin: { n: 4, h: 'כניסת מנהל', p: 'פעם אחת אחרונה. מעכשיו כל הבתים ייפתחו בטלפון הזה בלי קוד.', b: 'כניסה', l: 'קוד מנהל, 4 ספרות' },
};
// כפתור החזרה של הטלפון, כל עוד מסך הקוד פתוח
function keys(f, link) { let h = null, h2 = null, A = null, dead = false; if (window.androidBridge) import('@capacitor/core').then(async m => { A = m.registerPlugin('App'); h = await A.addListener('backButton', f); if (dead) return h.remove(); const L = q => link(/^bayit:\/\/open\/(\d{8})$/.exec(q?.url || '')?.[1]); h2 = await A.addListener('appUrlOpen', L); if (dead) return h2.remove(); L(await A.getLaunchUrl()); }).catch(() => { }); return { exit: () => A?.exitApp(), off() { dead = true; h?.remove(); h2?.remove(); } }; }
function gate(pick) {
  const g = document.createElement('div'); g.id = 'gate'; $('app').append(g); let v = '', msg = sessionStorage.getItem('bayit-msg') || '', busy = false, prev = null; sessionStorage.removeItem('bayit-msg'); const phone = keys(() => prev ? prev() : phone.exit(), q => link(q)); let link = () => { }; const was = onBack; onBack = () => prev ? (prev(), true) : false;
  const top = `${DRAWN}<img class="logo" src="logo.webp" alt="לוגו המשרד">`, pin = q => q === undefined ? mgr?.pin || sessionStorage.getItem('bayit-pin') : q === null ? (sessionStorage.removeItem('bayit-pin'), mgr?.pin && manager({ token: mgr.token, set: 1 })) : sessionStorage.setItem('bayit-pin', q);
  return new Promise(done => {
    const go = async () => { enter = null; onBack = was; sessionStorage.removeItem('bayit-pick'); g.remove(); phone.off(); done(); };
    const home = () => { v = ''; if (!mgr) return ask('code'); if (!mgr.set) return first(); pin() ? list() : ask('pin'); };
    const lost = () => { manager(null); pin(null); if (me?.office) keep(null); msg = 'קוד המנהל נותק מהטלפון הזה. לחיבור מחדש צריך קוד חיבור חדש.'; v = ''; ask('code'); };
    // טלפון של מנהל נפתח בלי קוד (בקשת המשתמש, 24.12). השרת דורש קוד קצר, ולכן הטלפון בוחר אחד בעצמו ושומר אותו. מה שמגן הוא נעילת הטלפון, וניתוק מהמשרד
    const first = async () => {
      const q = String(crypto.getRandomValues(new Uint32Array(1))[0] % 10000).padStart(4, '0'); let r; prev = null; g.innerHTML = `${top}<div class="f"><h1>כל הבתים</h1><p>מחבר את הטלפון…</p></div>`; try { r = await rpc('house_manager_pin', { p_token: mgr.token, p_pin: q }); } catch { r = null; }
      if (r?.ok) { manager({ token: mgr.token, set: 1, pin: q }); return list(); } if (r?.gone) return lost();
      g.innerHTML = `${top}<div class="f"><h1>כל הבתים</h1><p class="err" role="alert">${SAY.net}</p><button class="btn wide">לנסות שוב</button></div>`; g.querySelector('.btn').onclick = first;
    };
    // תשובה משותפת לכל פעולות המנהל: נותק, ננעל, או קוד שגוי
    const bad = r => { if (r.gone) return lost(), true; if (r.error === 'new') { manager({ token: mgr.token }); home(); return true; } if (r.error) { pin(null); msg = { pin: 'הקוד לא נכון.', wait: 'היו יותר מדי טעויות. נסו שוב בעוד רבע שעה.' }[r.error] || SAY.net; v = ''; ask('pin'); return true; } };
    const ask = kind => {
      const K = ASK[kind], cells = () => g.querySelectorAll('.code b').forEach((b, i) => { b.textContent = v[i] || ''; b.classList.toggle('on', document.activeElement === g.querySelector('input') && i === Math.min(v.length, K.n - 1)); });
      g.innerHTML = `${top}<form><h1>${K.h}</h1><p>${K.p}</p><div class="code">${K.n === 8 ? '<b></b>'.repeat(4) + '<s></s>' : ''}${'<b></b>'.repeat(4)}<input inputmode="numeric" autocomplete="one-time-code" aria-label="${K.l}"></div><p class="err" role="alert">${msg}</p><button class="btn wide">${K.b}</button>${mgr?.set && kind !== 'code' ? '<button type="button" class="alt">כניסה עם קוד של לקוח</button>' : ''}${kind === 'code' ? `<button type="button" class="btn two wide" data-demo>אין לכם קוד? לראות בית לדוגמה</button><a class="alt pv" href="${PRIVACY}" target="_blank" rel="noopener">מדיניות הפרטיות</a>` : ''}</form>${mgr?.set && kind === 'code' ? arrow('חזרה לכל הבתים', 'data-prev') : ''}`; const p = g.querySelector('[data-prev]'); prev = p && (() => { msg = ''; home(); }); if (p) p.onclick = prev;
      const i = g.querySelector('input'), b = g.querySelector('.btn'), a = g.querySelector('button.alt'), dm = g.querySelector('[data-demo]'); if (dm) dm.onclick = () => { if (busy) return; keep({ token: 'demo', demo: 1 }); go(); }; i.value = v; b.disabled = v.length !== K.n; cells(); i.onfocus = i.onblur = cells; if (a) a.onclick = () => { msg = ''; v = ''; ask('code'); };
      i.oninput = () => { v = i.value = i.value.replace(/\D/g, '').slice(0, K.n); b.disabled = v.length !== K.n; g.querySelector('.err').textContent = msg = ''; cells(); };
      g.querySelector('form').onsubmit = async e => {
        e.preventDefault(); if (busy || v.length !== K.n) return; busy = true; b.disabled = true; b.textContent = 'בודק את הקוד…'; i.blur(); let r;
        try { r = kind === 'code' ? await rpc('house_open', { p_code: v, p_name: NAME() }) : { ok: true }; } catch { r = { error: 'net' }; } busy = false;
        if (r.token) { keep({ token: r.token, tail: v.slice(-2) }); return load(); } if (r.manager) { if (PUBLIC) { msg = 'חיבור של מנהל נעשה רק מהאפליקציה שבטלפון. לקוד הזה כבר אין תוקף.'; v = ''; return ask(kind); } manager({ token: r.manager }); return home(); }
        if (r.ok) { pin(v); return list(); }
        msg = SAY[r.error] || SAY.net; if (r.error === 'code') v = ''; ask(kind);
      };
    };
    const list = async () => {
      const back = pick && me?.files ? arrow('חזרה לבית הפתוח', 'data-back') : ''; prev = back && go; g.innerHTML = `${top}<div class="f"><h1>כל הבתים</h1><p>טוען את הרשימה…</p></div>${back}`; const hook = () => { const q = g.querySelector('[data-back]'); if (q) q.onclick = go; }; hook();
      let r; try { r = await rpc('house_manager_list', { p_token: mgr.token, p_pin: pin() }); } catch { r = null; }
      if (!r) { g.innerHTML = `${top}<div class="f"><h1>כל הבתים</h1><p class="err" role="alert">${SAY.net}</p><button class="btn wide">לנסות שוב</button></div>${back}`; hook(); g.querySelector('.btn').onclick = list; return; }
      if (bad(r)) return; msg = ''; if (!mgr.pin) { manager({ ...mgr, pin: pin() }); sessionStorage.removeItem('bayit-pin'); }
      g.innerHTML = `${top}<div class="f"><h1>כל הבתים</h1><p>${r.houses.length ? 'בוחרים בית. הוא נפתח כמו שהמשפחה רואה אותו.' : 'עוד לא הועלה אף בית.'}</p><div class="houses">${r.houses.map(h => `<button data-h="${h.id}"><b>משפחת ${esc(h.family)}</b><span>${esc(h.place)}</span>${h.open ? `<i>${h.open === 1 ? 'דבר אחד מחכה' : `${h.open} דברים מחכים`}</i>` : ''}</button>`).join('')}</div><p class="err" role="alert"></p><button type="button" class="alt" data-fam>כניסה עם קוד של לקוח</button></div>${back}`; hook(); g.querySelector('[data-fam]').onclick = () => { if (!busy) { v = ''; ask('code'); } };
      g.querySelectorAll('[data-h]').forEach(q => q.onclick = async () => { if (busy) return; busy = true; q.classList.add('on'); let e; try { e = await rpc('house_manager_enter', { p_token: mgr.token, p_pin: pin(), p_house: q.dataset.h }); } catch { e = null; } busy = false; if (!e || e.error === 'house') { q.classList.remove('on'); g.querySelector('.err').textContent = e ? 'הבית הזה כבר לא זמין.' : SAY.net; return; } if (bad(e)) return; keep({ token: e.token, office: 1, h: q.dataset.h }); load(); });
    };
    const load = async () => { prev = null;
      g.innerHTML = `${top}<div class="f"><h1>מביאים את הבית</h1><p>${WEB ? 'התוכניות, הדגם והתמונות נשמרים בדפדפן, כדי שהפתיחה הבאה תהיה מהירה.' : 'התוכניות, הדגם והתמונות נשמרים בטלפון. אחר כך הכול נפתח גם בלי רשת.'}</p><div class="prog" role="progressbar" aria-valuemin="0" aria-valuemax="100"><i style="width:3%"></i></div><p class="err" role="alert"></p><button class="btn wide" hidden>לנסות שוב</button>${me.office ? '<button type="button" class="alt" hidden>לכל הבתים</button>' : ''}</div>`;
      const p = g.querySelector('.prog'), b = g.querySelector('.btn'), a = g.querySelector('.alt'); b.onclick = load; if (a) a.onclick = home;
      try { const s = await pull(k => { p.firstChild.style.width = Math.max(3, k * 100) + '%'; p.setAttribute('aria-valuenow', Math.round(k * 100)); }); if (s.gone) { const o = me.office; keep(null); if (o) return home(); msg = 'החיבור של הטלפון הזה בוטל. לקוד חדש פונים למשרד.'; return ask('code'); } if (!await stored()) throw new Error('לא נשמר'); go(); } catch (e) { console.warn(e.message); g.querySelector('.err').textContent = 'ההורדה נעצרה. מה שכבר ירד נשמר.'; b.hidden = false; if (a) a.hidden = false; }
    };
    // קישור חיבור מהמשרד: הקוד נכנס לבד. רק בטלפון שעוד לא חובר, וכל קישור פעם אחת
    link = (q, web) => {
      if (!q || me || mgr || busy) return; if (!web) { if (q === localStorage.getItem('bayit-link')) return; localStorage.setItem('bayit-link', q); }
      const i = g.querySelector('form input'), f = g.querySelector('form'); if (!i) return; i.value = q; i.oninput(); if (!web) return f.requestSubmit();
      const p = f.querySelector('p'); if (p) p.textContent = 'הקוד מהקישור כבר כאן. נוגעים ב"כניסה לבית".';
    };
    enter = q => { try { link(q, true); } catch (e) { console.warn(e.message); } }; me && !pick ? load() : home(); if (WL) { const q = WL; WL = null; enter(q); }
  });
}

export async function start() {
  try { const r = await fetch('server.json'); if (r.ok) CF = await r.json(); } catch { }
  if (CF) { window.__wait = 1; try { me = JSON.parse(localStorage.getItem(KEY)); mgr = JSON.parse(localStorage.getItem(MG)); } catch { } if (PUBLIC && (mgr || me?.office)) { manager(null); keep(null); } if (WL && me?.demo) keep(null);
    let ok = false; try { ok = await stored(); } catch { } const pick = mgr && sessionStorage.getItem('bayit-pick'); if (WL && ok && !pick) { IGN = !!me && !me.demo && me.tail !== undefined && me.tail !== WL.slice(-2); WL = null; } if (!ok || pick) await gate(pick); navigator.storage?.persist?.().catch(() => { }); }
  return (await fetch(at('content.json'))).json();
}
// מנהל: רואה את הבית כמו המשפחה, בלי לאשר במקומה. houses חוזר לרשימת כל הבתים
export const office = () => !!me?.office;
// מנהל: החלפת בית מתוך הבית הפתוח. הבית הנוכחי נשאר עד שהחדש הגיע כולו, ולכן ניתוק באמצע לא מאבד כלום
export const homeId = () => me?.h || '';
export const known = () => { try { return JSON.parse(localStorage.getItem('bayit-homes')) || {}; } catch { return {}; } };
export const needPin = () => !!mgr && !mgr.pin; // טלפון שחובר לפני 1.6.1: הקוד הקצר מוקלד פעם אחת אחרונה
export async function homes() { if (!mgr?.pin) return null; const r = await rpc('house_manager_list', { p_token: mgr.token, p_pin: mgr.pin }); if (!r?.houses) return null; localStorage.setItem('bayit-homes', JSON.stringify({ ...known(), L: r.houses })); return r.houses; }
export const thumb = (id, u, k) => localStorage.setItem('bayit-homes', JSON.stringify({ ...known(), T: { ...known().T, [id]: u }, B: { ...known().B, [id]: k } }));
export const isHome = id => { if (me?.office && !me.h) keep({ ...me, h: id }); };
export async function swap(id, step) { const e = await rpc('house_manager_enter', { p_token: mgr.token, p_pin: mgr.pin, p_house: id }); if (!e?.token) throw new Error('הבית לא נפתח'); const s = await pull(step, { token: e.token, office: 1, h: id }); if (s.gone) throw new Error('הבית לא נפתח'); }
export const houses = () => { sessionStorage.setItem('bayit-pick', 1); location.reload(); };
// האם יש גרסה חדשה, ומה כבר נענה מהטלפונים האחרים של המשפחה
// pics: השתנו רק תמונות. אותם קבצים של תוכניות, ובקובץ התוכן אותם טקסטים, נושאים לאישור וחומרים. כל שינוי אחר הוא תוכניות חדשות, והמשפחה פותחת אותן בעצמה
// keys: התמונות והסרטונים שיש עכשיו במשרד. כשהתוכן החדש לא הגיע, הבדיקה הבאה תנסה שוב
const plans = L => (L || []).filter(f => f.p !== 'content.json' && !f.p.startsWith('img/')).map(f => f.p + f.s).sort().join();
const flat = v => Array.isArray(v) ? v.map(flat) : v && typeof v === 'object' ? Object.fromEntries(Object.keys(v).sort().map(k => [k, flat(v[k])])) : v;
const words = ({ photos, show, films, ...c }) => JSON.stringify(flat(c)), content = async L => JSON.parse(await (await get(L.find(f => f.p === 'content.json'))).text());
export const version = () => me?.version || 0;
export async function sync() {
  const s = await rpc('house_sync', { p_token: me.token }), L = me.files; if (s.gone || s.version === me.version) return { ...s, newer: false };
  try { const [a, b] = await Promise.all([content(s.files), content(L)]); return { ...s, newer: true, show: a.show, keys: [...a.photos, ...(a.films || [])].map(p => p.k), pics: plans(s.files) === plans(L) && words(a) === words(b) }; } catch { return { ...s, newer: false }; }
}
export const update = pull;
// השתנו רק תמונות: מוריד את החדשות ברקע, מחבר אותן לדף הפתוח בלי להחליף מה שכבר מוצג, ומחזיר את התוכן החדש. s: מה שהמשרד ענה בבדיקה
export async function renew(s) {
  if (s.version <= me.version) return null; const t = me.token, still = () => { if (me?.token !== t) throw new Error('נפתח בית אחר'); }; await pull(undefined, me, true, s); still();
  const F = me.files, L = F.filter(f => !lazy(f.p) && had.get(f.p) !== f.s), B = await Promise.all(L.map(get)); still();
  for (const p of [...urls.keys()]) if (!F.some(f => f.p === p)) urls.delete(p); L.forEach((f, i) => urls.set(f.p, URL.createObjectURL(B[i]))); had = new Map(F.map(f => [f.p, f.s]));
  return (await fetch(at('content.json'))).json();
}
export const door = () => ({ url: CF.url, key: CF.key, token: me.token });
export const steps = () => rpc('house_steps', { p_token: me.token });
export const mine = (task, done) => rpc('house_step_mine', { p_token: me.token, p_task: task, p_done: done });
export const docOpen = a => rpc('house_doc_open', { p_token: me.token, ...a });
export const docPart = (id, n, b) => rpc('house_doc_part', { p_token: me.token, p_id: id, p_n: n, p_b64: b }, 60000);
export const wa = task => rpc('house_step_wa', { p_token: me.token, p_task: task });
export const answer = (task, state, missing) => rpc('house_manager_step', { p_token: me.token, p_task: task, p_state: state, p_missing: missing || null });
export const due = (task, d, r3, r0) => rpc('house_manager_due', { p_token: me.token, p_task: task, p_due: d, p_rem3: r3, p_rem0: r0 }); // מנהל קובע תאריך יעד למשימה, ואילו תזכורות המשפחה תקבל
export async function docGet(d) { const P = []; for (let n = 0; n < d.parts; n++) { const t = await rpc('house_doc_get', { p_token: me.token, p_id: d.id, p_n: n }, 90000); if (!t) throw new Error('חסר חלק'); const b = atob(t), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); P.push(u); } const b = new Blob(P, { type: d.mime }); if (b.size !== d.size) throw new Error('הקובץ נפגם'); return b; }
export const docDrop = id => rpc('house_doc_drop', { p_token: me.token, p_id: id });
// הודעות: מה שהמשפחה ראתה, ותשובה של המשרד מטלפון המנהל
// מנהל: תמונות יורדות מהאפליקציה בכל הטלפונים, ואם ביקש גם מהאתר
export const off = (keys, site) => rpc('house_manager_off', { p_token: me.token, p_keys: keys, p_site: !!site });
// מנהל: אילו תמונות מתחלפות בעמוד הראשי, בכל הטלפונים
export const star = (keys, on) => rpc('house_manager_star', { p_token: me.token, p_keys: keys, p_on: !!on });
// תמונות שהמשפחה או מנהל מוסיפים מהטלפון. big: התמונה הגדולה. נשמרות בטלפון, ויורדות מהזיכרון כשהן כבר לא ברשימה
let PICS = new Set(); const PK = (b, id) => `pic-${me?.h || ''}-${b ? 'b' : 's'}-${id}`, bytes = t => Uint8Array.from(atob(t), c => c.charCodeAt(0));
export const pics = () => rpc('house_pics', { p_token: me.token });
export const picOpen = a => rpc('house_pic_open', { p_token: me.token, ...a }, 60000);
export const picPart = (id, n, b) => rpc('house_pic_part', { p_token: me.token, p_id: id, p_n: n, p_b64: b }, 60000);
export const picDrop = id => rpc('house_pic_drop', { p_token: me.token, p_id: id });
export const picDo = (id, what, more) => rpc('house_manager_pic', { p_token: me.token, p_id: id, p_do: what, ...more });
export async function pic(p, big) {
  const id = PK(big, p.id), have = await box('readonly', q => q.get(id), 'bayit-media').catch(() => null); if (have) return have; const P = [];
  for (const n of big ? [...Array(p.parts).keys()] : [-1]) { const t = await rpc('house_pic_get', { p_token: me.token, p_id: p.id, p_n: n }, 90000); if (!t) throw new Error('חסר חלק'); P.push(bytes(t)); }
  const b = new Blob(P, { type: p.mime }); if (big && b.size !== p.size) throw new Error('הקובץ נפגם'); box('readwrite', q => q.put(b, id), 'bayit-media').catch(() => { }); return b;
}
export const picKeep = (id, b, s) => box('readwrite', q => { q.put(b, PK(1, id)); q.put(s, PK(0, id)); }, 'bayit-media').catch(() => { });
export const keepPics = ids => { PICS = new Set(ids.flatMap(i => [PK(1, i), PK(0, i)])); const mine = PK(1, '').slice(0, -2); box('readwrite', q => { const r = q.getAllKeys(); r.onsuccess = () => r.result.forEach(k => k.startsWith(mine) && !PICS.has(k) && q.delete(k)); }, 'bayit-media').catch(() => { }); };
export const seen = ids => rpc('house_seen', { p_token: me.token, p_ids: ids });
export const reply = (id, t) => rpc('house_manager_reply', { p_token: me.token, p_id: id, p_body: t });
// עדכונים, מסמכים, תשלומים וגרסאות. תמונה או מסמך שירדו פעם אחת נשארים בטלפון, במחסן נפרד מהבית
export const more = () => rpc('house_more', { p_token: me.token });
export const seal = id => rpc('house_seal_get', { p_token: me.token, p_id: id });
export const release = (code, n) => rpc('house_release_get', { p_token: me.token, p_code: code, p_n: n }, 90000);
export async function media(m) {
  const have = await box('readonly', q => q.get(m.id), 'bayit-media').catch(() => null); if (have) return have; const P = [];
  for (let n = 0; n < m.parts; n++) { const t = await rpc('house_media_get', { p_token: me.token, p_id: m.id, p_n: n }, 90000); if (!t) throw new Error('חסר חלק'); const b = atob(t), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); P.push(u); }
  const b = new Blob(P, { type: m.mime }); if (b.size !== m.size) throw new Error('הקובץ נפגם'); box('readwrite', q => q.put(b, m.id), 'bayit-media').catch(() => { }); return b;
}
// סרטון: יורד רק כשפותחים אותו, ונשאר בטלפון כל עוד המשרד מציג אותו
let FILMS = new Set(); const fid = f => 'film-' + f.film.parts[0].slice(0, 20); export const films = L => { FILMS = new Set(L.map(fid)); };
export async function film(f, step = () => { }) {
  const id = fid(f), have = await box('readonly', q => q.get(id), 'bayit-media').catch(() => null); if (have) return have; const P = []; for (const [i, s] of f.film.parts.entries()) { step(i / f.film.parts.length); P.push(await grab({ s, p: 'film.mp4' })); }
  const b = new Blob(P, { type: 'video/mp4' }); if (b.size !== f.film.size) throw new Error('הקובץ נפגם'); box('readwrite', q => q.put(b, id), 'bayit-media').catch(() => { }); return b;
}
export const tidy = ids => box('readwrite', q => { const r = q.getAllKeys(); r.onsuccess = () => r.result.forEach(k => ids.includes(k) || FILMS.has(k) || PICS.has(k) || q.delete(k)); }, 'bayit-media').catch(() => { });
export const say = L => rpc('house_say', { p_token: me.token, p_items: L });
export async function leave(msg, tell) { if (tell) await rpc('house_leave', { p_token: me.token }); keep(null); await box('readwrite', q => q.clear()).catch(() => { }); await box('readwrite', q => q.clear(), 'bayit-media').catch(() => { }); if (msg) sessionStorage.setItem('bayit-msg', msg); location.reload(); }
