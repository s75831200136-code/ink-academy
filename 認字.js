/* 自由施法的認字：孩子在空白板寫一個字，認出是候選裡的哪個字。只認字形，不管筆順、筆的方向、筆數；認出後再交給 筆順.js 的 寫字判定。
   純運算，可用 node 測（工具/測認字.mjs）。座標用字框 0~1024、y 向下。
   做法：
   1. 正規：整個字移到重心、用離重心的均方根距離縮放（偏移、大小不管）。
   2. 粗篩：每個字做一張 8×8 格 × 4 個走向的「方向格」（筆往哪個走向、在哪一格；頭尾對調走向不變），和候選逐一比餘弦，留前幾名。
   3. 精比：候選範本做一張 32×32 × 4 走向的「距離場」（每一格離最近的同走向筆跡多遠），孩子的字也做一張。
      對孩子的字微調旋轉、大小、長寬、傾斜、位移，讓「孩子的每一點到範本」和「範本的每一點到孩子」的距離合起來最小。
      多一筆、少一筆只會讓一部分點對不上，距離有上限，不會整個崩掉。
   4. 筆數差一點點扣一點分（連筆、少筆常見，所以扣得輕）。
   範本來自 資料/認字索引.json（約 2,300 字，先 載索引()），沒有索引時用 字庫。方向格第一次用到時算，距離場進了精比才算，都存在 快取 裡。 */
import { 取字, 有字 } from './字.js?v=20270102171230';

const 快取 = new Map();
/* ── 索引：資料/認字索引.json（工具/建認字索引.mjs 產生）。每個座標 1 個字元，共 Q 級，範圍 [低, 高] ── */
const 碼表 = [...Array(92)].map((_, i) => String.fromCharCode(35 + i)).filter(c => c !== '\\').slice(0, 90), Q = 碼表.length, 低 = -100, 高 = 1060, 碼值 = Object.fromEntries(碼表.map((c, i) => [c, i]));
const 量 = v => 碼表[Math.max(0, Math.min(Q - 1, Math.round((v - 低) / (高 - 低) * (Q - 1))))], 還 = ch => 低 + 碼值[ch] / (Q - 1) * (高 - 低);
export const 編碼 = m => m.map(s => s.map(([x, y]) => 量(x) + 量(y)).join('')).join(' ');
export const 解碼 = t => t.split(' ').map(s => { const o = []; for (let i = 0; i + 1 < s.length; i += 2) o.push([還(s[i]), 還(s[i + 1])]); return o; });
let 索引 = null;
export const 設索引 = j => { 索引 = j?.字 || j || null; 快取.clear(); };
export const 索引字 = () => 索引 ? Object.keys(索引) : [];
export async function 載索引(網址 = './資料/認字索引.json') { if (!索引) { const r = await fetch(網址); if (!r.ok) throw new Error('認字索引 ' + r.status); const j = await r.json(); if (!(j?.字 && Object.keys(j.字).length > 100)) throw new Error('認字索引內容不對'); 設索引(j); } return 索引字(); }
const 方 = 4;                              /* 走向分 4 個：橫、右下斜、豎、左下斜（用兩倍角，頭尾對調一樣） */
const 粗格 = 8, 粗範 = 2.1;                 /* 方向格：[-2.1, 2.1] 切 8 格 */
const 細格 = 32, 細範 = 2.3, 細寬 = 2 * 細範 / 細格;
const 角重 = .09;                           /* 距離場裡走向不同的代價（平方距離單位） */
const 上限 = .55;                           /* 單點距離上限：多一筆、少一筆不會整個崩 */
export const 參數 = { 粗留: 24, 優先加: .03, 細留: 8, 筆扣: .018, 粗重: .12, 確分: .4, 確差: .05, 缺倍: 0 };

