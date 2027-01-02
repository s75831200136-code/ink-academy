/* 各章的新玩法。c＝遊戲.js 給的工具：{S, 資, 話, 示, 考寫, 鎖, 選字, 記, 停, 音, 畫, 字幕, 自動, 人, 開板, 關板, 等補, 大招詞, 施, 近, 說明} */
import { 洗牌 } from './複習.js?v=20270103024411';
import { 筆數提示 } from './筆順.js?v=20270103024411';
import { 取字, 字圖, 注音 } from './字.js?v=20270103024411';
import { 減字 } from './詞表.js?v=20270103024411';
const 白 = '#f4ecd8', 灰 = 'rgba(255,255,255,.14)', 橙 = '#ffb13d', 抽 = a => a[Math.floor(Math.random() * a.length)];
/* 把字從筆順中間切成兩半（左右或上下不重疊的地方）→ {k, 向} */
/* 部件交叉、照縫隙切會切歪的，直接指定前幾筆是一塊 */
const 指定切 = { 字: { k: 3, 向: '上下', 隙: 0 }, 答: { k: 6, 向: '上下', 隙: 0 } };
const 切存 = {}; export function 切(c) {
  if ('門問開關間聞閃'.includes(c)) return null; if (指定切[c]) return 指定切[c]; if (c in 切存) return 切存[c]; const m = 取字(c).m, n = m.length; let 好 = null; const 界 = (a, d) => a.flat().reduce((r, p) => [Math.min(r[0], p[d]), Math.max(r[1], p[d])], [9999, -9999]);
  for (let k = 2; k <= n - 2; k++) for (const d of [0, 1]) { const a = 界(m.slice(0, k), d), b = 界(m.slice(k), d), 隙 = b[0] - a[1]; if (隙 > -130 && (!好 || 隙 > 好.隙)) 好 = { k, 向: d ? '上下' : '左右', 隙 }; } return 切存[c] = 好;
}
/* 每一種都是「寫」：沒有選擇題（使用者 2027-01-02） */
const 新字 = (關, c) => 洗牌([...關.字].filter(x => c.資(x)));
/* 題目先記下來、寫完一題記一題：中途離開，回來接著同一題 */
const 收 = async (關, c, n = 1) => { const o = c.單('收'); if (!o.列.length) { o.列 = 新字(關, c).slice(0, n); c.存(); } for (let i = o.n; i < o.列.length; i++) { const x = o.列[i]; await c.施(x, await c.考寫(x, { 後: () => o.n = i + 1 })); } };
const 圖 = (x, f) => `<span class="題圖小">${字圖(x, f, 60)}</span>`;
const 少一筆 = (x, 說明 = '少了一筆，寫出完整的字。') => { const 全 = 取字(x).m.map((_, i) => i), 好 = 全.filter(i => !減字[x]?.includes(i + 1)), 選 = 好.length ? 好 : 全, k = 選[Math.floor(Math.random() * 選.length)];   /* 少了就變成別的字的那一筆不挖（白→日） */ return 圖(x, i => i === k ? null : 白) + 說明; };

export const 機關表 = {
  async 部件(關, c) { await c.示(); await c.鎖('拼字書架', 3, x => 切(x), x => 圖(x, i => i < 切(x).k ? 白 : null) + '掉了一塊，從第一筆開始寫出完整的字。'); await 收(關, c); },
  async 形近(關, c) { await c.示(); await c.鎖('揪出冒充花', 3, x => 取字(x).m.length > 4, x => 少一筆(x, '圖裡少了一筆。請從第一筆寫完整個字。')); await 收(關, c); },
  async 筆畫數(關, c) {
    await c.示();
    /* 上下、左右等短字也要顯示筆畫數，避免已學字全是短字時漏掉說明。 */
    await c.鎖('潮汐水門', 3, x => 取字(x).m.length > 1, x => {
      /* 示、衣偏旁的橫撇可連寫。筆畫數以辭典分筆計，寫字板仍接受兩種筆順。 */
      const m = 取字(x).m, 分 = 筆數提示(m);
      return `從第一筆寫完整個字，共 ${m.length + (分 ? 1 : 0)} 畫${分 ? '（橫撇也可連成一筆）' : ''}。<br>`;
    });
    await 收(關, c);
  },
  /* 飛行：只看得到起點和終點的雲環，要自己飛出正確的筆畫 */
  async 飛行(關, c) { await c.示(); const o = c.單('飛'); if (!o.列.length) { o.列 = 新字(關, c).slice(0, 3); c.存(); } const 組 = o.列; for (let i = o.n; i < 組.length; i++) { const q = c.資(組[i]); const r = await c.考寫(組[i], { 型: '飛行', 模: '環', 後: () => o.n = i + 1, 題: `<b style="color:var(--金)">雲環航線 ${i + 1}／${組.length}</b>　${組[i]}　${注音(q.音)}　每個環都是一筆的起點，先飛哪一個？` }); await c.施(組[i], r); } },
  /* 缺筆：補上被挖掉的那一筆 */
  async 缺筆(關, c) { await c.示(); const o = c.單('缺'); o.好 ??= 0; const 池 = [...新字(關, c), ...c.教過.filter(x => ![...關.字].includes(x))].filter(x => 取字(x).m.length > 3); while (o.好 < 4 && 池.length) { const [x, k] = o.列[o.n] ??= (x => [x, Math.floor(Math.random() * 取字(x).m.length)])(池[o.n % 池.length]); c.存(); if (await c.等補(x, k, `石門上的「${x}」缺了一筆，幫它補上　${o.好}／4`, 對 => { o.n++; if (對) o.好++; })) c.畫.閃光(0xffe08a, .25); } await 收(關, c); },
  async 詞語(關, c) { await c.示(); await c.鎖('字幣買賣', 3); await 收(關, c, 2); },
  async 找錯(關, c) { await c.示(); await c.鎖('字的健康檢查', 3, x => 取字(x).m.length > 4, 少一筆); await 收(關, c); },
  /* 樂譜：照筆順寫，一筆一個音 */
  async 樂譜(關, c) { await c.示(); await c.鎖('筆順樂譜', 3, x => 取字(x).m.length > 3, () => '照筆順寫，每一筆都是一個音。'); await 收(關, c); },
  async 句子咒(關, c) { await c.示(); const o = c.單('句'); for (let i = o.n; i < 3; i++) { const w = o.列[i] ??= c.大招詞(), 級 = o.半 ??= []; c.存(); for (const [k, x] of [...w].entries()) { if (k < 級.length) continue; await c.考寫(x, { 收: false, ...c.大招題(w, k), 後: r => { 級.push(r.級); if (級.length === [...w].length) { o.n = i + 1; delete o.半; } } }); c.近(x); } c.關板(); c.字幕(w, '兩個字合在一起，力量更大！', '#ffe08a', 1.4); await c.施(w[0], { 級: Math.min(...級) }, true); } }
};
