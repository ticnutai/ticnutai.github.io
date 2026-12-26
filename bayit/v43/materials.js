// חומרים ומרקמים מצוירים בקוד. גודל כל מרקם בס"מ אמיתיים.
import * as THREE from 'three';
let seed = 7;
const rnd = (a = 1, b) => { seed = (seed * 16807) % 2147483647; const r = seed / 2147483647; return b === undefined ? r * a : a + r * (b - a); };

function tex(size, draw, px = 512) {
  const c = document.createElement('canvas'); c.width = c.height = px; const g = c.getContext('2d'); draw(g, px);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.repeat.set(1 / size, 1 / size); return t;
}
const hsl = (h, s, l) => `hsl(${h} ${s}% ${l}%)`;
const noise = (g, n, a, px, d = 2) => { for (let i = 0; i < n; i++) { g.fillStyle = `rgba(${rnd() > 0.5 ? '255,255,255' : '0,0,0'},${rnd(a)})`; g.fillRect(rnd(px), rnd(px), rnd(1, d), rnd(1, d)); } };
function grain(g, x, y, w, h, H, S, L, vertical) {
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.fillStyle = hsl(H, S, L); g.fillRect(x, y, w, h); g.translate(x, y); if (vertical) { g.rotate(Math.PI / 2); g.translate(0, -w);[w, h] = [h, w]; }
  for (let i = 0; i < h / 1.6; i++) { const yy = rnd(h), a = rnd(0.03, 0.16); g.strokeStyle = `hsla(${H - 4},${S + 8}%,${L - rnd(8, 24)}%,${a})`; g.lineWidth = rnd(0.5, 1.8); g.beginPath(); g.moveTo(0, yy); g.bezierCurveTo(w * 0.3, yy + rnd(-5, 5), w * 0.65, yy + rnd(-5, 5), w, yy + rnd(-3, 3)); g.stroke(); } g.restore();
}
const planks = (H, S, L, rows, gap, vertical) => (g, px) => { const h = px / rows; for (let i = 0; i < rows; i++) { const off = rnd(px * 0.25, px * 0.75); for (const [a, b] of [[0, off], [off, px]]) { const l = L + rnd(-5, 5); vertical ? grain(g, i * h, a, h, b - a, H, S, l, true) : grain(g, a, i * h, b - a, h, H, S, l); g.fillStyle = `rgba(40,25,10,${gap})`; vertical ? (g.fillRect(i * h, a, 1.6, b - a), g.fillRect(i * h, a, h, 1.6)) : (g.fillRect(a, i * h, b - a, 1.6), g.fillRect(a, i * h, 1.6, h)); } } };
const tiles = (H, S, L, n, v, grout) => (g, px) => { const s = px / n; g.fillStyle = grout; g.fillRect(0, 0, px, px); for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { g.fillStyle = hsl(H, S, L + rnd(-v, v)); g.fillRect(i * s + 1.2, j * s + 1.2, s - 2.4, s - 2.4); } noise(g, 5000, 0.05, px); };
const weave = (H, S, L) => (g, px) => { g.fillStyle = hsl(H, S, L); g.fillRect(0, 0, px, px); for (let i = 0; i < px; i += 4) for (let j = 0; j < px; j += 4) { g.fillStyle = `rgba(${(i + j) % 8 ? '0,0,0' : '255,255,255'},${rnd(0.02, 0.11)})`; g.fillRect(i, j, 4, 3); } };
const boucle = (H, S, L) => (g, px) => { g.fillStyle = hsl(H, S, L); g.fillRect(0, 0, px, px); for (let i = 0; i < px * 9; i++) { const d = rnd() > 0.5, x = rnd(px), y = rnd(px), r = rnd(1.5, 4); g.strokeStyle = hsl(H, S, L + (d ? -rnd(3, 9) : rnd(2, 6))); g.globalAlpha = 0.5; g.lineWidth = 1.3; g.beginPath(); g.arc(x, y, r, rnd(6), rnd(6)); g.stroke(); } g.globalAlpha = 1; };
const speck = (H, S, L, v, n = 9000, d = 3) => (g, px) => { g.fillStyle = hsl(H, S, L); g.fillRect(0, 0, px, px); for (let i = 0; i < n; i++) { g.fillStyle = `hsla(${H + rnd(-8, 8)},${S}%,${L + rnd(-v, v)}%,.55)`; g.fillRect(rnd(px), rnd(px), rnd(1, d), rnd(1, d)); } };
const marble = (g, px) => { g.fillStyle = '#f1efec'; g.fillRect(0, 0, px, px); for (let i = 0; i < 16; i++) { g.strokeStyle = `rgba(120,116,118,${rnd(0.05, 0.3)})`; g.lineWidth = rnd(0.5, 3); g.beginPath(); let x = rnd(px), y = 0; g.moveTo(x, y); while (y < px) { x += rnd(-34, 48); y += rnd(18, 50); g.lineTo(x, y); } g.stroke(); } };
const rugT = (a, b) => (g, px) => { weave(...a)(g, px); g.strokeStyle = b; g.lineWidth = 5; for (let i = -1; i < 3; i++) { g.beginPath(); for (let x = 0; x <= px; x += px / 8) g.lineTo(x, i * px / 2 + (x / (px / 8) % 2 ? px / 8 : 0)); g.stroke(); } };

