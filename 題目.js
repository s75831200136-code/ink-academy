/* 選擇題產生器：純資料。不出「怎麼念」的發音題（使用者 2027-01-01）。回傳 {型, 字, 問, 選:[{html, 對}], 解}。選項每次打亂。 */
import { 洗牌 } from './複習.js?v=20270102083048';
import { 帶名 } from './筆順.js?v=20270102083048';
import { 取字, 字圖, 注音 } from './字.js?v=20270102083048';
import { 減字, 查過 } from './詞表.js?v=20270102083048';
const 抽 = a => a[Math.floor(Math.random() * a.length)], 灰 = 'rgba(255,255,255,.16)', 白 = '#f4ecd8', 橙 = '#ffb13d';
const 序 = n => `第 ${n} 筆`;
export const 填 = (句, 代 = '<b class="空">　</b>') => 句.replace(/（.+?）/, 代);
/* 干擾字：同章優先、同音剔除 */
export function 干擾(資, c, 池, n) { const z = 資(c).音, a = 洗牌(池.filter(x => x !== c && 資(x) && 資(x).音 !== z)); const k = 取字(c).m.length; return a.sort((p, q) => Math.abs(取字(p).m.length - k) - Math.abs(取字(q).m.length - k)).slice(0, n + 4).sort(() => Math.random() - .5).slice(0, n); }
const 次數 = (w, c) => w.split(c).length - 1;
const 包 = (型, 字, 問, 對, 錯, 解) => ({ 型, 字, 問, 選: 洗牌([{ html: 對, 對: true }, ...[...new Set(錯)].filter(x => x !== 對).slice(0, 5).map(html => ({ html }))]), 解 });
export const 出題 = {
  第幾筆(資, c) { const d = 取字(c), n = d.m.length; if (n < 4) return null; const k = Math.floor(Math.random() * n); let a = Math.max(0, Math.min(n - 6, k - 抽([1, 2, 3, 4]))); const 數 = Array.from({ length: Math.min(6, n) }, (_, i) => a + i).filter(i => i !== k); return 包('第幾筆', c, `<div class="題圖">${字圖(c, i => i === k ? 橙 : 灰, 190)}</div>亮起來的是「${c}」的第幾筆？`, 序(k + 1), 數.map(i => 序(i + 1)), `亮起來的這一筆${帶名(d.m[k])}是${序(k + 1)}，全部 ${n} 筆。`); },
  下一筆(資, c) { const d = 取字(c), n = d.m.length; if (n < 5) return null; const k = Math.floor(Math.random() * (n - 3)), 圖 = j => 字圖(c, i => i < k ? 白 : i === j ? 橙 : 灰, 104), 他 = 洗牌(Array.from({ length: n - k - 1 }, (_, i) => k + 1 + i)); return 包('下一筆', c, `<div class="題圖">${字圖(c, i => i < k ? 白 : 灰, 150)}</div>「${c}」${k ? `寫了 ${k} 筆` : '還沒開始寫'}，下一筆是哪一筆？`, 圖(k), 他.map(圖), `接下來是${序(k + 1)}${帶名(d.m[k])}。`); },
  選字(資, c, 池) { const q = 資(c); if (!q.句) return null; return 包('選字', c, `<div class="句">${填(q.句, `<b class="空">${注音(q.音)}</b>`)}</div>空格要填哪個字？`, `<span class="大字">${c}</span>`, 干擾(資, c, 池, 5).map(x => `<span class="大字">${x}</span>`), `${q.句.replace(/（(.+?)）/, '「$1」')}`); },
  筆畫數(資, c) { const n = 取字(c).m.length, a = Math.max(1, n - 抽([0, 1, 2, 3, 4, 5])); return 包('筆畫數', c, `<div class="題圖">${字圖(c, () => 白, 170)}</div>「${c}」一共有幾筆？`, `${n} 筆`, Array.from({ length: 6 }, (_, i) => `${a + i} 筆`).filter(x => x !== `${n} 筆`), `「${c}」一共 ${n} 筆。`); },
  /* 冒充的字：只有一個沒有少筆 */
  找錯(資, c) { const n = 取字(c).m.length; if (n < 5 || !查過.has(c)) return null; const 缺 = 洗牌([...Array(n).keys()].filter(k => !減字[c]?.includes(k + 1))).slice(0, 5); if (缺.length < 5) return null; return 包('找錯', c, `<div class="句">${資(c).句 ? 填(資(c).句, `<b class="空">${注音(資(c).音)}</b>`) : ''}</div>只有一個字是<b>完整</b>的，其他都少了一筆。找出完整的字！`, 字圖(c, () => 白, 104), 缺.map(k => 字圖(c, i => i === k ? null : 白, 104)), `完整的「${c}」有 ${n} 筆。`); },
  詞語(資, c, 池) { const q = 資(c), w = 抽(q.詞.filter(x => x.length > 1 && 次數(x, c) === 1)); if (!w) return null; return 包('詞語', c, `<div class="句">${w.replace(c, `<b class="空">${注音(q.音)}</b>`)}</div>哪個字可以組成詞語？`, `<span class="大字">${c}</span>`, 干擾(資, c, 池, 5).map(x => `<span class="大字">${x}</span>`), `「${w}」的「${c}」念 ${q.音}。`); }
};
/* 依序試到能出的題型 */
export function 出一題(資, c, 池, 型們) { for (const t of [...洗牌(型們), '選字', '詞語', '筆畫數']) { const q = 出題[t]?.(資, c, 池); if (q && q.選.length >= 6) return q; }   /* 選項一律 6 個，湊不滿就換題型 */ return 出題.筆畫數(資, c); }
