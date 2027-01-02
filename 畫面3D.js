/* 第一人稱 3D 世界：場景、走動、敵人、魔法特效。不管題目和規則。 */
import * as THREE from 'three';
import { GLTFLoader } from './three/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from './three/jsm/libs/meshopt_decoder.module.js';
import { 章圖, 場景表, 模型表, 屬性表, 具表 } from './世界.js?v=20270103024411';
import { 字魔法 } from './字魔法.js?v=20270103024411';
import { 詞演 } from './詞魔法.js?v=20270103024411';
import { 建氣勢 } from './氣勢.js?v=20270103024411';

const V = (x, y, z) => new THREE.Vector3(x, y, z), 格 = 5, 眼 = 1.65, 夾 = (v, a, b) => Math.max(a, Math.min(b, v)), 隨 = (a, b) => a + Math.random() * (b - a);
const 緩 = t => t * t * (3 - 2 * t), 衝出 = t => 1 - Math.pow(1 - t, 3);
let R, S, cam, W = 1, H = 1, 鐘 = 0, 世 = null, 補 = [], 品質 = 2, 後 = null, 環境;
export const 玩 = { x: 0, z: 0, yaw: 0, pitch: 0, mx: 0, my: 0, 可動: false, 步: 0, 速: 1 };
const 倉 = {}, 讀 = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);

/* ---------- 補間與等待 ---------- */
export function 動(秒, f, 緩動 = 緩) { return new Promise(r => 補.push({ t: 0, 秒, f, 緩動, r })); }
export const 停 = 秒 => 動(秒, () => { });
/* 暫停：動畫、等待、筆順示範全部停住 */
let 凍起 = 0, 凍總 = 0; export const 凍結 = v => { if (v && !凍起) 凍起 = performance.now(); else if (!v && 凍起) { 凍總 += performance.now() - 凍起; 凍起 = 0; } }; export const 刻 = () => (凍起 || performance.now()) - 凍總;
function 跑補(dt) { const a = 補; 補 = []; for (const k of a) { k.t += dt; const p = Math.min(1, k.t / k.秒); k.f(k.緩動(p), p); if (p < 1) 補.push(k); else k.r(); } }

/* ---------- 模型 ---------- */
async function 載(名) {
  if (倉[名]) return 倉[名];
  return 倉[名] = (async () => {
    const g = (await 讀.loadAsync(new URL('./模型/' + 名 + '.glb?v=20270103024411', import.meta.url).href)).scene, 設 = 模型表[名] || {}, o = new THREE.Group(), 內 = new THREE.Group();
    內.add(g); 內.rotation.set(設.rx || 0, (設.yaw || 0) * Math.PI / 180, 設.rz || 0); 內.updateMatrixWorld(true);
    const b = new THREE.Box3().setFromObject(內), s = b.getSize(V()), k = 設.寬 ? 設.寬 / s.x : (設.高 || 1) / s.y, c = b.getCenter(V());
    內.scale.multiplyScalar(k); 內.position.set(-c.x * k, 設.中 ? -c.y * k : -b.min.y * k, -c.z * k); o.add(內);
    o.traverse(m => { if (m.isMesh) { m.material.envMapIntensity = .9; if (m.material.map) m.material.map.anisotropy = 4; m.frustumCulled = true; } });
    o.userData.尺 = s.multiplyScalar(k); return o;
  })().catch(e => { delete 倉[名]; throw e; });
}
export async function 預載(名單, 進度) { let n = 0; await Promise.all([...new Set(名單)].map(async x => { await 載(x); 進度?.(++n / 名單.length); })); }
async function 放(名) { const o = (await 載(名)).clone(true); o.userData = { ...(await 載(名)).userData }; return o; }
/* 同一模型大量重複：合成 InstancedMesh */
async function 群放(名, 位) {
  const src = await 載(名), g = new THREE.Group(); if (!位.length) return g; src.updateMatrixWorld(true); const M = new THREE.Matrix4(), T = new THREE.Object3D();
  src.traverse(m => { if (!m.isMesh) return; const I = new THREE.InstancedMesh(m.geometry, m.material, 位.length); 位.forEach(([x, y, z, r = 0, s = 1], i) => { T.position.set(x, y, z); T.rotation.set(0, r, 0); T.scale.setScalar(s); T.updateMatrix(); I.setMatrixAt(i, M.multiplyMatrices(T.matrix, m.matrixWorld)); }); I.frustumCulled = false; I.userData.全 = I.instanceMatrix.array.slice(); I.userData.位 = 位; I.userData.型 = 名; g.add(I); });
  return g;
}
/* 地圖變大後，只畫鏡頭前面和身邊的牆、地板、燈：轉頭或走動才重排一次，iPad 才順 */
/* 中間隔著實心的牆塊就看不到（牆都一樣高）。從中間到兩邊五條線全被擋才算，擦到邊的不算擋 */
function 遮(w, dx, dz, d) { const px = -dz / d, pz = dx / d; for (const s of [0, 1.8, -1.8, 3.3, -3.3]) { let 通 = true; for (let t = 2; t < d - 4; t += .9) { const k = t / d, x = 玩.x + (dx + px * s) * k, z = 玩.z + (dz + pz * s) * k; const c = Math.round(x / 格), r = Math.round(z / 格); if (!w.有(c, r) && Math.abs(x / 格 - c) < .4 && Math.abs(z / 格 - r) < .4) { 通 = false; break; } } if (通) return false; } return true; }
function 裁(w) {
  const 魔法 = S.children.some(o => o.userData.魔法), c = w.裁 ??= { x: 1e9, z: 0, a: 0 }; if (c.魔法 === 魔法 && c.寬 === W && Math.hypot(玩.x - c.x, 玩.z - c.z) < .6 && Math.abs(玩.yaw - c.a) < .06) return; c.魔法 = 魔法; c.寬 = W; c.x = 玩.x; c.z = 玩.z; c.a = 玩.yaw; const fx = -Math.sin(玩.yaw), fz = -Math.cos(玩.yaw), 半 = Math.cos(Math.min(1.35, Math.atan(Math.tan(cam.fov * Math.PI / 360) * cam.aspect) + .2));
  w.群們 ??= (() => { const a = []; w.g.traverse(o => { if (o.isInstancedMesh && o.userData.全) a.push(o); }); return a; })();
  for (const o of w.門景 || []) {
    const dx = o.position.x - 玩.x, dz = o.position.z - 玩.z, d = Math.hypot(dx, dz);
    o.visible = d < 12 || (d < (魔法 ? 20 : 45) && (w.設.戶外 || !遮(w, dx, dz, d)));
  }
  if (w.寫處) {
    const { x, z } = w.寫處.組.position, d = Math.hypot(x - 玩.x, z - 玩.z);
    w.寫處.組.visible = d < 12 || (d < (魔法 ? 17 : 48) && (w.設.戶外 || !遮(w, x - 玩.x, z - 玩.z, d)));
  }
  for (const I of w.群們) {
    const { 全, 位, 型 } = I.userData, A = I.instanceMatrix.array, 近 = [];
    /* 大招與組合技會同時放出多個模型，把遠景面數留給這些特效。 */
    const 配額 = 魔法 ? { 吊燈: 2, 拱門: 2, 書架: 1, 地板: 24 } : { 吊燈: 5, 拱門: 3, 書架: 3, 地板: 44 };
    const 館 = w.設.牆 === '書牆', 溫室 = w.設.溫室;
    if (館 || 溫室 || w.設.鐘塔) Object.assign(配額, 魔法 ? { 吊燈: 1, 拱門: 1, 地板: 20 } : { 吊燈: 3, 拱門: 2, 地板: 36 });
    const 上限 = 型 === (w.設.牆 || '牆') ? (魔法 ? 溫室 ? 6 : 館 ? 9 : 13 : 溫室 ? 13 : 館 ? 18 : 24) : 配額[型] || 位.length;
    for (let i = 0; i < 位.length; i++) {
      const dx = 位[i][0] - 玩.x, dz = 位[i][2] - 玩.z, d = Math.hypot(dx, dz);
      if (d > 9 && (d > 96 || (dx * fx + dz * fz + 7) / Math.hypot(dx + fx * 7, dz + fz * 7) < 半 || (d > 14 && 位[i][1] < 2 && 遮(w, dx, dz, d)))) continue;
      近.push([d, i]);
    }
    if (近.length > 上限) { 近.sort((a, b) => a[0] - b[0]); 近.length = 上限; }
    近.forEach(([, i], n) => A.set(全.subarray(i * 16, i * 16 + 16), n * 16));
    I.count = 近.length; I.visible = I.count > 0; I.instanceMatrix.needsUpdate = true;
  }
}

/* ---------- 光點材質 ---------- */
function 畫布圖(w, h, f) { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
let 光點圖, 光束圖;
function 星光(n, 大小 = .12, 色 = 0xffffff) {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3).fill(1), 3));
  const p = new THREE.Points(g, new THREE.PointsMaterial({ size: 大小, map: 光點圖, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, color: 色, vertexColors: true, fog: false })); p.frustumCulled = false; return p;
}
const 光暈 = (色, s, op = 1) => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: 光點圖, color: 色, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); m.scale.setScalar(s); return m; };

/* ---------- 後製：自己寫的泛光＋電影調色 ---------- */
function 建後製() {
  const 框 = (w, h, o = {}) => new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, ...o }), q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), sc = new THREE.Scene(), oc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); q.frustumCulled = false; sc.add(q);
  const vs = 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', M = (fs, un) => new THREE.ShaderMaterial({ vertexShader: vs, fragmentShader: 'varying vec2 u;' + fs, uniforms: un, depthTest: false, depthWrite: false, toneMapped: false });
  const 主 = 框(4, 4, { samples: 4 }), a = 框(4, 4), b = 框(4, 4), c = 框(4, 4), d = 框(4, 4);
  const 亮 = M('uniform sampler2D t;void main(){vec3 c=min(texture2D(t,u).rgb,vec3(12.));float l=max(c.r,max(c.g,c.b));gl_FragColor=vec4(c*smoothstep(.85,1.8,l),1.);}', { t: { value: null } });
  const 糊 = M('uniform sampler2D t;uniform vec2 d;void main(){vec3 c=texture2D(t,u).rgb*.227;c+=(texture2D(t,u+d*1.385).rgb+texture2D(t,u-d*1.385).rgb)*.316;c+=(texture2D(t,u+d*3.231).rgb+texture2D(t,u-d*3.231).rgb)*.0703;gl_FragColor=vec4(c,1.);}', { t: { value: null }, d: { value: new THREE.Vector2() } });
  const 合 = M(`uniform vec2 cp;uniform float asp,rr,rs,zb;uniform sampler2D t,g1,g2;uniform float 亮度,閃,灰;uniform vec3 閃色;
    vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
    /* 衝擊波：把畫面推歪一圈，外加一點色散；zb＝從爆點往外拉的光 */
    void main(){vec2 v=u,dd=(u-cp)*vec2(asp,1.);float L=length(dd);if(rs>.0005){float w=exp(-pow((L-rr)/.07,2.))*rs;v=u-dd/max(L,1e-3)/vec2(asp,1.)*w;}vec3 c=texture2D(t,v).rgb;if(rs>.0005){vec2 o=(u-cp)*rs*.16;c.r=texture2D(t,v+o).r;c.b=texture2D(t,v-o).b;}if(zb>.01){vec3 z=vec3(0.);for(int i=1;i<=6;i++)z+=texture2D(g1,mix(u,cp,float(i)*.11)).rgb*(1.-float(i)*.12);c+=min(z*zb*.12,vec3(1.2));}c+=texture2D(g1,u).rgb*.55+texture2D(g2,u).rgb*.7;c*=亮度;c+=閃色*閃;
    float l=dot(c,vec3(.3,.59,.11));c=mix(c,vec3(l)*vec3(.82,.95,1.1),灰);c=aces(c*.82);l=dot(c,vec3(.3,.59,.11));c=max(vec3(0.),mix(vec3(l),c,1.28));
    c=mix(c,c*vec3(.93,1.,1.08),(1.-l)*.5);vec2 q=u-.5;c*=1.-dot(q,q)*.75;gl_FragColor=vec4(pow(c,vec3(.4545)),1.);}`.replace(/亮度/g, 'ex').replace(/閃色/g, 'fc').replace(/閃/g, 'fl').replace(/灰/g, 'gy'), { t: { value: null }, g1: { value: null }, g2: { value: null }, ex: { value: 1 }, fl: { value: 0 }, fc: { value: new THREE.Color(1, 1, 1) }, gy: { value: 0 }, cp: { value: new THREE.Vector2(.5, .5) }, asp: { value: 1 }, rr: { value: 0 }, rs: { value: 0 }, zb: { value: 0 } });
  const 過 = (m, to) => { q.material = m; R.setRenderTarget(to); R.render(sc, oc); };
  return {
    合, 大小(w, h) { 主.setSize(w, h); a.setSize(w >> 2, h >> 2); b.setSize(w >> 2, h >> 2); c.setSize(w >> 4, h >> 4); d.setSize(w >> 4, h >> 4); },
    畫() {
      R.setRenderTarget(主); R.render(S, cam); this.呼 = R.info.render.calls; this.面 = R.info.render.triangles; 亮.uniforms.t.value = 主.texture; 過(亮, a);
      const 糊次 = (x, y, src) => { 糊.uniforms.t.value = src.texture; 糊.uniforms.d.value.set(1 / x.width, 0); 過(糊, y); 糊.uniforms.t.value = y.texture; 糊.uniforms.d.value.set(0, 1 / x.height); 過(糊, x); };
      糊次(a, b, a); 糊次(c, d, a); 糊次(c, d, c); 合.uniforms.t.value = 主.texture; 合.uniforms.g1.value = a.texture; 合.uniforms.g2.value = c.texture; 過(合, null);
    }
  };
}

/* ---------- 啟動 ---------- */
export async function 啟動(canvas) {
  R = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' }); R.toneMapping = THREE.NoToneMapping; R.outputColorSpace = THREE.LinearSRGBColorSpace;
  S = new THREE.Scene(); cam = new THREE.PerspectiveCamera(66, 1, .05, 220); cam.rotation.order = 'YXZ'; S.add(cam);
  光點圖 = 畫布圖(64, 64, (c) => { const g = c.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, '#fff'); g.addColorStop(.25, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 64, 64); });
  光束圖 = 畫布圖(64, 256, (c) => { const g = c.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, 'rgba(255,255,255,.9)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 64, 256); c.globalCompositeOperation = 'destination-in'; const k = c.createLinearGradient(0, 0, 64, 0); k.addColorStop(0, 'rgba(0,0,0,0)'); k.addColorStop(.5, '#000'); k.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = k; c.fillRect(0, 0, 64, 256); });
  /* 金屬反光用的小環境 */
  const e = new THREE.Scene(); e.background = new THREE.Color(.03, .05, .08); [[0, 6, 0, 2.2, 1.5, .8, 5], [6, 1, 0, .2, .9, 1.1, 3], [-6, 1, 0, 1.6, .8, .3, 3], [0, 1, 6, .3, .5, .9, 4], [0, 1, -6, .5, .6, .8, 4]].forEach(([x, y, z, r, g, b, s]) => { const m = new THREE.Mesh(new THREE.BoxGeometry(s, s * .4, s), new THREE.MeshBasicMaterial({ color: new THREE.Color(r * 2, g * 2, b * 2) })); m.position.set(x, y, z); e.add(m); });
  環境 = new THREE.PMREMGenerator(R).fromScene(e, .04).texture; S.environment = 環境; 後 = 建後製(); 氣 = 建氣勢(S);
  /* 手上的魔杖 */
  const 杖 = await 放('魔杖'); 杖.scale.setScalar(.62); const 手 = new THREE.Group(); 手.add(杖); 手.position.set(.34, -.34, -.62); cam.add(手); const 尖 = 光暈(0x6ff2e4, .16, .9); { 手.updateMatrixWorld(true); const v = V(), 高 = V(0, -9, 0), 反 = 手.matrixWorld.clone().invert(); 杖.traverse(m => { if (!m.isMesh) return; const P = m.geometry.attributes.position; for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(m.matrixWorld).applyMatrix4(反); if (v.y > 高.y) 高.copy(v); } }); 尖.position.copy(高).add(V(0, -.02, 0)); }; 手.add(尖); const 尖光 = new THREE.PointLight(0xffd9a0, 7, 15, 1.7); 尖光.position.set(.1, .1, -.6); cam.add(尖光);
  cam.userData = { 手, 杖, 尖, 尖光 }; 尺寸(); let 前 = performance.now(), 慢 = 0;
  const 圈 = t => { requestAnimationFrame(圈); const d = Math.min(.05, (t - 前) / 1000); 慢 = 慢 * .97 + (t - 前) * .03; 前 = t; if (document.hidden) return; if (品質 > 1 && 鐘 > 15 && 慢 > 30 && !圈.降) { 圈.降 = 1; 品質 = 1; 尺寸(); } for (let i = 0; i < 玩.速; i++) 更新(d); 後.畫(); }; requestAnimationFrame(圈);
}
export function 尺寸() { W = innerWidth; H = innerHeight; const p = Math.min(devicePixelRatio || 1, 品質 > 1 ? 1.6 : 1.1); R.setPixelRatio(p); R.setSize(W, H, false); 後.大小(Math.floor(W * p), Math.floor(H * p)); cam.aspect = W / H; cam.fov = W > H ? 64 : 78; cam.updateProjectionMatrix(); }
export const 統計 = () => ({ 呼叫: 後.呼, 三角: 後.面, 幾何: R.info.memory.geometries, 貼圖: R.info.memory.textures, 品質 });

