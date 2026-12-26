// מנוע הבית לטלפון: אותו דגם מרוויט ואותן מידות כמו בדף החתכים, בלי לוח הבקרה. המסכים קוראים לו דרך createHouse.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { LOT_POLY, rooms, labelsOnly, hasFurn, HEIGHTS, items, colors, W, D, LOT, FLOORS, ELEV, axOf, SOLIDS, buildStruct, buildWash, buildItems, showItems, capsAt, deep, GRADE, safe, MODES, PHOTO, OUT } from './model.js';
import { at } from './net.js';
import { makeMaterials, makeFin, dropFin, uFade, fadeOpt, setLook, floorOf } from './materials.js';
import { makeRails } from './rails.js';
import { march, clear, pose, roomOf, outside } from './walk.js';
import { build, render as drawDims, PLAIN, planOf } from './dims.js';

export { rooms, labelsOnly, hasFurn, FLOORS, MODES, OUT, LOT, LOT_POLY };
export { walkable } from './walk.js';
export { FIN, OLDFIN, SETS, allowed, packOf, floorOf } from './materials.js';
export { railList } from './rails.js';
// גדר שאפשר להחליף: קירות טיח בחצר שעולים מעל הקרקע. יש רק בבית שיש בו כאלה
const FENCE = SOLIDS.filter(s => s.k === 'site' && s.b[4] > GRADE + 90 && s.b[4] < GRADE + 260 && s.f.some(f => f[0] === 'plaster')).map(s => s.b); export const hasFence = FENCE.length > 0;
export const hasPhoto = m => !!PHOTO[m];