/* 沿著筆跡每隔 步 取一點，帶兩倍角走向 [x, y, cos2θ, sin2θ]。太短的筆（點一下）當成往右下的點 */
function 取樣(筆們, 步) {
  const o = [];
  for (const s of 筆們) {
    if (!s.length) continue;
    let L = 0; for (let i = 1; i < s.length; i++) L += Math.hypot(s[i][0] - s[i - 1][0], s[i][1] - s[i - 1][1]);
    if (L < 步) { const a = s[0], b = s[s.length - 1], dx = b[0] - a[0], dy = b[1] - a[1], m = dx * dx + dy * dy; o.push(m > 1e-9 ? [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (dx * dx - dy * dy) / m, 2 * dx * dy / m] : [a[0], a[1], 0, 1]); continue; }
    let 走 = 步 / 2;
    for (let i = 1; i < s.length; i++) {
      const a = s[i - 1], b = s[i], dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy); if (d < 1e-9) continue;
      const c2 = (dx * dx - dy * dy) / (d * d), s2 = 2 * dx * dy / (d * d);
      while (走 <= d) { const r = 走 / d; o.push([a[0] + dx * r, a[1] + dy * r, c2, s2]); 走 += 步; }
      走 -= d;
    }
  }
  return o;
}
/* 移到重心、縮到均方根半徑 1 */
function 正規(筆們) {
  const 筆 = 筆們.filter(s => s && s.length).map(s => s.map(p => [+p[0], +p[1]]));
  if (!筆.length) return null;
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const s of 筆) for (const [x, y] of s) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  const D = Math.max(x1 - x0, y1 - y0, 1), p = 取樣(筆, D / 80);
  let cx = 0, cy = 0; for (const q of p) { cx += q[0]; cy += q[1]; } cx /= p.length; cy /= p.length;
  let r = 0; for (const q of p) r += (q[0] - cx) ** 2 + (q[1] - cy) ** 2; r = Math.sqrt(r / p.length) || 1;
  return 筆.map(s => s.map(([x, y]) => [(x - cx) / r, (y - cy) / r]));
}
/* 方向格：位置雙線性分到格子、走向線性分到相鄰兩個走向，再模糊一下，長度 1 */
function 方向格(點) {
  const N = 粗格, f = new Float32Array(N * N * 方), w = 2 * 粗範 / N;
  for (const [x, y, c, s] of 點) {
    const gx = (x + 粗範) / w - .5, gy = (y + 粗範) / w - .5, i0 = Math.floor(gx), j0 = Math.floor(gy), fx = gx - i0, fy = gy - j0;
    let a = Math.atan2(s, c); if (a < 0) a += 2 * Math.PI; const fa = a / (2 * Math.PI) * 方, k0 = Math.floor(fa) % 方, k1 = (k0 + 1) % 方, ta = fa - Math.floor(fa);
    for (let dj = 0; dj < 2; dj++) { const j = j0 + dj; if (j < 0 || j >= N) continue; const wy = dj ? fy : 1 - fy;
      for (let di = 0; di < 2; di++) { const i = i0 + di; if (i < 0 || i >= N) continue; const ww = wy * (di ? fx : 1 - fx), b = (j * N + i) * 方; f[b + k0] += ww * (1 - ta); f[b + k1] += ww * ta; } }
  }
  const g = new Float32Array(f.length);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) for (let k = 0; k < 方; k++) {
    let v = f[(j * N + i) * 方 + k] * 4;
    if (i) v += f[(j * N + i - 1) * 方 + k]; if (i < N - 1) v += f[(j * N + i + 1) * 方 + k]; if (j) v += f[((j - 1) * N + i) * 方 + k]; if (j < N - 1) v += f[((j + 1) * N + i) * 方 + k];
    g[(j * N + i) * 方 + k] = v;
  }
  let n = 0; for (const v of g) n += v * v; n = Math.sqrt(n) || 1; for (let i = 0; i < g.length; i++) g[i] /= n;
  return g;
}
/* 距離場：每一格、每個走向，離最近一點的距離（走向不同要加代價）。超過 上限 的不用算，每點只更新附近的格子 */
const 半 = Math.ceil(上限 / 細寬) + 1;
function 距離場(點) {
  const N = 細格, d = new Float32Array(N * N * 方).fill(上限 * 上限), 角c = [], 角s = [];
  for (let k = 0; k < 方; k++) { const a = k * 2 * Math.PI / 方; 角c.push(Math.cos(a)); 角s.push(Math.sin(a)); }
  const 代 = new Float32Array(方);
  for (const [x, y, c, s] of 點) {
    for (let k = 0; k < 方; k++) 代[k] = 角重 * (1 - (c * 角c[k] + s * 角s[k]));
    const gi = Math.round((x + 細範) / 細寬 - .5), gj = Math.round((y + 細範) / 細寬 - .5);
    for (let j = Math.max(0, gj - 半); j <= Math.min(N - 1, gj + 半); j++) { const dy = -細範 + (j + .5) * 細寬 - y, dy2 = dy * dy;
      for (let i = Math.max(0, gi - 半); i <= Math.min(N - 1, gi + 半); i++) { const dx = -細範 + (i + .5) * 細寬 - x, e = dx * dx + dy2, b = (j * N + i) * 方;
        for (let k = 0; k < 方; k++) { const v = e + 代[k]; if (v < d[b + k]) d[b + k] = v; } } }
  }
  for (let i = 0; i < d.length; i++) d[i] = Math.sqrt(d[i]);
  return d;
}
/* 一邊的平均距離：點（平坦陣列 x, y, 方向x, 方向y）經過 [a b; c d] + [e f] 之後，到另一邊距離場的距離。
   位置雙線性；走向用兩倍角 (c, s) 分到相鄰兩個走向（權重 |c|、|s|）；跑出框外加上出框的距離 */