/* אדמה וסביבה שנעלמות אל הרקע. האדמה נשארת רק ליד פני הקרקע וסביב מה שנמצא מתחתיה */
export const uFade = { fA: { value: new THREE.Color() }, fB: { value: new THREE.Color() }, fH: { value: 1 }, fLot: { value: new THREE.Vector4() }, fG: { value: 0 }, fN: { value: 0 }, fD: { value: new THREE.Vector4(0.7, 1.5, 2, 13) }, fMin: { value: Array.from({ length: 20 }, () => new THREE.Vector3()) }, fMax: { value: Array.from({ length: 20 }, () => new THREE.Vector3()) } };
// solid: בציור ישר למסך (כרטיס מסך חלש) האדמה לא משאירה מקום שקוף בתמונה. נקבע לפני הציור הראשון
export const fadeOpt = { solid: false };
function fading(m, soil) {
  const was = m.onBeforeCompile;
  m.onBeforeCompile = (s, r) => { was?.(s, r); Object.assign(s.uniforms, uFade);
    s.vertexShader = s.vertexShader.replace('void main() {', 'varying vec3 vWp;\nvoid main() {').replace('#include <project_vertex>', '#include <project_vertex>\nvWp=(modelMatrix*vec4(transformed,1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('void main() {', `varying vec3 vWp;uniform vec3 fA,fB;uniform float fH,fG;uniform int fN;uniform vec4 fLot,fD;uniform vec3 fMin[20],fMax[20];
void main() {`).replace('#include <tonemapping_fragment>', `{ /* אחרי צביעת פני החתך, אחרת נשארות נקודות בהירות על קצה האדמה */ vec2 q=max(max(fLot.xy-vWp.xz,vWp.xz-fLot.zw),0.);float keep=1.-smoothstep(fD.z,fD.w,length(q));
      ${soil ? 'float d=fG-vWp.y;for(int i=0;i<20;i++){if(i>=fN)break;d=min(d,length(max(max(fMin[i]-vWp,vWp-fMax[i]),0.)));}keep*=1.-smoothstep(fD.x,fD.y,d);' : ''}
      gl_FragColor.a=${fadeOpt.solid ? '1.' : 'keep'};gl_FragColor.rgb=mix(mix(fB,fA,clamp(gl_FragCoord.y/fH,0.,1.)),gl_FragColor.rgb,keep); }
      #include <tonemapping_fragment>`); };
  const key = m.customProgramCacheKey(); m.customProgramCacheKey = () => key + (soil ? 'soil' : 'near') + (fadeOpt.solid ? 'S' : ''); return m;
}
export const uClip = { cap: { value: new THREE.Color('#d9c9b2') } };
// הפן הפנימי של גוף שנחתך נצבע בגוון אחיד, ולכן רהיט שנחתך נראה מלא
function capped(m, own) {
  m.side = THREE.DoubleSide; m.shadowSide = THREE.FrontSide;
  m.onBeforeCompile = s => { s.uniforms.uCap = own || uClip.cap; s.fragmentShader = s.fragmentShader.replace('void main() {', 'uniform vec3 uCap;\nvoid main() {').replace('#include <opaque_fragment>', '#include <opaque_fragment>\n#if NUM_CLIPPING_PLANES > 0\nif(!gl_FrontFacing) gl_FragColor=vec4(uCap,1.);\n#endif'); };
  m.customProgramCacheKey = () => 'cap'; return m;
}
const ashlar = (g, px) => { const n = 8, h = px / n; g.fillStyle = '#a99f8c'; g.fillRect(0, 0, px, px); for (let i = 0; i < n; i++) { let x = -rnd(60); while (x < px) { const w = rnd(60, 170); g.fillStyle = hsl(38 + rnd(-4, 4), 26 + rnd(-6, 6), 74 + rnd(-7, 6)); g.fillRect(x + 1.5, i * h + 1.5, w - 3, h - 3); x += w; } } noise(g, 9000, 0.09, px, 3); };
export function makeMaterials(colors = {}) {
  const S = (color, rough = 0.8, map, ex = {}) => new THREE.MeshStandardMaterial({ color: map ? '#ffffff' : color, roughness: rough, map: map || null, ...ex });
  const M = {
    plaster: S('#f3f1ed', 0.95), oakfloor: S(0, 0.55, tex(120, planks(33, 38, 66, 8, 0.35))), tile: S(0, 0.35, tex(160, tiles(38, 9, 84, 2, 1.3, '#c4bdb1'))), zellige: S(0, 0.22, tex(60, tiles(174, 16, 74, 6, 4, '#e9e7e2'))),
    paver: S(0, 0.9, tex(100, speck(35, 5, 72, 8))), deck: S(0, 0.75, tex(112, planks(27, 34, 47, 8, 0.7, true))), grass: S(0, 1, tex(160, speck(88, 34, 34, 12, 14000, 4))), topsoil: S('#5a4634', 1), soil: S(0, 1, tex(200, speck(30, 18, 56, 6))), conc: S(0, 0.9, tex(160, speck(30, 3, 66, 4))), gravel: S(0, 1, tex(70, speck(220, 4, 88, 7, 9000, 7))), pooltile: S(0, 0.25, tex(50, tiles(186, 34, 66, 8, 6, '#dfe9ea'))), screed: S('#c9c3ba', 1),
    oak: S(0, 0.6, tex(90, (g, px) => grain(g, 0, 0, px, px, 33, 40, 65))), walnut: S(0, 0.55, tex(90, (g, px) => grain(g, 0, 0, px, px, 25, 38, 36))), marble: S(0, 0.22, tex(150, marble)),
    linen: S(0, 0.95, tex(24, weave(38, 14, 76))), accent: S(0, 0.95, tex(24, weave(192, 26, 33))), ochre: S(0, 0.95, tex(24, weave(36, 52, 54))), clay: S(0, 0.95, tex(24, weave(14, 34, 58))), duvet: S(0, 0.98, tex(24, weave(210, 8, 88))), white: S('#f4f3f0', 0.8), towel: S(0, 1, tex(12, weave(192, 16, 62))),
    rug: S(0, 1, tex(110, rugT([38, 16, 82], 'rgba(60,72,80,.55)'))), rug2: S(0, 1, tex(90, rugT([28, 12, 68], 'rgba(255,255,255,.5)'))), black: S('#232326', 0.55), metal: S('#4a4a4d', 0.4, null, { metalness: 0.7 }), chrome: S('#cfd2d6', 0.2, null, { metalness: 0.95 }), chrome2: S('#b9bcc0', 0.36, null, { metalness: 0.75 }), brass: S('#b8935a', 0.3, null, { metalness: 0.9 }),
    cab: S('#dcdad3', 0.6), cabd: S('#44565b', 0.6), gloss: S('#fbfbfa', 0.12), screen: S('#0f1113', 0.14), mirror: S('#dfe6ea', 0.03, null, { metalness: 1 }), mirror2: S('#f2f5f5', 0.1, null, { metalness: 0.3 }), silver: S('#eceae5', 0.26, null, { metalness: 0.62 }), frame: S('#f4f4f2', 0.45), shade: S('#f6ead6', 0.9, null, { emissive: '#ffce8a', emissiveIntensity: 0.15 }), glow: S('#fff3dc', 0.5, null, { emissive: '#ffd9a0', emissiveIntensity: 1 }),
    stone: S(0, 0.95, tex(200, ashlar)), sofa: S(0, 0.97, tex(20, weave(220, 5, 42))), deckwood: S(0, 0.6, tex(90, (g, px) => grain(g, 0, 0, px, px, 22, 48, 42))), curtain: S(0, 0.98, tex(18, weave(38, 16, 74))), gloss2: S('#f1f0ec', 0.5), planter: S('#8f8a84', 0.85), carpaint: S('#8c1a1c', 0.25, null, { metalness: 0.35 }), carglass: S('#1b2126', 0.08), plant: S('#ffffff', 0.9, null, { vertexColors: true, side: THREE.DoubleSide }),
    ...Object.fromEntries(Object.entries(colors).map(([k, c]) => [k, S(c, 0.55)])),
    ngrass: S(0, 1, tex(160, speck(84, 24, 44, 9, 14000, 4))), nwalk: S(0, 0.9, tex(120, tiles(36, 7, 78, 3, 2, '#b9b2a6'))), nkerb: S('#c9c6c0', 0.9), nroad: S(0, 0.95, tex(220, speck(220, 3, 40, 5))),
    bark: S('#6d5a48', 1), stem: S('#5f7a3e', 0.9),
  };
  const thin = ['plant', 'shade', 'glow', 'curtain', 'leaf', 'carglass', 'carpaint', 'c_9a9695', 'c_f7f7ef', 'c_722f2f']; // משטחים דקים: אין להם פנים שצריך למלא
  for (const [k, m] of Object.entries(M)) if (!thin.includes(k)) capped(m); else m.side = THREE.DoubleSide;
  const D = (c, ex) => S(c, 0.9, null, { side: THREE.DoubleSide, ...ex });
  Object.assign(M, {
    leaf: D('#6b8f45'), leafo: D('#93a383'), leaf2: D('#87a055'), grassblade: D('#7a9a48'), linenc: S(0, 0.98, tex(24, weave(38, 14, 84)), { side: THREE.DoubleSide }), waterp: D('#a9d3d6', { roughness: 0.05 }),
    glass: new THREE.MeshStandardMaterial({ color: '#cfe3e6', roughness: 0.03, metalness: 0.1, transparent: true, opacity: 0.17, depthWrite: false, envMapIntensity: 1.6 }),
    water: new THREE.MeshStandardMaterial({ color: '#8cc9cf', roughness: 0.04, transparent: true, opacity: 0.6, depthWrite: false }),
    pool: capped(new THREE.MeshStandardMaterial({ color: '#4fb4c0', roughness: 0.04, transparent: true, opacity: 0.55, depthWrite: false })),
    // צבעי החתך
    cap_wall: S('#2b2b30', 0.9), cap_conc: S('#3c3c43', 0.9), cap_screed: S('#a8a198', 0.95), cap_soil: S(0, 1, tex(200, speck(30, 17, 60, 5))), cap_topsoil: S('#8b7a64', 1), cap_item: S('#d9c4a5', 0.85), cap_metal: S('#4c4c52', 0.7),
  });
  for (const k of ['oak', 'walnut', 'deck']) M['cap_' + k] = S('#c08f5c', 0.8);
  capped(M.npave = S(0, 0.95, tex(140, tiles(24, 7, 57, 6, 2, '#7d756b')))); /* אחרון: המרקמים מצוירים לפי סדר קבוע, וחומר חדש באמצע משנה את כל מה שאחריו */ for (const k of ['soil', 'cap_soil']) fading(M[k], true); for (const k of ['ngrass', 'nwalk', 'nkerb', 'nroad', 'npave', 'cap_topsoil']) fading(M[k]);
  // אור המנורות בערב על הקיר ועל הקרקע (buildWash): מכפיל את הצבע שמתחתיו
  const glowmap = (w, h, f) => { const d = new Uint16Array(w * h * 4); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const X = (x + 0.5) / w * 2 - 1, Y = (y + 0.5) / h * 2 - 1, v = f(X, Y) * Math.min(1, (1 - Math.max(Math.abs(X), Math.abs(Y))) * 6), i = (x + y * w) * 4;[v, v, v, 1].forEach((q, k) => d[i + k] = THREE.DataUtils.toHalfFloat(q)); } const t = new THREE.DataTexture(d, w, h, THREE.RGBAFormat, THREE.HalfFloatType); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t; };
  const wash = (map, power) => new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 0.66, 0.34).multiplyScalar(power), map, vertexColors: true, transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, blending: THREE.CustomBlending, blendSrc: THREE.DstColorFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor });
  M.washw = wash(glowmap(96, 176, (x, y) => { const u = x * 95, w = Math.abs(y * 175) - 12; if (w < 0) return Math.exp(-u * u / 90) * 0.25; const s = 5 + 0.36 * w; return Math.exp(-(u * u) / (s * s)) / (1 + (w / 52) ** 2); }), 9);
  M.washg = wash(glowmap(96, 96, (x, y) => { const r = Math.hypot(x, y) * 150; return Math.max(0, 1 - r / 150) / (1 + (r / 42) ** 2); }), 7);
  // ריהוט: בד, עץ, מתכת ואבן במקום צבע אחיד. לפי קוד הצבע בתיק הבית, ולכן גם תיקים קיימים מקבלים את זה
  const as = (list, f) => list.split(' ').forEach(k => { const m = M['c_' + k], o = {}; if (!m) return; new THREE.Color('#' + k).getHSL(o, THREE.SRGBColorSpace); f(m, Math.round(o.h * 360), Math.round(o.s * 100), Math.round(o.l * 100)); m.needsUpdate = true; }), skin = (m, map, rough, metal = 0) => { if (map) { m.map = map; m.color.set('#ffffff'); } m.roughness = rough; m.metalness = metal; };
  as('968a7a e2d3ba e4d9c7 a0643c a17a5e f0eee9 d8cbb6', (m, h, s, l) => skin(m, tex(11, boucle(h, s, l), 256), 0.97)); as('6e523c b08c62 7d5a3c 5d432d', (m, h, s, l) => skin(m, tex(80, (g, px) => grain(g, 0, 0, px, px, h, s, l)), 0.5));
  as('3b3d40', m => skin(m, null, 0.42, 0.15)); as('be985a', m => skin(m, null, 0.34, 0.5)); as('a8abaf', m => skin(m, null, 0.32, 0.35)); as('e2dfd9', m => skin(m, null, 0.25)); as('f6f5f1', m => Object.assign(m, { transparent: true, opacity: 0.62, depthWrite: false, roughness: 1 }));
  for (const [k, m] of Object.entries(M)) { m.name = k; m.userData = { color: m.color.clone(), map: m.map, em: m.emissiveIntensity, op: m.opacity, rough: m.roughness, metal: m.metalness }; }
  return M;
}
/* חומרים להחלפה: מה שהמשפחה יכולה לנסות על הבית שלה. שם, צבע לדוגמית, וציור */
// חומרים מצולמים (www/mat, המקור: house_system/app/mat). המרקם נטען רק כשבוחרים חומר, והקודם משתחרר. [מפתח, שם, גוון, גודל, חספוס, ציור או null, נתוני החומר]
const PACK = await fetch('mat/list.json').then(r => r.json());
const pack = (g, ids) => ids.split(' ').map(i => PACK.find(q => q.g === g && q.id === i)).filter(Boolean).map(q => [q.id, q.n, q.c, 0, q.rough, null, q]);
// הקבוצות והמפתחות כמו במסך של המשרד (house_system/app/materials.js). opt: שם הקבוצה אצל המשרד. open: פתוחה גם כשהמשרד לא סימן בה כלום
export const SETS = { rail: { n: 'מעקות', opt: 'rail' }, wall: { n: 'קירות חוץ', opt: 'clad', open: 1 }, fence: { n: 'גדר', opt: 'fence' }, floor_live: { n: 'רצפת הסלון', opt: 'floor_live', open: 1 }, floor_bed: { n: 'חדרי שינה', opt: 'floor_bed', open: 1 }, floor_wet: { n: 'חדרי רחצה', opt: 'floor_wet', open: 1 } };
export const FIN = {
  rail: [], wall: pack('wall', 'whiteg creamg grey big lime lime6030 trav flute flow oakslat teakslat aluw champ mouse plaster plastersand'), fence: pack('wall', 'mouse whiteg creamg big lime lime6030 trav flute champ teakslat plaster'),
  floor_live: pack('floor', 'cream versailles stone travf marblegold marblegrey oak oaklight herring walnut woodtile terrazzo micro greystone charcoal'), floor_bed: pack('floor', 'oak oaklight herring walnut woodtile cream stone micro greystone'), floor_wet: pack('floor', 'cream versailles marblegold marblegrey travf terrazzo micro greystone charcoal'),
};
export const packOf = k => k.startsWith('floor') ? 'floor' : 'wall', floorOf = n => /רחצה|שירותי|כביסה|מקלחת|אמבט|מקווה/.test(n) ? 'floor_wet' : /שינה|הורים|ילדים|תינוק|אורחים|ממ״ד|ממ"ד|ארונות/.test(n) ? 'floor_bed' : 'floor_live';
// מה המשפחה רואה בקבוצה: מה שהמשרד סימן, ובלי סימון - הכול בקבוצה פתוחה ושום דבר בקבוצה סגורה
const PLAN = ['now', 'stone0', 'oak0'], ID = { white: 'whiteg', cream: 'creamg' };
export const allowed = (k, opts) => { const o = opts?.[SETS[k].opt], L = FIN[k].filter(q => q[0] !== 'brick'); if (!o) return SETS[k].open ? L : []; const ids = o.filter(q => !PLAN.includes(q)).map(q => packOf(k) === 'wall' && k !== 'rail' && ID[q] || q); return L.filter(q => ids.includes(q[0])); };
FIN.wall.push(['brick', 'לבנים', '#a9664b', 100, 0.95, (g, px) => { const n = 14, h = px / n; g.fillStyle = '#cbbfae'; g.fillRect(0, 0, px, px); for (let i = 0; i < n; i++) for (let j = -1; j < 5; j++) { g.fillStyle = hsl(15 + rnd(-4, 4), 38 + rnd(-6, 6), 46 + rnd(-7, 7)); g.fillRect((j + (i % 2) / 2) * px / 4 + 2, i * h + 2, px / 4 - 4, h - 4); } noise(g, 7000, 0.09, px, 3); }]); // לבנים: מוצג רק למי שכבר בחר בו
/* בחירות שנשמרו לפני החומרים המצולמים עוברות לחומר הקרוב */
export const OLDFIN = { floor: { light: 'cream', grey: 'greystone', marble: 'marblegrey' }, wall: { white: 'plaster', sand: 'plastersand', stone: 'lime6030', wood: 'oakslat' } };
const bmp = new THREE.ImageBitmapLoader(); bmp.setOptions({ imageOrientation: 'flipY' });
async function photo(u, q, color) { const t = new THREE.Texture(await bmp.loadAsync(u)); t.flipY = false; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; t.repeat.set(1 / q.w, 1 / q.h); if (color) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t; }
export async function makeFin(kind, k) {
  const f = FIN[kind].find(x => x[0] === k), q = f?.[6]; if (!f) return null; kind = packOf(kind);
  const m = capped(new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: f[4], metalness: q?.metal || 0 }));
  if (q) { const p = `mat/${kind}_${k}`;[m.map, m.normalMap] = await Promise.all([photo(p + '.webp', q, true), photo(p + '_n.webp', q)]); m.normalScale.setScalar(q.bump); } else m.map = tex(f[3], f[5]);
  m.userData = { color: m.color.clone(), map: m.map, nm: m.normalMap, em: 1, op: 1, rough: f[4], metal: m.metalness }; return m;
}
// חומרי המעקות שאין בבית עצמו
export async function railMat(k) {
  if (k === 'clad') return makeFin('wall', 'whiteg'); const [c, rough, metal] = { alu: ['#4c4e51', 0.5, 0.2], slat: ['#6b4c2c', 0.55, 0] }[k] || [/^c_[0-9a-f]{6}$/i.test(k) ? '#' + k.slice(2) : '#c9c4ba', 0.55, 0];
  const m = capped(new THREE.MeshStandardMaterial({ color: c, roughness: rough, metalness: metal })); m.userData = { color: m.color.clone(), map: null, em: 1, op: 1, rough, metal }; return m;
}
export const dropFin = m => { const u = m.userData; for (const t of [u.map, u.nm]) if (t) { t.dispose(); t.image?.close?.(); } m.dispose(); };
export function setLook(M, look, night) {
  const line = look === 'lines', white = look === 'white', keep = ['glass', 'water', 'pool', 'cap_wall', 'cap_conc'];
  for (const [k, m] of Object.entries(M)) {
    if (k.startsWith('wash')) continue;
    const u = m.userData, glow = k === 'glow' || k === 'shade', a = !!m.map, c = m.vertexColors; m.map = u.map; m.color.copy(u.color); m.roughness = u.rough; m.metalness = u.metal; m.emissiveIntensity = glow ? (night ? (k === 'glow' ? 5 : 1.6) : u.em) : u.em;
    if ((white || line) && !keep.includes(k)) { m.map = null; m.metalness = 0; m.roughness = 0.95; m.color.set(line ? '#ffffff' : k.startsWith('cap_') ? '#8d8a86' : ['walnut', 'cabd', 'screen', 'black'].includes(k) ? '#dcd9d4' : '#f3f1ee'); }
    if (line && k.startsWith('cap_') && !keep.includes(k)) m.color.set('#b8b5b0');
    if (u.nm) m.normalMap = m.map ? u.nm : null;
    if (k === 'plant') m.vertexColors = !(white || line);
    if (a !== !!m.map || c !== m.vertexColors) m.needsUpdate = true; // רק כשסוג החומר באמת השתנה
  }
  uClip.cap.value.set(line ? '#d8d5d0' : white ? '#b9b5af' : '#d9c4a5');
}
