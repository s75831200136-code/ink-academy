/* 筆順辨識：純運算，可用 node 測（工具/測筆順.mjs）。座標用字框 0~1024、y 向下。 */
export function 翻(m) {
  const 線 = m.map(s => s.map(([x, y]) => [x, 900 - y]));   /* 字庫的 y 向上，畫面 y 向下 */
  /* 補缺筆只會傳回一條中線，須在這裡記住它來自哪一種偏旁。 */
  if (示衣旁(線)) 分筆提示.set(線[1], 筆數提示(線));
  return 線;
}
const 距 = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
export const 長 = p => { let L = 0; for (let i = 1; i < p.length; i++) L += 距(p[i - 1], p[i]); return L; };
export function 等分(p, n = 20) {
  if (p.length < 2) return Array.from({ length: n }, () => [...p[0]]);
  const L = 長(p), o = [[...p[0]]]; let 走 = 0, k = 1;
  for (let i = 1; i < p.length; i++) {
    const d = 距(p[i - 1], p[i]); if (!d) continue;
    while (k < n - 1 && 走 + d >= L * k / (n - 1) - 1e-9) { const r = (L * k / (n - 1) - 走) / d; o.push([p[i - 1][0] + (p[i][0] - p[i - 1][0]) * r, p[i - 1][1] + (p[i][1] - p[i - 1][1]) * r]); k++; }
    走 += d;
  }
  while (o.length < n) o.push([...p[p.length - 1]]);
  return o;
}
const 均 = (a, b, dx = 0, dy = 0) => { let s = 0; for (let i = 0; i < a.length; i++) s += Math.hypot(a[i][0] - dx - b[i][0], a[i][1] - dy - b[i][1]); return s / a.length; };
/* a 的每一點離 b 這條線最近多遠（平均） */
const 貼 = (a, b) => a.reduce((s, p) => s + Math.min(...b.slice(1).map((q, i) => { const o = b[i], x = q[0] - o[0], y = q[1] - o[1], t = Math.max(0, Math.min(1, ((p[0] - o[0]) * x + (p[1] - o[1]) * y) / (x * x + y * y || 1))); return Math.hypot(p[0] - o[0] - t * x, p[1] - o[1] - t * y); })), 0) / a.length;
/* 走向相似度：1 完全同向、-1 完全相反 */
const 向 = (a, b) => { let s = 0, w = 0; for (let i = 1; i < a.length; i++) { const u = [a[i][0] - a[i - 1][0], a[i][1] - a[i - 1][1]], v = [b[i][0] - b[i - 1][0], b[i][1] - b[i - 1][1]], m = Math.hypot(...u) * Math.hypot(...v); if (m > 1e-6) { s += (u[0] * v[0] + u[1] * v[1]) / m; w++; } } return w ? s / w : 0; };

/* 筆畫走向名稱，給解說用 */
/* 沒把握的就回傳空字串，寧可不說也不教錯 */
export function 筆名(m) {
  if (m.名 !== undefined) return m.名; const L = 長(m); if (L < 230) return ''; const a = m[0], b = m[m.length - 1], dx = b[0] - a[0], dy = b[1] - a[1], C = 距(a, b), 度 = Math.atan2(dy, dx) * 57.3; if (C / L < .93) return '';   /* 有轉折、有鉤的都不說 */
  if (度 > -10 && 度 < 14 && C / L > .965) return '橫'; if (Math.abs(度 - 90) < 9 && C / L > .965) return '豎'; if (L > 300 && 度 > 104 && 度 < 155) return '撇'; if (L > 420 && 度 > 28 && 度 < 62) return '捺'; return '';
}
/* 教育部通則 25。寫字板只傳中線，按標準字形的點、橫撇、豎辨認左偏旁。
   全庫測試逐字比對名單，避免把「又、子」等別的橫撇也拆開。 */