function 單邊(點, 場, a, b, c, d, e, f) {
  const N = 細格, n = 點.length, 起 = 細範 / 細寬 - .5, 倍 = 1 / 細寬, 列 = N * 方; let 總 = 0;
  for (let i = 0; i < n; i += 4) {
    const x = 點[i], y = 點[i + 1], ux = 點[i + 2], uy = 點[i + 3];
    let gx = (a * x + b * y + e) * 倍 + 起, gy = (c * x + d * y + f) * 倍 + 起, 外 = 0;
    if (gx < 0) { 外 -= gx; gx = 0; } else if (gx > N - 1) { 外 += gx - N + 1; gx = N - 1; }
    if (gy < 0) { 外 -= gy; gy = 0; } else if (gy > N - 1) { 外 += gy - N + 1; gy = N - 1; }
    let i0 = gx | 0, j0 = gy | 0; if (i0 > N - 2) i0 = N - 2; if (j0 > N - 2) j0 = N - 2;
    const fx = gx - i0, fy = gy - j0, vx = a * ux + b * uy, vy = c * ux + d * uy, C = vx * vx - vy * vy, S = 2 * vx * vy, wc = C < 0 ? -C : C, ws = S < 0 ? -S : S, W = wc + ws || 1, kc = C >= 0 ? 0 : 2, ks = S >= 0 ? 1 : 3;
    const b00 = j0 * 列 + i0 * 方, b10 = b00 + 方, b01 = b00 + 列, b11 = b01 + 方, gx1 = 1 - fx, gy1 = 1 - fy;
    const vc = (場[b00 + kc] * gx1 + 場[b10 + kc] * fx) * gy1 + (場[b01 + kc] * gx1 + 場[b11 + kc] * fx) * fy;
    const vs = (場[b00 + ks] * gx1 + 場[b10 + ks] * fx) * gy1 + (場[b01 + ks] * gx1 + 場[b11 + ks] * fx) * fy;
    const v = (vc * wc + vs * ws) / W + 外 * 細寬;
    總 += v < 上限 ? v : 上限;
  }
  return n ? 總 / (n / 4) : 0;
}
/* 參數 [旋轉, log 大小, log 長寬, 傾斜, x 移, y 移] → 矩陣 */
function 矩(q) {
  const [θ, 大, 寬, 斜, tx, ty] = q, k = Math.exp(大), ex = Math.exp(寬), ey = 1 / ex, C = Math.cos(θ), S = Math.sin(θ);
  /* M = k·R(θ)·[[ex, 斜],[0, ey]] */
  return [k * C * ex, k * (C * 斜 - S * ey), k * S * ex, k * (S * 斜 + C * ey), tx, ty];
}
const 反矩 = ([a, b, c, d, e, f]) => { const D = a * d - b * c || 1e-9, A = d / D, B = -b / D, C = -c / D, E = a / D; return [A, B, C, E, -(A * e + B * f), -(C * e + E * f)]; };
const 罰 = q => 1.2 * q[0] * q[0] + .8 * q[1] * q[1] + 3 * q[2] * q[2] + 1.5 * q[3] * q[3] + .15 * (q[4] * q[4] + q[5] * q[5]);
/* 座標下降找最好的微調。從 q0 開始，層＝步長減半幾次 */
function 對位比(我, 它, 層數 = 3, q0 = null) {
  const 它場 = 場(它), 估 = q => { const M = 矩(q), I = 反矩(M); return 單邊(我.扁, 它場, ...M) + 單邊(它.扁, 我.場, ...I) + 罰(q); };
  let q = q0 ? q0.slice() : [0, 0, 0, 0, 0, 0], 好 = 估(q); const 步 = [.08, .08, .07, .1, .12, .12].map(v => q0 ? v / 2 : v);
  for (let 層 = 0; 層 < 層數; 層++) {
    for (let 輪 = 0; 輪 < 2; 輪++) { let 動 = false;
      for (let k = 0; k < 6; k++) for (const sg of [1, -1]) { const t = q.slice(); t[k] += sg * 步[k]; const v = 估(t); if (v < 好) { 好 = v; q = t; 動 = true; break; } }
      if (!動) break; }
    for (let k = 0; k < 6; k++) 步[k] /= 2;
  }
  return { 距: 好, q };
}
/* [x, y, cos2θ, sin2θ] → 平坦陣列 [x, y, cosθ, sinθ] */
function 扁(點) { const o = new Float32Array(點.length * 4); 點.forEach(([x, y, c, s], i) => { const h = Math.atan2(s, c) / 2; o.set([x, y, Math.cos(h), Math.sin(h)], i * 4); }); return o; }
function 特徵(筆們, 要場 = true) {
  const 正 = 正規(筆們); if (!正) return null;
  const t = { 筆: 筆們.filter(s => s && s.length).length, 格: 方向格(取樣(正, .05)), 疏: 取樣(正, .14) }; t.扁 = 扁(t.疏);
  if (要場) t.場 = 距離場(t.疏);
  return t;
}
/* 範本：先查索引，沒有再用字庫／已載入的擴充字。方向格馬上算，距離場進了精比才算 */
function 範本(c) {
  let t = 快取.get(c);
  if (t === undefined) { const m = 索引?.[c] ? 解碼(索引[c]) : 有字(c) ? 取字(c).m : null; t = m ? 特徵(m, false) : null; 快取.set(c, t); }
  return t;
}
const 場 = t => t.場 ??= 距離場(t.疏);
/* 先把候選字的範本算好（進戰鬥前呼叫）。全部＝距離場也先算 */
export function 預備(候選, 全部 = false) { for (const c of 候選) { const t = 範本(c); if (t && 全部) 場(t); } }

