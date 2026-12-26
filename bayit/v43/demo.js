// בית לדוגמה: כל מה שהמשרד מחזיר, רק מהטלפון עצמו. שום דבר לא יוצא לרשת, והכול נמחק כשיוצאים מהבית.
const K = 'bayit-demo', DAY = 864e5, ago = d => new Date(Math.floor(Date.now() / DAY) * DAY - d * DAY + 3e7).toISOString(), RID = '0d000000-0000-4000-8000-0000000000';
const S = () => { try { return { mine: {}, docs: {}, seals: {}, ...JSON.parse(localStorage.getItem(K) || '{}') }; } catch { return { mine: {}, docs: {}, seals: {} }; } }, keep = s => { try { localStorage.setItem(K, JSON.stringify(s)); } catch { } };
const FILES = { m1: 'img/liv.webp', m2: 'img/garden.webp', m3: 'img/kit.webp', p1: 'paper/sample.pdf', q1: 'img/kids.webp', q2: 'img/entry.webp' }, got = new Map(), PART = 300000;
const file = async k => { if (!got.has(k)) got.set(k, new Uint8Array(await (await fetch('demo/' + FILES[k])).arrayBuffer())); return got.get(k); };
const b64 = u => { let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192)); return btoa(s); };
const med = async (k, room, t, mime = 'image/webp') => { const n = (await file(k)).length; return { id: k, room, t, mime, size: n, parts: Math.ceil(n / PART) }; };
const hex = async t => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)))].map(x => x.toString(16).padStart(2, '0')).join('');
const step = (id, n, side, state, o = {}) => ({ id, n, side, state, docs: [], sent: ago(6), ...o });