export function 示衣旁(m) {
  if (m.length < 4) return false;
  const [點, 折, 豎] = m, [x, y] = 點[0], [a, b] = 折[0], [u, v] = 豎[0];
  return x < 430 && y < 220 && 點.at(-1)[0] > x + 25 && 點.at(-1)[1] > y + 40 &&
    折.at(-1)[0] < 220 && 折.at(-1)[1] > b + 100 && 折.some(p => p[0] > a + 110) &&
    u < 400 && v > 440 && 豎.at(-1)[1] > Math.max(750, v + 160);
}
export const 筆數提示 = m => 示衣旁(m) ? `橫撇可分兩筆，辭典算 ${m.length + 1} 畫` : '';
const 分筆提示 = new WeakMap();
export const 帶名 = (m, 前 = '', 後 = '') => { const n = 筆名(m), 提醒 = 分筆提示.get(m); return (n ? `${前}「${n}」${後}` : '') + (提醒 ? `（${提醒}）` : ''); };
/* 把一筆拆成幾段方向（橫、豎、鉤…）：先簡化折線，轉角小於 46 度的併成一段，圓角中間的短過渡段丟掉。回傳 [[方向x, 方向y, 長], …] */
function 簡(p, e) { if (p.length < 3) return p; const [a, b] = [p[0], p[p.length - 1]], c = 距(a, b) || 1; let 大 = 0, k = 0; for (let i = 1; i < p.length - 1; i++) { const d = 距(a, b) < 1 ? 距(p[i], a) : Math.abs((b[0] - a[0]) * (p[i][1] - a[1]) - (b[1] - a[1]) * (p[i][0] - a[0])) / c; if (d > 大) { 大 = d; k = i; } } return 大 <= e ? [a, b] : [...簡(p.slice(0, k + 1), e).slice(0, -1), ...簡(p.slice(k), e)]; }
const 夾角 = (a, b) => { let d = Math.atan2(b[1], b[0]) - Math.atan2(a[1], a[0]); while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return d * 57.3; };
export function 分段(m) {
  const L = 長(m); if (L < 120) return []; const q = 簡(m, Math.min(16, L * .045)); let v = q.slice(1).map((p, i) => [p[0] - q[i][0], p[1] - q[i][1]]).filter(x => Math.hypot(...x) > 6);
  for (let 動 = true; 動;) { 動 = false; for (let i = 1; i < v.length; i++) if (Math.abs(夾角(v[i - 1], v[i])) < 46) { const 前 = v[i - 2], 後 = v[i + 1], 短 = Math.hypot(...v[i - 1]) < Math.hypot(...v[i]) ? i - 1 : i, 小 = Math.hypot(...v[短]); /* 圓角：短的那一小段夾在兩段中間 */ if (短 > 0 && 短 < v.length - 1 && 小 < L * .22 && Math.sign(夾角(v[短 - 1], v[短])) === Math.sign(夾角(v[短], v[短 + 1]))) v.splice(短, 1); else v.splice(i - 1, 2, [v[i - 1][0] + v[i][0], v[i - 1][1] + v[i][1]]); 動 = true; break; } }
  return v.length < 2 ? [] : v.map(([x, y]) => { const l = Math.hypot(x, y); return [+(x / l).toFixed(2), +(y / l).toFixed(2), Math.round(l)]; });
}
/* 孩子這一筆有沒有依序走完每一段：每段方向要對、長度至少標準的三成。段和段之間怎麼轉（圓的、尖的）不管。段＝[[方向x, 方向y, 長], …]，回傳第幾段沒走到，全到＝-1 */
export function 缺段(點, 段, 比 = .3) {
  if (!段?.length) return -1; const n = 56, u = 等分(點, n); let 起 = 0;
  for (let k = 0; k < 段.length; k++) {
    const [hx, hy, l] = 段[k], 轉 = Math.min(k ? Math.abs(夾角(段[k - 1], 段[k])) : 180, k + 1 < 段.length ? Math.abs(夾角(段[k], 段[k + 1])) : 180), 末 = k === 段.length - 1 && k > 0, 餘 = Math.cos(Math.min(末 ? 45 : 40, Math.max(轉 / 2 - (末 ? 0 : 3), 末 ? 34 : 0)) / 57.3), 要 = Math.max(Math.min(14, l * .6), l * (末 ? 比 + .06 : 比)); let 到 = -1;
    /* 最後一段要真的走到收筆（收筆抖一下沒關係） */ for (let b = 末 ? Math.max(起 + 1, n - 5) : 起 + 1; b < n && 到 < 0; b++) for (let a = b - 1; a >= 起; a--) { const x = u[b][0] - u[a][0], y = u[b][1] - u[a][1], p = x * hx + y * hy; if (p >= 要 && p >= Math.hypot(x, y) * 餘) { 到 = b; break; } }
    if (到 < 0) return k;
    /* 收筆是往上（或往下）的鉤：從轉彎的地方算起，真的要往那邊走，平平拉過去不算 */
    if (末 && Math.abs(hy) > .35) { const s = Math.sign(hy), 尾 = u.slice(起), 極 = Math.max(...尾.map(p => -s * p[1])); if (s * u[n - 1][1] + 極 < Math.max(8, Math.abs(hy) * l * .2)) return k; }
    /* 左右也要對：往左收的鉤不能收到右邊去 */
    if (末 && hy < .35 && Math.abs(hx) > .35) { const s = Math.sign(hx); /* 轉彎的地方＝沿著鉤的方向最後面的那一點 */ let j = 起; if (hy < -.35) { /* 往上的鉤：從最低的地方往後，找離鉤的方向最遠的一點（豎鉤就是最低點，心的臥鉤是最右邊） */ for (let q = 起; q < n; q++) if (u[q][1] >= u[j][1] - 1) j = q; for (let q = j; q < n; q++) if (-s * u[q][0] > -s * u[j][0]) j = q; } else for (let q = 起; q < n; q++) if (u[q][0] * hx + u[q][1] * hy < u[j][0] * hx + u[j][1] * hy) j = q; if (s * (u[n - 1][0] - u[j][0]) < Math.max(6, Math.abs(hx) * l * .25)) return k; }
    起 = 到;
  }
  return -1;
}
/* 真正的「點」：短、而且是斜的。短橫、短豎不算，要真的拖過去 */
export const 是點 = (m, 下) => { /* 口字框左邊的短豎不是點 */ if (下 && 距(m[0], 下[0]) < 70 && 長(下) > 長(m)) return false; const a = m[0], b = m[m.length - 1], 度 = Math.abs(Math.atan2(b[1] - a[1], b[0] - a[0]) * 57.3); return 長(m) < 190 && ((度 > 24 && 度 < 76) || (度 > 104 && 度 < 158)); };
/* 點一下就算的點：往右下的點；往左下的只收很短的（雨、金裡的小點），長一點的是撇，要拖 */
export const 可點 = (m, 下) => 是點(m, 下) && (m[m.length - 1][0] >= m[0][0] || 長(m) < 125);
const 中 = p => p.reduce((a, q) => [a[0] + q[0] / p.length, a[1] + q[1] / p.length], [0, 0]);
export class 寫字判定 {
  /* 中線：翻成 y 向下的每筆中線。寬鬆：描寫 1、默寫 1.2 */
  constructor(中線, { 寬鬆 = 1, 折 = {} } = {}) {
    this.m = 中線; this.折 = 折; this.r = 中線.map(s => 等分(s)); this.寬 = 寬鬆; this.疑 = []; this.i = 0; this.寫 = []; this.錯 = { 順序: 0, 方向: 0, 形狀: 0, 連筆: 0, 轉折: 0 }; this.本筆錯 = 0; this.提示 = 0; this.偏 = [0, 0]; this.錯處 = '';
    this.拆位 = 中線.length === 1 ? 0 : 1;
    this.筆數 = this.拆位 ? 筆數提示(中線) : 分筆提示.get(中線[0]) || '';
  }
  get 完成() { return this.i >= this.m.length; }
  get 總錯() { return Object.values(this.錯).reduce((a, b) => a + b, 0); }
  比(u, j, 反 = false) {
    const r = 反 ? [...this.r[j]].reverse() : this.r[j], [dx, dy] = this.偏, L = 長(this.m[j]), l = 長(u), d = 均(u, r, dx, dy), 短 = L < 190;
    const 限 = (短 ? 150 : 135 + Math.min(L, 900) * .06) * this.寬 * (this.i ? 1 : 1.12), 比例 = l / L, 走 = 向(u, r);
    const 長度可 = 短 ? l < L * 3.2 + 60 && (l > L * .4 || (是點(this.m[j], this.m[j + 1]) && (this.能點(j) || l > L * .3))) : 比例 > .42 && l < L * 1.9 + Math.max(0, 420 - L) * .5;
    /* 起點、終點要對得上；頭尾對調比較像就是反著寫 */
    const e = r[r.length - 1], ue = u[u.length - 1], 差 = (p, q) => Math.hypot(p[0] - dx - q[0], p[1] - dy - q[1]), 正 = 差(u[0], r[0]) + 差(ue, e) <= 差(u[0], e) + 差(ue, r[0]);
    /* 短而直的筆：頭到尾的方向也要對（短橫不能畫成往上的直線）；點可以寬一點 */
    let 朝 = true; if (短 && l > 30 && !是點(this.m[j], this.m[j + 1])) { const c = [e[0] - r[0][0], e[1] - r[0][1]], w = [ue[0] - u[0][0], ue[1] - u[0][1]], m = Math.hypot(...c) * Math.hypot(...w); if (m > 1 && Math.hypot(...c) > L * .85) 朝 = (c[0] * w[0] + c[1] * w[1]) / m > (Math.abs(c[1]) < Math.abs(c[0]) * .4 ? .66 : .5); }   /* 短橫要真的往右拖 */
    if (L < 230 && this.點反向(u, r)) 朝 = false;   /* 短撇略長一點（燈 8）也要查左右 */
    return { d, 限, 走, 可: d < 限 && 長度可 && 正 && 朝 && 走 > (短 ? .1 : .45) };
  }
  /* 點可以只點一下；拖出去了，左右就不能相反（往左下的短撇不能拖到右下去） */
  點反向(u, r) { const a = r.at(-1)[0] - r[0][0], b = r.at(-1)[1] - r[0][1], x = u.at(-1)[0] - u[0][0], y = u.at(-1)[1] - u[0][1], l = Math.hypot(x, y); const 反 = Math.abs(a) > Math.hypot(a, b) * .25 && a * x < 0; /* 拖得夠長、左右明顯相反：不管有多直都算反（飛 2、柱 5） */ return 反 && ((l > 30 && Math.abs(x) > l * .4 && a * x + b * y < .6 * l * Math.hypot(a, b)) || (l > 60 && Math.abs(x) > l * .2 && a * x + b * y < .77 * l * Math.hypot(a, b))); }
  /* 只在示、衣旁第二筆暫收一橫。不推進 i，重寫清空「寫」也就清掉暫存。
     撇須從橫尾附近往左下，合起來仍要通過原有的形狀、轉折、順序檢查。 */
  交(點) {
    if (!this.i && !this.寫.length) this.分寫 = false;
    const i = this.拆位;
    if (this.i !== i || !this.筆數) return this.驗筆(點);
    const 橫 = this.寫[i], 首 = 點[0], 尾 = 點.at(-1), dx = 尾[0] - 首[0], dy = 尾[1] - 首[1];
    const 折 = this.m[i].reduce((a, b) => a[0] > b[0] ? a : b), 寬 = 折[0] - this.m[i][0][0];
    if (!橫) {
      if (dx > 寬 * .45 && dx < 寬 * 1.65 && dy > -dx * .86 && dy < dx * .3 && 長(點) < dx * 1.65 &&
          距(this.校(首), this.m[i][0]) < 135 * this.寬 && 距(this.校(尾), 折) < 140 * this.寬) {
        this.寫.push(點);
        return { 好: true, 第: i, 待撇: true };
      }
      return this.驗筆(點);
    }
    this.寫.pop();
    if (dx < -寬 * .35 && dy > 110 && 距(橫.at(-1), 首) < Math.min(85, 寬 * .34)) {
      const r = this.驗筆([...橫, ...點]);
      if (r.好 && !r.退) { this.分寫 = true; return r; }
      return { ...r, 退: true };
    }
    this.錯.轉折++; this.本筆錯++;
    this.錯處 ||= '橫寫完，從橫的右端向左下撇';
    return { 好: false, 退: true, 第: i, 因: '轉折' };
  }
  /* 交一筆。回傳 {好, 因, 寫成第幾筆} */
  驗筆(點) {
    if (this.完成) return { 好: false, 因: '完成' };
    const n = this.m.length, i = this.i;
    if (點.length < 2 || 長(點) < (this.能點(i) ? 28 : 14)) { if (!this.能點(i)) return { 好: false, 因: '太短', 不計: true }; return this.點一下(點[0]); }
    const 原 = 點; 點 = 點.map(p => this.校(p)); const u = 等分(點), A = this.比(u, i); let 好 = A.可, 像 = -1;
    /* 有沒有更像後面的某一筆（順序寫錯） */
    let 最 = A.可 ? A.d : Infinity;
    for (let j = i + 1; j < n; j++) { const B = this.比(u, j); if (B.可 && B.d < 最 * (A.可 ? .55 : 1) && (!A.可 || A.d > 70)) { 最 = B.d; 像 = j; } }
    /* 前後兩筆靠得很近（影、贏、鼻、幫、響）：明顯貼著下一筆，也是順序錯 */
    if (A.可 && 像 < 0 && i + 1 < n && 均(this.r[i], this.r[i + 1]) > 45) { const B = this.比(u, i + 1); if (B.可 && A.d > 42 && B.d < A.d * .2) 像 = i + 1; }
    /* 上下緊鄰的平行兩筆（響 6、7）：只看一筆分不出是寫低了還是寫反了，先收下，等下一筆寫完再比上下 */
    if (A.可 && 像 === i + 1 && this.緊鄰(i)) 像 = -1;
    /* 前後兩筆是同方向的短撇或短點（燈 7、8）：看一筆分不出位置偏了還是順序反了，先收，等下一筆比相對位置 */
    if (A.可 && 像 === i + 1 && this.同短(i)) { this.疑.push([i, 像]); 像 = -1; }
    /* 這一筆本來就是斜斜的短點，寫的方向也一樣：不能因為離後面的橫比較近，就說成先寫了橫（柱 5） */
    if (像 >= 0 && i && 長(this.m[i]) < 190 && 是點(this.m[i], this.m[i + 1]) && 長(點) < 260) { const 角 = s => { const v = [s.at(-1)[0] - s[0][0], s.at(-1)[1] - s[0][1]], l = Math.hypot(...v) || 1; return [v[0] / l, v[1] / l]; }, 餘 = (a, b) => a[0] * b[0] + a[1] * b[1], w = 角(u); if (餘(w, 角(this.r[i])) > .85 && 餘(w, 角(this.r[像])) < .8 && A.d < A.限 * 1.35 && this.同形(u, i) < 50) { 像 = -1; 好 = true; } }
    /* 第一筆：還不知道孩子把字寫在哪裡，整個字偏一點就會靠近另一筆。形狀對就先收下，等那一筆寫完再比位置 */
    if (!i) { const 形 = this.同形(u, 0), L = 長(this.m[0]), l = 長(u), e = this.r[0].at(-1), b = this.r[0][0], w = [u.at(-1)[0] - u[0][0], u.at(-1)[1] - u[0][1]], v = [e[0] - b[0], e[1] - b[1]], 同向 = (v[0] * w[0] + v[1] * w[1]) / (Math.hypot(...v) * Math.hypot(...w) || 1) > .72;
      if (A.d < 230 && 形 < Math.min(60, 20 + L * .3) && 同向 && l > L * .45 && l < L * 2.2 + 60 && (像 < 0 || 形 <= this.同形(u, 像) + 30)) { 好 = true; if (像 >= 0) this.疑.push([0, 像]); 像 = -1; } }
    if (像 >= 0) 好 = false;
    /* 兩筆連著寫：比起單獨這一筆，更像「這一筆＋下一筆」 */
    let 連 = false; if (i + 1 < n && this.寫兩筆(u, i) && (!好 || (this.連度(u, i) < A.d * .8 && this.連形(u, i) < this.同形(u, i) * .8))) { 好 = false; 連 = true; }
    /* 在已經寫過的那一筆上面又描一次，不能算下一筆 */
    let 重 = false; if (好 && 長(this.m[i]) > 40) for (let j = Math.max(0, i - 4); j < i; j++) { const 隔 = 均(this.r[j], this.r[i]); const 離 = 貼(this.r[i], this.r[j]); if ((隔 > 30 && 均(等分(原), 等分(this.寫[j])) < 隔 * .3) || (離 > 24 && 貼(等分(原), 等分(this.寫[j])) < Math.min(14, 離 * .18))) { 好 = false; 重 = true; } }
    let 沒轉 = false; if (好 && (缺段(點, this.折[i]) >= 0 || this.反鉤(點, i))) { 好 = false; 沒轉 = true; }
    /* 前一筆其實寫在這一筆的位置上：退回前一筆，從那裡重寫，不要讓孩子卡在補不回來的地方，也不能拿同一筆抵兩筆 */
    const 倒點 = !好 && 長(this.m[i]) < 190 && 是點(this.m[i], this.m[i + 1]) && A.d < A.限 && this.點反向(u, this.r[i]);
    if (!好 && i && !沒轉) { const 退 = this.退筆(原, 重); if (退) return 退; }
    if (好) {
      const 比例 = 長(點) / (長(this.m[i]) || 1); if (長(this.m[i]) > 150 ? 比例 < .68 || 比例 > 1.5 : 長(this.m[i]) > 80 && !是點(this.m[i], this.m[i + 1]) && 比例 < .6) this.粗 = true; if (this.多鉤(點, i)) this.粗 = true;   /* 寫得太短或太長，不給完美 */
      /* 平行又靠近的兩筆，位置整個顛倒＝順序反了（先寫了下面那一筆） */
      const 心 = p => p.reduce((a, q) => [a[0] + q[0] / p.length, a[1] + q[1] / p.length], [0, 0]), 我 = 心(等分(原)); for (let j = Math.max(0, i - 2); j < i; j++) { const a = 心(this.r[i]), b = 心(this.r[j]), v = [a[0] - b[0], a[1] - b[1]], 隔 = Math.hypot(...v); if (隔 < 40 || 隔 > 170 || Math.abs(均(this.r[i], this.r[j]) - 隔) > 隔 * .25) continue; const c = 心(等分(this.寫[j])), w = [我[0] - c[0], 我[1] - c[1]]; if (v[0] * w[0] + v[1] * w[1] < -隔 * 12) { this.錯.順序++; this.錯處 = `第 ${j + 1} 筆和第 ${i + 1} 筆順序反了`; break; } }
      this.驗疑(i, 我);
      this.寫.push(原); this.i++; this.本筆錯 = 0;
      this.對位();
      return { 好: true, d: A.d, 第: i };
    }
    let 因 = '形狀';
    const 反 = this.比(u, i, true);
    if (連) 因 = '連筆'; else if (沒轉) 因 = '轉折'; else if (重) 因 = '形狀';
    else if ((反.可 || 倒點) && (像 < 0 || 反.d <= 最)) 因 = '方向';
    else if (像 >= 0) 因 = '順序';
    else if (i + 1 < n && this.兩筆(u, i)) 因 = '連筆';
    this.本筆錯++; this.錯[因]++; const 亂畫 = 因 === '形狀' && A.d > A.限 * 1.5;
    if (!this.錯處 || 因 === '順序') this.錯處 = 因 === '順序' ? `第 ${i + 1} 筆寫成第 ${像 + 1} 筆` : 因 === '方向' ? `第 ${i + 1} 筆方向反了` : 因 === '連筆' ? `第 ${i + 1}、${i + 2} 筆連在一起` : 因 === '轉折' ? `第 ${i + 1} 筆少了轉彎或鉤` : this.本筆錯 > 1 ? `第 ${i + 1} 筆${帶名(this.m[i])}位置不對` : '';
    return { 好: false, 因, 像, 第: i, 亂畫, 重 };
  }
  /* 整個字寫得偏、斜、大、小都沒關係：用已經寫好的筆估計，再把下一筆換算回標準位置。筆數少時估得保守 */
  對位() {
    const a = this.寫.map(w => 等分(w)).flat(), b = this.r.slice(0, this.寫.length).flat(), N = a.length, k = this.寫.length, m = p => [p.reduce((s, q) => s + q[0], 0) / N, p.reduce((s, q) => s + q[1], 0) / N], ca = m(a), cb = m(b), λ = N * 150 * 150; let A = λ, B = 0, D = λ;
    for (let i = 0; i < N; i++) { const x = a[i][0] - ca[0], y = a[i][1] - ca[1], u = b[i][0] - cb[0], v = b[i][1] - cb[1]; A += x * u + y * v; B += x * v - y * u; D += x * x + y * y; }
    const 夾 = (v, n) => Math.max(-n, Math.min(n, v)), θ = 夾(Math.atan2(B, A), .16), s = Math.max(.75, Math.min(1.35, Math.hypot(A, B) / D)), 移 = [夾((cb[0] - ca[0]) * k / (k + 1), 130), 夾((cb[1] - ca[1]) * k / (k + 1), 130)]; this.變 = { ca, c: Math.cos(θ) * s, n: Math.sin(θ) * s, 移 };
  }
  校([x, y]) { const t = this.變; if (!t) return [x, y]; const u = x - t.ca[0], v = y - t.ca[1]; return [t.ca[0] + t.移[0] + u * t.c - v * t.n, t.ca[1] + t.移[1] + u * t.n + v * t.c]; }
  能點(i) { return 可點(this.m[i], this.m[i + 1]) && !((this.折[i] || []).length > 1); }   /* 有轉彎的短筆（熱 5）不是點，要拖 */
  /* 前一筆占了這一筆的位置 → 收回前一筆。重＝這一筆又描在前一筆上；不是重描就要真的像前一筆（兩筆寫反了） */
  退筆(原, 重) {
    const k = this.i - 1, 前 = this.寫[k], 隔 = 均(this.r[k], this.r[k + 1]); if (隔 < 40) return null;
    const 存 = this.變; this.寫.pop(); this.變 = null; if (this.寫.length) this.對位(); const W = 等分(前.map(p => this.校(p))), 占 = 均(W, this.r[k + 1]) < 均(W, this.r[k]); let 收 = 占 && 重;
    if (占 && !重) { const u = 等分(原.map(p => this.校(p))); 收 = 均(u, this.r[k]) < 均(u, this.r[k + 1]) && this.比(u, k).可 && this.比(W, k + 1).可 && this.同形(W, k + 1) < 60; }
    if (!收) { this.寫.push(前); this.變 = 存; return null; }
    this.i = k; this.粗 = true; this.疑 = this.疑.filter(([a]) => a !== k); this.本筆錯 = 0;
    /* 靠很近又長得一樣的兩筆，分不出是寫低了還是寫反了，不計錯；離得遠的就是先寫了下一筆 */
    if (重 && 隔 < 75 && 均(this.r[k].map(p => [p[0] - 中(this.r[k])[0], p[1] - 中(this.r[k])[1]]), this.r[k + 1].map(p => [p[0] - 中(this.r[k + 1])[0], p[1] - 中(this.r[k + 1])[1]])) < 30) return { 好: false, 因: '疊', 不計: true, 退: true, 第: k };
    this.錯.順序++; this.錯處 = `第 ${k + 1} 筆寫成第 ${k + 2} 筆`; if (重) return { 好: false, 因: '順序', 像: k + 1, 退: true, 第: k };
    return { ...this.交(原), 退: true };
  }
  /* 先收下、等這一筆寫完再比的兩筆：相對位置顛倒＝順序反了 */
  驗疑(i, 我) { for (const [a, b] of this.疑) if (b === i) { const A0 = 中(this.r[a]), B0 = 中(this.r[b]), A1 = 中(等分(this.寫[a])), v = [B0[0] - A0[0], B0[1] - A0[1]], w = [我[0] - A1[0], 我[1] - A1[1]]; if (v[0] * w[0] + v[1] * w[1] < 0) { this.錯.順序++; this.錯處 = `第 ${a + 1} 筆和第 ${b + 1} 筆順序反了`; } } }
  /* 點按只有位置、沒有方向：落點離這一點夠近就收，明顯點在後面另一個點上才算順序錯 */
  點一下(p) {
    const i = this.i, q = this.校(p), 離 = j => 貼([q], this.r[j]), d = 離(i); let 像 = -1; for (let j = i + 1; j < this.m.length; j++) if (this.能點(j) && d > 55 && 離(j) < d * .4) 像 = j;
    if (像 >= 0 || d > (i ? 110 : 165) * this.寬) { const 因 = 像 >= 0 ? '順序' : '形狀'; this.本筆錯++; this.錯[因]++; if (像 >= 0) this.錯處 = `第 ${i + 1} 筆寫成第 ${像 + 1} 筆`; return { 好: false, 因, 像, 第: i }; }
    /* 兩點點在同一個地方：只算一點 */
    for (let j = Math.max(0, i - 4); j < i; j++) { const D = 距(中(this.r[i]), 中(this.r[j])); if (D > 40 && 距(p, 中(等分(this.寫[j]))) < Math.min(35, D * .3)) { const 退 = j === i - 1 && this.退筆([p, p], true); if (退) return 退; this.粗 = true; return { 好: false, 因: '形狀', 重: true, 不計: true, 第: i }; } }
    this.驗疑(i, p);
    const r = this.r[i], c = r.reduce((s, x) => [s[0] + x[0] / r.length, s[1] + x[1] / r.length], [0, 0]); this.寫.push(r.map(x => [x[0] - c[0] + p[0], x[1] - c[1] + p[1]])); this.i++; this.本筆錯 = 0; this.對位(); return { 好: true, d, 第: i };
  }
  /* 把中心對齊以後，形狀差多少 */
  同形(u, j) { const r = this.r[j], f = k => r.reduce((s, p, q) => s + p[k] - u[q][k], 0) / r.length; return 均(u, r, -f(0), -f(1)); }
  /* 該往左上收的鉤，收到右上去了（鉤可寫可不寫的筆也一樣：寫了就要對） */
  反鉤(點, i) { const 段 = 分段(this.m[i]), a = 段.at(-1); if (!a || a[0] > -.35 || a[1] > -.2) return false; const u = 等分(點, 40); if (段.at(-2)?.[0] > .5) { /* 臥鉤收到左下去了 */ let k = 20; for (let q = 20; q < 40; q++) if (u[q][0] > u[k][0]) k = q; if (u[k][0] - u[39][0] > 35 && u[39][1] - u[k][1] > 30) return true; } let j = 20; for (let q = 20; q < 40; q++) if (u[q][1] >= u[j][1] - 1) j = q; const e = u[39], 上 = u[j][1] - e[1]; for (let q = j; q < 40; q++) if (u[q][0] > u[j][0]) j = q; return 上 > 22 && u[j][0] - e[0] < 上 * .1; }
  /* 這一筆本來沒有往上收的鉤，卻寫了大鉤 */
  多鉤(點, i) { const a = 分段(this.m[i]).at(-1), b = 分段(點).at(-1); return !!b && b[1] < -.4 && b[2] > 45 && !(a && a[1] < -.2) && !(this.m[i].at(-1)[1] < this.m[i][0][1]); }
  緊鄰(i) { const a = this.r[i], b = this.r[i + 1], v = [b.reduce((s, p, k) => s + p[0] - a[k][0], 0) / a.length, b.reduce((s, p, k) => s + p[1] - a[k][1], 0) / a.length], 隔 = Math.hypot(...v); return 隔 >= 40 && 隔 < 75 && Math.abs(均(a, b) - 隔) <= 隔 * .25; }
  同短(i) { const a = this.m[i], b = this.m[i + 1], v = s => [s.at(-1)[0] - s[0][0], s.at(-1)[1] - s[0][1]], p = v(a), q = v(b), 隔 = 距(中(this.r[i]), 中(this.r[i + 1])); return 長(a) < 230 && 長(b) < 230 && 隔 >= 40 && 隔 < 170 && (p[0] * q[0] + p[1] * q[1]) > .85 * Math.hypot(...p) * Math.hypot(...q); }
  連度(u, i) { return 均(u, 等分([...this.m[i], ...this.m[i + 1]]), ...this.偏); }
  /* 整個字偏掉時，只比形狀：接起來的兩筆要真的比單獨一筆更像 */
  連形(u, i) { const r = 等分([...this.m[i], ...this.m[i + 1]]), a = 中(r), b = 中(u); return 均(u, r, b[0] - a[0], b[1] - a[1]); }
  /* 真的走了兩筆：頭靠近這一筆的頭、尾靠近下一筆的尾，長度也夠，而且像兩筆接起來 */
  寫兩筆(u, i) { const [dx, dy] = this.偏, p = this.m[i], q = this.m[i + 1], e = u[u.length - 1], d = (a, b) => Math.hypot(a[0] - dx - b[0], a[1] - dy - b[1]), 接 = 距(p[p.length - 1], q[0]), l = 長(u), P = 長(p), Q = 長(q); return d(u[0], p[0]) < 150 && d(u[0], p[0]) <= d(u[0], q[0]) + 20 && d(e, q[q.length - 1]) < 150 && d(e, q[q.length - 1]) < d(e, p[p.length - 1]) && l > P + (接 + Q) * .55 && l > Q + (接 + P) * .5 && this.連度(u, i) < 105 * this.寬 && this.尾像(u, q); }
  /* 最後那一段真的照著下一筆的方向走（飯 7 的提往右上，飯 8 的點往右下，不是連筆） */
  尾像(u, q) { const L = 長(q) * .7, 尾 = a => { const v = 等分(a, 60), e = v[59], s = 長(v) / 59 || 1, b = v[Math.max(0, 59 - Math.max(1, Math.round(L / s)))]; return [e[0] - b[0], e[1] - b[1]]; }, a = 尾(u), b = 尾(q); return a[0] * b[0] + a[1] * b[1] > .35 * Math.hypot(...a) * Math.hypot(...b); }
  兩筆(u, i) { const r = 等分([...this.m[i], ...this.m[i + 1]]), p = this.m[i], q = this.m[i + 1], L = 長(p) + 長(q) + Math.hypot(q[0][0] - p[p.length - 1][0], q[0][1] - p[p.length - 1][1]); return 均(u, r, ...this.偏) < 170 * this.寬 && 長(u) > L * .6 && 長(u) < L * 1.5; }
  /* 工整分數 0~100：先消掉整體位移和大小，再看每筆差多少 */
  工整() {
    if (!this.寫.length) return 0;
    const U = this.寫.map(w => 等分(w)), R = this.r.slice(0, U.length), a = U.flat(), b = R.flat(), N = a.length, m = p => [p.reduce((s, q) => s + q[0], 0) / N, p.reduce((s, q) => s + q[1], 0) / N];
    const ca = m(a), cb = m(b); let sab = 0, saa = 0; for (let i = 0; i < N; i++) { const x = a[i][0] - ca[0], y = a[i][1] - ca[1]; sab += x * (b[i][0] - cb[0]) + y * (b[i][1] - cb[1]); saa += x * x + y * y; }
    const s = Math.max(.6, Math.min(1.7, saa ? sab / saa : 1)); let e = 0; for (let i = 0; i < N; i++) e += Math.hypot((a[i][0] - ca[0]) * s - (b[i][0] - cb[0]), (a[i][1] - ca[1]) * s - (b[i][1] - cb[1])); e /= N;
    return Math.round(Math.max(0, Math.min(100, 100 - (e - 8) * 1.5)));
  }
  /* 結果。對：沒有順序、方向、連筆、轉折錯誤，沒用提示，位置失誤最多 1 次 */
  結果() {
    const 工 = this.工整(), 對 = this.完成 && !this.錯.順序 && !this.錯.方向 && !this.錯.連筆 && !this.錯.轉折 && !this.提示 && this.總錯 <= 1;
    const 錯處 = this.錯處 || (this.提示 ? '用了提示' : '');
    return { 對, 工整: 工, 級: !對 ? 0 : 工 >= 78 && !this.總錯 && !this.粗 ? 3 : 工 >= 58 ? 2 : 1, 錯: { ...this.錯 }, 提示: this.提示, 錯處: !對 && this.筆數 ? [錯處, this.筆數].filter(Boolean).join('。') : 錯處, 筆數提示: this.筆數, 分寫: !!this.分寫 };
  }
}
