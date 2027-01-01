/* 各章的新玩法。c＝遊戲.js 給的工具：{S, 資, 話, 考寫, 考選, 鎖, 選字, 記, 停, 音, 畫, 字幕, 自動, 人, 開板, 關板, 等補, 大招詞, 施, 近, 說明} */
import { 洗牌 } from './複習.js?v=20270101232555';
import { 取字, 字圖, 注音 } from './字.js?v=20270101232555';
import { 出題, 填 } from './題目.js?v=20270101232555';
import { 等分 } from './筆順.js?v=20270101232555';
import { 減字, 查過 } from './詞表.js?v=20270101232555';
const 白 = '#f4ecd8', 灰 = 'rgba(255,255,255,.14)', 橙 = '#ffb13d', 抽 = a => a[Math.floor(Math.random() * a.length)];
/* 把字從筆順中間切成兩半（左右或上下不重疊的地方）→ {k, 向} */
const 切存 = {}; export function 切(c) {
  if ('門問開關間聞閃'.includes(c)) return null; if (c in 切存) return 切存[c]; const m = 取字(c).m, n = m.length; let 好 = null; const 界 = (a, d) => a.flat().reduce((r, p) => [Math.min(r[0], p[d]), Math.max(r[1], p[d])], [9999, -9999]);
  for (let k = 2; k <= n - 2; k++) for (const d of [0, 1]) { const a = 界(m.slice(0, k), d), b = 界(m.slice(k), d), 隙 = b[0] - a[1]; if (隙 > -130 && (!好 || 隙 > 好.隙)) 好 = { k, 向: d ? '上下' : '左右', 隙 }; } return 切存[c] = 好;
}
Object.assign(出題, {
  部件(資, c, 池) { const s = 切(c); if (!s) return null; const 半 = (x, t) => 字圖(x, i => i >= t.k ? 橙 : null, 104), 他 = 洗牌(池.filter(x => x !== c && 切(x)?.向 === s.向 && 取字(x).m.length - 切(x).k !== 0)).filter(x => !同塊(x, c)); const 用 = []; for (const x of 他) if (!用.some(y => 同塊(x, y))) 用.push(x); if (用.length < 3) return null; const q = 資(c); return 包('部件', c, `<div class="句">${q.句 ? 填(q.句, `<b class="空">${注音(q.音)}</b>`) : `<b class="空">${注音(q.音)}</b>`}</div><div class="題圖">${字圖(c, i => i < s.k ? 白 : null, 150)}</div>這個字掉了一半，${s.向 === '左右' ? '右邊' : '下面'}要接哪一塊？${c === '姊' ? '（不是「且」）' : ''}`, 半(c, s), 用.slice(0, 5).map(x => 半(x, 切(x))), `拼起來是「${c}」。${字圖(c, () => 白, 60)}`); },
  冒充(資, c, 池) { const n = 取字(c).m.length; if (n < 5 || !查過.has(c)) return null; const 可 = [...Array(n).keys()].filter(k => !減字[c]?.includes(k + 1)); if (!可.length) return null; const k = 抽(可), 他 = 洗牌(池.filter(x => x !== c)).slice(0, 5); if (他.length < 3) return null; return 包('冒充', c, '有一個字<b>少了一筆</b>，是冒充的！是哪一個？', 字圖(c, i => i === k ? null : 白, 104), 他.map(x => 字圖(x, () => 白, 104)), `「${c}」少了第 ${k + 1} 筆。完整的樣子：${字圖(c, i => i === k ? 橙 : 白, 70)}`); },
  比筆畫(資, c, 池) { const n = 取字(c).m.length, 少 = 洗牌(池.filter(x => 取字(x).m.length < n)).slice(0, 5); if (少.length < 3) return null; return 包('比筆畫', c, '哪一個字的筆畫最多？選對了，潮水就會退。', `<span class="大字">${c}</span>`, 少.map(x => `<span class="大字">${x}</span>`), `「${c}」有 ${n} 筆，最多。`); }
});
/* 兩塊部件長得一樣（大小、位置不同也算），就不能同時當選項 */
const 塊存 = {}, 塊 = c => 塊存[c] ??= (() => { const p = 取字(c).m.slice(切(c).k).map(m => 等分(m, 8)), a = p.flat(), x = a.map(q => q[0]), y = a.map(q => q[1]), x0 = Math.min(...x), y0 = Math.min(...y), w = Math.max(...x) - x0 || 1, h = Math.max(...y) - y0 || 1; return p.map(t => t.map(([u, v]) => [(u - x0) / w, (v - y0) / h])); })();
export const 同塊 = (a, b) => { const A = 塊(a), B = 塊(b); if (A.length !== B.length) return false; let d = 0; A.forEach((t, i) => t.forEach((p, j) => d += Math.hypot(p[0] - B[i][j][0], p[1] - B[i][j][1]))); return d / A.length / 8 < .2; };
const 包 = (型, 字, 問, 對, 錯, 解) => ({ 型, 字, 問, 選: 洗牌([{ html: 對, 對: true }, ...錯.map(html => ({ html }))]), 解 });
const 新字 = (關, c) => 洗牌([...關.字].filter(x => c.教過.includes(x)));