/* 筆們：每筆 [[x,y]…]（1024 框、y 向下）；候選：字的陣列；選.優先：學過的字（陣列或 Set），分數接近時排前面。
   回傳由像到不像的 [{字, 分}]（只列進了精比的前幾名），另有 .確定（第一名夠像、又明顯贏過第二名）與 .第一 */
export function 認字(筆們, 候選, 選 = {}) {
  const P = { ...參數, ...選 }, 我 = 特徵(筆們 || []), 結果 = [], 優 = P.優先 ? new Set(P.優先) : null;
  結果.確定 = false; 結果.第一 = null;
  if (!我 || !候選?.length) return 結果;
  /* 粗篩：方向格餘弦，只留前 粗留 名（不整個排序） */
  const K = P.粗留, 留 = [];
  for (const c of 候選) { const t = 範本(c); if (!t) continue; let s = 0; const a = t.格, b = 我.格; for (let i = 0; i < a.length; i++) s += a[i] * b[i];
    if (留.length < K || s > 留[留.length - 1].餘) { let j = 留.length; if (j === K) { 留.pop(); j--; } while (j > 0 && 留[j - 1].餘 < s) j--; 留.splice(j, 0, { 字: c, 餘: s, t }); } }
  /* 精比：全部先粗對位（步長只走一層），前 細留 名再細對位 */
  const 成本 = (x, 距) => 距 + P.粗重 * (1 - x.餘) + P.筆扣 * Math.min(Math.abs(我.筆 - x.t.筆), 4) - (優 && 優.has(x.字) ? P.優先加 : 0);
  for (const x of 留) { const r = 對位比(我, x.t, 1); x.q = r.q; x.成本 = 成本(x, r.距); }
  留.sort((a, b) => a.成本 - b.成本);
  for (const x of 留.slice(0, P.細留)) x.成本 = 成本(x, 對位比(我, x.t, 3, x.q).距);
  留.sort((a, b) => a.成本 - b.成本);
  for (const x of 留) 結果.push({ 字: x.字, 分: +Math.max(0, Math.min(1, 1 - x.成本 * 1.6)).toFixed(3), 筆差: 我.筆 - x.t.筆 });
  const a = 結果[0], b = 結果[1];
  結果.第一 = a.字;
  /* 筆數和第一名對不上（少寫、連筆）最容易認錯：要贏得更明顯才算確定 */
  const 倍 = a.筆差 ? 1 + P.缺倍 * Math.min(2, Math.abs(a.筆差)) : 1;
  結果.確定 = a.分 >= P.確分 && (!b || a.分 - b.分 >= P.確差 * 倍);
  return 結果;
}
