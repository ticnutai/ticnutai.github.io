// מעקות לבחירה (rails/ בתיק הבית, מ-house_system/tools/rail_options.py). כל מעקה מגיע לטלפון רק כשבוחרים בו, ומחליף את המעקות שבתוכנית. בית בלי rails לא מציג את הקבוצה.
import * as THREE from 'three';
import { at, file, demo } from './net.js';
import { railMat } from './materials.js';
const idx = demo() ? '' : at('rails/index.json'); export const RAILS = idx ? await fetch(idx).then(r => r.ok ? r.json() : null).catch(() => null) : null;
export const railList = (RAILS?.options || []).map(([k, n, sub, pic]) => ({ id: 'r' + k, n, sub, s: pic ? at(`rails/${k}.webp`) : '' }));
export function makeRails(root, M, struct) {
  const group = new THREE.Group(), done = new Map(); let want = ''; root.add(group);
  const mat = async m => { if (M[m]) return M[m]; const q = await railMat(m); q.name = m; q.clippingPlanes = M.plaster.clippingPlanes; q.clipIntersection = q.clipShadows = true; return M[m] ??= q; };
  async function open(k) {
    const j = await fetch(await file(`rails/${k}.json`)).then(r => { if (!r.ok) throw new Error('מעקה חסר'); return r.json(); }), s = atob(j.gz), z = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) z[i] = s.charCodeAt(i);
    const b = await new Response(new Blob([z]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(), g = new THREE.Group();
    for (const [m, o, nv, ni] of j.parts) {
      const G = new THREE.BufferGeometry(), set = (n, a, d, w) => G.setAttribute(n, new THREE.BufferAttribute(Float32Array.from(a, v => v / d), w)); set('position', new Int32Array(b, o, nv * 3), 20, 3); set('uv', new Int32Array(b, o + nv * 12, nv * 2), 10, 2); set('normal', new Int8Array(b, o + nv * 20 + ni * 4, nv * 3), 127, 3); G.setIndex(new THREE.BufferAttribute(new Uint32Array(b.slice(o + nv * 20, o + nv * 20 + ni * 4)), 1));
      const me = new THREE.Mesh(G, await mat(m)); me.name = 'railing|' + m; me.castShadow = m !== 'glass' && m !== 'glow'; me.receiveShadow = true; g.add(me);
    } return g;
  }
  const put = g => { group.clear(); if (g) group.add(g); struct.children.forEach(c => { if (c.name.startsWith('rail|')) c.visible = !g; }); };
  // מחזיר אמת כשהבחירה הזו באמת הוצגה. בלי רשת נשאר מה שהיה
  return async id => { want = id; if (!id) { put(null); return true; } const k = id.slice(1); if (!done.has(k)) done.set(k, open(k)); try { const g = await done.get(k); if (want !== id) return false; put(g); return true; } catch (e) { done.delete(k); throw e; } };
}