export const 機關表 = {
  async 部件(關, c) { await c.話([['摺摺', c.說明]]); await c.鎖('拼字書架', ['部件'], 4, x => 切(x)); for (const x of 新字(關, c).slice(0, 1)) await c.施(x, await c.考寫(x)); },
  async 形近(關, c) { await c.話([['摺摺', c.說明]]); await c.鎖('揪出冒充花', ['冒充', '找錯'], 4, x => 取字(x).m.length > 4); for (const x of 新字(關, c).slice(0, 1)) await c.施(x, await c.考寫(x)); },
  async 筆畫數(關, c) { await c.話([['摺摺', c.說明]]); await c.鎖('潮汐水門', ['筆畫數', '比筆畫'], 4, x => 取字(x).m.length > 5); for (const x of 新字(關, c).slice(0, 1)) await c.施(x, await c.考寫(x)); },
  /* 飛行：只看得到起點和終點的雲環，要自己飛出正確的筆畫 */
  async 飛行(關, c) { await c.話([['摺摺', c.說明]]); const 組 = 新字(關, c).slice(0, 3); for (let i = 0; i < 組.length; i++) { const q = c.資(組[i]); const r = await c.考寫(組[i], { 型: '飛行', 模: '環', 題: `<b style="color:var(--金)">雲環航線 ${i + 1}／${組.length}</b>　${組[i]}　${注音(q.音)}　每個環都是一筆的起點，先飛哪一個？` }); await c.施(組[i], r); } },
  /* 缺筆：補上被挖掉的那一筆 */
  async 缺筆(關, c) { await c.話([['摺摺', c.說明]]); let 好 = 0, 次 = 0; const 池 = [...新字(關, c), ...c.教過.filter(x => ![...關.字].includes(x))].filter(x => 取字(x).m.length > 3); while (好 < 4 && 池.length) { const x = 池[次++ % 池.length], n = 取字(x).m.length, k = Math.floor(Math.random() * n); if (await c.等補(x, k, `石門上的「${x}」缺了一筆，幫它補上　${好}／4`)) { 好++; c.畫.閃光(0xffe08a, .25); } } for (const x of 新字(關, c).slice(0, 1)) await c.施(x, await c.考寫(x)); },
  async 詞語(關, c) { await c.話([['摺摺', c.說明]]); await c.鎖('字幣買賣', ['詞語', '選字'], 4); for (const x of 新字(關, c).slice(0, 2)) await c.施(x, await c.考寫(x)); },
  async 找錯(關, c) { await c.話([['摺摺', c.說明]]); await c.鎖('字的健康檢查', ['找錯', '冒充'], 5, x => 取字(x).m.length > 4); for (const x of 新字(關, c).slice(0, 1)) await c.施(x, await c.考寫(x)); },
  /* 樂譜：照筆順點音符 */
  async 樂譜(關, c) { await c.話([['摺摺', c.說明]]); const 池 = 新字(關, c).filter(x => 取字(x).m.length > 3).concat(洗牌(c.教過).filter(x => 取字(x).m.length > 3)); let 好 = 0; for (let i = 0; 好 < 3 && 池.length; i++) if (await 排譜(池[i % 池.length], c, 好)) 好++; for (const x of 新字(關, c).slice(0, 1)) await c.施(x, await c.考寫(x)); },
  async 句子咒(關, c) { await c.話([['摺摺', c.說明]]); for (let i = 0; i < 3; i++) { const w = c.大招詞(), 級 = []; for (const [k, x] of [...w].entries()) { const r = await c.考寫(x, { 收: false, ...c.大招題(w, k) }); 級.push(r.級); c.近(x); } c.關板(); c.字幕(w, '兩個字合在一起，力量更大！', '#ffe08a', 1.4); await c.施(w[0], { 級: Math.min(...級) }, true); } }
};
async function 排譜(x, c, 好) {
  const n = 取字(x).m.length, 始 = n > 7 ? Math.floor(Math.random() * (n - 5)) : 0, 組 = Array.from({ length: Math.min(6, n - 始) }, (_, i) => 始 + i), 亂 = 洗牌(組), e = document.querySelector('#選'); let i = 0, 錯 = 0;
  const 圖 = () => 字圖(x, j => j < 始 + i ? 白 : 灰, 150); e.innerHTML = `<div class="頭">筆順樂譜　${好}／3</div><div class="問"><div class="題圖">${圖()}</div>照「${x}」的筆順點音符，${始 ? `從第 ${始 + 1} 筆開始` : '從第一筆開始'}。</div><div class="格">${亂.map(k => `<button data-k="${k}">${字圖(x, j => j === k ? 橙 : 灰, 104)}</button>`).join('')}</div><div class="解"></div>`; e.hidden = false; c.人(4 + 組.length * 2.5); const 解 = e.querySelector('.解');
  while (i < 組.length) { let k; if (c.自動) { await c.停(.06); k = Math.random() < .06 && i < 組.length - 1 ? 組[i + 1] : 組[i]; } else k = await new Promise(r => e.querySelector('.格').onclick = v => { const b = v.target.closest('button'); if (b && !b.disabled) r(+b.dataset.k); }); const b = e.querySelector(`[data-k="${k}"]`); if (k === 組[i]) { c.音.響('筆', i * 2); i++; b.disabled = true; b.classList.add('是'); b.insertAdjacentHTML('beforeend', `<small>${k + 1}</small>`); e.querySelector('.題圖').innerHTML = 圖(); 解.textContent = ''; } else { 錯++; c.音.響('錯筆'); 解.innerHTML = `<b>不是這一筆。</b>下一筆是第 ${始 + i + 1} 筆，看發亮的音符。`; e.querySelectorAll('[data-k]').forEach(z => z.style.boxShadow = +z.dataset.k === 組[i] ? '0 0 0 3px #ffe08a' : ''); c.人(3); } if (k === 組[i - 1]) e.querySelectorAll('[data-k]').forEach(z => z.style.boxShadow = ''); }
  e.querySelector('.格').onclick = null; c.記(x, !錯, '樂譜', 錯 ? '筆順樂譜排錯' : null); c.音.響(錯 ? '對' : '完美'); 解.innerHTML = 錯 ? `<b>完成！</b>這個字等一下還會再考。` : '<b>完美演奏！</b>'; await c.停(1); e.hidden = true; return !錯;
}