/* ---------- 場景 ---------- */
export const 中 = (c, r) => [c * 格, r * 格];
/* 中庭的遠景畫在一圈天幕上，近處的矮牆和花台才需要立體模型。拱門內的遠景沿用同一張畫法。 */
function 塔影(c, w, h) {
  const 天 = c.createLinearGradient(0, 0, 0, h);
  for (const [p, 色] of [[0, '#152858'], [.39, '#5269be'], [.66, '#efa0ac'], [.77, '#ffd09c'], [1, '#8777b6']]) 天.addColorStop(p, 色);
  c.fillStyle = 天; c.fillRect(0, 0, w, h);
  const 亂 = i => (Math.sin(i * 137.7) * 4387.381 % 1 + 1) % 1;
  for (let i = 0; i < w * .45; i++) {
    c.fillStyle = i % 8 ? '#ffffff88' : '#ffefae'; const s = i % 8 ? 1 : 2.5;
    c.fillRect(亂(i) * w, 亂(i + 13.27) * h * .57, s, s);
  }
  const 月 = w * .43, y = h * .34, r = h * .088, 暈 = c.createRadialGradient(月, y, r, 月, y, r * 3.6);
  暈.addColorStop(0, '#ffe5bd95'); 暈.addColorStop(1, '#fff0d000'); c.fillStyle = 暈; c.fillRect(0, 0, w, h);
  c.fillStyle = '#fff4ce'; c.beginPath(); c.arc(月, y, r, 0, Math.PI * 2); c.fill();
  for (let j = 0; j < 3; j++) {
    c.fillStyle = ['#bf89a9', '#8872a2', '#575380'][j]; c.beginPath(); c.moveTo(0, h);
    for (let x = 0; x <= w; x += 4) { const t = x / w * 2 * Math.PI; c.lineTo(x, h * (.73 + .06 * j + .07 * Math.sin(t * 8 + j) + .03 * Math.sin(t * 23 + j * 15) + .008 * Math.sin(t * 120))); }
    c.lineTo(w, h); c.fill();
  }
  for (let i = 0; i < w / h * 2.1; i++) {
    const x = (i + .48) * h / 2.1, b = h * (.5 + .2 * 亂(i * 3 + 1)), a = h * (.032 + 亂(i * 12) * .022);
    for (const [dx, dy, 比] of [[-2, 2, .55], [1.8, 1, .66], [0, 0, 1]]) {
      const u = x + dx * a, v = b + dy * a, s = a * 比;
      c.fillStyle = 比 < 1 ? '#464578' : '#303158'; c.fillRect(u - s, v, 2 * s, h - v);
      c.fillRect(u - 1.14 * s, v + .16 * s, 2.28 * s, .16 * s);
      c.beginPath(); c.moveTo(u - 1.3 * s, v); c.quadraticCurveTo(u - .45 * s, v - .7 * s, u, v - 3.9 * s); c.quadraticCurveTo(u + .45 * s, v - .7 * s, u + 1.3 * s, v); c.fill();
      c.fillStyle = '#ffd382'; c.fillRect(u - 1, v - 4.1 * s, 2, .34 * s);
      for (let k = 0; k < 4; k++) for (const z of [-.5, 0, .5]) if (亂(k * 5 + i + z) > .22) c.fillRect(u + (z - .06) * s, v + (.62 + k * .94) * s, .13 * s, .41 * s);
    }
  }
}
function 自建面(g, 幾何, 材, 丟圖 = false) {
  const o = new THREE.Mesh(幾何, 材); o.userData = { 自建: true, 丟圖 }; g.add(o); return o;
}
function 建中庭(g, 牆) {
  const 幕 = 自建面(g, new THREE.CylinderGeometry(72, 72, 42, 64, 1, true), new THREE.MeshBasicMaterial({ map: 畫布圖(4096, 512, 塔影), side: THREE.BackSide, fog: false }), true);
  幕.position.set(20, 13, 20); 幕.rotation.y = -.43;
  const t = new THREE.Object3D();
  for (const [寬, 高, 厚, y, 色] of [[5.08, .85, .42, .37, 0x786b86], [5.17, .13, .61, .86, 0xeac187], [.62, 1.2, .62, .55, 0xb3a1b1]]) {
    const o = new THREE.InstancedMesh(new THREE.BoxGeometry(寬, 高, 厚), new THREE.MeshStandardMaterial({ color: 色 }), 牆.length);
    牆.forEach(([x, , z, r], i) => { t.rotation.y = r; t.position.set(x, y, z); if (寬 < 1) t.translateX(2.45); t.updateMatrix(); o.setMatrixAt(i, t.matrix); });
    o.userData.自建 = 1; g.add(o);
  }
}
/* 每個拱門用一張透景和一座實體拱門，不必同時維持兩個世界。 */
function 門景(c, w, h, 名, 色調) {
  const 庭 = 名 === '中庭', 廊 = 名 === '長廊';
  if (庭) {
    c.save(); c.translate(-w * .36, 0); 塔影(c, w * 2, h * .86); c.restore();
  } else {
    const 光 = c.createRadialGradient(w / 2, h * .62, 1, w / 2, h * .62, h * .7);
    const 色 = { 長廊: '#255778', 工坊: '#ac4523', 廚房: '#b46938', 天文台: '#3f4288' };
    光.addColorStop(0, 廊 ? '#afe9ec' : 名 === '天文台' ? '#c7d3ff' : '#ffdfa4'); 光.addColorStop(.4, 色調 || 色[名] || '#a06750'); 光.addColorStop(1, '#151832');
    c.fillStyle = 光; c.fillRect(0, 0, w, h);
    for (let i = 5; i > 0; i--) {
      const r = w * .44 / i;
      c.strokeStyle = 廊 ? '#223449' : '#33243a'; c.lineWidth = r * .18;
      c.beginPath(); c.moveTo(w / 2 - r, h * .73 + r); c.arc(w / 2, h * .68 - r * .7, r, Math.PI, Math.PI * 2); c.lineTo(w / 2 + r, h * .73 + r); c.stroke();
      c.lineWidth = 2; c.strokeStyle = '#eec985'; c.stroke();
      for (const dx of [-.85,.85]) { c.fillStyle = '#ffe6a7'; c.fillRect(w / 2 + r * dx, h * .68 - r * .52, .058 * r, .17 * r); }
    }
  }
  const 地 = c.createLinearGradient(0, h * .73, 0, h); 地.addColorStop(0, 庭 ? '#dbadb0' : 廊 ? '#4c8294' : '#bc8c72'); 地.addColorStop(1, '#302d44');
  c.fillStyle = 地; c.fillRect(0, h * .73, w, h * .27); c.strokeStyle = '#302d448c'; c.lineWidth = 3;
  for (let i = -5; i <= 5; i++) { c.beginPath(); c.moveTo(w / 2, h * .71); c.lineTo(w * (.5 + i * .25), h); c.stroke(); }
}
/* 湖底鐘塔。玻璃後方繪出遠景，魚群和氣泡在窗框與遠景之間活動。 */
function 塔窗(c, w, h, 設) {
  const 海=設.湖窗, 街=設.簡稱==='街', 潮=設.簡稱==='潮', 塔=設.簡稱==='塔';
  const 色=n=>'#'+new THREE.Color(n).getHexString(), 底=c.createLinearGradient(0,0,0,h);
  let 種=853; const 亂=()=> (種=種*16807%2147483647)/2147483647;
  底.addColorStop(0,海?'#7dfbff':色(設.天頂));
  底.addColorStop(.38,海?潮?'#1bb89b':街?'#6273ad':'#017eac':色(設.天邊));
  底.addColorStop(1,海?'#031938':'#101129');c.fillStyle=底;c.fillRect(0,0,w,h);
  if(海){
    for(let i=0;i<14;i++){
      const x=亂()*1.3*w;
      const 光=c.createLinearGradient(x,0,x-200,h);光.addColorStop(0,'#ccffff41');光.addColorStop(1,'#9affff00');
      c.fillStyle=光;c.beginPath();c.moveTo(x,0);c.lineTo(x+亂()*36,0);c.lineTo(x-170,h);c.lineTo(x-265,h);c.fill();
    }
    for(let j=0;j<3;j++){
      c.fillStyle=['#0c335f50','#061e47a0','#051937'][j];
      c.beginPath();c.moveTo(0,h);for(let i=0;i<=18;i++)c.lineTo(w*i/18,h*(.63+.08*j+亂()*.1));c.lineTo(w,h);c.fill();
      for(let i=0;i<15;i++){
        const x=亂()*w, y=h*(.75+.08*j), z=(.03+亂()*.23)*h;
        c.beginPath();c.moveTo(x,y);c.bezierCurveTo(x+30,y-z*.52,x-25,y-z*.65,x+15,y-z);
        c.bezierCurveTo(x-42,y-z*.67,x+18,y-z*.43,x-13,y);c.fill();
      }
    }
    if(街){
      const 枝=(x,y,l,a,n)=>{
        const u=x+Math.sin(a)*l,v=y-Math.cos(a)*l;
        c.lineCap='round';c.lineWidth=n*3;c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke();
        if(n>1)for(const s of [-1,1])枝(u,v,l*.71,a*.67+s*(亂()*.7+.25),n-1);
      };
      for(let i=0;i<9;i++){c.strokeStyle=['#ac3362','#ff766b','#ffbf86'][i%3];枝(亂()*w,h*.93,24+亂()*56,亂()-.5,5);}
    }
    if(潮)for(let i=0;i<23;i++){c.fillStyle=i%2?'#6bffed91':'#25c4df7c';c.fillRect(w*.18,h*(.25+.024*i),i%5?12:34,4);}
  } else {
    /* 金屬窗裡的遠塔剪影和鐘擺。 */
    for(let i=0;i<17;i++){
      const x=亂()*w,y=h*(.52+.3*亂());
      c.fillStyle=亂()>.5?'#281738ac':'#131631c9';c.fillRect(x,y,42,h);
      c.beginPath();c.moveTo(x-5,y);c.lineTo(x+21,y-80);c.lineTo(x+47,y);c.fill();
      c.fillStyle='#ffca83';for(let j=0;j<3;j++)c.fillRect(x+16,y+j*22+8,6,10);
    }
    for(let j=0;j<60;j++){c.fillStyle='#ffe9c4ad';c.fillRect(亂()*w,亂()*h*.62,2.8,2.8);}
    for(const x of [w*.23,w*.77]){c.fillStyle='#513546';c.fillRect(x-6,0,12,h);c.fillStyle='#ffc882';c.fillRect(x-3,0,3,h);}
    if(塔)for(let j=0;j<12;j++){
      const x=64+j*32,y=.8*h-j*24;
      c.fillStyle='#281e47';c.fillRect(x,y,42,h);c.fillStyle='#f9c27b';c.fillRect(x-2,y,44,5);
    }
  }
  for(let i=0;i<80;i++){c.fillStyle='#d7ffff6d';c.beginPath();c.arc(亂()*w,亂()*h,亂()*2.5,0,6.29);c.fill();}
  /* 拱頂、鉚釘與玻璃反光。 */
  const 框=c.createLinearGradient(0,0,w,0);
  for(const [p,s] of [[0,'#201525'],[.09,'#705036'],[.28,'#342738'],[.55,'#643e31'],[.9,'#38243c'],[1,'#1c1023']])框.addColorStop(p,s);
  c.beginPath();c.rect(0,0,w,h);c.moveTo(32,h*.87);c.lineTo(32,h*.33);c.bezierCurveTo(32,h*.14,173,75,256,44);
  c.bezierCurveTo(w-173,75,w-32,h*.14,w-32,h*.33);c.lineTo(w-32,h*.87);c.closePath();
  c.fillStyle=框;c.fill('evenodd');c.strokeStyle='#f6c673';c.lineWidth=6;c.stroke();
  for(const x of [15,w-15])for(let j=1;j<10;j++){c.fillStyle='#ecb677';c.beginPath();c.arc(x,j*h/10,4,0,6.3);c.fill();}
  for(const x of [94,132,411]){c.strokeStyle='#cef9ff24';c.lineWidth=x===132?4:21;c.beginPath();c.moveTo(x,h*.26);c.lineTo(x-56,h*.85);c.stroke();}
  c.fillStyle='#241e34';c.fillRect(0,h*.91,w,h*.08);
  c.strokeStyle='#b78353';c.lineWidth=4;c.strokeRect(42,h*.925,w-84,h*.05);
}
/* 重複的窗框、齒輪和小樓梯各合成一批。 */
function 塔批(g,形,材,n) {
  const o=new THREE.InstancedMesh(形,材,n);
  o.userData.自建=1;o.frustumCulled=false;g.add(o);return o;
}
function 銅輪形(){
  const 形=new THREE.Shape(), 洞=new THREE.Path();
  for(let i=0;i<16;i++)for(const [j,r] of [[0,.83],[.15,1],[.58,1],[.73,.83]]){
    const a=(i+j)*Math.PI/8;形[i||j?'lineTo':'moveTo'](Math.sin(a)*r,Math.cos(a)*r);
  }
  洞.absarc(0,0,.65,0,Math.PI*2);形.holes.push(洞);
  return new THREE.ExtrudeGeometry(形,{depth:.11,bevelEnabled:false,curveSegments:16});
}
function 建塔窗(w,牆,遠,高) {
  const {設,g}=w, 海=設.湖窗, 王=設.王座, 塔=設.簡稱==='塔', n=牆.length;
  遠.material.dispose();
  遠.material=new THREE.MeshBasicMaterial({map:畫布圖(512,640,(...a)=>塔窗(...a,設))});遠.userData.丟圖=1;w.窗色=遠.material.color;
  const t=new THREE.Object3D(), 金=new THREE.MeshStandardMaterial({color:0xffc479,metalness:.52,roughness:.32,emissive:0x4d2211});
  const 梁=塔批(g,new THREE.BoxGeometry(),金,n*3);
  牆.forEach(([x,,z,r],i)=>{
    t.rotation.set(0,r,0);
    for(const [j,y,寬,厚] of [[0,.15,5.6,.32],[1,.78,5.6,.08],[2,高,5.6,.29]]){
      t.position.set(x,y,z);t.scale.set(寬,厚,.44);t.updateMatrix();梁.setMatrixAt(i*3+j,t.matrix);
    }
  });
  if(海){
    const 身=new THREE.Shape();
    身.moveTo(-.6,0);身.quadraticCurveTo(0,.49,.43,0);身.lineTo(.76,.24);身.lineTo(.69,0);身.lineTo(.76,-.23);身.lineTo(.43,0);身.quadraticCurveTo(0,-.41,-.6,0);
    const 魚=塔批(g,new THREE.ShapeGeometry(身,5),new THREE.MeshBasicMaterial({color:0x063452,side:THREE.DoubleSide}),n*3);
    const 泡=塔批(g,new THREE.RingGeometry(.86,1,12),new THREE.MeshBasicMaterial({color:0xa3fffa,transparent:true,opacity:.55,depthWrite:false}),n*4);
    let 流=0,前=鐘,靜=false;
    w.飄動=時=>{
      const dt=Math.min(.1,時-前);前=時;
      const k=w.寫處?.種類;
      if(k||設.簡稱==='潮')流+=dt*(k==='浪'?2:k==='緩'?.42:1);
      else if(靜)return;
      靜=true;
      牆.forEach(([x,,z,r],i)=>{
        t.rotation.set(0,r,0);
        for(let j=0;j<3;j++){
          const a=i*7.12+j*.71+流*.48;
          t.position.set(x,高*(.54+.1*Math.sin(i*3+j*4+流*.55)),z);t.translateX(1.58*Math.sin(a));t.translateZ(-.07);
          t.scale.set(-Math.cos(a)*.61,.56,1);t.updateMatrix();魚.setMatrixAt(i*3+j,t.matrix);
        }
        for(let j=0;j<4;j++){
          const a=(i*.143+j*.273+流*.146)%1;
          t.position.set(x,1+a*(高-2.14),z);t.translateX(1.58*Math.sin(i+j*34)+.1*Math.sin(7*a));t.translateZ(.06);
          t.scale.setScalar((.05+.027*j)*Math.sin(a*Math.PI));t.updateMatrix();泡.setMatrixAt(i*4+j,t.matrix);
        }
      });
      魚.instanceMatrix.needsUpdate=泡.instanceMatrix.needsUpdate=true;
    };
    w.飄動(鐘);
    /* 從水面透下來的亮紋。 */
    const 波=畫布圖(512,512,c=>{
      c.fillStyle='#08497c';c.fillRect(0,0,512,512);
      for(let i=0;i<48;i++){
        c.strokeStyle=i%2?'#60faff49':'#bbffff56';c.lineWidth=i%3+1;c.beginPath();
        for(let x=0;x<=512;x+=4)c.lineTo(x,i*11+Math.sin(x*.049+i*5)*9+Math.sin(x*.0245+i*.3)*22);
        c.stroke();
      }
    });
    波.wrapS=波.wrapT=THREE.RepeatWrapping;波.repeat.set(6,9);
    const 頂=自建面(g,new THREE.PlaneGeometry(90,118).rotateX(Math.PI/2),new THREE.MeshBasicMaterial({map:波}),true);頂.position.set(20,高+.15,35);
  } else {
    /* 留出能看見夜景的窗格。鐘面與齒輪成組分布在窗間。 */
    const 壁鐘=牆.filter(([x,,z,r],i)=>王?Math.abs(x-15)>6&&z<22&&i%3===0:塔?i%3===1:i%3!==2);
    const 輪=塔批(g,銅輪形(),金.clone(),壁鐘.length);
    const 盤=塔批(g,new THREE.CircleGeometry(1,32),new THREE.MeshBasicMaterial({map:鐘面圖()}),壁鐘.length);
    盤.userData.丟圖=1;
    const 半=i=>塔?1.6:i%2?1.87:1.42;
    壁鐘.forEach(([x,,z,r],i)=>{
      t.rotation.set(0,r,0);t.position.set(x,i%2?3.72:3.15,z);t.translateZ(.15);
      t.scale.setScalar(半(i)*.67);t.updateMatrix();盤.setMatrixAt(i,t.matrix);
    });
    if(塔){
      /* 頭頂盤旋的銅階只作為遠景，不進地圖碰撞或自動尋路。 */
      const 階=塔批(g,new THREE.BoxGeometry(3.6,.34,1.78),金.clone(),88);
      const 欄=塔批(g,new THREE.BoxGeometry(.11,1.65,.11),金.clone(),88);
      const 點=[];
      for(let i=0;i<88;i++){
        const a=i*Math.PI/26;
        t.rotation.set(0,a,0);t.position.set(20,7.45+i*.14,39);t.translateX(14);
        t.scale.setScalar(1);t.updateMatrix();階.setMatrixAt(i,t.matrix);
        階.setColorAt(i,new THREE.Color(i%3?0xb994bf:0xffe9ac));
        t.translateX(-1.64);t.translateY(.92);t.updateMatrix();欄.setMatrixAt(i,t.matrix);
        點.push(t.position.clone().setY(t.position.y+.82));
      }
      自建面(g,new THREE.TubeGeometry(new THREE.CatmullRomCurve3(點),128,.11,6,false),金.clone());
    }
    const 主鐘=王?大鐘(g,5.3):null;
    if(王){
      主鐘.組.position.set(15,5.54,-.4);w.塔鐘=主鐘;
      const 殼=自建面(主鐘.組,new THREE.TorusGeometry(1,.042,8,72),金.clone());
      殼.position.z=-.012;
      const 座=自建面(g,new THREE.CylinderGeometry(5.1,5.3,.86,48),金.clone());
      座.position.set(15,.12,-.25);座.scale.z=.23;
      const 時環=自建面(g,new THREE.RingGeometry(3.2,4.56,80).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({map:鐘面圖(false)}),true);
      時環.position.set(15,.076,10);
      const 兩翼=塔批(g,銅輪形(),金.clone(),6);
      for(let j=0;j<6;j++){
        const s=j%2?1:-1,i=j>>1;
        t.position.set(15+s*[6.7,8.5,8.9][i],[4.8,2.4,7.2][i],-1.26);
        t.rotation.set(0,0,j*.4);t.scale.setScalar([2.58,1.36,1.13][i]);t.updateMatrix();兩翼.setMatrixAt(j,t.matrix);
      }
    }
    let 角=0,前=鐘;
    w.飄動=時=>{
      const 正=王?(!w.敵們?.length||w.敵們[0].淨):!!w.寫處?.字;
      角+=Math.min(.1,時-前)*.11*(正?1:-1);前=時;
      壁鐘.forEach(([x,,z,r],i)=>{
        t.rotation.set(0,r,角*(i%2?1:-1),'YXZ');t.position.set(x,i%2?3.72:3.15,z);t.translateZ(.12);
        t.scale.setScalar(半(i));t.updateMatrix();輪.setMatrixAt(i,t.matrix);
      });
      輪.instanceMatrix.needsUpdate=true;
      if(主鐘)主鐘.指向(-角*2,-角*.22);
    };
    w.飄動(鐘);
  }
}
/* 鐘面只有刻度，沒有計時功能。 */
function 鐘面圖(指針=true){
  return 畫布圖(512,512,c=>{
    c.translate(256,256);
    const 底=c.createRadialGradient(0,0,5,0,0,256);
    for(const [p,s] of [[0,'#375473'],[.48,'#122d49'],[.68,'#0d2036'],[.72,'#c37d38'],[.74,'#ffe097'],[.89,'#ffc370'],[.93,'#6c4228'],[1,'#ffdf85']])底.addColorStop(p,s);
    c.fillStyle=底;c.fillRect(-256,-256,512,512);
    for(let j=0;j<60;j++){
      c.rotate(Math.PI/30);c.fillStyle='#39253c';c.fillRect(j%5?-2:-5,-226,j%5?4:10,j%5?14:32);
      if(j%5===0){
        c.strokeStyle='#ffd68b';c.lineWidth=3;c.beginPath();c.moveTo(0,-172);c.quadraticCurveTo(-65,-109,0,-35);c.quadraticCurveTo(65,-109,0,-172);c.stroke();
      }
    }
    if(指針){c.fillStyle='#fff2cb';c.rotate(-Math.PI/3);c.fillRect(-11,-126,22,142);c.rotate(Math.PI*2/3);c.fillRect(-7,-184,14,202);}
  });
}
function 大鐘(g,半徑){
  const 組=new THREE.Group();組.scale.setScalar(半徑);g.add(組);
  自建面(組,new THREE.CircleGeometry(1,64),new THREE.MeshBasicMaterial({map:鐘面圖(false)}),true);
  const 針=(長,厚,深,色)=>{
    const o=自建面(組,new THREE.BoxGeometry(厚,長,.05).translate(0,長*.4,深),new THREE.MeshBasicMaterial({color:色}));return o;
  };
  const 分=針(.97,.039,.06,0xfff8dc),時=針(.65,.085,.12,0xffb145);
  分.name='分針';時.name='時針';
  自建面(組,new THREE.SphereGeometry(.1,16,12),new THREE.MeshBasicMaterial({color:0xffef9d})).position.z=.16;
  return {組,指向:(a,b)=>{分.rotation.z=a;時.rotation.z=b;}};
}
/* 五個裝置的底座沿用模型。重寫只改動現有場景的狀態，離區一併釋放。 */
async function 塔寫字(w) {
  const {寫處:h,設}=w,{亮,組}=h, {模,效果}=設.互動;
  const 金=0xffc473,亮材=(色,透明度=1)=>new THREE.MeshBasicMaterial({color:色,transparent:透明度<1,opacity:透明度,depthWrite:透明度===1,side:THREE.DoubleSide});
  const 造=(g,形,材,x,y,z)=>{const o=自建面(g,形,材);o.position.set(x,y,z);return o;};
  const 環=(g,y,r,色,粗=.04)=>造(g,new THREE.TorusGeometry(r,粗,6,48).rotateX(Math.PI/2),亮材(色),0,y,0);
  const 模型=async(i,s)=>{const o=await 放(模[i]);o.name=模[i];o.scale.setScalar(s);亮.add(o);return o;};
  let 變=()=>{},動態=()=>{},起=鐘;
  if(設.簡稱==='廊'){
    const 魚=await 模型(1,.65);
    const 浪=[];
    for(let j=0;j<3;j++){
      const 線=Array.from({length:42},(_,i)=>{const a=i*.11+j*2.09;return V(Math.sin(a)*1.1,i*.025,Math.cos(a)*1.1);});
      const o=造(亮,new THREE.TubeGeometry(new THREE.CatmullRomCurve3(線),40,.043,6,false),亮材([0x51dcff,0xe8ffff,0x3e9aff][j],.59),0,1.05,0);
      浪.push(o);
    }
    動態=(t,k)=>{
      const 力=k==='浪'?1.35:k==='緩'?.52:.92,a=t*力;
      浪.forEach((o,i)=>{o.rotation.y=a;o.scale.y=力+.09*Math.sin(t*2+i);});
      魚.position.set(.6*Math.sin(a),1.96+.49*力+.17*Math.cos(2*a),.42*Math.cos(a));魚.rotation.y=.78*Math.cos(a);
      魚.rotation.z=Math.sin(a)*.18+(k==='浪'?Math.PI*2*緩(夾((t-起)/1.2,0,1)):0);
    };
  } else if(設.簡稱==='街'){
    const 拱=造(組,new THREE.TorusGeometry(1.42,.105,10,48),new THREE.MeshStandardMaterial({color:金,metalness:.67,roughness:.25}),0,2.14,0);
    造(組,new THREE.TorusGeometry(1.28,.016,6,48),亮材(金),0,2.14,0);
    const 燈=造(組,new THREE.SphereGeometry(.23,14,10),亮材(0xff493c),0,3.56,.1);
    /* 探險號：木船身、桅杆、兩片帆 */
    const 船=new THREE.Group();船.name='帆船';亮.add(船);
    const 面=(點,厚)=>{const s=new THREE.Shape();點.forEach(([x,y],i)=>i?s.lineTo(x,y):s.moveTo(x,y));return new THREE.ExtrudeGeometry(s,{depth:厚,bevelEnabled:true,bevelSize:.03,bevelThickness:.05,bevelSegments:2}).translate(0,0,-厚/2);};
    const 木=色=>new THREE.MeshStandardMaterial({color:色,roughness:.6,emissive:色,emissiveIntensity:.22});
    造(船,面([[-.72,.3],[-.5,-.05],[.45,-.05],[.8,.36]],.34),木(0xa8622f),0,0,0);
    造(船,面([[-.76,.3],[-.74,.37],[.83,.43],[.81,.35]],.4),木(0xffcf7a),0,0,0);
    造(船,new THREE.CylinderGeometry(.03,.04,1.35,8),木(0x7a4522),-.02,.98,0);
    造(船,面([[.05,.52],[.05,1.55],[.68,.56]],.01),木(0xfff6de),0,0,0);
    造(船,面([[-.08,.52],[-.08,1.4],[-.56,.56]],.01),木(0xff8d6b),0,0,0);
    const 車={魚:await 模型(1,.75),龜:await 模型(2,.28),船};
    變=k=>{
      燈.material.color.set(0x44ff78);拱.material.color.set(0xffdd9f);
      for(const [類,o] of Object.entries(車))o.visible=類===k;
    };
    動態=(t,k)=>{
      const o=車[k];if(!o)return;
      const a=(t-起)*1.15;
      o.position.set(.65*Math.sin(a),(k==='魚'?2.38:1.71)+.13*Math.sin(a*2),.8*Math.cos(a));
      o.rotation.y=.72*Math.cos(a);
    };
  } else if(設.簡稱==='潮'){
    const 玻璃=造(組,new THREE.CylinderGeometry(1.33,1.33,2.8,40,1,true),亮材(0x91fbff,.115),0,2.12,0);
    玻璃.renderOrder=2;
    for(const y of [.72,3.52])環(組,y,1.34,金,.077);
    const 刻度=塔批(組,new THREE.BoxGeometry(1,.036,.04),亮材(金),9),刻尺=new THREE.Object3D();
    for(let i=0;i<9;i++){
      刻尺.position.set(-1.03,.9+.3*i,.85);刻尺.scale.x=i%4?.18:.39;刻尺.updateMatrix();刻度.setMatrixAt(i,刻尺.matrix);
    }
    const 水=造(亮,new THREE.CylinderGeometry(1.3,1.3,1,36).translate(0,.5,0),亮材(0x1abbd3,.42),0,.73,0);
    const 線=環(亮,2,1.3,0x99ffff);
    /* 水面升降時可用島上的岩層、沙灘和小旗子比高度。 */
    for(const [上,下,厚,高,色] of [[.74,1,.63,1.03,0x745955],[.57,.88,.36,1.52,0xc79059],[.26,.66,.55,1.97,0x65aa58],[.12,.35,.23,2.34,0x94d550]]){
      造(組,new THREE.CylinderGeometry(上,下,厚,9),new THREE.MeshStandardMaterial({color:色,flatShading:true}),0,高,0);
    }
    造(組,new THREE.CylinderGeometry(.04,.04,1.1,8),亮材(金),0,2.72,0);
    造(組,new THREE.BoxGeometry(.57,.32,.05),亮材(0xff4e53),.28,3.05,0);
    let 初=.3;
    變=(k,演)=>{初=演?水.scale.y:0;水.material.color.set(k==='清'?0x74ffef:0x119cdf);};
    動態=(t,k)=>{
      const 目={深:1.95,淺:.36,清:1.18}[k];
      水.scale.y=初+(目-初)*緩(夾((t-起)/1.24,0,1))+.026*Math.sin(t*2);
      線.position.y=.73+水.scale.y;
    };
  } else if(設.簡稱==='輪'){
    const 盤=大鐘(組,1.4);盤.組.position.set(0,2.38,0);
    盤.指向(.8,2.3);
    const 輪=造(組,銅輪形(),new THREE.MeshStandardMaterial({color:金,metalness:.58,roughness:.3}),0,2.38,-.24);輪.scale.setScalar(1.82);
    const 天色={晨:[0x442756,0xf19c64,Math.PI],午:[0x2575ac,0x99d7ed,0],暮:[0x56102a,0xff6030,-Math.PI],夜:[0x020627,0x45469b,Math.PI/2]};
    變=k=>{
      if(k==='報時'){
        const 點='一二三四五六七八九十'.indexOf(h.字)+1;
        const [天,光]=點<=5?天色.午:點<=7?天色.暮:天色.夜;
        天色.報時=[天,光,-點*Math.PI/6];
      }
      const [天,光]=天色[k];
      w.天.material.uniforms.a.value.set(天);w.天.material.uniforms.b.value.set(光);
      w.天光.color.set(光).lerp(new THREE.Color(0xffeccb),.56);w.月.color.set(光);
      w.窗色.set(光);S.fog.color.set(天).multiplyScalar(.25);
    };
    動態=(t,k)=>{
      const p=緩(夾((t-起)/1.14,0,1));盤.指向(.8*(1-p)-p*2*Math.PI,2.3*(1-p)+天色[k][2]*p);輪.rotation.z=-t*.18;
    };
  } else {
    /* 旋轉的是桌上小樓梯，走道、碰撞和鏡頭都不轉。 */
    const 樓=new THREE.Group();組.add(樓);
    造(樓,new THREE.CylinderGeometry(.13,.27,3.1,16),亮材(金),0,1.92,0);
    const 階=塔批(樓,new THREE.BoxGeometry(1.18,.15,.47),new THREE.MeshStandardMaterial({metalness:.24,roughness:.42}),14);
    const 扶=塔批(樓,new THREE.CylinderGeometry(.03,.03,.52,6),亮材(金),14);
    const t=new THREE.Object3D();
    for(let j=0;j<14;j++){
      const a=(j-13)*.45;
      t.rotation.y=a;t.position.set(0,.7+j*.18,0);t.translateX(.72);t.updateMatrix();階.setMatrixAt(j,t.matrix);
      階.setColorAt(j,new THREE.Color(j%2?0x82b9ff:0xffd58d));
      t.translateX(.51);t.position.y+=.28;t.updateMatrix();扶.setMatrixAt(j,t.matrix);
    }
    const 扶手=Array.from({length:48},(_,i)=>{
      const j=i/47*13,a=(j-13)*.45;
      return V(1.23*Math.cos(a),1.22+j*.18,-1.23*Math.sin(a));
    });
    造(樓,new THREE.TubeGeometry(new THREE.CatmullRomCurve3(扶手),48,.043,6,false),亮材(金),0,0,0);
    const 箭=造(亮,new THREE.ConeGeometry(.21,.55,6).rotateZ(-Math.PI/2),亮材(0xffec8e),0,3.21,0);
    let 初=0,角=0;
    變=k=>{
      初=樓.rotation.y;
      const a={左:Math.PI,右:0,上:Math.PI/2,下:-Math.PI/2}[k]-初;
      角=Math.atan2(Math.sin(a),Math.cos(a));階.material.emissive.set(0x302c63);
    };
    動態=(t,k)=>{
      const a=樓.rotation.y=初+角*緩(夾((t-起)/1.2,0,1));
      箭.rotation.z=a;箭.position.set(Math.cos(a)*1.6,2.56+.9*Math.sin(a)+.08*Math.sin(3*t),.76);
    };
  }
  /* 成果字牌也作為無專用模型時的通行證，一併交給作答遮字。 */
  const 紙=畫布圖(192,192,()=>{}),筆=紙.image.getContext('2d');
  /* 圓牌實心部分寫入深度，水線、玻璃與流光不會透過筆畫。 */
  const 牌=自建面(亮,new THREE.PlaneGeometry(.8,.8),new THREE.MeshBasicMaterial({map:紙,alphaTest:.45,side:THREE.DoubleSide}),true);
  w.牌們.push(牌);h.牌=牌;
  h.書寫=(c,演)=>{
    h.種類=效果(c);起=鐘-(演?0:2);變(h.種類,演);
    牌.userData.文=c;筆.clearRect(0,0,192,192);
    筆.fillStyle='#0b2640';筆.strokeStyle='#ffe091';筆.lineWidth=7;
    筆.beginPath();筆.arc(96,96,86,0,Math.PI*2);筆.fill();筆.stroke();
    筆.fillStyle='#fff8d8';筆.font='bold 108px "Microsoft JhengHei", sans-serif';筆.textAlign='center';筆.textBaseline='middle';筆.fillText(c,96,102);紙.needsUpdate=true;
  };
  h.書動=t=>{
    const a=Math.atan2(玩.x-h.本[0],玩.z-h.本[1])-組.rotation.y;
    牌.material.visible=!構.tx&&!構.ty;牌.rotation.y=a;
    const 伴=h.種類==='伴',r=伴?.41:1.54;
    牌.scale.setScalar(伴?1.52:1);
    牌.position.set(Math.sin(a)*r+(伴?.39*Math.sin(t):0),(伴?2.24:1.07)+.055*Math.sin(t*2),Math.cos(a)*r);
    動態(t,h.種類);
  };
}