const CABS = items.filter(i => i.inn), cabin = (f, x, z) => CABS.find(i => i.f === f && x > i.inn[0] && x < i.inn[2] && z > i.inn[1] && z < i.inn[3]); // תא המעלית בכל קומה
export function createHouse(stage, { onRoom = () => { }, onStep = () => { }, onFail = () => { } } = {}) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); svg.id = 'dims';
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const S = { mode: 'whole', pos: 0, pos2: 330, flip: false, straight: false, photo: false, look: 'real', night: false, furnOn: true, show: true, nums: true, style: 'pill', unit: 'cm', size: 1, nsize: 1, names: true, room: null, turn: true, d: PLAIN(), notes: [], free: [], near: [], sel: null, mark: null, groups: { outer: true, rooms: true, heights: true, openings: false, furn: false } };
  let skin = { day: ['#d8d0c4', '#f2ece2'], night: ['#1d1917', '#4b4037'], paper: '#fbf8f2', nd: '#d9bd8f' };

  // כרטיס מסך חלש (סטרימרים של טלוויזיה, טלפונים פשוטים). נמדד בסטרימר הביתי ב-26.12.2026: הציור הרגיל, עם הצללה רכה, קווי מתאר
  // והחלקת קצוות על תמונת ביניים, לקח שם 0.8 שנייה לתמונה ביום ו-1.5 בערב. ציור ישר למסך לקח 0.07. לכן במכשיר כזה הדגם מצויר ישר למסך,
  // והחלקת הקצוות נעשית במסך עצמו. תצוגת הקווים עדיין עוברת בשלבי העיבוד, כי הקווים נוצרים שם. לבדיקות: window.__bayitLite = 1 או 0
  const LITE = (() => { const f = window.__bayitLite; if (f != null) return !!+f; if (navigator.deviceMemory <= 2) return true; try { const g = document.createElement('canvas').getContext('webgl'), e = g.getExtension('WEBGL_debug_renderer_info'), s = e ? g.getParameter(e.UNMASKED_RENDERER_WEBGL) : ''; g.getExtension('WEBGL_lose_context')?.loseContext(); return /Mali-(G31|G5[127]|T\d|4\d\d)|PowerVR|Adreno \(TM\) ([3-5]\d\d|6[01]\d)|VideoCore|SwiftShader|llvmpipe/i.test(s); } catch { return false; } })();
  fadeOpt.solid = LITE;
  const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: LITE, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); renderer.debug.checkShaderErrors = false; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.shadowMap.autoUpdate = false; renderer.localClippingEnabled = true; renderer.toneMapping = THREE.NeutralToneMapping;
  const pic = new Image(); pic.id = 'pic'; pic.alt = 'הדמיה של הבית בחתך'; pic.draggable = false;
  stage.append(pic, renderer.domElement, svg);
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 1, 1, 200), root = new THREE.Group(); root.scale.setScalar(0.01); root.position.set(-W / 200, 0, -D / 200); scene.add(root);
  const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
  const ctl = new OrbitControls(cam, renderer.domElement); ctl.enableDamping = !LITE; ctl.dampingFactor = 0.12; ctl.minPolarAngle = 0.1; ctl.maxPolarAngle = Math.PI * 0.51; ctl.zoomToCursor = true;
  // הבית מסתובב לצדדים כמו על שולחן מסתובב. הטיה למעלה ולמטה איטית בהרבה, כדי שלא יתהפך בטעות
  const tilt = ctl._rotateUp.bind(ctl); ctl._rotateUp = a => tilt(a * 0.5);
  const sun = new THREE.DirectionalLight('#fff1dc', 3); sun.castShadow = true; sun.shadow.mapSize.setScalar(2048); Object.assign(sun.shadow.camera, { left: -20, right: 20, top: 19, bottom: -19, near: 1, far: 70 }); sun.shadow.bias = -0.0003; sun.shadow.normalBias = 0.035; sun.shadow.radius = 3; scene.add(sun, sun.target);
  const hemi = new THREE.HemisphereLight('#eef4ff', '#b7a68c', 0.7); scene.add(hemi);
  const lamps = rooms.filter(r => !r.out && r.n !== 'מעלית' && r.area > 7).slice(0, 14).map(r => { const l = new THREE.PointLight('#ffdcb4', 0, 7, 1.4); l.position.set((r.r[0] + r.r[2]) / 2, r.y + 240, (r.r[1] + r.r[3]) / 2); root.add(l); return l; });
  const M = makeMaterials(colors), struct = buildStruct(M), stuff = buildItems(M), caps = new THREE.Group(), wash = buildWash(M); root.add(struct, stuff, caps, wash); if (HEIGHTS) Object.assign(M.cap_soil, { polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 4 }); // יסוד שנוגע באדמה תמיד לפניה
  const pad = new THREE.Mesh(new THREE.PlaneGeometry(120, 120), new THREE.ShadowMaterial({ opacity: 0.16 })); pad.rotation.x = -Math.PI / 2; pad.position.y = -6.02; pad.receiveShadow = true; scene.add(pad);

  const comp = new EffectComposer(renderer, new THREE.WebGLRenderTarget(4, 4, LITE ? {} : { type: THREE.HalfFloatType, samples: 4 })), ao = new GTAOPass(scene, cam, 4, 4);
  // ציור קל: בלי ההצללה הרכה. מצוירת רק תמונת הכיוונים והעומק, שקווי המתאר של תצוגת הקווים נוצרים ממנה
  if (LITE) { ao.render = r => { ao.overrideVisibility(); ao.renderOverride(r, ao.normalMaterial, ao.normalRenderTarget, 0x7777ff, 1.0); ao.restoreVisibility(); }; ao.needsSwap = false; }
  ao.updateGtaoMaterial({ radius: 0.55, distanceExponent: 1.4, thickness: 1, scale: 1.25, samples: 8 }); ao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 5, rings: 2, samples: 8 }); ao.normalMaterial.side = THREE.DoubleSide;
  const hidden = []; let bgKeep = null; ao.overrideVisibility = () => { bgKeep = scene.background; scene.background = null; scene.traverse(o => { if (o.isMesh && o.visible && (o.material.transparent || o.material.name === 'grassblade')) { hidden.push(o); o.visible = false; } }); }; ao.restoreVisibility = () => { scene.background = bgKeep; hidden.forEach(o => o.visible = true); hidden.length = 0; };
  const edge = new ShaderPass({
    uniforms: { tDiffuse: { value: null }, tN: { value: null }, tD: { value: null }, px: { value: new THREE.Vector2() }, nf: { value: new THREE.Vector2() }, k: { value: 0.3 }, ink: { value: new THREE.Color('#1c1a22') }, fA: { value: null }, fB: { value: null }, ar: { value: 0 } },
    vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader: `varying vec2 v;uniform sampler2D tDiffuse,tN,tD;uniform vec2 px,nf;uniform float k,ar;uniform vec3 ink,fA,fB;
    float d(vec2 o){return texture2D(tD,v+o*px).x;} vec3 n(vec2 o){return texture2D(tN,v+o*px).xyz*2.-1.;}
    void main(){vec4 c=texture2D(tDiffuse,v);if(ar>.5){gl_FragColor=c;return;}float z=d(vec2(0.));float vz=nf.x*nf.y/(nf.y-z*(nf.y-nf.x));float m=vz*vz*(nf.y-nf.x)/(nf.x*nf.y);
    float e=max(abs(d(vec2(1.,0.))+d(vec2(-1.,0.))-2.*z),abs(d(vec2(0.,1.))+d(vec2(0.,-1.))-2.*z))*m;
    vec3 a=n(vec2(0.));float q=max(distance(a,n(vec2(1.,0.))),distance(a,n(vec2(0.,1.))));
    float l=max(smoothstep(.03,.12,e),smoothstep(.35,.9,q)*.75);if(z>=1.)l*=.8;l*=min(c.a,min(min(texture2D(tDiffuse,v+vec2(px.x,0.)).a,texture2D(tDiffuse,v-vec2(px.x,0.)).a),min(texture2D(tDiffuse,v+vec2(0.,px.y)).a,texture2D(tDiffuse,v-vec2(0.,px.y)).a)));gl_FragColor=vec4(mix(mix(fB,fA,v.y),mix(c.rgb,ink,l*k),smoothstep(0.,.5,c.a)),1.);}`,
  });
  edge.uniforms.fA = uFade.fA; edge.uniforms.fB = uFade.fB; edge.uniforms.tN.value = ao.normalRenderTarget.texture; edge.uniforms.tD.value = ao.normalRenderTarget.depthTexture;
  comp.addPass(new RenderPass(scene, cam)); comp.addPass(ao); comp.addPass(edge); comp.addPass(new OutputPass());

  /* חיתוך */
  const I = 1e6, isPlan = m => planOf(m) >= 0;
  function region() {
    const f = planOf(S.mode), ax = axOf(S.mode), p = safe(ax === 'z' ? 2 : 0, S.pos + 0.05); if (f >= 0) return S.mode === 'roof' ? null : [-I, safe(1, FLOORS[f].y + S.pos + 0.05), -I, I, I, I];
    if (ax === 'z') return S.flip ? [-I, -I, -I, I, I, p] : [-I, -I, p, I, I, I]; if (ax === 'x') return S.flip ? [-I, -I, -I, p, I, I] : [p, -I, -I, I, I, I]; return S.mode === 'corner' ? [p, -I, safe(2, S.pos2 + 0.05), I, I, I] : null;
  }
  const slice = P => { for (const m of [...Object.values(M), ao.normalMaterial]) { m.clippingPlanes = P; m.clipIntersection = m.clipShadows = true; } };
  // דלתות: לכל דלת שתי צורות בדגם, פתוחה וסגורה, והן מזוהות כזוג לפי המקום. בהליכה בוחרים אם כולן פתוחות או סגורות (S.shut), ונגיעה בדלת הופכת רק אותה (DX)
  const DX = new Map(), RC = new THREE.Raycaster(); let DN = 0; { const O = items.filter(i => i.st === 'o' && !i.lift); for (const c of items.filter(i => i.st === 'c' && !i.lift)) { let best = null, bv = 0; for (const o of O) { if (o.f !== c.f || o.dr !== undefined) continue; const v = [0, 1, 2].reduce((p, a) => p * Math.max(0, Math.min(o.bb[a + 3], c.bb[a + 3]) - Math.max(o.bb[a], c.bb[a])), 1); if (v > bv) { bv = v; best = o; } } if (best) best.dr = c.dr = DN++; } }
  const shutAt = i => i.dr === undefined ? false : DX.has(i.dr) ? DX.get(i.dr) : !!S.shut;
  // הדלת שנמצאת ראשונה מול הנגיעה. קודם בדיקה זולה, אם הקרן עוברת בכלל דרך התיבה של דלת בקומה הזאת: ברוב הנגיעות אין כזאת, והן לא מתעכבות.
  // רק אז בודקים מה באמת נמצא ראשון מול האצבע. קיר או רהיט שמסתירים את הדלת נחשבים, ולכן נגיעה בקיר אינה נגיעה בדלת שמאחוריו
  function doorAt(x, y) {
    const d = ray(x, y), o = cam.position, box = i => { const a = V(i.bb), b = V(i.bb.slice(3)); let t0 = 0, t1 = 14; for (const k of ['x', 'y', 'z']) { const lo = Math.min(a[k], b[k]) - 0.04, hi = Math.max(a[k], b[k]) + 0.04; if (Math.abs(d[k]) < 1e-9) { if (o[k] < lo || o[k] > hi) return false; } else { const u = (lo - o[k]) / d[k], w = (hi - o[k]) / d[k]; t0 = Math.max(t0, Math.min(u, w)); t1 = Math.min(t1, Math.max(u, w)); if (t0 > t1) return false; } } return true; };
    if (!wk || !items.some(i => i.dr !== undefined && i.f === wk.f && (i.st === 'c') === shutAt(i) && box(i))) return null;
    RC.set(o, d); RC.far = 14; const T = []; for (const g of [struct, stuff]) g.traverseVisible(q => { if (q.isMesh) T.push(q); }); const h = RC.intersectObjects(T, false)[0], i = h && h.batchId !== undefined ? h.object.userData.at?.find(q => q[0] === h.batchId)?.[1] : null; return i && i.dr !== undefined ? i : null;
  }
  function rebuild() {
    drawn = null;
    const R = region(), buf = {}; if (R) for (const a of [0, 1, 2]) { if (R[a] > -I) capsAt(a, R[a], 1, buf); if (R[a + 3] < I) capsAt(a, R[a + 3], 0, buf); }
    caps.children.forEach(c => c.geometry.dispose()); caps.clear();
    for (const [m, o] of Object.entries(buf)) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(o.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(o.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(o.u, 2)); const me = new THREE.Mesh(g, M[m] || M.cap_screed); me.receiveShadow = true; me.castShadow = m !== 'cap_soil'; caps.add(me); }
    soil(R);
    const planes = [], e = 0.002; if (R) for (const a of [0, 1, 2]) { const o = [W / 200, 0, D / 200][a], nv = s => new THREE.Vector3(a === 0 ? s : 0, a === 1 ? s : 0, a === 2 ? s : 0); if (R[a] > -I) planes.push(new THREE.Plane(nv(-1), R[a] / 100 - o + e)); if (R[a + 3] < I) planes.push(new THREE.Plane(nv(1), -(R[a + 3] / 100 - o) + e)); }
    if (ar) planes.push(new THREE.Plane(new THREE.Vector3(0, 1, 0), 0.04 - GRADE / 100)); // על המגרש רואים רק מה שמעל הקרקע
    if (planes.length === 1) planes.push(planes[0]); slice(planes); // תמיד אפס או שני מישורים, כדי שלא יהיו עוד סוגי חומרים להכין
    const flat = isPlan(S.mode) && S.mode !== 'roof', el = !!ELEV[S.mode];
    showItems(stuff, i => { const b = i.bb; if (R && [0, 1, 2].every(a => b[a] >= R[a] - 1 && b[a + 3] <= R[a + 3] + 1)) return false; if (el && ((i.k === 'plant' && b[4] > 120) || i.k === 'car')) return false; if (i.k === 'plant') { if (wk && pokes(i)) return false; if (S.look === 'lines' && S.mode !== 'whole') return false; return !(b[4] > 200 && (flat || (R && [0, 2].every(a => b[a + 3] > R[a] && b[a] < R[a + 3])))); } if (ar && i.near) return false; if (i.k === 'car' && flat) return false; if (i.k === 'swing') return flat; if (i.lift) return i.lift === 'ps' || i.lift === ((flat ? i.f === planOf(S.mode) : wk && i.f === wk.f) ? 'p' : flat || (wk && i.fam.endsWith('תא')) ? '' : 's'); /* מעלית: בתוכנית התא בכל קומה עם דלת פתוחה. בהליכה הוא מחכה פתוח בקומה שבה עומדים, ובשאר המבטים הוא בקומת הכניסה */ if (i.st) return (i.st === 'o') === (flat || (!!wk && !shutAt(i))); /* דלת: פתוחה בתוכנית. בהליכה לפי הבחירה ולפי מה שנגעו בו, ובשאר המבטים סגורה */ return S.furnOn || ['win', 'door', 'car', 'mez'].includes(i.k) || (i.k === 'light' && i.fam.includes('Tube')); });
    renderer.shadowMap.needsUpdate = true; dirty = 2;
  }

  // כמה אדמה רואים: בחתך יורדת עם המרתף, בחזית רק רצועה דקה, ובלי מרתף רק מעט מתחת לפני הקרקע
  function soil(R) {
    const L = R && !ELEV[S.mode] ? deep(R).slice(0, 20) : [], o = [W / 200, 0, D / 200], ln = S.look === 'lines'; uFade.fN.value = L.length; uFade.fG.value = GRADE / 100; uFade.fLot.value.set(LOT[0] / 100 - o[0], LOT[1] / 100 - o[2], LOT[2] / 100 - o[0], LOT[3] / 100 - o[2]);
    L.forEach((b, i) => { uFade.fMin.value[i].set(b[0] / 100 - o[0], b[1] / 100, b[2] / 100 - o[2]); uFade.fMax.value[i].set(b[3] / 100 - o[0], b[4] / 100, b[5] / 100 - o[2]); }); uFade.fD.value.set(...(ln ? [0.4, 0.42, 0.6, 5] : [0.7, 1.5, 2, 13]));
  }

  /* אור ורקע */
  // בציור ישר למסך הרקע לא עובר את עיבוד הגוונים שהבית והאדמה עוברים, ולכן הגוונים שלו מחושבים כאן באותה נוסחה. כך האדמה נעלמת לתוכו בלי קו
  const tone = c => { if (!LITE || renderer.toneMapping !== THREE.NeutralToneMapping) return c; c.multiplyScalar(renderer.toneMappingExposure); const x = Math.min(c.r, c.g, c.b), o = x < 0.08 ? x - 6.25 * x * x : 0.04; c.setRGB(c.r - o, c.g - o, c.b - o); const p = Math.max(c.r, c.g, c.b); if (p < 0.76) return c; const np = 1 - 0.0576 / (p - 0.52); c.multiplyScalar(np / p); return c.lerp(new THREE.Color(np, np, np), 1 - 1 / (0.15 * (p - np) + 1)); };
  let bgk = ''; function bg(a, b) { const key = a + b + (LITE ? renderer.toneMapping : ''); if (bgk === key) return; bgk = key; uFade.fA.value.set(a); uFade.fB.value.set(b); const c = document.createElement('canvas'); c.width = 4; c.height = 256; const g = c.getContext('2d'), l = g.createLinearGradient(0, 0, 0, 256); for (let i = 0; i <= 32; i++) l.addColorStop(i / 32, '#' + tone(new THREE.Color().lerpColors(uFade.fA.value, uFade.fB.value, i / 32)).getHexString()); g.fillStyle = l; /* אותו מעבר בדיוק כמו בדהייה של הקרקע, אחרת רואים את הקצה שלה */ g.fillRect(0, 0, 4, 256); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; scene.background?.dispose?.(); scene.background = t; }
  // שמי ערב בהליכה: הגובה בשמיים הוא זווית אמיתית, ולכן האופק נשאר במקום כשמרימים את הראש
  const DUSK = ['#16264a', '#666a92'], HAZE = '#454b63', SKY = [[90, '#0c1836'], [50, '#1a2f5e'], [25, '#37548d'], [12, '#6f7fae'], [5, '#b397a6'], [1.2, '#e0ac8c'], [0, '#c99a87'], [-1.2, HAZE], [-45, HAZE]];
  // רקע שנבחר בחלון העיצוב: שני צבעים (למעלה ולמטה) ליום ולערב. בלי בחירה: הרקע של ערכת הצבעים ביום, וכחול ערב בערב.
  // dk: הרקע שמוצג עכשיו כהה, ולכן המידות והכיתובים שמעליו בהירים (גם ביום, אם נבחר רקע כהה)
  let bgSel = { day: null, night: null }, dk = false; const lum = c => { const k = new THREE.Color(c); return 0.2126 * k.r + 0.7152 * k.g + 0.0722 * k.b; }, pair = n => n ? bgSel.night || DUSK : bgSel.day || skin.day;
  function dusk() { const P = bgSel.night, key = 'dusk' + (P ? P.join('') : ''); if (bgk === key) return; bgk = key; const hz = P ? '#' + new THREE.Color(P[1]).lerp(new THREE.Color(P[0]), 0.4).getHexString() : HAZE, sky = P ? [[90, P[0]], [38, P[0]], [0, P[1]], [-1.2, hz], [-45, hz]] : SKY; uFade.fA.value.set(hz); uFade.fB.value.set(hz); const c = document.createElement('canvas'); c.width = 4; c.height = 2048; const g = c.getContext('2d'), l = g.createLinearGradient(0, 0, 0, 2048); for (const [e, k] of sky) l.addColorStop((90 - e) / 135, '#' + tone(new THREE.Color(k)).getHexString()); g.fillStyle = l; g.fillRect(0, 0, 4, 2048); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; scene.background?.dispose?.(); scene.background = t; }
  function horizon() { const t = scene.background; if (!bgk.startsWith('dusk') || !t) return; const p = cam.projectionMatrix.elements, e = cam.matrixWorld.elements, D = 180 / Math.PI, pitch = Math.asin(Math.max(-1, Math.min(1, -e[9]))) * D, hi = pitch + Math.atan((1 + p[9]) / p[5]) * D, lo = pitch + Math.atan((p[9] - 1) / p[5]) * D; t.repeat.y = (hi - lo) / 135; t.offset.y = (lo + 45) / 135; }
  const drawAll = comp.render.bind(comp); comp.render = (...a) => { horizon(); if (LITE && S.look !== 'lines') { renderer.setRenderTarget(null); renderer.render(scene, cam); } else drawAll(...a); };
  // צמח מהגינה שהענפים שלו נכנסים לתוך חדר סגור: לא מוצג בזמן הליכה בבית
  const IN = rooms.filter(r => !r.out && r.poly?.length > 2), pokes = i => i.poke ??= IN.some(r => { const b = i.bb, p = r.r; if (b[4] < r.y + 10 || b[1] > (r.c || r.y + 280) || b[3] < p[0] + 8 || b[0] > p[2] - 8 || b[5] < p[1] + 8 || b[2] > p[3] - 8) return false; for (let x = 0; x < 9; x++) for (let z = 0; z < 9; z++) if (roomOf(r.f, b[0] + (b[3] - b[0]) * x / 8, b[2] + (b[5] - b[2]) * z / 8) === r) return true; return false; });
  const isNight = () => S.night && S.look !== 'lines';
  function lit(look, n) {
    const ln = look === 'lines'; setLook(M, look, n); sun.color.set(n ? '#8fa6e8' : '#fff0da'); renderer.toneMapping = ln ? THREE.NoToneMapping : THREE.NeutralToneMapping; sun.intensity = n ? 0.55 : ln ? 0.5 : 3.1; hemi.intensity = n ? 0.22 : ln ? 2.6 : 0.75; scene.environmentIntensity = n ? 0.13 : ln ? 0.75 : 0.42; lamps.forEach(l => { l.intensity = n ? 7.5 : 0; l.visible = n; }); hemi.color.set(n ? '#a9bcf2' : '#eef4ff'); wash.visible = n && !ar; sun.castShadow = !ln; pad.visible = false; if (wk && !ln) { hemi.intensity *= n ? 1.6 : 1.5; scene.environmentIntensity *= 1.7; } // בתוך הבית מאירים קצת יותר, כמו שהעין מתרגלת
  }
  function light() {
    const n = isNight(), ln = S.look === 'lines'; lit(S.look, n);
    edge.uniforms.k.value = ln ? 0.95 : n ? 0.12 : 0.26; ao.blendIntensity = ln ? 0.35 : 0.95; edge.uniforms.ar.value = ar ? 1 : 0; ao.enabled = !ar; struct.children.forEach(m => { if (/^(earth|near)/.test(m.name)) m.visible = !ar; });
    { const P = ln ? [skin.paper, skin.paper] : pair(n); dk = !ln && (lum(P[0]) + lum(P[1])) / 2 < 0.2; if (n && wk && !ln) dusk(); else bg(...P); } stage.classList.toggle('night', dk); stage.classList.toggle('paper', ln);
    const ax = axOf(S.mode), s = ax === 'x' ? [S.flip ? -13 : 13, 17, 7] : ax === 'z' ? [S.flip ? -7 : 7, 15, S.flip ? -13 : 13] : [9, 19, 11]; sun.position.set(...s).multiplyScalar(1.25); renderer.shadowMap.needsUpdate = true; if (ar) { bgk = ''; scene.background?.dispose?.(); scene.background = null; } dirty = 2;
  }

  /* מצלמה. במסך גבוה וצר התוכנית מסתובבת ברבע, כדי שהבית הארוך ימלא את המסך */
  const V = p => new THREE.Vector3(p[0] / 100 - W / 200, p[1] / 100, p[2] / 100 - D / 200), view = { t: new THREE.Vector3(), d: new THREE.Vector3(0, 0, 1), r: 10, f: 30 }; let tw = null, dirty = 2, vw = 1, vh = 1, low = 0, vis = 1, held = false, drawn = null, stale = false, k0 = 10, moved = false, pr = null, want = 0, on = true, last = 0, slow = 0, wk = null, mv = null, ar = null;
  const lying = () => { const b = FLOORS[planOf(S.mode)].box; return b[2] - b[0] > b[3] - b[1]; }, turned = () => S.turn && isPlan(S.mode) && lying() && S.mode !== 'basement' && vw / vis < 0.95;
  // תוכנית קומה: משאירים למעלה מקום לכותרת ולמידה העליונה, גם במסך נמוך
  const planFit = () => Math.min(cam.aspect / 0.84, (1 - 116 / vis) / 0.975);
  function goal() {
    const m = MODES[S.mode], raw = [...(S.straight ? m.str : m.dir)], one = rooms.find(r => r.id === S.room), t = [...m.t]; if (turned()) [raw[0], raw[2]] = [raw[2], raw[0]]; const d = new THREE.Vector3(...raw).normalize(); let r = S.straight ? m.sr : m.r;
    if (S.flip && S.mode === 'long') d.z *= -1; if (S.flip && S.mode === 'cross') d.x *= -1; if (axOf(S.mode) === 'z') t[2] = S.pos; if (axOf(S.mode) === 'x') t[0] = S.pos; if (turned()) t[0] -= 46 * 2200 / (0.975 * planFit() * vis);
    if (one) { const c = [(one.r[0] + one.r[2]) / 2, (one.r[1] + one.r[3]) / 2]; r = Math.max(2.9, Math.hypot(one.w, one.d, 280) / 200 * 1.25); t[1] = one.y + (isPlan(S.mode) ? 60 : 130); if (S.mode !== 'cross') t[0] = c[0]; if (S.mode !== 'long') t[2] = c[1]; }
    const f = S.straight ? 3 : 30, tv = V(t); if (m.fit && !one) r = reach(m.fit, t, tv, d, f) / far(1, f); return { t: tv, d, r, f };
  }
  // בתיק בית חדש כתוב מה חייב להיכנס למסך, כולל קווי המידה. מכאן המרחק, עם מקום לכותרת שלמעלה
  function reach(pts, t, tv, d, f) {
    const h = Math.tan(f * Math.PI / 360), x = new THREE.Vector3(0, 1, 0).cross(d).normalize(), y = d.clone().cross(x), my = h * Math.max(0.5, 1 - 130 / vis), mx = h * (vw / vis) * Math.max(0.6, 1 - (ELEV[S.mode] ? 78 : 40) / vw); let k = 0;
    for (const p of pts) { const q = V(p.map((v, i) => v ?? t[i])).sub(tv), z = q.dot(d); k = Math.max(k, z + Math.abs(q.dot(y)) / my, z + Math.abs(q.dot(x)) / mx); } return k;
  }
  // הציור תמיד על כל השטח, גם מתחת ללוח. הבית ממורכז בחלק הגלוי בלבד, ולכן הלוח זז בלי קפיצות
  function lens() { vis = Math.max(80, vh - low); cam.setViewOffset(vw, vis, 0, 0, vw, vh); ctl.panSpeed = vh / vis; ctl.rotateSpeed = vh / (2 * Math.min(vw, 560)); }
  function far(r, f) { const h = Math.tan(f * Math.PI / 360), a = cam.aspect, eff = turned() && !S.room ? planFit() : a * (S.mode === 'long' || S.mode === 'whole' ? 1 : ELEV[S.mode] ? (a < 1 ? 0.9 : 1) : 1.12), k = r / Math.sin(Math.atan(h * Math.min(1, eff))) * (S.straight ? 0.86 : 0.94); return k; }
  function apply() { const k = far(view.r, view.f); cam.fov = view.f; cam.position.copy(view.t).addScaledVector(view.d, k); ctl.target.copy(view.t); cam.lookAt(view.t); clip(); }
  function clip() { const k = cam.position.distanceTo(ctl.target); cam.near = Math.max(0.2, k - 40); cam.far = k + 60; cam.updateProjectionMatrix(); }
  const dist = () => cam.position.distanceTo(ctl.target), here = () => ({ t: ctl.target.clone(), d: cam.position.clone().sub(ctl.target).normalize(), f: cam.fov, r: dist() / far(1, cam.fov) });
  // גבולות: אי אפשר לאבד את הבית מהמסך, ובחתך לא מסתובבים אל הצד שלא נחתך
  function limits() { const g = goal(), k = dist(), cut = ['long', 'cross', 'corner'].includes(S.mode) && !S.room, z = Math.atan2(g.d.x, g.d.z); k0 = far(g.r, g.f); ctl.minDistance = Math.min(k, k0 * 0.16); ctl.maxDistance = Math.max(k, k0 * (S.room ? 5 : 1.3)); ctl.minAzimuthAngle = cut ? z - 1.3 : -Infinity; ctl.maxAzimuthAngle = cut ? z + 1.3 : Infinity; }
  const lim = new THREE.Vector3(W / 200 + 5, 0, D / 200 + 5), was = new THREE.Vector3();
  function keep(t) { return t.set(THREE.MathUtils.clamp(t.x, -lim.x, lim.x), THREE.MathUtils.clamp(t.y, -6, 11), THREE.MathUtils.clamp(t.z, -lim.z, lim.z)); }
  // תנופה שנשארה מגרירה לא ממשיכה אחרי מעבר למבט אחר, אחרת הבית בורח מהמסך
  function brake() { ctl._sphericalDelta.set(0, 0, 0); ctl._panOffset.set(0, 0, 0); ctl._scale = 1; ctl._performCursorZoom = false; }
  function fly(now) { if (S.photo) return photoCam(); if (wk || ar) { tw = null; brake(); return eye(); } brake(); const g = goal(), a = here(); if (now || calm || document.hidden) { Object.assign(view, g); apply(); tw = null; limits(); dirty = 2; return; } tw = { a, g, s: 0, ms: 340 }; }
  ctl.addEventListener('start', () => { if (tw) { if (Math.abs(cam.fov - tw.g.f) > 0.1 || axOf(S.mode) || S.mode === 'corner') { Object.assign(view, tw.g); apply(); } tw = null; } moved = true; limits(); }); ctl.addEventListener('change', () => { if (!tw) { clip(); dirty = Math.max(dirty, 1); } });
  function photoCam() {
    const p = PHOTO[S.mode], [x0, y0, x1, y1] = p.box, [a, b, c, d] = vw < vis * 1.05 ? p.near : p.box, h = Math.min(vw / ((c - a) * 1.5), vis / (d - b)), w = h * 1.5; pr = { x: vw / 2 - (a + c) / 2 * w, y: vis / 2 - (b + d) / 2 * h, w, h };
    Object.assign(pic.style, { left: pr.x + x0 * w + 'px', top: pr.y + y0 * h + 'px', width: (x1 - x0) * w + 'px', height: (y1 - y0) * h + 'px' }); tw = null; ctl.target.copy(goal().t); new THREE.Matrix4().fromArray(p.m).decompose(cam.position, cam.quaternion, new THREE.Vector3()); cam.fov = p.fov; cam.clearViewOffset(); cam.aspect = 1.5; clip(); dirty = 1;
  }

  /* ציור */
  const tmp = new THREE.Vector3(), proj = p => { tmp.set(p[0] / 100 - W / 200, p[1] / 100, p[2] / 100 - D / 200).project(cam); return tmp.z > 1 || tmp.z < -1 ? null : pr ? [pr.x + (tmp.x + 1) * pr.w / 2, pr.y + (1 - tmp.y) * pr.h / 2] : [(tmp.x + 1) * vw / 2, (1 - tmp.y) * vh / 2]; };
  // בתוכנית ובחזית התנועה היא רק הזזה והגדלה: מזיזים את שכבת המידות כמו במפה, ומציירים אותה מחדש כשהתנועה נעצרת
  const marks = () => { const ax = axOf(S.mode), p = S.pos, f = planOf(S.mode), q = f >= 0 ? [[0, FLOORS[f].y, 0], [W, FLOORS[f].y, D]] : ax === 'z' ? [[0, 0, p], [W, 900, p]] : [[p, 0, 0], [p, 900, D]]; return q.map(proj); };
  function slideDims() { if (!S.straight || !drawn || tw || S.photo) return false; cam.updateMatrixWorld(); const [a, b] = marks(), [c, d] = drawn; if (!a || !b) return false; const s = Math.hypot(a[0] - b[0], a[1] - b[1]) / Math.hypot(c[0] - d[0], c[1] - d[1]); if (!(s > 0.1 && s < 12)) return false; svg.style.transform = `translate(${a[0] - s * c[0]}px,${a[1] - s * c[1]}px) scale(${s})`; return stale = true; }
  function dimsNow() { svg.style.transform = ''; stale = false; drawn = null; if (!S.show || wk || ar) { svg.innerHTML = ''; return; } cam.updateMatrixWorld(); if (S.straight && !S.photo) { const m = marks(); drawn = m[0] && m[1] ? m : null; } const v = cam.position.clone().sub(ctl.target).normalize(); const B = build(S, v); if (!S.nums) { B.dims = []; B.levels = []; } svg.innerHTML = drawDims(B, { ...S, d: dk ? { ...S.d, col: skin.nd } : S.d, size: S.size * 0.9, nsize: S.nsize * 0.9 }, proj, vw, vis, dk).svg; }
  let rough = false, restAt = 0, run = 0; const FULL = Math.min(devicePixelRatio || 1, 2), grain = x => { if (renderer.getPixelRatio() === x) return; renderer.setPixelRatio(x); renderer.setSize(vw, vh, false); comp.setPixelRatio(x); comp.setSize(vw, vh); edge.uniforms.px.value.set(1 / (vw * x), 1 / (vh * x)); uFade.fH.value = vh * x; done = [stage.clientWidth, stage.clientHeight, x].join(); };
  function frame(t) {
    requestAnimationFrame(frame); if (!on || todo) return; if (wait) { if (t < wait && !linked()) return; wait = 0; } if (cutq) { cutq = false; rebuild(); } if (held) dirty = Math.max(dirty, 1); if (S.photo) { if (dirty) { dirty = 0; dimsNow(); } return; }
    if (wk) glide(t); else if (ar) dirty = Math.max(dirty, 1); else if (tw) { tw.s ||= t; const k = Math.min(1, (t - tw.s) / tw.ms), e = 1 - (1 - k) ** 3; view.t.lerpVectors(tw.a.t, tw.g.t, e); view.d.lerpVectors(tw.a.d, tw.g.d, e).normalize(); view.r = tw.a.r + (tw.g.r - tw.a.r) * e; view.f = tw.a.f + (tw.g.f - tw.a.f) * e; apply(); if (k >= 1) { tw = null; limits(); } dirty = 2; } else { ctl.update(); was.copy(ctl.target); if (!keep(ctl.target).equals(was)) { cam.position.add(ctl.target).sub(was); dirty = Math.max(dirty, 1); } }
    if (!dirty) { if (rough && t - restAt > 350) { rough = false; grain(FULL); edge.uniforms.nf.value.set(cam.near, cam.far); comp.render(); dimsNow(); hush(false); } last = 0; if (stale) dimsNow(); return; } dirty--;
    if (LITE) { run = t - restAt < 500 ? run + 1 : 0; if (!rough && (held || tw || run > 2)) { rough = true; grain(1); } } else if (last && t - last > 70) { if (++slow > 12 && renderer.getPixelRatio() > 1) { slow = 0; renderer.setPixelRatio(Math.max(1, renderer.getPixelRatio() * 0.75)); size(true); } } else if (slow) slow--;
    last = t; restAt = t; edge.uniforms.nf.value.set(cam.near, cam.far); comp.render(); if (tw || rough) hush(true); else { if (!slideDims()) dimsNow(); hush(false); }
  }
  let done = ''; function size(force) { const k = [stage.clientWidth, stage.clientHeight, renderer.getPixelRatio()].join(); if (!stage.clientWidth || !stage.clientHeight || (force !== true && k === done)) return; drawn = null; vw = stage.clientWidth; vh = stage.clientHeight; done = k; renderer.setSize(vw, vh, false); comp.setPixelRatio(renderer.getPixelRatio()); comp.setSize(vw, vh); const d = renderer.getPixelRatio(); edge.uniforms.px.value.set(1 / (vw * d), 1 / (vh * d)); uFade.fH.value = vh * d; svg.setAttribute('viewBox', `0 0 ${vw} ${vh}`); vis = Math.max(80, vh - low); if (S.photo) return photoCam(); lens(); if (wk || ar) return eye(); if (!moved) { tw = null; Object.assign(view, goal()); apply(); limits(); } clip(); dirty = 2; }
  // כמה פיקסלים מכסה הלוח מלמטה
  function cover(v) { if (Math.abs(v - low) < 0.5) return; const old = vis; low = v; if (!vh) return; vis = Math.max(80, vh - low); if (S.photo) return photoCam(); lens(); if (wk || ar) return eye(); if (tw) { if (!moved) tw.g = goal(); } else if (!moved) { Object.assign(view, goal()); apply(); limits(); } else { cam.position.sub(ctl.target).multiplyScalar(vis / old).add(ctl.target); limits(); clip(); } dirty = 2; }
  function touch() { const fix = S.straight; ctl.enabled = !S.photo && !wk && !ar; ctl.minPolarAngle = fix ? 0 : 0.1; ctl.mouseButtons.LEFT = fix ? THREE.MOUSE.PAN : THREE.MOUSE.ROTATE; ctl.touches.ONE = fix ? THREE.TOUCH.PAN : THREE.TOUCH.ROTATE; ctl.touches.TWO = THREE.TOUCH.DOLLY_PAN; }
  async function photo(v) {
    const n = ++want; if (v && PHOTO[S.mode]) { const m = S.mode; const u = new URL(at(PHOTO[m].src), document.baseURI).href; if (pic.src !== u) pic.src = u; try { await pic.decode(); } catch { return; } if (n !== want || S.mode !== m) return; S.photo = true; S.straight = S.night = false; stage.classList.add('photo'); S.pos = MODES[m].pos; S.pos2 = MODES[m].pos2 ?? 330; S.flip = false; touch(); photoCam(); }
    else if (S.photo) { S.photo = false; pr = null; stage.classList.remove('photo'); touch(); moved = false; size(true); plan({ light: 1, cut: 1, fly: true }, true); }
  }
  /* נגיעות: שם של חדר או הרצפה שלו פותחים את החדר, נגיעה כפולה מקרבת או מחזירה. גרירה עובדת מכל מקום, גם מעל השמות */
  const ray = (x, y) => new THREE.Vector3(x / vw * 2 - 1, 1 - y / vh * 2, 0.5).unproject(cam).sub(cam.position).normalize();
  const inside = (P, x, z) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const a = P[i], b = P[j]; if (a[1] > z !== b[1] > z && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
  function roomAt(x, y, cx, cy) {
    for (const g of svg.querySelectorAll('[data-room]')) { const b = g.getBoundingClientRect(); if (cx > b.left - 6 && cx < b.right + 6 && cy > b.top - 6 && cy < b.bottom + 6) return g.dataset.room; }
    const f = planOf(S.mode); if (f < 0 || S.mode === 'roof' || S.photo) return null; const d = ray(x, y), k = (FLOORS[f].y / 100 - cam.position.y) / d.y, X = (cam.position.x + d.x * k) * 100 + W / 2, Z = (cam.position.z + d.z * k) * 100 + D / 2;
    return rooms.find(r => r.f === f && r.n !== 'חלל ללא שם' && inside(r.poly, X, Z))?.id;
  }
  function near(x, y) { if (S.photo) return; if (dist() < k0 * 0.75) { moved = false; return fly(); } const a = here(), d = ray(x, y), k = a.t.clone().sub(cam.position).dot(a.d) / d.dot(a.d), t = keep(cam.position.clone().addScaledVector(d, k)); moved = true; brake(); tw = { a, g: { ...a, t, r: a.r * 0.42 }, s: 0, ms: 300 }; }
  // מהרגע שהאצבע על המסך מציירים ברצף: כך כרטיס המסך של הטלפון ער כבר לפני התנועה, ואין קפיצה בהתחלה
  const hold = v => { held = v; }; stage.addEventListener('pointerdown', () => hold(true)); for (const t of ['pointerup', 'pointercancel', 'blur']) addEventListener(t, () => hold(false));
  let tp = null, two = { t: 0, x: 0, y: 0 };
  stage.addEventListener('pointerdown', e => { tp = e.isPrimary ? { x: e.clientX, y: e.clientY, t: e.timeStamp } : null; }); stage.addEventListener('pointercancel', () => tp = null);
  stage.addEventListener('pointerup', e => {
    if (!tp || !e.isPrimary || e.timeStamp - tp.t > 800 || Math.hypot(e.clientX - tp.x, e.clientY - tp.y) > 10) { tp = null; return; } tp = null;
    const b = stage.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top; if (ar) return; if (wk) return stepTo(x, y); const id = roomAt(x, y, e.clientX, e.clientY); if (id && id !== S.room) return onRoom(id, e);
    if (e.timeStamp - two.t < 330 && Math.hypot(x - two.x, y - two.y) < 34) { two.t = 0; near(x, y); } else two = { t: e.timeStamp, x, y };
  });

  /* ---------- הליכה בתוך הבית: גובה עיניים, גרירה מסתכלת מסביב, ונגיעה ברצפה הולכת לשם ---------- */
  function eye() {
    if (ar) { cam.clearViewOffset(); cam.aspect = vw / vh; cam.fov = ar.fov; cam.position.copy(V([ar.x, GRADE + 160, ar.z])); cam.quaternion.setFromAxisAngle(UP, ar.turn).multiply(ar.q); }
    else { const c = Math.cos(wk.pitch), d = new THREE.Vector3(Math.sin(wk.yaw) * c, Math.sin(wk.pitch), Math.cos(wk.yaw) * c); cam.fov = wk.fov; cam.position.copy(V([wk.x, wk.y + 160, wk.z])); ctl.target.copy(cam.position).add(d); cam.lookAt(ctl.target); }
    cam.near = 0.08; cam.far = 120; cam.updateProjectionMatrix(); dirty = 2;
  }
  const UP = new THREE.Vector3(0, 1, 0), furn = () => hasFurn && S.furnOn, near2 = (a, b) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)); let vy = 0, vp = 0, prev = 0;
  function glide(t) {
    const dt = Math.min(50, t - (prev || t)); prev = t;
    if (mv) { mv.s ||= t; const k = Math.min(1, (t - mv.s) / mv.ms), e = k < 0.5 ? 2 * k * k : 1 - (2 - 2 * k) ** 2 / 2; wk.x = mv.a.x + (mv.b.x - mv.a.x) * e; wk.z = mv.a.z + (mv.b.z - mv.a.z) * e; if (k >= 1) { mv = null; const c = cabin(wk.f, wk.x, wk.z); if (c) spin = { a: wk.yaw, b: near2(wk.yaw, out(c)), p: wk.pitch, s: 0, ms: calm ? 1 : 620 }; } eye(); room(); }
    else if (spin) { spin.s ||= t; const k = Math.min(1, (t - spin.s) / spin.ms), e = k * k * (3 - 2 * k); wk.yaw = spin.a + (spin.b - spin.a) * e; wk.pitch = spin.p * (1 - e); if (k >= 1) spin = null; eye(); }
    if (!grab && (Math.abs(vy) > 1e-5 || Math.abs(vp) > 1e-5)) { turn(vy * dt, vp * dt); const f = Math.exp(-dt / 90); vy *= f; vp *= f; if (Math.abs(vy) + Math.abs(vp) < 4e-5) vy = vp = 0; }
  }
  let spin = null; const out = c => Math.atan2((c.gate[0] + c.gate[2] - c.inn[0] - c.inn[2]) / 2, (c.gate[1] + c.gate[3] - c.inn[1] - c.inn[3]) / 2); // נכנסים למעלית ומסתובבים אל הדלת
  function ride(f) { const c = wk && cabin(wk.f, wk.x, wk.z), to = c && CABS.find(i => i.f === f), r = to && rooms.find(q => q.f === f && q.n === 'מעלית'); if (!r) return false; if (f !== wk.f) { wk.f = f; wk.y = r.y; mv = spin = null; wk.yaw = out(to); wk.pitch = 0; rebuild(); eye(); inRoom = null; room(); } return true; } // בתוך התא: בחירת קומה נוסעת אליה
  let inRoom = null; function room() { const r = roomOf(wk.f, wk.x, wk.z); if (r && r.id !== inRoom) { inRoom = r.id; onStep(r); } }
  function turn(a, b) { wk.yaw += a; wk.pitch = THREE.MathUtils.clamp(wk.pitch + b, -1.15, 1.05); eye(); }
  function stepTo(x, y) {
    const dr = doorAt(x, y); if (dr) { DX.set(dr.dr, !shutAt(dr)); plan({ cut: 1 }); return; } // נגיעה בדלת פותחת או סוגרת אותה, ולא הולכים
    const d = ray(x, y), k = d.y < -0.02 ? Math.min(12, (wk.y / 100 - cam.position.y) / d.y) : 12, to = t => march(wk.f, wk.x, wk.z, wk.x + (d.x * Math.cos(t) - d.z * Math.sin(t)) * k * 100, wk.z + (d.x * Math.sin(t) + d.z * Math.cos(t)) * k * 100, furn()); let m = to(0); /* רהיט ממש מול הרגליים: עוקפים אותו */ if (m.d < 25) for (const t of [0.4, -0.4, 0.8, -0.8, 1.2, -1.2]) { const q = to(t), v = q.d * Math.cos(t); if (q.d >= 25 && v > (m.v || 0)) { m = q; m.v = v; } } if (m.d < 25) return; const cb = cabin(wk.f, m.x, m.z), b = cb ? { x: (cb.inn[0] + cb.inn[2]) / 2 - Math.sin(out(cb)) * 22, z: (cb.inn[1] + cb.inn[3]) / 2 - Math.cos(out(cb)) * 22 } : clear(wk.f, m.x, m.z); if (cb && cabin(wk.f, wk.x, wk.z)) return; spin = null; mv = { a: { x: wk.x, z: wk.z }, b, s: 0, ms: calm ? 1 : THREE.MathUtils.clamp(m.d * 3.2, 320, 1500) }; vy = vp = 0; dirty = 2;
  }
  let grab = null; const fingers = new Map();
  stage.addEventListener('pointerdown', e => { if (!wk && !ar) return; fingers.set(e.pointerId, [e.clientX, e.clientY]); try { stage.setPointerCapture(e.pointerId); } catch { } vy = vp = 0; spin = null; grab = { t: e.timeStamp, gap: 0 }; });
  stage.addEventListener('pointermove', e => {
    const p = fingers.get(e.pointerId); if (!p || (!wk && !ar)) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; p[0] = e.clientX; p[1] = e.clientY; const q = cam.fov * Math.PI / 180 / (ar ? vh : vis);
    if (fingers.size > 1) { const [a, b] = [...fingers.values()], g = Math.hypot(a[0] - b[0], a[1] - b[1]); if (grab?.gap) { const o = wk || ar; o.fov = THREE.MathUtils.clamp(o.fov * grab.gap / g, ...(wk ? [38, 88] : [45, 85])); eye(); } if (grab) grab.gap = g; return; }
    if (ar) { ar.turn += dx * q; if (ar.free) { ar.tilt = THREE.MathUtils.clamp((ar.tilt || 0) + dy * q, -1, 1); ar.q = new THREE.Quaternion().setFromEuler(new THREE.Euler(ar.tilt, 0, 0)); } return eye(); }
    const dt = Math.max(1, e.timeStamp - grab.t); grab.t = e.timeStamp; turn(dx * q, dy * q); vy = vy * 0.6 + dx * q / dt * 0.4; vp = vp * 0.6 + dy * q / dt * 0.4;
  });
  for (const n of ['pointerup', 'pointercancel']) stage.addEventListener(n, e => { fingers.delete(e.pointerId); if (grab && e.timeStamp - grab.t > 70) vy = vp = 0; if (!fingers.size) grab = null; else if (grab) grab.gap = 0; });
  function outOf() { if (!wk && !ar) return; wk = mv = ar = inRoom = spin = null; fingers.clear(); grab = null; renderer.domElement.style.opacity = ''; S.straight = false; touch(); lens(); }
  function enter(id, now) { const r = rooms.find(q => q.id === id); if (!r) return null; const was = !!wk, f0 = wk?.f, p = pose(r, furn()); if (ar) outOf(); if (S.photo) { S.photo = false; pr = null; stage.classList.remove('photo'); want++; } Object.assign(S, { mode: 'whole', room: null, flip: false, straight: false, look: 'real' }); S.groups.openings = false; wk = { fov: 76, ...p }; mv = spin = null; vy = vp = 0; tw = null; moved = true; inRoom = null; touch(); lens(); if (was) { if (f0 !== r.f && CABS.length) rebuild(); eye(); } else plan({ light: 1, cut: 1, fly: true }, now); room(); return r; }

  /* החלפת חומרים: הרצפות שבתוך החדרים והקירות שרואים מבחוץ מופרדים משאר הבית רק כשצריך אותם */
  const fin = { wall: [], fence: [], floor_live: [], floor_bed: [], floor_wet: [] }, KIN = Object.keys(fin); let cutUp = false, fins = {}, rails = null;
  function parts() {
    if (cutUp) return; cutUp = true; const L = FLOORS.map((f, i) => [f.y, i]).sort((a, b) => b[0] - a[0]), poly = (r, x, z) => x > r.bx[0] && x < r.bx[2] && z > r.bx[1] && z < r.bx[3] && inside(r.poly, x, z), R = rooms.filter(r => !r.out && r.poly?.length > 2).map(r => { const X = r.poly.map(p => p[0]), Z = r.poly.map(p => p[1]); return { ...r, kind: floorOf(r.n), bx: [Math.min(...X), Math.min(...Z), Math.max(...X), Math.max(...Z)] }; });
    for (const me of [...struct.children]) {
      if (!me.name.startsWith('house|')) continue; const A = me.geometry.attributes, P = A.position.array, N = A.normal.array, to = { rest: [], ...Object.fromEntries(KIN.map(k => [k, []])) }, soft = me.name.endsWith('|plaster');
      for (let i = 0; i < P.length / 3; i += 3) { const x = (P[i * 3] + P[i * 3 + 3] + P[i * 3 + 6]) / 3, y = (P[i * 3 + 1] + P[i * 3 + 4] + P[i * 3 + 7]) / 3, z = (P[i * 3 + 2] + P[i * 3 + 5] + P[i * 3 + 8]) / 3, nx = N[i * 3], ny = N[i * 3 + 1], nz = N[i * 3 + 2]; let k = 'rest'; const r = ny > 0.9 && R.find(r => Math.abs(r.y - y) < 6 && poly(r, x, z)); if (r) k = r.kind; else if (soft && FENCE.some(b => x > b[0] - 1 && x < b[3] + 1 && y > b[1] - 1 && y < b[4] + 1 && z > b[2] - 1 && z < b[5] + 1)) k = 'fence'; else if (Math.abs(ny) < 0.1 && y > GRADE - 5) { const f = L.find(q => q[0] <= y + 1)?.[1] ?? 0; const q = v => x > OUT[0] - v && x < OUT[2] + v && z > OUT[1] - v && z < OUT[3] + v; if ((q(6) || (q(200) && y > GRADE + 220)) && outside(f, x + nx * 20, z + nz * 20)) k = 'wall'; /* לא גדרות */ } to[k].push(i); }
      const cut = q => { const g = new THREE.BufferGeometry(); for (const [n, w] of [['position', 3], ['normal', 3], ['uv', 2]]) { const s = A[n].array, o = new Float32Array(q.length * 3 * w); q.forEach((i, j) => o.set(s.subarray(i * w, (i + 3) * w), j * 3 * w)); g.setAttribute(n, new THREE.BufferAttribute(o, w)); } return g; };
      for (const k of KIN) if (to[k].length) { const n = new THREE.Mesh(cut(to[k]), me.material); n.receiveShadow = n.castShadow = true; n.name = me.name; n.userData.own = me.material; struct.add(n); fin[k].push(n); }
      if (KIN.some(k => to[k].length)) { const g = me.geometry; me.geometry = cut(to.rest); g.dispose(); }
    }
  }
  const waits = {}; // חומר מצולם נטען לפני שמחליפים, ולכן הקיר לא מהבהב
  function put(k, m) { const old = M['fin_' + k]; if (m) { m.name = 'fin_' + k; M['fin_' + k] = m; } else delete M['fin_' + k]; fin[k].forEach(q => q.material = m || q.userData.own); if (old) dropFin(old); }
  function finish(o = {}, now) {
    const rl = o.rail || ''; if (rl !== (fins.rail || '')) { fins.rail = rl; rails ??= makeRails(root, M, struct); const w = waits.rail = rails(rl).then(v => { if (v) plan({ light: 1, cut: 1 }, now); }, () => { fins.rail = ''; rails(''); onFail(); }).finally(() => { if (waits.rail === w) delete waits.rail; }); }
    if (!KIN.some(k => o[k]) && !cutUp) return; parts(); let go = false;
    for (const k of KIN) { const id = o[k] || ''; if (id === (fins[k] || '')) continue; fins[k] = id; if (!id) { put(k, null); go = true; continue; }
      const w = waits[k] = makeFin(k, id).catch(() => null).then(m => { if (!m) return; if (fins[k] !== id) return dropFin(m); put(k, m); plan({ light: 1, cut: 1 }); }).finally(() => { if (waits[k] === w) delete waits[k]; }); }
    if (go) plan({ light: 1, cut: 1 }, now);
  }
  // תמונה אחת של חדר מהדגם, בלי לשנות את מה שעל המסך
  async function snap(id, w = 900, h = 900) {
    await Promise.all(Object.values(waits)); work();
    const keep = { ...S }, was = [wk, ar, moved, vw, vh, vis, renderer.getPixelRatio(), low]; const r = rooms.find(q => q.id === id); if (!r || S.photo) return ''; Object.assign(S, { mode: 'whole', room: null, straight: false, flip: false, night: false, look: 'real' }); ar = null; wk = { fov: 72, ...pose(r, furn()) }; light(); rebuild(); renderer.setPixelRatio(1); renderer.setSize(w, h, false); comp.setPixelRatio(1); comp.setSize(w, h); edge.uniforms.px.value.set(1 / w, 1 / h); uFade.fH.value = h; vw = w; vh = vis = h; low = 0; cam.clearViewOffset(); cam.aspect = 1; eye(); cam.updateMatrixWorld(); edge.uniforms.nf.value.set(cam.near, cam.far); let u = ''; for (let i = 0; i < 2; i++) comp.render(); u = renderer.domElement.toDataURL('image/jpeg', 0.88);
    Object.assign(S, keep); [wk, ar, moved, vw, vh, vis] = was; low = was[7]; renderer.setPixelRatio(was[6]); done = ''; light(); rebuild(); size(true); if (!wk && !ar) { moved = false; fly(true); } return u;
  }
  // הבית על המגרש: רקע שקוף, ורק מה שנבנה. הכיוון מגיע מהטלפון
  function plot(o) { if (!o) { if (!ar) return; outOf(); size(true); return; } if (!ar) { outOf(); Object.assign(S, { mode: 'whole', room: null, flip: false, straight: false, look: 'real', night: false }); ar = { fov: 66, turn: 0, q: new THREE.Quaternion(), free: true, tilt: 0 }; tw = null; moved = true; touch(); Object.assign(ar, o); plan({ light: 1, cut: 1, fly: true }); } else { Object.assign(ar, o); eye(); } renderer.domElement.style.opacity = ar.see ?? 1; }

  // "הבית מולי": מסובב את הדגם כך שמרכז הבית נמצא בדיוק לאן שמסתכלים
  function face() { const f = new THREE.Vector3(0, 0, -1).applyQuaternion(ar.q), x = (OUT[0] + OUT[2]) / 2 - ar.x, z = (OUT[1] + OUT[3]) / 2 - ar.z; ar.turn = Math.atan2(x, z) - Math.atan2(f.x, f.z); eye(); }
  const frameNow = () => { edge.uniforms.nf.value.set(cam.near, cam.far); comp.render(); return renderer.domElement; };

  /* העבודה הכבדה מחכה עד אחרי שהמסך החדש כבר מוצג, ורצה פעם אחת גם אם ביקשו כמה דברים יחד */
  let todo = null, wait = 0, cutq = false, quiet = false;
  function plan(o, now) { const f = !todo; todo = { ...todo, ...o }; if (now || document.hidden) return work(); if (f) requestAnimationFrame(() => setTimeout(work)); }
  function work() { const t = todo; todo = null; if (!t) return; if (t.light) light(); if (t.cut) rebuild(); if ('fly' in t) fly(t.fly); if (t.light || t.cut) { prep(meshes()); if (!linked()) wait = performance.now() + 2500; } }
  // בזמן מעבר בין מבטים המידות נעלמות לרגע, וחוזרות כשהבית עומד במקום
  function hush(v) { if (quiet === v) return; quiet = v; svg.classList.toggle('off', v); }
  /* הכנת החומרים מראש. בפעם הראשונה של כל סוג מבט כרטיס המסך מכין אותם, וזה עצר את האפליקציה לשנייה ויותר. כאן זה קורה ברקע, בחתיכות קטנות */
  const spot = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType }), dot = new THREE.Mesh(new THREE.PlaneGeometry(), new THREE.MeshBasicMaterial()), dots = new THREE.Scene(); dot.frustumCulled = false; dots.add(dot);
  const linked = () => renderer.info.programs.every(p => p.isReady());
  const meshes = () => { const s = new Set(), L = []; root.traverse(o => { if (!o.isMesh) return; const k = o.material.uuid + !!o.isBatchedMesh; if (!s.has(k)) { s.add(k); L.push(o); } }); L.push(pad); return L; };
  function prep(L) { dot.material.clippingPlanes = M.plaster.clippingPlanes; dot.material.clipIntersection = true; renderer.setRenderTarget(spot); renderer.render(dots, cam); renderer.compile({ traverse: f => L.forEach(f), traverseVisible() { } }, cam, scene); renderer.setRenderTarget(null); }
  async function warm() {
    const rest = async n => { do await new Promise(r => setTimeout(r, n)); while (held || tw || todo || wait || document.hidden); }, P = [new THREE.Plane(new THREE.Vector3(1, 0, 0), 0), new THREE.Plane(new THREE.Vector3(1, 0, 0), 0)];
    const all = [...meshes(), ...Object.keys(M).filter(k => k.startsWith('cap_')).map(k => new THREE.Mesh(dot.geometry, M[k]))];
    const as = (n, look, night, f) => { const keep = M.plaster.clippingPlanes, sh = renderer.shadowMap.needsUpdate; slice(n ? P : []); lit(look, night); f(); slice(keep); lit(S.look, isNight()); renderer.shadowMap.needsUpdate = sh; };
    for (const [n, look, night] of [[0, 'real', false], [2, 'real', false], [0, 'lines', false], [0, 'real', true], [2, 'real', true]]) {
      for (let i = 0; i < all.length; i += 5) { await rest(12); as(n, look, night, () => prep(all.slice(i, i + 5))); }
      for (let i = 0; i < 200 && !linked(); i++) await rest(25);
      await rest(40); if (S.photo) continue; as(n, look, night, () => { renderer.shadowMap.needsUpdate = true; comp.render(); }); renderer.shadowMap.needsUpdate = true; if (on) comp.render(); dirty = 2;
    }
    api.warm = true;
  }

  const api = {
    S, el: renderer.domElement, modes: Object.keys(MODES), doors: DN,
    // לבדיקות: הדלתות שבקומה שבה עומדים, איפה הן על המסך, ואם הן סגורות
    doorsNow: () => !wk ? [] : items.filter(i => i.dr !== undefined && i.f === wk.f && (i.st === 'c') === shutAt(i)).map(i => { const b = i.bb, v = V([(b[0] + b[3]) / 2, (b[1] + b[4]) / 2, (b[2] + b[5]) / 2]).project(cam); return { dr: i.dr, x: (v.x + 1) / 2 * vw, y: (1 - v.y) / 2 * vh, z: v.z, shut: shutAt(i), on: stuff.children.some(me => me.userData.at.some(q => q[1] === i && me.getVisibleAt(q[0]))) }; }), doorAt: (x, y) => doorAt(x, y)?.dr ?? null, look(a, b = 0) { if (wk) { wk.yaw = a; wk.pitch = b; eye(); } },
    // מצב חדש: go('long', {straight:true, look:'lines'})
    async go(mode, o = {}, now) { outOf(); if (S.photo) { S.photo = false; pr = null; stage.classList.remove('photo'); lens(); want++; } const c = MODES[mode], el = !!ELEV[mode]; Object.assign(S, { mode, room: null, pos: c.pos ?? 0, pos2: c.pos2 ?? 330, flip: !!c.flip, straight: el, look: 'real' }, o); S.groups.openings = el; moved = false; touch(); plan({ light: 1, cut: 1, fly: now }, now); },
    set(o, heavy) { if ('shut' in o) DX.clear(); Object.assign(S, o); drawn = null; if (heavy) plan({ light: 1, cut: 1 }); dirty = Math.max(dirty, 2); },
    cut(v) { S.pos = v; cutq = true; dirty = 2; }, flip() { S.flip = !S.flip; moved = false; plan({ light: 1, cut: 1, fly: false }); },
    hasPhoto, straight(v) { S.straight = v; moved = false; touch(); fly(); }, photo, reset() { moved = false; fly(); },
    pick(id) { outOf(); drawn = null; const r = rooms.find(q => q.id === id); S.room = r ? id : null; moved = false; if (isPlan(S.mode)) { S.straight = !r && S.mode !== 'roof'; touch(); } if (r && (!isPlan(S.mode) || FLOORS[r.f].k !== S.mode)) { S.mode = FLOORS[r.f].k; S.pos = 140; S.flip = false; S.straight = false; S.look = 'real'; touch(); plan({ light: 1, cut: 1 }); } plan({ fly: false }); return r; },
    skin(k) { skin = k; drawn = null; light(); }, backdrop(d, n) { bgSel = { day: d || null, night: n || null }; drawn = null; light(); }, active(v) { on = v; if (v) { size(); dirty = Math.max(dirty, 2); } }, still(now) { fly(true); for (let i = 0; i < 2; i++) { edge.uniforms.nf.value.set(cam.near, cam.far); comp.render(); } dimsNow(); }, size, cover, hold, enter, ride, finish, snap, plot, face, frame: frameNow, step: stepTo, get walk() { return wk; }, get ar() { return ar; }, get zoom() { return k0 / dist(); }, get cam() { return cam; }, parts: { renderer, comp, ao, edge, scene, M, draw: () => dimsNow() },
  };
  light(); rebuild(); size(); fly(true); touch(); new ResizeObserver(() => size()).observe(stage); setTimeout(warm, 500); requestAnimationFrame(frame); document.fonts?.ready.then(() => { dirty = 1; });
  return api;
}
