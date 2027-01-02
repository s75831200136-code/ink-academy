/* 字形資料與字圖 */
import { 字庫 } from './字庫.js?v=20270102125221';
import { 翻 } from './筆順.js?v=20270102125221';
const 存 = {};
export const 有字 = c => c in 字庫;
/* 字形資料和教育部現行筆順對不起來的字：認得，但不評分、不出題、不練習，免得教錯 */
export const 未校 = new Set('');
/* 走之底、建之底的最後一筆是捺，光看走向會誤認成橫 */
const 之底 = '近迎返迫迷迴追退送逃逆透逐途這通逛速造逢連逮週進遊運遍過道達違遙遠適遲選遺避還邊邀遇遞遭遷遼迅巡述逝逸遂遮邁遜逼遣廷延建遨迥遐邇邋遢遛迭逞遵謎瞇縫篷蓬蓮隧艇蜒霆';
export const 取字 = c => { if (存[c]) return 存[c]; const m = 翻(字庫[c].m); if (之底.includes(c)) m[m.length - 1].名 = '捺'; if (c === '蛋') m[4].名 = '捺'; /* 疋的末筆 */ return 存[c] = { s: 字庫[c].s, m, 折: 解折(字庫[c].t) }; };
/* t：[第幾筆, 方向x, 方向y, 長, …]，一定要走到的每一段 */
export const 解折 = t => Object.fromEntries((t || []).map(([i, ...z]) => [i, z.flatMap((v, k) => k % 3 ? [] : [[v, z[k + 1], z[k + 2]]])]));
export let 擴充表 = null;
export async function 載擴充表() { return 擴充表 ??= await (await fetch('./資料/擴充字.json')).json().catch(() => ({})); }
export async function 載字(cs) { await Promise.all([...new Set(cs)].filter(c => !有字(c)).map(async c => { const r = await fetch(`./資料/字/${c.codePointAt(0).toString(16)}.json`); if (r.ok) 字庫[c] = await r.json(); })); return cs.filter(有字); }
/* 色：函式（第幾筆）→ 顏色；回傳 null 就不畫 */
export function 字圖(c, 色 = () => 'currentColor', 大 = 96) { const d = 取字(c); return `<svg class="字圖" viewBox="0 0 1024 1024" width="${大}" height="${大}"><g transform="translate(0 900) scale(1 -1)">${d.s.map((p, i) => { const k = 色(i); return k ? `<path d="${p}" fill="${k}"/>` : ''; }).join('')}</g></svg>`; }
/* 直式注音 */
export function 注音(z) { const 調 = z.match(/[ˊˇˋ]/)?.[0] || '', 輕 = z.startsWith('˙'), 母 = [...z.replace(/[ˊˇˋ˙]/g, '')]; return `<span class="注"><span class="母">${輕 ? '<i class="輕">˙</i>' : ''}${母.map(x => `<i>${x}</i>`).join('')}</span><span class="調">${調}</span></span>`; }