/* 月光溫室。玻璃後面是有遠近層次的林影，近處仍用原來的玻璃牆模型。 */
function 月窗(c, w, h, 設) {
  const 色 = n => '#' + new THREE.Color(n).getHexString(), 天 = c.createLinearGradient(0,0,0,h);
  天.addColorStop(0,色(設.天頂)); 天.addColorStop(.54,色(設.天邊)); 天.addColorStop(1,'#0b3037');
  c.fillStyle=天; c.fillRect(0,0,w,h);
  for (let j=0;j<3;j++) {
    c.fillStyle=['#0e264936','#12445975','#062831c0'][j];
    for(let i=0;i<21;i++) {
      const x=i*w/20, y=h*(.66+j*.095-.11*Math.cos(i*21+j*12));
      c.beginPath();c.moveTo(x-56,h);
      for(let a=1;a<=6;a++)c.lineTo(x-9*a,y+16*a);
      c.lineTo(x,y-58);c.lineTo(x+34,y+62);c.lineTo(x+65,h);c.fill();
    }
  }
  for(let i=0;i<150;i++){
    c.fillStyle=i%3?'#ffffff8c':'#fffdbc';c.beginPath();c.arc(i*197%w,i*83%h,.7+i%4*.48,0,Math.PI*2);c.fill();
  }
  for (const d of [-1,1]) {
    c.strokeStyle='#ffffff12';c.lineWidth=24;c.beginPath();c.moveTo(w/2+d*115,0);c.lineTo(w/2+d*115-220,h);c.stroke();
    for(let j=-3;j<=6;j++){
      c.beginPath();c.moveTo(w/2+j*164,0);c.lineTo(w/2+j*164+d*h*.62,h);
      c.strokeStyle='#2434449e';c.lineWidth=6;c.stroke(); c.strokeStyle='#e8ffd69c';c.lineWidth=1.5;c.stroke();
    }
  }
  for(let i=0;i<=4;i++){
    c.fillStyle='#132d37';c.fillRect(i*w/4-6,0,12,h);c.fillStyle='#a29c76';c.fillRect(i*w/4-1,0,2,h);
  }
}
/* 把一整組花葉併進一個網格。中脈抬高，兩側有明暗差，花瓣可向上曲起。 */
function 花葉(g) {
  const 點=[], 顏=[], 花瓣=[], 色=new THREE.Color();
  const 加=(x,y,z,深)=>{點.push(x,y,z); 顏.push(色.r*深,色.g*深,色.b*深);};
  const 葉=(x,y,z,角,長,高,寬,顏色,彎=.1) => {
    色.set(顏色);
    const a=Math.cos(角), b=Math.sin(角), u=a*長, v=b*長;
    const 放=(t,s,亮)=>加(x+u*t-b*s*寬,y+高*t+彎*Math.sin(t*Math.PI)-Math.abs(s)*寬*.24,z+v*t+a*s*寬,亮);
    for (const s of [-1,1]) {
      const 亮=s>0?1:.72;
      if(長<.4){
        放(0,0,.25); 放(.52,s,亮); 放(.5,0,1.2);
        放(.5,0,1.2); 放(.52,s,亮); 放(1,0,1.12);
      }else{
        /* 長葉向外彎，較大的花瓣邊緣更圓。 */
        const 瓣=寬>.19, t=瓣?.72:.4, u=瓣?.92:.78;
        放(0,0,.14);放(t,s,.76*亮);放(t,0,1.07);
        放(t,0,1.07);放(t,s,.76*亮);放(u,s*.64,.92*亮);
        放(t,0,1.07);放(u,s*.64,.92*亮);放(1,0,1.16);
      }
    }
  };
  const 開花=(x,y,z,r,n,花色,高=.35) => {
    const 始=點.length/3;
    for(let i=0;i<n;i++) 葉(x,y,z,Math.PI*2*i/n,r,r*高,r*Math.min(.43,2.8/n),花色,r*.15);
    花瓣.push([始,點.length/3]);
    for(let i=0;i<5;i++) 葉(x,y+r*.1,z,i*1.257,.28*r,.3*r,.15*r,0xffcb4d,.05*r);
  };
  const 完=()=>{
    const geo=new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.Float32BufferAttribute(點,3));
    geo.setAttribute('color',new THREE.Float32BufferAttribute(顏,3));
    const o=自建面(g,geo,new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide}));
    o.userData.花瓣=花瓣;return o;
  };
  return {葉,開花,完};
}
function 建溫室(w, 牆, 遠, 外, 高) {
  const {g,設,名}=w, 王=設.王座, 圃=名==='彩色花圃', 冬=名==='四季迴廊', 菜=名==='月光菜園', 蟲=名==='昆蟲館';
  遠.material.dispose(); 遠.material=new THREE.MeshBasicMaterial({map:畫布圖(512,640,(...a)=>月窗(...a,設))}); 遠.userData.丟圖=1;
  const 葉叢=花葉(g), 花叢=花葉(g), 葉色=菜?[0x508c37,0x90ba46,0x2a7446]:蟲?[0x0a4939,0x50aa55,0x95d446]:[0x165743,0x33a383,0x83ce99];
  const 亂=i=>Math.abs(Math.sin(i*1234.53)*9876.3)%1, t=new THREE.Object3D();
  牆.forEach(([x,,z,r],i)=>{
    t.rotation.y=r; t.position.set(x,0,z);t.translateZ(外+.26);
    const a=Math.cos(r), b=-Math.sin(r);
    for(let j=0;j<5;j++){
      const u=j-2+亂(i*5+j)*.4, X=t.position.x+a*u, Z=t.position.z+b*u;
      const 尺=.42+亂(i*31+j)*.67;
      for(let k=0;k<5;k++) 葉叢.葉(X,.015,Z,r*-1+k*.6,.45+.21*亂(i+j),尺*(.6+亂(j*13+k)),.145,葉色[(k+j)%3],.16);
      if(j%2===0) 花叢.開花(X-b*.35,尺*.87,Z+a*.35,.2+亂(i+j)*.15,6,圃?0xffffff:冬&&x<20?0xadf6ff:菜?0xffc242:蟲?0xfab4ff:j?0xffadd1:0xfcfff7);
      if(j===0 || j===4){
        for(let k=0;k<6;k++)葉叢.葉(X,高+.1-k*.22,Z,k%2 ? -r+.48 : -r+2.65,.41,-.4-亂(k+i)*.36,.16,葉色[k%3]);
      }
    }
  });
  葉叢.完(); w.花帶=花叢.完(); if(圃)w.花帶.material.color.set(0x96929a);
  /* 弧形玻璃屋頂。大片天空由原天空著色器畫，這裡只畫輕薄的窗格與銅梁。 */
  const 跨=王?13:23, 深=w.行*5, 中線=(w.列-1)*2.5, 頂=高+6.4, 頂點=[];
  const 屋=(x,z)=>V(中線+跨*x,頂-6.4*x*x,z);
  for(let j=0;j<=深;j+=5)for(let i=-12;i<12;i++)頂點.push(屋(i/12,j-2.5),屋((i+1)/12,j-2.5));
  for(let i=-12;i<=12;i++)頂點.push(屋(i/12,-2.5),屋(i/12,深-2.5));
  const 梁=new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(頂點),new THREE.LineBasicMaterial({color:0xffecbb,transparent:true,opacity:.56}));
  梁.userData.自建=1;g.add(梁);
  const 月=自建面(g,new THREE.SphereGeometry(2.3,24,16),new THREE.MeshBasicMaterial({color:0xfffee9,fog:false}));
  月.position.set(中線,王?7.25:頂+3,王?-.65:深*.24);
  const 暈=光暈(0xe4fff9,12,.82);暈.position.copy(月.position);暈.position.z+=2;g.add(暈);
  if(王) {
    /* 背瓣在王座後面向上展開，前沿只到腳下。首領離開後仍留一朵白雛菊。 */
    const [x,z]=中(...w.在['1'][0]), 冠=花葉(g);
    /* 王座的長瓣從一個花心向外捲起。縱向分段漸層，靠近看也有凹下的瓣脈和金邊。 */
    const 瓣=[],彩=[],金線=[],色=new THREE.Color();
    for(let 層=0;層<3;層++)for(let j=-6+層;j<=6-層;j++){
      const a=j*(.226+層*.037),長=6.65-層*1.4, 底色=new THREE.Color([0x822e62,0x9e255f,0x632146][層]);
      const 尖色=new THREE.Color([0xffebd4,0xffaac6,0xffdfb1][層]),軸=Math.sin(a);
      const 花點=(t,s)=>{
        const 寬=Math.pow(Math.max(0,Math.sin(Math.PI*t)),.72)*(1+.22*t), 伸=長*t;
        return V(x+軸*伸+Math.cos(a)*s*寬,.04+Math.cos(a)*伸-s*軸*寬+t*.76,z-2.6+層*.79-1.15*Math.sin(t*3)+.34*s*s*寬-.35*t);
      };
      const 放=(t,s)=>{
        const p=花點(t,s);
        瓣.push(p.x,p.y,p.z);
        色.copy(底色).lerp(尖色,Math.pow(t,1.65)).multiplyScalar(.65+s*s*.31+(s===0?.25:0));
        彩.push(色.r,色.g,色.b);
      };
      for(let n=0;n<14;n++){
        const t=n/14,u=(n+1)/14;
        for(let l=-3;l<3;l++){
          const p=l/3,q=(l+1)/3;
          放(t,p);放(u,p);放(u,q);放(t,p);放(u,q);放(t,q);
        }
        for(const s of [-1,0,1])金線.push(花點(t,s),花點(u,s));
      }
    }
    const 花冠=new THREE.BufferGeometry();
    花冠.setAttribute('position',new THREE.Float32BufferAttribute(瓣,3));花冠.setAttribute('color',new THREE.Float32BufferAttribute(彩,3));
    自建面(g,花冠,new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:1,polygonOffsetUnits:2}));
    const 緣=new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(金線),new THREE.LineBasicMaterial({color:0xffebba,transparent:true,opacity:.66}));
    緣.userData.自建=1;g.add(緣);
    for(const d of [-1,1])for(let j=0;j<4;j++){
      const 珠=光暈(0xffc175,.82,.9);珠.position.set(x+d*(2.8+j),6.7-j*j*.25,z-2);g.add(珠);
    }
    for(let i=0;i<16;i++)冠.葉(x,.065,z,i*Math.PI/8,4.2,.21,.96,i%2?0xf880b1:0xffdfdc,.04);
    冠.開花(x,.17,z,1.8,14,0xfffbec,.14);冠.完();
    const 台=自建面(g,new THREE.CylinderGeometry(4.4,4.5,.12,64),new THREE.MeshStandardMaterial({color:0xbf9e60,metalness:.55,roughness:.3}));
    台.position.set(x,.06,z);
  }
  if(蟲)蝶群(w);
  if(王||冬||名==='玻璃花房')飄花(w);
}