const F = {
  house_sync: () => ({ version: undefined, files: [], answers: [], replies: [{ id: RID + '01', t: 'שלום, זה בית לדוגמה. אפשר לנסות כאן הכול: לאשר, לכתוב, לחתום ולצרף קובץ. שום דבר לא נשלח מהטלפון.', at: ago(1), read: false }] }),
  house_steps() {
    const inDays = n => { const d = new Date(); d.setDate(d.getDate() + n); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
    const s = S(), mine = q => ({ ...q, docs: s.docs[q.id] || q.docs, ...(s.mine[q.id] ? { state: 'client', mine: s.mine[q.id] } : {}) }), st = (id, n, done, steps = []) => ({ id, n, done, steps: steps.map(mine) });
    return { tracks: [{ id: 'permit', n: 'היתר בנייה', stages: [
      st('s1', 'תיק מידע', true, [step('t1', 'בקשה לתיק מידע', 'office', 'ok', { ok: ago(90) }), step('t2', 'מפת מדידה', 'client', 'ok', { ok: ago(84), doc: true })]),
      st('s2', 'תכנון הבית', true, [step('t3', 'תוכניות הקומות', 'office', 'ok', { ok: ago(40) })]),
      st('s3', 'הגשה לוועדה', false, [step('t4', 'תמונה של המגרש מהרחוב', 'client', 'sent', { ask: 'תמונה אחת ברורה, ביום.', doc: true, due: inDays(5), rem: [true, true] }), step('t5', 'צבע הקירות מבחוץ', 'client', 'missing', { missing: 'לכתוב לנו איזה גוון בחרתם', doc: false }), step('t6', 'הגשת הבקשה', 'office', 'sent', { due: inDays(12), rem: [true, true] })]),
      st('s4', 'החלטת הוועדה', false), st('s5', 'תשלומים ואישורים', false), st('s6', 'קבלת ההיתר', false)] }] };
  },
  async house_more() {
    const s = S(); return {
      posts: [{ id: 'u1', t: 'הדגם של הבית מוכן', b: 'אפשר להסתובב בסלון ובמטבח, ולראות את הבית מהגינה.\nכתבו לנו מה תרצו לשנות.', at: ago(2), pics: [await med('m1', 'סלון, קומת קרקע (24.6 מ״ר)', ''), await med('m2', 'מבחוץ', '')] }, { id: 'u2', t: 'סיימנו את תוכנית המטבח', b: 'הוספנו אי עם שלושה מקומות ישיבה.', at: ago(16), pics: [await med('m3', 'מטבח ופינת אוכל, קומת קרקע (25.1 מ״ר)', '')] }],
      papers: [{ ...await med('p1', null, 'רשימת חדרים לדוגמה', 'application/pdf'), n: 'sample.pdf', at: ago(9) }], seals: Object.entries(s.seals).map(([id, q]) => ({ id, by: q.name, at: q.at, sha: q.sha })),
      pay: { total: 30000, paid: 18000, items: [{ n: 'תחילת עבודה', sum: 9000, got: 9000, paid: true, at: ago(95) }, { n: 'סיום התכנון', sum: 9000, got: 9000, paid: true, at: ago(38) }, { n: 'הגשה לוועדה', sum: 12000, got: 0, paid: false, at: null }] }, app: null };
  },
  async house_say(a) {
    const s = S(), at = new Date().toISOString();
    for (const q of a.p_items) if (q.sign) { const seal = JSON.stringify({ family: 'ישראלי', place: 'בית לדוגמה', subject: q.title, answer: q.body, name: q.sign.n, at, version: 'בית לדוגמה', phone: 'הטלפון הזה' }); s.seals[q.id] = { name: q.sign.n, at, seal, img: q.sign.i, sha: await hex(seal) }; } keep(s); return { at, ids: a.p_items.map(q => q.id) };
  },
  house_seal_get: a => S().seals[a.p_id] || null,
  house_step_mine(a) { const s = S(); if (a.p_done) s.mine[a.p_task] = new Date().toISOString(); else delete s.mine[a.p_task]; keep(s); return { ok: true }; },
  house_doc_open(a) { F.up = { ...a }; return { have: [], ready: false }; },
  house_doc_part(a) { const u = F.up; if (!u || a.p_n < u.p_parts - 1) return { ready: false }; const s = S(); (s.docs[u.p_task] ||= []).push({ id: u.p_id, n: u.p_name, size: u.p_size, at: new Date().toISOString() }); s.mine[u.p_task] = new Date().toISOString(); keep(s); return { ready: true }; },
  house_doc_drop(a) { const s = S(); for (const k in s.docs) s.docs[k] = s.docs[k].filter(d => d.id !== a.p_id); keep(s); return { ok: true }; },
  house_seen: () => ({ ok: true }),
  // התמונות שהמשפחה מוסיפה: שתי דוגמאות, ומה שמוסיפים כאן נשאר בטלפון
  async house_pics() { const s = S(), one = async (k, t, d, st, a) => { const n = (await file(k)).length; return { id: k, t, at: ago(d), s: st, mime: 'image/webp', size: n, parts: Math.ceil(n / PART), k: a || null }; }; return { pics: [...(s.pics || []), ...(await Promise.all([one('q1', 'ככה דמיינו את חדר הילדים', 3, 'album', 'kids'), one('q2', 'אפשר עציצים כאלה ליד הדלת?', 5, 'seen')])).filter(p => !(s.nopic || []).includes(p.id))] }; },
  house_pic_open(a) { F.pic = { ...a }; return { have: [], ready: false }; },
  house_pic_part(a) { const u = F.pic; if (!u || a.p_n < u.p_parts - 1) return { ready: false }; const s = S(); (s.pics ||= []).unshift({ id: u.p_id, t: u.p_note || '', at: new Date().toISOString(), s: 'sent', mime: u.p_mime, size: u.p_size, parts: u.p_parts, k: null, mine: 1 }); keep(s); return { ready: true }; },
  async house_pic_get(a) { const u = a.p_id.length < 5 ? await file(a.p_id) : null; return u && b64(a.p_n < 0 ? u : u.subarray(a.p_n * PART, (a.p_n + 1) * PART)); },
  house_pic_drop(a) { const s = S(); s.pics = (s.pics || []).filter(p => p.id !== a.p_id); if (a.p_id.length < 5) (s.nopic ||= []).push(a.p_id); keep(s); return { ok: true }; },
  async house_media_get(a) { const u = await file(a.p_id); return b64(u.subarray(a.p_n * PART, (a.p_n + 1) * PART)); },
  house_leave() { localStorage.removeItem(K); return null; },
};
export const rpc = async (fn, a) => { if (!F[fn]) throw new Error('לא קיים בבית לדוגמה: ' + fn); return F[fn](a); };
