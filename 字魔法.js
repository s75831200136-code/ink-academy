/* 每個字專屬的魔法或道具。欄位說明見 任務/字魔法房.md。
   演(台)：台 的內容見 畫面3D.js 的 施法（專屬魔法）。東西一律加進 台.fx，演完自動清掉；計時只用 台.動／台.停。
   每段演出：字先變化 → 出現東西或景象 → 打中（施法後 1.4 秒內）→ 收尾；全長 1.6～2.8 秒。
   iPad：每段新增繪製呼叫 ≤ 25（同形狀用 InstancedMesh、光點用一個 Points）、粒子 ≤ 600、畫布圖 ≤ 2 張且 ≤ 512。 */

/* ═══════════ 共用小工具 ═══════════ */
/* 共用貼圖：用 DataTexture 做，不占畫布圖額度 */
let 點圖 = null, 束圖 = null, 芒圖 = null, 霧圖 = null, 盾圖 = null, 暈圖 = null, 陣圖 = null, 帶圖 = null;
function 備圖(T) {
  if (點圖) return;
  const 做 = (w, h, f) => { const d = new Uint8Array(w * h * 4); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y * w + x) * 4; d[i] = d[i + 1] = d[i + 2] = 255; d[i + 3] = Math.round(255 * Math.max(0, Math.min(1, f(x / (w - 1), y / (h - 1))))); } const t = new T.DataTexture(d, w, h); t.magFilter = t.minFilter = T.LinearFilter; t.needsUpdate = true; return t; };
  點圖 = 做(64, 64, (u, v) => { const r = Math.hypot(u - .5, v - .5) * 2; return r >= 1 ? 0 : Math.pow(1 - r, 1.8) * .75 + Math.exp(-r * r * 40) * .5; });
  束圖 = 做(32, 128, (u, v) => Math.pow(1 - v, 1.2) * Math.pow(Math.sin(u * Math.PI), 1.5));   /* 下面亮、往上淡；左右兩邊淡 */
  /* 光芒：根部柔柔淡入、往外收尖淡出，左右是柔邊漸層（沒有方塊邊） */
  芒圖 = 做(64, 128, (u, v) => { const w = 1 - v * .8, x = Math.abs(u - .5) * 2 / w; if (x >= 1) return 0; const 入 = Math.min(1, v / .12); return Math.pow(1 - x * x, 2.2) * 入 * 入 * Math.pow(1 - v, 1.4); });
  霧圖 = 做(64, 64, (u, v) => { const r = Math.hypot(u - .5, v - .5) * 2; return r >= 1 ? 0 : Math.pow(1 - r * r, 2) * .8; });
  /* 護盾：邊緣一圈亮、中間很淡、有三角格紋（看得出是能量盾，不會蓋住後面） */
  盾圖 = 做(128, 128, (u, v) => { const x = (u - .5) * 2, y = (v - .5) * 2, r = Math.hypot(x, y); if (r > 1) return 0; const 邊 = Math.exp(-Math.pow((r - .93) / .05, 2)); let 線 = 0; for (const a of [0, 1.0472, 2.0944]) { const q = (x * Math.cos(a) + y * Math.sin(a)) * 4.5, f = Math.abs(q - Math.round(q)); 線 = Math.max(線, 1 - f / .09); } return Math.min(1, 邊 + .06 + Math.max(0, 線) * .2 * (.4 + r) + Math.pow(r, 6) * .25); });
  /* 法陣：三圈圓環＋刻度＋六芒星＋六個小圓（起手用） */
  陣圖 = 做(256, 256, (u, v) => { const x = (u - .5) * 2, y = (v - .5) * 2, r = Math.hypot(x, y); if (r > 1) return 0; const 線 = (d, w) => Math.max(0, 1 - Math.abs(d) / w); let a = Math.max(線(r - .94, .03), 線(r - .8, .018), 線(r - .46, .014)); const 角 = Math.atan2(y, x); if (r > .82 && r < .92) { const f = (角 / 6.2832 * 24 + 24) % 1; if (f < .14) a = Math.max(a, .8); } if (r < .81) for (const θ of [1.5708, 3.6652, 5.7596, 4.7124, 0.5236, 2.618]) a = Math.max(a, 線(x * Math.cos(θ) + y * Math.sin(θ) + .4, .014)); for (let i = 0; i < 6; i++) { const b = i / 6 * 6.2832 + .5236; a = Math.max(a, 線(Math.hypot(x - Math.cos(b) * .63, y - Math.sin(b) * .63) - .07, .014)); } return Math.min(1, a + .05); });
  /* 光帶：兩條頭亮尾淡的光弧（u 沿圓周、v 橫跨帶子） */
  帶圖 = 做(64, 16, (u, v) => Math.pow((u * 2) % 1, 2.5) * Math.pow(Math.sin(v * Math.PI), 1.5));
  /* 暖光框：畫面四周亮、中間透明（補心時像被抱住） */
  暈圖 = 做(64, 64, (u, v) => { const e = Math.hypot((u - .5) * 2, (v - .5) * 2); return Math.pow(Math.max(0, Math.min(1, (e - .68) / .62)), 1.6); });
}
const 級比 = t => .78 + t.級 * .18;                  /* 級 0～3 → .78～1.32，大小用 */
const 級數 = (t, a, b) => Math.round(a + b * t.級);  /* 數量用 */
const 上 = t => new t.THREE.Vector3(0, 1, 0);
const 平前 = t => new t.THREE.Vector3(t.前.x, 0, t.前.z).normalize();
const 朝鏡 = (t, o) => { o.quaternion.copy(t.cam.quaternion); return o; };
const 面向我 = (t, o) => { o.rotation.y = Math.atan2(t.cam.position.x - o.position.x, t.cam.position.z - o.position.z); return o; };
const 弧 = (t, a, b, k, h = 0) => a.clone().lerp(b, k).add(new t.THREE.Vector3(0, Math.sin(k * Math.PI) * h, 0));
const 敵大 = t => { const s = t.敵?.o?.userData?.尺; return s ? { 寬: Math.max(s.x, s.z), 高: s.y } : { 寬: 1.6, 高: 2.4 }; };
const 衝出 = k => 1 - Math.pow(1 - k, 3);
/* 放在「上面」的東西不要超出畫面頂端（橫向 iPad 最緊）：離鏡頭越近、能放的高度越低 */
const 限高 = (t, p, 邊 = .3) => { const d = Math.hypot(p.x - t.cam.position.x, p.z - t.cam.position.z); p.y = Math.min(p.y, t.cam.position.y + d * .34 - 邊); return p; };
const 彈 = k => { const n = 7.5625, d = 2.75; if (k < 1 / d) return n * k * k; if (k < 2 / d) return n * (k -= 1.5 / d) * k + .75; if (k < 2.5 / d) return n * (k -= 2.25 / d) * k + .9375; return n * (k -= 2.625 / d) * k + .984375; };
const 回彈 = k => 1 + 2.7 * Math.pow(k - 1, 3) + 1.7 * Math.pow(k - 1, 2);
function 淡(o, v) { v = Math.min(1, Math.max(0, v)); o.traverse(m => { const M = m.material; if (!M) return; for (const x of Array.isArray(M) ? M : [M]) { x.userData.原 ??= x.opacity; x.opacity = x.userData.原 * v; } }); }
const 加 = (t, o, p) => { if (p) o.position.copy(p); t.fx.add(o); return o; };
/* 材質 */
const 光材 = (t, 色, 選 = {}) => { const T = t.THREE, { 強 = 1, ...其他 } = 選; return new T.MeshBasicMaterial({ color: new T.Color(色).multiplyScalar(強), transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, fog: false, ...其他 }); };
const 實材 = (t, 色, 選 = {}) => { const T = t.THREE, { 發 = .25, 粗 = .45, 金 = .1, 發色, ...其他 } = 選; return new T.MeshStandardMaterial({ color: new T.Color(色), emissive: new T.Color(發色 || 色).multiplyScalar(發), roughness: 粗, metalness: 金, transparent: true, ...其他 }); };
const 圖材 = (t, 圖, 選 = {}) => { const T = t.THREE, { 強 = 1.3, 亮加 = false, ...其他 } = 選; return new T.MeshBasicMaterial({ map: 圖, color: new T.Color(1, 1, 1).multiplyScalar(強), transparent: true, depthWrite: false, side: T.DoubleSide, fog: false, blending: 亮加 ? T.AdditiveBlending : T.NormalBlending, ...其他 }); };
/* 一個 Points 管很多光點：放(i, x, y, z)、染(i, 顏色, 亮)、更() */
function 點群(t, n, 大 = .25, 圖) {
  const T = t.THREE, g = new T.BufferGeometry(), p = new Float32Array(n * 3).fill(-999), c = new Float32Array(n * 3).fill(1);
  g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('color', new T.BufferAttribute(c, 3));
  const o = new T.Points(g, new T.PointsMaterial({ size: 大, map: 圖 || 點圖, vertexColors: true, transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false }));
  o.frustumCulled = false; t.fx.add(o); o.n = n;
  o.放 = (i, x, y, z) => { if (x && x.isVector3) { p[i * 3] = x.x; p[i * 3 + 1] = x.y; p[i * 3 + 2] = x.z; } else { p[i * 3] = x; p[i * 3 + 1] = y; p[i * 3 + 2] = z; } };
  o.藏 = i => { p[i * 3 + 1] = -999; };
  o.染 = (i, col, k = 1) => { k = Math.max(0, k); const q = col.isColor ? col : new T.Color(col); c[i * 3] = q.r * k; c[i * 3 + 1] = q.g * k; c[i * 3 + 2] = q.b * k; };
  o.更 = () => { g.attributes.position.needsUpdate = true; g.attributes.color.needsUpdate = true; };
  return o;
}
/* 一群一樣的東西：一次繪製。擺(i, 位置, 轉(x,y,z) 或四元數, 大小 或 [x,y,z]) */
function 群(t, geo, mat, n) {
  const T = t.THREE, o = new T.InstancedMesh(geo, mat, n), D = new T.Object3D(); o.frustumCulled = false; t.fx.add(o);
  o.擺 = (i, p, r, s = 1) => { D.position.copy(p); if (r?.isQuaternion) D.quaternion.copy(r); else if (r) D.rotation.set(r[0] || 0, r[1] || 0, r[2] || 0); else D.rotation.set(0, 0, 0); if (Array.isArray(s)) D.scale.set(s[0], s[1], s[2]); else D.scale.setScalar(Math.max(1e-4, s)); D.updateMatrix(); o.setMatrixAt(i, D.matrix); };
  o.藏 = i => { D.position.set(0, -999, 0); D.scale.setScalar(1e-4); D.updateMatrix(); o.setMatrixAt(i, D.matrix); };
  o.更 = () => { o.instanceMatrix.needsUpdate = true; };
  for (let i = 0; i < n; i++) o.藏(i); o.更(); return o;
}
const 光球 = (t, 色, s, 強 = 1) => { const T = t.THREE, m = new T.Sprite(new T.SpriteMaterial({ map: 點圖, color: new T.Color(色).multiplyScalar(強), transparent: true, blending: T.AdditiveBlending, depthWrite: false, fog: false })); m.scale.setScalar(s); t.fx.add(m); return m; };
const 光環 = (t, r, w, 色, 強 = 1.6) => { const T = t.THREE, m = new T.Mesh(new T.RingGeometry(Math.max(.001, r - w / 2), r + w / 2, 64), 光材(t, 色, { 強 })); t.fx.add(m); return m; };
/* 光柱：底在原點、往上 h */
const 光柱 = (t, r, h, 色, 強 = 1.6, 頂 = r) => { const T = t.THREE, g = new T.CylinderGeometry(頂, r, h, 24, 1, true); g.translate(0, h / 2, 0); const m = new T.Mesh(g, 光材(t, 色, { 強, map: 束圖 })); t.fx.add(m); return m; };
/* 畫布貼片：寬 w、高 h 公尺，畫布 px×py（≤512） */
const 貼片 = (t, w, h, px, py, 畫, 選 = {}) => { const T = t.THREE, m = new T.Mesh(new T.PlaneGeometry(w, h), 圖材(t, t.畫布圖(px, py, 畫), 選)); t.fx.add(m); return m; };
/* 字的變化 */
const 字收 = (t, 秒 = .25, 到) => { const { 字, 起 } = t, s0 = 字.scale.x; return t.動(秒, k => { 字.scale.setScalar(Math.max(.001, s0 * (1 - k))); 字.material.opacity = 1 - k; if (到) 字.position.lerpVectors(起, 到, k); }); };
const 字脹 = (t, 秒 = .25, 倍 = 1.6) => { const { 字 } = t, s0 = 字.scale.x; return t.動(秒, k => { 字.scale.setScalar(s0 * (1 + (倍 - 1) * k)); 字.material.opacity = 1 - k; }); };
const 字飛 = (t, 到, 秒 = .3, 高 = 0) => { const { 字, 起 } = t, s0 = 字.scale.x; return t.動(秒, k => { 字.position.copy(弧(t, 起, 到, k, 高)); 字.scale.setScalar(s0 * (1 - k * .6)); 字.material.opacity = 1 - k * k; }, x => x * x); };
const 字抖 = (t, 秒 = .3, 幅 = .05) => { const { 字, 起, 右 } = t; return t.動(秒, (k, p) => { 字.position.copy(起).addScaledVector(右, Math.sin(p * 60) * 幅 * (1 - p)); }); };
/* 光點四散（不用 台.爆點 時的小型版） */
function 噴(t, P, 中, n, 色們, 速 = 3, 命 = .8, 重 = 2) {
  const T = t.THREE, v = [], 色 = 色們.map(c => new T.Color(c)); let 始 = 0;
  for (let i = 0; i < n; i++) { const d = new T.Vector3(t.隨(-1, 1), t.隨(-.3, 1.2), t.隨(-1, 1)).normalize().multiplyScalar(速 * t.隨(.35, 1)); v.push([中.clone(), d]); P.染(i, 色[i % 色.length], t.隨(1, 2.4)); P.放(i, 中); }
  P.更();
  return t.動(命, (_, p) => { const dt = (p - 始) * 命; 始 = p; v.forEach(([q, d], i) => { d.y -= 重 * dt; q.addScaledVector(d, dt); P.放(i, q); }); P.material.opacity = 1 - p * p; P.更(); }, x => x);
}
/* 表情符號貼圖：一張畫布排一列，片(i) 拿第 i 格做成一片（同一張貼圖，不多占畫布） */
const 表情字型 = '"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';
function 表情圖(t, 字們, 格 = 128) { const n = 字們.length, 圖 = t.畫布圖(格 * n, 格, (c) => { c.font = `${格 * .8}px ${表情字型}`; c.textAlign = 'center'; c.textBaseline = 'middle'; 字們.forEach((x, i) => c.fillText(x, 格 * (i + .5), 格 * .54)); }); return { 圖, n }; }
function 格片(t, 表, i, w, h, 選 = {}) { const T = t.THREE, g = new T.PlaneGeometry(w, h), uv = g.attributes.uv; for (let k = 0; k < uv.count; k++) uv.setX(k, (i + uv.getX(k)) / 表.n); const m = new T.Mesh(g, 圖材(t, 表.圖, { 強: 1.15, ...選 })); t.fx.add(m); return m; }
/* 沿著地面的方向：我（鏡頭腳下）→ 敵人腳下 */
const 地路 = t => { const 我 = t.cam.position.clone().setY(t.地 || 0), 向 = t.底.clone().sub(我), 長 = 向.length(); 向.normalize(); return { 我, 向, 長, 橫: new t.THREE.Vector3(-向.z, 0, 向.x) }; };
/* 地板高度：地板模型有厚度，往下打一條線量一次（每次施法一次，很便宜） */
const 量地 = t => {
  const T = t.THREE, 場 = t.fx.parent; if (!場) return 0;
  const 近 = t.底.clone().lerp(t.cam.position.clone().setY(0), .35), 線 = new T.Raycaster(近.setY(3), new T.Vector3(0, -1, 0), 0, 6);
  線.camera = t.cam;
  try { const 物 = 場.children.filter(o => o !== t.fx && o !== t.敵?.g && o.visible && !o.isSprite), 中 = 線.intersectObjects(物, true).find(h => !h.object.isSprite && !h.object.isPoints && h.point.y < 1.2 && h.point.y > -1); return 中 ? 中.point.y : 0; } catch { return 0; }
};
/* 邊光：模型邊緣亮一圈（改材質的 shader，不多一次繪製），在亮處也分得出形狀。只給 MeshStandardMaterial 用 */
function 邊光(材, 色, 強 = 1, 次 = 2.5) {
  const c = new 材.color.constructor(色).multiplyScalar(強), 次字 = 次.toFixed(2);
  材.onBeforeCompile = sh => { sh.uniforms.rimC = { value: c }; sh.fragmentShader = 'uniform vec3 rimC;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n\ttotalEmissiveRadiance += rimC * pow(1.0 - clamp(abs(dot(normalize(normal), normalize(vViewPosition))), 0.0, 1.0), ${次字});`); };
  材.customProgramCacheKey = () => 'rim' + 次字;
  return 材;
}
/* 碎片拖尾：跟在移動物後面的一串小碎片，越後面越小、越散。每幀呼叫 .跟(位置) */
function 尾跡(t, 色, n = 16, 大 = .1) {
  const T = t.THREE, o = 群(t, new T.TetrahedronGeometry(大), 邊光(實材(t, 色, { 發: .35, 粗: .5 }), '#ffffff', .6), n), 史 = [];
  o.跟 = (P, 亮 = 1) => { 史.unshift(P.clone()); if (史.length > n * 2) 史.pop(); for (let i = 0; i < n; i++) { const q = 史[i * 2]; if (!q) { o.藏(i); continue; } const f = 1 - i / n, 散 = (1 - f) * .18; o.擺(i, q.clone().add(new T.Vector3(Math.sin(i * 7.1) * 散, Math.cos(i * 3.7) * 散 - (1 - f) * .2, Math.sin(i * 5.3) * 散)), [i * 1.3 + 史.length * .25, i * .7, 0], f * 亮); } o.更(); };
  return o;
}
/* 漸層弧帶：揮擊的弧光。頭亮尾淡、上下邊柔化（用 1 張畫布） */
function 弧帶(t, r1, r2, 角, 色1, 色2) {
  const T = t.THREE, g = new T.RingGeometry(r1, r2, 48, 4, 0, 角), P = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i); uv.setXY(i, Math.min(1, ((Math.atan2(y, x) + 6.2832) % 6.2832) / 角), (Math.hypot(x, y) - r1) / (r2 - r1)); }
  const 圖 = t.畫布圖(256, 64, (c, w, h) => { const a = c.createLinearGradient(0, 0, w, 0); a.addColorStop(0, 'rgba(0,0,0,0)'); a.addColorStop(.6, 色1); a.addColorStop(1, 色2); c.fillStyle = a; c.fillRect(0, 0, w, h); const b = c.createLinearGradient(0, 0, 0, h); b.addColorStop(0, 'rgba(0,0,0,1)'); b.addColorStop(.45, 'rgba(0,0,0,0)'); b.addColorStop(.6, 'rgba(0,0,0,0)'); b.addColorStop(1, 'rgba(0,0,0,1)'); c.globalCompositeOperation = 'destination-out'; c.fillStyle = b; c.fillRect(0, 0, w, h); });
  const m = new T.Mesh(g, 圖材(t, 圖, { 強: 1.1, 亮加: true })); t.fx.add(m); return m;
}
/* 起手：施法一開始（0～0.4 秒）字旁邊就有一圈屬性顏色的光點旋進來，不用等主角登場 */
const 屬色 = { 火: '#ff7a2a', 水: '#4ac8ff', 冰: '#9fe4ff', 風: '#7affc8', 雷: '#c8a0ff', 土: '#e0a860', 木: '#8aff6a', 金: '#ffd34a', 光: '#fff0a0', 影: '#a070ff', 獸: '#ffb070', 聲: '#ff9ad0', 心: '#ff8ab0', 力: '#ff7a5a', 時: '#a0d8ff' };
function 起手(t, 屬, 形) {
  /* 施法 0 秒就出現：字後面展開一個旋轉的法陣，外面兩條光帶往內捲，中間一點光；0.55 秒內淡掉（不搶主角） */
  const T = t.THREE, 色 = new T.Color(屬色[屬] || '#ffffff'), 中 = t.起.clone(), 偏 = 形 === '升' ? -.35 : 形 === '落' ? .35 : 0, 材 = (c, 圖) => new T.MeshBasicMaterial({ map: 圖, color: c, transparent: true, blending: T.AdditiveBlending, depthWrite: false, fog: false, side: T.DoubleSide });
  const 帶g = new T.RingGeometry(.5, .66, 64, 1), P = 帶g.attributes.position, uv = 帶g.attributes.uv; for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i); uv.setXY(i, ((Math.atan2(y, x) + 6.2832) % 6.2832) / 6.2832, (Math.hypot(x, y) - .5) / .16); }
  const 陣 = 加(t, new T.Mesh(new T.CircleGeometry(.62, 48), 材(色.clone().multiplyScalar(1.05), 陣圖)), 中), 帶 = 加(t, new T.Mesh(帶g, 材(色.clone().lerp(new T.Color('#ffffff'), .35), 帶圖)), 中), 芯 = 光球(t, 色, .1, 1);
  陣.renderOrder = 帶.renderOrder = 5; 陣.scale.setScalar(.01); 帶.scale.setScalar(.01);
  t.動(.55, (k, p) => { const 開 = 衝出(Math.min(1, p / .28)), 收 = 1 - Math.max(0, p - .6) / .4;
    陣.position.copy(中).add(new T.Vector3(0, 偏 * (1 - 開), 0)); 朝鏡(t, 陣); 陣.rotateZ(p * 2.5); 陣.scale.setScalar(Math.max(.01, 開 * (1 + p * .15))); 陣.material.opacity = .85 * 收;
    帶.position.copy(陣.position); 朝鏡(t, 帶); 帶.rotateZ(-p * 9); 帶.scale.setScalar(Math.max(.01, 1.2 - p * .75)); 帶.material.opacity = Math.min(1, p * 10) * 收;
    芯.position.copy(中); 芯.scale.setScalar(.2 + Math.sin(p * 3.14) * .5); 芯.material.opacity = .7 * 收; }, x => x).then(() => { 陣.visible = 帶.visible = 芯.visible = false; });
}
/* Tripo 模型當主角：亮度 1.1（打中時不會被蓋白）、量好大小，先縮到看不見等出場。
   大＝想要的公尺數；依 'y'（高）、'x'（寬）、'max'（最長邊）。帶「中」的模型原點在中心，其他在底部 */
const 中模 = new Set(['獸_墨龍', '具_梨', '具_斧', '具_靴', '具_翅', '具_鍋', '具_狗', '具_貓', '具_袍', '具_飯', '具_鼓', '具_羽', '具_月', '具_茶', '具_雲', '具_拳', '具_瓜', '獸_馬', '獸_牛', '獸_虎', '獸_羊', '獸_兔', '獸_蛇', '獸_魚', '獸_猴', '獸_雞', '獸_豬', '獸_龍', '獸_鼠']);
async function 主角(t, 名, 大, 選 = {}) {
  const { 依 = 'y', ...其他 } = 選, o = await t.取模(名, { 亮: 1.1, 染: 0, ...其他 }), 尺 = o.userData.尺 || { x: 1, y: 1, z: 1 };
  o.userData.比 = 大 / Math.max(.01, 依 === 'x' ? 尺.x : 依 === 'max' ? Math.max(尺.x, 尺.y, 尺.z) : 尺.y); o.userData.中 = 中模.has(名); o.scale.setScalar(.001); t.有模 = true; return o;
}
/* 雙面＋透明的材質 three.js 會畫兩次（背面、正面各一次）；樹這類多棵的模型改成一次畫完，省一半繪製呼叫 */
const 一次畫 = o => { o.traverse(m => { if (m.isMesh) m.material.forceSinglePass = true; }); return o; };
const 定大 = (o, k = 1) => o.scale.setScalar(Math.max(.001, o.userData.比 * k));
const 半高 = o => (o.userData.尺?.y || 1) * o.scale.y / 2;
/* 放在地上：P 的 y 是地面高度；原點在中心的模型要再抬半個身高 */
const 貼地 = (o, P) => { o.position.copy(P); if (o.userData.中) o.position.y += 半高(o); return o; };
/* 所有材質的透明度夾在 0～1：負的透明度在「加亮混色」下會變成洋紅／青色破圖（象的地面光環就是這樣） */
const 夾透 = o => o.traverse(m => { const M = m.material; if (!M) return; for (const x of Array.isArray(M) ? M : [M]) if (x.opacity < 0 || x.opacity > 1) x.opacity = Math.min(1, Math.max(0, x.opacity)); });
/* 防過曝：打() 的震動與閃光打 0.38 折；我們自己開的燈一律減半（引擎命中時的燈不受影響） */
const 防曝 = t => {
  const 原打 = t.打, 原燈 = t.燈;
  /* 引擎命中會把燈開到 60×量 而且不會自己暗下來，敵人一直被照白 → 命中當下壓到 20、0.45 秒內再降到 4 */
  t.打 = (k = 1) => { 原打(Math.min(k, 1.3) * .38); /* 全部 108 字：命中閃光和震動打 0.38 折，主角不被閃光和爆點蓋白 */ if (原燈) { 原燈.intensity = Math.min(原燈.intensity, 20); t.動(.45, q => { 原燈.intensity = Math.min(原燈.intensity, 20 * (1 - q) + 4); }, x => x); } };
  if (原燈) t.燈 = new Proxy(原燈, { get: (o, k) => { const v = o[k]; return typeof v === 'function' ? v.bind(o) : v; }, set: (o, k, v) => { o[k] = k === 'intensity' ? v * .5 : v; return true; } });
};
/* 模：這一招用到的模型名單（預載清單）。直接從程式裡的 取模('…')／主角(t, '…')／獸(t, '…') 收集，不會漏列 */
/* ═══ 防禦／補心共用 ═══ */
/* 鏡頭正前方 d 公尺（往右 側、往上 高） */
const 我前 = (t, d = 1.7, 側 = 0, 高 = 0) => t.cam.position.clone().addScaledVector(t.前, d).addScaledVector(t.右, 側).add(new t.THREE.Vector3(0, 高, 0));
/* 鏡頭前方地面上的點 */
const 我地 = (t, d = 2.2, 側 = 0) => t.cam.position.clone().addScaledVector(平前(t), d).addScaledVector(t.右.clone().setY(0).normalize(), 側).setY(t.地 || 0);
/* 護盾：鏡頭前 d 公尺、面向我的發光圓盾。.開(k) 0～1 展開 */
function 護盾(t, 色, r = .62, d = 1.75, 高 = -.2, 強 = 1) { const T = t.THREE, m = 加(t, new T.Mesh(new T.CircleGeometry(1, 56), 光材(t, 色, { 強, map: 盾圖 })), 我前(t, d, 0, 高)); 朝鏡(t, m); m.scale.setScalar(.001); m.開 = k => m.scale.setScalar(Math.max(.001, r * k)); return m; }
/* 光波推一下：從 P 推向敵人的光圈，到了才 打()（力道輕），回傳到達時完成 */
async function 光波推(t, P, 色, 秒 = .3, 力 = .6) {
  const T = t.THREE, m = 加(t, new T.Mesh(new T.CircleGeometry(1, 48), 光材(t, 色, { 強: .5, map: 盾圖 })));
  m.position.copy(P); 朝鏡(t, m); m.scale.setScalar(.3);
  await t.動(秒, k => { m.position.lerpVectors(P, t.心, k); 朝鏡(t, m); m.scale.setScalar(.35 + k * 1.1); m.material.opacity = .5 + k * .3; }, x => x * x);
  t.打(力); 餘韻(t, t.心, 色, 1.2, false);
  t.動(.35, k => { m.scale.setScalar(1.45 + k * 1.3); m.material.opacity = .8 * (1 - k); }).then(() => { m.visible = false; });
}
/* 暖光框：貼在鏡頭前、剛好蓋滿畫面，四周泛暖光、中間透明 */
function 暖框(t, 色 = '#ff9a50', d = .5) { const T = t.THREE, h = 2 * d * Math.tan((t.cam.fov || 66) * Math.PI / 360), w = h * (t.cam.aspect || 1.5), m = 加(t, new T.Mesh(new T.PlaneGeometry(w * 1.02, h * 1.02), 光材(t, 色, { 強: .9, map: 暈圖, depthTest: false })), 我前(t, d)); 朝鏡(t, m); m.renderOrder = 999; m.material.opacity = 0; return m; }
/* 補心：光點和小東西從 P 飄向鏡頭（像被照顧）＋暖光框。回傳 跑(p, 源)，每幀呼叫，p 0～1 */
function 暖流(t, P, 選 = {}) {
  const T = t.THREE, V = t.V, { 色們 = ['#ffb070', '#ffe0a0', '#ff9ab0'], 表, 號 = [], n = 150, 框色 = '#ff9a50', 速 = 1.4, 大 = .26 } = 選, 點 = 點群(t, n, .11), 色 = 色們.map(c => new T.Color(c)), 框 = 暖框(t, 框色);
  const 終 = i => 我前(t, .95, Math.sin(i * 2.3) * .5, -.28 + Math.cos(i * 1.7) * .18), 片終 = j => 我前(t, 1.3, (j % 2 ? 1 : -1) * (.35 + (j % 3) * .12), -.15 + (j % 3) * .12), 種 = [];
  for (let i = 0; i < n; i++) 種.push([t.隨(0, 1), V(t.隨(-.5, .5), t.隨(-.3, .5), t.隨(-.5, .5))]);
  const 片 = 表 ? 號.map(i => { const o = 格片(t, 表, i, 大, 大); o.visible = false; return o; }) : [];
  return (p, 源 = P) => {
    const 收 = 1 - Math.max(0, p - .8) * 5;
    for (let i = 0; i < n; i++) { const [u, d] = 種[i], 生 = p * 速 - u; if (生 < 0) { 點.藏(i); continue; } const q = 生 % 1, X = 源.clone().add(d).lerp(終(i), q * q * (3 - 2 * q)); X.y += Math.sin(q * 3.14) * .25; 點.放(i, X); 點.染(i, 色[i % 色.length], Math.sin(q * 3.14) * 1.1 * 收); }
    點.更();
    片.forEach((o, j) => { const q = t.夾((p - .06 - j * .1) / .6, 0, 1); o.visible = q > 0 && q < 1; if (!o.visible) return; o.position.copy(源.clone().lerp(片終(j), q * q * (3 - 2 * q))).add(V(Math.sin(q * 9 + j) * .1, Math.sin(q * 3.14) * .3, 0)); 朝鏡(t, o); o.rotateZ(Math.sin(q * 6 + j) * .3); o.scale.setScalar(.7 + q * .6); 淡(o, Math.min(1, Math.sin(q * 3.14) * 2.2)); });
    框.material.opacity = .32 * Math.sin(t.夾(p, 0, 1) * 3.14);
  };
}
/* 餘韻：打中後留一下的光環、放射光帶、會轉的碎片（約 0.8 秒），不要只剩小圓點 */
function 餘韻(t, P, 色, 大 = 1, 有環 = true, 秒 = .8) {
  const T = t.THREE, V = t.V, c = new T.Color(色), 上向 = new T.Vector3(0, 1, 0).applyQuaternion(t.cam.quaternion);
  const 環 = 有環 ? 加(t, new T.Mesh(new T.RingGeometry(.92, 1, 64), 光材(t, c, { 強: .7 })), P) : null, 束 = 群(t, new T.PlaneGeometry(.12, 1), 光材(t, c.clone().lerp(new T.Color('#ffffff'), .4), { 強: .75, map: 束圖 }), 10), 碎 = 群(t, new T.TetrahedronGeometry(.09), 邊光(實材(t, c, { 發: .4, 粗: .4 }), '#ffffff', .8), 12);
  const 向們 = [], 飛 = []; for (let i = 0; i < 10; i++) 向們.push(i / 10 * 6.283 + t.隨(-.2, .2)); for (let i = 0; i < 12; i++) 飛.push([V(t.隨(-1, 1), t.隨(-.4, 1), t.隨(-1, 1)).normalize().multiplyScalar(t.隨(1.5, 3) * 大), t.隨(0, 6)]);
  return t.動(秒, (k, p) => {
    if (環) { 環.position.copy(P); 朝鏡(t, 環); 環.scale.setScalar(Math.max(.01, 大 * (.3 + 衝出(p) * 1.1))); 環.material.opacity = (1 - p) * .8; }
    for (let i = 0; i < 10; i++) { const a = 向們[i], d = t.右.clone().multiplyScalar(Math.cos(a)).addScaledVector(上向, Math.sin(a)), L = 大 * (.4 + 衝出(p) * 1.3), r0 = 大 * (.2 + p * .9); 束.擺(i, P.clone().addScaledVector(d, r0 + L / 2), t.cam.quaternion.clone().multiply(new T.Quaternion().setFromAxisAngle(V(0, 0, 1), a - Math.PI / 2)), [大 * (1 - p * .6), L, 1]); }
    束.更(); 束.material.opacity = 1 - p;
    飛.forEach(([v, r], i) => 碎.擺(i, P.clone().addScaledVector(v, 衝出(p) * .7).add(V(0, -p * p * .8, 0)), [r + p * 8, r * 2 + p * 6, 0], 大 * (1 - p * .5))); 碎.更(); 碎.material.opacity = 1 - p * p;
  }, x => x).then(() => { if (環) 環.visible = false; 束.visible = 碎.visible = false; });
}
const 用模 = 演 => [...new Set([...String(演).matchAll(/(?:取模|主角|獸)\(\s*(?:t,\s*)?'([^']+)'/g)].map(m => m[1]))];
const 魔 = (屬, 形, 招, 述, 演) => ({ 屬, 形, 招, 述, 模: 用模(演), 演: async t => {
  備圖(t.THREE); t.地 = 量地(t); 防曝(t);
  const 原動 = t.動; t.動 = (秒, f, 緩) => 原動(秒, (k, p) => { f(k, p); 夾透(t.fx); }, 緩);
  起手(t, 屬, 形); await 演(t);
} });

/* ═══════════ 第 1 課 ═══════════ */
const 第1課 = {
  /* 衣：星光披風在我面前展開成盾 */
  衣: 魔('光', '召', '星光法袍', '星光披風在我面前展開，變成護盾擋住', async t => {
    const { THREE: T, V, 動 } = t, 袍 = await 主角(t, '具_袍', 1.15), 位 = 我前(t, 1.9, 0, -.42), 盾 = 護盾(t, '#d8b8ff', .8, 2.05, -.25), 星 = 點群(t, 200, .1), 金 = new T.Color('#fff0a0'), 紫 = new T.Color('#c8a0ff');
    袍.position.copy(位); 面向我(t, 袍); const b = 袍.userData.比, y0 = 袍.rotation.y;
    const 繞 = (p, 亮) => { for (let j = 0; j < 星.n; j++) { const a = j / 星.n * 6.283 + p * 4, r = .82 + Math.sin(j * 5 + p * 9) * .05; 星.放(j, 盾.position.clone().addScaledVector(t.右, Math.cos(a) * r).add(V(0, Math.sin(a) * r, 0))); 星.染(j, j % 3 ? 金 : 紫, 亮); } 星.更(); };
    await Promise.all([字收(t, .25, 位), 動(.36, (k, p) => { const u = Math.max(.02, 衝出(k)); 袍.scale.set(b * u * (.4 + .6 * k), b * u, b * u); 袍.rotation.y = y0 + (1 - 衝出(k)) * 3; 盾.開(衝出(k)); 繞(p, k); })]);
    /* 披風往兩邊撐開，變成盾 */
    await 動(.22, (k, p) => { 袍.scale.set(b * (1 + k * .45), b, b); 繞(.4 + p, 1); });
    const 推 = 光波推(t, 盾.position, '#e8d0ff', .28, .6);
    await 動(.95, (k, p) => { 繞(.7 + p, 1 - Math.max(0, p - .6) * 2.5); 盾.material.opacity = 1 + Math.sin(p * 12) * .12; if (p > .55) { const f = 1 - (p - .55) / .45; 淡(袍, f); 盾.material.opacity = f; } }, x => x);
    await 推;
  }),

  /* 胖：胖胖氣球一屁股坐下去 */
  胖: 魔('力', '落', '胖胖屁股彈', '胖胖大氣球一屁股坐扁敵人', async t => {
    const { THREE: T, V, 動, 心, 底, 起, 色 } = t, s = 級比(t), R = .9 * s;
    const 球 = 加(t, new T.Mesh(new T.SphereGeometry(1, 32, 24), 實材(t, '#ff9ec0', { 發: .35, 粗: .2, 金: 0 })), 起);
    const 臉 = 貼片(t, 1.3, 1.3, 256, 256, (c, w, h) => { c.fillStyle = '#5a2030'; c.lineWidth = 12; c.strokeStyle = '#5a2030'; c.lineCap = 'round'; for (const x of [80, 176]) { c.beginPath(); c.arc(x, 110, 20, Math.PI * 1.1, Math.PI * 1.9); c.stroke(); } c.beginPath(); c.arc(128, 150, 34, .15 * Math.PI, .85 * Math.PI); c.stroke(); c.fillStyle = 'rgba(255,90,120,.55)'; for (const x of [52, 204]) { c.beginPath(); c.ellipse(x, 160, 24, 14, 0, 0, 7); c.fill(); } }, { 強: 1.1 });
    臉.removeFromParent(); 球.add(臉); 臉.position.z = 1.01;
    const 環 = 光環(t, 1, .25, 色, 2); 環.rotation.x = -Math.PI / 2; 環.renderOrder = 2; 環.visible = false; const 塵 = 點群(t, 140, .4, 霧圖);
    球.scale.setScalar(.01); 面向我(t, 球);
    await Promise.all([字脹(t, .3, 1.8), 動(.35, k => { 球.scale.set(R * .5 * k * (1 + Math.sin(k * 9) * .12), R * .5 * k * (1 - Math.sin(k * 9) * .1), R * .5 * k); })]);
    const 高點 = 限高(t, 心.clone().add(V(0, 2.4 * s, 0)), R * .6);
    await 動(.4, k => { 球.position.copy(弧(t, 起, 高點, k, .6)); 球.scale.setScalar(R * (.5 + k * .5)); 面向我(t, 球); });
    const 坐 = 底.clone(); 坐.y = t.地 + R * .55;
    await 動(.22, k => { 球.position.lerpVectors(高點, 坐, k); 球.scale.set(R * (1 - k * .12), R * (1 + k * .2), R * (1 - k * .12)); }, x => x * x);
    t.打(1.5); 環.visible = true; 環.position.set(底.x, t.地 + .05, 底.z);
    const 噴完 = 噴(t, 塵, 坐.clone().setY(t.地 + .2), 140, ['#ffd0e0', '#ffffff', '#ffb070'], 4 * s, .9, -.6);
    await 動(.25, k => { 球.scale.set(R * (.88 + k * .5), R * (1.2 - k * .65), R * (.88 + k * .5)); 環.scale.setScalar(.5 + k * 3 * s); });
    await 動(.55, (k, p) => { const u = 回彈(p); 球.scale.set(R * (1.38 - .38 * u), R * (.55 + .45 * u), R * (1.38 - .38 * u)); 球.position.y = 坐.y + Math.sin(p * 3.14) * 1.2; 環.scale.setScalar(3.5 * s + p * 2); 淡(環, 1 - p); 淡(球, 1 - Math.max(0, p - .6) * 2.5); });
    await 噴完;
  }),

  /* 針：金色光針縫來縫去 */
  針: 魔('光', '射', '光針縫縫', '金色光針飛過去，把敵人縫住', async t => {
    const { THREE: T, V, 動, 心, 起, 右, 敵 } = t, s = 級比(t), { 寬, 高 } = 敵大(t), n = 級數(t, 4, 2);
    const g = new T.ConeGeometry(.035, .9, 6); g.rotateX(Math.PI / 2);
    const 針 = 群(t, g, 實材(t, '#ffd34a', { 金: .9, 粗: .2, 發: .6 }), n), 線 = 點群(t, 240, .1);
    /* 縫的路線：在敵人身前身後 Z 字穿過去 */
    const 前後 = V(t.cam.position.x - 心.x, 0, t.cam.position.z - 心.z).normalize(), 橫 = 右.clone().setY(0).normalize(), 路 = u => { const q = u * n, i = Math.floor(q), f = q - i, x = (-.5 + u) * 寬 * 1.1 * s, y = (i % 2 ? .45 : -.45) * 高 * .8 * (f < .5 ? f * 2 : 2 - f * 2) + (i % 2 ? -.2 : .2) * 高 * .4; return 心.clone().addScaledVector(橫, x).add(V(0, y, 0)).addScaledVector(前後, Math.cos(f * Math.PI) * .45 * s); };
    const 金 = new T.Color('#ffd34a'), 白 = new T.Color('#ffffff');
    await Promise.all([字收(t, .25), 動(.25, k => { for (let i = 0; i < n; i++) { const a = (i / (n - 1 || 1) - .5) * 2.2; 針.擺(i, 起.clone().addScaledVector(右, a * .5 * k).add(V(0, Math.cos(a) * .3 * k, 0)), new T.Quaternion().setFromUnitVectors(V(0, 0, 1), t.前), s * k); } 針.更(); })]);
    const 頭 = []; for (let i = 0; i < n; i++) 頭.push(起.clone().addScaledVector(右, (i / (n - 1 || 1) - .5) * 1.1));
    let 打了 = false;
    await 動(.85, (k, p) => {
      for (let i = 0; i < n; i++) { const d = i / n * .45, u = t.夾((p - d) / .55, 0, 1), 目 = 路((i + u) / n * .999), 前一 = 路((i + Math.max(0, u - .05)) / n * .999), 位 = u < .35 ? 頭[i].clone().lerp(路(i / n), u / .35) : 目; const 向 = 位.clone().sub(u < .35 ? 頭[i] : 前一).normalize(); 針.擺(i, 位, new T.Quaternion().setFromUnitVectors(V(0, 0, 1), 向.lengthSq() ? 向 : t.前), s); }
      針.更(); const 長 = t.夾(p * 1.25, 0, 1);
      for (let j = 0; j < 線.n; j++) { const u = j / 線.n; if (u > 長) { 線.藏(j); continue; } 線.放(j, 路(u * .999)); 線.染(j, 金, .7); }
      線.更(); if (!打了 && p > .5) { 打了 = true; t.打(.6); }
    }, x => x);
    /* 拉緊：線往中間收，光針飛走（線保持金色、不要把敵人洗白） */
    await 動(.6, (k, p) => { for (let j = 0; j < 線.n; j++) { const q = 路(j / 線.n * .999).lerp(心, k * .35); 線.放(j, q); 線.染(j, 金, .7 * (1 - p) * (1 - p)); } 線.更(); 針.material.opacity = 1 - k; });
  }),

  /* 簡：竹簡排開，捲起來打出去 */
  簡: 魔('木', '射', '竹簡飛卷', '竹簡一片片排好，捲起來打出去', async t => {
    const { THREE: T, V, 動, 心, 起, 右 } = t, s = 級比(t), n = 級數(t, 9, 2);
    /* 每片竹子：竹節、墨字 */
    const 竹圖 = t.畫布圖(64, 256, (c, w, h) => { const g = c.createLinearGradient(0, 0, w, 0); g.addColorStop(0, '#a88a3a'); g.addColorStop(.5, '#f0dc98'); g.addColorStop(1, '#a88a3a'); c.fillStyle = g; c.fillRect(0, 0, w, h); c.fillStyle = '#7a5a20'; for (const y of [40, 216]) c.fillRect(0, y, w, 5); c.fillStyle = '#2a1a0a'; for (let y = 60; y < 200; y += 26) { c.fillRect(22, y, 20, 4); c.fillRect(30, y - 6, 4, 18); } c.strokeStyle = '#5a3a10'; c.lineWidth = 4; c.strokeRect(1, 1, w - 2, h - 2); });
    const 竹 = 群(t, new T.BoxGeometry(.13, 1.05, .025), new T.MeshStandardMaterial({ map: 竹圖, emissive: new T.Color('#fff0b0'), emissiveMap: 竹圖, emissiveIntensity: .55, roughness: .6, transparent: true }), n), 綠 = 點群(t, 120, .2);
    const 排 = (i, 開) => 起.clone().addScaledVector(右, (i - (n - 1) / 2) * .17 * s * 開).add(V(0, .05, 0));
    await Promise.all([字收(t, .3), 動(.45, (k, p) => { for (let i = 0; i < n; i++) { const 到 = t.夾(p * 1.6 - i / n * .6, 0, 1); 竹.擺(i, 排(i, 到), t.cam.quaternion, s * Math.min(1, 到 * 3)); } 竹.更(); })]);
    const 轉 = new T.Quaternion();
    await 動(.2, k => { for (let i = 0; i < n; i++) { 竹.擺(i, 排(i, 1 - k * .9), t.cam.quaternion, s); } 竹.更(); });
    const 色 = new T.Color('#b8ff70');
    await 動(.32, (k, p) => { const 中 = 起.clone().lerp(心, k); for (let i = 0; i < n; i++) { const a = i / n * 6.28 + p * 20; 轉.setFromEuler(new T.Euler(0, 0, p * 16)); 竹.擺(i, 中.clone().addScaledVector(右, Math.cos(a) * .12).add(V(0, Math.sin(a) * .12, 0)), t.cam.quaternion.clone().multiply(轉), s); } 竹.更(); for (let j = 0; j < 綠.n; j++) { const u = j / 綠.n; if (u > k) { 綠.藏(j); continue; } 綠.放(j, 起.clone().lerp(心, u).add(V(t.隨(-.1, .1), t.隨(-.1, .1), 0))); 綠.染(j, 色, 1.5 * u); } 綠.更(); }, x => x * x);
    t.打(1.2);
    const 飛 = []; for (let i = 0; i < n; i++) 飛.push([V(t.隨(-1, 1), t.隨(.2, 1.4), t.隨(-1, 1)).normalize().multiplyScalar(t.隨(2, 4)), t.隨(-9, 9)]);
    await 動(.8, (k, p) => { for (let i = 0; i < n; i++) { const [d, r] = 飛[i]; 竹.擺(i, 心.clone().addScaledVector(d, p).add(V(0, -p * p * 2, 0)), [r * p, r * p * .7, 0], s * (1 - p * .3)); } 竹.更(); 竹.material.opacity = 1 - p * p; 綠.material.opacity = 1 - p; });
  }),

  /* 單：只用一道光 */
  單: 魔('光', '射', '單光一擊', '只用一道光，單單一下就打中', async t => {
    const { THREE: T, V, 動, 心, 起, 燈 } = t, s = 級比(t);
    const 聚 = 點群(t, 200, .16), 星 = 光球(t, '#ffffff', .05, 2), 白 = new T.Color('#fff4c8'), 始 = [];
    for (let i = 0; i < 聚.n; i++) 始.push(起.clone().add(V(t.隨(-1, 1), t.隨(-1, 1), t.隨(-1, 1)).normalize().multiplyScalar(t.隨(1, 2.2))));
    星.position.copy(起);
    await Promise.all([字收(t, .45), 動(.5, (k, p) => { 始.forEach((q, i) => { 聚.放(i, q.clone().lerp(起, Math.min(1, k * (1 + i % 5 * .1)))); 聚.染(i, 白, 1.5 + k); }); 聚.更(); 星.scale.setScalar(.05 + k * .6 * s); })]);
    聚.visible = false;
    const 距 = 起.distanceTo(心), 光 = 加(t, new T.Mesh(new T.CylinderGeometry(1, 1, 1, 12, 1, true), 光材(t, '#fff0c0', { 強: 1.8 })), 起);
    光.quaternion.setFromUnitVectors(V(0, 1, 0), 心.clone().sub(起).normalize());
    const 環 = 光環(t, .5, .06, '#ffe8a0', 1.1); 環.position.copy(心); 朝鏡(t, 環); 環.visible = false;
    await 動(.1, k => { const L = 距 * k; 光.scale.set(.03 * s, L, .03 * s); 光.position.copy(起).lerp(心, k / 2); });
    t.打(1); 環.visible = true; 燈.intensity = 70 * s;
    await 動(.2, k => { 光.scale.set(.03 * s + .1 * s * Math.sin(k * 3.14), 距, .03 * s + .1 * s * Math.sin(k * 3.14)); 環.scale.setScalar(1 + k * 2 * s); 星.scale.setScalar(.6 * s * (1 + k)); });
    await 動(.6, k => { 光.scale.x = 光.scale.z = .03 * s * (1 - k) + .001; 淡(環, 1 - k); 環.scale.setScalar(1 + 2 * s + k); 星.material.opacity = 1 - k; 燈.intensity = 120 * s * (1 - k); });
  }),

  /* 聰：聰明燈泡一亮 */
  聰: 魔('心', '召', '靈光燈泡', '聰明燈泡一亮，想出好辦法', async t => {
    const { THREE: T, V, 動, 心, 起, 燈 } = t, s = 級比(t), { 高 } = 敵大(t);
    const 泡 = new T.Group(); 加(t, 泡, 起);
    const 玻 = new T.Mesh(new T.SphereGeometry(.42, 24, 18), 光材(t, '#fff3a0', { 強: 1, opacity: .55 })), 座 = new T.Mesh(new T.CylinderGeometry(.2, .16, .32, 16), 實材(t, '#b8c4d0', { 金: .9, 粗: .25, 發: .1 })), 芯 = 光球(t, '#ffd84a', .5, 2);
    座.position.y = -.5; 芯.removeFromParent(); 泡.add(玻, 座, 芯);
    const 芒 = 群(t, new T.PlaneGeometry(.08, 1), 光材(t, '#fff0a0', { 強: 2 }), 12), 暈 = 點群(t, 60, .3);
    泡.scale.setScalar(.01);
    await Promise.all([字收(t, .25), 動(.28, k => { 泡.scale.setScalar(.6 * s * 衝出(k)); 泡.rotation.z = Math.sin(k * 12) * .3 * (1 - k); })]);
    const 頂 = 限高(t, 心.clone().lerp(起, .2).add(V(0, 高 * .45 + .6 * s, 0)), .6 * s);
    await 動(.28, k => { 泡.position.copy(弧(t, 起, 頂, k, .5)); 泡.scale.setScalar(s * (.6 + .4 * k)); 泡.rotation.z = 0; });
    /* 叮！一亮 */
    燈.position.copy(頂); 燈.intensity = 80 * s;
    await 動(.25, (k, p) => { 芯.scale.setScalar(.5 + 1.4 * k); 玻.material.color.setRGB(1 + k * .7, 1 + k * .6, .6 + k * .3); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283, d = .7 + p * .9; const q = new T.Quaternion().setFromAxisAngle(t.前.clone().negate(), a); 芒.擺(i, 頂.clone().add(V(0, 0, 0)).addScaledVector(t.右, Math.sin(a) * d * s).add(V(0, Math.cos(a) * d * s, 0)), t.cam.quaternion.clone().multiply(new T.Quaternion().setFromAxisAngle(V(0, 0, 1), -a)), s * (.4 + p)); void q; } 芒.更(); });
    /* 咚：敲在頭上，頭暈轉圈圈 */
    const 頭 = 心.clone(); 頭.y += 高 * .4;
    await 動(.15, k => { 泡.position.lerpVectors(頂, 頭, k); }, x => x * x);
    t.打(1.1);
    const 黃 = new T.Color('#ffe870');
    await 動(.8, (k, p) => { 泡.position.copy(頭).add(V(0, Math.sin(p * 3.14) * .8, 0)); 泡.rotation.z = p * 2; 淡(泡, 1 - k); 芒.material.opacity = 1 - p * 2; for (let i = 0; i < 暈.n; i++) { const a = i / 暈.n * 6.283 + p * 9; 暈.放(i, 頭.x + Math.cos(a) * .8 * s, 頭.y + .3 + Math.sin(a * 3) * .05, 頭.z + Math.sin(a) * .8 * s); 暈.染(i, 黃, (i % 6 ? .6 : 2.6) * (1 - p)); } 暈.更(); 燈.intensity = 80 * s * (1 - k); });
  }),

  /* 明：日＋月 */
  明: 魔('光', '環', '日月同輝', '太陽和月亮合在一起，好亮！', async t => {
    const { THREE: T, V, 動, 心, 起, 右, 燈 } = t, s = 級比(t);
    /* 太陽：有明暗的球（亮面金黃、暗面橘紅），外面一圈柔光 */
    const 日 = new T.Group(), 日心 = new T.Mesh(new T.SphereGeometry(.38, 28, 20), new T.MeshStandardMaterial({ color: '#ffc040', emissive: new T.Color('#ff6a10'), emissiveIntensity: .55, roughness: .55, metalness: 0, transparent: true })), 日暈 = 光球(t, '#ff9a20', 1.5, 1.1); 日暈.removeFromParent(); 日.add(日心, 日暈); 加(t, 日);
    const 月 = await t.取模('具_月', { 置中: true, 亮: 1.6, 色: '#cfe4ff', 染: .3 }), 月暈 = 光球(t, '#9fd0ff', 1.2, 1);
    /* 合體光暈：中間透明，往外金→淡藍漸層，邊緣柔柔淡掉 */
    const 暈圖 = t.畫布圖(256, 256, (c, w, h) => { const g = c.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); g.addColorStop(0, 'rgba(255,250,230,0)'); g.addColorStop(.38, 'rgba(255,236,180,.15)'); g.addColorStop(.55, 'rgba(255,200,90,.85)'); g.addColorStop(.66, 'rgba(255,240,200,.7)'); g.addColorStop(.78, 'rgba(150,200,255,.45)'); g.addColorStop(1, 'rgba(120,170,255,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h); });
    const 芒 = 點群(t, 180, .24), 環 = 加(t, new T.Mesh(new T.PlaneGeometry(2.2, 2.2), 圖材(t, 暈圖, { 強: 1, 亮加: true }))); 環.visible = false;
    const 左 = 起.clone().addScaledVector(右, -.9), 右位 = 起.clone().addScaledVector(右, .9);
    日.position.copy(左); 月.position.copy(右位); 日.scale.setScalar(.01); 月.scale.setScalar(.01);
    await Promise.all([字收(t, .3), 動(.35, k => { 日.scale.setScalar(s * .7 * 衝出(k)); 月.scale.setScalar(s * .55 * 衝出(k)); 月暈.position.copy(月.position); 月暈.scale.setScalar(1.4 * s * k); })]);
    /* 繞著敵人轉，越來越近 */
    const 角0 = Math.atan2(t.cam.position.x - 心.x, t.cam.position.z - 心.z);
    await 動(.55, (k, p) => { const r = 2.2 * s * (1 - k) + .05, a = 角0 + p * 5; const A = 心.clone().add(V(Math.sin(a + 1.6) * r, .4 * (1 - k), Math.cos(a + 1.6) * r)), B = 心.clone().add(V(Math.sin(a - 1.6) * r, .4 * (1 - k), Math.cos(a - 1.6) * r)); 日.position.copy(p < .2 ? 左.lerp(A, p * 5) : A); 月.position.copy(p < .2 ? 右位.lerp(B, p * 5) : B); 月暈.position.copy(月.position); 月.rotation.y = a; }, x => x * x);
    t.打(.9); 燈.intensity = 60 * s; 環.visible = true; 環.position.copy(心).addScaledVector(t.前, -.8); 朝鏡(t, 環);
    const 金 = new T.Color('#fff1b0'), 藍 = new T.Color('#bfe0ff'), 向 = [];
    for (let i = 0; i < 芒.n; i++) { const a = i / 芒.n * 6.283; 向.push([a, t.隨(1.5, 4.5) * s]); }
    await 動(.9, (k, p) => { 日.scale.setScalar(s * .7 * (1 + k * .6)); 淡(日, 1 - k); 月.scale.setScalar(s * .55 * (1 - k)); 月暈.scale.setScalar(1.2 * s * (1 + k)); 月暈.material.opacity = 1 - k; 環.scale.setScalar((.8 + 衝出(p) * 1.4) * s); 朝鏡(t, 環); 環.rotateZ(p * 1.5); 淡(環, Math.min(1, (1 - p) * 1.6)); 向.forEach(([a, v], i) => { 芒.放(i, 心.clone().addScaledVector(t.右, Math.cos(a) * v * p).add(V(0, Math.sin(a) * v * p, 0))); 芒.染(i, i % 2 ? 金 : 藍, 1.3 * (1 - p)); }); 芒.更(); 燈.intensity = 60 * s * (1 - k); });
  }),

  /* 臣：一排小臣子站到我前面護衛，一起鞠躬 */
  臣: 魔('金', '召', '群臣鞠躬', '小臣子排成一排站在我前面護衛，一起鞠躬把敵人推開', async t => {
    const { THREE: T, V, 動 } = t, n = 級數(t, 4, .67), sc = 1.05;
    const 袍g = new T.CylinderGeometry(.12, .28, .72, 16); 袍g.translate(0, .36, 0); const 頭g = new T.SphereGeometry(.15, 16, 12); 頭g.translate(0, .86, 0);
    const 帽g = new T.CylinderGeometry(.13, .15, .15, 14); 帽g.translate(0, 1.01, -.01); const 翅g = new T.BoxGeometry(.52, .045, .03); 翅g.translate(0, 1.0, -.09); const 帶g = new T.CylinderGeometry(.2, .2, .05, 16); 帶g.translate(0, .5, 0);
    const 黑 = () => 邊光(實材(t, '#22222e', { 發: .1, 粗: .3 }), '#ffd870', .9);
    const 袍 = 群(t, 袍g, 邊光(實材(t, '#c82a38', { 發: .12, 粗: .5 }), '#ffd870', .6), n), 頭 = 群(t, 頭g, 實材(t, '#ffdcb0', { 發: .3 }), n), 帽 = 群(t, 帽g, 黑(), n), 翅 = 群(t, 翅g, 黑(), n), 帶 = 群(t, 帶g, 實材(t, '#ffd34a', { 金: .8, 發: .35 }), n), 件 = [袍, 頭, 帽, 翅, 帶];
    const 牆 = 加(t, new T.Mesh(new T.PlaneGeometry(2.8, 1.2), 光材(t, '#ffe08a', { 強: .7, map: 束圖 })), 我地(t, 2.3).add(V(0, .6, 0))), 光 = 點群(t, 120, .09), 金 = new T.Color('#ffe9a0'); 面向我(t, 牆); 牆.scale.y = .01;
    const 位 = i => 我地(t, 2.5, (i / Math.max(1, n - 1) - .5) * 2.2);
    const 擺 = (出, 躬) => { for (let i = 0; i < n; i++) { const o = 出(i), P = 位(i); P.y -= (1 - Math.min(1, o)) * 1.3; const 面 = Math.atan2(t.心.x - P.x, t.心.z - P.z), Q = new T.Quaternion().setFromAxisAngle(V(0, 1, 0), 面).multiply(new T.Quaternion().setFromAxisAngle(V(1, 0, 0), 躬 * .6)); 件.forEach(m => m.擺(i, P, Q, sc * Math.max(.3, o))); } 件.forEach(m => m.更()); };
    await Promise.all([字收(t, .25, 我前(t, 2, 0, -.5)), 動(.42, k => 擺(i => 回彈(t.夾(k * 1.5 - i * .1, 0, 1)), 0))]);
    /* 一起鞠躬，光牆升起 */
    await 動(.18, k => { 擺(() => 1, 衝出(k)); 牆.scale.y = 衝出(k); });
    const 推 = 光波推(t, 我前(t, 2.3, 0, -.6), '#ffe9a0', .3, .6);
    await 動(1, (k, p) => { 擺(() => 1, 1 - 衝出(Math.min(1, p * 3))); for (let j = 0; j < 光.n; j++) { const q = (j / 光.n + p) % 1; 光.放(j, 位(j % n).add(V(Math.sin(j * 3) * .3, .2 + q * 1.2, Math.cos(j * 5) * .2))); 光.染(j, 金, .8 * Math.sin(q * 3.14) * (1 - Math.max(0, p - .6) * 2.5)); } 光.更(); 牆.material.opacity = (.7 + Math.sin(p * 12) * .15) * (1 - Math.max(0, p - .6) * 2.5); if (p > .6) 件.forEach(m => { m.material.opacity = 1 - (p - .6) / .4; }); }, x => x);
    await 推;
  }),

  /* 敢：勇敢往前衝 */
  敢: 魔('火', '射', '勇氣衝鋒', '勇敢往前衝，大火球撞過去', async t => {
    const { THREE: T, V, 動, 心, 起, 燈 } = t, s = 級比(t) * .8;
    /* 火焰紋：深紅底、橘黃火舌一條條往上竄；貼在球上一直捲動，看起來在燒 */
    const 焰圖 = t.畫布圖(256, 128, (c, w, h) => { const g = c.createLinearGradient(0, h, 0, 0); g.addColorStop(0, '#5a0a04'); g.addColorStop(.45, '#c02a08'); g.addColorStop(1, '#ff7a14'); c.fillStyle = g; c.fillRect(0, 0, w, h); let r = 7; const 亂 = () => (r = (r * 9301 + 49297) % 233280) / 233280; for (let i = 0; i < 46; i++) { const x = 亂() * w, y = 亂() * h, rx = 6 + 亂() * 16, ry = 14 + 亂() * 30; for (const dx of [-w, 0, w]) { const q = c.createRadialGradient(x + dx, y, 0, x + dx, y, ry); q.addColorStop(0, 'rgba(255,248,200,.95)'); q.addColorStop(.35, 'rgba(255,200,60,.75)'); q.addColorStop(1, 'rgba(255,90,10,0)'); c.fillStyle = q; c.save(); c.translate(x + dx, y); c.scale(rx / ry, 1); c.translate(-(x + dx), -y); c.beginPath(); c.arc(x + dx, y, ry, 0, 7); c.fill(); c.restore(); } } });
    焰圖.wrapS = 焰圖.wrapT = T.RepeatWrapping; const 外圖 = 焰圖.clone(); 外圖.needsUpdate = true; 外圖.repeat.set(2, 1);
    const 盾 = new T.Group(); 加(t, 盾, 起);
    /* 內球有明暗（燈在前面打光，背面暗），外殼是加亮的火焰層，反方向轉 */
    const 面 = new T.Mesh(new T.SphereGeometry(.5, 32, 24), new T.MeshStandardMaterial({ map: 焰圖, emissiveMap: 焰圖, emissive: new T.Color('#ffffff'), emissiveIntensity: .75, roughness: .8, metalness: 0, transparent: true }));
    const 徽 = new T.Mesh(new T.SphereGeometry(.62, 32, 24), new T.MeshBasicMaterial({ map: 外圖, color: new T.Color('#ffb060'), transparent: true, opacity: .55, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide, fog: false }));
    const 核 = 光球(t, '#ff8a20', 2, .9); 核.removeFromParent(); 盾.add(面, 徽, 核);
    const 流 = p => { 焰圖.offset.set(p * .6, -p * 1.8); 外圖.offset.set(-p * .8, -p * 2.6); 面.rotation.y = p * 2; 徽.rotation.y = -p * 3; };
    const 火 = 點群(t, 260, .45, 霧圖), 線 = 群(t, new T.PlaneGeometry(.03, 1.6), 光材(t, '#ffe0a0', { 強: 1.8 }), 14);
    const 紅 = new T.Color('#ff5a1a'), 黃 = new T.Color('#ffd040'), 火點 = [];
    for (let i = 0; i < 火.n; i++) 火點.push([t.隨(0, 1), t.隨(0, 6.28), t.隨(.1, .5)]);
    盾.scale.setScalar(.01); 盾.quaternion.copy(t.cam.quaternion);
    await Promise.all([字脹(t, .25, 1.5), 動(.3, k => 盾.scale.setScalar(s * 衝出(k)))]);
    const 火燒 = p => { 火點.forEach(([u, a, r], i) => { const q = (u + p * 2) % 1; 火.放(i, 盾.position.clone().addScaledVector(t.前, -q * 1.6 * s).addScaledVector(t.右, Math.cos(a) * r * (1 + q)).add(V(0, Math.sin(a) * r * (1 + q) + q * .3, 0))); 火.染(i, q < .4 ? 黃 : 紅, 2.2 * (1 - q)); }); 火.更(); };
    /* 燈放在球的左上前方，球才有亮面和暗面 */
    const 打光 = () => 燈.position.copy(盾.position).addScaledVector(t.前, -1.2).addScaledVector(t.右, -.6).add(V(0, .8, 0));
    燈.intensity = 50; 打光();
    await 動(.25, (k, p) => { 盾.position.copy(起).addScaledVector(t.前, -.3 * k); 火燒(p * .3); 流(p * .3); 打光(); });
    await 動(.35, (k, p) => { 盾.position.copy(起).lerp(心, k); 火燒(.3 + p); 流(.3 + p); 打光(); for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283; 線.擺(i, 盾.position.clone().addScaledVector(t.右, Math.cos(a) * 1.1 * s).add(V(0, Math.sin(a) * .9 * s, 0)).addScaledVector(t.前, -1), t.cam.quaternion.clone().multiply(new T.Quaternion().setFromAxisAngle(V(1, 0, 0), Math.PI / 2)), [1, 1 + p, 1]); } 線.更(); }, x => x * x * x);
    t.打(1.1); 線.visible = false;
    const 爆完 = 噴(t, 火, 心, 火.n, ['#ff5a1a', '#ffd040', '#ff9a30'], 4.5 * s, .9, -1);
    await 動(.6, (k, p) => { 盾.scale.setScalar(s * (1 + k * .5)); 流(1.3 + p); 淡(盾, 1 - k); 燈.intensity = 50 * (1 - k); });
    await 爆完;
  }),

  /* 東：太陽從樹旁邊升起 */
  東: 魔('光', '升', '日出東方', '太陽從樹旁邊升起來（木＋日）', async t => {
    const { THREE: T, V, 動, 心, 底, 燈 } = t, s = 級比(t), { 寬, 高 } = 敵大(t), 後 = V(心.x - t.cam.position.x, 0, 心.z - t.cam.position.z).normalize(), 橫 = V(-後.z, 0, 後.x);
    const 樹 = await t.取模('效_樹', { 亮: 1.3, 色: '#9aff7a', 染: .1 }), 樹高 = 2.6 * s, 樹比 = 樹高 / (樹.userData.尺?.y || 1);
    const 樹位 = 底.clone().addScaledVector(後, .5).addScaledVector(橫, -(寬 * .5 + 1.1)).setY(t.地); 樹.position.copy(樹位); 樹.rotation.y = Math.atan2(t.cam.position.x - 樹位.x, t.cam.position.z - 樹位.z); 樹.scale.set(樹比, .01, 樹比);
    /* 有明暗的太陽球（不是一團白光）＋柔柔的光暈；放在樹和敵人中間、靠我這邊，不被樹冠擋住 */
    const 日材 = 邊光(new T.MeshStandardMaterial({ color: '#ffb030', emissive: new T.Color('#ff8a10'), emissiveIntensity: .85, roughness: .55, transparent: true }), '#fff0a0', 1.2), R = .42 * s;
    const 日 = 加(t, new T.Mesh(new T.SphereGeometry(R, 32, 24), 日材)), 暈 = 光球(t, '#ffa030', 2 * s, .7), 光 = 群(t, new T.PlaneGeometry(.3, 1), 光材(t, '#ffd070', { 強: .7, map: 束圖 }), 9);
    const 日X = 樹位.clone().addScaledVector(橫, .85 * s).addScaledVector(後, -.6), 日起 = 日X.clone().setY(t.地 + .5), 日頂 = 限高(t, 日X.clone().setY(t.地 + Math.min(樹高 * .85, 高 + .6)), R + .2);
    日.position.copy(日起); 日.scale.setScalar(.01); 暈.visible = false;
    await Promise.all([字收(t, .3, 日起.clone().setY(t.地 + 1.3)), 動(.35, k => { 樹.scale.set(樹比, 樹比 * Math.max(.01, 回彈(k)), 樹比); 日.scale.setScalar(Math.max(.01, 衝出(k))); })]);
    暈.visible = true;
    await 動(.5, (k, p) => { 日.position.lerpVectors(日起, 日頂, k); 日.rotation.y = p * 2; 暈.position.copy(日.position).addScaledVector(後, .1); 暈.scale.setScalar(2 * s * (.4 + k * .6)); 燈.position.copy(日.position).addScaledVector(後, -1.2).add(V(0, .8, 0)); 燈.intensity = 60 * k; }, x => 衝出(x));
    /* 陽光灑下來 */
    t.打(1.2);
    await 動(.8, (k, p) => { for (let i = 0; i < 9; i++) { const a = (i / 8 - .5) * 1.6, 長 = (2.5 + 高) * s * Math.min(1, p * 3), 方 = 心.clone().add(V(0, -.4, 0)).sub(日頂).normalize().applyAxisAngle(後, a * .5), 中 = 日頂.clone().addScaledVector(方, 長 / 2 + R); 光.擺(i, 中, new T.Quaternion().setFromUnitVectors(V(0, -1, 0), 方).multiply(new T.Quaternion().setFromAxisAngle(V(0, 1, 0), Math.atan2(後.x, 後.z))), [1.4 * s, 長, 1]); } 光.更(); 光.material.opacity = Math.sin(p * 3.14) * .8; 日.rotation.y = 1 + p; 淡(樹, 1 - Math.max(0, p - .5) * 2); 淡(日, 1 - Math.max(0, p - .6) * 2.5); 暈.material.opacity = .7 * (1 - Math.max(0, p - .6) * 2.5); 燈.intensity = 60 * (1 - p); });
  }),

  /* 西：大西瓜 */
  西: 魔('木', '落', '大西瓜炸彈', '大西瓜從天上掉下來，碰！', async t => {
    const { THREE: T, V, 動, 心, 底, 起 } = t, s = 級比(t);
    const 瓜 = await t.取模('具_瓜', { 置中: true, 亮: 1.5, 染: 0 }), 汁 = 點群(t, 260, .3), 籽 = 點群(t, 60, .14), 皮 = 群(t, new T.TetrahedronGeometry(.22), 實材(t, '#3aa040', { 發: .3 }), 10);
    const 環 = 光環(t, 1, .3, '#ff4060', 1.6); 環.rotation.x = -Math.PI / 2; 環.renderOrder = 2; 環.visible = false;
    瓜.position.copy(起); 瓜.scale.setScalar(.01);
    await Promise.all([字收(t, .3), 動(.3, k => { 瓜.scale.setScalar(.6 * 衝出(k)); 瓜.rotation.y = k * 3; })]);
    const 頂 = 心.clone().setY(心.y + 5);
    await 動(.3, k => { 瓜.position.copy(弧(t, 起, 頂, k, .5)); 瓜.scale.setScalar(.6 + k * .8 * s); }, x => x * x);
    const 地 = 底.clone().setY(.75 * s);
    await 動(.28, k => { 瓜.position.lerpVectors(頂, 地, k); 瓜.rotation.x = k * 4; }, x => x * x);
    t.打(1.5); 瓜.visible = false; 環.visible = true; 環.position.copy(底).setY(t.地 + .03);
    const a = 噴(t, 汁, 地, 汁.n, ['#ff3050', '#ff7080', '#ffd0d0'], 5.5 * s, 1, 4), b = 噴(t, 籽, 地, 籽.n, ['#201010'], 4.5 * s, 1, 5);
    const 飛 = []; for (let i = 0; i < 10; i++) 飛.push(V(t.隨(-1, 1), t.隨(.5, 1.5), t.隨(-1, 1)).multiplyScalar(3 * s));
    await 動(.9, (k, p) => { 飛.forEach((d, i) => 皮.擺(i, 地.clone().addScaledVector(d, p).add(V(0, -5 * p * p, 0)).setY(Math.max(.1, 地.y + d.y * p - 5 * p * p)), [p * 9 + i, p * 7, 0], s * (1 - p * .3))); 皮.更(); 皮.material.opacity = 1 - p * p; 環.scale.setScalar(1 + p * 4 * s); 淡(環, 1 - p); }, x => x);
    await Promise.all([a, b]);
  }),

  /* 直：拿尺畫一條直線 */
  直: 魔('雷', '落', '直尺雷劈', '大尺從天上插下，雷光直直劈下', async t => {
    const { THREE: T, V, 動, 心, 底, 燈 } = t, s = 級比(t), { 寬 } = 敵大(t), 頂 = 限高(t, 底.clone().setY(9), 0).y + .4, 尺高 = 頂 - .2;
    const 尺 = 貼片(t, .55 * s, 尺高, 64, 512, (c, w, h) => { const g = c.createLinearGradient(0, 0, w, 0); g.addColorStop(0, '#ffe9a8'); g.addColorStop(1, '#f0c860'); c.fillStyle = g; c.fillRect(0, 0, w, h); c.fillStyle = '#5a3a08'; for (let i = 0; i <= 60; i++) { const y = i * h / 60; c.fillRect(0, y - 1, i % 10 ? (i % 5 ? 14 : 24) : 38, 3); } c.font = 'bold 14px sans-serif'; for (let i = 1; i < 6; i++) c.fillText(String(i * 10), 40, i * h / 6 + 5); c.strokeStyle = '#8a6a20'; c.lineWidth = 4; c.strokeRect(2, 2, w - 4, h - 4); }, { 強: 1.35 });
    const 旁 = 底.clone().addScaledVector(t.右, -(寬 * .5 + .45)); 尺.position.copy(旁).setY(尺高 / 2 + 8); 面向我(t, 尺);
    const 光 = 加(t, new T.Mesh(new T.CylinderGeometry(1, 1, 1, 10, 1, true), 光材(t, '#e0d4ff', { 強: 3 }))), 外 = 加(t, new T.Mesh(new T.CylinderGeometry(1, 1, 1, 14, 1, true), 光材(t, '#8a6aff', { 強: 1.2, opacity: .5 })));
    const 電 = 點群(t, 200, .2), 環 = 光環(t, .6, .2, '#b89cff', 2.2), 紫 = new T.Color('#b89cff'), 白 = new T.Color('#ffffff');
    環.rotation.x = -Math.PI / 2; 環.renderOrder = 2; 環.position.copy(底).setY(t.地 + .03); 環.visible = 光.visible = 外.visible = false;
    /* 字往上飛，尺咚一聲插在敵人旁邊 */
    await Promise.all([字飛(t, 心.clone().setY(頂), .3), 動(.38, k => { 尺.position.y = 尺高 / 2 + 8 * (1 - k); }, x => x * x)]);
    const 線 = []; for (let j = 0; j < 電.n; j++) 線.push(j / 電.n);
    光.visible = 外.visible = true; 燈.intensity = 80 * s; 燈.position.copy(心);
    await 動(.14, k => { const y0 = 頂, y1 = 頂 - (頂 - .1) * k; 光.scale.set(.06 * s, y0 - y1, .06 * s); 光.position.copy(底).setY((y0 + y1) / 2); 外.scale.set(.25 * s, y0 - y1, .25 * s); 外.position.copy(光.position); 線.forEach((u, j) => { const y = 頂 - (頂 - .1) * u; if (u > k) return 電.藏(j); 電.放(j, 底.x + t.隨(-.15, .15), y, 底.z + t.隨(-.15, .15)); 電.染(j, j % 3 ? 紫 : 白, 2.4); }); 電.更(); }, x => x);
    t.打(1.5); 環.visible = true;
    await 動(.75, (k, p) => { const w = (.06 + Math.sin(p * 20) * .02 + Math.sin(p * 3.14) * .12) * s * (1 - k); 光.scale.x = 光.scale.z = w + .001; 外.scale.x = 外.scale.z = w * 3 + .001; 環.scale.setScalar(1 + p * 3 * s); 淡(環, 1 - p); 線.forEach((u, j) => { 電.放(j, 底.x + t.隨(-.5, .5) * p, 頂 - (頂 - .1) * u, 底.z + t.隨(-.5, .5) * p); }); 電.material.opacity = 1 - k; 電.更(); 淡(尺, 1 - Math.max(0, p - .4) * 1.7); 燈.intensity = 80 * s * (1 - k); });
  }),

  /* 棒：揮棒全壘打 */
  棒: 魔('力', '射', '全壘打', '揮棒打出棒球，全壘打！', async t => {
    const { THREE: T, V, 動, 心, 起, 右 } = t, s = 級比(t);
    const 輪廓 = [[0, 0], [.04, 0], [.045, .05], [.035, .1], [.035, .45], [.06, .7], [.075, .95], [.08, 1.05], [.06, 1.1], [0, 1.1]].map(([x, y]) => V(x * 1.4, y * 1.4, 0));
    const 棒 = new T.Mesh(new T.LatheGeometry(輪廓.map(v => new T.Vector2(v.x, v.y)), 16), 實材(t, '#d9a060', { 粗: .4, 發: .3 }));
    /* 把：跟著鏡頭轉；臂：揮棒的轉軸（手握的地方在右下） */
    const 把 = new T.Group(), 臂 = new T.Group(); 臂.add(棒); 把.add(臂); 加(t, 把, 起.clone().addScaledVector(右, .62).add(V(0, -.5, 0))); 把.quaternion.copy(t.cam.quaternion);
    const 球 = 加(t, new T.Mesh(new T.SphereGeometry(.16, 24, 16), new T.MeshStandardMaterial({ map: t.畫布圖(256, 128, (c, w, h) => { c.fillStyle = '#fbf8f0'; c.fillRect(0, 0, w, h); c.strokeStyle = '#e02030'; c.lineWidth = 5; for (const o of [0, 128]) { c.beginPath(); for (let x = 0; x <= 128; x += 4) c.lineTo(o + x, h / 2 + Math.sin(x / 128 * Math.PI * 2) * 34); c.stroke(); } }), emissive: new T.Color('#ffffff'), emissiveIntensity: .35, roughness: .5 })));
    const 尾 = 點群(t, 120, .26), 星 = 點群(t, 150, .34), 金 = new T.Color('#ffe06a');
    球.position.copy(起).add(V(0, .7, 0)); 把.scale.setScalar(.01);
    await Promise.all([字收(t, .25, 起.clone().add(V(0, .3, 0))), 動(.3, k => { 把.scale.setScalar(s * .9 * 衝出(k)); 臂.rotation.set(0, 0, -.3 - k * .3); 球.position.copy(起).add(V(0, .7 - k * .7, 0)); })]);
    /* 揮！球棒從右上掃到左邊 */
    await 動(.16, k => { 臂.rotation.set(0, k * .6, -.6 + k * 2.4); }, x => x * x);
    const 路 = []; let 打了 = false;
    await 動(.32, (k, p) => { 球.position.copy(弧(t, 起, 心, k, .4)); 球.rotation.x = p * 30; 路.push(球.position.clone()); for (let j = 0; j < 尾.n; j++) { const q = 路[Math.max(0, 路.length - 1 - Math.floor(j / 6))]; 尾.放(j, q.clone().add(V(t.隨(-.05, .05), t.隨(-.05, .05), 0))); 尾.染(j, 金, 2 * (1 - j / 尾.n)); } 尾.更(); 臂.rotation.z = 1.8 + p * .3; 淡(把, 1 - p); }, x => x);
    t.打(1.4); 打了 = true; 球.visible = false;
    /* 很棒：星星噴出來 */
    const a = 噴(t, 星, 心, 星.n, ['#ffe06a', '#ffffff', '#ffa040'], 4.5 * s, .9, .5);
    await 動(.6, k => { 尾.material.opacity = 1 - k; });
    await a; void 打了;
  }),

  /* 街：路燈一盞盞亮 */
  街: 魔('光', '波', '點亮街道', '路燈一盞盞亮起，照亮整條街', async t => {
    const { THREE: T, V, 動, 心, 底, 燈 } = t, s = 級比(t), 我 = t.cam.position.clone().setY(0), 長 = 我.distanceTo(底) + 1, 向 = 底.clone().sub(我).normalize(), 橫 = V(-向.z, 0, 向.x), n = 4;
    const 路 = 貼片(t, 2.2, 長, 64, 256, (c, w, h) => { c.fillStyle = '#4a4060'; c.fillRect(0, 0, w, h); c.fillStyle = '#5a5070'; for (let y = 0; y < h; y += 16) for (let x = (y / 16) % 2 * 8; x < w; x += 16) c.fillRect(x, y, 14, 14); c.fillStyle = '#ffe9a0'; for (let y = 8; y < h; y += 40) c.fillRect(w / 2 - 3, y, 6, 20); }, { 強: 1.1 });
    路.rotation.x = -Math.PI / 2; 路.renderOrder = 2; 路.rotation.z = Math.atan2(向.x, 向.z) + Math.PI; 路.position.copy(我.clone().addScaledVector(向, 長 / 2)).setY(t.地 + .02); 路.scale.set(1, .01, 1);
    const 燈們 = []; for (let i = 0; i < n; i++) { const o = await t.取模('路燈', { 亮: 1.3, 染: 0 }); const d = (i >> 1) / 2 + .3, 邊 = i % 2 ? 1 : -1; o.position.copy(我.clone().addScaledVector(向, 長 * d).addScaledVector(橫, 邊 * 1.6)); o.rotation.y = Math.atan2(向.x, 向.z) + (邊 > 0 ? -Math.PI / 2 : Math.PI / 2); o.scale.setScalar(.001); 燈們.push(o); }
    const 頭高 = 3.4, 亮點 = 點群(t, n, 1.8), 光錐 = 群(t, (() => { const g = new T.ConeGeometry(1, 3, 24, 1, true); g.translate(0, -1.5, 0); return g; })(), 光材(t, '#ffd890', { 強: .9, map: 束圖 }), n);
    const 波 = 點群(t, 200, .3), 金 = new T.Color('#ffe9a0');
    await Promise.all([字收(t, .25), 動(.3, k => { 路.scale.set(1, Math.max(.01, k), 1); })]);
    await 動(.42, (k, p) => { 燈們.forEach((o, i) => { const u = t.夾(p * 2.2 - (i >> 1) * .7, 0, 1); o.scale.setScalar(Math.max(.001, 回彈(u) * s * .85)); const 頭 = o.position.clone().setY(頭高 * s * .85 * 回彈(u)).addScaledVector(橫, (i % 2 ? -1 : 1) * .5); if (u > .7) { 亮點.放(i, 頭); 亮點.染(i, 金, 2.5); 光錐.擺(i, 頭, null, [.8 * s, 1.15 * s, .8 * s]); } else { 亮點.藏(i); 光錐.藏(i); } }); 亮點.更(); 光錐.更(); });
    /* 一道光沿著街道衝過去 */
    let 打了 = false;
    await 動(.45, (k, p) => { for (let j = 0; j < 波.n; j++) { const u = k - j / 波.n * .3; if (u < 0) { 波.藏(j); continue; } 波.放(j, 我.clone().addScaledVector(向, 長 * u * .95).addScaledVector(橫, t.隨(-1, 1)).setY(.15 + t.隨(0, .5))); 波.染(j, 金, 2.4); } 波.更(); if (!打了 && k > .6) { 打了 = true; t.打(1.2); 燈.intensity = 60 * s; 燈.position.copy(心); } }, x => x);
    if (!打了) t.打(1.2);
    await 動(.6, k => { 燈們.forEach(o => 淡(o, 1 - k)); 淡(路, 1 - k); 亮點.material.opacity = 1 - k; 光錐.material.opacity = 1 - k; 波.material.opacity = 1 - k; 燈.intensity = 60 * s * (1 - k); });
  }),

  /* 滿：大玻璃缸裝滿水 */
  滿: 魔('水', '升', '滿缸大水', '大玻璃缸裝滿水，嘩啦滿出來', async t => {
    const { THREE: T, V, 動, 心, 底 } = t, s = 級比(t), { 寬, 高 } = 敵大(t), r = 寬 * .6 + .4, H = 高 + .6;
    const 缸 = 加(t, new T.Mesh(new T.CylinderGeometry(r, r, H, 40, 1, true), 光材(t, '#bff0ff', { 強: .45 })), 底.clone().setY(t.地 + H / 2));
    const 邊 = 光環(t, r, .06, '#e0fbff', 2); 邊.rotation.x = -Math.PI / 2; 邊.renderOrder = 2; 邊.position.copy(底).setY(t.地 + H);
    const 水g = new T.CylinderGeometry(r * .97, r * .97, 1, 40); 水g.translate(0, .5, 0);
    const 水 = 加(t, new T.Mesh(水g, new T.MeshStandardMaterial({ color: '#2fa8ff', emissive: new T.Color('#1a70d0'), emissiveIntensity: .6, transparent: true, opacity: .62, roughness: .1, metalness: .2 })), 底.clone().setY(t.地 + .01));
    const 泡 = 點群(t, 80, .16), 溢 = 點群(t, 240, .3), 白 = new T.Color('#e8fbff'), 藍 = new T.Color('#6fd0ff');
    缸.scale.set(1, .01, 1); 水.scale.y = .01;
    await Promise.all([字收(t, .25, 心), 動(.3, k => { 缸.scale.set(1, Math.max(.01, 衝出(k)), 1); 缸.position.y = t.地 + H / 2 * 衝出(k); 邊.position.y = t.地 + H * 衝出(k); })]);
    const 泡點 = []; for (let i = 0; i < 泡.n; i++) 泡點.push([t.隨(0, 6.28), t.隨(0, r * .9), t.隨(0, 1)]);
    await 動(.55, (k, p) => { 水.scale.y = Math.max(.01, H * k); 泡點.forEach(([a, d, u], i) => { const y = ((u + p * 1.5) % 1) * H * k; 泡.放(i, 底.x + Math.cos(a) * d, t.地 + y, 底.z + Math.sin(a) * d); 泡.染(i, 白, 1.6); }); 泡.更(); }, x => x);
    t.打(1.3);
    /* 滿出來！ */
    const 流 = []; for (let i = 0; i < 溢.n; i++) { const a = t.隨(0, 6.28); 流.push([a, t.隨(1, 2.6), t.隨(0, .3), t.隨(.6, 1.5)]); }
    await 動(.9, (k, p) => { 流.forEach(([a, v, d, up], i) => { const q = t.夾(p - d, 0, 1), 外 = r + v * q * s, y = t.地 + H + up * q * 1.6 - 5 * q * q; 溢.放(i, 底.x + Math.cos(a) * 外, Math.max(t.地 + .05, y), 底.z + Math.sin(a) * 外); 溢.染(i, i % 3 ? 藍 : 白, 2 * (1 - q * .5)); }); 溢.更(); 水.position.y = t.地 + .01; 淡(水, 1 - Math.max(0, p - .4) * 1.6); 淡(缸, 1 - p); 淡(邊, 1 - p); 泡.material.opacity = 1 - p; 溢.material.opacity = 1 - Math.max(0, p - .6) * 2.5; });
  }),

  /* 眼：天空張開大眼睛 */
  眼: 魔('光', '射', '神光之眼', '天空張開大眼睛，射出光線', async t => {
    const { THREE: T, V, 動, 心, 起, 燈 } = t, s = 級比(t), { 高 } = 敵大(t);
    const 目 = 貼片(t, 2.4 * s, 1.2 * s, 512, 256, (c, w, h) => { c.save(); c.beginPath(); c.moveTo(20, h / 2); c.quadraticCurveTo(w / 2, -60, w - 20, h / 2); c.quadraticCurveTo(w / 2, h + 60, 20, h / 2); c.closePath(); c.fillStyle = '#fffaf0'; c.fill(); c.clip(); const g = c.createRadialGradient(w / 2, h / 2, 10, w / 2, h / 2, 95); g.addColorStop(0, '#102040'); g.addColorStop(.35, '#1a6ad0'); g.addColorStop(.7, '#3fe0ff'); g.addColorStop(1, '#0a3070'); c.fillStyle = g; c.beginPath(); c.arc(w / 2, h / 2, 95, 0, 7); c.fill(); c.fillStyle = '#081020'; c.beginPath(); c.arc(w / 2, h / 2, 36, 0, 7); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(w / 2 + 30, h / 2 - 32, 18, 0, 7); c.fill(); c.beginPath(); c.arc(w / 2 - 26, h / 2 + 26, 8, 0, 7); c.fill(); c.restore(); c.strokeStyle = '#ffd86a'; c.lineWidth = 10; c.beginPath(); c.moveTo(20, h / 2); c.quadraticCurveTo(w / 2, -60, w - 20, h / 2); c.stroke(); c.lineWidth = 6; for (let i = 0; i < 7; i++) { const x = 90 + i * 55, y = 38 + Math.abs(i - 3) * 14; c.beginPath(); c.moveTo(x, y); c.lineTo(x + (i - 3) * 6, y - 30); c.stroke(); } }, { 強: 1.5 });
    const 位 = 限高(t, 心.clone().lerp(起, .3).add(V(0, 高 * .5 + .4, 0)), .62 * s); 目.position.copy(位); 朝鏡(t, 目); 目.scale.set(1, .02, 1);
    const 暈 = 光球(t, '#80e0ff', 3.5 * s, 1.2); 暈.position.copy(位); 暈.material.opacity = 0;
    const 光 = 加(t, new T.Mesh(new T.CylinderGeometry(1, 1, 1, 16, 1, true), 光材(t, '#a8f0ff', { 強: 2.4 }))), 星 = 點群(t, 160, .24), 青 = new T.Color('#a8f0ff');
    const 向 = 心.clone().sub(位), 距 = 向.length(); 向.normalize(); 光.quaternion.setFromUnitVectors(V(0, 1, 0), 向); 光.visible = false;
    await Promise.all([字收(t, .3, 位), 動(.35, (k, p) => { 目.scale.set(1, Math.max(.02, p < .6 ? p / .6 : 1 - Math.sin((p - .6) / .4 * 3.14) * .9), 1); 暈.material.opacity = k; })]);
    await 動(.2, k => { 目.scale.set(1 + k * .1, 1, 1); 暈.scale.setScalar(3.5 * s * (1 + k * .4)); });
    光.visible = true; 燈.intensity = 90 * s; 燈.position.copy(心);
    await 動(.15, k => { 光.scale.set(.12 * s, 距 * k, .12 * s); 光.position.copy(位).addScaledVector(向, 距 * k / 2); });
    t.打(1.4);
    const a = 噴(t, 星, 心, 星.n, ['#a8f0ff', '#ffffff', '#ffe9a0'], 4 * s, .8, 1);
    await 動(.6, (k, p) => { const w = .12 * s * (1 + Math.sin(p * 9) * .3) * (1 - k); 光.scale.set(w + .001, 距, w + .001); 目.scale.set(1.1, Math.max(.02, 1 - k), 1); 暈.material.opacity = 1 - k; 燈.intensity = 90 * s * (1 - k); void 青; });
    await a;
  }),

  /* 哪：天哪！驚嘆號 */
  哪: 魔('聲', '落', '天哪驚嘆號', '「天哪！」大驚嘆號砸下來', async t => {
    const { THREE: T, V, 動, 心, 底, 起 } = t, s = 級比(t), n = 級數(t, 2, 1), { 高 } = 敵大(t);
    const 號圖 = t.畫布圖(128, 256, (c, w, h) => { c.fillStyle = '#ff4fa0'; c.strokeStyle = '#fff'; c.lineWidth = 10; c.beginPath(); c.moveTo(34, 20); c.lineTo(94, 20); c.lineTo(80, 170); c.lineTo(48, 170); c.closePath(); c.fill(); c.stroke(); c.beginPath(); c.arc(64, 214, 24, 0, 7); c.fill(); c.stroke(); });
    const 號 = 群(t, new T.PlaneGeometry(.7, 1.4), 圖材(t, 號圖, { 強: 1.6 }), n);
    const 泡 = 貼片(t, 2.2 * s, 1.1 * s, 256, 128, (c, w, h) => { c.fillStyle = '#fff'; c.strokeStyle = '#ff4fa0'; c.lineWidth = 8; c.beginPath(); c.ellipse(w / 2, h / 2 - 8, w / 2 - 10, h / 2 - 20, 0, 0, 7); c.fill(); c.stroke(); c.beginPath(); c.moveTo(w / 2 - 20, h - 30); c.lineTo(w / 2 - 34, h - 4); c.lineTo(w / 2 + 4, h - 32); c.fill(); c.fillStyle = '#d0206a'; c.font = 'bold 54px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('天哪！', w / 2, h / 2 - 6); }, { 強: 1.2 });
    const 線 = 群(t, new T.PlaneGeometry(.06, .6), 光材(t, '#ffd0ec', { 強: 2 }), 16);
    const 頭 = 限高(t, 心.clone().add(V(0, 高 * .5 + .7, 0)), .6 * s); 泡.position.copy(頭); 朝鏡(t, 泡); 泡.scale.setScalar(.01);
    await 字抖(t, .3, .08);
    await Promise.all([字收(t, .2), 動(.3, k => { 泡.scale.setScalar(回彈(k)); })]);
    /* 驚嘆號從天上砸下來，彈兩下 */
    const 位 = i => 心.clone().addScaledVector(t.右, (i - (n - 1) / 2) * 1.1 * s);
    let 打了 = false;
    await 動(.55, (k, p) => { for (let i = 0; i < n; i++) { const u = t.夾(p * 1.3 - i * .1, 0, 1), y = 心.y + 高 * .3 + (1 - 彈(u)) * 5; 號.擺(i, 位(i).setY(y), t.cam.quaternion, s * (1 + (u > .35 && u < .5 ? .2 : 0))); } 號.更(); if (!打了 && p > .3) { 打了 = true; t.打(1.2); } }, x => x);
    await 動(.6, (k, p) => { for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283, d = (1.2 + p * 1.6) * s; 線.擺(i, 頭.clone().add(V(0, -.6, 0)).addScaledVector(t.右, Math.cos(a) * d).add(V(0, Math.sin(a) * d * .8, 0)), t.cam.quaternion.clone().multiply(new T.Quaternion().setFromAxisAngle(V(0, 0, 1), a - Math.PI / 2)), s); } 線.更(); 線.material.opacity = 1 - p; 號.material.opacity = 1 - k; 淡(泡, 1 - k); 泡.scale.setScalar(1 + k * .3); void 底; void 起; });
  }),

  /* 思：思考泡泡冒到敵人旁邊，燈泡一亮 */
  思: 魔('心', '升', '思考泡泡', '頭上冒出思考泡泡，燈泡一亮，想到了！', async t => {
    const { THREE: T, V, 動, 心, 起 } = t, s = 級比(t), { 寬, 高 } = 敵大(t), 表 = 表情圖(t, ['💡', '💗'], 128);
    /* 泡泡：白色半透明、邊緣粉紅描邊光，中間看得到燈泡；放在敵人左上方，不蓋住敵人 */
    const 泡材 = 邊光(new T.MeshStandardMaterial({ color: '#ffffff', emissive: new T.Color('#ffe6f0'), emissiveIntensity: .3, roughness: .3, transparent: true, opacity: .42, depthWrite: false }), '#ff8ab8', 1.1, 2);
    const 泡們 = 群(t, new T.SphereGeometry(1, 28, 20), 泡材, 3), 燈泡 = 格片(t, 表, 0, .85 * s, .85 * s, { 強: 1.15 }), 亮 = 光球(t, '#fff2a0', .01, .9), 雨 = 點群(t, 180, .2), 粉 = new T.Color('#ff8fb0');
    const 終 = 限高(t, 心.clone().addScaledVector(t.右, -(寬 * .5 + .75)).add(V(0, 高 * .4 + .5, 0)), .8 * s), 點 = [起.clone().lerp(終, .35).add(V(0, -.15, 0)), 起.clone().lerp(終, .66), 終];
    燈泡.scale.setScalar(.01); 亮.position.copy(終).addScaledVector(t.前, -.3);
    await 字收(t, .25, 點[0]);
    await 動(.55, (k, p) => { for (let i = 0; i < 3; i++) { const u = 衝出(t.夾(p * 2 - i * .4, 0, 1)); 泡們.擺(i, 點[i], null, [.12, .24, .78][i] * s * Math.max(.01, u)); } 泡們.更(); 燈泡.position.copy(終).addScaledVector(t.前, -.35); 朝鏡(t, 燈泡); 燈泡.scale.setScalar(Math.max(.01, 回彈(t.夾(p * 2.5 - 1.3, 0, 1)))); });
    /* 叮！燈泡亮，愛心雨落在敵人身上 */
    t.打(1.1);
    const 落 = []; for (let i = 0; i < 雨.n; i++) 落.push([V(t.隨(-.7, .7), t.隨(-.2, .2), t.隨(-.5, .5)).multiplyScalar(s), t.隨(0, .35)]);
    await 動(.95, (k, p) => { 亮.scale.setScalar(1.6 * s * Math.sin(Math.min(1, p * 2) * 3.14)); 燈泡.scale.setScalar(1 + Math.sin(p * 20) * .05 * (1 - p)); 淡(燈泡, 1 - Math.max(0, p - .55) * 2.2); 落.forEach(([d, w], i) => { const q = t.夾((p - w) * 1.5, 0, 1); 雨.放(i, 終.clone().lerp(心.clone().add(V(0, 高 * .35, 0)), q).add(d.clone().multiplyScalar(.5 + q)).add(V(0, -q * 高 * .5, 0))); 雨.染(i, 粉, q > 0 && q < 1 ? 1.5 * (1 - q * .6) : 0); }); 雨.更(); 泡材.opacity = .42 * (1 - k); });
  }),
};

/* ═══════════ 第 2 課 ═══════════ */
const 第2課 = {
  /* 渴：清涼的甘霖落到我面前，水珠飄過來 */
  渴: 魔('水', '落', '甘霖解渴', '口渴了！清涼的甘霖落到我面前，水珠飄過來，好解渴', async t => {
    const { THREE: T, V, 動 } = t, 頂 = 我前(t, 2.3, 0, .85), 落 = 我前(t, 2.3, 0, -.4);
    const 形 = []; for (let i = 0; i <= 16; i++) { const a = i / 16; 形.push(new T.Vector2(Math.sin(a * Math.PI) * (a > .5 ? 1 : Math.pow(a * 2, .8) * .85) * .5, 1 - a * 1.35)); }
    const 滴 = 加(t, new T.Mesh(new T.LatheGeometry(形, 24), 邊光(new T.MeshStandardMaterial({ color: '#4fc8ff', emissive: new T.Color('#2080e0'), emissiveIntensity: .55, roughness: .05, metalness: .2, transparent: true, opacity: .85 }), '#e0fbff', 1)), 頂);
    const 花 = 點群(t, 120, .08), 波 = 群(t, new T.RingGeometry(.9, 1, 48), 光材(t, '#bff0ff', { 強: 1.1 }), 3), 藍 = new T.Color('#8fe0ff'), 白 = new T.Color('#f0fcff');
    const 表 = 表情圖(t, ['💧', '💗', '✨'], 96), 流 = 暖流(t, 落, { 表, 號: [0, 1, 0, 2], 色們: ['#9fe8ff', '#ffe0a0', '#ffffff'], 框色: '#ffc080' });
    滴.scale.setScalar(.01);
    await Promise.all([字收(t, .25, 頂), 動(.3, k => 滴.scale.setScalar(Math.max(.01, .45 * 衝出(k))))]);
    await 動(.28, k => { 滴.position.lerpVectors(頂, 落, k); 滴.scale.set(.45 * (1 - k * .2), .45 * (1 + k * .3), .45 * (1 - k * .2)); }, x => x * x);
    /* 啵！濺開成一圈一圈的水波 */
    滴.visible = false;
    const 推 = 光波推(t, 落, '#bff0ff', .3, .5), 全程 = 動(1.15, (k, p) => 流(p), x => x), 濺 = []; for (let i = 0; i < 花.n; i++) 濺.push(V(t.隨(-1, 1), t.隨(-.3, 1), t.隨(-1, 1)).normalize().multiplyScalar(t.隨(.4, 1.1)));
    await 動(.75, (k, p) => { 濺.forEach((d, i) => { 花.放(i, 落.clone().addScaledVector(d, p).add(V(0, -p * p * .6, 0))); 花.染(i, i % 3 ? 藍 : 白, 1.4 * (1 - p)); }); 花.更(); for (let j = 0; j < 3; j++) { const q = t.夾(p * 1.6 - j * .2, 0, 1); 波.擺(j, 落, t.cam.quaternion, .05 + q * .7); } 波.更(); 波.material.opacity = 1 - p; });
    await 推; await 全程;
  }),

  /* 烏：烏雲飄來，下雨打雷 */
  烏: 魔('影', '落', '烏雲雷雨', '烏雲飄過來，下大雨還打雷', async t => {
    const { THREE: T, V, 動, 心, 底, 燈 } = t, s = 級比(t), { 高 } = 敵大(t), n = 3, 雲們 = [];
    for (let i = 0; i < n; i++) 雲們.push(await t.取模('具_雲', { 置中: true, 色: '#2e2444', 染: .95, 亮: .55 }));
    const 雨 = 群(t, new T.PlaneGeometry(.025, .5), 光材(t, '#9fb8ff', { 強: 1.3 }), 90), 閃 = 群(t, new T.BoxGeometry(.06, 1, .06), 光材(t, '#e8e0ff', { 強: 3 }), 5);
    const 頂 = 限高(t, 心.clone().add(V(0, 高 * .5 + 1.2, 0)), .5);
    const 雲位 = i => 頂.clone().addScaledVector(t.右, (i - 1) * 1.3 * s).add(V(0, i === 1 ? .25 : 0, 0));
    雲們.forEach((o, i) => { o.position.copy(雲位(i)).addScaledVector(t.右, (i - 1) * 4); o.scale.setScalar(.01); });
    await Promise.all([字收(t, .3, 頂), 動(.45, k => 雲們.forEach((o, i) => { o.position.copy(雲位(i)).addScaledVector(t.右, (i - 1) * 4 * (1 - k)); o.scale.setScalar(s * .85 * 衝出(k)); 面向我(t, o); }))]);
    const 滴 = []; for (let i = 0; i < 90; i++) 滴.push([t.隨(-1.6, 1.6) * s, t.隨(-.8, .8), t.隨(0, 1)]);
    const 雨下 = p => { 滴.forEach(([x, z, u], i) => { const y = 頂.y - ((u + p * 3) % 1) * 頂.y; 雨.擺(i, 頂.clone().addScaledVector(t.右, x).add(V(0, 0, z)).setY(y), t.cam.quaternion, 1); }); 雨.更(); };
    await 動(.2, (k, p) => 雨下(p * .2));
    /* 轟！閃電劈下來 */
    const 折 = [頂.clone()]; for (let i = 1; i <= 5; i++) 折.push(頂.clone().lerp(心.clone().setY(心.y + 高 * .3), i / 5).add(V(t.隨(-.35, .35), 0, t.隨(-.2, .2))));
    for (let i = 0; i < 5; i++) { const a = 折[i], b = 折[i + 1], d = b.clone().sub(a); 閃.擺(i, a.clone().lerp(b, .5), new T.Quaternion().setFromUnitVectors(V(0, 1, 0), d.clone().normalize()), [s, d.length(), s]); } 閃.更();
    t.打(1.3); 燈.intensity = 90; 燈.position.copy(頂);
    await 動(.9, (k, p) => { 雨下(.2 + p); 閃.visible = p < .25 || (p > .35 && p < .45); 燈.intensity = 閃.visible ? 90 : 0; 雲們.forEach(o => 淡(o, 1 - Math.max(0, p - .5) * 2)); 雨.material.opacity = 1 - Math.max(0, p - .6) * 2.5; });
  }),

  /* 喝：大茶壺倒一杯熱茶給我 */
  喝: 魔('水', '射', '咕嚕大茶壺', '大茶壺倒一杯熱茶給我，咕嚕咕嚕，暖到心裡', async t => {
    const { THREE: T, V, 動 } = t, 杯位 = 我前(t, 1.45, .12, -.55), 壺 = await 主角(t, '具_茶', .5), 壺位 = 杯位.clone().addScaledVector(t.右, -.42).add(V(0, .42, 0));
    const 杯 = 加(t, new T.Mesh(new T.LatheGeometry([[0, 0], [.09, 0], [.1, .02], [.14, .19], [.15, .21]].map(([x, y]) => new T.Vector2(x, y)), 24), 邊光(實材(t, '#f6f0e6', { 發: .25, 粗: .3, side: T.DoubleSide }), '#ffd8a0', .8)), 杯位), 茶面 = 加(t, new T.Mesh(new T.CircleGeometry(.13, 24), 實材(t, '#c8842a', { 發: .5 })), 杯位.clone().add(V(0, .02, 0)));
    茶面.rotation.x = -Math.PI / 2; 茶面.scale.setScalar(.6);
    const 水 = 點群(t, 110, .045), 茶色 = new T.Color('#ffc060'), 表 = 表情圖(t, ['🍵', '💗', '✨'], 96), 流 = 暖流(t, 杯位, { 表, 號: [1, 0, 2, 1], 色們: ['#ffd08a', '#fff0c0', '#ffb070'], n: 140 });
    壺.position.copy(壺位); 面向我(t, 壺); 杯.scale.setScalar(.01);
    const 全程 = 動(1.75, (k, p) => 流(Math.max(0, p * 1.15 - .15), 杯位.clone().add(V(0, .25, 0))), x => x);
    await Promise.all([字收(t, .25, 杯位), 動(.35, k => { 定大(壺, 回彈(k)); 杯.scale.setScalar(Math.max(.01, 回彈(k))); 面向我(t, 壺); })]);
    const 口 = () => 壺.position.clone().addScaledVector(t.右, .26).add(V(0, .02, 0));
    let 推;
    await 動(.6, (k, p) => { 面向我(t, 壺); 壺.rotateZ(-Math.min(1, p * 3) * .8); const o = 口(), 倒 = p > .2 ? 1 : 0; for (let j = 0; j < 水.n; j++) { const q = (j / 水.n + p * 3) % 1, P = o.clone().lerp(杯位.clone().add(V(0, .2, 0)), q); P.y += Math.sin(q * 3.14) * .05; 水.放(j, P); 水.染(j, 茶色, 倒 * 1.1); } 水.更(); 茶面.position.y = 杯位.y + .02 + Math.min(1, p * 1.5) * .16; 茶面.scale.setScalar(.6 + Math.min(1, p * 1.5) * .45); if (!推 && p > .5) 推 = 光波推(t, 杯位.clone().add(V(0, .3, 0)), '#ffe0a0', .3, .5); });
    await 動(.6, (k, p) => { 面向我(t, 壺); 壺.rotateZ(-.8 * (1 - k)); 水.material.opacity = 1 - k; if (p > .4) { const f = 1 - (p - .4) / .6; 淡(壺, f); 淡(杯, f); 淡(茶面, f); } });
    await 推; await 全程;
  }),

  /* 瓶：魔法水瓶噴出水龍 */
  瓶: 魔('水', '召', '水瓶水龍', '魔法水瓶打開，噴出水龍捲', async t => {
    const { THREE: T, V, 動, 心, 起 } = t, s = 級比(t);
    const 瓶 = await t.取模('大墨瓶', { 置中: true, 亮: 1.4, 色: '#7fd0ff', 染: .25 }), 塞 = 加(t, new T.Mesh(new T.CylinderGeometry(.09, .07, .16, 12), 實材(t, '#c08040', { 發: .3 })));
    const 龍 = 點群(t, 320, .26), 泡 = 點群(t, 50, .2), 藍 = new T.Color('#4fc0ff'), 青 = new T.Color('#a8ffff');
    const 位 = 起.clone().addScaledVector(t.右, -.45).add(V(0, -.35, 0)); 瓶.position.copy(位); 瓶.scale.setScalar(.01); 面向我(t, 瓶);
    await Promise.all([字收(t, .25, 位), 動(.3, k => { 瓶.scale.setScalar(.35 * s * 回彈(k)); })]);
    const 口 = 位.clone().add(V(0, .55 * s, 0)); 塞.position.copy(口);
    await 動(.2, k => { 塞.position.copy(口).add(V(0, k * 1.2, 0)).addScaledVector(t.右, -k * .4); 塞.rotation.z = k * 6; 瓶.rotation.z = Math.sin(k * 20) * .05; });
    /* 水龍捲：螺旋著飛向敵人 */
    const 轉 = []; for (let i = 0; i < 龍.n; i++) 轉.push([i / 龍.n, t.隨(0, 6.28)]);
    let 打了 = false;
    await 動(.9, (k, p) => { const 頭 = Math.min(1, p * 1.85); 轉.forEach(([u, a], i) => { const q = u * 頭; if (q > 頭) return; const P = 弧(t, 口, 心, q, .8), r = (.08 + q * .4) * s * (1 - Math.max(0, p - .7) * 2); P.addScaledVector(t.右, Math.cos(a + q * 18 - p * 10) * r).add(V(0, Math.sin(a + q * 18 - p * 10) * r, 0)); 龍.放(i, P); 龍.染(i, i % 3 ? 藍 : 青, 2 * (1 - p * .5)); }); 龍.更(); for (let j = 0; j < 泡.n; j++) { 泡.放(j, 口.x + t.隨(-.15, .15), 口.y + ((j / 泡.n + p) % 1) * .6, 口.z); 泡.染(j, 青, 1.5); } 泡.更(); if (!打了 && 頭 >= 1) { 打了 = true; t.打(1.2); } 淡(瓶, 1 - Math.max(0, p - .7) * 3.3); 淡(塞, 1 - p); 龍.material.opacity = 1 - Math.max(0, p - .75) * 4; });
  }),

  /* 法：地上畫出魔法陣 */
  法: 魔('光', '環', '光之法陣', '地上畫出魔法陣，光柱衝上天', async t => {
    const { THREE: T, V, 動, 心, 底, 燈, 色 } = t, s = 級比(t), { 寬, 高 } = 敵大(t), R = (寬 * .6 + 1.1) * s;
    const 陣 = 貼片(t, R * 2, R * 2, 512, 512, (c, w, h) => { c.translate(w / 2, h / 2); c.strokeStyle = '#fff0b8'; c.fillStyle = '#fff0b8'; c.shadowColor = '#ffd870'; c.shadowBlur = 12; c.lineWidth = 6; for (const r of [240, 222, 150, 132]) { c.beginPath(); c.arc(0, 0, r, 0, 7); c.stroke(); } c.lineWidth = 4; c.beginPath(); for (let i = 0; i <= 6; i++) { const a = i * 4 * Math.PI / 6 - Math.PI / 2; c.lineTo(Math.cos(a) * 222, Math.sin(a) * 222); } c.stroke(); c.beginPath(); for (let i = 0; i <= 6; i++) { const a = (i * 4 + 2) * Math.PI / 6 - Math.PI / 2; c.lineTo(Math.cos(a) * 222, Math.sin(a) * 222); } c.stroke(); c.font = 'bold 26px serif'; c.textAlign = 'center'; const 文 = '水火木金土風雷光心力時聲影冰獸法'; for (let i = 0; i < 16; i++) { c.save(); c.rotate(i / 16 * 6.283); c.fillText(文[i], 0, -188); c.restore(); } c.beginPath(); c.arc(0, 0, 40, 0, 7); c.fill(); }, { 強: 1.05, 亮加: true });
    陣.rotation.x = -Math.PI / 2; 陣.renderOrder = 2; 陣.position.copy(底).setY(t.地 + .03); 陣.scale.setScalar(.01);
    const 環們 = 群(t, new T.RingGeometry(.92, 1, 64), 光材(t, '#ffe9a0', { 強: 1.2 }), 3), 柱 = 光柱(t, R * .55, 高 + 3, 色, .9); 柱.position.copy(底); 柱.scale.set(1, .01, 1);
    const 星 = 點群(t, 160, .22), 金 = new T.Color('#fff0b0');
    await Promise.all([字收(t, .3, 底.clone().setY(.3)), 動(.45, (k, p) => { 陣.scale.setScalar(衝出(k)); 陣.rotation.z = p * 2; })]);
    await 動(.3, (k, p) => { 陣.rotation.z = 2 + p * 1.5; for (let i = 0; i < 3; i++) 環們.擺(i, 底.clone().setY(.1 + k * (i + 1) * 高 * .35), [-Math.PI / 2, 0, 0], R * (.9 - i * .15)); 環們.更(); });
    t.打(1.3); 燈.intensity = 40 * s; 燈.position.copy(心);
    const 升 = []; for (let i = 0; i < 星.n; i++) 升.push([t.隨(0, 6.28), t.隨(0, R * .6), t.隨(0, 1)]);
    await 動(.85, (k, p) => { 柱.scale.set(1 - k * .6, Math.min(1, p * 4), 1 - k * .6); 淡(柱, 1 - Math.max(0, p - .5) * 2); 陣.rotation.z = 3.5 + p * 3; 淡(陣, 1 - Math.max(0, p - .4) * 1.6); for (let i = 0; i < 3; i++) 環們.擺(i, 底.clone().setY(.1 + (高 * .35 * (i + 1) + p * 2)), [-Math.PI / 2, 0, 0], R * (.9 - i * .15) * (1 - p * .5)); 環們.更(); 環們.material.opacity = 1 - p; 升.forEach(([a, r, u], i) => { 星.放(i, 底.x + Math.cos(a + p * 3) * r, ((u + p) % 1) * (高 + 2.5), 底.z + Math.sin(a + p * 3) * r); 星.染(i, 金, 2 * (1 - p)); }); 星.更(); 燈.intensity = 80 * s * (1 - k); });
  }),

  /* 森：樹一圈長出來 */
  森: 魔('木', '升', '森林牢籠', '三個木變森林，大樹圍成一圈', async t => {
    const { THREE: T, V, 動, 心, 底 } = t, s = 級比(t), { 寬 } = 敵大(t), n = 級數(t, 8, 2), R = 寬 * .6 + 1;
    /* 樹用現成模型 效_樹（不再用塑膠感的圓柱＋車床樹冠） */
    const 樹們 = []; for (let i = 0; i < n; i++) { const o = 一次畫(await 主角(t, '效_樹', 1, { 亮: 1 })); 加(t, o); 樹們.push(o); }
    const 葉 = 點群(t, 220, .24), 綠 = new T.Color('#9aff70'), 黃 = new T.Color('#e6ff9a');
    const 擺樹 = (i, P, 高k) => { const o = 樹們[i]; o.position.copy(P).setY(t.地); o.rotation.set(0, i * 1.3, 0); const b = o.userData.比 * 1.35 * 大(i); o.scale.set(Math.max(.001, b * Math.min(1, 高k * 1.3)), Math.max(.001, b * 高k), Math.max(.001, b * Math.min(1, 高k * 1.3))); };
    const 位 = i => { const 背 = Math.atan2(底.z - t.cam.position.z, 底.x - t.cam.position.x), a = 背 + (i / Math.max(1, n - 1) - .5) * 3.9; return 底.clone().add(V(Math.cos(a) * R, 0, Math.sin(a) * R)); }, 大 = i => s * (1.1 + (i % 3) * .2);
    await 字收(t, .25, 底.clone().setY(.5));
    let 打了 = false; const 旋 = []; for (let j = 0; j < 葉.n; j++) 旋.push([t.隨(0, 6.28), t.隨(.3, R + .5), t.隨(0, 2.6)]);
    await 動(.6, (k, p) => { for (let i = 0; i < n; i++) { const u = 回彈(t.夾(p * 1.8 - i / n * .6, 0, 1)); 擺樹(i, 位(i), u); } 旋.forEach(([a, r, y], j) => { 葉.放(j, 底.x + Math.cos(a + p * 4) * r, y * p, 底.z + Math.sin(a + p * 4) * r); 葉.染(j, j % 2 ? 綠 : 黃, 1.6 * p); }); 葉.更(); if (!打了 && p > .7) { 打了 = true; t.打(1.2); } });
    await 動(.75, (k, p) => { 旋.forEach(([a, r, y], j) => { 葉.放(j, 底.x + Math.cos(a + 4 + p * 6) * r * (1 - p * .6), y + p * 1.5, 底.z + Math.sin(a + 4 + p * 6) * r * (1 - p * .6)); }); 葉.更(); 葉.material.opacity = 1 - p; for (let i = 0; i < n; i++) { const u = 1 - 衝出(t.夾(p * 1.6 - .5, 0, 1)); 擺樹(i, 位(i), u); } });
  }),

  /* 林：一整片森林從地上長出來（尖尖的松樹＋圓圓的大樹），樹葉旋風捲過去 */
  林: 魔('木', '波', '森林長高', '一大片樹林從地上長出來，樹葉旋風捲過去', async t => {
    const { THREE: T, V, 動, 心, 底 } = t, s = 級比(t), { 寬, 高 } = 敵大(t), { 向, 橫 } = 地路(t), 地y = t.地;
    /* 樹的位置：在敵人兩邊和後面排成半圈，全部在畫面裡 */
    const 樹們 = [[-1, 1.2, 1], [1, 1.2, 1], [-.5, 2.2, 0], [.5, 2.3, 0], [-1.7, 2.4, 1], [1.7, 2.5, 0], [0, 3.2, 1]].map(([x, z, 類], i) => [底.clone().addScaledVector(橫, x * (寬 * .5 + 1.1)).addScaledVector(向, z).setY(地y), 類, (1 + (i % 3) * .15) * (高 * .5 + 1.4) * s, i * .06]);
    /* 樹用現成模型 效_樹：每棵長出來時先細高再回彈，搖的時候整棵以根部為軸擺動 */
    const 樹 = []; for (let i = 0; i < 樹們.length; i++) { const o = 一次畫(await 主角(t, '效_樹', 1, { 亮: 1 })); 加(t, o); 樹.push(o); }
    const 長樹 = (k, 搖 = 0) => 樹們.forEach(([P, 類, h, d], i) => { const o = 樹[i], u = Math.max(.01, 回彈(t.夾((k - d) / .6, 0, 1))), b = o.userData.比 * h * (類 ? .66 : .56); o.position.copy(P); o.quaternion.setFromAxisAngle(向, 搖 ? Math.sin(搖 + i) * .08 : 0).multiply(new T.Quaternion().setFromAxisAngle(V(0, 1, 0), i * 1.7)); o.scale.set(Math.max(.001, b * Math.min(1, u * 1.3)), Math.max(.001, b * u), Math.max(.001, b * Math.min(1, u * 1.3))); });
    const 葉 = 點群(t, 160, .3), 綠 = new T.Color('#7ae050'), 黃 = new T.Color('#e8f070');
    /* 1. 樹一棵棵從地上冒出來（0.2 秒就看得到） */
    await Promise.all([字收(t, .25, 底.clone().setY(1)), 動(.5, k => 長樹(k))]);
    /* 2. 整片樹林搖起來，樹葉捲成旋風打過去 */
    let 打了 = false;
    await 動(.9, (k, p) => { 長樹(1, p * 14); for (let j = 0; j < 葉.n; j++) { const q = t.夾(p * 1.6 - j / 葉.n * .6, 0, 1), a = j * 2.4 + q * 9, r = (寬 * .4 + .4 + (1 - q) * 1.6) * s; 葉.放(j, 心.x + Math.cos(a) * r, 地y + .2 + q * 高 * 1.1 + (j % 4) * .1, 心.z + Math.sin(a) * r); 葉.染(j, j % 2 ? 綠 : 黃, q > 0 && q < 1 ? .85 : 0); } 葉.更(); if (!打了 && p > .3) { 打了 = true; t.打(1.2); } }, x => x);
    /* 3. 樹林縮回地下 */
    await 動(.4, k => { 長樹(1 - k); 葉.material.opacity = 1 - k; });
  }),

  /* 物：動物大遊行 */
  物: 魔('獸', '波', '動物大遊行', '動物們排隊衝過去撞一下', async t => {
    const { THREE: T, V, 動, 心, 底 } = t, s = 級比(t), { 我, 向, 長, 橫 } = 地路(t), 表 = 表情圖(t, ['🐰', '🐶', '🐱', '🐘', '🐼', '🦊'], 84), n = 6;
    const 隻 = []; for (let i = 0; i < n; i++) 隻.push(格片(t, 表, i, .9 * s, .9 * s, { 強: 1.2 }));
    const 塵 = 點群(t, 150, .35, 霧圖), 米 = new T.Color('#fff0d0');
    const 起點 = i => 我.clone().addScaledVector(向, 長 * .25).addScaledVector(橫, (i % 2 ? 1 : -1) * (1.2 + (i >> 1) * .7) * s);
    await 字收(t, .25);
    let 打了 = false;
    await 動(.85, (k, p) => { 隻.forEach((o, i) => { const u = t.夾(p * 1.6 - i * .1, 0, 1), P = 起點(i).lerp(底.clone().addScaledVector(橫, (i % 2 ? 1 : -1) * .3), 衝出(u)); P.y = t.地 + .45 * s + Math.abs(Math.sin(u * 14)) * .4 * (1 - u * .5); o.position.copy(P); 朝鏡(t, o); o.scale.setScalar(Math.min(1, u * 6) * (i === 3 ? 1.5 : 1)); o.visible = u > 0; }); for (let j = 0; j < 塵.n; j++) { const o = 隻[j % n]; 塵.放(j, o.position.x + t.隨(-.3, .3), .15 + t.隨(0, .2), o.position.z + t.隨(-.3, .3)); 塵.染(j, 米, .5); } 塵.更(); if (!打了 && p > .55) { 打了 = true; t.打(1.2); } }, x => x);
    await 動(.6, (k, p) => 隻.forEach((o, i) => { o.position.y += .04; o.rotation.z = (i % 2 ? 1 : -1) * p * 3; 淡(o, 1 - k); 塵.material.opacity = 1 - k; }));
  }),

  /* 旅：飛行船去旅行 */
  旅: 魔('風', '召', '飛船旅行', '飛行船去旅行，丟下行李箱', async t => {
    const { THREE: T, V, 動, 心, 底 } = t, s = 級比(t), { 高 } = 敵大(t), n = 級數(t, 3, 1);
    const 船 = await t.取模('飛行船', { 置中: true, 亮: 1.35, 染: 0 }), 箱 = 群(t, new T.BoxGeometry(.5, .38, .2), 實材(t, '#ff9a3a', { 發: .35 }), n), 帶 = 群(t, new T.BoxGeometry(.52, .06, .22), 實材(t, '#7a3a10', { 發: .2 }), n);
    const 雲 = 點群(t, 160, .5, 霧圖), 白 = new T.Color('#ffffff'), 高度 = 限高(t, 心.clone().add(V(0, 高 * .5 + 1.2, 0)), .8).y, 橫 = t.右.clone().setY(0).normalize();
    const 路 = k => 心.clone().setY(高度).addScaledVector(橫, 5 * (1 - 2 * k)); 船.position.copy(路(0)); 船.scale.setScalar(.42 * s); 船.rotation.y = Math.atan2(-橫.x, -橫.z) + Math.PI / 2;
    await 字收(t, .25, 路(0));
    const 丟 = [];
    let 打了 = false;
    await 動(1, (k, p) => { 船.position.copy(路(p)).add(V(0, Math.sin(p * 9) * .1, 0)); for (let j = 0; j < 雲.n; j++) { const q = j / 雲.n; if (q > p) { 雲.藏(j); continue; } 雲.放(j, 路(q).add(V(t.隨(-.3, .3), t.隨(-.4, .1), t.隨(-.3, .3))).addScaledVector(橫, .9 * s)); 雲.染(j, 白, .5 * (1 - (p - q))); } 雲.更(); for (let i = 0; i < n; i++) { const t0 = .28 + i * .1; if (p > t0 && !丟[i]) 丟[i] = 船.position.clone().add(V(0, -.5, 0)); if (!丟[i]) { 箱.藏(i); 帶.藏(i); continue; } const q = (p - t0) * 2.4, P = 丟[i].clone().lerp(心.clone().addScaledVector(橫, (i - (n - 1) / 2) * .5), Math.min(1, q)); P.y = Math.max(心.y - .4, 丟[i].y - q * q * 6); 箱.擺(i, P, [q * 3, q * 2, 0], s); 帶.擺(i, P, [q * 3, q * 2, 0], s); } 箱.更(); 帶.更(); if (!打了 && p > .55) { 打了 = true; t.打(1.2); } }, x => x);
    await 動(.45, k => { 淡(船, 1 - k); 箱.material.opacity = 帶.material.opacity = 1 - k; 雲.material.opacity = 1 - k; });
  }),

  /* 行：一步一步走過去 */
  行: 魔('風', '波', '大步前行', '一步一步走過去，大腳踩下', async t => {
    const { THREE: T, V, 動, 底 } = t, s = 級比(t), { 我, 向, 長, 橫 } = 地路(t), n = 6;
    const 腳圖 = t.畫布圖(128, 192, (c, w, h) => { c.fillStyle = '#c8fff0'; c.shadowColor = '#7dffc4'; c.shadowBlur = 16; c.beginPath(); c.ellipse(64, 120, 38, 56, 0, 0, 7); c.fill(); for (const [x, y, r] of [[30, 48, 12], [50, 36, 13], [72, 34, 13], [92, 42, 11], [106, 58, 9]]) { c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); } });
    const 印 = 群(t, new T.PlaneGeometry(.45, .68), 圖材(t, 腳圖, { 強: 1.1, 亮加: true }), n + 1); 印.renderOrder = 2; const 風 = 點群(t, 120, .22), 綠 = new T.Color('#9affd0');
    const 角 = Math.atan2(向.x, 向.z), 位 = i => 我.clone().addScaledVector(向, 長 * (.2 + i / n * .68)).addScaledVector(橫, i % 2 ? .3 : -.3).setY(t.地 + .03);
    await 字收(t, .25);
    await 動(.45, (k, p) => { for (let i = 0; i < n; i++) { const u = t.夾(p * 1.3 - i / n, 0, 1) * 4; 印.擺(i, 位(i), [-Math.PI / 2, 0, 角 + Math.PI], s * Math.min(1, u) * (1 + Math.max(0, 1 - u) * .5)); } 印.更(); }, x => x);
    /* 大腳從天上踩下來 */
    const 大腳高 = 限高(t, 底.clone().setY(5), .5).y;
    await 動(.25, k => { 印.擺(n, 底.clone().setY(t.地 + (大腳高 - t.地) * (1 - k) + .06), [-Math.PI / 2 + (1 - k) * .8, 0, 角 + Math.PI], 2.6 * s); 印.更(); }, x => x * x);
    t.打(1.4);
    const a = 噴(t, 風, 底.clone().setY(t.地 + .2), 風.n, ['#9affd0', '#ffffff'], 4 * s, .8, -1);
    await 動(.6, k => { 印.material.opacity = 1 - k; });
    await a; void 綠;
  }),

  /* 午：正午的日晷 */
  午: 魔('光', '落', '正午日晷', '中午太陽在正上方，影子最短', async t => {
    const { THREE: T, V, 動, 心, 底, 燈 } = t, s = 級比(t), { 寬, 高 } = 敵大(t), R = (寬 * .35 + .8) * s;
    const 盤 = 貼片(t, R * 2, R * 2, 512, 512, (c, w, h) => { c.translate(w / 2, h / 2); const g = c.createRadialGradient(0, 0, 20, 0, 0, 250); g.addColorStop(0, '#fff3c0'); g.addColorStop(1, '#d8a040'); c.fillStyle = g; c.beginPath(); c.arc(0, 0, 248, 0, 7); c.fill(); c.strokeStyle = '#7a4a10'; c.lineWidth = 8; c.stroke(); c.fillStyle = '#5a3208'; c.font = 'bold 40px serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283 - Math.PI / 2; c.fillText(String(i ? i : 12), Math.cos(a) * 200, Math.sin(a) * 200); c.fillRect(Math.cos(a) * 160 - 4, Math.sin(a) * 160 - 4, 8, 8); } c.fillStyle = '#c02020'; c.font = 'bold 44px serif'; c.fillText('午', 0, -120); }, { 強: 1.2 });
    盤.rotation.x = -Math.PI / 2; 盤.renderOrder = 2; 盤.position.copy(底).setY(t.地 + .03); 盤.rotation.z = Math.atan2(t.cam.position.x - 底.x, t.cam.position.z - 底.z); 盤.scale.setScalar(.01);
    const 影 = 加(t, new T.Mesh(new T.PlaneGeometry(.18, 1), new T.MeshBasicMaterial({ color: '#2a1a08', transparent: true, opacity: .75, depthWrite: false }))); 影.geometry.translate(0, .5, 0); 影.rotation.x = -Math.PI / 2; 影.renderOrder = 2; 影.position.copy(底).setY(t.地 + .05);
    const 日 = 光球(t, '#fff0b0', 2.5 * s, 2.4), 柱 = 光柱(t, R * .5, 8, '#fff0b0', .75, R * .25); 柱.rotation.x = Math.PI; 柱.visible = false;
    const 頂 = 限高(t, 底.clone().setY(9), -.6); 日.position.copy(底).setY(頂.y).addScaledVector(t.右, -2.5); 柱.position.copy(底).setY(頂.y);
    const 熱 = 點群(t, 140, .2), 金 = new T.Color('#fff0a0');
    await Promise.all([字收(t, .3, 底.clone().setY(.3)), 動(.35, k => 盤.scale.setScalar(衝出(k)))]);
    /* 太陽走到正上方，影子轉到 12 點、越來越短 */
    await 動(.45, k => { 日.position.copy(底).setY(頂.y).addScaledVector(t.右, -2.5 * (1 - k)); const a = -1.6 * (1 - k); 影.rotation.set(-Math.PI / 2, 0, 盤.rotation.z + Math.PI + a); 影.scale.set(s, R * (1.1 - k * .9), 1); });
    柱.visible = true; t.打(1.4); 燈.intensity = 100 * s; 燈.position.copy(心);
    const 升 = []; for (let j = 0; j < 熱.n; j++) 升.push([t.隨(0, 6.28), t.隨(0, R * .7), t.隨(0, 1)]);
    await 動(.8, (k, p) => { 柱.scale.set(1, Math.min(1, p * 5), 1); 淡(柱, Math.sin(p * 3.14)); 升.forEach(([a, r, u], j) => { 熱.放(j, 底.x + Math.cos(a) * r, ((u + p * 1.5) % 1) * (高 + 1), 底.z + Math.sin(a) * r); 熱.染(j, 金, 1.6 * Math.sin(p * 3.14)); }); 熱.更(); 淡(盤, 1 - Math.max(0, p - .5) * 2); 影.material.opacity = .75 * (1 - k); 日.material.opacity = 1 - Math.max(0, p - .6) * 2.5; 燈.intensity = 100 * s * (1 - k); });
  }),

  /* 裝：寶箱飛到我前面，箱蓋朝前當盾牌擋住 */
  裝: 魔('金', '落', '寶箱裝裝', '大寶箱飛到我前面，箱蓋一立，當盾牌擋住', async t => {
    const { THREE: T, V, 動 } = t, 箱 = await 主角(t, '寶箱', 1.05, { 依: 'max', 置中: true }), 位 = 我前(t, 2, 0, -.35), 起點 = 我前(t, 2, 0, -1.3), 盾 = 護盾(t, '#ffe080', .78, 2.15, -.3), 幣 = 群(t, new T.CylinderGeometry(.07, .07, .015, 16), 實材(t, '#ffd34a', { 金: .9, 粗: .25, 發: .4 }), 10), 光 = 點群(t, 120, .09), 金 = new T.Color('#ffe9a0');
    const 轉 = k => { 箱.quaternion.copy(t.cam.quaternion); 箱.rotateY(Math.PI); 箱.rotateX(-k * Math.PI / 2); };
    const 擺幣 = (p, r, 亮) => { for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283 + p * 5; 幣.擺(i, 位.clone().addScaledVector(t.右, Math.cos(a) * r).add(V(0, Math.sin(a) * r, 0)).addScaledVector(t.前, .1), [Math.PI / 2, a + p * 9, 0], Math.max(.001, 亮)); } 幣.更(); };
    箱.position.copy(起點); 轉(0);
    await Promise.all([字收(t, .25, 位), 動(.38, (k, p) => { 定大(箱, 回彈(k)); 箱.position.copy(弧(t, 起點, 位, 衝出(k), .3)); 轉(衝出(k)); 擺幣(p, .9 - k * .1, k); })]);
    /* 箱蓋立起來：盾牌張開 */
    await 動(.2, (k, p) => { 盾.開(衝出(k)); 擺幣(.38 + p * .2, .8, 1); 定大(箱, 1 + Math.sin(k * 3.14) * .06); });
    const 推 = 光波推(t, 位, '#fff0a0', .3, .6);
    await 動(1, (k, p) => { 擺幣(.58 + p, .8, 1 - Math.max(0, p - .55) * 2.2); for (let j = 0; j < 光.n; j++) { const a = j * 2.4 + p * 3, r = .5 + ((j * .37 + p) % 1) * .4; 光.放(j, 位.clone().addScaledVector(t.右, Math.cos(a) * r).add(V(0, Math.sin(a) * r, 0))); 光.染(j, 金, .8 * Math.min(1, p * 4) * (1 - Math.max(0, p - .6) * 2.5)); } 光.更(); if (p > .55) { const f = 1 - (p - .55) / .45; 淡(箱, f); 盾.material.opacity = f; } }, x => x);
    await 推;
  }),

  /* 許：許多流星 */
  許: 魔('光', '落', '許願流星雨', '許多流星一起落下，許個願', async t => {
    const { THREE: T, V, 動, 心, 底 } = t, s = 級比(t), { 寬, 高 } = 敵大(t), n = 級數(t, 8, 4);
    const 星圖 = t.畫布圖(128, 128, (c, w, h) => { c.translate(64, 64); c.shadowColor = '#fff0a0'; c.shadowBlur = 20; c.fillStyle = '#fff6c0'; c.beginPath(); for (let k = 0; k < 10; k++) { const a = k * Math.PI / 5 - Math.PI / 2, r = k % 2 ? 20 : 48; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.fill(); });
    const 星 = 群(t, new T.PlaneGeometry(.55, .55), 圖材(t, 星圖, { 強: 1.8, 亮加: true }), n), 尾 = 點群(t, n * 20, .2), 色們 = ['#fff0a0', '#a0e0ff', '#ffb0e0', '#c0ffb0'].map(c => new T.Color(c));
    const 頂 = 限高(t, 心.clone().add(V(0, 6, 0)), 0).y + 1, 路 = []; for (let i = 0; i < n; i++) { const 終 = 心.clone().add(V(t.隨(-寬, 寬) * .4, t.隨(-高, 高) * .3, t.隨(-.3, .3))); 路.push([終.clone().add(V(t.隨(2, 4) * (i % 2 ? 1 : -1), 頂 - 終.y, t.隨(-1, 1))), 終, i / n * .45]); }
    await 字收(t, .3, 心.clone().setY(頂 - 1));
    let 打了 = false;
    await 動(1, (k, p) => { 路.forEach(([a, b, d], i) => { const u = t.夾((p - d) / .4, 0, 1); if (u <= 0 || u >= 1) 星.藏(i); else 星.擺(i, a.clone().lerp(b, u), t.cam.quaternion.clone().multiply(new T.Quaternion().setFromAxisAngle(V(0, 0, 1), p * 8)), s); for (let j = 0; j < 20; j++) { const q = u - j * .03; if (q <= 0 || u >= 1) { 尾.藏(i * 20 + j); continue; } 尾.放(i * 20 + j, a.clone().lerp(b, q)); 尾.染(i * 20 + j, 色們[i % 4], 2 * (1 - j / 20)); } }); 星.更(); 尾.更(); if (!打了 && p > .45) { 打了 = true; t.打(1.2); } }, x => x);
    await 動(.4, k => { 尾.material.opacity = 1 - k; });
  }),

  /* 石：灰色大圓石（有裂紋和青苔）滾過去 */
  石: 魔('土', '射', '巨石滾滾', '大石頭咕嚕咕嚕滾過去，轟隆撞上', async t => {
    const { THREE: T, V, 動, 心, 底 } = t, s = 級比(t), { 我, 向, 長, 橫 } = 地路(t), R = .8 * s;
    /* 大石頭用現成模型 效_石（不再用灰色多面球） */
    const 石 = await 主角(t, '效_石', R * 1.9, { 依: 'max', 亮: 1 }); 加(t, 石); const 石大 = k => 定大(石, k);
    const 碎 = 群(t, new T.DodecahedronGeometry(.08), 邊光(實材(t, '#8a5a32', { 發: .25, 發色: '#c86a20', 粗: .95 }), '#ffd8a0', .3), 12), 塵 = 點群(t, 160, .5, 霧圖), 土 = new T.Color('#c8b8a0');
    const 起點 = 我.clone().addScaledVector(向, 長 * .2).addScaledVector(橫, -3).setY(t.地 + R);
    石.position.copy(起點).setY(5); 石大(.01);
    await Promise.all([字收(t, .25, 起點), 動(.3, k => { 石大(Math.max(.01, 衝出(k))); 石.position.y = t.地 + R + (1 - 彈(k)) * 3; })]);
    /* 咕嚕咕嚕滾過去 */
    const 終 = 底.clone().setY(t.地 + R).addScaledVector(向, -.4), 軸 = V(0, 1, 0).cross(終.clone().sub(起點).normalize()).normalize();
    await 動(.55, (k, p) => { 石.position.lerpVectors(起點, 終, k); 石.position.y = t.地 + R + Math.abs(Math.sin(p * 9)) * .15; 石.rotateOnWorldAxis(軸, .35); for (let j = 0; j < 塵.n; j++) { const q = j / 塵.n * k; 塵.放(j, 起點.clone().lerp(終, q).setY(t.地 + .2 + t.隨(0, .3)).addScaledVector(橫, t.隨(-.5, .5))); 塵.染(j, 土, .35); } 塵.更(); }, x => x * x);
    t.打(1.6);
    const 韻 = 餘韻(t, 心, '#e8d8b8', 1.2 * s), 飛 = []; for (let i = 0; i < 12; i++) { const d = V(t.隨(-1, 1), t.隨(.5, 1.6), t.隨(-1, 1)); const 近 = d.dot(向); if (近 < 0) d.addScaledVector(向, -近 * 2); 飛.push(d.multiplyScalar(3 * s)); }
    await 動(.8, (k, p) => { 石.position.copy(終).addScaledVector(向, -p * 1.2).setY(t.地 + R + Math.sin(p * 3.14) * .8); 淡(石, 1 - Math.max(0, p - .5) * 2); 飛.forEach((d, i) => 碎.擺(i, 終.clone().addScaledVector(d, p).setY(Math.max(t.地 + .1, t.地 + R + d.y * p - 5 * p * p)), [p * 8, i, 0], s)); 碎.更(); 碎.material.opacity = 1 - p; 塵.material.opacity = 1 - p; });
    await 韻;
  }),

  /* 難：一塊塊難關石疊上去 */
  難: 魔('力', '落', '重重難關', '一塊塊難關大石疊上去壓住', async t => {
    const { THREE: T, V, 動, 心, 底 } = t, s = 級比(t), { 寬, 高 } = 敵大(t), n = 級數(t, 4, 1), B = .8 * s;
    const 塊圖 = t.畫布圖(128, 128, (c, w, h) => { c.fillStyle = '#6a6478'; c.fillRect(0, 0, w, h); c.strokeStyle = '#ffb060'; c.lineWidth = 4; c.shadowColor = '#ff8a30'; c.shadowBlur = 8; c.beginPath(); c.moveTo(20, 10); c.lineTo(50, 60); c.lineTo(40, 90); c.lineTo(70, 120); c.moveTo(50, 60); c.lineTo(100, 50); c.stroke(); c.strokeStyle = '#3a3448'; c.lineWidth = 8; c.strokeRect(4, 4, w - 8, h - 8); });
    const 塊 = 群(t, new T.BoxGeometry(1, 1, 1), new T.MeshStandardMaterial({ map: 塊圖, emissiveMap: 塊圖, emissive: new T.Color('#ffffff'), emissiveIntensity: .45, roughness: .8, transparent: true }), n), 塵 = 點群(t, 140, .4, 霧圖);
    const 格 = [[-.5, 0], [.5, 0], [0, 1], [-.5, 2], [.5, 2], [0, 3], [0, 4]].slice(0, n), 頂 = 限高(t, 心.clone().add(V(0, 4, 0)), 0).y + 1, 位 = i => 底.clone().addScaledVector(t.右.clone().setY(0).normalize(), 格[i][0] * B * 1.05).setY(B * .5 + 格[i][1] * B + 高 * .25);
    await 字收(t, .25, 心.clone().setY(頂 - 1));
    let 打了 = false;
    await 動(.8, (k, p) => { for (let i = 0; i < n; i++) { const u = t.夾((p - i * .12) / .35, 0, 1), P = 位(i); P.y += (1 - u * u) * (頂 - P.y); if (u <= 0) 塊.藏(i); else 塊.擺(i, P, [0, i * .4, (1 - u) * .6], B * (i === n - 1 ? 1.3 : 1)); } 塊.更(); if (!打了 && p > .45) { 打了 = true; t.打(1.5); 噴(t, 塵, 底.clone().setY(t.地 + .2), 塵.n, ['#c8b8d8', '#ffffff'], 3.5 * s, .8, -.5); } }, x => x);
    await 動(.6, (k, p) => { for (let i = 0; i < n; i++) 塊.擺(i, 位(i).add(V(t.隨(-.03, .03), 0, 0)), [0, i * .4, 0], B * (i === n - 1 ? 1.3 : 1) * (1 - k * .3)); 塊.更(); 塊.material.opacity = 1 - k; });
  }),

  /* 忘：迷霧讓敵人忘記 */
  忘: 魔('影', '環', '忘記迷霧', '迷霧一圍，敵人忘記要做什麼', async t => {
    const { THREE: T, V, 動, 心 } = t, s = 級比(t), { 寬, 高 } = 敵大(t), n = 5;
    const 問圖 = t.畫布圖(128, 128, (c, w, h) => { c.font = 'bold 110px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineWidth = 8; c.strokeStyle = '#3a1a70'; c.strokeText('?', 64, 68); c.fillStyle = '#e0c8ff'; c.fillText('?', 64, 68); });
    const 問 = 群(t, new T.PlaneGeometry(.6, .6), 圖材(t, 問圖, { 強: 1.5 }), n), 霧 = 點群(t, 90, 1.3, 霧圖), 紫 = new T.Color('#8a5cff'), 淡紫 = new T.Color('#c8b0ff');
    const 頭 = 心.clone().add(V(0, 高 * .35, 0)), 繞 = []; for (let j = 0; j < 霧.n; j++) 繞.push([t.隨(0, 6.28), t.隨(.7, 1.5) * (寬 * .5 + .6), t.隨(-高 * .5, 高 * .5)]);
    await 字收(t, .3, 頭);
    let 打了 = false;
    await 動(1.2, (k, p) => { const 收 = p < .5 ? 1.6 - p * 1.6 : .8 + (p - .5) * .6; 繞.forEach(([a, r, y], j) => { 霧.放(j, 心.x + Math.cos(a + p * 5) * r * 收, 心.y + y, 心.z + Math.sin(a + p * 5) * r * 收); 霧.染(j, j % 2 ? 紫 : 淡紫, .6 * Math.sin(p * 3.14)); }); 霧.更(); for (let i = 0; i < n; i++) { const a = i / n * 6.283 + p * 3, u = t.夾(p * 3 - .5 - i * .1, 0, 1); 問.擺(i, 頭.clone().add(V(Math.cos(a) * .9 * s, .3 + Math.sin(p * 10 + i) * .15, Math.sin(a) * .9 * s)), t.cam.quaternion, s * u * (1 + Math.sin(p * 14 + i) * .1)); } 問.更(); if (!打了 && p > .4) { 打了 = true; t.打(1); } if (p > .8) 問.material.opacity = (1 - p) * 5; }, x => x);
  }),

  /* 哈：羽毛搔癢哈哈笑 */
  哈: 魔('聲', '召', '哈哈搔癢', '羽毛搔癢癢，笑到沒力氣', async t => {
    const { THREE: T, V, 動, 心, 起 } = t, s = 級比(t), { 高 } = 敵大(t);
    const 羽們 = [await t.取模('具_羽', { 置中: true, 亮: 1.5, 色: '#ffd0f0', 染: .3 }), await t.取模('具_羽', { 置中: true, 亮: 1.5, 色: '#d0f0ff', 染: .3 })];
    const 字 = 貼片(t, 2.4 * s, 1.1 * s, 512, 240, (c, w, h) => { c.font = 'bold 170px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineWidth = 14; c.strokeStyle = '#ffffff'; c.fillStyle = '#ff5fae'; c.strokeText('哈', 140, 126); c.fillText('哈', 140, 126); c.fillStyle = '#ffa020'; c.strokeText('哈', 370, 110); c.fillText('哈', 370, 110); }, { 強: 1.3 });
    const 彩 = 點群(t, 200, .22), 頭 = 限高(t, 心.clone().add(V(0, 高 * .5 + .8, 0)).lerp(起, .15), .6 * s); 字.position.copy(頭); 朝鏡(t, 字); 字.scale.setScalar(.01);
    羽們.forEach(o => { o.position.copy(起); o.scale.setScalar(.01); });
    await 字收(t, .25);
    let 打了 = false;
    await 動(.9, (k, p) => { 羽們.forEach((o, i) => { const a = p * 14 + i * 3.14, r = (敵大(t).寬 * .5 + .3); o.position.copy(p < .25 ? 起.clone().lerp(心, p * 4) : 心.clone().add(V(Math.cos(a) * r, Math.sin(p * 30 + i) * .3, Math.sin(a) * r))); o.scale.setScalar(s * .8 * Math.min(1, p * 5)); o.rotation.set(Math.sin(p * 40 + i) * .6, a, Math.cos(p * 35) * .5); }); if (p > .3) { const u = (p - .3) / .7; 字.scale.setScalar(回彈(Math.min(1, u * 2)) * (1 + Math.sin(p * 40) * .06)); 字.rotation.z = Math.sin(p * 30) * .08; 朝鏡(t, 字); 字.rotateZ(Math.sin(p * 30) * .08); } if (!打了 && p > .4) { 打了 = true; t.打(1); 噴(t, 彩, 心, 彩.n, ['#ff5fae', '#ffa020', '#5fd0ff', '#a0ff70'], 4 * s, 1, 1.5); } });
    await 動(.45, k => { 羽們.forEach(o => 淡(o, 1 - k)); 淡(字, 1 - k); 字.position.y = 頭.y + k * .5; });
  }),

  /* 但：「但是」一轉彎 */
  但: 魔('時', '射', '轉彎迴旋鏢', '「但是」一轉彎，從後面打中', async t => {
    const { THREE: T, V, 動, 心, 起 } = t, s = 級比(t), 後 = V(心.x - t.cam.position.x, 0, 心.z - t.cam.position.z).normalize(), 橫 = t.右.clone().setY(0).normalize();
    const 鏢 = new T.Group(), 材 = 實材(t, '#9fd4ff', { 金: .7, 粗: .2, 發: .6, 發色: '#ffe9a0' }); for (const a of [.55, -.55]) { const b = new T.Mesh(new T.BoxGeometry(.75, .14, .05), 材); b.position.x = Math.cos(a) * .32; b.position.y = Math.sin(a) * .32 - .1; b.rotation.z = a; 鏢.add(b); }
    加(t, 鏢, 起); 鏢.scale.setScalar(.01); const 尾 = 點群(t, 200, .22), 藍 = new T.Color('#9fd4ff'), 金 = new T.Color('#ffe9a0');
    /* 路線：先往右前方飛過敵人，繞到後面，再從後面打回來 */
    const 點們 = [起.clone(), 心.clone().addScaledVector(橫, 2.2 * s).addScaledVector(後, -1).add(V(0, .4, 0)), 心.clone().addScaledVector(橫, 1.2 * s).addScaledVector(後, 2.2), 心.clone().addScaledVector(橫, -1.2 * s).addScaledVector(後, 1.6), 心.clone()];
    const 曲 = new T.CatmullRomCurve3(點們);
    await Promise.all([字收(t, .25), 動(.25, k => 鏢.scale.setScalar(s * 衝出(k)))]);
    const 跡 = [];
    await 動(.75, (k, p) => { const P = 曲.getPoint(k); 鏢.position.copy(P); 鏢.quaternion.copy(t.cam.quaternion); 鏢.rotateX(-1.2); 鏢.rotateZ(p * 40); 跡.push(P.clone()); for (let j = 0; j < 尾.n; j++) { const q = 跡[Math.max(0, 跡.length - 1 - (j >> 2))]; 尾.放(j, q); 尾.染(j, j % 3 ? 藍 : 金, 2 * (1 - j / 尾.n)); } 尾.更(); }, x => x);
    t.打(1.3);
    const a = 噴(t, 尾, 心, 尾.n, ['#9fd4ff', '#ffe9a0', '#ffffff'], 4 * s, .8, 1);
    await 動(.5, k => { 鏢.scale.setScalar(s * (1 - k)); 鏢.rotateZ(.6); });
    await a;
  }),
};

/* ═══════════ 第 3 課 ═══════════ */
const 第3課 = {
  /* 象：大象噴水 */
  象: 魔('獸', '召', '大象噴泉', '大象出場，用長鼻子噴水', async t => {
    const { THREE: T, V, 動, 心, 底 } = t, s = 級比(t), { 我, 向, 長, 橫 } = 地路(t);
    const 象 = await t.取模('雲霄象', { 亮: 1.3, 染: 0 }), 水 = 點群(t, 300, .26), 環 = 光環(t, 1, .3, '#ffd77a', 1.6), 藍 = new T.Color('#6fd6ff'), 白 = new T.Color('#e8fbff');
    const 站 = 我.clone().addScaledVector(向, 長 * .97).addScaledVector(橫, -1.9 * s); 象.position.copy(站).setY(6); 象.scale.setScalar(.42 * s); 象.rotation.y = Math.atan2(底.x - 站.x, 底.z - 站.z);
    環.rotation.x = -Math.PI / 2; 環.renderOrder = 2; 環.position.copy(站).setY(t.地 + .03); 環.visible = false;
    await 字收(t, .25, 站.clone().setY(1.5));
    /* 咚！從天上跳下來 */
    await 動(.3, k => { 象.position.y = t.地 + 6 * (1 - k * k); }, x => x);
    環.visible = true;
    const 鼻 = () => 象.position.clone().add(V(0, 2 * s * .42 * 1.6, 0)).addScaledVector(底.clone().sub(站).normalize(), 1.1 * s * .8), 噴點 = []; for (let i = 0; i < 水.n; i++) 噴點.push([t.隨(0, 1), t.隨(-.1, .1), t.隨(-.1, .1)]);
    let 打了 = false;
    await 動(.9, (k, p) => { 環.scale.setScalar(.8 + 衝出(p) * .9); 淡(環, Math.max(0, 1 - p * 1.6)); 象.position.y = t.地 + Math.abs(Math.sin(p * 8)) * .05; const o = 鼻(), 長度 = Math.min(1, p * 2.5); 噴點.forEach(([u, a, b], i) => { const q = ((u + p * 2) % 1) * 長度, P = 弧(t, o, 心, q, 1.2); 水.放(i, P.x + a * (1 + q * 3), P.y + b, P.z + a); 水.染(i, i % 4 ? 藍 : 白, 1.8); }); 水.更(); if (!打了 && 長度 >= 1) { 打了 = true; t.打(1.2); } if (p > .75) 水.material.opacity = (1 - p) * 4; }, x => x);
    await 動(.35, k => 淡(象, 1 - k));
  }),

  /* 操：體操彩帶 */
  操: 魔('風', '環', '彩帶體操', '彩帶轉呀轉，把敵人繞起來', async t => {
    const { THREE: T, V, 動, 心, 起 } = t, s = 級比(t), { 寬, 高 } = 敵大(t), 段 = 90, 帶g = new T.PlaneGeometry(1, 1, 段, 1);
    const 帶 = 加(t, new T.Mesh(帶g, 圖材(t, t.畫布圖(256, 16, (c, w, h) => { const g = c.createLinearGradient(0, 0, w, 0); ['#ff5f7a', '#ffb040', '#fff070', '#70ff90', '#60d0ff', '#b080ff'].forEach((x, i) => g.addColorStop(i / 5, x)); c.fillStyle = g; c.fillRect(0, 0, w, h); }), { 強: 1.6 })));
    const P = 帶g.attributes.position, 亮 = 點群(t, 120, .22), R = 寬 * .55 + .5, 白 = new T.Color('#ffffff');
    /* 彩帶沿著一條路：頭在 u=1。路線＝從眼前繞成螺旋 */
    const 路 = (u, 收) => { const a = u * 12 + 收 * 4, r = R * (1.6 - 收 * .6), y = 心.y - 高 * .45 + u * 高 * .95; return 收 < .01 ? 起.clone() : 起.clone().lerp(V(心.x + Math.cos(a) * r, y, 心.z + Math.sin(a) * r), Math.min(1, 收 * 2)); };
    const 更帶 = (頭, 收) => { for (let i = 0; i <= 段; i++) { const u = Math.max(0, 頭 - (1 - i / 段) * .9), c = 路(u, 收), w = .12 * s; P.setXYZ(i, c.x, c.y + w, c.z); P.setXYZ(i + 段 + 1, c.x, c.y - w, c.z); } P.needsUpdate = true; 帶g.computeBoundingSphere(); };
    帶.frustumCulled = false;
    await 字收(t, .25);
    let 打了 = false;
    await 動(.9, (k, p) => { 更帶(Math.min(1, p * 1.4 + .1), p); for (let j = 0; j < 亮.n; j++) { 亮.放(j, 路(j / 亮.n, p).add(V(t.隨(-.1, .1), t.隨(-.1, .1), t.隨(-.1, .1)))); 亮.染(j, 白, 1.4 * p); } 亮.更(); if (!打了 && p > .55) { 打了 = true; t.打(1.1); } }, x => x);
    await 動(.6, (k, p) => { 更帶(1, 1 + p * .5); 淡(帶, 1 - k); 亮.material.opacity = 1 - k; });
  }),

  /* 粗：細細的光變粗粗的柱子 */
  粗: 魔('土', '射', '由細變粗', '細細的光變成粗粗的大木頭', async t => {
    const { THREE: T, V, 動, 心, 前 } = t, s = 級比(t), { 寬 } = 敵大(t), 橫 = t.右.clone().setY(0).normalize(), L = (寬 + .8) * s;
    /* 樹皮：深淺不一的木紋＋節瘤；切面：一圈圈年輪 */
    const 紋 = t.畫布圖(128, 256, (c, w, h) => { const g = c.createLinearGradient(0, 0, w, 0); g.addColorStop(0, '#6a4020'); g.addColorStop(.5, '#b87a40'); g.addColorStop(1, '#6a4020'); c.fillStyle = g; c.fillRect(0, 0, w, h); let r = 3; const 亂 = () => (r = (r * 9301 + 49297) % 233280) / 233280; for (let i = 0; i < 26; i++) { const x = 亂() * w; c.strokeStyle = `rgba(${亂() < .5 ? '60,34,14' : '220,170,110'},${.35 + 亂() * .4})`; c.lineWidth = 1 + 亂() * 3; c.beginPath(); c.moveTo(x, 0); for (let y = 0; y <= h; y += 8) c.lineTo(x + Math.sin(y * .05 + i) * 4, y); c.stroke(); } for (let i = 0; i < 3; i++) { const x = 20 + 亂() * (w - 40), y = 30 + 亂() * (h - 60); c.strokeStyle = 'rgba(50,28,10,.8)'; c.lineWidth = 3; for (let k = 1; k < 4; k++) { c.beginPath(); c.ellipse(x, y, 4 * k, 9 * k, 0, 0, 7); c.stroke(); } } });
    const 輪 = t.畫布圖(128, 128, (c, w, h) => { const g = c.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, '#f0c890'); g.addColorStop(.9, '#d09a5a'); g.addColorStop(1, '#5a3418'); c.fillStyle = g; c.fillRect(0, 0, w, h); c.strokeStyle = 'rgba(120,70,30,.6)'; for (let k = 6; k < 60; k += 7) { c.lineWidth = 1 + (k % 3); c.beginPath(); c.arc(64 + Math.sin(k) * 1.5, 64, k, 0, 7); c.stroke(); } });
    紋.wrapS = 紋.wrapT = T.RepeatWrapping; 紋.repeat.set(2, 2);
    const 皮材 = 邊光(new T.MeshStandardMaterial({ map: 紋, emissiveMap: 紋, emissive: new T.Color('#ffd0a0'), emissiveIntensity: .14, roughness: .9, transparent: true }), '#ffc070', .8), 面材 = 邊光(new T.MeshStandardMaterial({ map: 輪, emissiveMap: 輪, emissive: new T.Color('#ffe0b0'), emissiveIntensity: .3, roughness: .7, transparent: true }), '#ffc070', .6);
    const 木 = 加(t, new T.Mesh(new T.CylinderGeometry(1, 1, 1, 28, 1, true), 皮材)), 光 = 加(t, new T.Mesh(new T.CylinderGeometry(1, 1, 1, 24, 1, true), 光材(t, '#ffd9a0', { 強: .5, opacity: .18 }))), 尾 = 尾跡(t, '#a06a34', 16, .09);
    /* 兩端切面（年輪）：接在木頭上，跟著一起縮放 */
    [.5, -.5].forEach(y => { const m = new T.Mesh(new T.CircleGeometry(1, 28), 面材); m.position.y = y; m.rotation.x = y > 0 ? -Math.PI / 2 : Math.PI / 2; 木.add(m); }); 木.scale.setScalar(.001); 光.scale.setScalar(.001);
    const 位 = 心.clone().addScaledVector(前.clone().setY(0).normalize(), -.9).setY(t.地 + .45 * s); 木.quaternion.setFromUnitVectors(V(0, 1, 0), 橫); 光.quaternion.copy(木.quaternion); 木.position.copy(位); 光.position.copy(位);
    const 碎 = 點群(t, 180, .28);
    await 字收(t, .25, 位);
    /* 一條細細的光線橫著拉開 */
    await 動(.18, k => { 木.scale.set(.02, L * k, .02); 光.scale.set(.05, L * k, .05); }, x => x);
    /* 變粗！ */
    await 動(.35, k => { const r = .02 + .24 * s * 回彈(k); 木.scale.set(r, L, r); 光.scale.set(r * 1.35, L, r * 1.35); });
    /* 粗木頭往前一推 */
    const 推 = 位.clone().addScaledVector(前.clone().setY(0).normalize(), .9);
    await 動(.15, k => { 木.position.lerpVectors(位, 推, k); 光.position.copy(木.position); 木.rotateOnWorldAxis(橫, .3); 尾.跟(木.position.clone().add(V(0, -.2 * s, 0))); }, x => x * x);
    t.打(1.2); 噴(t, 碎, 推, 碎.n, ['#ffb060', '#ffe0b0', '#c88040'], 3.5 * s, .9, 2);
    await 動(.6, k => { 木.position.copy(推).add(V(0, Math.sin(k * 3.14) * .3, 0)); 光.position.copy(木.position); 尾.跟(木.position.clone().add(V(0, -.2 * s, 0)), 1 - k); 淡(木, 1 - k); 淡(光, 1 - k); });
  }),

  /* 腿：飛靴衝過來，飛踢！ */
  腿: 魔('力', '射', '飛靴飛踢', '飛靴衝過來，用力一踢！', async t => {
    const { THREE: T, V, 動, 心, 前 } = t, s = 級比(t), 靴 = await 主角(t, '具_靴', 1.1 * s), 右 = t.右, 平前 = 前.clone().setY(0).normalize();
    const 起點 = 心.clone().addScaledVector(平前, -1.7).addScaledVector(右, 1.9 * s).add(V(0, .7 * s, 0)), 蓄 = 起點.clone().addScaledVector(右, .45).add(V(0, .35, 0)), 踢點 = 心.clone().addScaledVector(平前, -.55);
    const 弧光 = 弧帶(t, 1.1, 1.9, Math.PI * .6, 'rgba(255,150,80,.7)', 'rgba(255,230,160,1)'), 尾 = 尾跡(t, '#ff9a50', 14, .08), 星 = 點群(t, 160, .26); 弧光.visible = false;
    靴.position.copy(起點); 面向我(t, 靴); const y0 = 靴.rotation.y;
    await Promise.all([字收(t, .25, 起點), 動(.3, k => { 定大(靴, 回彈(k)); 靴.rotation.y = y0 + (1 - 衝出(k)) * 4; })]);
    /* 往後拉、蓄力 */
    await 動(.18, k => { 靴.position.lerpVectors(起點, 蓄, 衝出(k)); 靴.rotation.z = k * .5; });
    /* 咻～踢！ */
    await 動(.2, k => { 靴.position.copy(弧(t, 蓄, 踢點, k, .45)); 靴.rotation.z = .5 - k * 1.3; 尾.跟(靴.position); 弧光.visible = true; 弧光.position.copy(踢點).addScaledVector(右, .4); 朝鏡(t, 弧光); 弧光.rotateZ(-.5 - k * 1.2); 弧光.material.opacity = k * .8; 弧光.scale.setScalar(s * .7); }, x => x * x);
    t.打(1);
    const a = 噴(t, 星, 踢點, 星.n, ['#ffb060', '#ff7a3a', '#ffe070'], 4 * s, .9, 1), 彈回 = 踢點.clone().addScaledVector(右, 1.2).add(V(0, .9, 0)).addScaledVector(平前, -.8);
    await 動(.7, (k, p) => { 靴.position.copy(弧(t, 踢點, 彈回, 衝出(k), .4)); 靴.rotation.z = -.8 + k * 3; 尾.跟(靴.position, 1 - k); 弧光.material.opacity = .8 * (1 - k); 淡(靴, 1 - Math.max(0, p - .5) * 2); });
    await a;
  }),

  /* 柱：石柱在我前面升成一排 */
  柱: 魔('土', '升', '石柱陣', '石柱從我前面衝出來，排成一道牆擋住', async t => {
    const { THREE: T, V, 動 } = t, n = 級數(t, 3, .34), H = 1.35, 塵 = 點群(t, 160, .3, 霧圖), 米 = new T.Color('#c8b090');
    const 柱們 = []; for (let i = 0; i < n; i++) 柱們.push(await 主角(t, '具_柱', H));
    const 位 = i => 我地(t, 2.35, (i / Math.max(1, n - 1) - .5) * 2.3);
    柱們.forEach((o, i) => { o.position.copy(位(i)); 面向我(t, o); });
    const 牆 = 加(t, new T.Mesh(new T.PlaneGeometry(2.7, 1.2), 光材(t, '#ffd890', { 強: .8, map: 束圖 })), 我地(t, 2.3).add(V(0, .6, 0))); 面向我(t, 牆); 牆.scale.y = .01;
    await Promise.all([字收(t, .25, 我前(t, 2, 0, -.5)), 動(.45, (k, p) => { 柱們.forEach((o, i) => { const u = 回彈(t.夾(p * 1.6 - i * .12, 0, 1)), b = o.userData.比; o.scale.set(b, b * Math.max(.01, u), b); }); for (let j = 0; j < 塵.n; j++) { const q = 位(j % n); 塵.放(j, q.x + t.隨(-.5, .5), q.y + .1 + t.隨(0, .5) * p, q.z + t.隨(-.3, .3)); 塵.染(j, 米, .35 * (1 - p)); } 塵.更(); })]);
    await 動(.15, k => { 牆.scale.y = 衝出(k); });
    const 推 = 光波推(t, 我前(t, 2.3, 0, -.6), '#ffe0a0', .3, .6);
    await 動(1, (k, p) => { 牆.material.opacity = (.7 + Math.sin(p * 14) * .15) * (1 - Math.max(0, p - .6) * 2.5); if (p > .6) 柱們.forEach(o => 淡(o, 1 - (p - .6) / .4)); }, x => x);
    await 推;
  }),

  /* 砍：斧頭砍兩下，大樹倒下來 */
  砍: 魔('木', '落', '砍樹倒下', '斧頭砍砍樹，大樹倒下來', async t => {
    const { THREE: T, V, 動, 心, 底 } = t, s = 級比(t), { 寬, 高 } = 敵大(t), 橫 = t.右.clone().setY(0).normalize(), 根 = 底.clone().addScaledVector(橫, 寬 * .5 + 1.1 * s).setY(t.地), H = (高 * .9 + .6) * s;
    const 樹 = await 主角(t, '效_樹', H), 斧 = await 主角(t, '具_斧', 1.3 * s), 屑 = 點群(t, 120, .2), 葉 = 點群(t, 160, .28);
    const 砍點 = 根.clone().setY(t.地 + .55 * s).addScaledVector(橫, -.2).addScaledVector(t.前, -.3);
    樹.position.copy(根); 樹.rotation.y = Math.atan2(t.cam.position.x - 根.x, t.cam.position.z - 根.z); const q0 = 樹.quaternion.clone();
    const 擺斧 = (k, 舉) => { 斧.position.copy(砍點).addScaledVector(橫, -(.35 + 舉 * .45)).add(V(0, .15 + 舉 * .45, 0)); 斧.quaternion.copy(t.cam.quaternion); 斧.rotateZ(-.2 + 舉 * 1.3); };
    await Promise.all([字收(t, .25, 根.clone().setY(t.地 + 1)), 動(.3, k => { const b = 樹.userData.比; 樹.scale.set(b, b * Math.max(.01, 回彈(k)), b); 定大(斧, 回彈(k)); 擺斧(k, 1); })]);
    const 揮 = async () => { await 動(.13, k => 擺斧(k, 1 - k), x => x * x); 噴(t, 屑, 砍點, 60, ['#ffd090', '#c88a4a'], 2.5, .4, 3); await 動(.06, k => { 擺斧(k, k * .6); 樹.quaternion.copy(q0).multiply(new T.Quaternion().setFromAxisAngle(V(0, 0, 1), Math.sin(k * 3.14) * .05)); }); };
    await 揮(); await 揮();
    const 軸 = V(0, 1, 0).cross(底.clone().sub(根).setY(0).normalize()).normalize();
    await 動(.3, k => { 樹.quaternion.copy(new T.Quaternion().setFromAxisAngle(軸, k * k * 1.2).multiply(q0)); 淡(斧, 1 - k); }, x => x);
    t.打(1);
    const a = 噴(t, 葉, 心.clone().add(V(0, 高 * .3, 0)), 葉.n, ['#8aff60', '#f0ff90', '#ffd090'], 4 * s, .9, 2);
    await 動(.55, k => { 樹.quaternion.copy(new T.Quaternion().setFromAxisAngle(軸, 1.2 - Math.sin(k * 3.14) * .1).multiply(q0)); 淡(樹, 1 - k); });
    await a;
  }),

  /* 幾：骰子滾下來 */
  幾: 魔('時', '落', '幾點骰子', '骰子滾下來，猜猜是幾點？', async t => {
    const { THREE: T, V, 動, 心, 底 } = t, s = 級比(t), { 寬 } = 敵大(t), n = t.級 >= 2 ? 2 : 1;
    const 面圖 = t.畫布圖(384, 256, (c) => { const 點 = [[[.5, .5]], [[.25, .25], [.75, .75]], [[.25, .25], [.5, .5], [.75, .75]], [[.25, .25], [.75, .25], [.25, .75], [.75, .75]], [[.25, .25], [.75, .25], [.5, .5], [.25, .75], [.75, .75]], [[.25, .22], [.75, .22], [.25, .5], [.75, .5], [.25, .78], [.75, .78]]]; for (let f = 0; f < 6; f++) { const x = (f % 3) * 128, y = Math.floor(f / 3) * 128; const fg = c.createRadialGradient(x + 64, y + 64, 10, x + 64, y + 64, 90); fg.addColorStop(0, '#f6eedc'); fg.addColorStop(1, '#cdbf9f'); c.fillStyle = fg; c.fillRect(x, y, 128, 128); c.strokeStyle = '#9a8a6a'; c.lineWidth = 8; c.strokeRect(x + 3, y + 3, 122, 122); c.fillStyle = f === 0 ? '#e02030' : '#202040'; for (const [u, v] of 點[f]) { c.beginPath(); c.arc(x + u * 128, y + v * 128, f === 0 ? 20 : 13, 0, 7); c.fill(); } } });
    const g = new T.BoxGeometry(1, 1, 1), uv = g.attributes.uv; for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) { const i = f * 4 + k; uv.setXY(i, (f % 3 + uv.getX(i)) / 3, (uv.getY(i) + 1 - Math.floor(f / 3)) / 2); }
    const 骰 = 群(t, g, 邊光(new T.MeshStandardMaterial({ map: 面圖, emissiveMap: 面圖, emissive: new T.Color('#ffffff'), emissiveIntensity: 0, roughness: .7, color: new T.Color('#c8bca4'), transparent: true }), '#a0d8ff', .6, 3), n), 星 = 點群(t, 160, .26);
    const 頂 = 限高(t, 心.clone().add(V(0, 5, 0)), 0).y + .8, D = .9 * s;
    await 字收(t, .25, 心.clone().setY(頂 - 1));
    let 打了 = false; const 旋 = [[t.隨(6, 10), t.隨(6, 10)], [t.隨(6, 10), t.隨(6, 10)]];
    await 動(.9, (k, p) => { for (let i = 0; i < n; i++) { const u = t.夾(p * 1.3 - i * .12, 0, 1), x = (i - (n - 1) / 2) * 1.2 * s + (1 - u) * (i ? 2 : -2), y = D / 2 + (1 - 彈(u)) * (頂 - D / 2) + (i ? 0 : 寬 * .0); 骰.擺(i, 底.clone().addScaledVector(t.右.clone().setY(0).normalize(), x).setY(t.地 + Math.max(D / 2, y)).addScaledVector(t.前.clone().setY(0).normalize(), -.3), [旋[i][0] * (1 - 衝出(u)), 旋[i][1] * (1 - 衝出(u)), 0], D); } 骰.更(); if (!打了 && p > .3) { 打了 = true; t.打(.8); 噴(t, 星, 心, 星.n, ['#ffd870', '#80c0ff', '#a0d8ff'], 3.5 * s, .8, 1); } }, x => x);
    await 動(.35, k => { 骰.material.opacity = 1 - k; });
  }),

  /* 部：全部一起發射 */
  部: 魔('光', '環', '全部齊發', '全部的光球排好，一起發射', async t => {
    const { THREE: T, V, 動, 心, 起, 燈 } = t, s = 級比(t), n = 級數(t, 8, 2), 色們 = ['#ff6a3a', '#3fb8ff', '#8fe6ff', '#7dffc4', '#a98bff', '#d99a4e', '#62e05a', '#ffd34a', '#ffe9a0', '#ff6f91', '#ff8ad0', '#4af0d8'];
    const 球 = 群(t, new T.SphereGeometry(.13, 16, 12), new T.MeshBasicMaterial({ color: '#ffffff', transparent: true }), n), 尾 = 點群(t, n * 16, .22);
    for (let i = 0; i < n; i++) 球.setColorAt(i, new T.Color(色們[i % 12]).multiplyScalar(2)); 球.instanceColor.needsUpdate = true;
    const 環心 = 起.clone().addScaledVector(t.前, .5), 位 = (i, r) => 環心.clone().addScaledVector(t.右, Math.cos(i / n * 6.283) * r).add(V(0, Math.sin(i / n * 6.283) * r * .75, 0));
    await Promise.all([字收(t, .3), 動(.4, (k, p) => { for (let i = 0; i < n; i++) 球.擺(i, 位(i + p * 2, .9 * s * 衝出(k)), null, s * 衝出(k)); 球.更(); })]);
    let 打了 = false;
    await 動(.32, (k, p) => { for (let i = 0; i < n; i++) { const P = 位(i + 2, .9 * s).lerp(心, k); 球.擺(i, P, null, s); for (let j = 0; j < 16; j++) { const q = Math.max(0, k - j * .03); 尾.放(i * 16 + j, 位(i + 2, .9 * s).lerp(心, q)); 尾.染(i * 16 + j, new T.Color(色們[i % 12]), 2 * (1 - j / 16)); } } 球.更(); 尾.更(); }, x => x * x);
    t.打(1.5); 燈.intensity = 90 * s; 燈.position.copy(心); 球.visible = false;
    const a = 噴(t, 尾, 心, 尾.n, 色們, 5 * s, .9, .5);
    await 動(.6, k => { 燈.intensity = 90 * s * (1 - k); });
    await a;
  }),

  /* 搖：大鈴鐺搖一搖 */
  搖: 魔('聲', '波', '搖搖大鈴', '大鈴鐺搖一搖，叮噹聲波打過去', async t => {
    const { THREE: T, V, 動, 心, 起 } = t, s = 級比(t);
    const 形 = [[0, 1], [.12, 1], [.18, .9], [.3, .5], [.45, .15], [.55, 0], [.5, -.04], [0, -.04]].map(([x, y]) => new T.Vector2(x, y));
    const 鈴 = new T.Group(), 身 = new T.Mesh(new T.LatheGeometry(形, 28), 實材(t, '#ffcf4a', { 金: .9, 粗: .2, 發: .35, side: T.DoubleSide })), 舌 = new T.Mesh(new T.SphereGeometry(.09, 12, 10), 實材(t, '#ff8a3a', { 發: .5 }));
    身.position.y = -1; 舌.position.y = -1.02; 鈴.add(身, 舌);
    const 掛 = 起.clone().addScaledVector(t.前, 1).addScaledVector(t.右, -.55).add(V(0, .6, 0)); 加(t, 鈴, 掛); 鈴.scale.setScalar(.01);
    const 波 = 群(t, new T.RingGeometry(.85, 1, 48), 光材(t, '#ffb0e0', { 強: 2 }), 5), 音 = 點群(t, 100, .3), 粉 = new T.Color('#ffc0e8');
    await Promise.all([字收(t, .25), 動(.3, k => { 鈴.scale.setScalar(.55 * s * 回彈(k)); 鈴.quaternion.copy(t.cam.quaternion); })]);
    let 打了 = false;
    await 動(1, (k, p) => { const 擺 = Math.sin(p * 18) * .55 * (1 - p * .5); 鈴.quaternion.copy(t.cam.quaternion); 鈴.rotateZ(擺); 舌.position.x = -擺 * .25; for (let i = 0; i < 5; i++) { const u = t.夾(p * 2 - i * .18, 0, 1), P = 掛.clone().add(V(0, -.9 * s, 0)).lerp(心, u); if (u <= 0 || u >= 1) 波.藏(i); else 波.擺(i, P, t.cam.quaternion, (.3 + u * 1.2) * s); } 波.更(); 波.material.opacity = 1 - Math.max(0, p - .7) * 3; for (let j = 0; j < 音.n; j++) { const u = (j / 音.n + p) % 1; 音.放(j, 掛.clone().add(V(0, -.9 * s, 0)).lerp(心, u).add(V(Math.sin(j * 7) * u, Math.cos(j * 5) * u * .7, 0))); 音.染(j, 粉, 1.5 * (1 - u)); } 音.更(); if (!打了 && p > .4) { 打了 = true; t.打(1.1); } }, x => x);
    await 動(.3, k => { 淡(鈴, 1 - k); 音.material.opacity = 1 - k; });
  }),

  /* 沖：高壓水柱 */
  沖: 魔('水', '射', '高壓水柱', '水柱用力沖過去，嘩！', async t => {
    const { THREE: T, V, 動, 心 } = t, s = 級比(t), 起 = 心.clone().addScaledVector(t.右, -2.8).addScaledVector(t.前.clone().setY(0).normalize(), -1.4).add(V(0, .4, 0)), 距 = 起.distanceTo(心), 向 = 心.clone().sub(起).normalize();
    const 紋 = t.畫布圖(64, 256, (c, w, h) => { const g = c.createLinearGradient(0, 0, w, 0); g.addColorStop(0, 'rgba(60,160,255,0)'); g.addColorStop(.3, 'rgba(80,190,255,.9)'); g.addColorStop(.5, 'rgba(230,250,255,1)'); g.addColorStop(.7, 'rgba(80,190,255,.9)'); g.addColorStop(1, 'rgba(60,160,255,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h); c.fillStyle = 'rgba(255,255,255,.7)'; for (let i = 0; i < 30; i++) c.fillRect(Math.random() * w, Math.random() * h, 3, 14 + Math.random() * 20); });
    紋.wrapT = T.RepeatWrapping; 紋.repeat.set(1, 3);
    const 柱 = 加(t, new T.Mesh(new T.CylinderGeometry(1, .6, 1, 20, 1, true), 圖材(t, 紋, { 強: 1.6, 亮加: true }))), 濺 = 點群(t, 260, .26), 藍 = new T.Color('#6fd6ff'), 白 = new T.Color('#ffffff');
    柱.quaternion.setFromUnitVectors(V(0, -1, 0), 向);
    await 字收(t, .25, 起);
    await 動(.2, k => { const L = 距 * k; 柱.scale.set(.25 * s, L, .25 * s); 柱.position.copy(起).addScaledVector(向, L / 2); 紋.offset.y -= .08; }, x => x);
    t.打(1.2);
    const 飛 = []; for (let i = 0; i < 濺.n; i++) 飛.push([V(t.隨(-1, 1), t.隨(-.2, 1), t.隨(-1, 1)).normalize().addScaledVector(向, -.8).normalize().multiplyScalar(t.隨(1.5, 4) * s), t.隨(0, 1)]);
    await 動(.9, (k, p) => { 紋.offset.y -= .1; 柱.scale.x = 柱.scale.z = .25 * s * (1 + Math.sin(p * 40) * .08) * (1 - Math.max(0, p - .7) * 3.3); 飛.forEach(([d, u], i) => { const q = (u + p * 2.5) % 1; 濺.放(i, 心.clone().addScaledVector(d, q * .6).add(V(0, -q * q * 1.5, 0))); 濺.染(i, i % 3 ? 藍 : 白, 2 * (1 - q)); }); 濺.更(); if (p > .75) { 濺.material.opacity = (1 - p) * 4; 淡(柱, (1 - p) * 4); } }, x => x);
  }),

  /* 首：皇冠落下 */
  首: 魔('金', '落', '第一名皇冠', '首先！皇冠落下，第一名', async t => {
    const { THREE: T, V, 動, 心, 起, 燈 } = t, s = 級比(t), { 寬, 高 } = 敵大(t), R = (寬 * .17 + .25) * s;
    const 冠 = new T.Group(), 金 = 實材(t, '#ffcf3a', { 金: .9, 粗: .2, 發: .4 }), 圈 = new T.Mesh(new T.CylinderGeometry(1, 1, .45, 32, 1, true), 金); 金.side = T.DoubleSide;
    const 尖 = new T.InstancedMesh(new T.ConeGeometry(.16, .5, 8), 金, 8), 寶 = new T.InstancedMesh(new T.OctahedronGeometry(.1), 實材(t, '#ff3a6a', { 發: .8, 粗: .1 }), 8), D = new T.Object3D();
    for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; D.position.set(Math.cos(a), .45, Math.sin(a)); D.rotation.set(0, 0, 0); D.scale.setScalar(1); D.updateMatrix(); 尖.setMatrixAt(i, D.matrix); D.position.set(Math.cos(a) * 1.02, .05, Math.sin(a) * 1.02); D.updateMatrix(); 寶.setMatrixAt(i, D.matrix); }
    冠.add(圈, 尖, 寶); 加(t, 冠, 起); 冠.scale.setScalar(.01);
    const 芒 = 群(t, new T.PlaneGeometry(.1, 1.4), 光材(t, '#fff0a0', { 強: 1.8 }), 10), 頭 = 心.clone().add(V(0, 高 * .45, 0)), 頂 = 限高(t, 頭.clone().add(V(0, 1.8, 0)), R + .3);
    await Promise.all([字收(t, .25), 動(.3, k => { 冠.scale.setScalar(.25 * 衝出(k)); 冠.rotation.y = k * 4; 冠.rotation.x = .4; })]);
    await 動(.3, k => { 冠.position.copy(弧(t, 起, 頂, k, .3)); 冠.scale.setScalar(.25 + (R - .25) * k); 冠.rotation.y = 4 + k * 4; 冠.rotation.x = .4 - k * .4; });
    await 動(.2, k => { 冠.position.lerpVectors(頂, 頭, k); 冠.rotation.y += .2; }, x => x * x);
    t.打(1.3); 燈.intensity = 80 * s; 燈.position.copy(頭);
    await 動(.85, (k, p) => { 冠.position.copy(頭).add(V(0, Math.sin(p * 3.14) * .15, 0)); 冠.rotation.y += .05; for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283 + p; 芒.擺(i, 頭.clone().add(V(0, .3, 0)).addScaledVector(t.右, Math.sin(a) * (1 + p) * s).add(V(0, Math.cos(a) * (1 + p) * s, 0)), t.cam.quaternion.clone().multiply(new T.Quaternion().setFromAxisAngle(V(0, 0, 1), -a)), s); } 芒.更(); 芒.material.opacity = Math.sin(p * 3.14); 淡(冠, 1 - Math.max(0, p - .6) * 2.5); 燈.intensity = 80 * s * (1 - k); });
  }),

  /* 牽：光繩套住牽過來 */
  牽: 魔('心', '召', '牽牽光繩', '光繩套住敵人，用力牽過來', async t => {
    const { THREE: T, V, 動, 心, 起 } = t, s = 級比(t), { 寬, 高 } = 敵大(t), R = 寬 * .33 + .2;
    const 圈 = 加(t, new T.Mesh(new T.TorusGeometry(1, .05, 8, 48), 光材(t, '#ff8fb0', { 強: 2.2 }))), 繩 = 點群(t, 160, .16), 心形 = 點群(t, 60, .4), 粉 = new T.Color('#ff8fb0'), 白 = new T.Color('#ffe0ea');
    const 腰 = 心.clone().add(V(0, -高 * .05, 0)), 手 = 起.clone().addScaledVector(t.右, .3).add(V(0, -.35, 0)); 圈.rotation.x = Math.PI / 2; 圈.position.copy(手); 圈.scale.setScalar(.01);
    const 繩畫 = (p, 抖) => { for (let j = 0; j < 繩.n; j++) { const u = j / 繩.n, P = 手.clone().lerp(圈.position, u); P.y += Math.sin(u * 3.14) * -.25 + Math.sin(u * 18 - 抖 * 30) * .06 * 抖; 繩.放(j, P); 繩.染(j, j % 4 ? 粉 : 白, 1.8); } 繩.更(); };
    await 字收(t, .25, 手);
    /* 甩過去套住 */
    await 動(.45, (k, p) => { 圈.position.copy(弧(t, 手, 腰.clone().add(V(0, 高 * .5, 0)), k, .8)); 圈.scale.setScalar(R * 1.6 * (.3 + k * .7)); 圈.rotation.z = p * 8; 繩畫(p, 0); });
    await 動(.2, k => { 圈.position.lerpVectors(腰.clone().add(V(0, 高 * .5, 0)), 腰, k); 圈.scale.setScalar(R * (1.6 - k * .6)); 繩畫(1, 0); }, x => x * x);
    t.打(1.2);
    /* 用力一拉：繩子抖動 */
    await 動(.8, (k, p) => { 圈.scale.setScalar(R * (1 - Math.sin(p * 3.14) * .15)); 繩畫(1, Math.sin(p * 3.14)); for (let j = 0; j < 心形.n; j++) { const a = j / 心形.n * 6.283, x = 16 * Math.pow(Math.sin(a), 3), y = 13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a); 心形.放(j, 腰.clone().addScaledVector(t.右, x * .05 * s * (1 + p)).add(V(0, y * .05 * s * (1 + p) + .4, 0))); 心形.染(j, 粉, 2 * Math.sin(p * 3.14)); } 心形.更(); if (p > .6) { 淡(圈, (1 - p) * 2.5); 繩.material.opacity = (1 - p) * 2.5; } });
  }),

  /* 沉：深色鐵錨有藍色描邊，沉進漩渦 */
  沉: 魔('水', '落', '沉重船錨', '重重的船錨沉下去，咚！', async t => {
    const { THREE: T, V, 動, 心, 底 } = t, s = 級比(t) * 1.45, { 高 } = 敵大(t);
    /* 深鐵色＋亮藍描邊光：在亮背景、暗背景都看得出錨的形狀 */
    const 錨 = new T.Group(), 鐵 = 邊光(實材(t, '#4a5a72', { 金: .7, 粗: .35, 發: .14, 發色: '#6fa0d0' }), '#9fe8ff', 1.4);
    const 桿 = new T.Mesh(new T.CylinderGeometry(.08, .08, 1.6, 12), 鐵), 環 = new T.Mesh(new T.TorusGeometry(.2, .055, 10, 24), 鐵), 橫桿 = new T.Mesh(new T.CylinderGeometry(.06, .06, .8, 10), 鐵), 臂 = new T.Mesh(new T.TorusGeometry(.6, .085, 10, 28, Math.PI), 鐵), 尖g = new T.ConeGeometry(.13, .3, 10), 尖左 = new T.Mesh(尖g, 鐵), 尖右 = new T.Mesh(尖g, 鐵);
    環.position.y = 1; 橫桿.rotation.z = Math.PI / 2; 橫桿.position.y = .55; 臂.rotation.z = Math.PI; 臂.position.y = -.2; 尖左.position.set(-.6, -.12, 0); 尖左.rotation.z = .5; 尖右.position.set(.6, -.12, 0); 尖右.rotation.z = -.5; 錨.add(桿, 環, 橫桿, 臂, 尖左, 尖右);
    加(t, 錨);
    const 渦 = 貼片(t, 4 * 級比(t), 4 * 級比(t), 256, 256, (c, w, h) => { c.translate(w / 2, h / 2); for (let i = 0; i < 5; i++) { c.strokeStyle = `rgba(90,170,240,${.8 - i * .14})`; c.lineWidth = 9 - i; c.beginPath(); for (let a = 0; a < 10; a += .1) { const r = 10 + a * 11 + i * 4; c.lineTo(Math.cos(a + i * 1.2) * r, Math.sin(a + i * 1.2) * r); } c.stroke(); } }, { 強: 1, 亮加: true });
    渦.rotation.x = -Math.PI / 2; 渦.renderOrder = 2; 渦.position.copy(底).setY(t.地 + .03); 渦.scale.setScalar(.01);
    const 水 = 點群(t, 200, .22), 泡 = 點群(t, 60, .12), 藍 = new T.Color('#6fc8ff'), 白 = new T.Color('#e0f8ff'), 頂 = 限高(t, 心.clone().add(V(0, 3.2, 0)), 1.2 * s), 停 = 心.clone().add(V(0, -高 * .05, 0)).addScaledVector(t.前, -.5);
    錨.position.copy(頂); 錨.scale.setScalar(.01); 面向我(t, 錨);
    await Promise.all([字收(t, .25, 頂), 動(.35, (k, p) => { 錨.scale.setScalar(Math.max(.01, s * 衝出(k))); 錨.rotation.z = Math.sin(p * 6) * .15; 渦.scale.setScalar(衝出(k)); 渦.rotation.z = p * 3; })]);
    await 動(.3, (k, p) => { 錨.position.lerpVectors(頂, 停, k); 錨.rotation.z = Math.sin(p * 9) * .1 * (1 - k); 渦.rotation.z = 3 + p * 3; }, x => x * x * x);
    t.打(1.4);
    const 濺 = []; for (let i = 0; i < 水.n; i++) { const a = t.隨(0, 6.28); 濺.push([a, t.隨(.5, 2) * 級比(t), t.隨(2, 4)]); }
    await 動(.95, (k, p) => { 錨.position.copy(停).add(V(0, -p * p * 1.6, 0)); 淡(錨, 1 - Math.max(0, p - .55) * 2.2); 渦.rotation.z = 6 + p * 8; 淡(渦, 1 - Math.max(0, p - .4) * 1.7); 濺.forEach(([a, v, up], i) => { 水.放(i, 底.x + Math.cos(a) * v * p, t.地 + Math.max(.05, up * p - 5 * p * p), 底.z + Math.sin(a) * v * p); 水.染(i, i % 3 ? 藍 : 白, 1.6 * (1 - p)); }); 水.更(); for (let j = 0; j < 泡.n; j++) { const q = (j / 泡.n + p * 1.5) % 1; 泡.放(j, 錨.position.clone().add(V(Math.sin(j * 3) * .4, q * 1.6, Math.cos(j * 5) * .3))); 泡.染(j, 白, (1 - q) * (1 - p)); } 泡.更(); });
  }),

  /* 少：越變越少，剩一顆最強 */
  少: 魔('光', '射', '越少越強', '光球越變越少，剩一顆最強', async t => {
    const { THREE: T, V, 動, 心, 燈 } = t, s = 級比(t), n = 12;
    const 球 = 群(t, new T.SphereGeometry(.16, 16, 12), 光材(t, '#fff0a0', { 強: 1.5 }), n), 光 = 光球(t, '#ffe070', .1, 1.1), 尾 = 點群(t, 150, .22), 金 = new T.Color('#ffe070'), 起 = t.起.clone().lerp(心, .3);
    const 位 = i => 起.clone().addScaledVector(t.右, Math.cos(i / n * 6.283) * .9).add(V(0, Math.sin(i / n * 6.283) * .6, 0));
    await 字收(t, .2);
    /* 12 → 6 → 3 → 1：一邊合併一邊變大 */
    await 動(.5, (k, p) => { const 剩 = p < .3 ? 12 : p < .55 ? 6 : p < .8 ? 3 : 1; for (let i = 0; i < n; i++) { const 組 = Math.floor(i / (n / 剩)), 中 = 位((組 + .5) * (n / 剩)).lerp(起, 剩 === 1 ? 1 : 剩 === 3 ? .4 : 剩 === 6 ? .2 : 0), 合 = t.夾((p % .25) * 8, 0, 1); 球.擺(i, 位(i).lerp(中, p < .05 ? 0 : 合), null, s * (1 + (12 / 剩 - 1) * .25)); } 球.更(); 光.position.copy(起); 光.scale.setScalar(p > .8 ? (p - .8) * 8 * s : .01); }, x => x);
    球.visible = false;
    await 動(.18, k => { 光.position.lerpVectors(起, 心, k); for (let j = 0; j < 尾.n; j++) { 尾.放(j, 起.clone().lerp(心, k * j / 尾.n)); 尾.染(j, 金, 1.2); } 尾.更(); }, x => x * x);
    t.打(1.8); 燈.intensity = 40 * s; 燈.position.copy(心); const 韻 = 餘韻(t, 心, '#ffe070', 1.3 * s);
    await 動(.6, k => { 光.scale.setScalar(1.3 * s * (1 + k * .8)); 光.material.opacity = 1 - k; 尾.material.opacity = 1 - k; 燈.intensity = 40 * s * (1 - k); });
    await 韻;
  }),

  /* 沿：黃色摺紙船沿著藍色小河漂過去 */
  沿: 魔('水', '波', '沿河紙船', '小紙船沿著小河漂過去', async t => {
    const { THREE: T, V, 動, 底 } = t, s = 級比(t), { 我, 向, 長, 橫 } = 地路(t), 段 = 60;
    const 路 = u => 我.clone().addScaledVector(向, 長 * (.42 + u * .54)).addScaledVector(橫, Math.sin(u * 6 - 1.2) * 1 * (1 - u * .7)).setY(t.地 + .04);
    /* 河：有流動水紋的藍色帶子（兩岸淡白浪花） */
    const 河圖 = t.畫布圖(64, 256, (c, w, h) => { const g = c.createLinearGradient(0, 0, w, 0); g.addColorStop(0, 'rgba(220,245,255,0)'); g.addColorStop(.12, 'rgba(200,240,255,.9)'); g.addColorStop(.25, 'rgba(60,160,240,.85)'); g.addColorStop(.75, 'rgba(60,160,240,.85)'); g.addColorStop(.88, 'rgba(200,240,255,.9)'); g.addColorStop(1, 'rgba(220,245,255,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h); c.strokeStyle = 'rgba(230,250,255,.7)'; c.lineWidth = 3; for (let i = 0; i < 10; i++) { const x = 14 + (i * 23) % 36, y = (i * 53) % h; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 6, y + 10, x, y + 22); c.stroke(); } });
    河圖.wrapT = T.RepeatWrapping; 河圖.repeat.set(1, 5);
    const 河g = new T.PlaneGeometry(1, 1, 1, 段), HP = 河g.attributes.position, 河 = 加(t, new T.Mesh(河g, new T.MeshBasicMaterial({ map: 河圖, transparent: true, depthWrite: false, fog: false, side: T.DoubleSide, color: new T.Color(1.1, 1.1, 1.1) }))); 河.renderOrder = 2; 河.frustumCulled = false;
    const 鋪 = 到 => { for (let i = 0; i <= 段; i++) { const c = 路(Math.min(i / 段, 到)), w = .45 * s; HP.setXYZ(i * 2, c.x - 橫.x * w, c.y, c.z - 橫.z * w); HP.setXYZ(i * 2 + 1, c.x + 橫.x * w, c.y, c.z + 橫.z * w); } HP.needsUpdate = true; };
    /* 紙船：黃色船身＋橘色帆，摺痕用平面明暗表現，加白描邊光 */
    const 身g = new T.BufferGeometry(), k0 = [-.55, 0, 0], k1 = [.55, 0, 0], a0 = [-1, .35, -.28], a1 = [1, .35, -.28], b0 = [-1, .35, .28], b1 = [1, .35, .28];
    身g.setAttribute('position', new T.Float32BufferAttribute([k0, k1, a1, k0, a1, a0, k1, k0, b0, k1, b0, b1, a1, k1, b1, b0, k0, a0].flat(), 3)); 身g.computeVertexNormals();
    const 帆g = new T.BufferGeometry(); 帆g.setAttribute('position', new T.Float32BufferAttribute([-.6, .35, 0, .6, .35, 0, 0, 1.05, 0], 3)); 帆g.computeVertexNormals();
    const 船 = new T.Group(); 船.add(new T.Mesh(身g, 邊光(實材(t, '#ffd24a', { 發: .35, 粗: .7, side: T.DoubleSide, flatShading: true }), '#ffffff', .8)), new T.Mesh(帆g, 邊光(實材(t, '#ff7a4a', { 發: .35, 粗: .7, side: T.DoubleSide, flatShading: true }), '#ffffff', .8))); 加(t, 船); 船.scale.setScalar(.01);
    const 光 = 點群(t, 120, .12), 白 = new T.Color('#e8fbff');
    鋪(0);
    await 字收(t, .25, 路(0));
    await 動(.3, k => { 鋪(Math.max(.001, k)); 船.position.copy(路(0)); 船.scale.setScalar(Math.max(.01, .5 * s * k)); 河圖.offset.y = -k * .5; });
    let 打了 = false;
    await 動(.42, (k, p) => { const P = 路(k), Q = 路(Math.min(1, k + .02)); 船.position.copy(P).add(V(0, .02 + Math.sin(p * 20) * .03, 0)); 船.rotation.set(0, Math.atan2(t.cam.position.x - P.x, t.cam.position.z - P.z) + (Q.clone().sub(P).dot(t.右) > 0 ? .35 : -.35), Math.sin(p * 14) * .1); /* 側面朝我（稍微斜一點），看得到船身和帆；船頭跟著河往左或往右 */ 河圖.offset.y = -.5 - p * 1.5; for (let j = 0; j < 光.n; j++) { const u = (j / 光.n + p) % 1; 光.放(j, 路(u).addScaledVector(橫, Math.sin(j * 3.1) * .3 * s).add(V(0, .05, 0))); 光.染(j, 白, .6 * Math.sin(u * 3.14)); } 光.更(); if (!打了 && k > .85) { 打了 = true; t.打(1.2); } }, x => x * x);
    if (!打了) t.打(1.2);
    const a = 噴(t, 光, 底.clone().setY(t.地 + .4), 光.n, ['#5fc8ff', '#e0fbff', '#ffffff'], 3.5 * s, .8, 3);
    await 動(.55, (k, p) => { 船.position.y += .015; 船.rotation.z = Math.sin(p * 10) * .2; 淡(船, 1 - k); 淡(河, 1 - k); 河圖.offset.y = -2 - p; });
    await a;
  }),

  /* 然：灬 四把火忽然燒起來 */
  然: 魔('火', '升', '忽然四火', '灬是四把火，忽然一起燒起來', async t => {
    const { THREE: T, V, 動, 心, 底, 燈 } = t, s = 級比(t), { 寬 } = 敵大(t), 橫 = t.右.clone().setY(0).normalize(), 火們 = [];
    for (let i = 0; i < 4; i++) { const o = await t.取模('效_火', { 亮: 1.8, 色: '#ff8a1e', 染: .2, 加: true }); o.position.copy(底).addScaledVector(橫, (i - 1.5) * (寬 * .35 + .3)).addScaledVector(t.前.clone().setY(0).normalize(), -.6).setY(t.地); o.scale.setScalar(.01); 火們.push(o); }
    const 點 = 點群(t, 4, .9), 焰 = 點群(t, 260, .4, 霧圖), 黃 = new T.Color('#ffd040'), 紅 = new T.Color('#ff5a1a');
    await 字收(t, .25, 底.clone().setY(.4));
    /* 四個小火點一個一個亮 */
    await 動(.45, (k, p) => { 火們.forEach((o, i) => { const on = p > i * .22; 點.放(i, on ? o.position.clone().setY(t.地 + .2) : V(0, -99, 0)); 點.染(i, 黃, 2.5); }); 點.更(); });
    /* 忽然！一起竄高 */
    t.打(1.5); 燈.intensity = 90 * s; 燈.position.copy(心);
    const 焰點 = []; for (let j = 0; j < 焰.n; j++) 焰點.push([j % 4, t.隨(0, 1), t.隨(-.3, .3), t.隨(-.3, .3)]);
    await 動(.9, (k, p) => { 火們.forEach((o, i) => { o.scale.set(s * 1.1, s * 1.6 * 回彈(Math.min(1, p * 3)), s * 1.1); 淡(o, 1 - Math.max(0, p - .6) * 2.5); }); 點.visible = false; 焰點.forEach(([i, u, a, b], j) => { const q = (u + p * 2) % 1, o = 火們[i].position; 焰.放(j, o.x + a * (1 - q), t.地 + q * 2.6 * s, o.z + b * (1 - q)); 焰.染(j, q < .4 ? 黃 : 紅, 1.8 * (1 - q) * (1 - Math.max(0, p - .7) * 3.3)); }); 焰.更(); 燈.intensity = 90 * s * (1 - k * .8); });
  }),

  /* 紀：生日蛋糕 */
  紀: 魔('心', '召', '年紀蛋糕', '年紀大一歲！蛋糕蠟燭放煙火', async t => {
    const { THREE: T, V, 動, 心 } = t, s = 級比(t) * .65, n = 級數(t, 3, 1), 起 = t.起.clone().lerp(心, .35).add(V(0, -.2, 0));
    const 糕 = new T.Group(); 加(t, 糕, 起);
    const 下 = new T.Mesh(new T.CylinderGeometry(.55, .55, .35, 28), 實材(t, '#ffd0e0', { 發: .35 })), 上 = new T.Mesh(new T.CylinderGeometry(.38, .38, .3, 28), 實材(t, '#fffaf0', { 發: .35 })), 莓 = new T.Mesh(new T.TorusGeometry(.5, .05, 8, 28), 實材(t, '#ff4a6a', { 發: .4 }));
    上.position.y = .32; 莓.rotation.x = Math.PI / 2; 莓.position.y = .18; 糕.add(下, 上, 莓);
    const 燭 = new T.InstancedMesh(new T.CylinderGeometry(.03, .03, .22, 8), 實材(t, '#7fd0ff', { 發: .5 }), n), D = new T.Object3D(); for (let i = 0; i < n; i++) { const a = i / n * 6.283; D.position.set(Math.cos(a) * .2, .58, Math.sin(a) * .2); D.updateMatrix(); 燭.setMatrixAt(i, D.matrix); } 糕.add(燭);
    const 火 = 點群(t, n, .25), 煙 = 點群(t, 240, .3), 黃 = new T.Color('#ffd040');
    糕.scale.setScalar(.01);
    await Promise.all([字收(t, .25), 動(.3, k => { 糕.scale.setScalar(s * 回彈(k)); 糕.rotation.set(.3, k * 3, 0); })]);
    const 火位 = i => { const a = i / n * 6.283 + 糕.rotation.y; return 糕.position.clone().add(V(Math.cos(a) * .2 * s, (.58 + .16) * s, -Math.sin(a) * .2 * s)); };
    await 動(.35, (k, p) => { 糕.position.copy(弧(t, 起, 心.clone().lerp(起, .25).add(V(0, -.3, 0)), k, .5)); 糕.rotation.y = 3 + p * 2; for (let i = 0; i < n; i++) { 火.放(i, 火位(i)); 火.染(i, 黃, 2 + Math.sin(p * 30 + i)); } 火.更(); });
    /* 蠟燭變煙火，咻～碰！ */
    t.打(1.2);
    const 噴出 = []; for (let j = 0; j < 煙.n; j++) { const a = t.隨(0, 6.28), e = t.隨(.3, 1.4); 噴出.push([j % n, V(Math.cos(a) * Math.cos(e), Math.sin(e) + .6, Math.sin(a) * Math.cos(e)).multiplyScalar(t.隨(1.5, 3.2) * s), new T.Color().setHSL(t.隨(0, 1), 1, .65)]); }
    const 終 = 心.clone();
    await 動(.9, (k, p) => { 糕.position.lerp(終, .05); 淡(糕, 1 - Math.max(0, p - .5) * 2); 火.visible = false; 噴出.forEach(([i, d, c], j) => { const o = 火位(i); 煙.放(j, o.x + d.x * p, o.y + d.y * p - 2 * p * p, o.z + d.z * p); 煙.染(j, c, 2.2 * (1 - p)); }); 煙.更(); }, x => x);
  }),

  /* 竟：竟然！彈簧盒 */
  竟: 魔('聲', '召', '竟然彈簧盒', '竟然！盒子裡彈出大驚喜', async t => {
    const { THREE: T, V, 動, 心, 底 } = t, s = 級比(t), 橫 = t.前.clone().setY(0).normalize();
    const 位 = 底.clone().addScaledVector(橫, -1.3).setY(t.地 + .4 * s);
    const 盒圖 = t.畫布圖(128, 128, (c, w, h) => { c.fillStyle = '#7a3aff'; c.fillRect(0, 0, w, h); c.fillStyle = '#ffd34a'; for (let i = 0; i < 8; i++) c.fillRect(i * 16, 0, 8, h); c.fillStyle = '#ffffff'; c.font = 'bold 90px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.strokeStyle = '#ff3a8a'; c.lineWidth = 8; c.strokeText('?', 64, 68); c.fillText('?', 64, 68); });
    const 盒 = 加(t, new T.Mesh(new T.BoxGeometry(.8, .8, .8), new T.MeshStandardMaterial({ map: 盒圖, emissiveMap: 盒圖, emissive: new T.Color('#ffffff'), emissiveIntensity: .5, transparent: true })), 位); 面向我(t, 盒);
    const 蓋 = 加(t, new T.Mesh(new T.BoxGeometry(.86, .1, .86), 實材(t, '#ff3a8a', { 發: .4 })));
    const 彈g = new T.TubeGeometry(new T.CatmullRomCurve3(Array.from({ length: 60 }, (_, i) => V(Math.cos(i * .8) * .18, i / 59, Math.sin(i * .8) * .18))), 120, .025, 6), 彈 = 加(t, new T.Mesh(彈g, 實材(t, '#d8e4f0', { 金: .9, 粗: .2, 發: .3 })));
    const 驚 = 貼片(t, 1 * s, 1 * s, 256, 256, (c, w, h) => { c.translate(w / 2, h / 2); c.fillStyle = '#ffd84a'; c.strokeStyle = '#ff8a1e'; c.lineWidth = 8; c.beginPath(); for (let k = 0; k < 10; k++) { const a = k * Math.PI / 5 - Math.PI / 2, r = k % 2 ? 50 : 118; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.closePath(); c.fill(); c.stroke(); c.fillStyle = '#5a2a08'; for (const x of [-22, 22]) { c.beginPath(); c.arc(x, -6, 9, 0, 7); c.fill(); } c.beginPath(); c.ellipse(0, 26, 14, 18, 0, 0, 7); c.fill(); }, { 強: 1.05 });
    const 彩 = 點群(t, 200, .24); 盒.scale.setScalar(.01); 彈.visible = false; 驚.visible = false;
    await Promise.all([字收(t, .25, 位), 動(.3, k => { 盒.scale.setScalar(s * 回彈(k)); 蓋.position.copy(位).add(V(0, .45 * s, 0)); 蓋.scale.setScalar(s * 回彈(k)); 蓋.rotation.y = 盒.rotation.y; })]);
    await 動(.2, (k, p) => { 盒.rotation.z = Math.sin(p * 40) * .08; });
    /* 碰！彈出來 */
    彈.visible = 驚.visible = true; 彈.position.copy(位).add(V(0, .4 * s, 0));
    const 終 = 限高(t, 位.clone().addScaledVector(橫, .7).add(V(0, 1.5 * s, 0)), .6 * s);
    await 動(.22, k => { const 頂 = 位.clone().add(V(0, .4 * s, 0)).lerp(終, 回彈(k)); 彈.scale.set(s, Math.max(.01, 頂.distanceTo(彈.position)), s); 彈.quaternion.setFromUnitVectors(V(0, 1, 0), 頂.clone().sub(彈.position).normalize()); 驚.position.copy(頂); 朝鏡(t, 驚); 驚.scale.setScalar(.3 + k * .9); 蓋.position.copy(位).add(V(0, .45 * s + k * 1.5, 0)); 蓋.rotation.x = k * 5; }, x => x);
    t.打(1.3);
    const a = 噴(t, 彩, 終, 彩.n, ['#ffd84a', '#ff5fae', '#5fd0ff', '#a0ff70'], 4 * s, 1, 1.5);
    await 動(.7, (k, p) => { const 頂 = 終.clone().add(V(0, Math.sin(p * 20) * .15 * (1 - p), 0)); 彈.scale.y = 頂.distanceTo(彈.position); 驚.position.copy(頂); 驚.scale.setScalar(1.2 + Math.sin(p * 20) * .1); 淡(驚, 1 - Math.max(0, p - .5) * 2); 淡(盒, 1 - k); 淡(彈, 1 - k); 淡(蓋, 1 - k); });
    await a;
  }),
};

/* ═══════════ 第 4 課 ═══════════ */
const 第4課 = {
  /* 雪：一片超大雪花在敵人前面轉，炸成漫天大雪，把敵人埋進雪堆 */
  雪: 魔('冰', '落', '雪花紛飛', '下大雪了！大雪花飄下來，把敵人埋進雪堆', async t => {
    const { THREE: T, V, 動, 心 } = t, s = 級比(t), { 寬, 高 } = 敵大(t), n = 級數(t, 16, 4), 地 = 心.clone().setY(t.地);
    /* 一看就是雪花：六條主枝、每枝兩對小枝、中間六角形，淡藍光暈 */
    const 花圖 = t.畫布圖(256, 256, c => { c.translate(128, 128); c.lineCap = 'round'; c.lineJoin = 'round'; for (const [色, 粗, 糊] of [['rgba(150,215,255,.9)', 14, 18], ['#ffffff', 7, 4]]) { c.strokeStyle = 色; c.lineWidth = 粗; c.shadowColor = '#7fcfff'; c.shadowBlur = 糊; for (let i = 0; i < 6; i++) { c.save(); c.rotate(i * Math.PI / 3); c.beginPath(); c.moveTo(0, -20); c.lineTo(0, -112); for (const [y, l] of [[-50, 26], [-80, 20]]) { c.moveTo(0, y); c.lineTo(-l, y - l); c.moveTo(0, y); c.lineTo(l, y - l); } c.stroke(); c.restore(); } c.beginPath(); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3 + Math.PI / 6; c.lineTo(Math.cos(a) * 22, Math.sin(a) * 22); } c.closePath(); c.stroke(); } });
    const 大 = 加(t, new T.Mesh(new T.PlaneGeometry(1, 1), 圖材(t, 花圖, { 強: 1.05, 亮加: true })), 心.clone().add(V(0, 高 * .35, 0)).addScaledVector(t.前, -1.2)), 大尺 = (高 * .55 + .9) * s;
    const 花 = 群(t, new T.PlaneGeometry(1, 1), 圖材(t, 花圖, { 強: 1, 亮加: true }), n), 粉 = 點群(t, 200, .16), 白 = new T.Color('#eef8ff');
    /* 雪堆：凹凸的白色小山，從地面堆高，蓋住敵人的腳 */
    const 堆g = new T.SphereGeometry(1, 28, 10, 0, 6.283, 0, Math.PI / 2), 堆P = 堆g.attributes.position;
    for (let i = 0; i < 堆P.count; i++) { const v = new T.Vector3().fromBufferAttribute(堆P, i), k = 1 + .12 * Math.sin(v.x * 5 + v.z * 3) * Math.cos(v.z * 4 - v.x * 2) + .05 * Math.sin(v.x * 11); 堆P.setXYZ(i, v.x * k, v.y * k, v.z * k); }
    堆g.computeVertexNormals();
    const 堆 = 加(t, new T.Mesh(堆g, 邊光(實材(t, '#dfe9f5', { 發: .04, 粗: .95, 發色: '#cfe8ff' }), '#a8dcff', .45)), 地.clone()), 堆寬 = (寬 * .36 + .45) * s; 堆.scale.setScalar(.01);
    const 頂 = 限高(t, 心.clone().add(V(0, 4, 0)), .2).y, 落 = [], 雪粉 = [];
    for (let i = 0; i < n; i++) 落.push([t.隨(0, 6.28), t.隨(.4, 寬 * .6 + 1.6), t.隨(0, .35), t.隨(1.5, 4), t.隨(.45, .8)]);
    for (let j = 0; j < 粉.n; j++) 雪粉.push([t.隨(-3, 3), t.隨(-1.5, 1.5), t.隨(0, 1)]);
    const 下雪 = (p, 亮) => { 雪粉.forEach(([x, z, u], j) => { 粉.放(j, 心.x + x * s + Math.sin(p * 4 + j) * .15, 頂 - ((u + p * .7) % 1) * (頂 - t.地), 心.z + z); 粉.染(j, 白, 亮); }); 粉.更(); };
    /* 1. 大雪花轉著長出來（0.2 秒就看得到） */
    await Promise.all([字收(t, .25, 大.position), 動(.4, (k, p) => { 大.scale.setScalar(Math.max(.01, 大尺 * 回彈(k))); 大.quaternion.copy(t.cam.quaternion).multiply(new T.Quaternion().setFromAxisAngle(V(0, 0, 1), p * 3)); 下雪(p * .3, k); })]);
    /* 2. 大雪花碎成漫天大片雪花飄下來，雪堆越堆越高 */
    let 打了 = false;
    await 動(1.05, (k, p) => {
      const 大k = t.夾(p / .15, 0, 1); 大.scale.setScalar(Math.max(.01, 大尺 * (1 + 大k * .4))); 大.material.opacity = 1 - 大k; 大.quaternion.copy(t.cam.quaternion).multiply(new T.Quaternion().setFromAxisAngle(V(0, 0, 1), 3 + p * 4));
      落.forEach(([a, r, d, w, sz], i) => { const u = t.夾((p - d) / .6, 0, 1); if (u <= 0 || u >= 1) { 花.藏(i); return; } const P = 心.clone().add(V(Math.cos(a + u * w) * r * (1 - u * .5), 0, Math.sin(a + u * w) * r * (1 - u * .5))).setY(大.position.y + 1 - (大.position.y + 1 - t.地 - .3) * u); 花.擺(i, P, t.cam.quaternion.clone().multiply(new T.Quaternion().setFromAxisAngle(V(0, 0, 1), u * w)), sz * s); }); 花.更();
      下雪(.3 + p, 1.1);
      const c = t.夾((p - .2) / .55, 0, 1); 堆.scale.set(Math.max(.01, 堆寬 * 回彈(c)), Math.max(.01, (高 * .2 + .2) * c), Math.max(.01, 堆寬 * 回彈(c)));
      if (!打了 && p > .45) { 打了 = true; t.打(1.2); }
    }, x => x);
    await 動(.45, k => { 淡(堆, 1 - k); 粉.material.opacity = 1 - k; });
  }),

  /* 梨：大水梨跳出來，一刀劃過、擠出梨汁噴過去 */
  梨: 魔('水', '射', '水梨噴汁', '大水梨跳出來，梨汁噴過去', async t => {
    const { THREE: T, V, 動, 心, 起 } = t, s = 級比(t), 梨 = await 主角(t, '具_梨', 1.1 * s), 位 = 起.clone().lerp(心, .42).add(V(0, -.35, 0)), 汁 = 點群(t, 220, .13), 綠 = new T.Color('#c8f070'), 白 = new T.Color('#f0fff0');
    const 刀 = 加(t, new T.Mesh(new T.PlaneGeometry(2.2, .06), 光材(t, '#e8fff0', { 強: 1.1, map: 束圖 }))); 刀.visible = false; 梨.position.copy(位); 面向我(t, 梨); const y0 = 梨.rotation.y;
    await Promise.all([字收(t, .25, 位), 動(.35, k => { 定大(梨, 回彈(k)); 梨.position.copy(位).add(V(0, Math.sin(k * 3.14) * .5, 0)); 梨.rotation.y = y0 + (1 - 衝出(k)) * 6; })]);
    刀.visible = true; 刀.position.copy(位).addScaledVector(t.前, -.5); 朝鏡(t, 刀); 刀.rotateZ(Math.PI / 2 - .25);
    await 動(.12, k => { 刀.scale.set(1, 1 + k * 2, 1); 刀.material.opacity = 1 - k; 定大(梨, 1 + k * .08); });
    const 噴點 = []; for (let i = 0; i < 汁.n; i++) 噴點.push([t.隨(0, 1), t.隨(-.15, .15), t.隨(-.15, .15)]);
    let 打了 = false; const 口 = () => 梨.position.clone().add(V(0, 半高(梨) * .7, 0));
    await 動(.85, (k, p) => { const 擠 = Math.sin(Math.min(1, p * 2.5) * 3.14), b = 梨.userData.比; 梨.scale.set(b * (1 + 擠 * .18), b * (1 - 擠 * .22), b * (1 + 擠 * .18)); const 長 = Math.min(1, p * 2.2); 噴點.forEach(([u, a, c], i) => { const q = ((u + p * 2) % 1) * 長, P = 弧(t, 口(), 心, q, .8); 汁.放(i, P.x + a * q * 3, P.y + c * q * 3, P.z + a); 汁.染(i, i % 5 ? 綠 : 白, .65 * Math.min(1, q * 4) * (1 - Math.max(0, p - .75) * 4)); }); 汁.更(); if (!打了 && 長 >= 1) { 打了 = true; t.打(.6); } if (p > .6) 淡(梨, (1 - p) * 2.5); });
    await 動(.2, k => { 汁.material.opacity = 1 - k; });
  }),

  /* 夜：夜空罩下來 */
  夜: 魔('影', '環', '夜幕星空', '天黑了！夜空和星星罩下來', async t => {
    const { THREE: T, V, 動, 心, 底 } = t, s = 級比(t), { 寬 } = 敵大(t), R = (寬 * .55 + 1.1) * s, 地 = 底.clone().setY(t.地);
    const 幕 = 加(t, new T.Mesh(new T.SphereGeometry(1, 32, 16, 0, 6.283, 0, Math.PI / 2), new T.MeshBasicMaterial({ color: '#101a50', transparent: true, opacity: 0, side: T.DoubleSide, depthWrite: false, fog: false })), 地);
    const 星 = 點群(t, 260, .22), 月 = await t.取模('具_月', { 置中: true, 亮: 1.6, 色: '#fff3b0', 染: .3 }), 黃 = new T.Color('#fff3b0'), 藍 = new T.Color('#b0d0ff');
    幕.scale.setScalar(.01); 月.scale.setScalar(.01); const 月位 = 限高(t, 地.clone().add(V(0, R * .85, 0)).addScaledVector(t.右, R * .45), .5);
    const 點們 = []; for (let j = 0; j < 星.n; j++) { const a = t.隨(0, 6.28), e = t.隨(.1, 1.4); 點們.push([V(Math.cos(a) * Math.cos(e), Math.sin(e) * .9, Math.sin(a) * Math.cos(e)), t.隨(0, 6)]); }
    await 字收(t, .25, 心);
    await 動(.45, (k, p) => { 幕.scale.set(R * 衝出(k), R * .9 * 衝出(k), R * 衝出(k)); 幕.material.opacity = .62 * k; 點們.forEach(([d, ph], j) => { 星.放(j, 地.clone().addScaledVector(d, R * .95 * 衝出(k))); 星.染(j, j % 3 ? 黃 : 藍, (1 + Math.sin(p * 20 + ph)) * k); }); 星.更(); 月.position.copy(月位); 月.scale.setScalar(.55 * s * 衝出(k)); 面向我(t, 月); });
    let 打了 = false;
    await 動(.9, (k, p) => { const c = t.夾(p / .35, 0, 1); 點們.forEach(([d, ph], j) => { 星.放(j, 地.clone().addScaledVector(d, R * .95 * (1 - 衝出(c) * .5)).lerp(心, c * c * .85)); 星.染(j, j % 3 ? 黃 : 藍, 1.5 * (1 - Math.max(0, p - .6) * 2.5)); }); 星.更(); 幕.material.opacity = .62 * (1 - Math.max(0, p - .4) * 1.6); 月.rotation.z = p * 2; 淡(月, 1 - Math.max(0, p - .6) * 2.5); if (!打了 && p > .33) { 打了 = true; t.打(1.1); } });
  }),

  /* 卻：光牆推過去，往後退 */
  卻: 魔('力', '射', '退退光牆', '光牆推過去，敵人只好往後退', async t => {
    const { THREE: T, V, 動, 心, 底 } = t, s = 級比(t), { 寬, 高 } = 敵大(t), { 我, 向, 長, 橫 } = 地路(t);
    const 牆 = 貼片(t, (寬 + .5) * s, 高 * .85, 256, 256, (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(255,200,120,.05)'); g.addColorStop(.5, 'rgba(255,180,80,.5)'); g.addColorStop(1, 'rgba(255,200,120,.2)'); c.fillStyle = g; c.fillRect(0, 0, w, h); c.strokeStyle = '#fff3c0'; c.lineWidth = 14; c.lineJoin = 'round'; c.lineCap = 'round'; c.shadowColor = '#ffb040'; c.shadowBlur = 16; for (const y of [90, 150, 210]) { c.beginPath(); c.moveTo(w / 2 - 60, y); c.lineTo(w / 2, y - 45); c.lineTo(w / 2 + 60, y); c.stroke(); } c.strokeRect(8, 8, w - 16, h - 16); }, { 強: .9, 亮加: true });
    const 痕 = 群(t, new T.PlaneGeometry(.1, 1), 光材(t, '#ffcf80', { 強: 1.4 }), 6); 痕.renderOrder = 2;
    const 起點 = 我.clone().addScaledVector(向, 長 * .72).setY(t.地 + 高 * .48), 撞 = 底.clone().addScaledVector(向, -(寬 * .4 + .2)).setY(t.地 + 高 * .48), 終點 = 底.clone().addScaledVector(向, 1.2).setY(t.地 + 高 * .48);
    牆.position.copy(起點); 朝鏡(t, 牆); 牆.scale.setScalar(.01);
    await Promise.all([字收(t, .25, 起點), 動(.3, k => 牆.scale.setScalar(衝出(k)))]);
    await 動(.35, k => { 牆.position.lerpVectors(起點, 撞, k); }, x => x * x);
    t.打(1.5);
    const 角 = Math.atan2(向.x, 向.z);
    await 動(.8, (k, p) => { 牆.position.lerpVectors(撞, 終點, 衝出(Math.min(1, p * 2))); 淡(牆, 1 - Math.max(0, p - .4) * 1.7); for (let i = 0; i < 6; i++) { const x = (i - 2.5) / 2.5 * 寬 * .45, L = 1.6 * 衝出(Math.min(1, p * 2.5)); 痕.擺(i, 底.clone().addScaledVector(橫, x).addScaledVector(向, L / 2 - .2).setY(t.地 + .03), [-Math.PI / 2, 0, 角], [s, L, 1]); } 痕.更(); 痕.material.opacity = 1 - p; });
  }),

  /* 冷：冷風吹，冰晶長出來 */
  冷: 魔('冰', '環', '冷風冰封', '冷風呼呼吹，把敵人凍成冰', async t => {
    const { THREE: T, V, 動, 心, 起 } = t, s = 級比(t), { 寬, 高 } = 敵大(t), n = 級數(t, 10, 4);
    const 風 = 點群(t, 280, .22), 晶 = 群(t, new T.OctahedronGeometry(.3, 0), 邊光(實材(t, '#8cc8f0', { 發: .12, 粗: .15, 金: .4, 發色: '#4a9ad0', opacity: .9, flatShading: true }), '#e0f6ff', 1.1, 2), n), 白 = new T.Color('#c0e4ff'), 藍 = new T.Color('#4aa8f0');
    const 軸 = 心.clone().sub(起), 長 = 軸.length(); 軸.normalize(); const 側 = t.右, 上 = V(0, 1, 0);
    const 粒 = []; for (let j = 0; j < 風.n; j++) 粒.push([t.隨(0, 1), t.隨(0, 6.28), t.隨(.2, .6)]);
    const 晶位 = []; for (let i = 0; i < n; i++) { const a = i / n * 6.283 + t.隨(-.2, .2), y = t.隨(.1, .85); 晶位.push([心.clone().add(V(Math.cos(a) * 寬 * .42, (y - .5) * 高, Math.sin(a) * 寬 * .42)), new T.Quaternion().setFromUnitVectors(上, V(Math.cos(a), t.隨(.2, .8), Math.sin(a)).normalize()), t.隨(.8, 1.3)]); }
    await 字收(t, .25);
    let 打了 = false;
    await 動(.75, (k, p) => { 粒.forEach(([u, a, r], j) => { const q = (u + p * 1.6) % 1, P = 起.clone().addScaledVector(軸, q * 長), 轉 = a + q * 14, rr = r * (1 - q * .4) * s; P.addScaledVector(側, Math.cos(轉) * rr).addScaledVector(上, Math.sin(轉) * rr); 風.放(j, P); 風.染(j, j % 3 ? 白 : 藍, .85 * (1 - q * .5)); }); 風.更(); const c = t.夾((p - .4) / .5, 0, 1); 晶位.forEach(([P, Q, m], i) => 晶.擺(i, P, Q, [s * m * .9 * c, s * m * 2.4 * 回彈(c), s * m * .9 * c])); 晶.更(); if (!打了 && p > .55) { 打了 = true; t.打(.8); } }, x => x);
    /* 喀啦！冰晶碎開 */
    await 動(.55, (k, p) => { 晶位.forEach(([P, Q, m], i) => { const d = P.clone().sub(心).normalize(); 晶.擺(i, P.clone().addScaledVector(d, p * 1.5).add(V(0, -p * p * 1.5, 0)), Q, [s * m * .9, s * m * 2.4 * (1 - p * .5), s * m * .9]); }); 晶.更(); 晶.material.opacity = .85 * (1 - k); 風.material.opacity = 1 - k; });
  }),

  /* 冬：雪堆長出雪人，丟雪球 */
  冬: 魔('冰', '召', '雪人丟雪球', '冬天到了，雪人丟雪球', async t => {
    const { THREE: T, V, 動, 心, 底 } = t, s = 級比(t), { 寬 } = 敵大(t), { 向, 橫 } = 地路(t), 人 = await 主角(t, '具_雪人', 1.9 * s), n = 級數(t, 2, 1);
    const 站 = 底.clone().addScaledVector(橫, -(寬 * .5 + 1.1)).addScaledVector(向, -.9).setY(t.地); 人.position.copy(站); 人.rotation.y = Math.atan2(心.x - 站.x, 心.z - 站.z);
    const 球們 = 群(t, new T.IcosahedronGeometry(.2, 2), 邊光(實材(t, '#f4faff', { 發: .15, 粗: .9, 發色: '#cfeaff' }), '#a0d8ff', .6), n), 雪 = 點群(t, 240, .2), 地雪 = 點群(t, 80, .35, 霧圖), 白 = new T.Color('#eaf6ff');
    await 字收(t, .25, 站.clone().setY(t.地 + 1));
    /* 雪堆噗地長出雪人 */
    await 動(.35, (k, p) => { const b = 人.userData.比; 人.scale.set(b * Math.max(.01, 回彈(k)), b * Math.max(.01, 衝出(k)), b * Math.max(.01, 回彈(k))); for (let j = 0; j < 地雪.n; j++) { const a = j * 2.4, r = .3 + k * .9; 地雪.放(j, 站.x + Math.cos(a) * r, t.地 + .1 + (j % 3) * .06, 站.z + Math.sin(a) * r); 地雪.染(j, 白, .5 * (1 - k)); } 地雪.更(); });
    const 手 = () => 站.clone().add(V(0, 人.userData.尺.y * 人.scale.y * .6, 0)).addScaledVector(橫, .35 * s);
    let 打了 = false;
    await 動(.85, (k, p) => { 人.rotation.z = Math.sin(p * 20) * .05; for (let i = 0; i < n; i++) { const u = t.夾((p - i * .14) / .45, 0, 1); if (u <= 0 || u >= 1) { 球們.藏(i); continue; } 球們.擺(i, 弧(t, 手(), 心.clone().add(V((i - (n - 1) / 2) * .3, 0, 0)), u, 1.1), [u * 8, u * 5, 0], s * 1.2); } 球們.更(); if (!打了 && p > .45) { 打了 = true; t.打(.9); 噴(t, 雪, 心, 雪.n, ['#e8f4ff', '#cfeaff', '#a8d8ff'], 3.5 * s, .8, 2); } if (p > .7) 淡(人, (1 - p) * 3.3); }, x => x);
    await t.停(.15);
  }),

  /* 臺：舞臺燈光打下來 */
  臺: 魔('光', '召', '閃亮舞臺', '舞臺升起來，燈光打在敵人身上', async t => {
    const { THREE: T, V, 動, 心, 底, 燈 } = t, s = 級比(t), { 寬, 高 } = 敵大(t), { 向, 橫 } = 地路(t), R = (寬 * .42 + .4) * s;
    const 臺 = 加(t, new T.Mesh(new T.CylinderGeometry(R, R * 1.05, .3, 40), 實材(t, '#7a2a4a', { 發: .3, 粗: .6 })), 底.clone().setY(t.地 - .2)), 邊 = 光環(t, R * 1.02, .08, '#ffd870', 2); 邊.rotation.x = -Math.PI / 2; 邊.renderOrder = 2; 邊.visible = false;
    const 幕 = 貼片(t, (寬 + 3) * s, (高 + 1.2), 512, 256, (c, w, h) => { const g = c.createLinearGradient(0, 0, w, 0); for (let i = 0; i <= 12; i++) g.addColorStop(i / 12, i % 2 ? '#a01830' : '#d0304a'); c.fillStyle = g; c.fillRect(0, 0, w, h); c.fillStyle = '#ffd34a'; c.fillRect(0, 0, w, 26); for (let x = 0; x < w; x += 24) { c.beginPath(); c.moveTo(x, 26); c.lineTo(x + 12, 46); c.lineTo(x + 24, 26); c.fill(); } const r = c.createRadialGradient(w / 2, h * .6, 10, w / 2, h * .6, w * .45); r.addColorStop(0, 'rgba(255,240,200,.45)'); r.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = r; c.fillRect(0, 0, w, h); }, { 強: 1 });
    幕.position.copy(底).addScaledVector(向, 寬 * .6 + .9).setY(t.地 + (高 + 1.2) / 2); 面向我(t, 幕); 幕.scale.set(1, .01, 1);
    const n = 3, 束們 = [], 頂們 = []; for (let i = 0; i < n; i++) { const 頂 = 限高(t, 底.clone().addScaledVector(橫, (i - 1) * 2.6).addScaledVector(向, -1).setY(6), .2); 頂們.push(頂); const b = 光柱(t, .12, 頂.distanceTo(心) + .8, i === 1 ? '#fff3c0' : i ? '#ffb0e0' : '#a0d8ff', 1.1, .9 * s); b.position.copy(頂); b.quaternion.setFromUnitVectors(V(0, 1, 0), 心.clone().add(V(0, -高 * .3, 0)).sub(頂).normalize()); b.scale.set(1, .01, 1); 束們.push(b); }
    const 亮片 = 點群(t, 200, .2), 金 = new T.Color('#ffe9a0');
    await Promise.all([字收(t, .25, 底.clone().setY(t.地 + .5)), 動(.35, k => { 臺.position.y = t.地 - .2 + .3 * 衝出(k); 幕.scale.set(1, 衝出(k), 1); 幕.position.y = t.地 + (高 + 1.2) * 衝出(k) / 2; })]);
    邊.visible = true; 邊.position.copy(底).setY(t.地 + .12);
    let 打了 = false;
    await 動(.95, (k, p) => { 束們.forEach((b, i) => { const u = t.夾(p * 3 - i * .3, 0, 1); b.scale.set(1, 衝出(u), 1); 淡(b, u * (1 - Math.max(0, p - .7) * 3.3)); }); for (let j = 0; j < 亮片.n; j++) { const a = j * 2.4 + p * 2; 亮片.放(j, 心.x + Math.cos(a) * R * (j % 5) / 4, t.地 + 高 * 1.2 - ((j / 亮片.n + p) % 1) * 高 * 1.2, 心.z + Math.sin(a) * R * (j % 5) / 4); 亮片.染(j, 金, p > .3 ? 1.5 : 0); } 亮片.更(); if (!打了 && p > .3) { 打了 = true; t.打(1.1); 燈.intensity = 60 * s; 燈.position.copy(心); } 燈.intensity *= .95; 邊.material.opacity = 1 - Math.max(0, p - .6) * 2.5; });
    await 動(.35, k => { 淡(臺, 1 - k); 淡(幕, 1 - k); 臺.position.y = t.地 + .1 - k * .3; });
  }),

  /* 季：四季繞一圈 */
  季: 魔('時', '環', '四季輪轉', '春夏秋冬四個季節繞一圈', async t => {
    const { THREE: T, V, 動, 心 } = t, s = 級比(t), { 寬 } = 敵大(t), 表 = 表情圖(t, ['🌸', '☀️', '🍁', '❄️']), R = (寬 * .35 + .6) * s, 色們 = ['#ff9ad0', '#ffd34a', '#ff7a2a', '#a8e4ff'];
    const 片們 = [0, 1, 2, 3].map(i => 格片(t, 表, i, .9 * s, .9 * s, { 強: 1.15 })), 尾 = 點群(t, 4 * 60, .22), 爆 = 點群(t, 160, .26);
    const 位 = (i, a, r) => 心.clone().addScaledVector(t.右, Math.cos(a + i * Math.PI / 2) * r).add(V(0, Math.sin(a + i * Math.PI / 2) * r * .75, 0)).addScaledVector(t.前, -.6);
    片們.forEach(o => o.scale.setScalar(.01));
    await 字收(t, .25, 心);
    const 跡 = [[], [], [], []];
    await 動(.6, (k, p) => { 片們.forEach((o, i) => { const P = 位(i, p * 6.283, R * Math.min(1, p * 4)); o.position.copy(P); 朝鏡(t, o); o.scale.setScalar(Math.min(1, p * 5)); 跡[i].push(P.clone()); for (let j = 0; j < 60; j++) { const q = 跡[i][Math.max(0, 跡[i].length - 1 - (j >> 1))]; 尾.放(i * 60 + j, q); 尾.染(i * 60 + j, 色們[i], 1.8 * (1 - j / 60)); } }); 尾.更(); }, x => x);
    await 動(.15, (k, p) => 片們.forEach((o, i) => { o.position.copy(位(i, 6.283 + p, R * (1 - k))); 朝鏡(t, o); }), x => x * x);
    t.打(1.4); 片們.forEach(o => o.visible = false); 尾.visible = false;
    await 噴(t, 爆, 心, 爆.n, 色們, 4.5 * s, .8, 1);
  }),

  /* 相：互相擊掌 */
  相: 魔('心', '波', '互相擊掌', '你一下我一下，互相擊掌', async t => {
    const { THREE: T, V, 動, 心, 前 } = t, s = 級比(t), 表 = 表情圖(t, ['👉', '👈', '🤝']);
    const 左 = 格片(t, 表, 0, 1 * s, 1 * s), 右 = 格片(t, 表, 1, 1 * s, 1 * s), 握 = 格片(t, 表, 2, 1.6 * s, 1.6 * s), 環 = 光環(t, 1, .12, '#ff9ad0', 2), 心形 = 點群(t, 80, .35), 尾 = 點群(t, 160, .2), 粉 = new T.Color('#ff9ad0');
    const 中 = 心.clone().addScaledVector(前.clone().setY(0).normalize(), -1).add(V(0, .2, 0)); 握.visible = 環.visible = false;
    const 從 = d => 中.clone().addScaledVector(t.右, d * 2.6 * s).add(V(0, .3, 0));
    await 字收(t, .25, 中);
    await 動(.45, k => { [左, 右].forEach((o, i) => { const P = 從(i ? 1 : -1).lerp(中, 衝出(k)); o.position.copy(P).addScaledVector(t.右, (i ? 1 : -1) * .35 * s); 朝鏡(t, o); for (let j = 0; j < 80; j++) { 尾.放(i * 80 + j, 從(i ? 1 : -1).lerp(中, 衝出(k) * j / 80)); 尾.染(i * 80 + j, i ? '#8fd8ff' : '#ffb0d8', 1.4 * j / 80); } }); 尾.更(); }, x => x * x);
    /* 啪！ */
    t.打(1.2); 左.visible = 右.visible = false; 握.visible = 環.visible = true; 握.position.copy(中); 環.position.copy(中); 朝鏡(t, 環);
    await 動(.85, (k, p) => { 握.scale.setScalar(回彈(Math.min(1, p * 3))); 朝鏡(t, 握); 握.rotateZ(Math.sin(p * 25) * .1 * (1 - p)); 環.scale.setScalar(.3 + p * 2.5 * s); 環.material.opacity = 1 - p; 尾.material.opacity = 1 - k; for (let j = 0; j < 心形.n; j++) { const a = j / 心形.n * 6.283, x = 16 * Math.pow(Math.sin(a), 3), y = 13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a); 心形.放(j, 中.clone().addScaledVector(t.右, x * .05 * s * (.5 + p)).add(V(0, y * .05 * s * (.5 + p), 0))); 心形.染(j, 粉, 2 * Math.sin(p * 3.14)); } 心形.更(); 淡(握, 1 - Math.max(0, p - .6) * 2.5); });
  }),

  /* 反：鏡盾擋在我前面，把壞光球反彈回去 */
  反: 魔('光', '盾', '反彈鏡盾', '壞光球飛過來，我面前的鏡盾把它反彈回去', async t => {
    const { THREE: T, V, 動, 心 } = t, 中 = 我前(t, 1.75, 0, -.2), R = .52;
    const 鏡圖 = t.畫布圖(256, 256, (c, w, h) => { const g = c.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#f4fbff'); g.addColorStop(.35, '#9fb8d0'); g.addColorStop(.5, '#ffffff'); g.addColorStop(.62, '#8aa4c0'); g.addColorStop(1, '#dfeaf5'); c.fillStyle = g; c.beginPath(); c.arc(w / 2, h / 2, w / 2, 0, 7); c.fill(); c.globalAlpha = .55; c.fillStyle = '#fff'; c.beginPath(); c.moveTo(40, 96); c.lineTo(96, 40); c.lineTo(114, 56); c.lineTo(56, 114); c.fill(); c.beginPath(); c.moveTo(72, 136); c.lineTo(136, 72); c.lineTo(146, 82); c.lineTo(82, 146); c.fill(); });
    const 鏡 = 加(t, new T.Mesh(new T.CircleGeometry(R, 48), new T.MeshBasicMaterial({ map: 鏡圖, transparent: true, opacity: .5, depthWrite: false, fog: false })), 中), 框 = 加(t, new T.Mesh(new T.TorusGeometry(R, .045, 10, 56), 邊光(實材(t, '#e8c050', { 金: .9, 粗: .25, 發: .35 }), '#fff0b0', .9)), 中), 組 = [鏡, 框];
    組.forEach(o => { 朝鏡(t, o); o.scale.setScalar(.01); });
    const 盾 = 護盾(t, '#a0e8ff', R + .14, 1.8, -.2, .9), 球材 = 實材(t, '#3a1050', { 發: .7, 發色: '#a040ff' }), 壞 = 加(t, new T.Mesh(new T.SphereGeometry(.15, 20, 14), 球材)), 暈 = 光球(t, '#b060ff', .6, 1), 閃 = 光環(t, .3, .06, '#ffffff', 1.3), 尾 = 點群(t, 90, .1), 紫 = new T.Color('#c080ff'), 金 = new T.Color('#fff0a0');
    壞.visible = 暈.visible = 閃.visible = false;
    const 擋 = 中.clone().addScaledVector(t.前, .12), 拖 = (P, 從, c) => { for (let j = 0; j < 尾.n; j++) { const q = j / 尾.n; 尾.放(j, P.clone().lerp(從, q * .25).add(V(Math.sin(j * 7) * .04, Math.cos(j * 5) * .04, 0))); 尾.染(j, c, 1.2 * (1 - q)); } 尾.更(); };
    await Promise.all([字收(t, .25, 中), 動(.35, k => { const u = Math.max(.01, 回彈(k)); 組.forEach(o => o.scale.setScalar(u)); 盾.開(衝出(k)); })]);
    壞.visible = 暈.visible = true;
    await 動(.3, k => { const P = 心.clone().lerp(擋, k); 壞.position.copy(P); 暈.position.copy(P); 拖(P, 心, 紫); }, x => x * x);
    /* 鏘！反彈，壞球變成金光球 */
    閃.visible = true; 閃.position.copy(擋); 朝鏡(t, 閃); 球材.color.set('#fff0a0'); 球材.emissive.set('#ffb030'); 暈.material.color.set('#ffd060');
    await 動(.26, k => { const P = 擋.clone().lerp(心, k); 壞.position.copy(P); 暈.position.copy(P); 拖(P, 擋, 金); 閃.scale.setScalar(1 + k * 3); 閃.material.opacity = 1 - k; 朝鏡(t, 鏡); 鏡.rotateZ(Math.sin(k * 30) * .05 * (1 - k)); }, x => x * x);
    t.打(.7); 壞.visible = 暈.visible = false;
    const a = 噴(t, 尾, 心, 尾.n, ['#fff0a0', '#ffd060', '#ffffff'], 3, .6, 1);
    await 動(.7, (k, p) => { 盾.material.opacity = .9 + Math.sin(p * 12) * .1; if (p > .4) { const f = 1 - (p - .4) / .6; 組.forEach(o => 淡(o, f)); 盾.material.opacity = f; } });
    await a;
  }),

  /* 煙：煙火在天上開花 */
  煙: 魔('火', '升', '煙火綻放', '咻～碰！煙火在天上開花', async t => {
    const { THREE: T, V, 動, 心, 底 } = t, s = 級比(t), { 寬, 高 } = 敵大(t), n = 級數(t, 3, 1), 尾數 = 12, 爆數 = 60;
    const 點 = 點群(t, n * (尾數 + 爆數), .26), 色們 = ['#ff6a8a', '#ffd34a', '#6ad0ff', '#a0ff70', '#c08aff', '#ff9a3a'];
    const 發 = []; for (let i = 0; i < n; i++) { const a = i / n * 6.283 + .5, 下 = 底.clone().add(V(Math.cos(a) * (寬 * .5 + .7), 0, Math.sin(a) * (寬 * .5 + .7))).setY(t.地), 上 = 限高(t, 下.clone().setY(t.地 + 高 + 1.2 + (i % 2) * .6), .6); 發.push([下, 上, i * .08, 色們[i % 6], []]); for (let j = 0; j < 爆數; j++) { const u = t.隨(0, 6.28), v = Math.acos(t.隨(-1, 1)); 發[i][4].push(V(Math.sin(v) * Math.cos(u), Math.cos(v), Math.sin(v) * Math.sin(u)).multiplyScalar(t.隨(.8, 1.2))); } }
    await 字收(t, .25, 底.clone().setY(t.地 + .3));
    let 打了 = false;
    await 動(1.15, (k, p) => { 發.forEach(([下, 上, d, c, 方], i) => { const b = i * (尾數 + 爆數), u = t.夾((p - d) / .3, 0, 1), e = t.夾((p - d - .3) / .55, 0, 1); for (let j = 0; j < 尾數; j++) { if (u <= 0 || u >= 1) { 點.藏(b + j); continue; } 點.放(b + j, 下.clone().lerp(上, Math.max(0, u - j * .025)).add(V(t.隨(-.03, .03), 0, 0))); 點.染(b + j, '#fff0c0', 2 * (1 - j / 尾數)); } for (let j = 0; j < 爆數; j++) { if (e <= 0) { 點.藏(b + 尾數 + j); continue; } const r = 衝出(e) * 1.3 * s; 點.放(b + 尾數 + j, 上.clone().addScaledVector(方[j], r).add(V(0, -e * e * 1.2, 0))); 點.染(b + 尾數 + j, c, 2.2 * (1 - e)); } }); 點.更(); if (!打了 && p > .5) { 打了 = true; t.打(1.2); } }, x => x);
  }),

  /* 火：地面裂開，大火柱衝上天（全部字裡最有氣勢的之一） */
  火: 魔('火', '射', '烈焰升騰', '地面裂開，大火柱轟一聲衝上天，火星四散', async t => {
    const { THREE: T, V, 動, 心, 底, 燈 } = t, s = 級比(t), { 寬, 高 } = 敵大(t), R = (寬 * .22 + .32) * s, 地 = 底.clone().setY(t.地), H = Math.max(高 + 1.5, (限高(t, 底.clone().setY(9), 0).y - t.地) * 1.12); /* 火柱頂端收尖的地方剛好落在畫面上緣 */
    /* 裂縫：中心往外 11 條鋸齒裂痕，外面橘紅光暈、裡面金黃亮線 */
    const 裂圖 = t.畫布圖(256, 256, (c, w, h) => { c.translate(w / 2, h / 2); c.lineCap = 'round'; c.lineJoin = 'round'; let r; const 亂 = () => (r = (r * 9301 + 49297) % 233280) / 233280; for (const [色, 粗, 糊] of [['rgba(255,80,10,.9)', 10, 18], ['rgba(255,210,110,1)', 3, 6]]) { r = 11; c.strokeStyle = 色; c.lineWidth = 粗; c.shadowColor = '#ff4000'; c.shadowBlur = 糊; for (let i = 0; i < 11; i++) { let a = i / 11 * 6.283 + 亂() * .4, x = 0, y = 0; c.beginPath(); c.moveTo(0, 0); for (let k = 0; k < 7; k++) { a += (亂() - .5) * .8; x += Math.cos(a) * 17; y += Math.sin(a) * 17; c.lineTo(x, y); } c.stroke(); } } c.shadowBlur = 0; const g = c.createRadialGradient(0, 0, 0, 0, 0, 64); g.addColorStop(0, 'rgba(255,170,60,.85)'); g.addColorStop(1, 'rgba(255,60,0,0)'); c.fillStyle = g; c.fillRect(-64, -64, 128, 128); });
    /* 火焰紋：一朵朵下圓上尖的火苗（外紅、中橘、芯金黃，柔邊），上下左右都畫一份，貼圖接縫看不出來；往上捲動就像火一直往上竄 */
    const 焰圖 = t.畫布圖(256, 256, (c, w, h) => { let r = 5; const 亂 = () => (r = (r * 9301 + 49297) % 233280) / 233280;
      const 苗 = (x, y, 寬, 高) => { for (const dx of [-w, 0, w]) for (const dy of [-h, 0, h]) { const X = x + dx, Y = y + dy; if (X < -寬 * 2 || X > w + 寬 * 2 || Y < -高 || Y > h + 高) continue; for (const [色, 透, k] of [['210,40,0', .5, 1], ['255,130,20', .6, .68], ['255,230,120', .75, .36]]) { const g = c.createRadialGradient(X, Y - 高 * k * .3, 0, X, Y - 高 * k * .3, 高 * k * .7); g.addColorStop(0, `rgba(${色},${透})`); g.addColorStop(1, `rgba(${色},0)`); c.fillStyle = g; c.beginPath(); c.moveTo(X - 寬 * k, Y); c.bezierCurveTo(X - 寬 * k, Y - 高 * k * .5, X, Y - 高 * k * .7, X, Y - 高 * k); c.bezierCurveTo(X, Y - 高 * k * .7, X + 寬 * k, Y - 高 * k * .5, X + 寬 * k, Y); c.arc(X, Y, 寬 * k, 0, Math.PI); c.fill(); } } };
      c.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 26; i++) 苗((i % 9 + 亂() * .7) * w / 9, 亂() * h, 12 + 亂() * 10, 70 + 亂() * 80);
    });
    焰圖.wrapS = 焰圖.wrapT = T.RepeatWrapping; 焰圖.repeat.set(2, 2.6); const 焰2 = 焰圖.clone(); 焰2.needsUpdate = true; 焰2.repeat.set(1.5, 2); const 舌圖 = 焰圖.clone(); 舌圖.needsUpdate = true; 舌圖.repeat.set(1 / 6, 1);
    const 裂 = 加(t, new T.Mesh(new T.PlaneGeometry(1, 1), 圖材(t, 裂圖, { 強: 1.15, 亮加: true })), 地.clone().setY(t.地 + .03)); 裂.rotation.x = -Math.PI / 2; 裂.renderOrder = 2; 裂.scale.setScalar(.01);
    /* 火柱材質（自訂著色器）：
       1) 側邊依視角柔化淡出，沒有筆直切線；2) 頂點左右起伏＋越往上越細，輪廓是會扭動的火舌、上端收尖；
       3) 頂端用火苗紋決定在哪裡淡掉，散成一條條尖尖的火舌；4) 兩組不同大小、不同捲動速度的火苗紋疊在一起，看不出重複的磁磚 */
    let 焰時 = 0;
    const 柱材 = (圖, c, 強, 加法, 透, 扭 = 1) => { const 偏2 = new T.Vector2(), 材 = new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: 加法 ? T.AdditiveBlending : T.NormalBlending, fog: false,
      uniforms: { map: { value: 圖 }, uRep: { value: 圖.repeat }, uOff: { value: 圖.offset }, uRep2: { value: new T.Vector2(圖.repeat.x * 1.55 + .3, 圖.repeat.y * .65) }, uOff2: { value: 偏2 }, uCol: { value: new T.Color(c).multiplyScalar(強) }, uOp: { value: 透 }, uT: { value: 0 }, uK: { value: 扭 } },
      vertexShader: `uniform float uT, uK; varying vec2 vUv; varying float vEdge;
        void main() { vUv = uv; vec3 p = position; float y = uv.y, a = atan(p.z, p.x);
          float wob = 1.0 + uK * (0.2 * sin(a * 3.0 + y * 9.0 - uT * 7.0) + 0.12 * sin(a * 5.0 - y * 15.0 + uT * 11.0));
          p.xz *= wob * mix(1.0, 0.22, smoothstep(0.3, 1.0, y));
          p.x += sin(y * 6.0 + uT * 5.0) * 0.12 * y * uK; p.z += cos(y * 5.0 + uT * 4.0) * 0.1 * y * uK;
          vec4 mv = modelViewMatrix * vec4(p, 1.0); vec3 n = normalize(normalMatrix * vec3(normal.x, 0.0, normal.z));
          vEdge = abs(dot(n, normalize(-mv.xyz))); gl_Position = projectionMatrix * mv; }`,
      fragmentShader: `uniform sampler2D map; uniform vec2 uRep, uOff, uRep2, uOff2; uniform vec3 uCol; uniform float uOp; varying vec2 vUv; varying float vEdge;
        void main() { vec2 d = vec2(sin(vUv.y * 13.0 + uOff.y * 5.0) * 0.045, 0.0);
          vec4 a = texture2D(map, vUv * uRep + uOff + d), b = texture2D(map, vUv * uRep2 + uOff2 - d * 1.6);
          float al = clamp(a.a * 0.75 + b.a * 0.75, 0.0, 1.0); vec3 col = max(a.rgb, b.rgb);
          float side = smoothstep(0.08, 0.6, vEdge), top = 1.0 - smoothstep(0.45, 0.95, vUv.y + (b.a - 0.4) * 0.35), bot = smoothstep(0.0, 0.05, vUv.y);
          gl_FragColor = vec4(col * uCol, al * side * top * bot * uOp);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }` });
      return [材, 偏2]; };
    const 柱g = (a, b) => { const g = new T.CylinderGeometry(a, b, 1, 48, 28, true); g.translate(0, .5, 0); return g; };
    const 焰網 = (g, [材, 偏2]) => { const o = new T.Mesh(g, 材); o.onBeforeRender = () => { 材.uniforms.uOp.value = 材.opacity; 材.uniforms.uT.value = 焰時; 偏2.set(-材.uniforms.uOff.value.x * .7 + .37, 材.uniforms.uOff.value.y * 1.35 + .21); }; return o; };
    /* 三層火柱：外層紅焰（上面往外張開）、中層橘焰、裡面金黃火芯 */
    const 外 = 加(t, 焰網(柱g(1.45 * R, 1.15 * R), 柱材(焰圖, '#ffffff', 1, false, 1, 1.2)), 地.clone()), 中 = 加(t, 焰網(柱g(.8 * R, .85 * R), 柱材(焰2, '#ffffff', .55, true, 1, .9)), 地.clone()), 芯 = 加(t, 焰網(柱g(.38 * R, .45 * R), 柱材(焰2, '#ffe8a0', .5, true, 1, .6)), 地.clone()), 柱們 = [外, 中, 芯];
    柱們.forEach(o => { o.scale.set(1, .001, 1); o.visible = false; });
    const 舌g = new T.PlaneGeometry(.7, 1.5); 舌g.translate(0, .75, 0);
    /* 火舌貼片的柔邊遮罩（綠色通道，給 alphaMap 用）：左右兩邊淡、上面收尖，不會露出長方形的邊 */
    const 舌罩 = (() => { const w = 32, h = 64, d = new Uint8Array(w * h * 4); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const u = x / (w - 1), v = y / (h - 1), 寬 = .5 * (1 - v * .85), 距 = Math.abs(u - .5), k = Math.max(0, 1 - 距 / Math.max(.01, 寬)) ** 1.4 * (1 - Math.max(0, v - .55) / .45) * Math.min(1, v * 8); d.set([255, Math.round(255 * Math.max(0, k)), 255, 255], (y * w + x) * 4); } const q = new T.DataTexture(d, w, h); q.magFilter = q.minFilter = T.LinearFilter; q.needsUpdate = true; return q; })();
    const 舌 = 群(t, 舌g, 圖材(t, 舌圖, { 強: .85, 亮加: true, alphaMap: 舌罩 }), 12), 星 = 點群(t, 260, .14), 燼 = 點群(t, 100, .09), 環 = 光環(t, 1, .2, '#ff8a30', 1.1); 環.rotation.x = -Math.PI / 2; 環.renderOrder = 2; 環.position.copy(地).setY(t.地 + .05); 環.visible = false;
    const 黃 = new T.Color('#ffd060'), 橘 = new T.Color('#ff7a20'), 紅 = new T.Color('#ff3a10'), 轉向 = P => new T.Quaternion().setFromAxisAngle(V(0, 1, 0), Math.atan2(t.cam.position.x - P.x, t.cam.position.z - P.z));
    const 擺舌 = (p, 高度) => { for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283 + p * .8, P = 地.clone().add(V(Math.cos(a) * R * 1.05, 0, Math.sin(a) * R * 1.05)), h = 高度 * (.6 + .4 * Math.abs(Math.sin(p * 17 + i * 2.3))); 舌.擺(i, P, 轉向(P), [s, Math.max(.01, h), s]); } 舌.更(); };
    const 燼種 = []; for (let j = 0; j < 燼.n; j++) 燼種.push([t.隨(0, 6.28), t.隨(.2, 1) * 2 * s, t.隨(0, 1)]);
    const 冒燼 = (p, 亮) => { 燼種.forEach(([a, r, u], j) => { const q = (u + p * 1.5) % 1; 燼.放(j, 地.x + Math.cos(a) * r, t.地 + q * 1.6, 地.z + Math.sin(a) * r); 燼.染(j, j % 2 ? 橘 : 黃, 亮 * (1 - q) * 1.4); }); 燼.更(); };
    const 星種 = []; for (let j = 0; j < 星.n; j++) 星種.push([t.隨(0, 6.28), t.隨(2, 6), t.隨(0, 1), t.隨(.3, 1)]);
    const 噴星 = (p, 亮) => { 星種.forEach(([a, v, u, r], j) => { const q = (u + p * 1.2) % 1, y = t.地 + .3 + q * v * 1.3 - q * q * 2.5, 散 = R * (.5 + q * 2.2 * r); 星.放(j, 地.x + Math.cos(a + q) * 散, Math.max(t.地 + .05, y), 地.z + Math.sin(a + q) * 散); 星.染(j, j % 3 === 0 ? 黃 : j % 3 === 1 ? 橘 : 紅, 亮 * (1 - q) * 1.5); }); 星.更(); };
    /* 1. 地面裂開，裂縫透出火光，火星往上冒 */
    await Promise.all([字收(t, .25, 地.clone().setY(t.地 + .5)), 動(.35, (k, p) => { 裂.scale.setScalar(Math.max(.01, 衝出(k) * 4.5 * s)); 冒燼(p * .4, k); 擺舌(p, .3 * k); 燈.position.copy(地).add(V(0, .6, 0)).addScaledVector(t.前, -1); 燈.intensity = 40 * k; })]);
    /* 2. 火舌從裂縫竄出，越竄越高 */
    await 動(.22, (k, p) => { 冒燼(.14 + p * .3, 1); 擺舌(.35 + p, .3 + k * .9); 裂.material.opacity = 1 + Math.sin(p * 30) * .2; });
    /* 3. 轟！大火柱衝上天 */
    柱們.forEach(o => o.visible = true); 環.visible = true;
    let 打了 = false;
    await 動(.2, (k, p) => { const h = H * 衝出(k); 柱們.forEach((o, i) => o.scale.set(1 + (1 - k) * .3, Math.max(.001, h * (1 - i * .08)), 1 + (1 - k) * .3)); 焰時 = p * .2; 焰圖.offset.set(p * .3, -p * .6); 焰2.offset.set(-p * .5, -p * .9); 擺舌(.57 + p, 1.2); 噴星(p * .3, k); 冒燼(.44 + p * .3, 1 - k); 環.scale.setScalar(R * (1 + k * 2.5)); 環.material.opacity = 1 - k * .5; if (!打了 && h > 高 + .5) { 打了 = true; t.打(1.4); } }, x => x);
    if (!打了) t.打(1.4);
    const 韻 = 餘韻(t, 心, '#ffa040', 1.6 * s);
    /* 4. 火柱熊熊燒，火星四散 */
    await 動(.85, (k, p) => { const 脈 = 1 + Math.sin(p * 40) * .05; 柱們.forEach((o, i) => o.scale.set(脈, H * (1 - i * .08) * (1 + p * .1), 脈)); 焰時 = .2 + p * .85; 焰圖.offset.set(.3 + p * .8, -.6 - p * 3); 焰2.offset.set(-.5 - p * 1.2, -.9 - p * 4.5); 舌圖.offset.x = p * 2; 擺舌(.77 + p, 1.2 * (1 - p * .3)); 噴星(.3 + p, 1); 環.scale.setScalar(R * (3.5 + p * 2)); 環.material.opacity = .5 * (1 - p); 燈.intensity = 40 * (1 - p * .5); });
    /* 5. 火柱往上收掉，火星落下 */
    await 動(.45, (k, p) => { 焰時 = 1.05 + p * .45; 柱們.forEach((o, i) => { o.scale.set(Math.max(.01, 1 - k * .7), H * (1 - i * .08), Math.max(.01, 1 - k * .7)); o.position.y = t.地 + k * H * .35; o.material.opacity = 1 - k; }); 舌.material.opacity = 1 - k; 噴星(1.3 + p * .6, 1 - k); 淡(裂, 1 - k); 燈.intensity = 20 * (1 - k); });
    await 韻;
  }),

  /* 待：等待沙漏 */
  待: 魔('時', '召', '等待沙漏', '等一等，沙子漏完就發射', async t => {
    const { THREE: T, V, 動, 心, 起 } = t, s = 級比(t) * .8;
    const 漏 = new T.Group(), 玻 = new T.MeshStandardMaterial({ color: '#cfefff', transparent: true, opacity: .35, roughness: .05, metalness: .2, emissive: new T.Color('#5fa0d0'), emissiveIntensity: .3, side: T.DoubleSide, depthWrite: false });
    const 上瓶 = new T.Mesh(new T.ConeGeometry(.45, .62, 20, 1, true), 玻), 下瓶 = 上瓶.clone(); 上瓶.rotation.x = Math.PI; 上瓶.position.y = .31; 下瓶.position.y = -.31;
    const 金 = 實材(t, '#ffcf4a', { 發: .5, 發色: '#ffb020' }), 上沙 = new T.Mesh(new T.ConeGeometry(.38, .5, 20), 金), 下沙 = new T.Mesh(new T.ConeGeometry(.4, .5, 20), 金), 流 = new T.Mesh(new T.CylinderGeometry(.02, .02, .62, 6), 金);
    上沙.rotation.x = Math.PI; 上沙.position.y = .3; 下沙.position.y = -.37;
    const 框 = new T.InstancedMesh(new T.CylinderGeometry(.5, .5, .06, 20), 實材(t, '#8a5a2a', { 發: .25 }), 2), 柱 = new T.InstancedMesh(new T.CylinderGeometry(.03, .03, 1.3, 8), 實材(t, '#8a5a2a', { 發: .25 }), 3), D = new T.Object3D();
    [.65, -.65].forEach((y, i) => { D.position.set(0, y, 0); D.updateMatrix(); 框.setMatrixAt(i, D.matrix); }); for (let i = 0; i < 3; i++) { const a = i / 3 * 6.283; D.position.set(Math.cos(a) * .46, 0, Math.sin(a) * .46); D.updateMatrix(); 柱.setMatrixAt(i, D.matrix); }
    漏.add(上瓶, 下瓶, 上沙, 下沙, 流, 框, 柱); const 位 = 起.clone().lerp(心, .4).addScaledVector(t.右, .7).add(V(0, -.1, 0)); 加(t, 漏, 位); 漏.scale.setScalar(.01);
    const 芒 = 群(t, new T.PlaneGeometry(.08, 1), 光材(t, '#ffe9a0', { 強: 1.8 }), 8), 光 = 點群(t, 160, .24);
    await Promise.all([字收(t, .25, 位), 動(.3, k => { 漏.scale.setScalar(s * 回彈(k)); 漏.rotation.z = (1 - k) * Math.PI; })]);
    /* 沙子一直漏 */
    await 動(.55, (k, p) => { 上沙.scale.setScalar(Math.max(.02, 1 - k)); 上沙.position.y = .3 - k * .12; 下沙.scale.set(.3 + k * .7, .2 + k * .8, .3 + k * .7); 下沙.position.y = -.62 + (.2 + k * .8) * .25; 流.visible = k < .97; 漏.rotation.y = p * 1.5; }, x => x);
    /* 叮！時間到 */
    t.打(1.3);
    const a = 噴(t, 光, 心, 光.n, ['#ffe070', '#ffffff'], 4 * s, .8, 1);
    await 動(.7, (k, p) => { for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; 芒.擺(i, 位.clone().addScaledVector(t.右, Math.cos(a) * (.6 + p) * s).add(V(0, Math.sin(a) * (.6 + p) * s, 0)), t.cam.quaternion.clone().multiply(new T.Quaternion().setFromAxisAngle(V(0, 0, 1), a - Math.PI / 2)), s); } 芒.更(); 芒.material.opacity = 1 - k; 淡(漏, 1 - Math.max(0, p - .3) * 1.5); });
    await a;
  }),

  /* 雖：螢火蟲雖小，合起來很厲害 */
  雖: 魔('獸', '波', '螢火蟲大軍', '雖然小小的，合起來很厲害', async t => {
    const { THREE: T, V, 動, 心, 起 } = t, s = 級比(t), 蟲 = 點群(t, 級數(t, 200, 60), .2), 綠 = new T.Color('#d8ff70'), 黃 = new T.Color('#fff7a0');
    const 群心 = 起.clone().lerp(心, .35).addScaledVector(t.右, -1.2).add(V(0, .4, 0)), 蟲們 = []; for (let j = 0; j < 蟲.n; j++) 蟲們.push([V(t.隨(-1, 1), t.隨(-.6, .6), t.隨(-.6, .6)).multiplyScalar(1.4 * s), t.隨(0, 6.28), t.隨(0, .25)]);
    const 球 = 光球(t, '#e8ff90', .1, 1.2);
    await 字收(t, .25, 群心);
    /* 一隻一隻亮起來，飛來飛去 */
    await 動(.32, (k, p) => { 蟲們.forEach(([d, ph], j) => { 蟲.放(j, 群心.clone().addScaledVector(d, .3 + k * .7).add(V(Math.sin(p * 9 + ph) * .1, Math.cos(p * 7 + ph) * .1, 0))); 蟲.染(j, j % 3 ? 綠 : 黃, (.5 + Math.sin(p * 18 + ph) * .5) * 2 * Math.min(1, k * 3)); }); 蟲.更(); });
    /* 一起衝過去，變成一顆大光球 */
    let 打了 = false;
    await 動(.55, (k, p) => { const 中 = 群心.clone().lerp(心, 衝出(k)); 蟲們.forEach(([d, ph, l], j) => { const u = t.夾((p - l) / .6, 0, 1); 蟲.放(j, 群心.clone().addScaledVector(d, 1 - u * .8).lerp(中, u).add(V(Math.sin(p * 20 + ph) * .08, 0, 0))); 蟲.染(j, j % 3 ? 綠 : 黃, 2); }); 蟲.更(); 球.position.copy(中); 球.scale.setScalar(k * 1.8 * s); if (!打了 && p > .68) { 打了 = true; t.打(1.4); } }, x => x);
    await 動(.5, (k, p) => { 蟲們.forEach(([d], j) => 蟲.放(j, 心.clone().addScaledVector(d, p * 2))); 蟲.更(); 蟲.material.opacity = 1 - k; 球.scale.setScalar(1.8 * s * (1 + k)); 球.material.opacity = 1 - k; });
  }),

  /* 春：櫻花樹在我身旁開花，花瓣飄過來 */
  春: 魔('木', '升', '櫻花盛開', '櫻花樹在我身旁開花，粉粉的花瓣暖暖飄過來', async t => {
    const { THREE: T, V, 動 } = t, 樹 = await 主角(t, '具_櫻', 2.6), 位 = 我地(t, 3.3, -1.7), 頂 = 位.clone().add(V(0, 1.9, 0)), 表 = 表情圖(t, ['🌸', '💗', '🌷'], 96), 流 = 暖流(t, 頂, { 表, 號: [0, 0, 1, 0, 2, 0], 色們: ['#ffb8d0', '#ffe0ec', '#ffd0a0'], 框色: '#ffa0b8', n: 180 });
    樹.position.copy(位); 面向我(t, 樹); const b = 樹.userData.比;
    const 全程 = 動(1.8, (k, p) => 流(Math.max(0, p * 1.15 - .12), 頂), x => x);
    await Promise.all([字收(t, .25, 頂), 動(.45, k => 樹.scale.setScalar(b * Math.max(.01, 回彈(k))))]);
    const 推 = 光波推(t, 頂, '#ffc8dc', .32, .5);
    await 動(1.05, (k, p) => { 樹.rotation.z = Math.sin(p * 8) * .02; 淡(樹, 1 - Math.max(0, p - .7) * 3.3); });
    await 推; await 全程;
  }),

  /* 貨：大禮物箱抖一抖，好多貨物蹦出來飛過去 */
  貨: 魔('金', '召', '百貨大禮箱', '大禮物箱打開，好多貨物飛出去', async t => {
    const { THREE: T, V, 動, 心, 底 } = t, s = 級比(t), { 寬 } = 敵大(t), { 向, 橫 } = 地路(t), 表 = 表情圖(t, ['⚽', '🧸', '🎀', '🍎', '🚗', '🪀'], 84);
    const 箱 = await 主角(t, '具_貨', 1.3 * s), 站 = 底.clone().addScaledVector(橫, -(寬 * .5 + .9)).addScaledVector(向, -.8).setY(t.地); 箱.position.copy(站); 箱.rotation.y = Math.atan2(t.cam.position.x - 站.x, t.cam.position.z - 站.z) + .4;
    const n = 級數(t, 3, 1), 物們 = []; for (let i = 0; i < n; i++) { const o = 格片(t, 表, i % 6, .55 * s, .55 * s); o.visible = false; 物們.push(o); }
    const 亮 = 點群(t, 160, .22), 金 = new T.Color('#ffe08a'), 彩 = 點群(t, 110, .2), 比 = 箱.userData.比;
    await Promise.all([字收(t, .25, 站.clone().setY(t.地 + .8)), 動(.35, k => { 箱.scale.set(比 * Math.max(.01, 回彈(k)), 比 * Math.max(.01, 衝出(k)), 比 * Math.max(.01, 回彈(k))); 箱.position.y = t.地 + Math.sin(k * 3.14) * .6; })]);
    /* 抖一抖，蹦！ */
    await 動(.22, (k, p) => { 箱.rotation.z = Math.sin(p * 40) * .06; 箱.scale.set(比 * (1 + k * .08), 比 * (1 - k * .1), 比 * (1 + k * .08)); });
    const 口 = 站.clone().add(V(0, 箱.userData.尺.y * 比 * 1.05, 0));
    let 打了 = false;
    await 動(.8, (k, p) => { 箱.rotation.z = 0; const 彈 = Math.sin(Math.min(1, p * 4) * 3.14) * .15; 箱.scale.set(比 * (1 - 彈 * .5), 比 * (1 + 彈), 比 * (1 - 彈 * .5)); 物們.forEach((o, i) => { const u = t.夾((p - i * .06) / .5, 0, 1), 高點 = 口.clone().lerp(心, .5).add(V((i - (n - 1) / 2) * .4, 1.3, 0)); o.visible = u > 0 && u < 1; o.position.copy(u < .4 ? 口.clone().lerp(高點, 衝出(u / .4)) : 高點.clone().lerp(心.clone().add(V((i - (n - 1) / 2) * .25, 0, 0)), ((u - .4) / .6) ** 2)); 朝鏡(t, o); o.rotateZ(u * 8); }); for (let j = 0; j < 亮.n; j++) { const q = (j / 亮.n + p * 2) % 1, a = j * 2.4; 亮.放(j, 口.clone().add(V(Math.cos(a) * q * .6, q * 1.2, Math.sin(a) * q * .6))); 亮.染(j, 金, 1.1 * (1 - q) * Math.min(1, p * 4)); } 亮.更(); if (!打了 && p > .42) { 打了 = true; t.打(.9); 噴(t, 彩, 心, 彩.n, ['#ff9ad0', '#ffe070', '#8fd8ff', '#a0ff90'], 3.5 * s, .7, 1.5); } if (p > .7) 淡(箱, (1 - p) * 3.3); }, x => x);
    await t.停(.1);
  }),

  /* 期：月亮轉一圈，彎彎變圓圓 */
  期: 魔('時', '環', '月亮圓缺', '月亮轉一圈，從彎彎變圓圓', async t => {
    const { THREE: T, V, 動, 心 } = t, s = 級比(t), { 寬, 高 } = 敵大(t), 表 = 表情圖(t, ['🌑', '🌒', '🌓', '🌔', '🌕', '🌖', '🌗', '🌘'], 64), R = (寬 * .5 + 1) * s;
    const 月們 = []; for (let i = 0; i < 8; i++) { const o = 格片(t, 表, i, .7 * s, .7 * s, { 強: 1.2 }); o.scale.setScalar(.01); 月們.push(o); }
    const 光 = 點群(t, 200, .22), 黃 = new T.Color('#fff3b0'), 頭 = 限高(t, 心.clone().add(V(0, 高 * .5 + .8, 0)), .9 * s);
    const 位 = (i, a) => { const P = 心.clone().addScaledVector(t.右, Math.cos(a + i * Math.PI / 4) * R).add(V(0, Math.sin(a + i * Math.PI / 4) * R * .7, 0)); P.y = Math.max(P.y, t.地 + .45 * s); return P; };
    await 字收(t, .25, 心);
    /* 八個月亮一個接一個亮起，轉一圈 */
    await 動(.5, (k, p) => 月們.forEach((o, i) => { o.position.copy(位(i, -p * 3.14)); 朝鏡(t, o); const u = t.夾(p * 2 - i * .1, 0, 1); o.scale.setScalar(Math.max(.01, 回彈(u))); }), x => x);
    /* 全部合成滿月 */
    await 動(.2, k => 月們.forEach((o, i) => { o.position.copy(位(i, -3.14).lerp(頭, k * k)); o.scale.setScalar(i === 4 ? 1 + k * 1.2 : 1 - k); 朝鏡(t, o); }));
    t.打(1.3); 月們.forEach((o, i) => o.visible = i === 4);
    const 落 = []; for (let j = 0; j < 光.n; j++) 落.push([t.隨(0, 6.28), t.隨(0, R * .6), t.隨(0, 1)]);
    await 動(.6, (k, p) => { 落.forEach(([a, r, u], j) => { const q = (u + p) % 1; 光.放(j, 頭.clone().lerp(心, q).add(V(Math.cos(a) * r * q, 0, Math.sin(a) * r * q))); 光.染(j, 黃, 1.8 * (1 - p)); }); 光.更(); 月們[4].scale.setScalar(2.2 + Math.sin(p * 10) * .05); 淡(月們[4], 1 - Math.max(0, p - .5) * 2); });
  }),

  /* 飯：熱呼呼的飯端到我面前，香氣飄過來 */
  飯: 魔('心', '射', '熱呼呼飯糰', '熱呼呼的飯端到我面前，香香的熱氣暖暖飄過來', async t => {
    const { THREE: T, V, 動 } = t, 飯 = await 主角(t, '具_飯', .8), 遠 = 我前(t, 3.4, -.3, -.3), 近 = 我前(t, 1.8, -.2, -.45), 煙 = 點群(t, 60, .3, 霧圖), 白 = new T.Color('#fff8ea');
    const 表 = 表情圖(t, ['🍙', '💗', '♨️'], 96), 流 = 暖流(t, 近, { 表, 號: [1, 0, 2, 1], 色們: ['#fff0d0', '#ffd08a', '#ffb0a0'] });
    飯.position.copy(遠); 面向我(t, 飯); const y0 = 飯.rotation.y;
    const 冒煙 = (P, p, 強) => { for (let j = 0; j < 煙.n; j++) { const q = (j / 煙.n + p * 1.2) % 1; 煙.放(j, P.x + Math.sin(j * 3 + q * 4) * .15, P.y + 半高(飯) * .8 + q * .7, P.z + Math.cos(j * 5) * .12); 煙.染(j, 白, .3 * (1 - q) * 強); } 煙.更(); };
    const 全程 = 動(1.75, (k, p) => { 流(p, 飯.position); 冒煙(飯.position, p, Math.min(1, p * 4) * (1 - Math.max(0, p - .8) * 5)); }, x => x);
    await Promise.all([字收(t, .25, 遠), 動(.32, k => { 定大(飯, 回彈(k)); 飯.rotation.y = y0 + (1 - 衝出(k)) * 5; })]);
    /* 端過來 */
    await 動(.35, k => { 飯.position.lerpVectors(遠, 近, 衝出(k)); 面向我(t, 飯); });
    const 推 = 光波推(t, 近, '#ffe0b0', .3, .5);
    await 動(.75, (k, p) => { 飯.position.copy(近).add(V(0, Math.sin(p * 6) * .03, 0)); 淡(飯, 1 - Math.max(0, p - .6) * 2.5); });
    await 推; await 全程;
  }),
};

/* ═══════════ 第 5 課 ═══════════ */
const 第5課 = {
  /* 皮：彈跳皮球 */
  皮: 魔('力', '射', '彈跳皮球', '皮球彈彈彈，咚一聲打中', async t => {
    const { THREE: T, V, 動, 心, 底 } = t, s = 級比(t), { 寬 } = 敵大(t), { 我, 向, 長, 橫 } = 地路(t), r = .34 * s;
    const 紋 = t.畫布圖(256, 128, (c, w, h) => { const 色 = ['#ff4a5a', '#ffd34a', '#4ab0ff', '#5ad06a']; for (let i = 0; i < 8; i++) { c.fillStyle = 色[i % 4]; c.fillRect(i * w / 8, 0, w / 8 + 1, h); } c.fillStyle = '#ffffff'; c.fillRect(0, 0, w, 10); c.fillRect(0, h - 10, w, 10); });
    const 球 = 加(t, new T.Mesh(new T.SphereGeometry(1, 28, 18), new T.MeshStandardMaterial({ map: 紋, emissiveMap: 紋, emissive: new T.Color('#ffffff'), emissiveIntensity: .35, roughness: .35, transparent: true })));
    const 環 = 群(t, new T.RingGeometry(.85, 1, 40), 光材(t, '#ffffff', { 強: 1.4 }), 3); 環.renderOrder = 2; const 星 = 點群(t, 150, .26);
    const A = 我.clone().addScaledVector(向, 長 * .58).addScaledVector(橫, .9).setY(t.地 + r), B = 底.clone().addScaledVector(向, -(寬 * .5 + .3)).setY(t.地 + r);
    const 點們 = [A, A.clone().lerp(B, .45), A.clone().lerp(B, .85), 心.clone()];
    球.position.copy(A); 球.scale.setScalar(.01);
    await Promise.all([字收(t, .25, A), 動(.25, k => 球.scale.setScalar(Math.max(.01, r * 回彈(k))))]);
    await 動(.75, k => { const f = Math.min(2.999, k * 3), i = Math.floor(f), u = f - i; 球.position.copy(弧(t, 點們[i], 點們[i + 1], u, [1.1, .8, .5][i] * s)); 球.rotation.z -= .22; const 扁 = 1 - .28 * Math.max(0, 1 - u / .12); 球.scale.set(r / Math.sqrt(扁), r * 扁, r / Math.sqrt(扁)); for (let j = 0; j < 3; j++) { const 年 = f - j; if (年 < 0 || j > i) { 環.藏(j); continue; } 環.擺(j, 點們[j].clone().setY(t.地 + .03), [-Math.PI / 2, 0, 0], (.25 + 年 * .45) * s); } 環.更(); 環.material.opacity = 1 - k * .6; }, x => x);
    t.打(1.4);
    const a = 噴(t, 星, 心, 星.n, ['#ff4a5a', '#ffd34a', '#4ab0ff', '#5ad06a'], 4 * s, .8, 1.5);
    await 動(.5, k => { 球.position.copy(心).addScaledVector(向, -k * 1.2).add(V(0, Math.sin(k * 3.14) * .8, 0)); 淡(球, 1 - k); 環.material.opacity = .4 * (1 - k); });
    await a;
  }),

  /* 具：大鉛筆畫星星 */
  具: 魔('光', '射', '文具畫星', '大鉛筆畫一顆星，星星飛出去', async t => {
    const { THREE: T, V, 動, 心, 前 } = t, s = 級比(t), { 寬 } = 敵大(t), R = (寬 * .35 + .6) * s;
    const 筆 = new T.Group(), 身 = new T.Mesh(new T.CylinderGeometry(.09, .09, 1.2, 6), 實材(t, '#ffcf3a', { 發: .35 })), 尖 = new T.Mesh(new T.ConeGeometry(.09, .28, 6), 實材(t, '#f0c890', { 發: .3 })), 芯 = new T.Mesh(new T.ConeGeometry(.03, .1, 6), 實材(t, '#303040', { 發: .1 })), 擦 = new T.Mesh(new T.CylinderGeometry(.09, .09, .18, 12), 實材(t, '#ff8ab0', { 發: .35 }));
    身.position.y = .74; 尖.rotation.x = Math.PI; 尖.position.y = 0; 芯.rotation.x = Math.PI; 芯.position.y = -.1; 擦.position.y = 1.43; 筆.add(身, 尖, 芯, 擦); 加(t, 筆); 筆.scale.setScalar(s * .8);
    const 星心 = 心.clone().addScaledVector(前.clone().setY(0).normalize(), -.9), 頂點 = []; for (let i = 0; i <= 10; i++) { const a = i / 10 * 6.283 - Math.PI / 2, r = i % 2 ? R * .42 : R; 頂點.push(星心.clone().addScaledVector(t.右, Math.cos(a) * r).add(V(0, -Math.sin(a) * r, 0))); }
    const 路 = u => { const f = Math.min(9.999, u * 10), i = Math.floor(f); return 頂點[i].clone().lerp(頂點[i + 1], f - i); };
    const 線 = 點群(t, 300, .18), 金 = new T.Color('#ffe37a'), 星 = 點群(t, 140, .28);
    const 擺筆 = P => { 筆.position.copy(P); 筆.quaternion.copy(t.cam.quaternion); 筆.rotateZ(-.5); 筆.rotateX(.3); };
    await 字收(t, .25, 頂點[0]);
    await 動(.5, k => { 擺筆(路(k)); for (let j = 0; j < 線.n; j++) { const u = j / 線.n; if (u > k) { 線.藏(j); continue; } 線.放(j, 路(u)); 線.染(j, 金, 1.8); } 線.更(); }, x => x);
    /* 星星亮起來，飛過去 */
    const 終 = 心.clone();
    await 動(.25, (k, p) => { 淡(筆, 1 - k); for (let j = 0; j < 線.n; j++) { 線.放(j, 星心.clone().lerp(終, k * k).add(路(j / 線.n).sub(星心).multiplyScalar(1 - k * .7))); 線.染(j, 金, 2 + k); } 線.更(); }, x => x);
    t.打(1.3);
    const a = 噴(t, 星, 終, 星.n, ['#ffe37a', '#ffffff', '#ffb0e0'], 4 * s, .8, 1);
    await 動(.45, k => { 線.material.opacity = 1 - k; });
    await a;
  }),

  /* 飛：一對大翅膀拍著飛上天，繞一圈再俯衝，羽毛飄下來 */
  飛: 魔('風', '射', '展翅高飛', '大翅膀拍拍飛上天，再俯衝下來', async t => {
    const { THREE: T, V, 動, 心, 起 } = t, s = 級比(t), { 高 } = 敵大(t), 翅 = await 主角(t, '具_翅', 2.4 * s, { 依: 'x' }), 球 = 光球(t, '#bff6ff', .6 * s, .9), 尾 = 點群(t, 160, .22), 羽 = 點群(t, 60, .3), 白 = new T.Color('#e8fbff'), 青 = new T.Color('#7affc8'), 比 = 翅.userData.比;
    const 位 = 起.clone().lerp(心, .35).add(V(0, -.3, 0)), 頂 = 限高(t, 起.clone().lerp(心, .6).add(V(0, 高 * .5 + 1.2, 0)), .8), 史 = [];
    const 放 = P => { 翅.position.copy(P); 球.position.copy(P).add(V(0, -.05, 0)); 史.unshift(P.clone()); if (史.length > 40) 史.pop(); for (let j = 0; j < 尾.n; j++) { const q = 史[Math.floor(j / 尾.n * 史.length)]; if (!q) { 尾.藏(j); continue; } 尾.放(j, q.clone().add(V(Math.sin(j * 7) * .08, Math.cos(j * 3) * .08, 0))); 尾.染(j, j % 3 ? 白 : 青, .8 * (1 - j / 尾.n)); } 尾.更(); };
    const 拍 = p => 翅.scale.set(比 * (1 - Math.abs(Math.sin(p * 12)) * .45), 比 * (1 + Math.abs(Math.sin(p * 12)) * .1), 比);
    面向我(t, 翅.position.copy(位) && 翅);
    await Promise.all([字收(t, .25, 位), 動(.3, k => { 翅.scale.set(比 * Math.max(.01, 回彈(k)), 比 * Math.max(.01, 衝出(k)), 比); 放(位); })]);
    /* 拍翅膀往上飛，繞一個圈 */
    await 動(.45, (k, p) => { const a = k * 6.283, P = 弧(t, 位, 頂, 衝出(k), .2).addScaledVector(t.右, Math.sin(a) * .7); 放(P); 拍(p); 翅.rotation.z = Math.sin(a) * .25; }, x => x);
    /* 俯衝 */
    await 動(.2, k => { 放(頂.clone().lerp(心, k)); 翅.scale.set(比 * .6, 比, 比); 翅.rotation.x = k * .8; }, x => x * x);
    t.打(1);
    /* 羽毛飄下來 */
    const 羽種 = []; for (let j = 0; j < 羽.n; j++) 羽種.push([t.隨(-1.5, 1.5), t.隨(-1, 1), t.隨(.5, 2), t.隨(0, 6)]);
    await 動(.6, (k, p) => { 翅.rotation.x = .8 * (1 - k); 翅.position.copy(心).add(V(0, k * 1.2, 0)).addScaledVector(t.前, -.4 * k); 拍(p * 2); 球.material.opacity = 1 - k; 尾.material.opacity = 1 - k; 淡(翅, 1 - Math.max(0, k - .3) / .7); 羽種.forEach(([x, z, h, w], j) => { 羽.放(j, 心.clone().add(V(x * s + Math.sin(p * 6 + w) * .3, h * s * (1 - p * .8), z))); 羽.染(j, j % 2 ? 白 : 青, (1 - p) * 1.1); }); 羽.更(); });
  }),

  /* 者：記者拍照閃光燈 */
  者: 魔('光', '環', '記者閃光燈', '記者圍過來，喀嚓喀嚓拍照', async t => {
    const { THREE: T, V, 動, 心, 燈 } = t, s = 級比(t), { 寬, 高 } = 敵大(t), 表 = 表情圖(t, ['📷', '🎤']), n = 4, R = (寬 * .45 + .8) * s;
    const 機們 = []; for (let i = 0; i < n; i++) { const o = 格片(t, 表, 0, .8 * s, .8 * s); o.scale.setScalar(.01); 機們.push(o); }
    const 麥 = 格片(t, 表, 1, .9 * s, .9 * s), 閃 = 點群(t, n, 2.2 * s), 暈星 = 點群(t, 60, .3), 白 = new T.Color('#ffffff'), 黃 = new T.Color('#ffe870');
    const 位 = i => 心.clone().addScaledVector(t.右, Math.cos(i / n * 3.14 + .3) * R * (i % 2 ? 1 : -1) * .9).add(V(0, (i - 1.5) * .35, 0)).addScaledVector(t.前, -.8);
    麥.position.copy(心).addScaledVector(t.前, -1.2).add(V(0, -.3, 0)); 麥.scale.setScalar(.01);
    await 字收(t, .25, 心);
    await 動(.3, k => { 機們.forEach((o, i) => { o.position.copy(位(i)); 朝鏡(t, o); o.scale.setScalar(回彈(t.夾(k * 1.6 - i * .15, 0, 1)) || .01); }); 麥.scale.setScalar(Math.max(.01, 回彈(k))); 朝鏡(t, 麥); });
    /* 喀嚓！喀嚓！ */
    let 打了 = false;
    await 動(.9, (k, p) => { for (let i = 0; i < n; i++) { const 拍 = (p * 3 + i * .37) % 1, 亮 = 拍 < .18 ? 1 - 拍 / .18 : 0; 閃.放(i, 位(i).addScaledVector(t.前, -.05)); 閃.染(i, 白, 2.5 * 亮); 機們[i].rotation.z = Math.sin(p * 30 + i) * .06; } 閃.更(); for (let j = 0; j < 暈星.n; j++) { const a = j / 暈星.n * 6.283 + p * 8; 暈星.放(j, 心.x + Math.cos(a) * .6 * s, 心.y + 高 * .45 + Math.sin(a * 3) * .05, 心.z + Math.sin(a) * .6 * s); 暈星.染(j, 黃, p > .4 ? 1.8 : 0); } 暈星.更(); if (!打了 && p > .4) { 打了 = true; t.打(1.1); 燈.intensity = 80 * s; 燈.position.copy(心); } 燈.intensity *= .9; if (p > .75) { 機們.forEach(o => 淡(o, (1 - p) * 4)); 淡(麥, (1 - p) * 4); 暈星.material.opacity = (1 - p) * 4; } }, x => x);
  }),

  /* 洋：海洋大浪 */
  洋: 魔('水', '波', '海洋大浪', '大海的浪捲過來，嘩啦！', async t => {
    const { THREE: T, V, 動, 心, 底 } = t, s = 級比(t), { 寬, 高 } = 敵大(t), { 向, 橫 } = 地路(t), W = (寬 + 2.4) * s, H = (高 * .8 + .6) * s, 段 = 40;
    const 紋 = t.畫布圖(256, 256, (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#ffffff'); g.addColorStop(.12, '#bff4ff'); g.addColorStop(.35, '#3fb8ff'); g.addColorStop(1, '#1050a0'); c.fillStyle = g; c.fillRect(0, 0, w, h); c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 3; for (let y = 50; y < h; y += 28) { c.beginPath(); for (let x = 0; x <= w; x += 8) c.lineTo(x, y + Math.sin(x * .06 + y) * 5); c.stroke(); } });
    const 浪g = new T.PlaneGeometry(1, 1, 24, 段), 浪 = 加(t, new T.Mesh(浪g, 圖材(t, 紋, { 強: 1.15 }))), 原 = 浪g.attributes.position.array.slice(); 浪.frustumCulled = false;
    const 泡 = 點群(t, 260, .3), 白 = new T.Color('#ffffff'), 藍 = new T.Color('#9fe6ff');
    const 起點 = 底.clone().addScaledVector(橫, -4.2).setY(t.地), 終點 = 底.clone().addScaledVector(橫, .5).setY(t.地);
    const 捲 = (k, 高度) => { const P = 浪g.attributes.position; for (let i = 0; i < P.count; i++) { const x = 原[i * 3], v = 原[i * 3 + 1] + .5, 彎 = Math.pow(v, 2.2) * k; const y = v * H * 高度, z = -彎 * H * .9 + Math.sin(x * 6 + k * 8) * .05; P.setXYZ(i, x * W, y - Math.pow(v, 4) * k * H * .35, z); } P.needsUpdate = true; };
    const 擺浪 = P => { 浪.position.copy(P); 浪.rotation.set(0, Math.atan2(-橫.x, -橫.z), 0); };
    捲(0, .01); 擺浪(起點);
    await 字收(t, .25, 起點.clone().setY(t.地 + .5));
    let 打了 = false;
    await 動(.75, (k, p) => { 擺浪(起點.clone().lerp(終點, k)); 捲(k, Math.min(1, p * 2.2)); for (let j = 0; j < 泡.n; j++) { const x = (j / 泡.n - .5) * W; 泡.放(j, 浪.position.clone().addScaledVector(向, x).add(V(0, H * Math.min(1, p * 2.2) * (.92 + Math.sin(j * 7 + p * 20) * .06), 0)).addScaledVector(橫, H * .3 * k)); 泡.染(j, j % 3 ? 白 : 藍, 1.6); } 泡.更(); if (!打了 && k > .8) { 打了 = true; t.打(1.4); } }, x => x * x);
    /* 浪拍下去，散成水花 */
    const 濺 = []; for (let j = 0; j < 泡.n; j++) 濺.push(V(t.隨(-1, 1), t.隨(.3, 1.5), t.隨(-1, 1)).multiplyScalar(2.5 * s));
    const 基 = []; for (let j = 0; j < 泡.n; j++) 基.push(V(泡.geometry.attributes.position.array[j * 3], 泡.geometry.attributes.position.array[j * 3 + 1], 泡.geometry.attributes.position.array[j * 3 + 2]));
    await 動(.6, (k, p) => { 捲(1 + p * .6, 1 - p); 淡(浪, 1 - p); 濺.forEach((d, j) => 泡.放(j, 基[j].clone().addScaledVector(d, p).add(V(0, -4 * p * p, 0)))); 泡.更(); 泡.material.opacity = 1 - p; });
  }),

  /* 寒：寒風暴雪橫著吹 */
  寒: 魔('冰', '波', '寒風暴雪', '寒風呼呼橫著吹，好冷好冷', async t => {
    const { THREE: T, V, 動, 心, 底 } = t, s = 級比(t), { 寬, 高 } = 敵大(t), n = 36, 橫 = t.右.clone().setY(0).normalize();
    const 線 = 群(t, new T.PlaneGeometry(1.4, .045), 光材(t, '#d8f4ff', { 強: 1.4 }), n), 雪 = 點群(t, 260, .2), 白 = new T.Color('#f0fbff'), 藍 = new T.Color('#9fd8ff');
    const 霜 = 貼片(t, (寬 + 2) * s * 1.6, (寬 + 2) * s * 1.6, 256, 256, (c, w, h) => { c.translate(w / 2, h / 2); c.strokeStyle = 'rgba(220,245,255,.9)'; c.lineWidth = 3; for (let i = 0; i < 24; i++) { c.save(); c.rotate(i / 24 * 6.283); let x = 0, y = 0; c.beginPath(); c.moveTo(0, 0); for (let k = 0; k < 6; k++) { x += 16; y += (Math.random() - .5) * 10; c.lineTo(x, y); c.moveTo(x, y); c.lineTo(x + 8, y - 8); c.moveTo(x, y); c.lineTo(x + 8, y + 8); c.moveTo(x, y); } c.stroke(); c.restore(); } const g = c.createRadialGradient(0, 0, 10, 0, 0, w / 2); g.addColorStop(0, 'rgba(200,240,255,.5)'); g.addColorStop(1, 'rgba(200,240,255,0)'); c.fillStyle = g; c.fillRect(-w / 2, -h / 2, w, h); }, { 強: 1.2, 亮加: true });
    霜.rotation.x = -Math.PI / 2; 霜.renderOrder = 2; 霜.position.copy(底).setY(t.地 + .03); 霜.scale.setScalar(.01);
    const 風們 = []; for (let i = 0; i < n; i++) 風們.push([t.隨(0, 1), t.隨(.05, 1.1) * 高, t.隨(-1, 1), t.隨(.8, 1.4)]); const 粒 = []; for (let j = 0; j < 雪.n; j++) 粒.push([t.隨(0, 1), t.隨(0, 1.2) * 高, t.隨(-1.2, 1.2)]);
    await 字收(t, .25, 心.clone().addScaledVector(橫, -3));
    let 打了 = false;
    await 動(1.15, (k, p) => { const 強 = Math.min(1, p * 3) * (1 - Math.max(0, p - .8) * 5); 風們.forEach(([u, y, z, v], i) => { const q = (u + p * 2.2 * v) % 1; 線.擺(i, 心.clone().addScaledVector(橫, (q - .5) * 8).setY(t.地 + y).add(V(0, 0, z)), t.cam.quaternion, [s * v, 1, 1]); }); 線.更(); 線.material.opacity = 強; 粒.forEach(([u, y, z], j) => { const q = (u + p * 3) % 1; 雪.放(j, 心.clone().addScaledVector(橫, (q - .5) * 8).setY(t.地 + y + Math.sin(q * 20 + j) * .1).add(V(0, 0, z))); 雪.染(j, j % 3 ? 白 : 藍, 1.4 * 強); }); 雪.更(); 霜.scale.setScalar(衝出(t.夾((p - .2) / .5, 0, 1)) || .01); 霜.rotation.z = p; if (!打了 && p > .45) { 打了 = true; t.打(1.2); } if (p > .8) 淡(霜, (1 - p) * 5); }, x => x);
  }),

  /* 北：北方極光和指北針 */
  北: 魔('光', '召', '北方極光', '指北針轉呀轉，北方極光降下來', async t => {
    const { THREE: T, V, 動, 心, 底 } = t, s = 級比(t), { 寬, 高 } = 敵大(t), { 向 } = 地路(t), R = (寬 * .45 + .7) * s;
    const 盤 = 貼片(t, R * 2, R * 2, 256, 256, (c, w, h) => { c.translate(w / 2, h / 2); c.fillStyle = 'rgba(20,40,80,.75)'; c.beginPath(); c.arc(0, 0, 124, 0, 7); c.fill(); c.strokeStyle = '#9fffe0'; c.lineWidth = 6; c.stroke(); c.textAlign = 'center'; c.textBaseline = 'middle';
      /* 北：最大、最亮（金紅色＋光暈），孩子一眼看到；東南西 縮小變淡（盤是平放的，靠近玩家的南會因透視變大，所以要壓小） */
      [['東', 100, 0], ['南', 0, 104], ['西', -100, 0]].forEach(([x, a, b]) => { c.font = 'bold 22px sans-serif'; c.fillStyle = 'rgba(200,220,255,.4)'; c.fillText(x, a, b); });
      c.font = 'bold 84px sans-serif'; c.shadowColor = '#ffd040'; c.shadowBlur = 22; c.fillStyle = '#ffe070'; c.fillText('北', 0, -66); c.shadowBlur = 8; c.fillStyle = '#ff5a3a'; c.fillText('北', 0, -66); c.shadowBlur = 0; c.lineWidth = 2; c.strokeStyle = '#fff6d0'; c.strokeText('北', 0, -66); }, { 強: 1.3 });
    盤.rotation.set(-Math.PI / 2, 0, Math.PI); 盤.renderOrder = 2; 盤.scale.setScalar(.01);
    const 針 = 群(t, new T.ConeGeometry(.12, 1, 4), 實材(t, '#ffffff', { 發: .12, 發色: '#ff5a30' }), 2); 針.setColorAt(0, new T.Color('#ff4a22')); 針.setColorAt(1, new T.Color('#7a86a0')); 針.instanceColor.needsUpdate = true; 針.renderOrder = 3;
    /* 羅盤放在敵人前面、往鏡頭斜立（北在上緣，不被敵人的腳擋住；盤和指針都在這個斜面上） */
    const 斜 = .36, 組 = new T.Group(); t.fx.add(組); 組.add(盤); 組.add(針); 組.scale.setScalar(.5); 組.position.copy(底).addScaledVector(向, -(R * .42 + 寬 * .2)).setY(t.地 + R * .5 * Math.sin(斜) + .03); 組.rotation.y = Math.atan2(向.x, 向.z); 組.rotateX(-斜);
    const 段 = 40, 光g = new T.PlaneGeometry(1, 1, 段, 1), 原 = 光g.attributes.position.array.slice(), 極紋 = t.畫布圖(64, 256, (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(180,100,255,0)'); g.addColorStop(.3, 'rgba(160,120,255,.7)'); g.addColorStop(.65, 'rgba(80,255,170,.9)'); g.addColorStop(1, 'rgba(80,255,170,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h); });
    const 極 = 加(t, new T.Mesh(光g, 圖材(t, 極紋, { 強: 1.5, 亮加: true }))), 頂 = 限高(t, 底.clone().addScaledVector(向, 1).setY(t.地 + 高 + 1.5), .3), 柱 = 光柱(t, (寬 * .35 + .3) * s, 頂.y - t.地, '#70ffc0', 1.1, (寬 * .5 + .5) * s); 柱.position.copy(底).setY(t.地); 柱.scale.set(1, .01, 1); 極.frustumCulled = false;
    const 飄 = (p, a) => { const P = 光g.attributes.position; for (let i = 0; i < P.count; i++) { const x = 原[i * 3], y = 原[i * 3 + 1]; P.setXYZ(i, x * 7 * s, y * 1.6 * a, Math.sin(x * 9 + p * 6) * .6 + Math.cos(x * 4 - p * 3) * .3); } P.needsUpdate = true; 極.position.copy(頂); 面向我(t, 極); };
    const 擺針 = a => { const 軸 = V(0, .05, 0); for (let i = 0; i < 2; i++) { const d = i ? a + Math.PI : a, 方 = V(Math.sin(d), 0, Math.cos(d)); const L = i ? R * .45 : R * .62; 針.擺(i, 軸.clone().addScaledVector(方, .5 * L), new T.Quaternion().setFromUnitVectors(V(0, 1, 0), 方), i ? [R * .5, L, R * .2] : [R * 1.05, L, R * .35]); } 針.更(); };
    const 北方 = 0;   /* 組 的 +z 就是北 */
    await Promise.all([字收(t, .25, 底.clone().setY(t.地 + .3)), 動(.3, k => { 盤.scale.setScalar(衝出(k)); 擺針(k * 9); 飄(k, k); 淡(極, k * .5); })]);
    /* 指北針轉呀轉，停在北方 */
    await 動(.4, (k, p) => { 擺針(北方 + (1 - 衝出(k)) * 14); 飄(.3 + p, 1); 淡(極, .5 + k * .5); });
    let 打了 = false;
    await 動(.85, (k, p) => { 飄(.7 + p, 1); 柱.scale.set(1, Math.min(1, p * 4), 1); 淡(柱, Math.sin(p * 3.14)); if (!打了 && p > .2) { 打了 = true; t.打(1.2); } if (p > .5) { 淡(極, (1 - p) * 2); 淡(盤, (1 - p) * 2); 針.material.opacity = (1 - p) * 2; } });
  }),

  /* 嘴：嘴巴吹泡泡糖 */
  嘴: 魔('聲', '召', '泡泡糖大嘴', '嘴巴吹出大泡泡，把敵人包住', async t => {
    const { THREE: T, V, 動, 心, 起 } = t, s = 級比(t), { 寬, 高 } = 敵大(t), 表 = 表情圖(t, ['👄']), R = Math.max(寬, 高) * .62 * s;
    const 嘴 = 格片(t, 表, 0, 1.1 * s, 1.1 * s), 口 = 起.clone().lerp(心, .3).addScaledVector(t.右, -.5).add(V(0, -.2, 0)); 嘴.position.copy(口); 嘴.scale.setScalar(.01);
    const 泡 = 加(t, new T.Mesh(new T.SphereGeometry(1, 32, 20), new T.MeshStandardMaterial({ color: '#ff8fc8', emissive: new T.Color('#ff5fa8'), emissiveIntensity: .45, roughness: .15, metalness: .1, transparent: true, opacity: .55, depthWrite: false })));
    const 光 = 光球(t, '#ffffff', .4, 1.2), 屑 = 點群(t, 200, .3), 泡g = 泡.geometry, 原 = 泡g.attributes.position.array.slice(); 泡.scale.setScalar(.01);
    const 抖 = p => { const P = 泡g.attributes.position; for (let i = 0; i < P.count; i++) { const x = 原[i * 3], y = 原[i * 3 + 1], z = 原[i * 3 + 2], w = 1 + Math.sin(x * 5 + p * 20) * .03 + Math.cos(y * 6 - p * 17) * .03; P.setXYZ(i, x * w, y * w, z * w); } P.needsUpdate = true; };
    await Promise.all([字收(t, .25, 口), 動(.25, k => { 嘴.scale.setScalar(Math.max(.01, 回彈(k))); 朝鏡(t, 嘴); })]);
    /* 呼～泡泡越吹越大，飄到敵人身上 */
    await 動(.65, (k, p) => { const 半 = .15 + (R - .15) * k; 泡.position.copy(口.clone().lerp(心, 衝出(k))); 泡.scale.setScalar(半); 抖(p); 光.position.copy(泡.position).addScaledVector(t.右, -半 * .4).add(V(0, 半 * .45, 0)).addScaledVector(t.前, -半 * .8); 光.scale.setScalar(半 * .5); 嘴.scale.set(1 + Math.sin(p * 20) * .05, 1 - Math.sin(p * 20) * .05, 1); }, x => x);
    /* 啵！ */
    t.打(1.3); 泡.visible = 光.visible = false;
    const a = 噴(t, 屑, 心, 屑.n, ['#ff8fc8', '#ffd0e8', '#ffffff'], 4.5 * s, .8, 2);
    await 動(.5, k => 淡(嘴, 1 - k));
    await a;
  }),

  /* 伸：手臂伸長長，一拳打過去 */
  伸: 魔('力', '射', '伸長拳頭', '手臂一直伸長，一拳打過去', async t => {
    const { THREE: T, V, 動, 心, 起 } = t, s = 級比(t);
    const 拳 = await t.取模('具_拳', { 置中: true, 亮: 1.5, 染: .05 }), 臂 = 群(t, new T.CylinderGeometry(1, 1, 1, 14), 實材(t, '#ffd0a0', { 發: .3 }), 4), 紋 = 群(t, new T.TorusGeometry(1, .14, 6, 16), 實材(t, '#ff6a4a', { 發: .4 }), 4);
    const 肩 = 起.clone().addScaledVector(t.右, .8).add(V(0, -.45, 0)), 向 = 心.clone().sub(肩), 長 = 向.length() - .5 * s; 向.normalize();
    const Q = new T.Quaternion().setFromUnitVectors(V(0, 1, 0), 向), 線 = 點群(t, 80, .2), 星 = 點群(t, 160, .3), 黃 = new T.Color('#fff0a0');
    拳.scale.setScalar(.01);
    const 伸 = L => { for (let i = 0; i < 4; i++) { const a = L * i / 4, b = L * (i + 1) / 4, r = (.16 - i * .025) * s; 臂.擺(i, 肩.clone().addScaledVector(向, (a + b) / 2), Q, [r, Math.max(.01, b - a), r]); 紋.擺(i, 肩.clone().addScaledVector(向, b), Q.clone().multiply(new T.Quaternion().setFromAxisAngle(V(1, 0, 0), Math.PI / 2)), r * 1.05); } 臂.更(); 紋.更(); 拳.position.copy(肩).addScaledVector(向, L + .25 * s); 拳.quaternion.copy(Q).multiply(new T.Quaternion().setFromAxisAngle(V(1, 0, 0), -Math.PI / 2)); };
    await Promise.all([字收(t, .25, 肩), 動(.25, k => { 拳.scale.setScalar(.6 * s * 回彈(k)); 伸(.1); })]);
    /* 往後縮一下，再用力伸出去 */
    await 動(.15, k => 伸(.1 - k * .05));
    await 動(.22, k => { 伸(.05 + 長 * k); for (let j = 0; j < 線.n; j++) { 線.放(j, 肩.clone().addScaledVector(向, 長 * k * j / 線.n).addScaledVector(t.右, Math.sin(j) * .15).add(V(0, Math.cos(j * 1.7) * .15, 0))); 線.染(j, 黃, 1.5); } 線.更(); }, x => x * x);
    t.打(1.6);
    const a = 噴(t, 星, 心, 星.n, ['#fff0a0', '#ffffff', '#ff9a6a'], 4.5 * s, .8, 1);
    await 動(.2, () => { });
    await 動(.35, k => { 伸(長 * (1 - 衝出(k))); 線.material.opacity = 1 - k; 淡(拳, 1 - k); });
    await a;
  }),

  /* 飽：熱飯彈三下越來越大，打個嗝，飽足的暖意飄到我身上 */
  飽: 魔('心', '環', '吃飽打嗝', '熱飯越吃越飽，打一個嗝，暖暖的飽足感飄到我身上', async t => {
    const { THREE: T, V, 動 } = t, 飯 = await 主角(t, '具_飯', .8), 位 = 我前(t, 1.8, .4, -.5);
    const 嗝 = 貼片(t, .6, .3, 256, 128, (c, w, h) => { c.font = 'bold 84px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineWidth = 10; c.strokeStyle = '#a04060'; c.strokeText('嗝～', w / 2, h / 2); c.fillStyle = '#ffd0e0'; c.fillText('嗝～', w / 2, h / 2); }, { 強: 1.1 });
    const 表 = 表情圖(t, ['💗', '😋', '✨'], 96), 流 = 暖流(t, 位, { 表, 號: [0, 1, 0, 2, 0], 色們: ['#ffb070', '#ffe0a0', '#ff9ab0'] });
    飯.position.copy(位); 面向我(t, 飯); 嗝.visible = false;
    const 全程 = 動(1.75, (k, p) => 流(p, 飯.position), x => x);
    await Promise.all([字收(t, .25, 位), 動(.32, k => 定大(飯, 回彈(k)))]);
    /* 彈三下，越來越大 */
    await 動(.27, (k, p) => { 飯.position.copy(位).add(V(0, Math.abs(Math.sin(p * 3 * 3.14)) * .14, 0)); 定大(飯, 1 + p * .35); });
    嗝.visible = true;
    const 推 = 光波推(t, 位, '#ffd0a0', .3, .5);
    await 動(1, (k, p) => { 嗝.position.copy(位).add(V(0, .5 + p * .25, 0)); 朝鏡(t, 嗝); 嗝.scale.setScalar(Math.max(.01, 回彈(Math.min(1, p * 4)))); 淡(嗝, 1 - Math.max(0, p - .6) * 2.5); 定大(飯, 1.35 - Math.sin(Math.min(1, p * 5) * 3.14) * .1); 淡(飯, 1 - Math.max(0, p - .65) * 2.8); }, x => x);
    await 推; await 全程;
  }),

  /* 沙：沙子龍捲風 */
  沙: 魔('土', '環', '沙子龍捲風', '沙子捲成龍捲風，呼呼轉過去', async t => {
    const { THREE: T, V, 動, 心, 底 } = t, s = 級比(t), { 寬, 高 } = 敵大(t), 橫 = t.右.clone().setY(0).normalize(), H = (高 + .8) * s;
    const 沙 = 點群(t, 380, .18), 塵 = 點群(t, 50, .9, 霧圖), 色們 = ['#f0c878', '#d8a050', '#fff0c0'].map(c => new T.Color(c));
    const 粒 = []; for (let j = 0; j < 沙.n; j++) 粒.push([t.隨(0, 1), t.隨(0, 6.28), t.隨(.85, 1.15)]);
    const 起點 = 底.clone().addScaledVector(橫, -3.2).setY(t.地), 終點 = 底.clone().setY(t.地);
    const 畫 = (中, 大, p, 亮) => { 粒.forEach(([u, a, m], j) => { const y = u * H * 大, r = (.15 + u * u * (寬 * .5 + .6)) * s * 大 * m, 角 = a + p * 16 * (1.3 - u * .5); 沙.放(j, 中.x + Math.cos(角) * r, 中.y + y, 中.z + Math.sin(角) * r); 沙.染(j, 色們[j % 3], .85 * 亮); }); 沙.更(); for (let j = 0; j < 塵.n; j++) { const a = j * 2.4 + p * 5; 塵.放(j, 中.x + Math.cos(a) * 1.1 * s, 中.y + .2 + (j % 5) * .15, 中.z + Math.sin(a) * 1.1 * s); 塵.染(j, 色們[1], .5 * 亮); } 塵.更(); };
    await 字收(t, .25, 起點.clone().setY(t.地 + .5));
    let 打了 = false;
    await 動(.85, (k, p) => { const 中 = 起點.clone().lerp(終點, t.夾(p * 1.5, 0, 1)); 畫(中, Math.min(1, p * 3), p, 1); if (!打了 && p > .78) { 打了 = true; t.打(1.3); } }, x => x);
    await 動(.5, (k, p) => 畫(終點, 1 + k * .5, .85 + p * .5, 1 - k));
  }),

  /* 急：鬧鐘響，急急衝過去 */
  急: 魔('雷', '射', '十萬火急', '鬧鐘響了！急急忙忙衝過去', async t => {
    const { THREE: T, V, 動, 心, 起 } = t, s = 級比(t), 表 = 表情圖(t, ['⏰']);
    const 鐘 = 格片(t, 表, 0, 1.1 * s, 1.1 * s), 位 = 起.clone().lerp(心, .32).addScaledVector(t.右, -.8).add(V(0, .1, 0)); 鐘.position.copy(位); 鐘.scale.setScalar(.01);
    const 響 = 群(t, new T.PlaneGeometry(.05, .3), 光材(t, '#fff3a0', { 強: 1.8 }), 6), 電 = 點群(t, 240, .2), 球 = 光球(t, '#fff3a0', .6 * s, 2), 黃 = new T.Color('#fff3a0'), 白 = new T.Color('#ffffff'); 球.visible = false;
    await Promise.all([字收(t, .25, 位), 動(.2, k => { 鐘.scale.setScalar(Math.max(.01, 回彈(k))); 朝鏡(t, 鐘); })]);
    /* 鈴鈴鈴！ */
    await 動(.35, (k, p) => { 朝鏡(t, 鐘); 鐘.rotateZ(Math.sin(p * 60) * .18); for (let i = 0; i < 6; i++) { const a = (i / 6 - .5) * 2.4 + Math.PI / 2, r = (.7 + Math.sin(p * 40 + i) * .08) * s; 響.擺(i, 位.clone().addScaledVector(t.右, Math.cos(a) * r).add(V(0, Math.sin(a) * r, 0)), t.cam.quaternion.clone().multiply(new T.Quaternion().setFromAxisAngle(V(0, 0, 1), a - Math.PI / 2)), s); } 響.更(); });
    /* 閃電一樣，之字形衝過去 */
    const 折 = [位.clone()]; for (let i = 1; i < 5; i++) 折.push(位.clone().lerp(心, i / 5).addScaledVector(t.右, (i % 2 ? 1 : -1) * .9 * s).add(V(0, (i % 2 ? .3 : -.2), 0))); 折.push(心.clone());
    const 路 = u => { const f = Math.min(4.999, u * 5), i = Math.floor(f); return 折[i].clone().lerp(折[i + 1], f - i); };
    球.visible = true;
    await 動(.3, k => { 球.position.copy(路(k)); for (let j = 0; j < 電.n; j++) { const u = j / 電.n; if (u > k) { 電.藏(j); continue; } 電.放(j, 路(u).add(V(t.隨(-.04, .04), t.隨(-.04, .04), 0))); 電.染(j, j % 3 ? 黃 : 白, 2); } 電.更(); 淡(鐘, 1 - k); 響.material.opacity = 1 - k; }, x => x);
    t.打(1.5); 球.visible = false;
    await 動(.5, k => { 電.material.opacity = 1 - k; });
  }),

  /* 服：法師袍被風吹到我面前，撐開變成護盾 */
  服: 魔('風', '波', '法袍飛飛', '法師袍被風吹到我面前，撐開變成護盾', async t => {
    const { THREE: T, V, 動 } = t, 袍 = await 主角(t, '具_袍', 1.1), 位 = 我前(t, 1.95, 0, -.4), 起點 = 我前(t, 3.2, 2.2, .3), 盾 = 護盾(t, '#8fc8ff', .78, 2.1, -.25), 風 = 點群(t, 180, .12, 霧圖), 白 = new T.Color('#dff4ff');
    袍.position.copy(起點); 面向我(t, 袍); const b = 袍.userData.比;
    const 吹 = (p, 亮) => { for (let j = 0; j < 風.n; j++) { const q = (j / 風.n + p * 1.5) % 1; 風.放(j, 起點.clone().lerp(位, q).add(V(0, Math.sin(j * 3.1) * .4, 0)).addScaledVector(t.前, Math.cos(j * 2.3) * .3)); 風.染(j, 白, .35 * 亮 * Math.sin(q * 3.14)); } 風.更(); };
    await Promise.all([字收(t, .25, 位), 動(.42, (k, p) => { 定大(袍, Math.max(.02, 衝出(Math.min(1, k * 2)))); 袍.position.copy(弧(t, 起點, 位, 衝出(k), .5)); 面向我(t, 袍); 袍.rotation.z = (1 - k) * .8 + Math.sin(p * 12) * .1; 吹(p, 1); 盾.開(t.夾(k * 1.5 - .5, 0, 1)); })]);
    await 動(.18, (k, p) => { 袍.scale.set(b * (1 + k * .35), b, b); 袍.rotation.z = Math.sin(p * 12) * .06 * (1 - k); 吹(.42 + p, 1 - k); });
    const 推 = 光波推(t, 盾.position, '#bfe0ff', .3, .6);
    await 動(.95, (k, p) => { 吹(.6 + p, 0); 袍.rotation.z = Math.sin(p * 10) * .04; 盾.material.opacity = 1 + Math.sin(p * 12) * .12; if (p > .55) { const f = 1 - (p - .55) / .45; 淡(袍, f); 盾.material.opacity = f; } }, x => x);
    await 推;
  }),

  /* 站：小兵站起來，在我前面排成一隊 */
  站: 魔('土', '升', '小兵站好', '小兵一個個站起來，在我前面排成一隊保護我', async t => {
    const { THREE: T, V, 動 } = t, n = 級數(t, 5, .67), sc = 1;
    const 身g = new T.CylinderGeometry(.17, .2, .6, 10); 身g.translate(0, .3, 0); const 頭g = new T.SphereGeometry(.15, 12, 10); 頭g.translate(0, .76, 0); const 帽g = new T.CylinderGeometry(.13, .15, .32, 10); 帽g.translate(0, 1.02, 0); const 槍g = new T.CylinderGeometry(.02, .02, 1.3, 6); 槍g.translate(.26, .65, 0); const 牌g = new T.CylinderGeometry(.17, .17, .03, 18); 牌g.rotateX(Math.PI / 2); 牌g.translate(-.25, .38, .06);
    const 身 = 群(t, 身g, 邊光(實材(t, '#3a6ad0', { 發: .15 }), '#bfe0ff', .5), n), 頭 = 群(t, 頭g, 實材(t, '#ffd8b0', { 發: .3 }), n), 帽 = 群(t, 帽g, 邊光(實材(t, '#e03040', { 發: .3 }), '#ffc0c0', .6), n), 槍 = 群(t, 槍g, 實材(t, '#ffd34a', { 金: .7, 發: .4 }), n), 牌 = 群(t, 牌g, 邊光(實材(t, '#ffc030', { 金: .7, 發: .3 }), '#fff0b0', .8), n), 件 = [身, 頭, 帽, 槍, 牌];
    const 塵 = 點群(t, 100, .3, 霧圖), 米 = new T.Color('#e8d0a8'), 牆 = 加(t, new T.Mesh(new T.PlaneGeometry(2.9, 1.3), 光材(t, '#9fd0ff', { 強: .7, map: 束圖 })), 我地(t, 2.35).add(V(0, .65, 0))); 面向我(t, 牆); 牆.scale.y = .01;
    const 位 = i => 我地(t, 2.6, (i / Math.max(1, n - 1) - .5) * 2.3);
    const 姿 = 起 => { for (let i = 0; i < n; i++) { const P = 位(i), 面 = Math.atan2(t.心.x - P.x, t.心.z - P.z), Q = new T.Quaternion().setFromAxisAngle(V(0, 1, 0), 面).multiply(new T.Quaternion().setFromAxisAngle(V(1, 0, 0), -(1 - 起(i)) * Math.PI / 2)); 件.forEach(m => m.擺(i, P, Q, sc)); } 件.forEach(m => m.更()); };
    姿(() => 0);
    await Promise.all([字收(t, .25, 我前(t, 2, 0, -.5)), 動(.45, (k, p) => { 姿(i => 回彈(t.夾(p * 1.8 - i / n * .8, 0, 1))); for (let j = 0; j < 塵.n; j++) { const q = 位(j % n); 塵.放(j, q.x + t.隨(-.4, .4), q.y + .1 + p * .3, q.z + t.隨(-.3, .3)); 塵.染(j, 米, .3 * (1 - p)); } 塵.更(); })]);
    /* 站好！光牆升起 */
    await 動(.15, k => { 姿(() => 1); 牆.scale.y = 衝出(k); });
    const 推 = 光波推(t, 我前(t, 2.3, 0, -.6), '#bfe0ff', .3, .6);
    await 動(1, (k, p) => { 牆.material.opacity = (.7 + Math.sin(p * 12) * .15) * (1 - Math.max(0, p - .6) * 2.5); if (p > .6) 件.forEach(m => { m.material.opacity = 1 - (p - .6) / .4; }); }, x => x);
    await 推;
  }),

  /* 翅：大翅膀一拍，羽毛像飛刀射出去 */
  翅: 魔('風', '射', '羽翼飛刃', '大翅膀一拍，羽毛像飛刀射出去', async t => {
    const { THREE: T, V, 動, 心, 起 } = t, s = 級比(t), 翅 = await 主角(t, '具_翅', 2.2 * s, { 依: 'x' }), n = 級數(t, 3, 1), 位 = 起.clone().lerp(心, .32).add(V(0, .05, 0));
    const 羽們 = []; for (let i = 0; i < n; i++) { const o = await t.取模('具_羽', { 置中: true, 亮: 1.05, 色: '#e8f4ff', 染: .2 }); o.scale.setScalar(.001); 羽們.push(o); }
    const 羽比 = .5 * s / Math.max(.01, 羽們[0]?.userData.尺?.y || 1), 風 = 點群(t, 200, .2), 白 = new T.Color('#dff6ff'), 青 = new T.Color('#8affd8'), 比 = 翅.userData.比;
    const 拍 = a => 翅.scale.set(比 * (1 - Math.sin(a) * .2), 比 * (1 + Math.sin(a) * .06), 比);
    翅.position.copy(位); 面向我(t, 翅);
    await Promise.all([字收(t, .25, 位), 動(.3, k => 翅.scale.set(比 * Math.max(.01, 回彈(k)), 比 * Math.max(.01, 衝出(k)), 比))]);
    await 動(.25, (k, p) => { 拍(p * 9.4); 翅.position.y = 位.y + Math.sin(p * 9) * .08; });
    let 打了 = false;
    await 動(.75, (k, p) => { 拍(1.57 + Math.min(1, p * 4) * 1.57); 羽們.forEach((o, i) => { const u = t.夾((p - i * .07) / .45, 0, 1), 從 = 位.clone().addScaledVector(t.右, (i - (n - 1) / 2) * .35), 到 = 心.clone().addScaledVector(t.右, (i - (n - 1) / 2) * .2).add(V(0, (i % 2 - .5) * .3, 0)); o.visible = u > 0 && u < 1; o.position.copy(從.lerp(到, u)); o.lookAt(到); o.rotateX(Math.PI / 2); o.rotateY(p * 20); o.scale.setScalar(羽比); }); for (let j = 0; j < 風.n; j++) { const q = (j / 風.n + p * 1.6) % 1; 風.放(j, 位.clone().lerp(心, q).addScaledVector(t.右, Math.sin(j * 7) * (.2 + q * .6)).add(V(0, Math.cos(j * 5) * (.2 + q * .4), 0))); 風.染(j, j % 3 ? 白 : 青, .8 * Math.min(1, p * 3) * (1 - Math.max(0, p - .8) * 5)); } 風.更(); if (!打了 && p > .48) { 打了 = true; t.打(.9); } if (p > .7) 淡(翅, (1 - p) * 3.3); }, x => x);
    await t.停(.1);
  }),

  /* 膀：大翅膀在我前面合起來擋住 */
  膀: 魔('力', '波', '大力振翅', '大翅膀在我前面合起來擋住，再一拍把敵人推開', async t => {
    const { THREE: T, V, 動 } = t, 翅 = await 主角(t, '具_翅', 2.6, { 依: 'x' }), 位 = 我前(t, 2.1, 0, -.3), 盾 = 護盾(t, '#e0f8ff', .6, 1.95, -.25, .9), 羽 = 點群(t, 120, .1), 白 = new T.Color('#f0fbff');
    翅.position.copy(位); 面向我(t, 翅); const b = 翅.userData.比;
    await Promise.all([字收(t, .25, 位), 動(.35, k => 翅.scale.set(b * Math.max(.01, 衝出(k)), b * Math.max(.01, 回彈(k)), b))]);
    /* 往內合起來，包在我前面 */
    await 動(.25, k => { 翅.scale.set(b * (1 - k * .45), b * (1 + k * .08), b); 翅.position.copy(位).addScaledVector(t.前, -k * .15); 盾.開(衝出(k)); });
    const 推 = 光波推(t, 盾.position, '#e8fbff', .28, .6);
    await 動(.95, (k, p) => { const 拍 = Math.sin(Math.min(1, p * 3) * 3.14); 翅.scale.set(b * (.55 + 拍 * .25), b * 1.08, b); for (let j = 0; j < 羽.n; j++) { const q = (j / 羽.n + p) % 1, a = j * 2.4; 羽.放(j, 位.clone().addScaledVector(t.右, Math.cos(a) * (.4 + q * .8)).add(V(0, Math.sin(a) * .5 - q * .5, 0))); 羽.染(j, 白, .7 * Math.sin(q * 3.14) * (1 - Math.max(0, p - .6) * 2.5)); } 羽.更(); if (p > .6) { const f = 1 - (p - .6) / .4; 淡(翅, f); 盾.material.opacity = f; } }, x => x);
    await 推;
  }),

  /* 充：電池充滿電 */
  充: 魔('雷', '召', '充電電池', '電池一格一格充滿，放電！', async t => {
    const { THREE: T, V, 動, 心, 起 } = t, s = 級比(t) * .85;
    const 池 = new T.Group(), 殼 = new T.Mesh(new T.BoxGeometry(.7, 1.4, .5), new T.MeshStandardMaterial({ color: '#9fb0c8', transparent: true, opacity: .35, metalness: .6, roughness: .2, depthWrite: false })), 頭 = new T.Mesh(new T.CylinderGeometry(.14, .14, .12, 14), 實材(t, '#d0d8e8', { 金: .8, 發: .3 }));
    頭.position.y = .76; const 格 = new T.InstancedMesh(new T.BoxGeometry(.56, .2, .4), new T.MeshBasicMaterial({ color: '#ffffff', transparent: true }), 5), D = new T.Object3D(); for (let i = 0; i < 5; i++) { D.position.set(0, -.52 + i * .26, 0); D.scale.setScalar(.001); D.updateMatrix(); 格.setMatrixAt(i, D.matrix); }
    池.add(殼, 頭, 格); const 位 = 起.clone().lerp(心, .4).addScaledVector(t.右, -.8).add(V(0, -.1, 0)); 加(t, 池, 位); 池.scale.setScalar(.01);
    const 電 = 群(t, new T.BoxGeometry(.05, 1, .05), 光材(t, '#fff7a0', { 強: 2.2 }), 8), 火花 = 點群(t, 160, .24);
    await Promise.all([字收(t, .25, 位), 動(.25, k => { 池.scale.setScalar(s * 回彈(k)); 朝鏡(t, 池); })]);
    /* 一格、兩格、三格…… */
    const 色們 = ['#ff4a4a', '#ff9a3a', '#ffe04a', '#a0ff5a', '#4aff8a'].map(c => new T.Color(c).multiplyScalar(1.6));
    await 動(.55, (k, p) => { const 滿 = k * 5; for (let i = 0; i < 5; i++) { const u = t.夾(滿 - i, 0, 1); D.position.set(0, -.52 + i * .26, 0); D.scale.set(1, Math.max(.001, u), 1); D.updateMatrix(); 格.setMatrixAt(i, D.matrix); 格.setColorAt(i, 色們[Math.min(4, Math.floor(滿))]); } 格.instanceMatrix.needsUpdate = true; 格.instanceColor.needsUpdate = true; 朝鏡(t, 池); 池.rotateZ(Math.sin(p * 40) * .02 * k); }, x => x);
    /* 滋滋！放電 */
    const 頂 = 位.clone().add(V(0, .8 * s, 0)), 折 = [頂]; for (let i = 1; i <= 8; i++) 折.push(頂.clone().lerp(心, i / 8).add(V(t.隨(-.25, .25), t.隨(-.25, .25), t.隨(-.2, .2))));
    for (let i = 0; i < 8; i++) { const a = 折[i], b = 折[i + 1], d = b.clone().sub(a); 電.擺(i, a.clone().lerp(b, .5), new T.Quaternion().setFromUnitVectors(V(0, 1, 0), d.clone().normalize()), [s * 1.2, d.length(), s * 1.2]); } 電.更();
    t.打(1.4);
    const a = 噴(t, 火花, 心, 火花.n, ['#fff7a0', '#ffffff', '#a0e0ff'], 4 * s, .7, 1);
    await 動(.55, (k, p) => { 電.visible = Math.floor(p * 14) % 2 === 0 && p < .6; 淡(池, 1 - Math.max(0, p - .3) * 1.5); });
    await a;
  }),

  /* 念：翻開書本，暖暖的字飛到我身邊 */
  念: 魔('心', '射', '書本飛字', '翻開書本念一念，暖暖的字一個個飛到我身邊', async t => {
    const { THREE: T, V, 動 } = t, n = 級數(t, 3, .67), 字們 = '天地人你我他日月';
    const 頁圖 = t.畫布圖(256, 128, (c, w, h) => { c.fillStyle = '#f2e6d0'; c.fillRect(0, 0, w, h); c.strokeStyle = '#c8b8a0'; c.lineWidth = 2; for (let y = 20; y < h; y += 14) { c.beginPath(); c.moveTo(14, y); c.lineTo(w / 2 - 10, y); c.moveTo(w / 2 + 10, y); c.lineTo(w - 14, y); c.stroke(); } c.fillStyle = '#d0a060'; c.fillRect(w / 2 - 2, 0, 4, h); });
    const 字圖 = t.畫布圖(512, 64, c => { c.font = 'bold 50px serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineWidth = 6; c.strokeStyle = '#a05a10'; c.fillStyle = '#fff3c0'; for (let i = 0; i < 8; i++) { c.strokeText(字們[i], i * 64 + 32, 34); c.fillText(字們[i], i * 64 + 32, 34); } });
    const 書 = new T.Group(), 頁材 = new T.MeshStandardMaterial({ map: 頁圖, emissiveMap: 頁圖, emissive: new T.Color('#ffffff'), emissiveIntensity: .18, roughness: .8, transparent: true, side: T.DoubleSide }), 左 = new T.Group(), 右 = new T.Group();
    const 左頁 = new T.Mesh(new T.PlaneGeometry(.6, .8), 頁材), 右頁 = new T.Mesh(new T.PlaneGeometry(.6, .8), 頁材); 左頁.position.x = -.3; 右頁.position.x = .3; const uvL = 左頁.geometry.attributes.uv, uvR = 右頁.geometry.attributes.uv; for (let i = 0; i < 4; i++) { uvL.setX(i, uvL.getX(i) * .5); uvR.setX(i, .5 + uvR.getX(i) * .5); }
    左.add(左頁); 右.add(右頁); 書.add(左, 右); const 位 = 我前(t, 1.85, 0, -.62); 加(t, 書, 位); 書.scale.setScalar(.01);
    const 字材 = 圖材(t, 字圖, { 強: 1.3 }), 片們 = []; for (let i = 0; i < n; i++) { const g = new T.PlaneGeometry(.35, .35), uv = g.attributes.uv; for (let k = 0; k < 4; k++) uv.setX(k, (i + uv.getX(k)) / 8); const m = new T.Mesh(g, 字材); m.visible = false; t.fx.add(m); 片們.push(m); }
    const 流 = 暖流(t, 位, { 色們: ['#ffe9a0', '#ffd08a', '#fff6d0'], n: 120 }), 開 = k => { 左.rotation.y = (1 - k) * Math.PI * .5; 右.rotation.y = -(1 - k) * Math.PI * .5; };
    開(0);
    const 全程 = 動(1.75, (k, p) => 流(Math.max(0, p * 1.1 - .1), 位.clone().add(V(0, .2, 0))), x => x);
    await Promise.all([字收(t, .25, 位), 動(.3, k => { 書.scale.setScalar(Math.max(.01, 回彈(k))); 朝鏡(t, 書); 書.rotateX(-.75); })]);
    await 動(.2, k => 開(衝出(k)));
    const 推 = 光波推(t, 位.clone().add(V(0, .3, 0)), '#fff0c0', .3, .5);
    await 動(1.05, (k, p) => { 片們.forEach((m, i) => { const u = t.夾((p - i * .07) / .55, 0, 1); m.visible = u > 0 && u < 1; if (!m.visible) return; const 終 = 我前(t, 1.1, (i % 2 ? 1 : -1) * (.25 + (i % 3) * .1), -.05 + (i % 3) * .08); m.position.copy(位.clone().add(V(0, .15, 0)).lerp(終, u * u * (3 - 2 * u))).add(V(0, Math.sin(u * 3.14) * .25, 0)); 朝鏡(t, m); m.scale.setScalar(Math.max(.01, (.4 + u * .3) * (u > .85 ? (1 - u) / .15 : 1))); }); 淡(書, 1 - Math.max(0, p - .65) * 2.8); }, x => x);
    await 推; await 全程;
  }),
};

/* ═══════════ 第 6 課 ═══════════ */
const 第6課 = {
  /* 灰：立體大掃把把灰塵捲成一團滾過去 */
  灰: 魔('土', '波', '灰塵滾滾', '大掃把一掃，灰塵捲成一大團滾過去', async t => {
    const { THREE: T, V, 動, 心, 底 } = t, s = 級比(t), { 高 } = 敵大(t), { 向, 橫 } = 地路(t);
    /* 掃把：木柄（有邊光）＋紅綁繩＋稻草色掃把毛（一條條深淺紋） */
    const 毛g = new T.ConeGeometry(.36, .72, 28, 4, true), 色 = [], Pm = 毛g.attributes.position; for (let i = 0; i < Pm.count; i++) { const a = Math.atan2(Pm.getZ(i), Pm.getX(i)), d = .75 + .25 * Math.sin(a * 37) * Math.sin(a * 11), y = .8 + (Pm.getY(i) + .36) * .3; 色.push(.98 * d * y, .82 * d * y, .45 * d * y); } 毛g.setAttribute('color', new T.Float32BufferAttribute(色, 3));
    const 帚 = new T.Group(), 柄 = new T.Mesh(new T.CylinderGeometry(.035, .042, 1.5, 10), 邊光(實材(t, '#a0683a', { 發: .15, 粗: .6 }), '#ffd8a0', .6)), 綁 = new T.Mesh(new T.CylinderGeometry(.09, .12, .14, 14), 實材(t, '#c83030', { 發: .25 })), 毛 = new T.Mesh(毛g, 邊光(實材(t, '#ffffff', { 發: .2, 粗: .8, vertexColors: true, side: T.DoubleSide }), '#fff0b0', .7));
    毛.position.y = .36; 綁.position.y = .74; 柄.position.y = 1.55; 帚.add(柄, 綁, 毛); 加(t, 帚); 帚.scale.setScalar(.01);
    const 起點 = 底.clone().addScaledVector(橫, -1 * s).addScaledVector(向, -2.3).setY(t.地), 終點 = 底.clone().addScaledVector(橫, -.8 * s).addScaledVector(向, -1.2).setY(t.地);
    const 塵 = 點群(t, 180, .6, 霧圖), 屑 = 點群(t, 120, .1), 灰 = new T.Color('#a89c88'), 深 = new T.Color('#6a5c4e'), 金 = new T.Color('#ffe0a0');
    const 擺帚 = (P, 傾) => { 帚.position.copy(P); 面向我(t, 帚); 帚.rotateZ(-.25 + 傾); };
    await Promise.all([字收(t, .25, 起點.clone().setY(t.地 + 1)), 動(.3, k => { 帚.scale.setScalar(Math.max(.01, .9 * s * 回彈(k))); 擺帚(起點, (1 - k) * .8); })]);
    let 打了 = false, a, C = 起點.clone();
    const 中了 = () => { 打了 = true; t.打(1.2); a = 餘韻(t, 心, '#e8d8b0', .95 * s); };
    await 動(.85, (k, p) => { const 掃 = t.夾(p / .7, 0, 1); 擺帚(起點.clone().lerp(終點, 衝出(掃)), Math.sin(p * 22) * .25); C = 起點.clone().addScaledVector(橫, .6).lerp(底, 衝出(掃) * .95 + .05).setY(t.地 + .5 + 掃 * 高 * .25); const 大 = (.35 + 掃 * .6) * s;
      for (let j = 0; j < 塵.n; j++) { const a0 = j * 2.39996 + p * 8 * (j % 2 ? 1 : -1), h = ((j * .618) % 1) * 2 - 1, r = Math.sqrt(1 - h * h) * 大; 塵.放(j, C.clone().add(V(Math.cos(a0) * r, h * 大 * .8, Math.sin(a0) * r))); 塵.染(j, j % 3 ? 灰 : 深, .32 * Math.min(1, p * 5)); } 塵.更();
      for (let j = 0; j < 屑.n; j++) { const q = (j / 屑.n + p * 2) % 1; 屑.放(j, C.clone().add(V(Math.sin(j * 5) * q * 大, q * 大 * 1.2, Math.cos(j * 3) * q * 大))); 屑.染(j, j % 4 ? 灰 : 金, 1 - q); } 屑.更();
      if (!打了 && 掃 >= 1) 中了(); }, x => x);
    if (!打了) 中了();
    /* 灰塵團炸開往外散 */
    await 動(.55, (k, p) => { 淡(帚, 1 - k); for (let j = 0; j < 塵.n; j++) { const a0 = j * 2.39996, h = ((j * .618) % 1) * 2 - 1, r = Math.sqrt(1 - h * h) * (1 + 衝出(p) * 1.5) * s; 塵.放(j, C.clone().add(V(Math.cos(a0) * r, h * r * .6, Math.sin(a0) * r))); } 塵.更(); 塵.material.opacity = 1 - k; 屑.material.opacity = 1 - k; });
    await a;
  }),

  /* 涼：大扇子搧出涼風 */
  涼: 魔('風', '波', '涼風扇扇', '大扇子搧一搧，涼風吹過去', async t => {
    const { THREE: T, V, 動, 心, 起 } = t, s = 級比(t);
    const 扇圖 = t.畫布圖(256, 128, (c, w, h) => { c.translate(w / 2, h - 4); const g = c.createRadialGradient(0, 0, 20, 0, 0, 124); g.addColorStop(0, '#e0fff8'); g.addColorStop(1, '#5fd8c8'); c.fillStyle = g; c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, 122, Math.PI, 0); c.closePath(); c.fill(); c.strokeStyle = '#2a8a80'; c.lineWidth = 3; for (let i = 0; i <= 10; i++) { const a = Math.PI + i / 10 * Math.PI; c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(a) * 122, Math.sin(a) * 122); c.stroke(); } c.fillStyle = '#ffffff'; c.font = 'bold 40px sans-serif'; c.textAlign = 'center'; c.fillText('涼', 0, -60); });
    const 扇g = new T.PlaneGeometry(1.6, .8); 扇g.translate(0, .4, 0); const 扇 = 加(t, new T.Mesh(扇g, 圖材(t, 扇圖, { 強: 1.15 }))), 位 = 起.clone().lerp(心, .35).addScaledVector(t.右, -.8).add(V(0, -.4, 0)); 扇.position.copy(位); 扇.scale.set(.01, s, s);
    const 風 = 點群(t, 300, .2), 薄 = 群(t, new T.PlaneGeometry(1, .05), 光材(t, '#b8fff0', { 強: 1.3 }), 10), 青 = new T.Color('#b8fff0'), 白 = new T.Color('#ffffff');
    const 粒 = []; for (let j = 0; j < 風.n; j++) 粒.push([t.隨(0, 1), t.隨(-1, 1), t.隨(-1, 1)]);
    await Promise.all([字收(t, .25, 位), 動(.3, k => { 扇.scale.set(s * 衝出(k), s, s); 朝鏡(t, 扇); 扇.rotateZ(-.5); })]);
    let 打了 = false;
    await 動(.95, (k, p) => { 朝鏡(t, 扇); 扇.rotateZ(-.5 + Math.sin(p * 14) * .5); const 強 = Math.min(1, p * 3); 粒.forEach(([u, a, b], j) => { const q = (u + p * 1.8) % 1, P = 位.clone().add(V(0, .4 * s, 0)).lerp(心, q); P.addScaledVector(t.右, a * (.3 + q * .8) + Math.sin(q * 8 + j) * .1).add(V(0, b * (.3 + q * .6), 0)); 風.放(j, P); 風.染(j, j % 3 ? 青 : 白, 1.3 * 強 * (1 - Math.max(0, p - .8) * 5)); }); 風.更(); for (let i = 0; i < 10; i++) { const q = (i / 10 + p * 1.5) % 1; 薄.擺(i, 位.clone().add(V(0, .4 * s, 0)).lerp(心, q).add(V(0, (i % 3 - 1) * .3, 0)), t.cam.quaternion.clone().multiply(new T.Quaternion().setFromAxisAngle(V(0, 0, 1), Math.sin(q * 6 + i) * .3)), [s * (.5 + q), 1, 1]); } 薄.更(); 薄.material.opacity = 強 * (1 - Math.max(0, p - .8) * 5); if (!打了 && p > .45) { 打了 = true; t.打(1.1); } if (p > .75) 淡(扇, (1 - p) * 4); }, x => x);
    await t.停(.15);
  }),

  /* 牠：小狗衝出來撲過去，留下一串腳印 */
  牠: 魔('獸', '召', '小狗撲撲', '小狗牠衝出來，撲過去', async t => {
    const { THREE: T, V, 動, 心, 底 } = t, s = 級比(t), { 寬 } = 敵大(t), { 向, 橫 } = 地路(t), 狗 = await 主角(t, '具_狗', 1.1 * s, { 依: 'max' });
    const 印圖 = t.畫布圖(128, 128, c => { c.fillStyle = '#ffd0f0'; c.shadowColor = '#ff9ad0'; c.shadowBlur = 10; c.beginPath(); c.ellipse(64, 80, 30, 26, 0, 0, 7); c.fill(); for (const [x, y] of [[30, 40], [52, 26], [76, 26], [98, 40]]) { c.beginPath(); c.arc(x, y, 12, 0, 7); c.fill(); } });
    const 印 = 群(t, new T.PlaneGeometry(.35, .35), 圖材(t, 印圖, { 強: 1, 亮加: true }), 6), 星 = 點群(t, 150, .24); 印.renderOrder = 2;
    const 起點 = 底.clone().addScaledVector(橫, 寬 * .5 + .7).addScaledVector(向, -1.7).setY(t.地), 撲點 = 心.clone().addScaledVector(向, -.35), 角 = Math.atan2(-橫.x, -橫.z);
    狗.rotation.y = Math.atan2(底.x - 起點.x, 底.z - 起點.z);
    await Promise.all([字收(t, .25, 起點.clone().setY(t.地 + .5)), 動(.3, k => { 定大(狗, 回彈(k)); 貼地(狗, 起點); 狗.position.y += Math.sin(k * 3.14) * .35; })]);
    /* 蹲低、蓄力 */
    await 動(.2, k => { const b = 狗.userData.比; 狗.scale.set(b * (1 + k * .1), b * (1 - k * .2), b * (1 + k * .1)); 貼地(狗, 起點); 狗.rotation.z = Math.sin(k * 30) * .04; });
    /* 撲！ */
    定大(狗); 狗.rotation.z = 0; 貼地(狗, 起點); const 從 = 狗.position.clone();
    await 動(.3, k => { 狗.position.copy(弧(t, 從, 撲點, k, 1)); 狗.rotation.x = -Math.sin(k * 3.14) * .35; for (let i = 0; i < 6; i++) { const u = i / 6; if (u > k) { 印.藏(i); continue; } 印.擺(i, 起點.clone().lerp(底, u * .8).addScaledVector(向, i % 2 ? .15 : -.15).setY(t.地 + .03), [-Math.PI / 2, 0, 角], s); } 印.更(); }, x => x);
    t.打(1);
    const a = 噴(t, 星, 撲點, 星.n, ['#ffd0f0', '#ffe070', '#ffb070'], 3.5 * s, .8, 1);
    await 動(.55, (k, p) => { const P = 撲點.clone().lerp(從, 衝出(k) * .6); 狗.position.set(P.x, Math.max(從.y, 撲點.y * (1 - k) + 從.y * k + Math.sin(k * 3.14) * .5), P.z); 狗.rotation.x = 0; 淡(狗, 1 - Math.max(0, p - .4) * 1.7); 印.material.opacity = 1 - k; });
    await a;
  }),

  /* 鼓：大鼓跳出來，鼓棒咚咚咚，聲波震過去 */
  鼓: 魔('聲', '波', '咚咚大鼓', '咚咚咚！打大鼓，聲音震過去', async t => {
    const { THREE: T, V, 動, 心, 起 } = t, s = 級比(t), 鼓 = await 主角(t, '具_鼓', 1.1 * s), 位 = 起.clone().lerp(心, .42).addScaledVector(t.右, -.7).add(V(0, -.45, 0));
    鼓.position.copy(位); 面向我(t, 鼓); const y0 = 鼓.rotation.y;
    const 棒 = 群(t, new T.CylinderGeometry(.03, .04, .8, 8), 邊光(實材(t, '#c08040', { 發: .2 }), '#ffd090', .5), 2), 頭 = 群(t, new T.SphereGeometry(.08, 10, 8), 實材(t, '#ff5a5a', { 發: .3 }), 2), 波 = 群(t, new T.RingGeometry(.85, 1, 48), 光材(t, '#ffd870', { 強: 1.1, map: 束圖 }), 4), 音 = 點群(t, 100, .28), 黃 = new T.Color('#ffe070');
    const 頂 = () => 位.clone().add(V(0, 半高(鼓) * .9, 0));
    const 擺棒 = (i, 舉) => { const 根 = 頂().addScaledVector(t.右, (i ? .45 : -.45) * s).add(V(0, .35 * s, 0)).addScaledVector(t.前, -.3 * s), Q = t.cam.quaternion.clone().multiply(new T.Quaternion().setFromAxisAngle(V(0, 0, 1), (i ? 1 : -1) * (.5 - 舉 * .7))).multiply(new T.Quaternion().setFromAxisAngle(V(1, 0, 0), .5 - 舉)); 棒.擺(i, 根, Q, s); 頭.擺(i, 根.clone().add(V(0, .4 * s, 0).applyQuaternion(Q)), null, s); };
    await Promise.all([字收(t, .25, 位), 動(.3, k => { 定大(鼓, 回彈(k)); 鼓.rotation.y = y0 + (1 - 衝出(k)) * 3; 擺棒(0, 0); 擺棒(1, 0); 棒.更(); 頭.更(); })]);
    let 打了 = false;
    await 動(.9, (k, p) => { const 拍 = (p * 3) % 1, 第 = Math.floor(p * 3); for (let i = 0; i < 2; i++) 擺棒(i, (i === 第 % 2) ? Math.abs(Math.sin(拍 * 3.14)) : 1); 棒.更(); 頭.更(); 定大(鼓, 1 + (拍 < .15 ? (1 - 拍 / .15) * .07 : 0)); for (let i = 0; i < 4; i++) { const u = t.夾(p * 2.2 - i * .33, 0, 1); if (u <= 0 || u >= 1) { 波.藏(i); continue; } 波.擺(i, 頂().lerp(心, u), t.cam.quaternion, (.4 + u * 1.2) * s * (i === 3 ? 1.5 : 1)); } 波.更(); for (let j = 0; j < 音.n; j++) { const u = (j / 音.n + p) % 1; 音.放(j, 頂().lerp(心, u).add(V(Math.sin(j * 7) * u * .6, Math.cos(j * 5) * u * .5 + .2, 0))); 音.染(j, 黃, 1 - u); } 音.更(); if (!打了 && p > .55) { 打了 = true; t.打(1); } }, x => x);
    await 動(.3, k => { 淡(鼓, 1 - k); 棒.material.opacity = 頭.material.opacity = 1 - k; 音.material.opacity = 1 - k; 波.material.opacity = 1 - k; });
  }),

  /* 絡：光點連成光網，擋在我前面 */
  絡: 魔('雷', '環', '網絡連線', '光點一個個連起來，變成光網擋在我前面', async t => {
    const { THREE: T, V, 動 } = t, 中 = 我前(t, 1.8, 0, -.2), 位們 = [中.clone()];
    for (const r of [.3, .64]) for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283 + (r > .5 ? .26 : 0); 位們.push(中.clone().addScaledVector(t.右, Math.cos(a) * r).add(V(0, Math.sin(a) * r, 0))); }
    const 邊們 = []; for (let i = 0; i < 6; i++) { 邊們.push([0, 1 + i], [1 + i, 1 + (i + 1) % 6], [1 + i, 7 + i], [7 + i, 7 + (i + 1) % 6]); }
    const 點 = 群(t, new T.SphereGeometry(.035, 10, 8), 光材(t, '#bff0ff', { 強: 1.5 }), 13), 線 = 群(t, new T.CylinderGeometry(.009, .009, 1, 5), 光材(t, '#6fd8ff', { 強: 1.4 }), 24), 電 = 點群(t, 120, .07), 藍 = new T.Color('#c8f4ff'), 盾 = 護盾(t, '#7fd8ff', .7, 1.85, -.2, .7);
    const 連 = (i, j, u) => { const a = 位們[i], e = a.clone().lerp(位們[j], u), d = e.clone().sub(a), L = d.length(); return [a.clone().lerp(e, .5), new T.Quaternion().setFromUnitVectors(V(0, 1, 0), L > 1e-4 ? d.normalize() : V(0, 1, 0)), L]; };
    await Promise.all([字收(t, .25, 中), 動(.22, k => { for (let i = 0; i < 13; i++) 點.擺(i, 位們[i], null, Math.max(.01, 回彈(t.夾(k * 2 - i * .06, 0, 1)))); 點.更(); }), 動(.42, k => { 邊們.forEach(([i, j], e) => { const u = t.夾(k * 2 - e * .035, 0, 1); if (u <= 0) { 線.藏(e); return; } const [P, Q, L] = 連(i, j, u); 線.擺(e, P, Q, [1, Math.max(.01, L), 1]); }); 線.更(); 盾.開(衝出(k)); })]);
    const 推 = 光波推(t, 中, '#9fe8ff', .3, .6);
    await 動(1, (k, p) => { for (let j = 0; j < 電.n; j++) { const [a, b] = 邊們[j % 24], u = (j / 電.n * 5 + p * 2.5) % 1; 電.放(j, 位們[a].clone().lerp(位們[b], u)); 電.染(j, 藍, 1.3 * Math.min(1, p * 4)); } 電.更(); if (p > .6) { const f = 1 - (p - .6) / .4; 線.material.opacity = 點.material.opacity = 電.material.opacity = 盾.material.opacity = f; } }, x => x);
    await 推;
  }),

  /* 欣：金框亮起來，大家拍手稱讚我 */
  欣: 魔('光', '召', '欣賞畫框', '金色畫框亮起來，大家拍手稱讚我，星星和掌聲飄過來', async t => {
    const { THREE: T, V, 動 } = t, 表 = 表情圖(t, ['👏', '✨', '💗', '⭐']), W = 1.5, H = 1, 中 = 我前(t, 2.2, 0, -.2);
    const 框 = new T.Group(), 金材 = 邊光(實材(t, '#e8b830', { 金: .9, 粗: .28, 發: .22 }), '#fff0b0', .8), 條 = new T.InstancedMesh(new T.CylinderGeometry(.045, .045, 1, 12), 金材, 4), 角 = new T.InstancedMesh(new T.SphereGeometry(.08, 14, 10), 金材, 4), D = new T.Object3D();
    [[0, H / 2, W, 1], [0, -H / 2, W, 1], [-W / 2, 0, H, 0], [W / 2, 0, H, 0]].forEach(([x, y, L, 橫], i) => { D.position.set(x, y, 0); D.rotation.set(0, 0, 橫 ? Math.PI / 2 : 0); D.scale.set(1, L, 1); D.updateMatrix(); 條.setMatrixAt(i, D.matrix); D.position.set((i % 2 ? 1 : -1) * W / 2, (i < 2 ? 1 : -1) * H / 2, 0); D.rotation.set(0, 0, 0); D.scale.setScalar(1); D.updateMatrix(); 角.setMatrixAt(i, D.matrix); });
    框.add(條, 角); 加(t, 框, 中); 朝鏡(t, 框); 框.scale.setScalar(.01);
    const 手們 = []; for (let i = 0; i < 2; i++) { const o = 格片(t, 表, 0, .42, .42); o.scale.setScalar(.01); 手們.push(o); }
    const 流 = 暖流(t, 中, { 表, 號: [1, 2, 3], 色們: ['#fff0a0', '#ffd870', '#ffb0c0'], 框色: '#ffc860' });
    const 全程 = 動(1.8, (k, p) => 流(Math.max(0, p * 1.15 - .15)), x => x);
    await Promise.all([字收(t, .25, 中), 動(.38, k => 框.scale.setScalar(Math.max(.01, 回彈(k))))]);
    const 推 = 光波推(t, 中, '#fff0b0', .3, .5);
    await 動(1.1, (k, p) => { 手們.forEach((o, i) => { o.position.copy(中).addScaledVector(t.右, (i ? 1 : -1) * (W / 2 + .3)).add(V(0, -.1, 0)); 朝鏡(t, o); if (i) o.rotateY(Math.PI); o.scale.setScalar(Math.min(1, p * 5) * (1 + Math.abs(Math.sin(p * 18)) * .18)); 淡(o, 1 - Math.max(0, p - .65) * 2.8); }); 朝鏡(t, 框); 框.rotateZ(Math.sin(p * 8) * .02); 淡(框, 1 - Math.max(0, p - .65) * 2.8); }, x => x);
    await 推; await 全程;
  }),

  /* 發：火箭出發 */
  發: 魔('火', '射', '出發火箭', '三、二、一，火箭出發！', async t => {
    const { THREE: T, V, 動, 心, 起 } = t, s = 級比(t) * .8;
    const 箭 = new T.Group(), 身 = new T.Mesh(new T.CylinderGeometry(.18, .2, .9, 16), 實材(t, '#f0f4ff', { 發: .35, 金: .3 })), 頭 = new T.Mesh(new T.ConeGeometry(.18, .4, 16), 實材(t, '#ff3a4a', { 發: .4 })), 窗 = new T.Mesh(new T.CircleGeometry(.08, 16), 實材(t, '#5fc8ff', { 發: .8 })), 翼 = new T.InstancedMesh(new T.BoxGeometry(.03, .3, .22), 實材(t, '#ff3a4a', { 發: .4 }), 3), D = new T.Object3D();
    頭.position.y = .65; 窗.position.set(0, .15, .19); for (let i = 0; i < 3; i++) { const a = i / 3 * 6.283; D.position.set(Math.cos(a) * .2, -.35, Math.sin(a) * .2); D.rotation.set(0, -a, 0); D.updateMatrix(); 翼.setMatrixAt(i, D.matrix); } 箭.add(身, 頭, 窗, 翼);
    const 台 = 起.clone().lerp(心, .35).addScaledVector(t.右, .9).setY(t.地 + .45 * s); 加(t, 箭, 台); 箭.scale.setScalar(.01);
    const 火 = 點群(t, 200, .3), 煙 = 點群(t, 80, .7, 霧圖), 星 = 點群(t, 150, .3), 黃 = new T.Color('#ffd040'), 紅 = new T.Color('#ff5a1a'), 白 = new T.Color('#e8e8f0');
    const 噴火 = (p, 強) => { const 尾 = 箭.localToWorld(V(0, -.5, 0)), 後 = 尾.clone().sub(箭.localToWorld(V(0, 0, 0))).normalize(); for (let j = 0; j < 火.n; j++) { const q = (j / 火.n + p * 4) % 1; 火.放(j, 尾.clone().addScaledVector(後, q * .8 * s).add(V(Math.sin(j * 7) * q * .15, 0, Math.cos(j * 3) * q * .15))); 火.染(j, q < .4 ? 黃 : 紅, 2 * (1 - q) * 強); } 火.更(); };
    await Promise.all([字收(t, .25, 台), 動(.25, k => 箭.scale.setScalar(s * 回彈(k)))]);
    /* 點火，抖一抖 */
    await 動(.25, (k, p) => { 箭.position.copy(台).add(V(Math.sin(p * 80) * .02, 0, 0)); 噴火(p, k); for (let j = 0; j < 煙.n; j++) { const a = j * 2.4; 煙.放(j, 台.x + Math.cos(a) * k * .8, t.地 + .1 + (j % 4) * .08, 台.z + Math.sin(a) * k * .8); 煙.染(j, 白, .45); } 煙.更(); });
    /* 咻～飛過去 */
    const 上 = 台.clone().add(V(0, 1.2, 0)).lerp(心, .3);
    await 動(.35, (k, p) => { const P = k < .5 ? 台.clone().lerp(上, k * 2) : 上.clone().lerp(心, (k - .5) * 2), N = k < .5 ? 上.clone().sub(台) : 心.clone().sub(上); 箭.position.copy(P); 箭.quaternion.setFromUnitVectors(V(0, 1, 0), N.normalize()); 噴火(.25 + p, 1); 煙.material.opacity = 1 - k; }, x => x * x);
    t.打(1.6); 箭.visible = false; 火.visible = false;
    await 噴(t, 星, 心, 星.n, ['#ffd040', '#ff5a1a', '#ffffff'], 5 * s, .8, 1);
  }),

  /* 居：小屋立在我前面，窗戶亮起、罩住我 */
  居: 魔('土', '召', '鄰居小屋', '小房子立在我前面保護我，屋裡的光把敵人推開', async t => {
    const { THREE: T, V, 動 } = t, s = 1.15;
    const 牆圖 = t.畫布圖(128, 128, (c, w, h) => { c.fillStyle = '#ffe8c0'; c.fillRect(0, 0, w, h); c.fillStyle = 'rgba(160,110,60,.25)'; for (let y = 8; y < h; y += 16) c.fillRect(0, y, w, 2); c.fillStyle = '#8a5a2a'; c.fillRect(48, 56, 32, 72); c.fillStyle = '#ffd34a'; c.fillRect(12, 30, 26, 26); c.fillRect(90, 30, 26, 26); c.strokeStyle = '#8a5a2a'; c.lineWidth = 3; c.strokeRect(12, 30, 26, 26); c.strokeRect(90, 30, 26, 26); c.beginPath(); c.moveTo(25, 30); c.lineTo(25, 56); c.moveTo(12, 43); c.lineTo(38, 43); c.moveTo(103, 30); c.lineTo(103, 56); c.moveTo(90, 43); c.lineTo(116, 43); c.stroke(); });
    const 屋 = new T.Group(), 身 = new T.Mesh(new T.BoxGeometry(1, .9, .9), new T.MeshStandardMaterial({ map: 牆圖, emissiveMap: 牆圖, emissive: new T.Color('#ffffff'), emissiveIntensity: .15, roughness: .8, transparent: true })), 頂 = new T.Mesh(new T.ConeGeometry(.82, .6, 4), 邊光(實材(t, '#e04a3a', { 發: .15 }), '#ffc0a0', .4)), 囪 = new T.Mesh(new T.BoxGeometry(.14, .3, .14), 實材(t, '#a05030', { 發: .25 }));
    身.position.y = .45; 頂.position.y = 1.2; 頂.rotation.y = Math.PI / 4; 囪.position.set(.25, 1.35, 0); 屋.add(身, 頂, 囪);
    const 位 = 我地(t, 2.8, 0); 加(t, 屋, 位); 屋.scale.set(s, .01, s); 屋.rotation.y = Math.atan2(t.cam.position.x - 位.x, t.cam.position.z - 位.z);
    const 罩 = 護盾(t, '#ffe0a0', 1.15, 2.55, -.35, .8), 煙 = 點群(t, 60, .35, 霧圖), 白 = new T.Color('#f0f0f0'), 星 = 點群(t, 100, .09), 金 = new T.Color('#fff0b0');
    const 冒煙 = (p, 亮) => { const o = 囪.getWorldPosition(V()); for (let j = 0; j < 煙.n; j++) { const q = (j / 煙.n + p) % 1; 煙.放(j, o.x + Math.sin(j) * q * .3, o.y + q * .9, o.z); 煙.染(j, 白, .35 * (1 - q) * 亮); } 煙.更(); };
    await Promise.all([字收(t, .25, 位.clone().setY(t.地 + .6)), 動(.38, k => { 屋.scale.set(s, s * Math.max(.01, 回彈(k)), s); 罩.開(衝出(k)); })]);
    /* 窗戶亮起來，煙囪冒煙 */
    await 動(.2, (k, p) => { 身.material.emissiveIntensity = .15 + k * .25; 冒煙(p * .3, k); });
    const 推 = 光波推(t, 位.clone().add(V(0, 1, 0)), '#fff0c0', .3, .6);
    await 動(1, (k, p) => { 冒煙(.3 + p, 1 - Math.max(0, p - .6) * 2.5); for (let j = 0; j < 星.n; j++) { const a = j * 2.4 + p * 2, r = .9 + Math.sin(j) * .06; 星.放(j, 罩.position.clone().addScaledVector(t.右, Math.cos(a) * r).add(V(0, Math.sin(a) * r, 0))); 星.染(j, 金, .8 * Math.min(1, p * 4)); } 星.更(); 罩.material.opacity = .85 + Math.sin(p * 12) * .12; if (p > .6) { const f = 1 - (p - .6) / .4; 淡(屋, f); 罩.material.opacity = f; 星.material.opacity = f; } }, x => x);
    await 推;
  }),

  /* 冒：感冒打噴嚏 */
  冒: 魔('風', '射', '哈啾噴嚏', '感冒了！哈～啾！噴出一陣風', async t => {
    const { THREE: T, V, 動, 心, 起 } = t, s = 級比(t), 表 = 表情圖(t, ['🤧']);
    const 臉 = 格片(t, 表, 0, 1.1 * s, 1.1 * s), 位 = 起.clone().lerp(心, .3).addScaledVector(t.右, -.7).add(V(0, -.1, 0)); 臉.position.copy(位); 臉.scale.setScalar(.01);
    const 字 = 貼片(t, 1.5 * s, .7 * s, 256, 120, (c, w, h) => { c.font = 'bold 76px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineWidth = 10; c.strokeStyle = '#ffffff'; c.fillStyle = '#3a8aff'; c.strokeText('哈啾！', w / 2, h / 2); c.fillText('哈啾！', w / 2, h / 2); }, { 強: 1.1 });
    字.position.copy(位).add(V(0, .75 * s, 0)).addScaledVector(t.右, .4); 字.scale.setScalar(.01);
    const 風 = 點群(t, 320, .22), 白 = new T.Color('#ffffff'), 淺 = new T.Color('#c8e8ff');
    await Promise.all([字收(t, .25, 位), 動(.2, k => { 臉.scale.setScalar(Math.max(.01, 回彈(k))); 朝鏡(t, 臉); })]);
    /* 哈～哈～ */
    await 動(.35, (k, p) => { 臉.scale.set(1 + k * .25, 1 + k * .15, 1); 朝鏡(t, 臉); 臉.rotateZ(k * .25); });
    /* 啾！ */
    const 向 = 心.clone().sub(位), 長 = 向.length(); 向.normalize(); const 粒 = []; for (let j = 0; j < 風.n; j++) 粒.push([t.隨(0, 1), t.隨(-1, 1), t.隨(-1, 1), t.隨(.6, 1.2)]);
    let 打了 = false;
    await 動(.8, (k, p) => { 臉.scale.set(1 - Math.sin(Math.min(1, p * 4) * 3.14) * .15, 1, 1); 朝鏡(t, 臉); 臉.rotateZ(.25 - Math.min(1, p * 5) * .5); 字.scale.setScalar(Math.max(.01, 回彈(Math.min(1, p * 4)))); 朝鏡(t, 字); 粒.forEach(([u, a, b, v], j) => { const q = t.夾(p * 2.2 * v - u * .3, 0, 1.3), P = 位.clone().addScaledVector(向, q * 長).addScaledVector(t.右, a * q * .9 * s).add(V(0, b * q * .6 * s, 0)); 風.放(j, P); 風.染(j, j % 3 ? 白 : 淺, q > 0 && q < 1.2 ? 1.4 : 0); }); 風.更(); if (!打了 && p > .4) { 打了 = true; t.打(1.5); } if (p > .7) { 淡(臉, (1 - p) * 3.3); 淡(字, (1 - p) * 3.3); 風.material.opacity = (1 - p) * 3.3; } }, x => x);
  }),

  /* 冰：地面結霜、冰刺竄出，一整塊透明大冰塊把敵人凍住，再喀啦碎掉 */
  冰: 魔('冰', '環', '冰封大冰塊', '地面結霜冒出冰刺，大冰塊把敵人整個凍住', async t => {
    const { THREE: T, V, 動, 心 } = t, s = 級比(t), { 寬, 高 } = 敵大(t), A = 寬 * .42 + .3, H = 高 * 1.05 + .2, 地 = 心.clone().setY(t.地);
    /* 大冰塊：切面凹凸的方塊（同位置的頂點一起動，不會裂開），淺藍半透明＋白色邊光＋白色冰裂線 */
    const 塊g = new T.BoxGeometry(1, 1, 1, 3, 3, 3), BP = 塊g.attributes.position, 雜 = (x, y, z) => Math.sin(x * 12.9 + y * 78.2 + z * 37.7) * 43758.5 % 1;
    for (let i = 0; i < BP.count; i++) { const x = BP.getX(i), y = BP.getY(i), z = BP.getZ(i), r = [x, y, z].map(v => Math.round(v * 6) / 6); BP.setXYZ(i, x + 雜(...r) * .07, y + 雜(r[1], r[2], r[0]) * .06, z + 雜(r[2], r[0], r[1]) * .07); }
    塊g.translate(0, .5, 0); 塊g.computeVertexNormals();
    const 塊 = 加(t, new T.Mesh(塊g, 邊光(new T.MeshStandardMaterial({ color: new T.Color('#a8e4ff'), emissive: new T.Color('#2a78b8'), emissiveIntensity: .3, roughness: .12, metalness: .15, transparent: true, opacity: .5, flatShading: true, depthWrite: false, side: T.DoubleSide }), '#ffffff', 1.1, 2)), 地.clone());
    const 線 = 加(t, new T.LineSegments(new T.EdgesGeometry(塊g, 20), new T.LineBasicMaterial({ color: new T.Color('#f0fbff'), transparent: true, opacity: .75, fog: false })), 地.clone());
    塊.renderOrder = 線.renderOrder = 3;
    /* 冰刺：尖尖的六角冰柱，一圈往外斜 */
    const 刺g = new T.ConeGeometry(.22, 1, 6); 刺g.translate(0, .5, 0);
    const 刺n = 12, 刺 = 群(t, 刺g, 邊光(實材(t, '#c8efff', { 發: .45, 粗: .1, 金: .2, opacity: .88, flatShading: true }), '#ffffff', .9), 刺n), 刺們 = [];
    for (let i = 0; i < 刺n; i++) { const a = i / 刺n * 6.283 + .2, r = A * (1.15 + (i % 3) * .18); 刺們.push([地.clone().add(V(Math.cos(a) * r, 0, Math.sin(a) * r)), new T.Quaternion().setFromAxisAngle(V(Math.sin(a), 0, -Math.cos(a)), -(.25 + (i % 2) * .2)), (.9 + (i % 4) * .35) * s, i / 刺n * .25]); }
    const 環 = 光環(t, 1, .12, '#bfefff', 1.2); 環.rotation.x = -Math.PI / 2; 環.position.copy(地).setY(t.地 + .04);
    const 霜 = 點群(t, 150, .22), 碎 = 群(t, new T.TetrahedronGeometry(.2), 邊光(實材(t, '#d8f6ff', { 發: .5, opacity: .85, flatShading: true }), '#ffffff', .8), 16), 白 = new T.Color('#ffffff'), 藍 = new T.Color('#9fe0ff');
    塊.scale.set(A * 2.1, .001, A * 2.1); 線.scale.copy(塊.scale); 塊.visible = 線.visible = false;
    const 擺刺 = k => { 刺們.forEach(([P, q, h, d], i) => { const u = t.夾((k - d) / .6, 0, 1); 刺.擺(i, P, q, [s, Math.max(.01, h * 回彈(u)), s]); }); 刺.更(); };
    /* 1. 地面一圈結霜、冰刺一根根竄出來（和字同時開始） */
    await Promise.all([字收(t, .25, 心), 動(.42, k => { 擺刺(k); 環.scale.setScalar(A * (.3 + 衝出(k) * 1.6)); for (let j = 0; j < 霜.n; j++) { const a = j * 2.4, r = A * 1.6 * ((j * .618) % 1) * 衝出(k); 霜.放(j, 地.x + Math.cos(a) * r, t.地 + .05 + (j % 5) * .02, 地.z + Math.sin(a) * r); 霜.染(j, j % 2 ? 白 : 藍, .9); } 霜.更(); })]);
    /* 2. 大冰塊從地面往上凍起來，把敵人整個包住 */
    塊.visible = 線.visible = true; let 打了 = false;
    await 動(.3, k => { const y = Math.max(.001, H * 衝出(k)); 塊.scale.y = 線.scale.y = y; 擺刺(1); for (let j = 0; j < 霜.n; j++) { const a = j * 2.4, r = A * (1.02 + (j % 3) * .02); 霜.放(j, 地.x + Math.cos(a) * r, t.地 + ((j * .37) % 1) * y, 地.z + Math.sin(a) * r); } 霜.更(); if (!打了 && k > .55) { 打了 = true; t.打(1.2); } }, x => x);
    if (!打了) t.打(1.2);
    /* 3. 冰塊閃閃發亮一下 */
    await 動(.3, (k, p) => { 塊.material.emissiveIntensity = .3 + Math.sin(p * 3.14) * .2; for (let j = 0; j < 霜.n; j++) 霜.染(j, j % 2 ? 白 : 藍, .5 + .8 * Math.abs(Math.sin(p * 9 + j))); 霜.更(); 環.material.opacity = 1 - k * .6; });
    /* 4. 喀啦！碎成冰塊四散，留下冰光環 */
    const 韻 = 餘韻(t, 心, '#c8f0ff', A * 1.1 * s);
    const 飛 = []; for (let i = 0; i < 16; i++) 飛.push([地.clone().add(V(t.隨(-A, A), t.隨(.2, H), t.隨(-A, A))), V(t.隨(-1, 1), t.隨(.2, 1.5), t.隨(-1, 1)).multiplyScalar(3)]);
    await 動(.55, (k, p) => { 淡(塊, 1 - k * 1.6); 線.material.opacity = .75 * Math.max(0, 1 - k * 2); 刺.material.opacity = .88 * (1 - k); 霜.material.opacity = 1 - k; 環.material.opacity = .4 * (1 - k); 飛.forEach(([P, d], i) => 碎.擺(i, P.clone().addScaledVector(d, p).add(V(0, -4 * p * p, 0)), [p * 6, i, p * 3], s * (.8 + (i % 3) * .3))); 碎.更(); 碎.material.opacity = .85 * (1 - p * p); });
    await 韻;
  }),

  /* 圍：圍巾在我前面繞成一圈 */
  圍: 魔('心', '環', '溫暖圍巾', '長長的圍巾在我前面繞一圈，變成暖暖的盾', async t => {
    const { THREE: T, V, 動 } = t, 中 = 我前(t, 1.8, 0, -.18), R = .6;
    const 紋 = t.畫布圖(256, 32, (c, w, h) => { const 色 = ['#e0303a', '#fff3e0', '#2a8a4a', '#fff3e0']; for (let i = 0; i < 16; i++) { c.fillStyle = 色[i % 4]; c.fillRect(i * 16, 0, 16, h); } c.fillStyle = 'rgba(0,0,0,.14)'; for (let y = 0; y < h; y += 4) c.fillRect(0, y, w, 1); }); 紋.wrapS = T.RepeatWrapping; 紋.repeat.set(7, 1);
    const 點們 = []; for (let i = 0; i <= 40; i++) { const a = -1.5708 + i / 40 * 6.283 * 1.06; 點們.push(V(Math.cos(a) * R, Math.sin(a) * R, Math.sin(i * .9) * .04)); }
    const 巾材 = () => 邊光(new T.MeshStandardMaterial({ map: 紋, emissiveMap: 紋, emissive: new T.Color('#ffffff'), emissiveIntensity: .28, roughness: .9, transparent: true }), '#ffd0a0', .4);
    const g = new T.TubeGeometry(new T.CatmullRomCurve3(點們), 96, .075, 10, false), 巾 = 加(t, new T.Mesh(g, 巾材()), 中), 全 = g.index.count; g.setDrawRange(0, 0);
    const 尾 = 群(t, new T.BoxGeometry(.14, .34, .03), 巾材(), 2), 盾 = 護盾(t, '#ffb080', .54, 1.86, -.18, .55), 心形 = 點群(t, 120, .09), 粉 = new T.Color('#ffb0c0');
    const 擺尾 = p => { const 下 = 中.clone().add(V(0, -R - .16, 0)); for (let i = 0; i < 2; i++) 尾.擺(i, 下.clone().addScaledVector(t.右, i ? .09 : -.09), t.cam.quaternion.clone().multiply(new T.Quaternion().setFromAxisAngle(V(0, 0, 1), (i ? -.25 : .25) + Math.sin(p * 14 + i) * .12)), 1); 尾.更(); };
    await Promise.all([字收(t, .25, 中), 動(.42, k => { g.setDrawRange(0, Math.floor(全 * 衝出(k) / 6) * 6); 朝鏡(t, 巾); 巾.rotateZ(-(1 - 衝出(k)) * 2); 盾.開(衝出(k)); })]);
    g.setDrawRange(0, 全);
    const 推 = 光波推(t, 中, '#ffc0a0', .3, .6);
    await 動(1.05, (k, p) => { 擺尾(p); 朝鏡(t, 巾); 巾.rotateZ(Math.sin(p * 6) * .04); for (let j = 0; j < 心形.n; j++) { const a = j / 心形.n * 6.283 + p * 3, r = R + Math.sin(j * 7 + p * 10) * .1; 心形.放(j, 中.clone().addScaledVector(t.右, Math.cos(a) * r).add(V(0, Math.sin(a) * r, 0))); 心形.染(j, 粉, Math.min(1, p * 4) * (1 - Math.max(0, p - .6) * 2.5)); } 心形.更(); if (p > .6) { const f = 1 - (p - .6) / .4; 淡(巾, f); 尾.material.opacity = f; 盾.material.opacity = f; } }, x => x);
    await 推;
  }),

  /* 咪：小貓跑到我身邊撒嬌 */
  咪: 魔('獸', '射', '貓咪爪爪', '喵～小貓跑到我身邊撒嬌，暖暖的愛心飄過來', async t => {
    const { THREE: T, V, 動 } = t, 貓 = await 主角(t, '具_貓', 1.3), 遠 = 我地(t, 3.6, .9), 近 = 我地(t, 2.05, .3), 表 = 表情圖(t, ['💗', '💕', '🐾'], 96), 流 = 暖流(t, 近, { 表, 號: [0, 1, 0, 2, 1], 色們: ['#ffb0c8', '#ffe0a0', '#ffc0e0'], 框色: '#ff9ab8' });
    const 全程 = 動(1.8, (k, p) => 流(Math.max(0, p * 1.2 - .2), 貓.position.clone().add(V(0, .3, 0))), x => x);
    await Promise.all([字收(t, .25, 遠.clone().add(V(0, .5, 0))), 動(.3, k => { 定大(貓, 回彈(k)); 貼地(貓, 遠); 面向我(t, 貓); })]);
    /* 蹦蹦跳跳跑過來 */
    await 動(.4, (k, p) => { 貼地(貓, 遠.clone().lerp(近, 衝出(k))); 貓.position.y += Math.abs(Math.sin(p * 3 * 3.14)) * .16; 面向我(t, 貓); });
    const 推 = 光波推(t, 貓.position.clone().add(V(0, .3, 0)), '#ffc0d8', .3, .5);
    await 動(1, (k, p) => { 貼地(貓, 近); 面向我(t, 貓); 貓.rotation.z = Math.sin(p * 14) * .08; 定大(貓, 1 + Math.sin(p * 20) * .02); 淡(貓, 1 - Math.max(0, p - .65) * 2.8); });
    await 推; await 全程;
  }),

  /* 幸：彩虹掛在我頭上，幸運草飄下來 */
  幸: 魔('光', '環', '幸運彩虹', '彩虹掛在我頭上，幸運草一片片飄到我身邊', async t => {
    const { THREE: T, V, 動 } = t, 表 = 表情圖(t, ['🍀', '💗', '⭐'], 96);
    const 虹圖 = t.畫布圖(256, 8, (c, w, h) => { ['#ff4a4a', '#ff9a3a', '#ffe04a', '#5ad06a', '#4ab0ff', '#7a5aff'].forEach((x, i) => { c.fillStyle = x; c.fillRect(i * w / 6, 0, w / 6 + 1, h); }); });
    const A = 我前(t, 3.3, -2.1, -1), B = 我前(t, 3.3, 2.1, -1), 弧高 = 1.75, 段 = 60, g = new T.PlaneGeometry(1, 1, 1, 段), P = g.attributes.position, 虹 = 加(t, new T.Mesh(g, 圖材(t, 虹圖, { 強: 1.1, opacity: .8 }))); 虹.frustumCulled = false;
    const 弧點 = u => A.clone().lerp(B, u).add(V(0, Math.sin(u * 3.14) * 弧高, 0)), 畫 = (長, 寬) => { for (let i = 0; i <= 段; i++) { const c = 弧點(i / 段 * 長); P.setXYZ(i * 2, c.x, c.y - 寬 / 2, c.z); P.setXYZ(i * 2 + 1, c.x, c.y + 寬 / 2, c.z); } P.needsUpdate = true; };
    const 頂 = 弧點(.5), 流 = 暖流(t, 頂, { 表, 號: [0, 0, 1, 0, 2, 0], 色們: ['#fff0a0', '#a0ff90', '#ffc0e0'], 框色: '#ffd070', n: 160 });
    畫(0, .62);
    const 全程 = 動(1.8, (k, p) => 流(Math.max(0, p * 1.15 - .15), 頂), x => x);
    await Promise.all([字收(t, .25, A), 動(.42, k => 畫(Math.max(.001, 衝出(k)), .62))]);
    const 推 = 光波推(t, 頂, '#fff0b0', .32, .5);
    await 動(1.05, (k, p) => 淡(虹, 1 - Math.max(0, p - .6) * 2.5));
    await 推; await 全程;
  }),

  /* 團：小人手牽手，在我前面圍成防線 */
  團: 魔('心', '環', '團團圍圓', '大家手牽手，在我前面圍成一道防線', async t => {
    const { THREE: T, V, 動 } = t, n = 級數(t, 5, 1), 色們 = ['#ff6a8a', '#ffd34a', '#6ad0ff', '#a0ff70', '#c08aff', '#ff9a3a'], sc = 1.05;
    const 身g = new T.CapsuleGeometry(.14, .35, 4, 10); 身g.translate(0, .32, 0); const 頭g = new T.SphereGeometry(.14, 12, 10); 頭g.translate(0, .72, 0);
    const 身 = 群(t, 身g, 邊光(實材(t, '#ffffff', { 發: .06, 粗: .5 }), '#ffffff', .3), n), 頭 = 群(t, 頭g, 實材(t, '#ffe0c0', { 發: .12 }), n), 手 = 點群(t, n * 10, .08);
    for (let i = 0; i < n; i++) 身.setColorAt(i, new T.Color(色們[i % 6])); 身.instanceColor.needsUpdate = true;
    const 位 = i => { const u = i / (n - 1) - .5; return 我地(t, 2.35 + Math.cos(u * 3.14) * .4, u * 2.7); };
    const 擺 = (p, 出, 亮) => { for (let i = 0; i < n; i++) { const 跳 = Math.abs(Math.sin(p * 12 + i)) * .08, o = 出(i), P = 位(i).add(V(0, 跳 - (1 - Math.min(1, o)) * 1.1, 0)), 面 = Math.atan2(t.心.x - P.x, t.心.z - P.z); 身.擺(i, P, [0, 面, 0], sc * Math.max(.01, o)); 頭.擺(i, P, [0, 面, 0], sc * Math.max(.01, o)); if (i < n - 1) { const Q = 位(i + 1).add(V(0, 跳, 0)); for (let j = 0; j < 10; j++) { 手.放(i * 10 + j, P.clone().lerp(Q, j / 9).add(V(0, .42 * sc, 0))); 手.染(i * 10 + j, '#ffe9a0', 1.2 * 亮); } } } 身.更(); 頭.更(); 手.更(); };
    const 牆 = 加(t, new T.Mesh(new T.PlaneGeometry(3.1, 1.1), 光材(t, '#ffe0f0', { 強: .7, map: 束圖 })), 我地(t, 2.3).add(V(0, .55, 0))); 面向我(t, 牆); 牆.scale.y = .01;
    await Promise.all([字收(t, .25, 我前(t, 2, 0, -.5)), 動(.42, (k, p) => 擺(p, i => 回彈(t.夾(k * 1.5 - i * .08, 0, 1)), 0))]);
    await 動(.15, (k, p) => { 擺(.42 + p * .15, () => 1, k); 牆.scale.y = 衝出(k); });
    const 推 = 光波推(t, 我前(t, 2.3, 0, -.6), '#ffd0e0', .3, .6);
    await 動(1, (k, p) => { 擺(.57 + p, () => 1, 1 - Math.max(0, p - .6) * 2.5); 牆.material.opacity = (.7 + Math.sin(p * 12) * .15) * (1 - Math.max(0, p - .6) * 2.5); if (p > .6) 身.material.opacity = 頭.material.opacity = 1 - (p - .6) / .4; }, x => x);
    await 推;
  }),

  /* 聚：四面八方的光點聚成一顆大星星 */
  聚: 魔('光', '環', '光點聚會', '四面八方的光點繞著光環聚過來，變成一顆大星星，砰！', async t => {
    const { THREE: T, V, 動, 心 } = t, s = 級比(t), { 高 } = 敵大(t), R = (高 * .55 + .5) * s, 中 = 心.clone().add(V(0, .2, 0)), n = 300, 色們 = ['#ffe070', '#ff9ad0', '#8fd8ff', '#a0ff90'].map(c => new T.Color(c));
    const 點 = 點群(t, n, .16), 環 = 群(t, new T.TorusGeometry(1, .014, 8, 72), 光材(t, '#ffe0a0', { 強: .6 }), 3), 暈 = 光球(t, '#ffd890', .01, .6);
    const 星材 = 邊光(new T.MeshStandardMaterial({ color: '#ffb830', emissive: new T.Color('#c05010'), emissiveIntensity: .35, roughness: .3, metalness: .6, transparent: true, flatShading: true }), '#fff0c0', .9), 星 = 加(t, new T.Mesh(new T.OctahedronGeometry(1, 0), 星材), 中);
    星.scale.setScalar(.01); 暈.position.copy(中);
    const 從 = []; for (let j = 0; j < n; j++) { const u = t.隨(0, 6.28), v = Math.acos(t.隨(-1, 1)), r = t.隨(1.4, 3) * s; 從.push([V(Math.sin(v) * Math.cos(u), Math.cos(v) * .8, Math.sin(v) * Math.sin(u)).multiplyScalar(r), t.隨(0, .3), t.隨(2, 5)]); }
    const 軸們 = [[.3, 0], [-.5, 1.1], [1.2, 2.2]], 擺環 = (r, p, 亮) => { 軸們.forEach(([x, y], i) => 環.擺(i, 中, new T.Quaternion().setFromEuler(new T.Euler(x + p * (1 + i), y + p * 2, 0)), Math.max(.01, r))); 環.更(); 環.material.opacity = 亮; };
    /* 一開始光點和三圈光環就在敵人四周，一邊轉一邊往中間收，中間長出星星 */
    await Promise.all([字收(t, .25, 中), 動(.85, (k, p) => {
      從.forEach(([d, l, w], j) => { const u = t.夾((p - l) / .5, 0, 1); 點.放(j, 中.clone().add(d.clone().applyAxisAngle(V(0, 1, 0), (1 - u) * w).multiplyScalar(1 - u * .92))); 點.染(j, 色們[j % 4], 1.3 * Math.min(1, p * 6) * (1 - u * .5)); }); 點.更();
      擺環(R * (.85 - 衝出(p) * .35) * Math.min(1, .3 + p * 5), p * 3, Math.min(1, .3 + p * 5) * .85);
      const 長 = t.夾((p - .08) / .7, 0, 1); 星.scale.setScalar(Math.max(.01, 長 * R * .32)); 星.rotation.set(p * 2, p * 4, 0); 暈.scale.setScalar(Math.max(.01, 長 * R * 1.5));
    }, x => x)]);
    t.打(1.3);
    const a = 餘韻(t, 中, '#ffe9a0', R * .55);
    await 動(.75, (k, p) => { 星.scale.setScalar(R * .32 * (1 + 衝出(p) * .4)); 星.rotation.y += .05; 淡(星, 1 - p); 暈.material.opacity = .6 * (1 - p); 擺環(R * (.5 + 衝出(p) * .3), 3 + p * 2, .85 * (1 - p)); 點.material.opacity = 1 - p; });
    await a;
  }),

  /* 愉：彩色氣球飄到我身邊，砰砰砰灑彩紙 */
  愉: 魔('心', '升', '愉快氣球', '彩色氣球飄到我身邊，砰砰砰！開心的彩紙灑下來', async t => {
    const { THREE: T, V, 動 } = t, n = 級數(t, 5, 1), 色們 = ['#ff5a7a', '#ffd34a', '#5ac8ff', '#8aff7a', '#c08aff', '#ff9a3a'];
    const 球g = new T.SphereGeometry(.3, 18, 14); 球g.scale(1, 1.2, 1); const 球 = 群(t, 球g, 邊光(new T.MeshStandardMaterial({ color: '#ffffff', emissive: new T.Color('#ffffff'), emissiveIntensity: .22, roughness: .2, metalness: .1, transparent: true }), '#ffffff', .6), n), 線 = 群(t, new T.CylinderGeometry(.004, .004, .5, 4), 實材(t, '#ffffff', { 發: .5 }), n), 彩 = 點群(t, 220, .07);
    for (let i = 0; i < n; i++) 球.setColorAt(i, new T.Color(色們[i % 6])); 球.instanceColor.needsUpdate = true;
    const 始 = i => 我前(t, 3.4, (i / (n - 1) - .5) * 2.6, -.9), 終 = i => 我前(t, 2.1, (i / (n - 1) - .5) * 2.2, .1 + (i % 2) * .22), 爆了 = [];
    const 流 = 暖流(t, 我前(t, 2.6, 0, 0), { 色們: ['#ffd070', '#ff9ab0', '#a0e0ff'], n: 100, 框色: '#ffb070' });
    const 全程 = 動(1.75, (k, p) => 流(Math.max(0, p * 1.2 - .25)), x => x);
    const 收 = 字收(t, .25, 我前(t, 2.6, 0, -.4)); /* 氣球和字同時出現 */
    let 推, 韻;
    await 動(1.2, (k, p) => { for (let i = 0; i < n; i++) { const u = t.夾((p - i * .04) / .55, 0, 1), Q = 始(i).lerp(終(i), 衝出(u)).add(V(Math.sin(p * 6 + i) * .06, 0, 0)), 破 = p > .6 + i * .04; if (破 && !爆了[i]) 爆了[i] = Q.clone(); if (爆了[i]) { 球.藏(i); 線.藏(i); continue; } 球.擺(i, Q, null, Math.max(.01, 回彈(Math.min(1, u * 3)))); 線.擺(i, Q.clone().add(V(0, -.6, 0)), [Math.sin(p * 8 + i) * .2, 0, 0], 1); } 球.更(); 線.更(); for (let j = 0; j < 彩.n; j++) { const i = j % n, B = 爆了[i]; if (!B) { 彩.藏(j); continue; } const age = Math.min(1, (p - .6 - i * .04) * 2.5), a = j * 2.4, e = (j * .37) % 1; 彩.放(j, B.clone().add(V(Math.cos(a) * age * .5, (e - .3) * age * .5 - age * age * .5, Math.sin(a) * age * .3))); 彩.染(j, 色們[j % 6], 1.4 * (1 - age)); } 彩.更(); if (!韻 && 爆了.some(Boolean)) 韻 = 餘韻(t, 我前(t, 2.1, 0, .2), '#ffc0e0', .55); if (!推 && p > .36) 推 = 光波推(t, 我前(t, 2.6, 0, -.2), '#ffd0a0', .3, .5); }, x => x);
    await 收; await 推; await 全程; await 韻;
  }),

  /* 鍋：火鍋咕嘟咕嘟，熱氣和好料飄到我面前 */
  鍋: 魔('火', '召', '熱熱火鍋', '熱呼呼的火鍋咕嘟咕嘟，香香的熱氣和好料飄到我面前', async t => {
    const { THREE: T, V, 動 } = t, 鍋 = await 主角(t, '具_鍋', 1.6, { 依: 'x' }), 位 = 我前(t, 2.2, -.35, -.6), 表 = 表情圖(t, ['🍤', '🥚', '🍄', '🥬', '💗'], 96), 泡 = 點群(t, 60, .07), 白 = new T.Color('#fff4e0');
    const 口 = () => 鍋.position.clone().add(V(0, 半高(鍋) * .8, 0)), 流 = 暖流(t, 位, { 表, 號: [0, 4, 1, 2], 色們: ['#fff0d8', '#ffc080', '#ff9a70'] });
    鍋.position.copy(位); 面向我(t, 鍋);
    const 全程 = 動(1.8, (k, p) => { const o = 口(); 流(Math.max(0, p * 1.15 - .12), o); for (let j = 0; j < 泡.n; j++) { const q = (j / 泡.n + p * 2) % 1, a = j * 2.4; 泡.放(j, o.x + Math.cos(a) * .55, o.y + q * .3, o.z + Math.sin(a) * .35); 泡.染(j, 白, Math.min(1, p * 4) * (1 - q) * (1 - Math.max(0, p - .8) * 5)); } 泡.更(); }, x => x);
    await Promise.all([字收(t, .25, 位), 動(.38, k => 定大(鍋, 回彈(k)))]);
    const 推 = 光波推(t, 口(), '#ffd0a0', .3, .5);
    await 動(1.05, (k, p) => { 定大(鍋, 1 + Math.sin(p * 30) * .015); 淡(鍋, 1 - Math.max(0, p - .7) * 3.3); });
    await 推; await 全程;
  }),

  /* 妙：奇妙魔術帽 */
  妙: 魔('光', '召', '奇妙魔術帽', '魔術帽點一點，跳出奇妙驚喜', async t => {
    const { THREE: T, V, 動, 心, 起 } = t, s = 級比(t), 表 = 表情圖(t, ['🐰', '🕊️', '🌟']);
    const 帽 = new T.Group(), 黑 = 實材(t, '#2a2438', { 發: .15, 粗: .4 }), 筒 = new T.Mesh(new T.CylinderGeometry(.35, .35, .6, 24, 1, true), new T.MeshStandardMaterial({ color: '#2a2438', emissive: new T.Color('#2a2438'), emissiveIntensity: .2, side: T.DoubleSide, transparent: true })), 簷 = new T.Mesh(new T.CylinderGeometry(.6, .6, .04, 28), 黑), 帶 = new T.Mesh(new T.CylinderGeometry(.355, .355, .1, 24, 1, true), 實材(t, '#e03050', { 發: .4 }));
    筒.position.y = .3; 帶.position.y = .08; 帽.add(筒, 簷, 帶); 帽.rotation.x = Math.PI;
    const 位 = 起.clone().lerp(心, .45).add(V(0, .6, 0)); 加(t, 帽, 位); 帽.scale.setScalar(.01);
    const 杖 = 加(t, new T.Mesh(new T.CylinderGeometry(.025, .025, .8, 8), 實材(t, '#1a1a1a', { 發: .1 }))), 尖 = 光球(t, '#ffffff', .25, 2), 驚們 = [0, 1, 2].map(i => { const o = 格片(t, 表, i, .8 * s, .8 * s); o.visible = false; return o; }), 彩 = 點群(t, 260, .22);
    await Promise.all([字收(t, .25, 位), 動(.3, k => { 帽.scale.setScalar(s * 回彈(k)); 帽.rotation.z = (1 - k) * 2; })]);
    /* 魔杖點一點 */
    await 動(.3, (k, p) => { const P = 位.clone().addScaledVector(t.右, .6 * s).add(V(0, .3 - Math.abs(Math.sin(p * 9.4)) * .3, 0)); 杖.position.copy(P); 杖.quaternion.copy(t.cam.quaternion); 杖.rotateZ(.7); 尖.position.copy(杖.localToWorld(V(0, -.4, 0))); 尖.scale.setScalar(.25 + Math.abs(Math.sin(p * 9.4)) * .3); });
    /* 噗！驚喜飛出來 */
    const 口 = 位.clone().add(V(0, -.05, 0)); let 打了 = false;
    await 動(.85, (k, p) => { 驚們.forEach((o, i) => { const u = t.夾((p - i * .1) / .5, 0, 1); o.visible = u > 0 && u < 1; o.position.copy(弧(t, 口, 心.clone().add(V((i - 1) * .4, .1, 0)), u, .8 + i * .3)); 朝鏡(t, o); o.rotateZ(Math.sin(u * 10) * .3); o.scale.setScalar(.5 + u * .6); }); for (let j = 0; j < 彩.n; j++) { const q = (j / 彩.n + p * 1.5) % 1, a = j * 2.4 + q * 6; 彩.放(j, 口.clone().lerp(心, q).add(V(Math.cos(a) * .4 * (1 - q), Math.sin(a) * .4 * (1 - q), 0))); 彩.染(j, ['#ff9ad0', '#ffe070', '#8fd8ff', '#a0ff90'][j % 4], 1.6 * Math.min(1, p * 4)); } 彩.更(); if (!打了 && p > .5) { 打了 = true; t.打(1.2); } 淡(杖, 1 - p); 淡(尖, 1 - p); if (p > .7) { 淡(帽, (1 - p) * 3.3); 彩.material.opacity = (1 - p) * 3.3; } }, x => x);
  }),
};

/* ═══════════ 課本外的特別字 ═══════════ */
const 特別 = {
  /* 龍：金色東方長龍（獸_龍，本身就是金色、不染色）從地上的法陣鑽出來，
     繞敵人蜿蜒一圈（先從後面高處飛過、再從前面低處繞回來），停在左邊張口噴火。
     模型沒有骨架 → 用頂點 shader 讓身體沿頭到尾一波波擺動（頭不動、越往尾巴擺越大），看起來在游。 */
  龍: 魔('火', '召', '墨龍出洞', '黑紅色的墨龍從法陣裡鑽出來，蜿蜒繞一圈，張口噴出大火', async t => {
    const { THREE: T, V, 動, 心 } = t, s = 級比(t), { 右, 前, 上 } = 場(t), 長 = 4.6 * (.9 + .08 * s), 龍 = await 獸(t, '獸_墨龍', 長, 1.5), 尺 = 龍.userData.尺;
    /* 身體擺動：在「龍本身的座標」算（頭在 +x），再換回各網格自己的座標 */
    const 波 = { uT: { value: 0 }, uA: { value: 1 }, uS: { value: new T.Vector3(尺.x, 尺.y, 尺.z) } };
    /* 黑鱗片在暗處看不清：讓貼圖自己微微發光 */
    龍.traverse(m => { if (m.isMesh && m.material.emissive && m.material.map) { m.material.emissiveMap = m.material.map; m.material.emissive.set('#ffffff'); m.material.emissiveIntensity = .55; } });
    龍.updateMatrixWorld(true);
    龍.traverse(m => { if (!m.isMesh) return; const M = 龍.matrixWorld.clone().invert().multiply(m.matrixWorld), Mi = new T.Matrix3().setFromMatrix4(M).invert(), 材 = m.material;
      材.onBeforeCompile = sh => { Object.assign(sh.uniforms, 波, { uM: { value: M }, uMi: { value: Mi } });
        sh.vertexShader = 'uniform float uT, uA; uniform vec3 uS; uniform mat4 uM; uniform mat3 uMi;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
          vec3 rr = ( uM * vec4( transformed, 1. ) ).xyz;
          float uu = clamp( .5 - rr.x / uS.x, 0., 1. ), ph = uu * 7.5 - uT, env = smoothstep( .06, .5, uu ) * uA;
          transformed += uMi * ( vec3( 0., sin( ph * .8 + 1. ) * .045 * uS.x, sin( ph ) * .1 * uS.x ) * env );`); };
      材.customProgramCacheKey = () => '龍波'; });
    /* 姿勢：頭朝 X（深度方向壓扁一半，身體盡量側面給鏡頭看）、滾轉 滾 */
    const 基 = new T.Matrix4(), 滾q = new T.Quaternion(), X軸 = V(1, 0, 0);
    const 擺 = (P, 向, 滾 = 0, 壓 = .5) => { const X = 向.clone(), d = X.dot(前); X.addScaledVector(前, -d * 壓).normalize(); let Z = X.clone().cross(上); if (Z.lengthSq() < 1e-4) Z = 前.clone(); Z.normalize(); const Y = Z.clone().cross(X); 基.makeBasis(X, Y, Z); 龍.quaternion.setFromRotationMatrix(基).multiply(滾q.setFromAxisAngle(X軸, 滾)); 龍.position.copy(P); 龍.userData.X = X; 龍.userData.Y = Y; };
    const 口 = () => 龍.position.clone().addScaledVector(龍.userData.X, 長 * .47).addScaledVector(龍.userData.Y, 尺.y * 龍.userData.比 * .12);
    /* 噴火用的火苗紋：一朵朵下圓上尖的火苗，往前捲動 */
    const 焰圖 = t.畫布圖(256, 256, (c, w, h) => { let r = 7; const 亂 = () => (r = (r * 9301 + 49297) % 233280) / 233280;
      const 苗 = (x, y, 寬, 高) => { for (const dx of [-w, 0, w]) for (const dy of [-h, 0, h]) { const X = x + dx, Y = y + dy; if (X < -寬 * 2 || X > w + 寬 * 2 || Y < -高 || Y > h + 高) continue; for (const [色, 透, k] of [['220,50,0', .5, 1], ['255,140,20', .6, .68], ['255,235,130', .8, .36]]) { const g = c.createRadialGradient(X, Y - 高 * k * .3, 0, X, Y - 高 * k * .3, 高 * k * .7); g.addColorStop(0, `rgba(${色},${透})`); g.addColorStop(1, `rgba(${色},0)`); c.fillStyle = g; c.beginPath(); c.moveTo(X - 寬 * k, Y); c.bezierCurveTo(X - 寬 * k, Y - 高 * k * .5, X, Y - 高 * k * .7, X, Y - 高 * k); c.bezierCurveTo(X, Y - 高 * k * .7, X + 寬 * k, Y - 高 * k * .5, X + 寬 * k, Y); c.arc(X, Y, 寬 * k, 0, Math.PI); c.fill(); } } };
      c.globalCompositeOperation = 'lighter'; for (let i = 0; i < 24; i++) 苗((i % 8 + 亂() * .7) * w / 8, 亂() * h, 14 + 亂() * 10, 60 + 亂() * 70); });
    焰圖.wrapS = 焰圖.wrapT = T.RepeatWrapping; 焰圖.repeat.set(2, 2); const 焰2 = 焰圖.clone(); 焰2.needsUpdate = true; 焰2.repeat.set(1.5, 1.5);
    const 噴g = new T.CylinderGeometry(1, .12, 1, 24, 1, true); 噴g.translate(0, .5, 0);
    const 噴材 = (圖, 強, 加法, 透) => new T.MeshBasicMaterial({ map: 圖, color: new T.Color(1, 1, 1).multiplyScalar(強), transparent: true, opacity: 透, depthWrite: false, side: T.DoubleSide, fog: false, blending: 加法 ? T.AdditiveBlending : T.NormalBlending });
    const 噴外 = 加(t, new T.Mesh(噴g, 噴材(焰圖, 1, false, .95))), 噴芯 = 加(t, new T.Mesh(噴g, 噴材(焰2, .5, true, 1))); 噴外.visible = 噴芯.visible = false;
    /* 路線：以敵人後方一點為圓心的斜橢圓（後面高、前面低），從左邊出發往後上方繞 */
    const C = 心.clone().addScaledVector(前, .9).setY(t.地 + 尺.y * 龍.userData.比 / 2 + .75), R1 = 1.75, R2 = 1.3, R3 = .55;
    const 圈 = a => C.clone().addScaledVector(右, Math.cos(a) * R1).addScaledVector(前, Math.sin(a) * (Math.sin(a) > 0 ? R2 : R2 * .7)).addScaledVector(上, Math.sin(a) * R3);
    const 陣位 = 圈(Math.PI).setY(t.地 + .03), 出向 = 前.clone().multiplyScalar(.5).addScaledVector(上, 1).addScaledVector(右, .15).normalize();
    const 陣 = 加(t, new T.Mesh(new T.CircleGeometry(1, 56), 光材(t, '#ffc860', { 強: 1, map: 陣圖 })), 陣位), 陣環 = 光環(t, 1, .06, '#ffe0a0', 1.2); 陣環.position.copy(陣位).setY(t.地 + .05);
    陣.rotation.x = 陣環.rotation.x = -Math.PI / 2; 陣.renderOrder = 陣環.renderOrder = 4; 陣.scale.setScalar(.01); 陣環.scale.setScalar(.01);
    const 柱 = 光球(t, '#ffc040', .01, .8), 尾 = 點群(t, 120, .26), 火點 = 點群(t, 150, .32), 爆 = 點群(t, 110, .3), 金 = new T.Color('#ffd060'), 白 = new T.Color('#fff4c0'), 橘 = new T.Color('#ff8a20'), 紅 = new T.Color('#ff3a10'), 史 = [];
    const 拖尾 = () => { 史.unshift(龍.position.clone().addScaledVector(龍.userData.X, -長 * .35)); if (史.length > 30) 史.pop(); for (let j = 0; j < 尾.n; j++) { const q = 史[Math.floor(j / 尾.n * 史.length)]; if (!q) { 尾.藏(j); continue; } 尾.放(j, q.clone().add(V(Math.sin(j * 7) * .35, Math.cos(j * 3) * .3, Math.sin(j * 5) * .35))); 尾.染(j, j % 3 ? 金 : 白, .8 * (1 - j / 尾.n)); } 尾.更(); };
    const 游 = dt => { 波.uT.value += dt; };
    /* 1. 地上的法陣轉開，金龍從法陣裡鑽出來（地板擋住還沒出來的身體） */
    const 收 = 字收(t, .22, 陣位.clone().setY(t.地 + .6)), 頂 = 圈(Math.PI);
    let 前p = 0;
    await 動(.25, (k, p) => { 游((p - 前p) * 14); 前p = p; 陣.scale.setScalar(Math.max(.01, 1.5 * s * 衝出(Math.min(1, p * 3)))); 陣.rotation.z = p * 5; 陣環.scale.setScalar(Math.max(.01, 1.6 * s * 衝出(Math.min(1, p * 3.5))));
      柱.position.copy(陣位).add(V(0, .5, 0)); 柱.scale.setScalar(2.4 * s * Math.sin(p * 3.14)); const u = t.夾((p - .12) / .88, 0, 1), 底位 = 陣位.clone().addScaledVector(出向, -長 * .62);
      擺(底位.lerp(頂, 衝出(u)), 出向.clone().lerp(圈(Math.PI - .35).sub(頂).normalize(), u * u)); 定大(龍, 1); 拖尾(); }, x => x);
    await 收;
    /* 2. 繞一圈：往後上方飛過敵人背後 → 右邊往下 → 從前面低空繞回左邊，身體一直擺 */
    const a0 = Math.PI, a1 = -Math.PI - .25; 前p = 0;
    await 動(.45, (k, p) => { 游((p - 前p) * 12); 前p = p; const a = a0 + (a1 - a0) * k, P = 圈(a), 向 = 圈(a - .12).sub(P); 擺(P, 向, Math.sin(a) * .25); 拖尾();
      陣.scale.setScalar(1.5 * s * (1 - p)); 陣.rotation.z = 1.2 + p * 3; 陣環.scale.setScalar(1.6 * s * (1 + p * .8)); 陣環.material.opacity = 1 - p; 柱.material.opacity = 1 - p; }, x => x * (2 - x) * .35 + x * .65);
    陣.visible = 陣環.visible = 柱.visible = false;
    /* 3. 停在左後方、轉頭對準敵人 */
    /* 斜四分之三側面：身體往左後方延伸、頭在敵人左前方，整隻都在畫面裡 */
    const 停 = 心.clone().addScaledVector(右, -2.75).addScaledVector(前, 2.5).setY(心.y + .7), 始 = 龍.position.clone(), 始向 = 龍.userData.X.clone(), 停向 = 心.clone().sub(停).setY(0).normalize().add(V(0, -.12, 0)).normalize(), 目向 = () => 停向;
    前p = 0;
    await 動(.06, (k, p) => { 游((p - 前p) * 10); 前p = p; 擺(始.clone().lerp(停, k), 始向.clone().lerp(停向, k), 0, .5 * (1 - k)); 拖尾(); });
    const 火種 = []; for (let j = 0; j < 火點.n; j++) 火種.push([t.隨(0, 1), t.隨(0, 6.28), t.隨(.2, 1)]);
    const 擺噴 = (長k, 粗k, p) => { const A = 口(), 向 = 心.clone().sub(A), L = 向.length() * 長k; 向.normalize(); const q = new T.Quaternion().setFromUnitVectors(上, 向); for (const [o, 粗] of [[噴外, 1], [噴芯, .5]]) { o.position.copy(A); o.quaternion.copy(q); o.scale.set(粗 * 粗k * s, Math.max(.01, L), 粗 * 粗k * s); } 焰圖.offset.y = -p * 4; 焰2.offset.y = -p * 6; 焰圖.offset.x = p * .5;
      火種.forEach(([u, a, r], j) => { const w = (u + p * 2.2) % 1; if (w > 長k) { 火點.藏(j); return; } const X = A.clone().addScaledVector(向, w * L / Math.max(.01, 長k)), 側 = new T.Vector3(Math.cos(a), Math.sin(a), 0).applyQuaternion(t.cam.quaternion).multiplyScalar(r * w * .7 * s); 火點.放(j, X.add(側)); 火點.染(j, w < .3 ? 白 : w < .65 ? 橘 : 紅, 1.3 * (1 - w * .5)); }); 火點.更(); };
    /* 4. 張口噴火 */
    噴外.visible = 噴芯.visible = true; let 打了 = false; 前p = 0; const 噴位 = 龍.position.clone();
    await 動(.1, (k, p) => { 游((p - 前p) * 8); 前p = p; 擺(噴位, 停向, 0, 0); 擺噴(衝出(k), .4 + k * .6, p * .2); if (!打了 && k > .4) { 打了 = true; t.打(1.5); } }, x => x);
    if (!打了) t.打(1.5);
    const 韻 = 餘韻(t, 心, '#ffb040', 1.5 * s), 爆種 = []; for (let j = 0; j < 爆.n; j++) 爆種.push([V(t.隨(-1, 1), t.隨(-.3, 1.2), t.隨(-1, 1)).normalize().multiplyScalar(t.隨(1, 3.2) * s), t.隨(0, .5)]);
    /* 5. 火一直噴、身體持續擺，敵人身上火花四濺 */
    前p = 0; 波.uA.value = .7;
    await 動(.75, (k, p) => { 游((p - 前p) * 7); 前p = p; const 浮 = Math.sin(p * 9) * .06; 擺(噴位.clone().add(V(0, 浮, 0)).addScaledVector(停向, -p * .15), 停向, Math.sin(p * 7) * .05, 0); 擺噴(1, 1 + Math.sin(p * 50) * .06, .2 + p * 1.2); 拖尾();
      爆種.forEach(([d, 遲], j) => { const q = ((p + 遲) * 1.6) % 1; 爆.放(j, 心.clone().addScaledVector(d, q).add(V(0, -q * q * .8, 0))); 爆.染(j, j % 3 === 0 ? 白 : j % 3 === 1 ? 橘 : 紅, 1.4 * (1 - q)); }); 爆.更(); });
    /* 6. 收口，金龍往左上方游走、淡出 */
    const 終 = 龍.position.clone().add(V(0, 2.4, 0)).addScaledVector(前, 2.2).addScaledVector(右, -1.2), 走始 = 龍.position.clone(), 走向 = 終.clone().sub(走始).normalize(); 前p = 0; 波.uA.value = 1;
    await 動(.42, (k, p) => { 游((p - 前p) * 12); 前p = p; const L = 1 - k; if (L > .02) 擺噴(L, L, .92 + p); 噴外.material.opacity = .95 * L; 噴芯.material.opacity = L; 火點.material.opacity = L; 爆.material.opacity = L;
      擺(走始.clone().lerp(終, k * k), 停向.clone().lerp(走向, Math.min(1, k * 2.5)), 0, 0); 拖尾(); 淡(龍, 1 - Math.max(0, k - .45) / .55); 尾.material.opacity = 1 - k; });
    await 韻;
  }),
};

/* ═══ 動物共用（獸_馬…獸_豬：沒有骨架，靠位移、跳躍、傾斜、壓扁伸長演活） ═══ */
/* 方向：虎、蛇、猴 正面朝模型 +z；其他 9 隻（馬牛羊兔魚雞豬龍鼠）是側面模型、頭朝模型 +x（第 14 輪逐隻擺「朝右」實拍確認） */
const 獸側 = new Set(['獸_馬', '獸_牛', '獸_羊', '獸_兔', '獸_魚', '獸_雞', '獸_豬', '獸_龍', '獸_墨龍', '獸_鼠']);
/* 白色的馬、羊、兔 亮度壓到 .72，看得到五官和毛；其他 .92 */
const 獸 = async (t, 名, 公尺, 亮 = .92) => { const o = await 主角(t, 名, 公尺, { 依: 'max', 亮 }); o.userData.側 = 獸側.has(名); 加(t, o); return o; };
/* 頭朝水平方向 D；俯＝抬頭（正）低頭（負）；傾＝左右歪 */
const 朝向 = (t, o, D, 俯 = 0, 傾 = 0) => { const T = t.THREE, f = new T.Vector3(D.x, 0, D.z).normalize(); o.rotation.set(0, o.userData.側 ? Math.atan2(-f.z, f.x) : Math.atan2(f.x, f.z), 0); if (俯) o.rotateOnWorldAxis(new T.Vector3(-f.z, 0, f.x), 俯); if (傾) o.rotateOnWorldAxis(f, 傾); return o; };
/* 壓扁伸長（體積大致不變）：長＝沿頭尾方向、高＝上下，k＝整體大小 */
const 伸 = (o, 長 = 1, 高 = 1, k = 1) => { const b = Math.max(.001, o.userData.比 * k), w = 1 / Math.sqrt(Math.max(.2, 長 * 高)); if (o.userData.側) o.scale.set(b * 長, b * 高, b * w); else o.scale.set(b * w, b * 高, b * 長); return o; };
/* 身長（公尺，沿頭尾方向） */
const 身長 = o => (o.userData.側 ? (o.userData.尺?.x || 1) * o.scale.x : (o.userData.尺?.z || 1) * o.scale.z);
/* 共用的場景方向 */
const 場 = t => { const 右 = t.右.clone().setY(0).normalize(), 前 = 平前(t), 上 = new t.THREE.Vector3(0, 1, 0), 距 = Math.hypot(t.底.x - t.cam.position.x, t.底.z - t.cam.position.z); return { 右, 前, 上, 距 }; };

const 動物 = {
  /* 馬：五匹馬並排從左邊奔過來，踩過敵人衝到右邊 */
  馬: 魔('獸', '射', '萬馬奔騰', '好幾匹馬並排奔過來，轟隆隆踩過去', async t => {
    const { THREE: T, 動, 心, 底 } = t, s = 級比(t), { 右, 前 } = 場(t), 排 = [[-1.2, .3], [-.5, .08], [.25, 0], [.95, .17], [1.7, .34]], 馬們 = [];
    for (let i = 0; i < 排.length; i++) 馬們.push(await 獸(t, '獸_馬', 1.9 * s, .72));
    const 塵 = 點群(t, 220, .55, 霧圖), 土 = new T.Color('#d8c0a0'), 起x = -4.4, 終x = 5.2, 秒 = 1.15, 位 = 排.map(() => null);
    const 跑 = (i, τ) => { const [z, d] = 排[i], o = 馬們[i], q = (τ - d) / 秒; if (q < 0 || q > 1) { o.visible = false; return; } o.visible = true; const x = 起x + (終x - 起x) * q, 步 = τ * 24 + i * 1.7, 蹬 = Math.abs(Math.sin(步)); 伸(o, 1 + 蹬 * .1, 1 - 蹬 * .07); 朝向(t, o, 右, Math.sin(步 * 2) * .1); 貼地(o, 底.clone().addScaledVector(右, x).addScaledVector(前, z).setY(t.地 + 蹬 * .32 * s)); 位[i] = o.position.clone(); };
    let 打了 = false, 韻 = null;
    await Promise.all([字收(t, .25, 底.clone().addScaledVector(右, -2).setY(1)), 動(1.55, (k, p) => { const τ = p * 1.55; 馬們.forEach((_, i) => 跑(i, τ));
      for (let j = 0; j < 塵.n; j++) { const i = j % 排.length, P = 位[i], 龄 = ((j / 塵.n) * 3 + τ * 2) % 1; if (!P || !馬們[i].visible) { 塵.藏(j); continue; } 塵.放(j, P.clone().addScaledVector(右, -龄 * 2.2 - .6).setY(t.地 + .15 + 龄 * .5)); 塵.染(j, 土, .45 * (1 - 龄)); } 塵.更();
      if (!打了 && 位[2] && 位[2].clone().sub(底).dot(右) > -.6) { 打了 = true; t.打(1.5); 韻 = 餘韻(t, 心, '#ffd9a0', 1.3 * s); } }, x => x)]);
    if (!打了) t.打(1.5);
    await 動(.3, k => { 塵.material.opacity = 1 - k; }); await 韻;
  }),

  /* 牛：從天而降，低頭刨地蓄力（身體往後壓、鼻子噴氣），再猛撞過去 */
  牛: 魔('獸', '射', '蠻牛衝撞', '蠻牛低頭蓄力，鼻子噴氣，猛撞過去', async t => {
    const { THREE: T, V, 動, 心, 底 } = t, s = 級比(t), { 右, 前, 上 } = 場(t), { 寬 } = 敵大(t), 牛 = await 獸(t, '獸_牛', 1.9 * s);
    const 起點 = 底.clone().addScaledVector(前, -.6).addScaledVector(右, -1.9).setY(t.地), D = 底.clone().sub(起點).setY(0).normalize(), 撞點 = 底.clone().addScaledVector(D, -(寬 * .35 + .85)).setY(t.地);
    const 塵 = 點群(t, 160, .5, 霧圖), 氣 = 點群(t, 60, .35, 霧圖), 土 = new T.Color('#d8c0a0'), 白 = new T.Color('#f4f8ff'), 環 = 光環(t, 1, .16, '#ffd8a0', 1); 環.rotation.x = -Math.PI / 2; 環.visible = false;
    const 鼻 = () => 牛.position.clone().addScaledVector(D, 身長(牛) * .5).addScaledVector(上, -半高(牛) * .1), 塵種 = []; for (let j = 0; j < 塵.n; j++) 塵種.push([t.隨(0, 1), t.隨(-.5, .5), t.隨(.5, 1)]);
    const 揚塵 = (P, p, 亮) => { 塵種.forEach(([u, 側, h], j) => { const q = (u + p * 2.5) % 1; 塵.放(j, P.clone().addScaledVector(D, -q * 1.4).addScaledVector(右, 側).setY(t.地 + .1 + q * h * .6)); 塵.染(j, 土, 亮 * (1 - q)); }); 塵.更(); };
    /* 1. 從天而降，落地彈一下 */
    await Promise.all([字收(t, .25, 起點.clone().setY(1.2)), 動(.3, k => { 伸(牛, 1 - (1 - k) * .2, 1 + (1 - k) * .25, Math.max(.01, 衝出(Math.min(1, k * 1.6)))); 朝向(t, 牛, D); 貼地(牛, 起點.clone().setY(t.地 + (1 - 彈(k)) * 1.6)); })]);
    /* 2. 低頭蓄力：身體往後壓、前蹄刨地、鼻子噴白氣 */
    await 動(.3, (k, p) => { 伸(牛, 1 - k * .16, 1 - k * .07); 朝向(t, 牛, D, -.24 * k, Math.sin(p * 40) * .03 * k); 貼地(牛, 起點.clone().addScaledVector(D, -k * .25)); 揚塵(牛.position.clone().addScaledVector(D, 身長(牛) * .3), p, .6 * k);
      for (let j = 0; j < 氣.n; j++) { const q = (j / 氣.n + p * 3) % 1, N = 鼻(); 氣.放(j, N.addScaledVector(D, q * .5).addScaledVector(右, (j % 2 ? 1 : -1) * q * .35).add(V(0, q * .2, 0))); 氣.染(j, 白, .8 * (1 - q) * k); } 氣.更(); });
    /* 3. 衝！ */
    await 動(.17, (k, p) => { 伸(牛, 1.22, .9); 朝向(t, 牛, D, -.28); 貼地(牛, 起點.clone().addScaledVector(D, -.25).lerp(撞點, k)); 揚塵(牛.position, .4 + p, .7); 氣.material.opacity = 1 - k; }, x => x * x);
    t.打(1.5); const 韻 = 餘韻(t, 心, '#ffcf80', 1.4 * s); 環.visible = true;
    /* 4. 撞到彈回來，地面一圈震波 */
    await 動(.55, (k, p) => { const 扁 = Math.sin(Math.min(1, p * 4) * 3.14) * (1 - p); 伸(牛, 1 - 扁 * .3, 1 + 扁 * .15); 朝向(t, 牛, D, .25 * Math.sin(k * 3.14)); 貼地(牛, 撞點.clone().addScaledVector(D, -衝出(k) * 1.1).setY(t.地 + Math.sin(k * 3.14) * .5)); 環.position.copy(撞點).addScaledVector(D, .6).setY(t.地 + .05); 環.scale.setScalar(.5 + 衝出(p) * 3 * s); 環.material.opacity = 1 - p; 塵.material.opacity = 1 - p; });
    await 動(.3, k => 淡(牛, 1 - k)); await 韻;
  }),

  /* 虎：跳進來大吼（吼聲波一圈圈打過去），蹲低飛撲，三道爪痕劃過敵人 */
  虎: 魔('獸', '射', '猛虎攔路', '老虎大吼一聲，飛撲過去抓出三道爪痕', async t => {
    const { THREE: T, V, 動, 心, 底 } = t, s = 級比(t), { 右, 前, 上 } = 場(t), { 寬, 高 } = 敵大(t), 虎 = await 獸(t, '獸_虎', 2.3 * s);
    const 站 = 底.clone().addScaledVector(前, -1.3).addScaledVector(右, -1.9).setY(t.地), D = 底.clone().sub(站).setY(0).normalize(), 撲點 = 心.clone().addScaledVector(D, -(寬 * .35 + .7)).setY(t.地 + .3), 落點 = 底.clone().addScaledVector(右, 寬 * .5 + 1.2).addScaledVector(前, -.6).setY(t.地);
    const 吼 = 群(t, new T.RingGeometry(.86, 1, 48), 光材(t, '#ffe6a0', { 強: .75 }), 4), 爪 = 群(t, new T.CircleGeometry(1, 24), 光材(t, '#ff7a20', { 強: 1.1 }), 3), 爪芯 = 群(t, new T.CircleGeometry(1, 24), 光材(t, '#fff2d0', { 強: .9 }), 3), 火 = 點群(t, 90, .2), 橘 = new T.Color('#ffb040');
    const 口 = () => 虎.position.clone().addScaledVector(D, 身長(虎) * .45).addScaledVector(上, 半高(虎) * .35);
    /* 1. 從旁邊跳進來 */
    const 入 = 站.clone().addScaledVector(右, -2.2).addScaledVector(前, -.4);
    await Promise.all([字收(t, .25, 站.clone().setY(1.2)), 動(.3, k => { 伸(虎, 1 + Math.sin(k * 3.14) * .15, 1 - Math.sin(k * 3.14) * .1, Math.max(.01, 衝出(Math.min(1, k * 2)))); 朝向(t, 虎, D, .15 * Math.sin(k * 3.14)); 貼地(虎, 入.clone().lerp(站, 衝出(k)).setY(t.地 + Math.sin(k * 3.14) * .8)); })]);
    /* 2. 大吼：抬頭、身體一脹一脹，吼聲波一圈圈打過去 */
    await 動(.27, (k, p) => { const 脹 = 1 + Math.abs(Math.sin(p * 18)) * .06; 伸(虎, 1, 脹 * (1 + k * .06)); 朝向(t, 虎, D, .22 * Math.min(1, k * 3)); 貼地(虎, 站);
      for (let j = 0; j < 4; j++) { const q = t.夾(p * 1.6 - j * .2, 0, 1); if (q <= 0 || q >= 1) { 吼.藏(j); continue; } 吼.擺(j, 口().lerp(心, q), t.cam.quaternion, .3 + q * 1.4 * s); } 吼.更(); 吼.material.opacity = 1; }, x => x);
    /* 3. 蹲低，飛撲！ */
    await 動(.08, k => { 伸(虎, 1.08, 1 - k * .22); 朝向(t, 虎, D, -.1 * k); 貼地(虎, 站); 吼.material.opacity = 1 - k; });
    吼.visible = false;
    await 動(.18, k => { 伸(虎, 1.3, .85); 朝向(t, 虎, D, .3 - k * .6); 虎.position.copy(弧(t, 站.clone().setY(t.地 + 半高(虎)), 撲點, k, 1)); }, x => x);
    /* 4. 三道爪痕劃過敵人 */
    t.打(1.5); const 韻 = 餘韻(t, 心, '#ffb050', 1.3 * s), 爪長 = (高 * .5 + .9) * s, 轉 = t.cam.quaternion.clone().multiply(new T.Quaternion().setFromAxisAngle(V(0, 0, 1), -.6));
    const 爪位 = i => 心.clone().addScaledVector(右, (i - 1) * .32 * s).add(V(0, (i - 1) * .06, 0)).addScaledVector(前, -.4);
    await 動(.62, (k, p) => {
      for (let i = 0; i < 3; i++) { const u = t.夾((p - i * .05) / .16, 0, 1), 淡出 = 1 - t.夾((p - .45) / .55, 0, 1), L = 爪長 * 衝出(u); if (u <= 0) { 爪.藏(i); 爪芯.藏(i); continue; } const P = 爪位(i).add(new T.Vector3(.5, 1, 0).applyQuaternion(轉).multiplyScalar((1 - u) * .5)); 爪.擺(i, P, 轉, [.11 * s * 淡出, Math.max(.01, L), 1]); 爪芯.擺(i, P, 轉, [.045 * s * 淡出, Math.max(.01, L * .92), 1]); }
      爪.更(); 爪芯.更();
      for (let j = 0; j < 火.n; j++) { const i = j % 3, q = (j / 火.n + p) % 1; 火.放(j, 爪位(i).add(new T.Vector3(0, 1, 0).applyQuaternion(轉).multiplyScalar((q - .5) * 爪長)).add(V(t.隨(-.1, .1), -p * p * .8, t.隨(-.1, .1)))); 火.染(j, 橘, 1.2 * (1 - p)); } 火.更();
      const q = t.夾(p / .5, 0, 1); 伸(虎, 1 - Math.sin(q * 3.14) * .15, 1 + Math.sin(q * 3.14) * .1); 朝向(t, 虎, 落點.clone().sub(撲點), Math.sin(q * 3.14) * .2); 虎.position.copy(弧(t, 撲點, 落點.clone().setY(t.地 + 半高(虎)), 衝出(q), .8)); });
    await 動(.3, k => 淡(虎, 1 - k)); await 韻;
  }),

  /* 羊：小羊一隻隻跳過柵欄（頭上冒 1、2、3、4），敵人頭上冒 💤 想睡覺 */
  羊: 魔('獸', '落', '數羊催眠', '一隻、兩隻、三隻……小羊跳過柵欄，敵人想睡覺了', async t => {
    const { THREE: T, V, 動, 心, 底 } = t, s = 級比(t), { 右, 前 } = 場(t), { 高 } = 敵大(t), n = 4, 羊們 = [];
    for (let i = 0; i < n; i++) 羊們.push(await 獸(t, '獸_羊', 1.05 * s, .72));
    const 欄 = 底.clone().addScaledVector(前, -.95).setY(t.地), 木 = 群(t, new T.BoxGeometry(1, 1, 1), 邊光(實材(t, '#a0703a', { 發: .15, 粗: .9 }), '#ffe0b0', .35), 5);
    [[-.9, 0], [0, 0], [.9, 0]].forEach(([x], i) => 木.擺(i, 欄.clone().addScaledVector(右, x).setY(t.地 + .35), [0, Math.atan2(右.x, 右.z), 0], [.12, .7, .12])); [.5, .25].forEach((y, i) => 木.擺(3 + i, 欄.clone().setY(t.地 + y), [0, Math.atan2(右.x, 右.z), 0], [.06, .07, 2.1])); 木.更();
    const 表 = 表情圖(t, ['1️⃣', '2️⃣', '3️⃣', '4️⃣', '💤'], 96), 號們 = [0, 1, 2, 3].map(i => { const o = 格片(t, 表, i, .5, .5); o.visible = false; return o; }), 睡們 = [0, 1, 2].map(() => { const o = 格片(t, 表, 4, .55, .55); o.visible = false; return o; });
    const 霧 = 點群(t, 110, .4, 霧圖), 紫 = new T.Color('#b8a0ff'), 藍 = new T.Color('#a0d0ff'), 頭 = 心.clone().add(V(0, 高 * .45, 0));
    const 秒 = 1.0, 遲 = i => .04 + i * .22, 位 = q => { const x = -3.1 + 6.2 * q, 跳 = Math.abs(x) < 1.1 ? Math.cos(x / 1.1 * Math.PI / 2) * 1.0 : Math.abs(Math.sin(x * 3.2)) * .18; return [x, 跳]; };
    let 打了 = false, 韻 = null;
    await Promise.all([字收(t, .25, 欄.clone().setY(1.3)), 動(1.75, (k, p) => { const τ = p * 1.75;
      羊們.forEach((o, i) => { const q = (τ - 遲(i)) / 秒; if (q < 0 || q > 1) { o.visible = false; return; } o.visible = true; const [x, y] = 位(q), 近 = Math.abs(x) < 1.1, 落 = !近 && y < .05 ? 1 : 0; 伸(o, 近 ? 1.12 : 1 + 落 * .05, 近 ? .94 : 1 - 落 * .08); 朝向(t, o, 右, 近 ? -x * .35 : 0); 貼地(o, 欄.clone().addScaledVector(右, x).addScaledVector(前, .15).setY(t.地 + y * s)); 淡(o, Math.min(1, q * 8, (1 - q) * 8));
        const 號 = 號們[i], u = t.夾((q - .42) / .45, 0, 1); 號.visible = u > 0 && u < 1; if (號.visible) { 號.position.copy(o.position).add(V(0, .9 + u * .7, 0)); 朝鏡(t, 號); 號.scale.setScalar(.6 + 衝出(Math.min(1, u * 3)) * .6); 淡(號, Math.min(1, (1 - u) * 3)); } });
      if (!打了 && τ > 遲(1) + 秒 * .5) { 打了 = true; t.打(.8); 韻 = 餘韻(t, 頭, '#c8b0ff', 1 * s, false); }
      睡們.forEach((o, j) => { const u = t.夾((τ - .75 - j * .22) / .8, 0, 1); o.visible = u > 0 && u < 1; if (!o.visible) return; o.position.copy(頭).add(V(Math.sin(u * 6 + j) * .3 + j * .25, .3 + u * 1.1, 0)).addScaledVector(前, -.5); 朝鏡(t, o); o.rotateZ(Math.sin(u * 5) * .3); o.scale.setScalar(.7 + u * .8); 淡(o, Math.min(1, u * 5, (1 - u) * 3)); });
      for (let j = 0; j < 霧.n; j++) { const a = j * 2.4 + τ * 1.2, r = .5 + (j % 5) * .12; 霧.放(j, 頭.x + Math.cos(a) * r, 頭.y + Math.sin(j * 1.7 + τ * 2) * .25, 頭.z + Math.sin(a) * r); 霧.染(j, j % 2 ? 紫 : 藍, .5 * t.夾((τ - .6) * 2, 0, 1)); } 霧.更(); }, x => x)]);
    if (!打了) t.打(.8);
    await 動(.25, k => { 淡(木, 1 - k); 霧.material.opacity = 1 - k; }); await 韻;
  }),

  /* 兔：大月亮升起，小白兔從月亮跳下來踩在敵人頭上，再彈兩下跳回月亮 */
  兔: 魔('獸', '落', '月兔下凡', '大月亮升起，小白兔從月亮跳下來踩一腳', async t => {
    const { THREE: T, V, 動, 心, 底 } = t, s = 級比(t), { 右, 前 } = 場(t), { 寬, 高 } = 敵大(t), 兔 = await 獸(t, '獸_兔', 1.35 * s, .72);
    const 月圖 = t.畫布圖(256, 256, c => { const g = c.createRadialGradient(128, 128, 60, 128, 128, 128); g.addColorStop(0, 'rgba(255,240,180,.6)'); g.addColorStop(1, 'rgba(255,220,120,0)'); c.fillStyle = g; c.fillRect(0, 0, 256, 256); const m = c.createRadialGradient(108, 104, 10, 128, 128, 86); m.addColorStop(0, '#fffbe8'); m.addColorStop(1, '#f0d890'); c.fillStyle = m; c.beginPath(); c.arc(128, 128, 84, 0, 7); c.fill(); c.fillStyle = 'rgba(200,170,100,.45)'; for (const [x, y, r] of [[100, 100, 16], [150, 92, 10], [140, 150, 20], [96, 156, 9], [170, 130, 8]]) { c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); } });
    const 月位 = 限高(t, 心.clone().add(V(0, 高 * .5 + 2.2, 0)).addScaledVector(右, -1.3).addScaledVector(前, .4), .45), 月 = 加(t, new T.Mesh(new T.PlaneGeometry(1, 1), 圖材(t, 月圖, { 強: 1 })), 月位), 月大 = 2 * s; 月.scale.setScalar(.01);
    const 星 = 點群(t, 130, .2), 金 = new T.Color('#fff0b0'), 頂 = 心.clone().add(V(0, 高 * .5, 0)), 落地 = 底.clone().addScaledVector(右, 寬 * .5 + 1.1).addScaledVector(前, -.5).setY(t.地), 史 = [];
    const 放 = (P, q) => { 兔.position.copy(P); 史.unshift(P.clone()); if (史.length > 30) 史.pop(); for (let j = 0; j < 星.n; j++) { const h = 史[Math.floor(j / 星.n * 史.length)]; if (!h) { 星.藏(j); continue; } 星.放(j, h.clone().add(V(Math.sin(j * 7) * .2, Math.cos(j * 3) * .2, Math.sin(j * 5) * .2))); 星.染(j, 金, q * (1 - j / 星.n)); } 星.更(); };
    /* 1. 月亮升起，兔子在月亮前面出現 */
    await Promise.all([字收(t, .25, 月位), 動(.3, k => { 月.scale.setScalar(Math.max(.01, 月大 * 回彈(k))); 朝鏡(t, 月); 伸(兔, 1, 1, Math.max(.01, .5 * 衝出(k))); 朝向(t, 兔, 右); 放(月位.clone().addScaledVector(前, -.3), .6); })]);
    /* 2. 從月亮跳下來，越來越大，落在敵人頭上 */
    const 頭頂 = () => 頂.clone().add(V(0, 半高(兔), 0));
    await 動(.42, (k, p) => { 伸(兔, 1 - k * .08, 1 + k * .15, .5 + k * .5); 朝向(t, 兔, 右, .4 - k * .8); 放(弧(t, 月位.clone().addScaledVector(前, -.3), 頭頂(), k, .6), 1); }, x => x * x);
    t.打(1); const 韻 = 餘韻(t, 頂, '#ffd880', 1.1 * s); 噴(t, 點群(t, 60, .2), 頂, 60, ['#ffe090', '#ffc860', '#fff0b0'], 3 * s, .7, 2);
    /* 3. 踩扁、彈起來，落到旁邊再彈一下 */
    await 動(.1, k => { 伸(兔, 1 + k * .3, 1 - k * .35); 朝向(t, 兔, 右); 兔.position.copy(頂).add(V(0, 半高(兔), 0)); 月.material.opacity = 1; });
    await 動(.45, (k, p) => { const q = 衝出(k); 伸(兔, 1 - Math.sin(k * 3.14) * .1, 1 + Math.sin(k * 3.14) * .2); 朝向(t, 兔, 右, .3 - k * .5); 放(弧(t, 頂.clone().add(V(0, 半高(兔), 0)), 落地.clone().setY(t.地 + 半高(兔)), q, 1), 1 - p * .5); });
    /* 4. 跳回月亮，月亮淡掉 */
    await 動(.5, (k, p) => { const 扁 = Math.max(0, 1 - p * 5); 伸(兔, 1 + 扁 * .25, 1 - 扁 * .3 + (1 - 扁) * .12, 1 - k * .5); 朝向(t, 兔, 月位.clone().sub(落地), .5); 放(弧(t, 落地.clone().setY(t.地 + 半高(兔)), 月位, t.夾((p - .15) / .85, 0, 1) ** 1.5, .5), .5); 淡(兔, 1 - Math.max(0, p - .6) * 2.5); 月.material.opacity = 1 - Math.max(0, p - .5) * 2; 朝鏡(t, 月); });
    await 韻;
  }),

  /* 蛇：青蛇從地上鑽出來，繞著敵人一圈圈盤上去，身體纏住再勒緊 */
  蛇: 魔('獸', '環', '靈蛇纏身', '青蛇繞著敵人一圈圈盤上去，把它纏住', async t => {
    const { THREE: T, V, 動, 心, 底 } = t, s = 級比(t), { 前 } = 場(t), { 寬, 高 } = 敵大(t), 蛇 = await 獸(t, '獸_蛇', 1.2 * s);
    const R = 寬 * .3 + .32, y0 = .15, y1 = 心.y - t.地 + 高 * .22, 圈 = 2.5, a0 = Math.atan2(-前.z, -前.x), N = 90, 點們 = [];
    for (let i = 0; i <= N; i++) { const u = i / N, a = a0 + u * 圈 * 6.283; 點們.push(V(Math.cos(a) * R, y0 + (y1 - y0) * u, Math.sin(a) * R)); }
    const 線 = new T.CatmullRomCurve3(點們), 段 = 220, 身g = new T.TubeGeometry(線, 段, .1 * s, 8), 全 = 身g.index.count, 每段 = 全 / 段;
    /* 蛇身花紋：深綠和黃綠一節節交替，肚子那一側淺黃（頂點色），一眼看得出是蛇身 */
    { const 色 = [], n = 身g.attributes.position.count, 深 = new T.Color('#1f6a2c'), 黃 = new T.Color('#a8d840'), 肚 = new T.Color('#e8e0a0'); for (let i = 0; i < n; i++) { const 節 = Math.floor(i / 9), 圈位 = i % 9, c = (圈位 >= 5 && 圈位 <= 7) ? 肚 : (節 % 6 < 2 ? 黃 : 深); 色.push(c.r, c.g, c.b); } 身g.setAttribute('color', new T.Float32BufferAttribute(色, 3)); }
    const 身 = 加(t, new T.Mesh(身g, 邊光(實材(t, '#ffffff', { vertexColors: true, 發: .12, 發色: '#3a8a40', 粗: .35, 金: .2 }), '#d0ffb0', .6)), 底.clone().setY(t.地)); 身g.setDrawRange(0, 0);
    const 光 = 點群(t, 120, .22), 綠 = new T.Color('#9affa0'), 頭位 = u => 線.getPointAt(Math.min(1, u)).add(身.position), 頭向 = u => 線.getTangentAt(Math.min(.999, u));
    /* 1. 從地上鑽出來 */
    await Promise.all([字收(t, .25, 頭位(0)), 動(.22, k => { 伸(蛇, 1, 1, Math.max(.01, 回彈(k))); 朝向(t, 蛇, 頭向(0)); 蛇.position.copy(頭位(0)).add(V(0, 半高(蛇) * (k - .3), 0)); })]);
    /* 2. 一圈圈盤上去 */
    let 打了 = false;
    await 動(.62, (k, p) => { 身g.setDrawRange(0, Math.floor(k * 段) * 每段); const P = 頭位(k); 伸(蛇, 1, 1 + Math.sin(p * 20) * .05); 朝向(t, 蛇, 頭向(k), 0, Math.sin(p * 14) * .15); 蛇.position.copy(P).add(V(0, 半高(蛇) * .6, 0));
      for (let j = 0; j < 光.n; j++) { const u = (j / 光.n) * k; 光.放(j, 頭位(u).add(V(t.隨(-.15, .15), t.隨(-.1, .2), t.隨(-.15, .15)))); 光.染(j, 綠, .8 * Math.max(0, 1 - (k - u) * 3)); } 光.更(); if (!打了 && k > .97) { 打了 = true; t.打(1.2); } }, x => x * (2 - x));
    if (!打了) t.打(1.2); 身g.setDrawRange(0, 全);
    const 韻 = 餘韻(t, 心, '#8aff90', 1.2 * s);
    /* 3. 勒緊三下，蛇頭吐信一脹一脹 */
    await 動(.55, (k, p) => { const 勒 = 1 - Math.abs(Math.sin(p * 9.4)) * .14; 身.scale.set(勒, 1, 勒); 伸(蛇, 1, 1 + Math.abs(Math.sin(p * 9.4)) * .12); 光.material.opacity = 1 - p; });
    /* 4. 鬆開淡掉 */
    await 動(.35, k => { 身g.setDrawRange(Math.floor(k * 段) * 每段, 全); 淡(身, 1 - k); 淡(蛇, 1 - k); 蛇.position.y += .02; });
    await 韻;
  }),

  /* 魚：敵人前面湧出一池水，三條魚一條條躍出水面飛過去，水花四濺 */
  魚: 魔('水', '射', '飛魚群', '水面湧起，一條條魚躍出水面，濺起大水花', async t => {
    const { THREE: T, V, 動, 心, 底 } = t, s = 級比(t), { 右, 前 } = 場(t), 魚們 = []; for (let i = 0; i < 3; i++) 魚們.push(await 獸(t, '獸_魚', 1.6 * s));
    const 池 = 底.clone().addScaledVector(前, -1.2).addScaledVector(右, -.6).setY(t.地), 水 = 加(t, new T.Mesh(new T.CircleGeometry(1, 64), 光材(t, '#2f9cff', { 強: .55, map: 霧圖 })), 池.clone().setY(t.地 + .1)), 漣 = 光環(t, 1, .08, '#d8f4ff', .9);
    水.rotation.x = 漣.rotation.x = -Math.PI / 2; 漣.position.copy(池).setY(t.地 + .12); 水.scale.setScalar(.01); 漣.scale.setScalar(.01);
    const 路們 = [0, 1, 2].map(i => { const A = 池.clone().addScaledVector(右, (i - 1) * .55).setY(t.地 - .2), B = 底.clone().addScaledVector(底.clone().sub(A).setY(0), .85).addScaledVector(右, (i - 1) * 1.1).setY(t.地 - .2); return [A, B, 心.y - t.地 + .3 + i * .15, .12 + i * .17]; });
    const 花 = 點群(t, 250, .2), 白 = new T.Color('#eaf8ff'), 藍 = new T.Color('#6ac8ff'), 滴 = []; for (let j = 0; j < 花.n; j++) { const i = j % 3; 滴.push([i, V(t.隨(-1, 1), t.隨(1.5, 3.2), t.隨(-1, 1)).multiplyScalar(s), t.隨(0, .08)]); }
    const 游 = (i, τ) => { const [A, B, h, d] = 路們[i], o = 魚們[i], q = (τ - d) / .72; if (q < 0 || q > 1) { o.visible = false; return; } o.visible = true; const P = 弧(t, A, B, q, h), P2 = 弧(t, A, B, Math.min(1, q + .02), h), 水平 = Math.hypot(P2.x - P.x, P2.z - P.z) || .001; 伸(o, 1 + Math.sin(q * 3.14) * .12, 1 - Math.sin(q * 3.14) * .06); 朝向(t, o, B.clone().sub(A), Math.atan2(P2.y - P.y, 水平) * .8, Math.sin(q * 20) * .1); o.position.copy(P); };
    let 打了 = false, 韻 = null;
    await Promise.all([字收(t, .25, 池.clone().setY(.8)), 動(1.35, (k, p) => { const τ = p * 1.35; 水.scale.setScalar(Math.max(.01, 1.6 * s * 衝出(Math.min(1, τ * 5)))); 漣.scale.setScalar(.3 + ((τ * 1.6) % 1) * 2 * s); 漣.material.opacity = 1 - (τ * 1.6) % 1;
      魚們.forEach((_, i) => 游(i, τ));
      滴.forEach(([i, v, 遲], j) => { const [A, , , d] = 路們[i], u = τ - d - 遲; if (u < 0 || u > .7) { 花.藏(j); return; } 花.放(j, A.clone().setY(t.地).addScaledVector(v, u).add(V(0, -4.5 * u * u, 0))); 花.染(j, j % 2 ? 白 : 藍, 1.3 * (1 - u / .7)); }); 花.更();
      if (!打了 && τ > 路們[0][3] + .36) { 打了 = true; t.打(1.3); 韻 = 餘韻(t, 心, '#6ab8ff', 1.1 * s); } if (p > .75) 水.material.opacity = (1 - p) * 4; }, x => x)]);
    if (!打了) t.打(1.3);
    await 動(.2, k => { 水.visible = false; 漣.material.opacity = 1 - k; }); await 韻;
  }),

  /* 猴：翻著跟斗跳出來，落地後連丟五根香蕉，再後空翻離開 */
  猴: 魔('獸', '射', '靈猴翻天', '小猴子翻著跟斗跳出來，丟香蕉砸過去', async t => {
    const { THREE: T, V, 動, 心, 底 } = t, s = 級比(t), { 右, 前 } = 場(t), 猴 = await 獸(t, '獸_猴', 1.4 * s);
    /* 香蕉：彎月形，中間胖、頭尾收尖，兩端咖啡色蒂頭（頂點色） */
    const 蕉線 = new T.QuadraticBezierCurve3(V(-.26, .1, 0), V(0, -.2, 0), V(.26, .1, 0)), 蕉g = new T.TubeGeometry(蕉線, 28, .07, 12), 蕉色 = [], 黃 = new T.Color('#ffd83a'), 蒂 = new T.Color('#6b4a1a'), 蕉P = new T.Vector3();
    { const a = 蕉g.attributes.position; for (let k = 0; k < a.count; k++) { const u = Math.floor(k / 13) / 28, 粗 = Math.max(.06, Math.pow(Math.sin(Math.PI * u), .75)); 蕉線.getPointAt(u, 蕉P); a.setXYZ(k, 蕉P.x + (a.getX(k) - 蕉P.x) * 粗, 蕉P.y + (a.getY(k) - 蕉P.y) * 粗, 蕉P.z + (a.getZ(k) - 蕉P.z) * 粗); const c = u < .07 || u > .93 ? 蒂 : 黃; 蕉色.push(c.r, c.g, c.b); } 蕉g.setAttribute('color', new T.Float32BufferAttribute(蕉色, 3)); 蕉g.computeVertexNormals(); }
    const 蕉 = 群(t, 蕉g, 邊光(實材(t, '#ffffff', { vertexColors: true, 發: .3, 發色: '#ffd83a', 粗: .5 }), '#fff6c0', .6), 5), n = 5;
    const 站 = 底.clone().addScaledVector(前, -1.2).addScaledVector(右, -1.4).setY(t.地), 入 = 站.clone().addScaledVector(右, -2.6).addScaledVector(前, .3), 背 = 前.clone().negate(), 星 = 點群(t, 80, .24);
    const 翻 = (P, 角) => { 朝向(t, 猴, 背); 猴.rotateOnWorldAxis(前, 角); 猴.position.copy(P); };
    /* 1. 連翻兩個跟斗跳進來 */
    await Promise.all([字收(t, .25, 站.clone().setY(1.3)), 動(.45, k => { 伸(猴, 1, 1, Math.max(.01, 衝出(Math.min(1, k * 3)))); 翻(弧(t, 入, 站, k, 1.3).setY(弧(t, 入, 站, k, 1.3).y + 半高(猴)), -k * 12.566); }, x => x)]);
    /* 2. 落地蹲一下 */
    await 動(.08, k => { 伸(猴, 1, 1 - Math.sin(k * 3.14) * .25); 翻(站.clone().setY(t.地 + 半高(猴)), 0); });
    /* 3. 連丟五根香蕉 */
    const 手 = 站.clone().addScaledVector(右, .35).setY(t.地 + 半高(猴) * 1.5), 目 = []; for (let i = 0; i < n; i++) 目.push(心.clone().add(V(t.隨(-.3, .3), t.隨(-.3, .4), 0)));
    let 打了 = false, 韻 = null;
    await 動(.72, (k, p) => { const τ = p * .72;
      for (let i = 0; i < n; i++) { const u = t.夾((τ - i * .08) / .3, 0, 1); if (!打了 && i === 0 && u > .92) { 打了 = true; t.打(1.1); 韻 = 餘韻(t, 心, '#ffe060', 1.1 * s); 噴(t, 星, 心, 星.n, ['#ffe060', '#ffc040', '#fff0a0'], 3 * s, .6, 2); } if (u <= 0 || u >= 1) { 蕉.藏(i); continue; } 蕉.擺(i, 弧(t, 手, 目[i], u, .9), [u * 9, u * 5, u * 14], 1.5 * s); } 蕉.更();
      const 丟 = Math.abs(Math.sin(τ / .08 * Math.PI)); 伸(猴, 1, 1 + 丟 * .1); 翻(站.clone().setY(t.地 + 半高(猴) + 丟 * .08), -丟 * .25); });
    if (!打了) t.打(1.1);
    /* 4. 後空翻離開 */
    await 動(.42, k => { 翻(弧(t, 站, 入, k, 1.2).setY(弧(t, 站, 入, k, 1.2).y + 半高(猴)), k * 6.283); 淡(猴, 1 - Math.max(0, k - .5) * 2); 淡(蕉, 1 - k); }, x => x);
    await 韻;
  }),

  /* 雞：大公雞跳出來，吸氣挺胸，喔喔喔大聲啼叫（聲波），敵人背後太陽升起射出金光 */
  雞: 魔('獸', '升', '金雞報曉', '大公雞喔喔喔大聲啼叫，太陽跟著升起來', async t => {
    const { THREE: T, V, 動, 心, 底 } = t, s = 級比(t), { 右, 前, 上 } = 場(t), 雞 = await 獸(t, '獸_雞', 1.4 * s);
    const 站 = 底.clone().addScaledVector(前, -1).addScaledVector(右, -1.9).setY(t.地), D = 底.clone().sub(站).setY(0).normalize();
    const 日底 = 底.clone().addScaledVector(前, 2.8).addScaledVector(右, .5), 日高 = 限高(t, 日底.clone().setY(t.地 + 3), .6).y, 日 = 光球(t, '#ffb040', 1, .7), 日芯 = 加(t, new T.Mesh(new T.CircleGeometry(1, 48), 光材(t, '#fff2b0', { 強: .85 }))), 芒 = 群(t, new T.PlaneGeometry(.3, 1), 光材(t, '#ffd070', { 強: .75, map: 芒圖 }), 14);
    const 聲 = 群(t, new T.RingGeometry(.86, 1, 48), 光材(t, '#ffe8a0', { 強: .75 }), 4), 嘴 = () => 雞.position.clone().addScaledVector(D, 身長(雞) * .4).addScaledVector(上, 半高(雞) * .6);
    日.scale.setScalar(.01); 日芯.scale.setScalar(.01);
    const 擺日 = (y, 大, p) => { const P = 日底.clone().setY(y); 日.position.copy(P); 日.scale.setScalar(大 * 4.2 * s); 日芯.position.copy(P).addScaledVector(前, -.05); 朝鏡(t, 日芯); 日芯.scale.setScalar(Math.max(.01, 大 * .95 * s)); for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283 + p * .8, 長 = (1.3 + .5 * Math.sin(p * 9 + i * 2)) * 大 * s, d = t.右.clone().multiplyScalar(Math.cos(a)).addScaledVector(new T.Vector3(0, 1, 0).applyQuaternion(t.cam.quaternion), Math.sin(a)); 芒.擺(i, P.clone().addScaledVector(d, 大 * s * .7 + 長 / 2), t.cam.quaternion.clone().multiply(new T.Quaternion().setFromAxisAngle(V(0, 0, 1), a + Math.PI / 2)), [1.4 * 大 * s, 長, 1]); } 芒.更(); };
    /* 1. 公雞跳出來 */
    await Promise.all([字收(t, .25, 站.clone().setY(1.2)), 動(.3, k => { 伸(雞, 1 - Math.sin(k * 3.14) * .1, 1 + Math.sin(k * 3.14) * .15, Math.max(.01, 衝出(Math.min(1, k * 2)))); 朝向(t, 雞, D); 貼地(雞, 站.clone().setY(t.地 + Math.sin(k * 3.14) * .6)); })]);
    /* 2. 吸氣挺胸 */
    await 動(.22, k => { 伸(雞, 1 - k * .06, 1 + k * .12, 1 + k * .06); 朝向(t, 雞, D, .3 * k); 貼地(雞, 站); });
    /* 3. 喔喔喔！聲波一圈圈，太陽從敵人背後升起 */
    let 打了 = false, 韻 = null;
    await 動(.95, (k, p) => { const 啼 = Math.abs(Math.sin(p * 22)); 伸(雞, 1 + 啼 * .05, 1.12 + 啼 * .1, 1.06); 朝向(t, 雞, D, .3 - Math.min(1, p * 4) * .45 + 啼 * .08); 貼地(雞, 站);
      for (let j = 0; j < 4; j++) { const q = (p * 2.4 - j * .25) % 1; if (p * 2.4 - j * .25 < 0 || p > .8) { 聲.藏(j); continue; } 聲.擺(j, 嘴().lerp(心, q * .8), t.cam.quaternion, .2 + q * 1.3 * s); } 聲.更(); 聲.material.opacity = 1 - Math.max(0, p - .6) * 2.5;
      const 升 = 衝出(t.夾(p / .4, 0, 1)); 擺日(t.地 - 1.5 + (日高 - t.地 + 1.5) * 升, .4 + 升 * .6, p); 日.material.opacity = .75 * 升;
      if (!打了 && p > .3) { 打了 = true; t.打(1.2); 韻 = 餘韻(t, 心, '#ffd060', 1.4 * s); } }, x => x);
    if (!打了) t.打(1.2);
    /* 4. 太陽和公雞淡掉 */
    聲.visible = false;
    await 動(.35, (k, p) => { 擺日(日高, 1 + k * .1, 1 + p); 日.material.opacity = .75 * (1 - k); 日芯.material.opacity = 1 - k; 芒.material.opacity = 1 - k; 淡(雞, 1 - k); });
    await 韻;
  }),

  /* 豬：小豬縮成一顆粉紅球，咕嚕咕嚕滾過去撞，彈開後跳出來抖一抖 */
  豬: 魔('獸', '射', '小豬滾滾', '小豬縮成一顆球，咕嚕咕嚕滾過去撞', async t => {
    const { THREE: T, V, 動, 心, 底 } = t, s = 級比(t), { 右, 前 } = 場(t), { 寬 } = 敵大(t), 豬 = await 獸(t, '獸_豬', 1.3 * s);
    const 起點 = 底.clone().addScaledVector(前, -.7).addScaledVector(右, -1.9).setY(t.地), D = 底.clone().sub(起點).setY(0).normalize(), 撞點 = 底.clone().addScaledVector(D, -(寬 * .4 + .65)).setY(t.地), 軸 = V(D.z, 0, -D.x);
    const 球 = 加(t, new T.Mesh(new T.SphereGeometry(1, 28, 18), 邊光(實材(t, '#ffb0c8', { 發: .35, 粗: .2, opacity: .32, depthWrite: false }), '#ffffff', 1))), 塵 = 點群(t, 120, .4, 霧圖), 心們 = 點群(t, 70, .3), 土 = new T.Color('#d8c0a0'), 球R = .62 * s;
    球.scale.setScalar(.01);
    /* 1. 跳出來 */
    await Promise.all([字收(t, .25, 起點.clone().setY(1)), 動(.28, k => { 伸(豬, 1, 1, Math.max(.01, 衝出(Math.min(1, k * 2)))); 朝向(t, 豬, D); 貼地(豬, 起點.clone().setY(t.地 + Math.sin(k * 3.14) * .5)); })]);
    /* 2. 縮成一顆球 */
    await 動(.2, k => { 伸(豬, 1 - k * .3, 1 - k * .22, 1 - k * .15); 朝向(t, 豬, D, -k * .6); 豬.position.copy(起點).setY(t.地 + 球R * k + 半高(豬) * (1 - k)); 球.position.copy(起點).setY(t.地 + 球R); 球.scale.setScalar(Math.max(.01, 球R * 回彈(k))); });
    /* 3. 咕嚕咕嚕滾過去 */
    const 距 = 撞點.distanceTo(起點);
    await 動(.32, (k, p) => { const P = 起點.clone().lerp(撞點, k).setY(t.地 + 球R + Math.abs(Math.sin(k * 9)) * .12); 球.position.copy(P); 豬.position.copy(P); 朝向(t, 豬, D, -.6); 豬.rotateOnWorldAxis(軸, k * 距 / 球R);
      for (let j = 0; j < 塵.n; j++) { const q = j / 塵.n; 塵.放(j, 起點.clone().lerp(P, q).setY(t.地 + .15 + Math.sin(j) * .1).addScaledVector(右, Math.sin(j * 3) * .3)); 塵.染(j, 土, .4 * q); } 塵.更(); }, x => x * x);
    t.打(1.4); const 韻 = 餘韻(t, 心, '#ffb0d0', 1.2 * s); 噴(t, 心們, 球.position.clone(), 心們.n, ['#ff9ac0', '#ffd0e0', '#ffffff'], 2.8 * s, .7, 1.5);
    /* 4. 球彈開破掉，小豬跳出來抖一抖 */
    const 彈點 = 撞點.clone().addScaledVector(D, -1.2);
    await 動(.55, (k, p) => { 球.scale.setScalar(球R * (1 + p * .6)); 球.material.opacity = .32 * (1 - Math.min(1, p * 3)); const q = 衝出(k), 抖 = p > .6 ? Math.sin(p * 60) * .12 * (1 - p) * 2.5 : 0; 伸(豬, .7 + .3 * Math.min(1, p * 2), .78 + .22 * Math.min(1, p * 2) - Math.max(0, Math.sin((p - .55) * 7)) * .12, .85 + .15 * Math.min(1, p * 2)); 朝向(t, 豬, D, -.6 * (1 - Math.min(1, p * 2)), 抖); 貼地(豬, 撞點.clone().lerp(彈點, q).setY(t.地 + Math.sin(Math.min(1, p * 1.7) * 3.14) * .7)); 塵.material.opacity = 1 - p; });
    球.visible = false; await 動(.28, k => 淡(豬, 1 - k)); await 韻;
  }),

  /* 鼠：一群小老鼠從左邊一溜煙竄過敵人腳下，敵人被絆得往後仰、頭上冒星星 */
  鼠: 魔('獸', '射', '靈鼠快跑', '一群小老鼠竄過敵人腳下，把它絆倒', async t => {
    const { THREE: T, V, 動, 心, 底 } = t, s = 級比(t), { 右, 前, 上 } = 場(t), { 高 } = 敵大(t), 敵 = t.敵?.g;
    /* 每隻：[前後偏移, 出發延遲, 大小] */
    const 隊 = [[-.15, 0, 1], [.35, .07, .9], [-.6, .13, .95], [.1, .2, 1.05], [.55, .27, .85], [-.35, .33, .9]], 鼠們 = [];
    for (const [, , 大] of 隊) 鼠們.push(await 獸(t, '獸_鼠', .85 * s * 大, .85));
    const 塵 = 點群(t, 180, .45, 霧圖), 土 = new T.Color('#d8c0a0'), 表 = 表情圖(t, ['💫']), 星 = 群(t, new T.PlaneGeometry(1, 1), 圖材(t, 表.圖, { 強: 1.1 }), 4);
    const 起x = -4.3, 終x = 4.8, 秒 = .95, 位 = 隊.map(() => null), 塵種 = []; for (let j = 0; j < 塵.n; j++) 塵種.push([j % 隊.length, t.隨(0, 1), t.隨(-.15, .15)]);
    const 跑 = (i, τ) => { const [z, d] = 隊[i], o = 鼠們[i], q = (τ - d) / 秒; if (q < 0 || q > 1) { o.visible = false; 位[i] = null; return; } o.visible = true;
      const 步 = τ * 34 + i * 2.1, 蹦 = Math.abs(Math.sin(步)), x = 起x + (終x - 起x) * q; 伸(o, 1 + 蹦 * .14, 1 - 蹦 * .1); 朝向(t, o, 右, Math.sin(步 * 2) * .12, Math.sin(步) * .06);
      貼地(o, 底.clone().addScaledVector(右, x + Math.sin(τ * 9 + i) * .08).addScaledVector(前, z + Math.sin(τ * 7 + i * 3) * .1).setY(t.地 + 蹦 * .16 * s)); 位[i] = o.position.clone(); };
    /* 絆倒：敵人整隻以腳底為軸往後仰（頭往左倒），晃兩下再站回來；結束一定轉回原樣 */
    const 原q = 敵?.quaternion.clone(), 仰q = new T.Quaternion(), 仰 = p => { if (!敵 || !原q) return; const a = p < .18 ? 衝出(p / .18) : p < .6 ? 1 + Math.sin((p - .18) * 30) * .12 * (1 - (p - .18) / .42) : 1 - 回彈(Math.min(1, (p - .6) / .4)); 仰q.setFromAxisAngle(前, -.5 * Math.max(-.15, a)); 敵.quaternion.copy(仰q).multiply(原q); };
    let 打了 = false, 打時 = 0;
    await Promise.all([字收(t, .25, 底.clone().addScaledVector(右, -2.2).setY(t.地 + .8)), 動(1.65, (k, p) => { const τ = p * 1.65; 鼠們.forEach((_, i) => 跑(i, τ));
      for (let j = 0; j < 塵.n; j++) { const [i, u, 側] = 塵種[j], P = 位[i], 龄 = (u + τ * 2.6) % 1; if (!P) { 塵.藏(j); continue; } 塵.放(j, P.clone().addScaledVector(右, -龄 * 1.3 - .25).addScaledVector(前, 側).setY(t.地 + .06 + 龄 * .35)); 塵.染(j, 土, .5 * (1 - 龄)); } 塵.更();
      if (!打了 && 位[0] && 位[0].clone().sub(底).dot(右) > -.35) { 打了 = true; 打時 = τ; t.打(1.5); }
      if (打了) { const e = t.夾((τ - 打時) / 1.05, 0, 1); 仰(e); const 頭 = 底.clone().setY(t.地 + 高 * 1.02).addScaledVector(右, -高 * .35 * Math.min(1, e * 4) * (e < .6 ? 1 : 1 - (e - .6) / .4)), 亮 = e < .1 ? e / .1 : e > .8 ? (1 - e) / .2 : 1;
        for (let i = 0; i < 4; i++) { const a = τ * 7 + i * 1.571; 星.擺(i, 頭.clone().addScaledVector(右, Math.cos(a) * .55 * s).addScaledVector(前, Math.sin(a) * .35 * s).add(V(0, Math.sin(a * 2) * .06, 0)), t.cam.quaternion, Math.max(.001, .42 * s * 亮)); } 星.更(); } }, x => x)]);
    if (!打了) t.打(1.5);
    if (敵 && 原q) 敵.quaternion.copy(原q);
    await 動(.25, k => { 塵.material.opacity = 1 - k; 星.material.opacity = 1 - k; });
  }),
};

import { 字魔法二 } from './字魔法二.js?v=20270103002138';   /* 第 1 章的生字 */
import { 字招 } from './字招.js?v=20270103002138';
import { 主題, 字主題 } from './主題魔法.js?v=20270103002138';
import { 主題三, 字主題三, 覆 } from './主題魔法三.js?v=20270103002138';
export const 字魔法 = { ...字招, ...字魔法二, ...第1課, ...第2課, ...第3課, ...第4課, ...第5課, ...第6課, ...特別, ...動物 };
/* 吃的字對自己有益，招名和說明跟著改 */
const 食名 = { 米: ['香香白米', '白米煮成一碗飯，暖到心裡'], 果: ['甜甜水果', '吃一口水果，魔力湧上來'], 梨: ['多汁水梨', '咬一口水梨，又甜又解渴'], 瓜: ['冰涼西瓜', '吃一片西瓜，全身都清涼'], 茶: ['熱茶一杯', '喝一口熱茶，精神都來了'], 蘋: ['紅紅蘋果', '吃顆蘋果，想出好主意'], 屋: ['木屋護盾', '小木屋蓋好了，躲進來最安全'], 房: ['房子護盾', '一間小房子擋在我前面'], 家: ['家的圍牆', '暖暖的小屋擋在我前面'], 傘: ['彩虹大傘', '傘一開，什麼都擋住'], 糖: ['糖果充電', '五顏六色的糖果，魔力滿滿'], 繽: ['繽紛糖果雨', '抬頭張開嘴，接住一顆糖'], 淇: ['淇淋甜筒', '冰冰涼涼舔一口，好有精神'], 餅: ['香香大餅', '圓圓的大餅，一口一口吃光'], 派: ['蘋果派', '熱熱的蘋果派，又酥又香'], 酥: ['香酥脆餅', '喀滋一聲，滿嘴香'], 鬆: ['鬆軟鬆餅', '淋上蜂蜜，軟綿綿的'], 煎: ['煎荷包蛋', '滋滋作響，吃了長力氣'], 蛋: ['營養雞蛋', '一顆蛋，身體變強壯'], 包: ['熱麵包', '剛出爐的麵包又大又軟'], 豆: ['豆豆護身', '小豆子排成一圈保護我'], 黍: ['黍米金粒', '小小金黃米粒，煮成一碗飯'], 丸: ['香香魚丸', '圓圓魚丸，吃了長力氣'], 腸: ['烤香腸', '香腸烤得香噴噴，吃了有力氣'], 南: ['南瓜盾', '大南瓜滾過來，擋在我前面'], 枇: ['枇杷金果', '黃澄澄的枇杷，又甜又潤'], 番: ['番茄果汁', '紅紅的番茄，打成一杯果汁'], 李: ['酸甜李子', '咬一口李子，魔力跳起來'], 餞: ['蜜餞酸梅', '酸酸甜甜，精神都來了'], 菜: ['蔬菜大會', '青菜吃光光，身體變強壯'], 饈: ['珍饈百味', '一道道好菜端上桌'], 湯: ['暖暖熱湯', '喝一口熱湯，心也暖了'], 麵: ['熱湯麵', '長長的麵條，呼嚕呼嚕吃光'], 甜: ['甜蜜圈', '咬一口甜甜圈，魔力轉圈圈'], 蜜: ['金色蜂蜜', '一匙蜂蜜，魔力甜甜的'], 奶: ['牛奶護盾', '喝了牛奶，骨頭變強壯'] };
for (const [c, [招, 述]] of Object.entries(食名)) 字魔法[c] = { ...字魔法[c], 招, 述 };
/* 沒有專屬演出的字，依字義用主題演出 */
for (const [c, [組, 參]] of Object.entries(字主題)) if (!字魔法[c]?.演 && !字魔法[c]?.具) 字魔法[c] = { ...字魔法[c], 演: 台 => 主題[組](台, 參) };
for (const [c, [組, 參]] of Object.entries(字主題三)) if (!字魔法[c]?.演 && !字魔法[c]?.具) 字魔法[c] = { ...字魔法[c], 演: 台 => 主題三[組](台, 參) };
/* 盾和吃的：在自己面前展開，蓋過舊的演出和模型 */
for (const [c, [組, 參]] of Object.entries(覆)) { const { 具, ...留 } = 字魔法[c] || {}; 字魔法[c] = { ...留, 演: 台 => 主題三[組](台, 參) }; }