/* 每區只建一次，重寫時改顏色、動畫和可見物。所有材質由丟() 隨場景釋放。 */
const 花色表={紅:0xfc3050,橘:0xff772a,黃:0xffce2b,綠:0x74ed63,青:0x4cfff0,藍:0x419fff,紫:0xbd60ff,粉:0xff92bb,白:0xfffcef,灰:0xafabbf,黑:0x291e39,褐:0x975632,彩:0xffffff};
/* 昆蟲館各叢巨菇都有自己的蝶群。翅膀共用一張透明貼圖和一次繪製。 */
function 蝶群(w) {
  const 翅=畫布圖(192,192,c=>{
    const 色=c.createLinearGradient(0,0,172,160);色.addColorStop(0,'#ffffbc');色.addColorStop(.5,'#87ffeb');色.addColorStop(1,'#7757ff');
    c.lineWidth=8;c.fillStyle=色;c.strokeStyle='#252646';
    c.beginPath();c.moveTo(6,109);c.bezierCurveTo(44,34,175,-12,180,15);c.quadraticCurveTo(171,95,105,101);
    c.bezierCurveTo(175,147,94,225,50,163);c.closePath();c.fill();c.stroke();
    c.lineWidth=3;for(const [x,y] of [[165,32],[148,70],[108,97],[103,164],[68,168]]){
      c.beginPath();c.moveTo(9,109);c.lineTo(x,y);c.stroke();c.fillStyle='#fff7b3';c.beginPath();c.arc(x,y,6,0,Math.PI*2);c.fill();
    }
  });
  const 菇=w.在.P, 翼=new THREE.InstancedMesh(new THREE.PlaneGeometry(.42,.42),new THREE.MeshBasicMaterial({map:翅,side:THREE.DoubleSide,alphaTest:.4}),菇.length*6);
  翼.userData={自建:1,丟圖:1};翼.frustumCulled=false;w.g.add(翼);
  const t=new THREE.Object3D();
  w.飄動=時=>{
    for(let i=0;i<菇.length*3;i++){
      const [x,z]=中(...菇[i%菇.length]), a=時*.72+i*2.3;
      for(let j=0;j<2;j++){
        t.position.set(x+Math.cos(a)*1.76,2.42+.73*Math.sin(2*a+i),z+1.61*Math.sin(a));
        t.rotation.set(-.63,a+(j?1:-1)*(.64+.54*Math.sin(時*13+i)),.21*Math.cos(a),'YXZ');
        if(!j)t.rotateY(Math.PI);
        t.translateX(.2);t.updateMatrix();翼.setMatrixAt(2*i+j,t.matrix);
      }
    }
    翼.instanceMatrix.needsUpdate=true;
  };
}
function 飄花(w) {
  const o=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1),new THREE.MeshBasicMaterial(),96), m=new THREE.Object3D();
  o.userData.自建=1;o.frustumCulled=false;w.g.add(o);
  const 季=w.名==='四季迴廊', 甲=季||w.設.王座?'雪':'春';
  w.飄動=t=>{
    const 季節=季?w.寫處?.種類||甲:甲;
    const 雨=季節==='雨', 雪=季節==='雪', 晴=季節==='晴'||季節==='星';
    o.material.color.set(({雨:0x9ccaff,雪:0xeefcff,晴:0xffdf66,星:0xffffff,秋:0xff953b,春:0xffb4d9,虹:0xffffff})[季節]);
    for(let i=0;i<o.count;i++){
      const a=i*2.4+t, k=(i*.38+t*(雨?1:晴?.053:.14))%1, 尺=雨?.018:雪||晴?.04:.075;
      const x=玩.x+(i*7.67+1998-玩.x)%18-9, z=玩.z+(i*1.517+1998-玩.z)%18-9;
      m.position.set(x+(雨?0:Math.sin(a)),晴?7*k:7*(1-k),z+Math.sin(a*.6));
      m.rotation.set(雨?0:a,i,雨?.09:t*.7+i);
      m.scale.set(尺,雨?.31:尺,雪?尺:尺*.23);m.updateMatrix();o.setMatrixAt(i,m.matrix);
    }
    o.instanceMatrix.needsUpdate=true;
  };
}
async function 溫室寫字(w) {
  const {名,寫處:h,設}=w,{亮,組}=h, 樣={}, 動作=[], 形=(k,g=亮)=>{const o=new THREE.Group();g.add(o);樣[k]=o;return o;};
  const 置=(g,geo,色,x,y,z)=>{const o=自建面(g,geo,new THREE.MeshStandardMaterial({color:色,roughness:.54}));o.position.set(x,y,z);return o;};
  /* 會動的小蟲、眼睛與豆子各自共用球面；同一隊一次繪製。 */
  const 一串=(n,半徑)=>{
    const o=new THREE.InstancedMesh(new THREE.SphereGeometry(1,12,8),new THREE.MeshStandardMaterial(),n), m=new THREE.Matrix4(), 色=new THREE.Color();
    o.userData.自建=1;o.frustumCulled=false;亮.add(o);
    return {
      染(i,c){o.setColorAt(i,色.set(c));o.instanceColor.needsUpdate=true;},
      放(i,x,y,z,r=半徑){o.setMatrixAt(i,m.makeScale(r,r,r).setPosition(x,y,z));o.instanceMatrix.needsUpdate=true;}
    };
  };
  const 設物=async(k,i,y,s)=>{const o=await 放(設.互動.模[i]);o.scale.setScalar(s);o.position.y=y;形(k).add(o);return o;};
  const 結花=(g,x,y,z,尺,色)=>{
    const 梗=花葉(g);
    for(let i=0;i<5;i++)梗.葉(x,y-.53*尺,z,i*1.257,.8*尺,.43*尺,.24*尺,0x64c35b);
    梗.開花(x,y,z,尺,10,色,.48);const 花=梗.完();
    花.geometry.translate(-x,-y,-z).rotateX(.66).translate(x,y,z);
    return 花;
  };
  if(名==='玻璃花房'){
    await 設物('樹',1,1.06,.98);const 蘋=await 設物('果',2,1.84,.95);
    /* 只有蘋果用蘋果的模型；其他水果換成自己的顏色和形狀 */
    const 果串=new THREE.InstancedMesh(new THREE.SphereGeometry(1,16,12),new THREE.MeshStandardMaterial({roughness:.5}),9), 果位=new THREE.Object3D();
    果串.userData.自建=1;果串.frustumCulled=false;樣.果.add(果串);
    const 果葉=new THREE.InstancedMesh(new THREE.SphereGeometry(1,8,6),new THREE.MeshStandardMaterial({color:0x4caf50,roughness:.6}),3);
    果葉.userData.自建=1;果葉.frustumCulled=false;樣.果.add(果葉);
    const 梨=await 放('具_梨'), 梨尺=梨.userData.尺;梨.scale.setScalar(1.05/Math.max(梨尺.x,梨尺.y,梨尺.z));梨.position.y=2.1-(模型表['具_梨'].中?0:梨尺.y*梨.scale.x*.5);樣.果.add(梨);
    const 果色={桃:0xffa79b,李:0x8f4a9e,香:0xffdf4f,蕉:0xffdf4f,橘:0xff9a2e,橙:0xff9a2e,葡:0x7d4bc0,萄:0x7d4bc0,茄:0x67389e,杏:0xffbb5c,栗:0x8a5433,瓜:0x67b94a};
    h.結果=c=>{
      const 色=果色[c], 串='葡萄'.includes(c), 長='香蕉茄'.includes(c);梨.visible=c==='梨';蘋.visible=!色&&c!=='梨';果串.visible=果葉.visible=!!色;if(!色)return;
      for(let i=0;i<9;i++){
        const a=i*2.4, 有=串||i<3, r=串?.17:長?.15:.3;
        if(串)果位.position.set(Math.sin(a)*.24*(1-i/12),2.35-i*.1,Math.cos(a)*.24*(1-i/12));
        else 果位.position.set((i-1)*.56,1.95+(i===1?.3:0),0);
        果位.rotation.set(0,0,長?(i-1)*.45:0);果位.scale.set(r,有?長?.44:r:0,r);if(!有)果位.scale.setScalar(.0001);
        果位.updateMatrix();果串.setMatrixAt(i,果位.matrix);
        if(i<3){果位.position.y+=串?(i?-9:.26):(長?.44:.32);果位.rotation.set(0,i,.5);果位.scale.set(.17,.03,.08);果位.updateMatrix();果葉.setMatrixAt(i,果位.matrix);}
      }
      果串.instanceMatrix.needsUpdate=果葉.instanceMatrix.needsUpdate=true;果串.material.color.set(色);
    };
    const 竹=形('竹'), 苗=形('芽'), 花=形('花'), 草=花葉(苗), 枝=花葉(竹);
    for(let i=-1;i<=1;i++){
      const x=i*.44, 高=i===0?2.65:i>0?1.8:2.17;
      置(竹,new THREE.CylinderGeometry(.065,.1,高,10),0x6eae42,x,1+高/2,0);
      for(let j=1;j<=4;j++){
        const y=1+j*高/4;
        置(竹,new THREE.CylinderGeometry(.104,.1,.067,10),0xd0db63,x,y,0);
        for(const d of [0,1])枝.葉(x,y,0,d*Math.PI+.27*i,.51,.31,.095,0x92d65a);
      }
      結花(花,i*.76,1.55+(i===0?.5:0),0,i?.58:.83,i?0xf5a7db:0xfff4e2);
    }
    for(let i=0;i<19;i++)草.葉(0,1.06,0,i*2.4,1.06-i*.046,.76+i*.046,.25,i%2?0xaaea78:0x34b782,.36);
    草.完();枝.完();
  }
  if(名==='四季迴廊'){
    await 設物('雪',1,2.38,1.03);await 設物('雨',2,2.36,1.05);
    for(const [k,色] of [['春',0xffafdb],['秋',0xf79035]])結花(形(k),0,2.13,0,1.1,色);
    const 陽=形('晴');置(陽,new THREE.SphereGeometry(.56,20,16),0xffcb4e,0,2.35,0).material.emissive.set(0xff9017);
    const 芒=光暈(0xffc248,4);芒.position.y=2.3;陽.add(芒);
    for(let i=0;i<12;i++){const a=i*Math.PI/6;置(陽,new THREE.ConeGeometry(.096,.32,5),0xffcf4b,.83*Math.sin(a),2.35+.83*Math.cos(a),0).rotation.z=-a;}
    const 虹=形('虹');
    [0xff5a5a,0xff9f3f,0xffe04a,0x67d86a,0x4fb8ff,0x5a6cff,0xa763ff].forEach((色,i)=>{const o=置(虹,new THREE.TorusGeometry(1.5-i*.1,.055,8,36,Math.PI),色,0,1.35,0);o.material.emissive.set(色).multiplyScalar(.45);});
    await 設物('星',3,2.35,1.5);
    const 光色={晴:0xffce76,雪:0x94daff,星:0x5652ae,春:0xffb4d9,秋:0xffab54,雨:0x728abf,虹:0xb4dcff};
    h.換季=k=>{
      w.天.material.uniforms.b.value.set(光色[k]);w.天光.color.set(光色[k]).lerp(new THREE.Color(0xffffff),.34);
      S.fog.color.set(光色[k]).multiplyScalar(.32);
    };
  }
  if(名==='昆蟲館'){
    /* 領隊拍翅、跳躍或游動。重寫時只換一個共用 GLB，過期的載入不會蓋掉新領隊。 */
    const 隊=new THREE.Group();亮.add(隊);
    const 蝶=形('蝶',隊), 蜂=形('蜂',隊), 蟲=形('蟲',隊), 飛蟲=形('飛蟲',隊), 翅=[];
    for(let i=0;i<3;i++){
      const x=(i-1)*.5,y=i===1?.18:-.05;
      置(飛蟲,new THREE.SphereGeometry(.1,10,8),0x6b5a4a,x,y,0).scale.set(.8,.8,1.9);
      for(const d of [-1,1]){const a=置(飛蟲,new THREE.SphereGeometry(.15,10,6),0xdff2ff,x+d*.15,y+.1,-.03);a.scale.set(1,.14,.55);a.rotation.z=d*.5;}
    }
    for(const d of [-1,1]){
      const 根=new THREE.Group();蝶.add(根);翅.push([根,d]);
      for(const r of [1,-1]){
        const a=置(根,new THREE.SphereGeometry(1,14,9),r>0?0x34d8ff:0x7970ff,d*.32,r*.21,0);
        a.scale.set(.36,r>0?.23:.19,.06);a.rotation.z=d*r*.51;
        const 斑=置(根,new THREE.SphereGeometry(.091,8,6),0xfff6be,d*.41,r*.27,.05);斑.scale.z=.36;
      }
      置(蜂,new THREE.SphereGeometry(.18,10,8),0xd4f9ff,d*.16,.19,0).scale.set(.75,1.12,.36);
    }
    置(蝶,new THREE.SphereGeometry(.095,10,8),0x322645,0,0,0).scale.y=3;
    for(let i=0;i<5;i++){
      置(蜂,new THREE.SphereGeometry(.22,12,8),i%2?0x422b2e:0xffbe32,0,0,.12*i-.25).scale.z=.53;
      置(蟲,new THREE.SphereGeometry(.18,10,8),i===4?0xfb9a5d:0x7ddc65,0,Math.sin(i*2)*.09,i*.22-.48);
    }
    for(const g of [蜂,蟲])for(const d of [-1,1])置(g,new THREE.SphereGeometry(.042,8,6),0x241f39,d*.09,.047,g===蟲?.55:.342);
    const 蛙=形('蛙',隊);
    置(蛙,new THREE.SphereGeometry(.34,16,10),0x7fcd38,0,0,0).scale.set(1.13,.9,1);
    置(蛙,new THREE.SphereGeometry(.26,12,8),0xfff9cb,0,-.07,.1).scale.z=.95;
    for(const d of [-1,1]){
      置(蛙,new THREE.SphereGeometry(.132,12,8),0xfafff7,d*.19,.23,.12);
      置(蛙,new THREE.SphereGeometry(.07,10,8),0x132636,d*.19,.23,.224);
      置(蛙,new THREE.SphereGeometry(.145,10,8),0x74c337,d*.31,-.21,0).scale.z=1.4;
    }
    let 領;
    h.領隊=(c,k)=>{
      領?.removeFromParent();領=null;h.隨隊=null;
      const 模=k==='飛'&&c!=='雞'?'效_鳥':具表[c]?.全;
      if(!['獸','飛','水'].includes(k))return;
      /* 沒有這種動物的模型時，讓代表牠的字牌帶隊。 */
      h.隨隊=隊;if(!模)return;
      放(模).then(o=>{
        if(世!==w||h.字!==c||領)return;
        領=o;const s=o.userData.尺;o.scale.setScalar(1.12/Math.max(s.x,s.y,s.z));
        if(!模型表[模].中)o.position.y=-s.y*o.scale.x*.5;
        隊.add(o);h.隨隊=null;
      }).catch(()=>{ /* 模型暫時讀不到，保留隊伍與字牌。 */ });
    };
    const 小隊=一串(16);
    for(let i=0;i<16;i++)小隊.染(i,i>=8?0x362833:i%2?0xffc234:0x8df477);
    動作.push(t=>{
      const a=t*1.35;
      隊.position.set(Math.sin(a)*1.03,2.03+Math.abs(Math.sin(3*t))*.34,Math.cos(a)*.54);
      隊.rotation.y=.43*Math.cos(a);
      翅.forEach(([翅,d])=>翅.rotation.y=d*(.4+.5*Math.sin(t*9)));
      for(let i=0;i<8;i++){
        const b=a-(i+1)*.32,x=Math.sin(b)*1.15,y=1.72+.22*Math.sin(b*3),z=Math.cos(b)*.7,r=.155-i*.007;
        小隊.放(i,x,y,z,r);
        if(i%2===0)for(let j=0;j<2;j++)小隊.放(i+8+j,x+(j-.5)*r*.72,y+.019,z+r*.9,.026);
      }
    });
  }
  if(名==='彩色花圃'){
    const 花圈=[];
    for(let i=0;i<9;i++){
      const a=i*Math.PI*2/9;
      花圈.push(結花(亮,Math.sin(a)*1.28,1.78+Math.cos(a)*.2,-Math.cos(a)*.91,.5,0xffffff));
    }
    const 花們=[w.花帶,...花圈].map(o=>({o,原:o.geometry.attributes.color.array.slice()}));
    h.染=k=>{
      const 色=new THREE.Color();
      for(const [j,{o,原}] of 花們.entries()){
        o.material.color.set(0xffffff);
        const a=o.geometry.attributes.color;
        /* 只染花瓣，保留葉片、花心與每一瓣的明暗。 */
        o.userData.花瓣.forEach(([始,末],n)=>{
          if(k==='彩')色.setHSL(((n+j)*.137)%1,.84,.67);else 色.set(花色表[k]);
          for(let i=始;i<末;i++)a.setXYZ(i,原[3*i]*色.r,原[3*i+1]*色.g,原[3*i+2]*色.b);
        });
        a.needsUpdate=true;
      }
    };
  }
  if(名==='月光菜園'){
    const 月=await 設物('月',1,3.02,.68);月.position.x=.96;
    const 路=[],藤葉=花葉(亮);
    for(let i=0;i<=72;i++) {
      const a=i*.24,x=Math.sin(a)*.65,z=Math.cos(a)*.55;
      路.push(V(x,1+i*.035,z));
      if(i%4===0)藤葉.葉(x,1+i*.035,z,Math.PI/2-a,.56,.2,.25,0x63b953,.2);
    }
    藤葉.完();置(亮,new THREE.TubeGeometry(new THREE.CatmullRomCurve3(路),72,.064,7,false),0x69c044,0,0,0);
    const 豆=一串(6,.15), 莢=[];
    for(const d of [-1,1]){
      const o=置(亮,new THREE.SphereGeometry(1,14,10),0x80bb38,d*.23,2.37,.7);o.scale.set(.19,.77,.16);莢.push(o);
    }
    h.豆色=k=>{for(let i=0;i<6;i++)豆.染(i,({翠豆:0xbfff76,金豆:0xffce32,銀豆:0xeffaff})[k]);};
    動作.push(t=>{
      莢.forEach((o,i)=>o.rotation.z=(i?-1:1)*(.37+.13*Math.sin(t*3)));
      for(let i=0;i<6;i++){const v=(i/6+t*.54)%1;豆.放(i,.07*Math.sin(i*6),2.88-1.94*v*v,.83+.25*Math.sin(v*Math.PI));}
    });
  }
  /* 這張牌和門牌一起交給遮牌，考題出現時不會留下上一個答案。 */
  const 紙=畫布圖(192,192,()=>{}), 筆=紙.image.getContext('2d');
  const 牌=自建面(亮,new THREE.PlaneGeometry(.78,.78),new THREE.MeshBasicMaterial({map:紙,transparent:true,depthWrite:false}),true);
  w.牌們.push(牌);
  h.書寫=c=>{
    const k=h.種類=設.互動.效果(c);
    for(const [名,o] of Object.entries(樣))o.visible=名===k||名==='月';
    h.換季?.(k);h.結果?.(c);h.染?.(k);h.領隊?.(c,k);h.豆色?.(k);
    if(名==='彩色花圃'){h.色=花色表[k];h.環.material.color.set(h.色);h.光.material.color.set(h.色);}
    牌.userData.文=c;筆.clearRect(0,0,192,192);筆.fillStyle='#0d3745';筆.strokeStyle='#feefb8';筆.lineWidth=5;
    筆.beginPath();筆.arc(96,96,86,0,Math.PI*2);筆.fill();筆.stroke();
    筆.textAlign='center';筆.textBaseline='middle';筆.font='bold 108px "Microsoft JhengHei", sans-serif';筆.fillStyle='#fffad9';筆.fillText(c,96,101);
    紙.needsUpdate=true;
  };
  h.書動=t=>{
    const a=Math.atan2(玩.x-h.本[0],玩.z-h.本[1])-組.rotation.y;
    /* 寫字板是半透明的，開板時把上次的成果字牌收起，避免它透過板子。 */
    牌.material.visible=!構.tx&&!構.ty;
    牌.rotation.y=a;
    if(h.隨隊)牌.position.copy(h.隨隊.position);
    else 牌.position.set(Math.sin(a)*1.32,.91+.052*Math.sin(t*2),Math.cos(a)*1.32);
    for(const f of 動作)f(t);
  };
}

