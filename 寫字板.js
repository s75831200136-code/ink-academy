/* 寫字板：示範、描寫、默寫。手指或 Apple Pencil 直接寫。 */
import { 寫字判定, 長, 等分, 帶名 } from './筆順.js?v=20270102114725';
import { 取字 } from './字.js?v=20270102114725';
import { 洗牌 } from './複習.js?v=20270102114725';
import { 響 } from './音效.js?v=20270102114725';
import { 停, 魔杖指, 刻 } from './畫面3D.js?v=20270102114725';
const N = 1024, 夾 = (v, a, b) => Math.max(a, Math.min(b, v));
export class 寫字板 {
  constructor(cv, 說) {
    this.cv = cv; this.g = cv.getContext('2d'); this.說 = 說; this.墨布 = document.createElement('canvas'); this.開著 = false; this.活 = null; this.筆時 = 0; this.淡 = []; this.色 = '#ffb13d'; this.輪 = 0;
    const 點 = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * N, (e.clientY - r.top) / r.height * N]; };
    cv.addEventListener('pointerdown', e => { e.preventDefault(); if (e.pointerType === 'pen') this.筆時 = performance.now(); if (!this.可寫 || this.活 || (e.pointerType === 'touch' && performance.now() - this.筆時 < 8000 && this.筆時)) return; if (e.button > 0) return; try { cv.setPointerCapture(e.pointerId); } catch { } this.活 = { id: e.pointerId, p: [點(e)] }; this.示 = null; });
    cv.addEventListener('pointermove', e => { if (!this.活 || e.pointerId !== this.活.id) return; e.preventDefault(); for (const k of (e.getCoalescedEvents?.().length ? e.getCoalescedEvents() : [e])) { const q = 點(k), l = this.活.p[this.活.p.length - 1]; if (Math.hypot(q[0] - l[0], q[1] - l[1]) > 4) this.活.p.push(q); } const q = 點(e); 魔杖指(夾(q[0] / 512 - 1, -1, 1), 夾(q[1] / 512 - 1, -1, 1)); if (e.pointerType === 'pen') this.筆時 = performance.now(); });
    const 起 = (e, 棄) => { if (!this.活 || e.pointerId !== this.活.id) return; const p = this.活.p; this.活 = null; if (!棄) this.交筆(p); }; cv.addEventListener('pointerup', e => 起(e)); cv.addEventListener('pointercancel', e => 起(e, true));
  }
  尺寸() { const r = this.cv.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1), w = Math.max(64, Math.round(r.width * d)); if (this.cv.width !== w) { this.cv.width = this.cv.height = this.墨布.width = this.墨布.height = w; this.重墨(); } }
  備(字, 模, 色, 只 = null) { this.字 = 字; this.d = 取字(字); this.底 = null; if (只 !== null) { this.底 = this.d.s.filter((_, i) => i !== 只).map(s => new Path2D(s)); this.d = { s: [this.d.s[只]], m: [this.d.m[只]], 折: { 0: this.d.折[只] } }; } this.路 = this.d.s.map(s => new Path2D(s)); this.環 = 模 === '環' ? 洗牌(this.d.m.map((_, i) => i)) : null; this.模 = 模; this.色 = 色 || '#ffb13d'; this.判 = new 寫字判定(this.d.m, { 寬鬆: 模 === '描' ? 1 : 1.2, 折: this.d.折 }); this.示 = null; this.標準 = 0; this.淡 = []; this.活 = null; this.可寫 = false; this.露 = false; this.尺寸(); this.重墨(); this.開畫(); }
  開畫() { if (this.開著) return; this.開著 = true; const 圈 = () => { if (!this.開著) return; this.畫(); requestAnimationFrame(圈); }; requestAnimationFrame(圈); }
  關() { this.開著 = false; this.可寫 = false; this.活 = null; 魔杖指(null); this.輪++; this.完?.(null); this.完 = null; }
  /* 示範：一筆一筆寫給他看 */
  async 示範(字, 色, 速 = 1) { this.備(字, '示', 色); const 輪 = ++this.輪; await 停(.25); for (let i = 0; i < this.d.m.length; i++) { const t = (.28 + 長(this.d.m[i]) / 1500) / 速; this.示 = { i, k: 0, 秒: t, 起: 刻() }; 響('筆', i); await 停(t + .12 / 速); if (輪 !== this.輪) return false; this.示範到 = i + 1; this.判.i = i + 1; } this.示 = null; await 停(.3); return 輪 === this.輪; }
  /* 讓孩子寫完一個字 → 結果 */
  寫(字, 模, 色, 只 = null) { this.輪++; this.備(字, 模, 色, 只); this.可寫 = true; return new Promise(r => this.完 = r); }
  /* 自由寫：空白板，不判對錯，只收筆跡 */
  自由(色) { this.輪++; this.字 = ''; this.d = { s: [], m: [], 折: {} }; this.底 = this.環 = null; this.路 = []; this.模 = '自由'; this.色 = 色; this.判 = { i: 0, 寫: [], m: [] }; this.示 = null; this.標準 = 0; this.淡 = []; this.活 = null; this.露 = false; this.可寫 = true; this.尺寸(); this.重墨(); this.開畫(); }
  擦(全 = false) { if (this.模 !== '自由' || !this.可寫) return; 全 ? this.判.寫.length = 0 : this.判.寫.pop(); this.重墨(); }
  提示(露 = true) { if (!this.可寫) return; this.判.提示++; this.露 = 露; this.示筆(this.判.i); this.說(`第 ${this.判.i + 1} 筆${帶名(this.d.m[this.判.i])}，從亮點開始寫。`, '教'); }
  示筆(i) { this.示 = { i, k: 0, 秒: .35 + 長(this.d.m[i]) / 1300, 起: 刻(), 引: true }; }
  重寫() { if (!this.可寫) return; this.判.寫 = []; this.判.i = 0; this.判.偏 = [0, 0]; this.判.變 = null; this.判.粗 = false; this.判.疑 = []; this.示 = null; this.重墨(); }
  交筆(p) {
    if (!this.可寫) return; if (this.模 === '自由') { if (!this.判.寫.length) this.說('', ''); this.判.寫.push(p); this.畫墨(this.墨布.getContext('2d'), this.墨布.width / N, p, this.色); 響('筆', this.判.寫.length); return; } const j = this.判, r = j.交(p); if (r.不計) { if (r.因 === '太短') this.說(`第 ${j.i + 1} 筆要按著拖過去喔，不是點一下。`, '錯'); else if (r.因 === '疊' || r.重) { 響('錯筆'); if (r.退) this.重墨(); this.說(r.退 ? `第 ${r.第 + 1}、${r.第 + 2} 筆疊在一起了。從第 ${r.第 + 1} 筆再寫一次。` : `這裡寫過了，第 ${r.第 + 1} 筆在別的地方，看亮線。`, '錯'); this.示筆(r.第); } return; }
    if (r.退) this.重墨();
    if (r.好) { this.畫墨(this.墨布.getContext('2d'), this.墨布.width / N, p, this.色); this.淡.push({ p, t: 刻(), 好: 1 }); 響('筆', r.第); this.說('', ''); this.示 = null; if (r.退 && !j.完成) { this.說(`筆順反了！這才是第 ${r.第 + 1} 筆。接著把第 ${j.i + 1} 筆再寫一次。`, '錯'); this.示筆(j.i); } if (j.完成) { this.可寫 = false; const 結 = j.結果(); this.標準 = 刻(); const f = this.完; this.完 = null; f?.(結); } }
    else { 響('錯筆'); this.淡.push({ p, t: 刻() }); const i = r.第, 名 = 帶名(this.d.m[i]); const 講 = { 順序: `筆順不對喔！先寫第 ${i + 1} 筆${名}，你寫成第 ${r.像 + 1} 筆了。`, 方向: `方向反了！這一筆要從亮點那一頭開始寫。`, 連筆: `這是兩筆，寫完第 ${i + 1} 筆要先把手抬起來。`, 轉折: `第 ${i + 1} 筆要轉彎或有鉤喔！看亮線怎麼走。`, 形狀: r.重 ? `這一筆剛剛寫過了，第 ${i + 1} 筆在別的地方，看亮線。` : j.本筆錯 > 1 ? `看清楚第 ${i + 1} 筆${名}的位置，再寫一次。` : `差一點點！第 ${i + 1} 筆再寫一次。` }[r.因]; this.說(講, '錯'); if (r.因 !== '形狀' || r.亂畫 || r.重 || j.本筆錯 > 1 || this.模 === '描') this.示筆(i); if (j.本筆錯 >= 4) j.提示++; }
  }
  畫墨(g, k, p, 色, 透 = 1) {
    if (!p.length) return; if (長(p) < 14) p = [p[0], [p[0][0] + 12, p[0][1] + 16]]; /* 點一下也要看得到；只影響畫面，筆跡照實保存 */ const q = p.length > 2 ? 等分(p, Math.max(6, Math.min(60, 長(p) / 14 | 0))) : p, n = q.length; g.save(); g.scale(k, k); g.globalAlpha = 透; g.lineCap = g.lineJoin = 'round';
    for (const [寬, c, 暈] of [[62, 色, 40], [44, '#fff6e0', 0]]) { g.strokeStyle = c; g.shadowColor = 色; g.shadowBlur = 暈 * k; if (暈) g.globalAlpha = 透 * .55; else g.globalAlpha = 透; for (let i = 1; i < n; i++) { const t = i / n, w = 寬 * (.72 + .28 * Math.sin(Math.min(1, t * 1.25) * 3.1)) * (t > .85 ? 1 - (t - .85) * 2.6 : 1); g.lineWidth = Math.max(8, w); g.beginPath(); g.moveTo(...q[i - 1]); g.lineTo(...q[i]); g.stroke(); if (暈) g.shadowBlur = 0; } } g.restore();
  }
  重墨() { const g = this.墨布.getContext('2d'); g.clearRect(0, 0, this.墨布.width, this.墨布.width); this.判?.寫.forEach(p => this.畫墨(g, this.墨布.width / N, p, this.色)); }
  畫() {
    this.尺寸(); const g = this.g, W = this.cv.width, k = W / N, t = 刻(); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, W); g.scale(k, k);
    g.strokeStyle = 'rgba(160,225,255,.3)'; g.lineWidth = 3; g.setLineDash([18, 16]); g.beginPath(); g.moveTo(512, 20); g.lineTo(512, 1004); g.moveTo(20, 512); g.lineTo(1004, 512); g.stroke(); g.globalAlpha = .5; g.beginPath(); g.moveTo(30, 30); g.lineTo(994, 994); g.moveTo(994, 30); g.lineTo(30, 994); g.stroke(); g.setLineDash([]); g.globalAlpha = 1;
    const 翻 = f => { g.save(); g.translate(0, 900); g.scale(1, -1); f(); g.restore(); }, i0 = this.判.i;
    if (this.模 === '示' || this.模 === '描' || this.露) 翻(() => this.路.forEach((p, i) => { g.fillStyle = this.模 === '示' && i < i0 ? '#fff3d6' : 'rgba(255,255,255,.17)'; if (this.模 === '示' || i >= i0) g.fill(p); }));
    if (this.底) 翻(() => { g.fillStyle = '#fff3d6'; this.底.forEach(p => g.fill(p)); });
    /* 雲環：每一筆的起點都有環，但不說先後，要自己選對 */
    if (this.環 && this.可寫) for (const i of this.環) if (i >= i0) { const [x, y] = this.d.m[i][0], r = 30 + Math.sin(t / 260 + i) * 4; g.strokeStyle = 'rgba(190,245,255,.95)'; g.lineWidth = 9; g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke(); g.strokeStyle = 'rgba(120,210,255,.4)'; g.lineWidth = 20; g.beginPath(); g.arc(x, y, r + 8, 0, 7); g.stroke(); }
    if (this.標準) { const a = 夾((t - this.標準) / 500, 0, 1); 翻(() => { g.globalAlpha = a * .5; g.strokeStyle = '#8ffff0'; g.lineWidth = 5; this.路.forEach(p => g.stroke(p)); g.globalAlpha = 1; }); }
    g.drawImage(this.墨布, 0, 0, N, N);
    const s = this.示; if (s && this.d.m[s.i]) { const K = 夾((t - s.起) / 1000 / s.秒, 0, 1), m = this.d.m[s.i], L = 長(m); 翻(() => { g.save(); g.clip(this.路[s.i]); g.translate(0, 900); g.scale(1, -1); g.strokeStyle = s.引 ? '#ffb13d' : this.色; g.lineWidth = 230; g.lineCap = 'butt'; g.setLineDash([L * K + 1, L * 3]); g.beginPath(); m.forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p)); g.stroke(); g.restore(); }); if (s.引 && K >= 1 && t - s.起 > s.秒 * 1000 + 900) s.起 = t; }
    /* 起筆亮點 */
    if (this.可寫 && !this.活 && i0 < this.d.m.length && (this.模 === '描' || s?.引)) { const [x, y] = this.d.m[i0][0], r = 24 + Math.sin(t / 180) * 7; g.fillStyle = 'rgba(255,200,80,.35)'; g.beginPath(); g.arc(x, y, r + 18, 0, 7); g.fill(); g.fillStyle = '#ffd24a'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.fillStyle = '#3a2208'; g.font = '700 34px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(i0 + 1, x, y + 2); }
    this.淡 = this.淡.filter(f => t - f.t < 500); for (const f of this.淡) { const a = 1 - (t - f.t) / 500; g.save(); if (!f.好) this.畫墨(g, 1, f.p.map(([x, y]) => [x + Math.sin(t / 20) * 8 * a, y]), '#ff5a5a', a); g.restore(); }
    if (this.活) this.畫墨(g, 1, this.活.p, this.色);
  }
}