async function 建門(w) {
  for (const [k, [名, dx, dz]] of Object.entries(w.設.通 || {})) {
    const [x, z] = 中(...w.在[k][0]), 門 = await 放('拱門'), 組 = new THREE.Group();
    (w.門景 ??= []).push(組);
    組.position.set(x + dx * 1.1, 0, z + dz * 1.1); 組.rotation.y = Math.atan2(-dx, -dz); w.g.add(組); 組.add(門);
    const 目的地 = w.區表[名], 色調 = (目的地?.牆 === '書牆' || 目的地?.溫室 || 目的地?.鐘塔) && '#' + new THREE.Color(目的地.天邊).getHexString();
    const 畫景 = 畫布圖(512, 640, (c, a, b) => 門景(c, a, b, 名, 色調));
    const 景 = 自建面(組, new THREE.PlaneGeometry(4.68, 5.7), new THREE.MeshBasicMaterial({ map: 畫景 }), true); 景.position.set(0, 2.8, -.48);
    const 字 = 畫布圖(384, 104, c => {
      c.fillStyle = '#131d37'; c.fillRect(0, 0, 384, 104); c.strokeStyle = '#efca88'; c.lineWidth = 3; c.strokeRect(6, 6, 372, 92);
      c.textAlign = 'center'; c.fillStyle = '#ffe9b2'; c.font = 'bold 64px "Microsoft JhengHei",sans-serif'; c.fillText('✧ ' + 名 + ' ✧', 192, 74);
    });
    const 牌 = 自建面(組, new THREE.PlaneGeometry(3, .81), new THREE.MeshBasicMaterial({ map: 字 }), true); 牌.position.set(0, 3.66, .68); 牌.userData.文 = 名; (w.牌們 ??= []).push(牌);
  }
}
/* 圖書館牆的格子原本是空的。遠景和近處鏤空處都用同一幅書背，免得露出素色的背板。 */
function 書背(c, 寬, 高) {
  let 種 = 709;
  const 隨機 = () => (種 = 種 * 16807 % 2147483647) / 2147483647;
  c.fillStyle = '#241722'; c.fillRect(0, 0, 寬, 高);
  const 書色 = ['#8e3e35','#355668','#ab6d3c','#64455e','#374769','#387067','#64312c'];
  for (let y = 高 - 9; y > 0; y -= 高 / 7) {
    for (let x = 4; x < 寬 - 4;) {
      const w = Math.floor(9 + 隨機() * 14), h = Math.floor(高 * (.08 + 隨機() * .05));
      c.fillStyle = 書色[Math.floor(隨機() * 書色.length)]; c.fillRect(x, y - h, w - 1, h);
      c.fillStyle = '#100b1859'; c.fillRect(x, y - h, w * .23, h);
      c.fillStyle = '#edbf78a8'; c.fillRect(x + 1, y - h + 6, w - 3, 2); c.fillRect(x + 1, y - 8, w - 3, 2);
      if (w > 15) { c.fillRect(x + 2, y - h + 15, w - 5, 9); c.fillRect(x + 1, y - 11, w - 3, 1); }
      x += w;
    }
    c.fillStyle = '#472523'; c.fillRect(0, y, 寬, 9); c.fillStyle = '#bb8452'; c.fillRect(0, y, 寬, 2);
    const 暗 = c.createLinearGradient(0, y - 高 / 7, 0, y);
    暗.addColorStop(0, '#170d19de'); 暗.addColorStop(.7, '#170d1900'); 暗.addColorStop(1, '#170d1944');
    c.fillStyle = 暗; c.fillRect(0, y - 高 / 7, 寬, 高 / 7);
  }
}
/* 書王身後的彩繪玻璃、金邊垂旗與中央長毯，三張自製貼圖。不改首領的位置或戰鬥鏡頭。 */
function 書王廳(w) {
  const [x,z] = 中(...w.在['1'][0]), 背 = z - 格 * 2.45;
  const 玻璃 = 畫布圖(768,768, (c,a,b) => {
    c.translate(a/2,b/2);
    const 邊 = (r,寬,色) => { c.lineWidth = 寬; c.strokeStyle = 色; c.beginPath(); c.arc(0,0,r,0,Math.PI*2); c.stroke(); };
    const 日 = c.createRadialGradient(0,0,10,0,0,365);
    日.addColorStop(0,'#fff39a'); 日.addColorStop(.38,'#e6802f'); 日.addColorStop(.68,'#8e2643'); 日.addColorStop(1,'#191432');
    c.fillStyle = 日; c.beginPath(); c.arc(0,0,375,0,Math.PI*2); c.fill();
    for(let i=0;i<24;i++){
      c.rotate(Math.PI/12); c.lineWidth=5; c.strokeStyle='#ffce73';
      c.beginPath(); c.moveTo(0,-104); c.quadraticCurveTo(-65,-236,0,-305); c.quadraticCurveTo(65,-236,0,-104);
      c.fillStyle = i%2 ? '#f6a33485' : '#501d5477'; c.fill(); c.stroke();
      c.beginPath(); c.arc(0,-341,10,0,Math.PI*2); c.fillStyle='#ffecb1'; c.fill();
    }
    for (const r of [107,119,305,321,360,372]) 邊(r, r===360 ? 10 : 4,'#ffdc85');
    for(const d of [-1,1]) {
      c.save(); c.scale(d,1); c.beginPath(); c.moveTo(4,-35); c.quadraticCurveTo(32,-60,76,-52); c.lineTo(76,34); c.quadraticCurveTo(36,26,4,51); c.closePath();
      c.fillStyle='#65213a'; c.fill(); c.restore();
    }
  });
  const 窗 = 自建面(w.g,new THREE.PlaneGeometry(10,10),new THREE.MeshBasicMaterial({map:玻璃,alphaTest:.34}),true);
  窗.position.set(x,6.3,背); const 暈=光暈(0xff8930,16,.64); 暈.position.set(x,6.2,背+.1); w.g.add(暈);
  const 布 = (旗=false) => 畫布圖(256,768,c=>{
    const g=c.createLinearGradient(0,0,256,0);
    for(const [p,色] of [[0,'#561024'],[.28,'#af2735'],[.6,'#821728'],[1,'#4f0d24']]) g.addColorStop(p,色);
    c.beginPath(); c.moveTo(0,0); c.lineTo(256,0); c.lineTo(256,旗?652:768); c.lineTo(128,768); c.lineTo(0,旗?652:768); c.closePath();
    c.fillStyle=g; c.fill(); c.strokeStyle='#fac06b'; c.lineWidth=13; c.stroke();
    for (const i of [16,23,233,240]){ c.fillStyle='#df9342'; c.fillRect(i,0,2,旗?662:768); }
    for (let i = 96; i < 650; i+=180) {
      c.save(); c.translate(128,i); c.rotate(Math.PI/4); c.lineWidth=3; c.strokeRect(-41,-41,82,82); c.strokeRect(-34,-34,68,68); c.fillRect(-9,-9,18,18); c.restore();
    }
  });
  const 旗 = 布(true);
  for (const d of [-1,1]){
    const o=自建面(w.g,new THREE.PlaneGeometry(2.45,8),new THREE.MeshBasicMaterial({map:旗,alphaTest:.4}),d===1);
    o.position.set(x+d*6.18,4.65,背+.35);
  }
  const 毯=自建面(w.g,new THREE.PlaneGeometry(4,23).rotateX(-Math.PI/2),new THREE.MeshStandardMaterial({map:布()}),true);
  毯.position.set(x,.125,z+6);
}
/* 書頁都在頭頂，整區共一次繪製。故事塔的紙沿著星象儀旋轉上升。 */
function 飄頁(w) {
  const 塔 = w.設.互動?.效 === '結局', [x,z] = 中(...(w.在.H || w.在['1'])[0]);
  const 紙 = 畫布圖(128,176,c=>{
    c.fillStyle='#ffefbf'; c.fillRect(0,0,128,176); c.strokeStyle='#c4884a'; c.lineWidth=3; c.strokeRect(6,6,116,164);
    c.fillStyle='#74413b'; for(let j=0;j<7;j++) c.fillRect(18,26+j*12,92-(j%3)*12,3);
    c.fillStyle='#a93429'; c.fillRect(84,128,22,22);
  });
  const 頁 = new THREE.InstancedMesh(new THREE.PlaneGeometry(.52,.72),new THREE.MeshBasicMaterial({ map: 紙, side: THREE.DoubleSide }),塔 ? 55 : 27);
  頁.frustumCulled=false; 頁.userData={ 自建:1, 丟圖:1 }; w.g.add(頁);
  const o=new THREE.Object3D();
  w.頁動 = t => {
    for(let i=0;i<頁.count;i++){
      const a=i*2.4+t*(.28+i%3*.045), r=塔 ? 4.7+Math.sin(a*.8) : 2.2+i%8*.86;
      const y=塔 ? 3+((i*.31+t*.56)%14) : 4.6+i%6*.69+Math.cos(a*2);
      o.position.set(x+Math.cos(a)*r,y,z+Math.sin(a)*r);
      o.rotation.set(.54*Math.cos(a*3),a*2,Math.sin(a)*.66);
      o.updateMatrix(); 頁.setMatrixAt(i,o.matrix);
    }
    頁.instanceMatrix.needsUpdate=true;
  };
}
/* 行走的書架用專用邊道，書庫則只擋住額外的捷徑。 */
async function 建書架(w) {
  if (!w.在.R) return;
  const 走 = w.設.互動.效 === '排隊', 架群 = [];
  for (const [c,r] of w.在.R) {
    const [x,z] = 中(c,r), o = new THREE.Group(), 架 = await 放('書架'), 腳 = [];
    架.position.y = 走 ? .5 : 0; 架.scale.setScalar(走 ? .79 : 1.23);
    o.add(架); w.g.add(o); w.擋.add([c,r].join());
    if (走) for (const d of [-1,1]) {
      const 靴 = await 放('具_靴'); 靴.scale.setScalar(.4); 靴.position.x = d * .42;
      o.add(靴); 腳.push(靴);
    }
    架群.push({o,x,z,腳,位:[c,r].join()});
  }
  w.書架 = 架群;
  w.排好 = 演 => {
    if (!走) for (const a of 架群) w.擋.delete(a.位);
    if (演 && !w.已排) 動(1.25, k => w.已排 = k);
    else w.已排 = 1;
  };
  w.架動 = t => {
    const p = w.已排 || 0;
    架群.forEach(({o,x,z,腳},i) => {
      if (!走) { o.position.set(x + 4.6*p,0,z); o.visible = p < 1; return; }
      const a = t*.54+i*.9, 步 = Math.sin(t*4.4+i), k = 1-p;
      o.position.set(x+1.35*Math.sin(a)*k,Math.abs(步)*.095*k,z+Math.sin(a*1.6)*1.04*k);
      o.rotation.set(0, .68*Math.cos(a)*k, 步*.075*k);
      腳.forEach((靴,j)=>{ const s = 步*(j?1:-1)*k; 靴.position.y=.34+Math.max(0,s)*.24; 靴.position.z=s*.27; 靴.rotation.x=s*.34; });
    });
  };
}
/* 寫字處共用模型與光點圖。每區只載當地的器物，額外的光點與星座線都隨場景釋放。 */
async function 建寫處(w, 字) {
  const { 名, 設 } = w, { 模, 色 } = 設.互動, [c, r] = w.在.H[0], [x, z] = 中(c, r);
  const 組 = new THREE.Group(), 亮 = new THREE.Group(), 主 = await 放(模[0]);
  組.position.set(x, 0, z); 組.add(主, 亮); w.g.add(組); w.擋.add([c, r].join());
  const 高 = { 大廳: 2.2, 長廊: 2.15, 工坊: 1.6, 廚房: 1.4, 中庭: 1.45, 天文台: 2 }[名] || 設.互動.高 || 1.85;
  主.scale.setScalar(Math.min(高 / 主.userData.尺.y, 3.4 / 主.userData.尺.x));
  if (名 === '廚房') 主.position.y = 主.userData.尺.y * 主.scale.x / 2 + .12;
  if (名 === '大廳') 主.position.y = .8;
  const 環 = 自建面(組, new THREE.RingGeometry(1.49, 1.55, 64).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xff96d0 }));
  環.position.y = .075;
  const 光 = 光暈(色, 3.5, .65); 光.position.y = 1.5; 組.add(光);
  const 飛 = 星光(48, .24, 色); 飛.userData.自建 = 1; 亮.add(飛);
  const 配 = async (i, y, s) => { const o = await 放(模[i]); o.position.y = y; o.scale.setScalar(s); 亮.add(o); return o; };
  let 浮, 譜;
  if (名 === '中庭') await 配(1, .72, 1.28);
  if (名 === '工坊') {
    const 火 = await 配(1, 高 * .62, .78); 浮 = await 配(2, 2.62, .94);
    for (const o of [火, 浮]) o.traverse(m => {
      if (!m.isMesh) return;
      m.material = m.material.clone(); m.userData.材己 = 1;
      m.material.emissive.setRGB(...(o === 火 ? [2.1, .46, .03] : [.32, .15, .008]));
    });
  }
  if (名 === '大廳') 浮 = await 配(1, 3.32, .85);
  if (名 === '長廊' || 設.互動.效 === '回聲') {
    譜 = 自建面(亮, new THREE.PlaneGeometry(3.3, 1.45), new THREE.MeshBasicMaterial({
      transparent: true, depthWrite: false, side: THREE.DoubleSide, map: 畫布圖(512, 224, c => {
        c.fillStyle = '#bffff6'; c.shadowColor = '#25cfc6'; c.shadowBlur = 14;
        for (const [x, y] of [[70, 169], [202, 126], [302, 154], [418, 96]]) {
          c.beginPath(); c.ellipse(x, y, 27, 17, -.44, 0, 2 * Math.PI); c.fill();
          c.fillRect(x + 16, y - 82, 9, 78); c.beginPath(); c.moveTo(x + 18, y - 83);
          c.quadraticCurveTo(x + 75, y - 59, x + 49, y - 28); c.lineTo(x + 18, y - 61); c.fill();
        }
      })
    }), true); 譜.position.y = 2.79;
  }
  if (名 === '廚房') {
    const 湯 = 自建面(亮, new THREE.CircleGeometry(.65, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffb34c }));
    湯.position.y = 主.position.y + 主.userData.尺.y * 主.scale.x * .47;
    const 火 = 光暈(0xff8422, 3, .9); 火.position.set(0, .16, .78); 亮.add(火);
  }
  if (名 === '天文台') {
    浮 = await 配(1, 2.85, .6); 浮.position.x = -1.28;
    const 星 = [[-1.5, 3.8], [-1, 3.54], [-.45, 3.58], [.16, 3.17], [.45, 2.5], [1.35, 2.57], [1.57, 3.29]].map(([x, y]) => V(x, y, .25));
    const 線 = new THREE.Line(new THREE.BufferGeometry().setFromPoints([...星, 星[3]]), new THREE.LineBasicMaterial({ color: 0xc4eaff }));
    線.userData.自建 = 1; 亮.add(線);
    星.forEach(p => { const o = 光暈(0xc4f6ff, .44); o.position.copy(p); 亮.add(o); });
  }
  if (設.互動.效 === '結局') 浮 = await 配(1,2.97,.92);
  w.寫處 = { 組, 主, 亮, 環, 光, 飛, 浮, 譜, y: 浮?.position.y, 色, 本: [x, z], 高: 4 };
  if (設.鐘塔) await 塔寫字(w);
  else if (設.溫室) await 溫室寫字(w);
  else if (設.互動.效) 館中寫字(w, 設.互動.效);
  寫亮(設.鐘塔 && !設.互動.字.includes(字) ? null : 字);
}
/* 成功的字永遠取自玩家這一筆。反覆寫會重用同一張貼圖，換圖前已發出的舊載入也不能蓋回來。 */
function 館中寫字(w, 效) {
  const h = w.寫處, 色 = '#' + new THREE.Color(h.色).getHexString();
  const 面 = 畫布圖(256,256,()=>{}), c = 面.image.getContext('2d');
  const 字牌 = 自建面(h.亮, new THREE.PlaneGeometry(1.3,1.3),new THREE.MeshBasicMaterial({map:面, transparent:true, depthWrite:false}),true);
  (w.牌們 ??= []).push(字牌);
  const 回音 = [], 回 = 效 === '回聲', 畫 = 效 === '入畫', 塔 = 效 === '結局';
  if (回) for (let i=0;i<3;i++) {
    const o=自建面(h.亮,new THREE.TorusGeometry(1,.019,5,48),new THREE.MeshBasicMaterial({color:h.色,transparent:true,depthWrite:false}));
    回音.push(o);
  }
  let 形, 起 = 0;
  h.書寫 = (字,演) => {
    字牌.userData.文 = 字; w.排好?.(演); 起=鐘-(演 ? 0 : 2);
    c.clearRect(0,0,256,256); c.fillStyle='#22182cdd'; c.strokeStyle=色; c.lineWidth=5;
    c.beginPath(); c.arc(128,128,110,0,Math.PI*2); c.fill(); c.stroke();
    c.lineWidth=2; c.beginPath(); c.arc(128,128,121,0,Math.PI*2); c.stroke();
    c.shadowColor=色; c.shadowBlur=11; c.textAlign='center'; c.textBaseline='middle';
    c.font='bold 148px "Microsoft JhengHei",sans-serif'; c.fillStyle='#fff9db'; c.fillText(字,128,137); c.shadowBlur=0; 面.needsUpdate=true;
    形?.removeFromParent(); 形=null;
    if (畫 || 塔) {
      const 名 = ({ 鳥:'效_鳥', 星:'效_星', 樹:'效_樹', 狐:'摺摺', 狸:'摺摺', 火:'效_火', 水:'效_浪', 石:'效_石' })[字] ||
        ('貓狗魚月雲雪果茶米球兔雞豬羊馬牛猴龍虎蛇鼠'.includes(字) && 具表[字]?.全);
      if (名) 放(名).then(o=>{
        if (世!==w || h.字!==字 || 形) return;
        const 尺=o.userData.尺;
        o.scale.setScalar((塔?1.18:1.35)/Math.max(尺.x,尺.y,尺.z)); h.亮.add(o); 形=o;
        形.userData.底=模型表[名].中 ? 0 : -尺.y*o.scale.x*.5;
      }).catch(()=>{ /* 讀不到額外模型仍保留會跳的字牌。 */ });
    }
  };
  h.書動 = t => {
    const k=衝出(夾((t-起)/1.2,0,1)), 跳=Math.abs(Math.sin(t*2.4))*.25;
    const 距離=Math.hypot(玩.x-h.本[0],玩.z-h.本[1]), 近=夾((距離-3.1)/1.9,0,1);
    const 高=回 ? 1.96 : 畫 || 塔 ? 2.41 : 2.55;
    字牌.position.set(形 ? -.94 : 0,高+跳*.42-.26*(1-近),畫 ? .75+k*.33 : .62);
    字牌.rotation.y=Math.atan2(玩.x-h.本[0],玩.z-h.本[1])-h.組.rotation.y;
    if (形) {
      形.position.set(.6*k,(塔?1.99:1.46)+跳+形.userData.底,.26+k*(.68+近*.43));
      形.rotation.y=.15+Math.sin(t*1.5)*.44;
    }
    回音.forEach((o,i)=>{ const r=(t*.5+i/3)%1; o.position.set(0,1.77,.22+r*.5); o.scale.setScalar(.6+1.68*r); o.material.opacity=1-r; });
  };
}
export function 寫亮(字, 演 = false) {
  const h = 世?.寫處; if (!h) return;
  h.字 = 字; h.亮.visible = !!字; h.環.material.color.set(字 ? h.色 : 0xff96d0);
  h.光.material.color.set(字 ? h.色 : 0xff96d0);
  if (字) {
    h.書寫?.(字, 演);
    h.飛.material.color.set(h.色).offsetHSL((字.codePointAt(0) % 7 - 3) * .012, 0, 0);
    if (演) {
      const [x, z] = h.本;
      爆點(V(x, 1.84, z), [h.色, 0xffedbd, 0xffffff], 90, 3, 1.45);
      閃光(h.色, .36);
      動(.75, k => h.亮.scale.setScalar(.05 + .95 * 衝出(k)));
    }
  }
}
export async function 轉向寫處() {
  const h = 世.寫處; h.組.rotation.y = Math.atan2(玩.x - h.本[0], 玩.z - h.本[1]);
  await 面向(h);
}
function 寫處流光(w) {
  const h = w.寫處; if (!h?.組.visible) return;
  const t = 鐘, 亮 = h.亮.visible;
  h.光.material.opacity = (亮 ? w.設.溫室 || w.設.鐘塔 ? .4 : .84 : .37) + .1 * Math.sin(3 * t);
  h.環.scale.setScalar(1 + .05 * Math.sin(2 * t));
  if (!亮) return;
  h.書動?.(t);
  if (h.浮) { h.浮.position.y = h.y + .14 * Math.sin(t * 1.8); h.浮.rotation.y = w.名 === '天文台' ? Math.sin(t) * .35 : w.名 === '工坊' ? Math.sin(t) * .68 : t * .76; }
  if (h.譜) { h.譜.position.y = 2.79 + Math.sin(t * 2) * .13; h.譜.rotation.z = Math.sin(t * 1.65) * .09; }
  const a = h.飛.geometry.attributes.position, 花 = w.名 === '中庭', 湯 = w.名 === '廚房';
  for (let i = 0; i < a.count; i++) {
    const k = (i * .618 + t * (花 ? .27 : .42)) % 1, θ = i * 4.24 + k * 2.4;
    const d = (.42 + i % 5 * .13) * (花 ? 2.2 : 湯 ? .36 + k * .64 : 1.44);
    a.setXYZ(i, Math.cos(θ) * d, 花 ? 4.1 * (1 - k) : 湯 ? 1 + 2.15 * k : .16 + 3.25 * k, Math.sin(θ) * d);
  }
  a.needsUpdate = true;
}
function 丟(g) {
  g.traverse(o => {
    if (o.userData.自建) { o.geometry?.dispose(); if (o.userData.丟圖) o.material.map.dispose(); }
    if (o.userData.自建 || o.userData.材己 || o.isSprite || o.material?.userData.自建) o.material?.dispose();
    if (o.isInstancedMesh) o.dispose();
  });
  g.removeFromParent();
}
export async function 進場景(名, { 借道 = false, 點亮, 區表 } = {}) {
  區表 ??= Object.values(章圖).find(章 => Object.hasOwn(章.區, 名))?.區 || {};
  const 設 = 區表[名] || 場景表[名], 圖 = 借道 ? 設.圖.map(s => s.replace(/[123LMGTE]/g, '.')) : 設.圖;
  /* 先把該區要用的模型讀好，這段時間留著門口的實景。 */
  await 預載(['地板', 設.牆 || '牆', '吊燈', '拱門', '書架', '摺摺', ...(設.互動?.模 || []), ...Object.values(設.擺 || {}), ...(設.戶外 ? ['路燈', '具_櫻'] : []), ...(圖.join('').includes('w') ? ['名碑'] : []), ...(圖.join('').includes('T') ? ['門', '寶箱'] : [])]);
  if (世) 丟(世.g); 標 = null; 補.forEach(k => k.r()); 補 = [];
  const g = new THREE.Group(), 在 = {}, 行 = 圖.length, 列 = Math.max(...圖.map(r => r.length)), 有 = (c, r) => (圖[r]?.[c] ?? ' ') !== ' ';
  const 尺 = (await 載(設.牆 || '牆')).userData.尺, 外 = 設.戶外 ? 0 : 設.鐘塔 ? .15 : 尺.z * .36, 地 = [], 牆 = []; for (let r = 0; r < 行; r++) for (let c = 0; c < 列; c++) { if (!有(c, r)) continue; const k = 圖[r][c], [x, z] = 中(c, r); 在[k] ??= []; 在[k].push([c, r]); 地.push([x, -模型表.地板.沉, z]); /* 石板有厚度，往下沉到表面剛好是 0，腳和影子才不會被蓋住 */ const 門 = 設.通?.[k]; if (!有(c, r - 1) && 門?.[2] !== -1) 牆.push([x, 0, z - 格 / 2 - 外, 0]); if (!有(c, r + 1) && 門?.[2] !== 1) 牆.push([x, 0, z + 格 / 2 + 外, Math.PI]); if (!有(c - 1, r) && 門?.[1] !== -1) 牆.push([x - 格 / 2 - 外, 0, z, Math.PI / 2]); if (!有(c + 1, r) && 門?.[1] !== 1) 牆.push([x + 格 / 2 + 外, 0, z, -Math.PI / 2]); }
  /* 窄口放拱門 */
  const 拱 = []; for (let r = 1; r < 行; r++) for (let c = 0; c < 列; c++) if (有(c, r) && 有(c, r - 1) && ((!有(c - 1, r) && !有(c + 1, r)) !== (!有(c - 1, r - 1) && !有(c + 1, r - 1)))) 拱.push([中(c, r)[0], 0, 中(c, r)[1] - 格 / 2, 0]);
  世 = { 名, 設, 區表, g, 在, 圖, 行, 列, 有, 擋: new Set(), 醒: .15, 目醒: .15, 轉: [], 敵: null, 物: {} };
  const 板群 = await 群放('地板', 地); if (設.地色) 板群.children.forEach(m => { m.material = m.material.clone(); m.material.color.set(設.地色); m.material.userData.自建 = 1; }); /* 石板邊緣不平整：底下墊一層石色，縫裡才不會透空 */ { const 補邊 = 設.牆 === '書牆' || 設.溫室 || 設.鐘塔 ? 1.8 : .4, 墊 = new THREE.InstancedMesh(new THREE.PlaneGeometry(格 + 補邊, 格 + 補邊).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: new THREE.Color(0x5a4c3c).multiply(new THREE.Color(設.地色 || 0xffffff)), roughness: 1 }), 地.length), m4 = new THREE.Matrix4(); 地.forEach((p, i) => 墊.setMatrixAt(i, m4.makeTranslation(p[0], -.1 - (i % 2) * .004, p[2]))); 墊.userData.自建 = 1; 墊.frustumCulled = false; g.add(墊); }
  g.add(板群);
  if (設.戶外) {
    建中庭(g, 牆);
    g.add(await 群放('具_櫻', [[7, -.4, -1, 2, 2.2], [33, -.4, -1, 0, 2.5], [2, -.4, 18, 1, 2.3], [38, -.4, 30, 2, 1.85]]));
    g.add(await 群放('路燈', [[7, 0, 38], [33, 0, 38], [18, 0, 0], [32, 0, 16]]));
  }
  else {
    if (!設.鐘塔) g.add(await 群放(設.牆 || '牆', 牆));
    g.add(await 群放('拱門', 拱.slice(0, 6)));
    /* 遠處保留低面數牆體，近處用原模型蓋住；縮減遠景細節也不會透出隔壁房間。 */
    const 遠 = new THREE.InstancedMesh(new THREE.BoxGeometry(格 + .08, 尺.y, .15), new THREE.MeshStandardMaterial({ color: 0x534961, roughness: .9 }), 牆.length);
    const t = new THREE.Object3D();
    牆.forEach(([x, , z, r], i) => {
      t.rotation.y = r; t.position.set(x, 尺.y / 2, z); t.translateZ(-.24);
      if (設.牆 === '書牆' || 設.溫室 || 設.鐘塔) {
        /* 書牆退在地板邊緣外。只在內角延伸背板，不讓薄片突出走道。底部沉入墊板。 */
        const dx=Math.round(Math.cos(r)), dz=-Math.round(Math.sin(r));
        const col=Math.round(x/格)-dz, row=Math.round(z/格)+dx;
        const 左=有(col-dx,row-dz) ? 0 : 外+.24, 右=有(col+dx,row+dz) ? 0 : 外+.24;
        t.translateX((右-左)/2); t.scale.x=1+(左+右)/(格+.08);
        t.position.y-=.12; t.scale.y=1+.24/尺.y;
      }
      t.updateMatrix(); 遠.setMatrixAt(i, t.matrix);
    });
    if (設.牆 === '書牆') {
      遠.material.map=畫布圖(512,640,書背); 遠.material.color.set(0xffffff); 遠.userData.丟圖=1;
      飄頁(世);
      if (設.王座) 書王廳(世);
      await 建書架(世);
    }
    if (設.溫室) 建溫室(世,牆,遠,外,尺.y);
    if (設.鐘塔) 建塔窗(世,牆,遠,尺.y);
    遠.userData.自建 = 1; g.add(遠);
  }
  if (設.通) await 建門(世);
  if (設.互動 && !設.溫室 && !設.鐘塔) await 建寫處(世, 點亮);
  /* 吊燈與火光 */
  const 燈位 = []; if (設.燈 !== 0) for (let r = 0; r < 行; r++) for (let c = 0; c < 列; c++) if (有(c, r) && (r * 3 + c * 2) % 7 === 0) 燈位.push([中(c, r)[0], 5.2, 中(c, r)[1], r]); g.add(await 群放('吊燈', 燈位)); 世.燈位 = 燈位;
  世.火 = 星光(燈位.length * 6, .85); const P = 世.火.geometry.attributes, a = V(); 燈位.forEach((l, i) => { for (let j = 0; j < 6; j++) { const t = j / 6 * 6.283; P.position.setXYZ(i * 6 + j, l[0] + Math.cos(t) * .8, l[1] + 1.05, l[2] + Math.sin(t) * .8); } }); g.add(世.火); 世.火.userData.自建 = 1;
  世.點 = [0, 1, 2].map(() => { const l = new THREE.PointLight(設.牆 === '書牆' ? 設.光 : 0xffb060, 0, 20, 1.6); g.add(l); return l; });
  世.天光 = new THREE.HemisphereLight(設.天 || 0x6f93c4, 設.地 || 0x2a1d14, 1); g.add(世.天光);
  世.月 = new THREE.DirectionalLight(設.月 || 0x9fc4ff, .8); 世.月.position.set(4, 12, 6); g.add(世.月);
  /* 星空頂 */
  const 天 = new THREE.Mesh(new THREE.SphereGeometry(110, 24, 12), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { a: { value: new THREE.Color(設.天頂 || 0x0b1838) }, b: { value: new THREE.Color(設.天邊 || 0x3a2f5c) }, t: { value: 0 } }, vertexShader: 'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec3 p;uniform vec3 a,b;uniform float t;float h(vec2 q){return fract(sin(dot(q,vec2(127.1,311.7)))*43758.5);}float n(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
    void main(){float y=clamp(p.y,0.,1.);vec2 q=p.xz/(p.y+.35)*2.2;float c=n(q+t*.01)*.6+n(q*2.3-t*.014)*.3+n(q*5.)*.1;vec3 k=mix(b,a,pow(y,.6));k+=b*pow(c,2.5)*1.6;vec2 s=floor(q*26.);float r=h(s);float d=length(fract(q*26.)-.5);k+=vec3(1.,.95,.85)*step(.965,r)*smoothstep(.28,0.,d)*(1.2+sin(t*2.+r*900.))*1.6;gl_FragColor=vec4(k,1.);}` })); if (設.戶外) 天.material.fragmentShader = 'void main(){gl_FragColor=vec4(.0075,.0212,.0976,1.);}'; 天.userData.自建 = 1; 世.天 = 天; g.add(天);
  S.fog = new THREE.FogExp2(設.霧 || 0x141a2c, 設.霧濃 || .026); S.background = new THREE.Color(設.霧 || 0x141a2c);
  /* 窗邊斜光與浮塵 */
  const 束 = new THREE.MeshBasicMaterial({ map: 光束圖, color: 設.光 || 0x9fd8ff, transparent: true, opacity: .1, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }); 世.束 = 束; const bg = new THREE.PlaneGeometry(2.4, 9); bg.translate(0, -4.5, 0);
  const 束群 = new THREE.InstancedMesh(bg, 束, Math.ceil(牆.length / 3)); 束群.userData.自建 = 1; 束群.frustumCulled = false; const T = new THREE.Object3D(); for (let i = 0, j = 0; i < 牆.length; i += 3, j++) { const [x, , z, r] = 牆[i]; T.position.set(x, 7.6, z); T.rotation.set(-.75, r, 0, 'YXZ'); T.updateMatrix(); 束群.setMatrixAt(j, T.matrix); } 束群.visible = !設.戶外; g.add(束群);
  世.塵 = 星光(260, .05, 設.光 || 0xbfe4ff); 世.塵.userData.自建 = 1; 世.塵資 = Array.from({ length: 260 }, () => [隨(-12, 12), 隨(.2, 6), 隨(-12, 12), 隨(0, 6.28)]); g.add(世.塵);
  if (設.互動 && (設.溫室 || 設.鐘塔)) await 建寫處(世, 點亮);
  if(名==='昆蟲館'){世.塵.material.size=.21;世.塵.material.color.set(0xfff867);}
  /* 擺設 */
  for (const [k, 名2] of Object.entries(設.擺 || {})) for (const [c, r] of 在[k] || []) { const o = await 放(名2), [x, z] = 中(c, r); let 轉 = 0, dx = 0, dz = 0; if (!有(c, r - 1)) dz = -1; else if (!有(c - 1, r)) { 轉 = Math.PI / 2; dx = -1; } else if (!有(c + 1, r)) { 轉 = -Math.PI / 2; dx = 1; } else if (!有(c, r + 1)) { 轉 = Math.PI; dz = 1; } const 靠 = 格 / 2 - .35 - o.userData.尺.z / 2; o.position.set(x + dx * 靠, 0, z + dz * 靠); o.rotation.y = 轉; g.add(o); 世.擋.add(c + ',' + r); if (名2 === '星象儀') 世.轉.push(o); (世.物[k] ??= []).push(o); }
  /* 牆邊書架：塞在沒有標記的靠牆格 */
  const 架 = []; 在['.']?.forEach(([c, r], i) => { if (設.架 !== 0 && i % 4 === 1 && !有(c - 1, r)) 架.push([中(c, r)[0] - 格 / 2 + .75, 0, 中(c, r)[1], Math.PI / 2]); else if (設.架 !== 0 && i % 4 === 3 && !有(c + 1, r)) 架.push([中(c, r)[0] + 格 / 2 - .75, 0, 中(c, r)[1], -Math.PI / 2]); }); g.add(await 群放('書架', 架)); 世.架擋 = 架.map(p => [p[0], p[2]]);
  if (在.E) { const [c, r] = 在.E[0], d = await 放('門'), [x, z] = 中(c, r); d.position.set(x, 0, z - 格 / 2 + .45); g.add(d); 世.門 = d; }
  if (在.T) { const [c, r] = 在.T[0], d = await 放('寶箱'), [x, z] = 中(c, r); d.position.set(x, 0, z - .6); g.add(d); 世.箱 = 世.物.T = d; 世.擋.add(c + ',' + r); }
  /* 發現物：飄浮的小光 */
  for (const k of 'abc') if (在[k]) { const [x, z] = 中(...在[k][0]), s = 光暈(0xffd777, .9, .9); s.position.set(x, 1.3, z); g.add(s); 世.物[k] = s; }
  for (const k of 'LMG') if (在[k]) { const [x, z] = 中(...在[k][0]), s = new THREE.Group(), h = 光暈(k === 'G' ? 0xc79bff : 0x6ff2e4, 1.6, .8), b2 = new THREE.Mesh(new THREE.CylinderGeometry(.5, .9, 6, 20, 1, true), new THREE.MeshBasicMaterial({ map: 光束圖, color: k === 'G' ? 0xa070ff : 0x49d8c8, transparent: true, opacity: .13, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); b2.rotation.x = Math.PI; b2.position.y = 3; b2.userData.自建 = 1; h.position.y = 1.4; s.add(h, b2); s.position.set(x, 0, z); g.add(s); 世.物[k] = s; }
  /* 詞語石碑 */
  for (const k of 'wv') if (在[k]) { const [c, r] = 在[k][0], [x, z] = 中(c, r), o = await 放('名碑'), h = 光暈(0xffd777, 1.5, .8); h.position.set(0, 2.2, 0); const q = new THREE.Group(); q.add(o, h); q.position.set(x, 0, z); q.rotation.y = !有(c - 1, r) ? Math.PI / 2 : !有(c + 1, r) ? -Math.PI / 2 : 0; q.userData.暈 = h; g.add(q); 世.物[k] = q; 世.擋.add(c + ',' + r); }
  const 狐 = await 放('摺摺'); 狐.traverse(m => { if (m.isMesh && !m.material.userData.暗) { m.material.userData.暗 = 1; m.material.color?.multiplyScalar(.55); m.material.emissive?.multiplyScalar(.5); } }); 世.狐 = 狐; g.add(狐); 世.引 = 星光(40, .22, 0x8ffff0); 世.引.userData.自建 = 1; g.add(世.引);
  S.add(g); R.compile(S, cam); 氣.暖(R, S, cam); const [sc, sr] = 在.S[0], [sx, sz] = 中(sc, sr); Object.assign(玩, { x: sx, z: sz + 1, yaw: 0, pitch: 0, mx: 0, my: 0 }); 狐.position.set(sx + 1.2, 0, sz - 1.6); 世.好 = true; return 世;
}
export const 醒來 = v => { if (世) 世.目醒 = v; };
/* 正在考這個字：場景裡寫著它的牌子先收起來 */
export const 遮牌 = cs => (世?.牌們 || []).forEach(o => o.visible = ![...cs].some(c => (o.userData.文 || '').includes(c)));
export const 移除物 = k => { const o = 世?.物[k]; if (o && !Array.isArray(o)) o.visible = false; if (k === 'T' && 世?.在.T) 世.擋.delete(世.在.T[0].join()); };
export const 去格 = k => 世?.在[k]?.[0];
/* 直接站到某格旁（讀檔續玩用） */
export function 站(k, 退 = 1) { const p = 去格(k); if (!p) return; const [x, z] = 中(...p); let q = null; for (const [dx, dz] of [[0, 1], [1, 0], [-1, 0], [0, -1]]) if (走得(p[0] + dx * 退, p[1] + dz * 退) && !世.設.通?.[世.圖[p[1] + dz * 退][p[0] + dx * 退]]) { q = [p[0] + dx * 退, p[1] + dz * 退]; break; } q ??= p; const [a, b] = 中(...q); 玩.x = a; 玩.z = b; if (a !== x || b !== z) 玩.yaw = Math.atan2(-(x - a), -(z - b)); }
const 走得 = (c, r) => 世.有(c, r) && !世.擋.has(c + ',' + r);
function 可站(x, z) { const m = .7; for (const [a, b] of [[-m, -m], [m, -m], [-m, m], [m, m]]) if (!走得(Math.round((x + a) / 格), Math.round((z + b) / 格))) return false; for (const [a, b] of 世.架擋 || []) if (Math.abs(x - a) < 1.3 && Math.abs(z - b) < 2.4) return false; return true; }

/* ---------- 目標與引路 ---------- */
let 標 = null;
/* 留＝走到也不結束（打怪用：打倒才算） */
export function 設目標(k, 到, 留 = false, 近 = 0) { 標 = k ? { k, 到, p: 去格(k), 路: [], t: 0, 留, 近 } : null; }
function 找路(a, b) { const K = (c, r) => c + ',' + r, 從 = { [K(...a)]: null }, q = [a]; while (q.length) { const [c, r] = q.shift(); if (c === b[0] && r === b[1]) break; for (const [x, y] of [[c + 1, r], [c - 1, r], [c, r + 1], [c, r - 1]]) if (!(K(x, y) in 從) && ((走得(x, y) && !世.設.通?.[世.圖[y][x]]) || (x === b[0] && y === b[1]))) { 從[K(x, y)] = [c, r]; q.push([x, y]); } } const o = []; let p = b; if (!(K(...b) in 從)) return []; while (p) { o.unshift(p); p = 從[K(...p)]; } return o; }
/* 自動走到目標（自動試玩與「帶我去」用） */
export function 自走() { if (標) { 標.自 = true; 標.t = 0; 標.路 = 找路(所在(), 標.p); } }
export const 帶路中 = () => !!標?.自;
const 所在 = () => [Math.round(玩.x / 格), Math.round(玩.z / 格)];
export function 最近(鍵) {
  let 最短 = Infinity, 近 = null;
  for (const k of 鍵) {
    const p = 去格(k); if (!p) continue;
    const 路 = 找路(所在(), p); if (!路.length) continue;
    const [x, z] = 中(...(路[1] || p)), d = Math.hypot(x - 玩.x, z - 玩.z) + 格 * Math.max(0, 路.length - 2);
    if (d < 最短) { 最短 = d; 近 = k; }
  }
  return 近;
}
export function 靠近(k, d) {
  const p = 去格(k); if (!p) return false;
  const [x, z] = 中(...p); return Math.hypot(x - 玩.x, z - 玩.z) < d && 看得到(x, z);
}
/* 走進門洞：貼著門框走也算，不會穿到門後面 */
export function 過門(k) {
  const p = 去格(k); if (!p) return false;
  const [, dx, dz] = 世.設.通[k], [x, z] = 中(...p), 深 = (玩.x - x) * dx + (玩.z - z) * dz, 偏 = Math.abs((玩.x - x) * dz) + Math.abs((玩.z - z) * dx);
  return 靠近(k, 1.42) || (深 > .45 && 偏 < 格 / 2);
}
export function 入門(k) {
  const [, dx, dz] = 世.設.通[k], [x, z] = 中(...去格(k));
  玩.x = x - dx * 4.6; 玩.z = z - dz * 4.6; 玩.yaw = Math.atan2(dx, dz); 玩.pitch = 0;
  世.狐.position.set(玩.x - dx * 2.4 + dz, 0, 玩.z - dz * 2.4 - dx);
}

/* ---------- 敵人 ---------- */
export async function 叫敵(名, k, 大 = 1) {
  const o = await 放(名), [c, r] = 去格(k), [x, z] = 中(c, r), 設 = 模型表[名], g = new THREE.Group(); g.add(o); g.position.set(x, 0, z); 世.g.add(g); 世.擋.add(c + ',' + r);
  const 材 = []; o.traverse(m => { if (m.isMesh) { m.material = m.material.clone(); 材.push(m.material); m.userData.材己 = 1; } }); const 影 = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: 光點圖, color: 0x000000, transparent: true, opacity: .75, depthWrite: false })); 影.rotation.x = -Math.PI / 2; 影.position.y = .08; 影.renderOrder = 1; 影.scale.setScalar(Math.max(o.userData.尺.x, 1.2) * 1.7); 影.userData.自建 = 1; g.add(影);
  const E = { 名, g, o, 材, 格: c + ',' + r, 飄: 設.飄 || 0, 高: o.userData.尺.y + (設.飄 || 0), 閃: 0, 抖: 0, 推: 0, 撲: 0, 死: 0, t: 隨(0, 6), 本: [x, z], 家: [x, z], 晃: 隨(0, 6), 大 }; g.rotation.y = Math.atan2(玩.x - x, 玩.z - z); (世.敵們 ??= []).push(E); return E;
}
export const 敵心 = E => V(E.g.position.x, E.飄 + E.o.userData.尺.y * .55, E.g.position.z);
export async function 對戰鏡頭(E) {
  /* 書王的王冠較高，直式寫字時給上方血條和下方字板各留空間。 */
  const 直書王 = 世.設.王座 && W <= H, 退 = 直書王 ? 12 : E.大 > 1 ? 6.6 : 4.2, 候 = [[0, 1], [1, 0], [-1, 0], [0, -1]].map(([a, b]) => [E.本[0] + a * 退, E.本[1] + b * 退]).filter(([x, z]) => 世.有(Math.round(x / 格), Math.round(z / 格))).sort((p, q) => Math.hypot(p[0] - 玩.x, p[1] - 玩.z) - Math.hypot(q[0] - 玩.x, q[1] - 玩.z))[0] || [玩.x, 玩.z];
  玩.可動 = false; 世.狐位 = V(); { const ya = Math.atan2(-(E.本[0] - 候[0]), -(E.本[1] - 候[1])); 世.狐位.set(候[0] - Math.sin(ya + .62) * 3.3, 0, 候[1] - Math.cos(ya + .62) * 3.3); } const a = [玩.x, 玩.z, 玩.yaw, 玩.pitch], yaw = Math.atan2(-(E.本[0] - 候[0]), -(E.本[1] - 候[1])), dy = Math.atan2(Math.sin(yaw - a[2]), Math.cos(yaw - a[2])), 仰 = Math.atan2(E.高 * .52 - 眼, 退) + (直書王 ? -.071 : W > H ? -.03 : -.2); E.g.rotation.y = Math.atan2(候[0] - E.本[0], 候[1] - E.本[1]);
  await 動(.9, k => { 玩.x = a[0] + (候[0] - a[0]) * k; 玩.z = a[1] + (候[1] - a[1]) * k; 玩.yaw = a[2] + dy * k; 玩.pitch = a[3] + (仰 - a[3]) * k; });
}
export async function 敵攻(E, 擋住) { const 遠 = 夾(Math.hypot(玩.x - E.本[0], 玩.z - E.本[1]) - 2.2, 2, 12); await 動(.35, k => E.撲 = -k * .6); await 動(.2 + 遠 * .02, k => E.撲 = -.6 + k * (遠 + .6)); if (擋住) { 閃光(0xffe6a0, .35); } else { 閃光(0x30104a, .8); 震 = .5; } await 動(.45, k => E.撲 = 遠 * (1 - k)); }
/* 場景裡直接打：前方看得到的怪（牆擋住不算）；很近的不管朝哪都算 */
/* 一公尺一次的取樣會漏掉只擦過玻璃牆角的一小段。沿線每穿越一條格線就查一次。 */
function 溫室視線(x,z) {
  let c=Math.round(玩.x/格), r=Math.round(玩.z/格);
  const u=Math.round(x/格), v=Math.round(z/格), dx=Math.sign(u-c), dz=Math.sign(v-r);
  while(c!==u||r!==v){
    const tx=c===u?Infinity:((c+dx*.5)*格-玩.x)/(x-玩.x);
    const tz=r===v?Infinity:((r+dz*.5)*格-玩.z)/(z-玩.z);
    if(Math.abs(tx-tz)<1e-8&&(!世.有(c+dx,r)||!世.有(c,r+dz)))return false;
    if(tx<=tz)c+=dx;
    if(tz<=tx)r+=dz;
    if(!世.有(c,r))return false;
  }
  return true;
}
const 看得到 = (x, z) => { if (世.設.溫室 || 世.設.鐘塔) return 溫室視線(x,z); const d = Math.hypot(x - 玩.x, z - 玩.z), n = Math.ceil(d); for (let i = 1; i < n; i++) { const t = i / n; if (!世.有(Math.round((玩.x + (x - 玩.x) * t) / 格), Math.round((玩.z + (z - 玩.z) * t) / 格))) return false; } return true; };
export const 距 = E => Math.hypot(E.本[0] - 玩.x, E.本[1] - 玩.z);
export function 前敵(列) { let 好 = null, 分 = 1e9; for (const E of 列) { const d = 距(E), a = Math.atan2(-(E.本[0] - 玩.x), -(E.本[1] - 玩.z)) - 玩.yaw, 偏 = Math.abs(Math.atan2(Math.sin(a), Math.cos(a))); if (d > 11 || (偏 > 1 && d > 7) || !看得到(...E.本)) continue; const v = d + 偏 * 4; if (v < 分) { 分 = v; 好 = E; } } return 好; }
export const 鎖定 = E => { 玩.鎖 = E; };
/* 施法前把臉轉向目標，不移動位置 */
export async function 面向(E) { const a = 玩.yaw, b = 玩.pitch, t = Math.atan2(-(E.本[0] - 玩.x), -(E.本[1] - 玩.z)), d = Math.atan2(Math.sin(t - a), Math.cos(t - a)), 仰 = Math.atan2(E.高 * .52 - 眼, 距(E)) + (W > H ? -.03 : -.1); 玩.轉 = true; await 動(.22, k => { 玩.yaw = a + d * k; 玩.pitch = b + (仰 - b) * k; }); 玩.轉 = false; }
export async function 敵倒(E) {
  const p = 敵心(E); 爆點(p, [0x8ffff0, 0xffe9b0, 0xffffff], 180, 6, 1.4); 閃光(0xfff2cf, .5);
  await 動(1.1, k => { E.g.scale.setScalar(Math.max(.01, 1 - k)); E.g.position.y = k * 2.4; E.g.rotation.y += .25; E.閃 = k * 1.5; }); 丟(E.g); 世.擋.delete(E.格); 世.敵們 = 世.敵們.filter(x => x !== E);
}
/* 首領被淨化：不消失，墨色退去 */
export async function 淨化(E) { 爆點(敵心(E), [0xffd777, 0xffffff, 0xffa040], 260, 7, 2); 閃光(0xfff0c0, 1); await 動(1.6, k => { E.材.forEach(m => { m.color.setRGB(1 + k * .9, 1 + k * .55, 1 + k * .1); if (m.emissive) { m.emissive.setRGB(.5 * k, .28 * k, .05 * k); } }); }); E.淨 = 1; }

/* ---------- 特效 ---------- */
let 震 = 0, 閃值 = 0, 氣 = null, 鏡 = { 倍: 1, 目: 1 }; const 閃色 = new THREE.Color(), 粒 = [];
export function 閃光(色, v) { 閃色.set(色); 閃值 = Math.max(閃值, v); }
export function 爆點(p, 色, n = 80, 速 = 4, 命 = 1, 重 = 2) { const o = 星光(n, .26), a = o.geometry.attributes, v = [], c = new THREE.Color(); for (let i = 0; i < n; i++) { a.position.setXYZ(i, p.x, p.y, p.z); const d = V(隨(-1, 1), 隨(-.6, 1.2), 隨(-1, 1)).normalize().multiplyScalar(速 * 隨(.3, 1)); v.push(d); c.set(色[i % 色.length]).multiplyScalar(隨(.8, 2.6)); a.color.setXYZ(i, c.r, c.g, c.b); } S.add(o); 粒.push({ o, v, t: 0, 命, 重 }); }
/* 一次演出用了幾顆粒子（上限 600，iPad 才順） */
const 點數 = g => { let n = 0; g.traverse(o => { if (o.isPoints) n += o.geometry.attributes.position?.count || 0; }); return n; };
function 字圖(描, 色) { const t = 畫布圖(512, 512, c => { c.save(); c.scale(.5, -.5); c.translate(0, -900); c.shadowColor = 色; c.shadowBlur = 26; c.fillStyle = '#fff'; for (const s of 描) c.fill(new Path2D(s)); c.restore(); }); return t; }
/* 寫完的字飛出去，變成那個字的魔法。級 0~3；回傳打中時 resolve，第二段演完另外 await 完 */
export function 施法(E, { 字: 寫的, 描, 屬, 形, 級, 大招, 階 = 0, 詞 = '' }) {
  const 專 = 詞 ? { 演: 詞演(詞) } : 字魔法[寫的],   /* 詞＝兩字詞語的專屬大招 */
    具 = 專?.演 ? null : 專?.具 || 具表[寫的], A = { ...(屬性表[屬] || 屬性表.光), ...(具 ? { 染: .08, 亮: 1.5, 加: 0, 直: 0, 倍: 1, ...具 } : {}) }, 色 = new THREE.Color(A.色), 量 = [.55, 1, 1.5, 2.2][級] * (大招 ? 1.5 : 1), 心 = E ? 敵心(E) : 前方(5), 底 = V(心.x, 0, 心.z), fx = new THREE.Group(); fx.userData.魔法 = true; S.add(fx);
  const 前 = V(0, 0, -1).applyQuaternion(cam.quaternion), 右 = V(1, 0, 0).applyQuaternion(cam.quaternion), 距離 = Math.hypot(心.x - 玩.x, 心.z - 玩.z), 倍 = E ? 夾(距離 / 4.4, 1, 1.55) : 1, 起 = cam.position.clone().addScaledVector(前, 2 * 倍).add(V(0, .05, 0)); 鏡.目 = 倍; 氣.起(起, A.色, A.色2 || '#ffffff', [.45, .7, 1, 1.35][級] * (大招 ? 1.35 : 1), E ? 夾(E.高 / 2.6, .8, 1.5) : .9, !!大招, 級 ? 階 : 0); let 頭下 = true;
  const 圖 = 字圖(描, A.色), 字 = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.5), new THREE.MeshBasicMaterial({ map: 圖, color: 色.clone().multiplyScalar(2.2), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false, fog: false })); 字.position.copy(起); 字.quaternion.copy(cam.quaternion); fx.add(字);
  const 燈 = new THREE.PointLight(色, 0, 26, 1.4); 燈.position.copy(心).addScaledVector(前, -1.5); fx.add(燈);
  const 模 = [], 做 = async (n) => { const src = await 載(A.全 || '效_' + A.模); for (let i = 0; i < n; i++) { const o = src.clone(true); if (具 && 形 !== '升' && !模型表[A.全]?.中) o.children[0].position.y -= src.userData.尺.y / 2; o.traverse(m => { if (m.isMesh) m.material = new THREE.MeshBasicMaterial({ map: m.material.map, color: new THREE.Color(1, 1, 1).lerp(色, A.染 ?? .8).multiplyScalar(A.亮 || 1.5), transparent: true, opacity: 1, side: THREE.DoubleSide, blending: A.加 ? THREE.AdditiveBlending : THREE.NormalBlending, depthWrite: !A.加 }); }); o.visible = false; fx.add(o); 模.push(o); } };
  const 透 = (o, v) => o.traverse(m => { if (m.isMesh) m.material.opacity = v; }), 撞 = (k = 1) => { 震 = Math.max(震, .28 * 量 * k); 閃光(A.色, .05 * 量 * k); 氣.中(心, 底, 屬, 頭下, k); 頭下 = false; 燈.intensity = 60 * 量; 爆點(心, [A.色, 0xffffff, A.色2 || A.色], Math.min(Math.round(70 * 量), Math.max(40, 600 - 點數(fx))), 5 + 量, 1.1); if (E) { E.閃 = 1; E.抖 = .5; E.推 = .5 * 量; } };
  const 演 = { 射: [3, 5, 8], 升: [5, 8, 13], 落: [6, 11, 18], 環: [4, 6, 9], 波: [3, 5, 8], 召: [3, 6, 10], 盾: [1, 3, 5] }[形] || [4, 6, 9], n = 具?.數 ? Math.max(1, Math.round(具.數 * [.4, .5, .75, 1][級])) : Math.round(演[Math.max(0, 級 - 1)] * (大招 ? 1.6 : 1) * (具 ? .7 : 1));
  let 命中; const 中了 = new Promise(r => 命中 = r);
  const 完 = (async () => {
    /* 專屬魔法：整段演出由 字魔法.js 決定；出錯就照樣算打中，不會卡住 */
    if (專?.演) {
      let 響 = false; const 打 = (k = 1) => { 撞(k); if (!響) { 響 = true; 命中(); } }, 材質 = [];
      const 取模 = async (名, 選 = {}) => { const src = await 載(名), o = src.clone(true); o.userData.尺 = src.userData.尺; if (選.置中 && !模型表[名]?.中) o.children[0].position.y -= src.userData.尺.y / 2; o.traverse(m => { if (m.isMesh) { m.material = new THREE.MeshBasicMaterial({ map: m.material.map, color: new THREE.Color(1, 1, 1).lerp(new THREE.Color(選.色 || A.色), 選.染 ?? .08).multiplyScalar(選.亮 || 1.4), transparent: true, side: THREE.DoubleSide, blending: 選.加 ? THREE.AdditiveBlending : THREE.NormalBlending, depthWrite: !選.加 }); 材質.push(m.material); } }); fx.add(o); return o; };
      await 動(.3, k => { 字.scale.setScalar(.7 + k * .5); });
      try { await 專.演({ THREE, fx, cam, 敵: E, 心: 心.clone(), 底: 底.clone(), 起: 起.clone(), 前: 前.clone(), 右: 右.clone(), 字, 燈, 色: A.色, 色2: A.色2 || '#ffffff', 級, 量, 品質, V, 動, 停, 隨, 夾, 緩, 衝出, 取模, 透, 爆點, 閃光, 畫布圖, 打 }); } catch (e) { console.error('字魔法', 寫的, e.stack || e); }
      const 共圖 = new Set(材質.map(m => m.map)); if (!響) 打(); S.remove(fx); 圖.dispose(); fx.traverse(m => { if (m.geometry && !材質.includes(m.material)) m.geometry.dispose(); if (m.material) { if (!材質.includes(m.material)) for (const x of [...Object.values(m.material), ...Object.values(m.material.uniforms || {}).map(u => u?.value)]) if (x?.isTexture && !共圖.has(x)) x.dispose(); m.material.dispose(); } }); 鏡.目 = 1; 氣.收(); return;
    }
    await 做(n); await 動(.3, k => { 字.scale.setScalar(.7 + k * .5); });
    /* 具現化：字在眼前收成一團光，變成那個東西，再飛出去 */
    if (具) {
      const o = 模[0], 尺 = (await 載(A.全)).userData.尺, 大 = (級 >= 3 ? 1.15 : .9) / Math.max(尺.x, 尺.y), 位 = 起.clone().addScaledVector(前, .6); if (形 === '升') 位.y -= 尺.y * 大 / 2; o.visible = true; o.position.copy(位); 透(o, 1);
      const 面 = Math.atan2(-前.x, -前.z); 爆點(起, [A.色, 0xffffff, A.色2 || A.色], 50, 1.6, .6); 閃光(A.色, .12);
      await 動(.3, k => { 字.scale.setScalar(1.2 * (1 - k * .8)); 字.material.opacity = 1 - k; o.scale.setScalar(Math.max(.001, 大 * k * 1.12)); o.rotation.set(0, 面 + (1 - k) * 4, 0); });
      await 動(級 >= 3 ? .5 : .35, k => { o.scale.setScalar(大 * (1.12 - .12 * k)); o.rotation.y = 面 + Math.sin(k * 3.14) * .3; });
      await 動(.22, k => { o.position.lerpVectors(位, 心, k * .5); o.scale.setScalar(大 * (1 + k * .6)); 透(o, 1 - k); }, x => x * x); o.visible = false; 字.visible = false;
    }
    if (!具 && 級 >= 3) { await 動(.35, k => 字.scale.setScalar(1.2 + Math.sin(k * 3.14) * .5)); 閃光(A.色, .06); }
    if (!具) await 動(.28, k => { 字.position.lerpVectors(起, 心, k * .9); 字.scale.setScalar(1.2 - k * .5); 字.material.opacity = 1 - k * .5; }, x => x * x); 字.visible = false; 爆點(心, [A.色, 0xffffff], 40 * 量 | 0, 3, .7);
    const 隨機 = 模.map((_, i) => ({ a: i / n * 6.283 + 隨(-.2, .2), r: 隨(.4, 1) * (1.2 + 量 * .5), s: 隨(.75, 1.25) * (.8 + 量 * .25) * (A.倍 || 1), d: i / n * .5, 轉: 隨(-3, 3) }));
    let 響 = false; const 打 = () => { if (!響) { 響 = true; 撞(); 命中(); } };
    const 長 = { 射: .75, 升: 1, 落: 1.1, 環: 1.2, 波: 1, 召: 1.1, 盾: 1.05 }[形] + (級 >= 3 ? .25 : 0);
    await 動(長, (_, p) => {
      if (p > .42) 打(); 燈.intensity = Math.max(燈.intensity * .93, 18 * 量 * Math.sin(p * 3.14));
      模.forEach((o, i) => {
        const q = 隨機[i], t = 夾((p - q.d * .5) / (1 - .5 * q.d - .15), 0, 1); o.visible = t > 0; if (!t) return; let s = q.s, 透明 = t > .75 ? (1 - t) * 4 : 1;
        if (形 === '射') { const u = Math.min(1, t * 1.6), P = 起.clone().lerp(心, u).addScaledVector(右, Math.sin(u * 3.14) * Math.cos(q.a) * 1.8); P.y += Math.sin(u * 3.14) * Math.sin(q.a) * 1.3 + .2; o.position.copy(P); s *= .5 + u * .5; o.rotation.set(t * 5 + q.a, t * 9, q.a); }
        else if (形 === '升') { o.position.set(底.x + Math.cos(q.a) * q.r, 0, 底.z + Math.sin(q.a) * q.r); const u = 衝出(Math.min(1, t * 2)); s *= 1.1; o.scale.set(s, s * u * 1.5, s); o.rotation.y = q.a + t; 透(o, 透明); return; }
        else if (形 === '落') { const u = Math.min(1, t * 1.9); o.position.set(底.x + Math.cos(q.a) * q.r, 7.5 * (1 - u * u) + 心.y * .4, 底.z + Math.sin(q.a) * q.r); o.rotation.set(A.直 ? 0 : q.轉 * t, q.a, 0); s *= .75; }
        else if (形 === '環') { const w = q.a + t * 7, rr = (1.1 + 量 * .4) * (1.3 - t * .5); o.position.set(底.x + Math.cos(w) * rr, .2 + t * 2.2 + (i % 3) * .5, 底.z + Math.sin(w) * rr); o.rotation.y = -w; s *= .7; }
        else if (形 === '波') { const 排 = (i - (n - 1) / 2), u = Math.min(1, t * 1.25); o.position.copy(cam.position).setY(0).addScaledVector(V(前.x, 0, 前.z).normalize(), 1.5 + u * (心.distanceTo(cam.position) + 1)).addScaledVector(右, 排 * 1.15); o.rotation.y = Math.atan2(前.x, 前.z) + Math.PI / 2; s *= .6 + u * .8; }
        else if (形 === '召') { const u = Math.min(1, t * 1.3), 側 = Math.cos(q.a) * 4 * (1 - u); o.position.copy(起).lerp(心, u).addScaledVector(右, 側); o.position.y += Math.sin(u * 3.14) * 2 + Math.sin(t * 20 + i) * .12; o.rotation.y = Math.atan2(-前.x, -前.z) + 側 * .15; s *= .8; }
        else { const u = t < .5 ? 0 : (t - .5) * 2; o.position.copy(起).lerp(心, .25 + 衝出(u) * .75).addScaledVector(右, (i - (n - 1) / 2) * .9 * (1 - u)); o.quaternion.copy(cam.quaternion); s *= 1.1 + u * .7; }
        o.scale.setScalar(Math.max(.001, s * Math.min(1, t * 5))); 透(o, 透明);
      });
    }, x => x);
    打(); if (級 >= 3) { 撞(1.3); await 動(.35, k => 燈.intensity = 70 * (1 - k)); }
    S.remove(fx); 圖.dispose(); 字.geometry.dispose(); 字.material.dispose(); 模.forEach(o => o.traverse(m => m.isMesh && m.material.dispose())); 鏡.目 = 1; 氣.收();
  })().catch(e => { console.info('施法', 寫的, e); 撞(); S.remove(fx); 圖.dispose(); 鏡.目 = 1; 氣.收(); }).finally(() => 命中());   /* 模型讀不到：照樣爆開打中，不會卡住 */
  return { 中了, 完 };
}
/* 組合技：兩種屬性的東西一起衝過來、合在一起，再爆開。動：旋、落、湧、聚 */
export function 合體(E, k, 甲, 乙, 描 = null) {
  const 心 = E ? 敵心(E) : 前方(5), 底 = V(心.x, 0, 心.z), fx = new THREE.Group(), 大 = E ? 夾(E.高 / 2.4, .9, 1.7) : 1, n = 品質 > 1 ? 9 : 6, 件 = []; fx.userData.魔法 = true; S.add(fx); 鏡.目 = 1; let 命中; const 中了 = new Promise(r => 命中 = r), 起 = cam.position.clone().addScaledVector(V(0, 0, -1).applyQuaternion(cam.quaternion), 2.4);
  /* 詞語魔法：兩個發光的大字從左右飛進去，合在一起 */
  const 右 = V(1, 0, 0).applyQuaternion(cam.quaternion), 字們 = (描 || []).filter(Boolean).map((s, i) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.5), new THREE.MeshBasicMaterial({ map: 字圖(s, i ? k.色 : k.色2), color: new THREE.Color(i ? k.色 : k.色2).multiplyScalar(2), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false, fog: false })); m.quaternion.copy(cam.quaternion); m.renderOrder = 9; m.userData.側 = i ? 1 : -1; fx.add(m); return m; });
  const 排字 = p => 字們.forEach(m => { const u = 夾((p - .55) / .45, 0, 1), q = m.userData.側; m.position.copy(起).lerp(心, u * u * .8).addScaledVector(右, q * (.85 + .5 * Math.sin(p * 3.14)) * (1 - u * .35)); m.position.y += .35; m.scale.setScalar(Math.min(1, p * 6) * (1 + u * .5)); m.material.opacity = Math.min(1, p * 8); });
  氣.起(起, k.色, k.色, .8, 大 * 1.15, true, 3);
  const 完 = (async () => {
    for (const [j, 屬] of [甲, 乙].entries()) { const A = 屬性表[屬], src = await 載('效_' + A.模); for (let i = 0; i < n; i++) { const o = src.clone(true); o.traverse(m => { if (m.isMesh) m.material = new THREE.MeshBasicMaterial({ map: m.material.map, color: new THREE.Color(1, 1, 1).lerp(new THREE.Color(A.色), A.染 ?? .8).multiplyScalar((A.亮 || 1.5) * 1.15), transparent: true, side: THREE.DoubleSide, blending: A.加 ? THREE.AdditiveBlending : THREE.NormalBlending, depthWrite: !A.加 }); }); o.visible = false; fx.add(o); 件.push({ o, j, 角: (i / n + j * .5 / n) * 6.283, 高: 隨(.1, 1), 晚: 隨(0, .25), 大: 隨(.7, 1.15) * (A.倍 || 1) * 大 * (A.模 === '浪' ? .65 : 1), 轉: 隨(-4, 4) }); } }
    const 爆 = (v, m) => { 震 = Math.max(震, .5 * v); 閃光(k.色, .04 * v); 爆點(心, [k.色, k.色2, 0xffffff], m, 8 * v, 1.5); };
    await 動(描 ? 1.45 : 1.15, (_, p) => { 排字(p); 件.forEach(q => {
      const t = 夾((p - q.晚) / (1 - q.晚), 0, 1), o = q.o; o.visible = t > 0; if (!t) return; let r, y, a = q.角, s = q.大 * .8;
      if (k.動 === '旋') { a += t * 11; r = (2.6 - t * 1.5) * 大; y = (q.高 * 3.4 * t + .1) * 大; }
      else if (k.動 === '落') { r = (.5 + q.高 * 1.5) * 大; y = 8 * (1 - t * t) + .3; }
      else if (k.動 === '湧') { r = (.3 + q.高 * 1.9) * 大; y = (t - 1) * 1.6 + Math.sin(t * 3.14) * q.高 * 1.4; s *= 1.2; }
      else { r = 4.6 * (1 - t * t * .93); y = 心.y * (.5 + t * .5) + Math.sin(a * 3) * (1 - t) * 1.8; a += t * 2.5; }
      o.position.set(底.x + Math.cos(a) * r, Math.max(-1.6, y), 底.z + Math.sin(a) * r); o.rotation.set(k.動 === '湧' ? 0 : q.轉 * t * .5, -a + t * 3, 0); o.scale.setScalar(Math.max(.001, s * Math.min(1, t * 4)));
    }); }, x => x);
    氣.中(心, 底, 乙, true, .8); 爆(1, 品質 > 1 ? 260 : 170); 命中(); let 二 = false;
    await 動(.75, (_, p) => { if (!二 && p > .3) { 二 = true; 氣.中(心, 底, 甲, false, .6); 爆(.8, 品質 > 1 ? 180 : 110); } 字們.forEach(m => { m.scale.multiplyScalar(1.02); m.material.opacity = 1 - p; }); 件.forEach(q => { const d = V(Math.cos(q.角), .5 + q.高, Math.sin(q.角)); q.o.position.addScaledVector(d, .07 * (1 - p)); q.o.rotation.y += .12; q.o.scale.multiplyScalar(1.012); q.o.traverse(m => { if (m.isMesh) m.material.opacity = (1 - p) ** 1.5; }); }); }, x => x);
    S.remove(fx); 件.forEach(q => q.o.traverse(m => m.isMesh && m.material.dispose())); 字們.forEach(m => { m.geometry.dispose(); m.material.map.dispose(); m.material.dispose(); }); 氣.收();
  })().catch(e => { console.error('組合技', e.stack || e); S.remove(fx); 氣.收(); }).finally(() => 命中());
  return { 中了, 完 };
}
const 前方 = d => cam.position.clone().addScaledVector(V(0, 0, -1).applyQuaternion(cam.quaternion), d);
/* 寫字時魔杖跟著手指（-1~1）；null＝收回 */
let 杖標 = null; export const 魔杖指 = (x, y) => { 杖標 = x === null ? null : [x, y]; };
export async function 開箱() { const b = 世.箱; if (!b) return; 爆點(b.position.clone().add(V(0, 1, 0)), [0xffd777, 0x8ffff0, 0xffffff], 160, 4, 1.6); 閃光(0xffe9b0, .5); await 動(.8, k => { b.position.y = Math.sin(k * 3.14) * .5; b.rotation.y = k * 6.283; }); }
/* 寫字時把畫面中心讓開：x、y 是螢幕比例 */
const 構 = { x: 0, y: 0, tx: 0, ty: 0 }; export const 構圖 = (x = 0, y = 0) => { 構.tx = x; 構.ty = y; };
/* 敵人頭頂在螢幕上的位置，給傷害數字用 */
export function 投影(v) { const p = v.clone().project(cam); return [(p.x + 1) / 2 * W, (1 - p.y) / 2 * H]; }

/* ---------- 每格更新 ---------- */
function 更新(dt) {
  if (凍起) return; if (氣 && 氣.態.頓 > 0) { 氣.態.頓 -= dt; dt *= .12; }   /* 打中那一瞬間頓一下，才有重量 */
  鐘 += dt; 跑補(dt); if (!世?.好) return; const w = 世; 裁(w);
  /* 走動 */
  if (玩.可動) {
    let { mx, my } = 玩; if (標?.自) { const [tx, tz] = 中(...標.p), 下 = 標.路.find(([c, r], i) => i > 0) || 標.p, [nx, nz] = 標.路.length > 2 ? 中(...下) : [tx, tz], 角 = Math.atan2(-(nx - 玩.x), -(nz - 玩.z)), d = Math.atan2(Math.sin(角 - 玩.yaw), Math.cos(角 - 玩.yaw)); 玩.yaw += 夾(d, -3 * dt, 3 * dt); my = Math.abs(d) < .6 ? 1 : .25; mx = 0; if (mx || Math.hypot(玩.mx, 玩.my) > .3) 標.自 = false; }
    const l = Math.hypot(mx, my), k = l > 1 ? 1 / l : 1, v = 4.4 * dt, s = Math.sin(玩.yaw), c = Math.cos(玩.yaw), dx = (mx * c - my * s) * k * v, dz = (-mx * s - my * c) * k * v;
    if (可站(玩.x + dx, 玩.z)) 玩.x += dx; if (可站(玩.x, 玩.z + dz)) 玩.z += dz; 玩.步 += Math.hypot(dx, dz);
    玩.pitch *= 1 - dt * .4 * Math.min(1, l);
    if (標) { const [tx, tz] = 中(...標.p), d = Math.hypot(玩.x - tx, 玩.z - tz); if (d < (標.近 || (標.留 ? 4.8 : w.擋.has(標.p + '') ? 5.6 : 2.3)) && (!標.留 || 看得到(tx, tz))) if (標.留) { if (標.自 && w.擋.has(標.p + '')) 玩.yaw = Math.atan2(玩.x - tx, 玩.z - tz); 標.自 = false; } else if (!玩.忙) { const f = 標.到; 標 = null; 玩.mx = 玩.my = 0; 玩.可動 = false; f?.(); } }
  }
  /* 鏡頭 */
  震 = Math.max(0, 震 - dt * 1.3); const 晃 = 震 * 震 * .5; cam.position.set(玩.x + 隨(-晃, 晃), 眼 + Math.sin(玩.步 * 2.1) * .035 + 隨(-晃, 晃), 玩.z + 隨(-晃, 晃)); cam.rotation.set(玩.pitch + 隨(-晃, 晃) * .1, 玩.yaw, 隨(-晃, 晃) * .1);
  const u = cam.userData, 目 = 杖標 ? [.18 + 杖標[0] * .22, -.3 - 杖標[1] * .18] : [.34, -.34 + Math.sin(鐘 * 1.3) * .008 + Math.abs(Math.sin(玩.步 * 1.05)) * .012], f = Math.min(1, dt * 14); u.手.visible = !u.藏; u.尖.scale.setScalar(.13 + Math.sin(鐘 * 6) * .015 + (杖標 ? .1 : 0));
  if (Math.abs(構.tx - 構.x) + Math.abs(構.ty - 構.y) > .0005) { const q = Math.min(1, dt * 5); 構.x += (構.tx - 構.x) * q; 構.y += (構.ty - 構.y) * q; cam.setViewOffset(W, H, -構.x * W, -構.y * H, W, H); }
  /* 怪站得遠：施法時鏡頭拉近（人不動）；打中時往外彈一下 */
  { const T = 氣.態; 氣.更(dt, cam); 鏡.倍 += (鏡.目 - 鏡.倍) * Math.min(1, dt * (鏡.目 > 1 ? 7 : 4)); const 基 = W > H ? 64 : 78, f2 = 2 * Math.atan(Math.tan(基 * Math.PI / 360) / 鏡.倍) * 180 / Math.PI * (1 + T.衝); if (Math.abs(f2 - cam.fov) > .01) { cam.fov = f2; cam.updateProjectionMatrix(); } u.手.scale.setScalar(1 / 鏡.倍); u.手.position.z = -.62; u.手.position.x = 目[0] / 鏡.倍 + (u.手.position.x - 目[0] / 鏡.倍) * (1 - f); u.手.position.y = 目[1] / 鏡.倍 + (u.手.position.y - 目[1] / 鏡.倍) * (1 - f);
    const U = 後.合.uniforms; U.asp.value = W / H; U.rr.value = T.波t * 1.5; U.rs.value = T.波 * Math.max(0, 1 - T.波t / .5); U.zb.value = T.閃力 > .03 ? T.閃力 * .8 : 0; if (U.rs.value > 0 || U.zb.value) { const p = T.心.clone().project(cam); U.cp.value.set((p.x + 1) / 2, (p.y + 1) / 2); } }
  /* 亮度跟著「醒來」程度 */
  w.醒 += (w.目醒 - w.醒) * Math.min(1, dt * 1.2); const a = w.設.戶外 ? .85 : w.設.溫室 || w.設.鐘塔 ? .72 + .28 * w.醒 : w.設.牆 === '書牆' ? .52 + .48 * w.醒 : w.醒; w.天光.intensity = .55 + a * 1.5; w.月.intensity = .35 + a * .8; w.束.opacity = .03 + a * .1; w.火.material.opacity = Math.min(1, a * 1.3) * (.85 + Math.sin(鐘 * 9) * .08); w.火.material.color.setRGB(3.2, 1.7, .6); w.天.material.uniforms.t.value = 鐘; w.天.position.set(玩.x, 0, 玩.z); u.尖光.intensity = 9 - a * 4;
  const 近 = [...w.燈位].sort((p, q) => Math.hypot(p[0] - 玩.x, p[2] - 玩.z) - Math.hypot(q[0] - 玩.x, q[2] - 玩.z)); w.點.forEach((l, i) => { const p = 近[i]; if (!p) return; l.position.set(p[0], p[1] + .6, p[2]); l.intensity = a * 34 * (1 + Math.sin(鐘 * 11 + i * 2) * .05); });
  { const k = 1 - 氣.態.暗 * .72; w.天光.intensity *= k; w.月.intensity *= k; w.點.forEach(l => l.intensity *= k); } 後.合.uniforms.gy.value = (1 - a) * .62; 後.合.uniforms.ex.value = 1.02 + a * .18; 閃值 = Math.max(0, 閃值 - dt * 1.9); 後.合.uniforms.fl.value = 閃值; 後.合.uniforms.fc.value.copy(閃色);
  /* 浮塵、引路光 */
  const P = w.塵.geometry.attributes.position; w.塵資.forEach((q, i) => P.setXYZ(i, 玩.x + ((q[0] - 玩.x + Math.sin(鐘 * .2 + q[3]) + 1e4 * 24 + 12) % 24) - 12, q[1] + Math.sin(鐘 * .3 + q[3]) * .4, 玩.z + ((q[2] - 玩.z + Math.cos(鐘 * .17 + q[3]) + 1e4 * 24 + 12) % 24) - 12)); P.needsUpdate = true;
  const Q = w.引.geometry.attributes.position; if (標 && 玩.可動) { 標.t -= dt; if (標.t <= 0) { 標.t = .4; 標.路 = 找路([Math.round(玩.x / 格), Math.round(玩.z / 格)], 標.p); } const 線 = [[玩.x, 玩.z], ...標.路.slice(1).map(p => 中(...p))], 全 = 線.slice(1).map((p, i) => Math.hypot(p[0] - 線[i][0], p[1] - 線[i][1])); for (let i = 0; i < 40; i++) { let d = ((i * .55 + 鐘 * 1.6) % 22) + 1.2, j = 0; while (j < 全.length && d > 全[j]) d -= 全[j++]; if (j >= 全.length) { Q.setXYZ(i, 0, -9, 0); continue; } const r = d / 全[j]; Q.setXYZ(i, 線[j][0] + (線[j + 1][0] - 線[j][0]) * r, .25 + Math.sin(i * 2 + 鐘 * 3) * .12, 線[j][1] + (線[j + 1][1] - 線[j][1]) * r); } w.引.visible = true; } else w.引.visible = false; Q.needsUpdate = true;
  /* 摺摺跟著走 */
  const b = w.狐, 角 = 玩.yaw, tx = 玩.x - Math.sin(角 - .55) * 2.7, tz = 玩.z - Math.cos(角 - .55) * 2.7, d = Math.hypot(tx - b.position.x, tz - b.position.z); if (w.狐位) { b.position.lerp(w.狐位, Math.min(1, dt * 5)); b.rotation.y = Math.atan2(玩.x - b.position.x, 玩.z - b.position.z); } else { if (d > .25 && 可站2(tx, tz)) { b.position.x += (tx - b.position.x) * Math.min(1, dt * 3); b.position.z += (tz - b.position.z) * Math.min(1, dt * 3); b.position.y = Math.abs(Math.sin(鐘 * 9)) * .16 * Math.min(1, d); } const g = d > 1 ? Math.atan2(tx - b.position.x, tz - b.position.z) : Math.atan2(玩.x - b.position.x, 玩.z - b.position.z); b.rotation.y += Math.atan2(Math.sin(g - b.rotation.y), Math.cos(g - b.rotation.y)) * Math.min(1, dt * 6); }
  w.轉.forEach(o => o.rotation.y += dt * .25);
  寫處流光(w); w.架動?.(鐘); w.頁動?.(鐘); w.飄動?.(鐘);
  for (const k of 'abcLMG') { const o = w.物[k]; if (o?.isObject3D) { if (o.isSprite) { o.position.y = 1.3 + Math.sin(鐘 * 2 + k.charCodeAt(0)) * .15; o.scale.setScalar(.7 + Math.sin(鐘 * 4) * .1); } else o.children[0].position.y = 1.4 + Math.sin(鐘 * 2) * .15; } }
  /* 敵人動作 */
  if (!w.鎖環) { w.鎖環 = new THREE.Mesh(new THREE.RingGeometry(.86, 1, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffd777, transparent: true, opacity: .8, blending: THREE.AdditiveBlending, depthWrite: false })); w.鎖環.userData.自建 = 1; w.g.add(w.鎖環); } { const E = 玩.鎖, 有敵 = !!E && !!w.敵們?.includes(E); w.鎖環.visible = 有敵; if (有敵) { w.鎖環.position.set(E.本[0], .06, E.本[1]); w.鎖環.scale.setScalar(Math.max(E.o.userData.尺.x, 1.4) * (.72 + Math.sin(鐘 * 4) * .04)); } }
  (w.敵們 || []).forEach(E => { if (E.大 === 1 && !E.撲) { const px = 玩.x - E.本[0], pz = 玩.z - E.本[1]; if (!玩.忙) { E.晃 += dt; E.本[0] = E.家[0] + Math.sin(E.晃 * .5) * .8; E.本[1] = E.家[1] + Math.sin(E.晃 * .37) * .6; } if (Math.hypot(px, pz) < 14) { const g = Math.atan2(px, pz) - E.g.rotation.y; E.g.rotation.y += Math.atan2(Math.sin(g), Math.cos(g)) * Math.min(1, dt * 3); } } E.t += dt; E.閃 = Math.max(0, E.閃 - dt * 2.2); E.抖 = Math.max(0, E.抖 - dt); E.推 *= 1 - Math.min(1, dt * 4); if (E.g.scale.x < .99 && E.g.position.y > .1) return; const ry = E.g.rotation.y, 進 = E.撲 - E.推; E.g.position.set(E.本[0] + Math.sin(ry) * 進 + 隨(-1, 1) * E.抖 * .16, 0, E.本[1] + Math.cos(ry) * 進 + 隨(-1, 1) * E.抖 * .16); const s = Math.sin(E.t * (E.飄 ? 2.2 : 1.7)); E.o.position.y = E.飄 + (E.飄 ? s * .16 : 0); E.o.scale.set(1 + s * .012, 1 - s * .02, 1 + s * .012); E.o.rotation.z = Math.sin(E.t * 1.1) * .03; E.o.rotation.x = Math.min(.25, E.撲 * .1) - E.推 * .15; if (!E.淨) E.材.forEach(m => { m.color.setScalar(1 + E.閃 * 3); }); });
  if (w.客) { w.客.t += dt; w.客.o.position.y = Math.sin(w.客.t * 1.4) * .015; }
  for (let i = 粒.length - 1; i >= 0; i--) { const q = 粒[i]; q.t += dt; const P2 = q.o.geometry.attributes.position; q.v.forEach((v, j) => { v.y -= q.重 * dt; v.multiplyScalar(1 - dt * 1.2); P2.setXYZ(j, P2.getX(j) + v.x * dt, Math.max(.03, P2.getY(j) + v.y * dt), P2.getZ(j) + v.z * dt); }); P2.needsUpdate = true; q.o.material.opacity = Math.max(0, 1 - q.t / q.命); if (q.t > q.命) { S.remove(q.o); q.o.geometry.dispose(); q.o.material.dispose(); 粒.splice(i, 1); } }
}
const 可站2 = (x, z) => 世.有(Math.round(x / 格), Math.round(z / 格));
export const 轉頭 = (dx, dy) => { if (!玩.可動 || 玩.轉) return; 玩.yaw -= dx; 玩.pitch = 夾(玩.pitch - dy, -.9, .9); if (標) 標.自 = false; };
/* 對話時請人物站到面前 */
export async function 請出(名) { 送客(); if (名 === '摺摺') { const p = 前方(2.1); 世.狐位 = V(p.x, .55, p.z); return; } if (!模型表[名]?.人) return; const o = await 放(名), p = 前方(2.6); o.position.set(p.x, 0, p.z); o.rotation.y = Math.atan2(玩.x - p.x, 玩.z - p.z); 世.g.add(o); 世.客 = { o, t: 0, 名 }; 爆點(V(p.x, 1, p.z), [0x8ffff0, 0xffffff], 40, 2, .8); }
export function 送客() { if (!世) return; 世.狐位 = null; if (世.客) { 世.g.remove(世.客.o); 世.客 = null; } }
export const 藏杖 = v => { cam.userData.藏 = v; };
export const 世界 = () => 世;
export const 時 = () => 鐘;
/* 小地圖：格子、目標、還沒做的地方 */
export const 地圖資 = () => 世?.好 ? { 名: 世.名, 圖: 世.圖, 行: 世.行, 列: 世.列, 在: 世.在, 架閉: 世.在.R && 世.擋.has(世.在.R[0].join()), x: 玩.x / 格, z: 玩.z / 格, yaw: 玩.yaw, 標: 標?.p || null, 有物: k => { const o = 世.物[k]; return !!o && (Array.isArray(o) || o.visible); } } : null;
export const 近碑 = () => 世?.好 ? ['w', 'v'].find(k => { const o = 世.物[k]; return o && o.userData.暈.visible && Math.hypot(o.position.x - 玩.x, o.position.z - 玩.z) < 5.6 && 看得到(o.position.x, o.position.z); }) : null;
export const 熄碑 = k => { const o = 世?.物[k]; if (o) o.userData.暈.visible = false; };
export const 近點 = k => { const o = 世?.物[k]; return !!o && o.visible && Math.hypot(o.position.x - 玩.x, o.position.z - 玩.z) < 2.3; };
export const 近物 = () => 世?.好 ? ['a', 'b', 'c'].find(k => { const o = 世.物[k]; return o?.visible && Math.hypot(o.position.x - 玩.x, o.position.z - 玩.z) < 3; }) : null;
export const 有目標 = () => !!標;
