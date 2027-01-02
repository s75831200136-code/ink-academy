/* 墨光學院：流程、戰鬥、教學、介面。畫面在 畫面3D.js，題目在 題目.js，排程在 複習.js */
import { 合音 } from './詞表.js?v=20270103024411';
import * as 畫 from './畫面3D.js?v=20270103024411';
import * as 音 from './音效.js?v=20270103024411';
import { 場景表, 章圖, 模型表, 屬性表, 具表, 找場景 } from './世界.js?v=20270103024411';
import { 機關表 } from './機關.js?v=20270103024411';
import { 過期時, 存穩, 讀檔, 存檔, 新檔, 探索進度, 對應步, 存小, 讀小 } from './存檔.js?v=20270103024411';
import { 日, 加日, 記錄, 挑題, 首領題, 洗牌, 升鑑 } from './複習.js?v=20270103024411';
import { 載字, 載擴充表, 有字, 取字, 字圖, 注音, 未校 } from './字.js?v=20270103024411';
import { 填 } from './題目.js?v=20270103024411';
import { 圖鑑頁, 階名 } from './圖鑑.js?v=20270103024411';
import { 查合, 可接 } from './組合.js?v=20270103024411';
import { 寫字板 } from './寫字板.js?v=20270103024411';
import { 筆名 } from './筆順.js?v=20270103024411';
import { 課本版, 課本單元 } from './資料/課本.js?v=20270103024411';
import { 字魔法 } from './字魔法.js?v=20270103024411';
import { 詞名 } from './詞魔法.js?v=20270103024411';
import { 載自由, 可自由, 自由資, 認, 評, 用途, 食用, 食材, 食詞, 詞用途, 異圖, 有詞表, 是詞, 接詞, 接音 } from './自由.js?v=20270103024411';
import { 家長頁, 練習頁, 練這些 } from './家長.js?v=20270103024411';

const 參 = new URLSearchParams(location.search), 測 = 參.has('test'), 自動 = 測 && 參.has('auto');
const 正式章 = 4; /* 上線到第幾章 */ export const 可玩章 = 測 && +參.get('open') || 正式章, 總章 = 10;
export const $ = s => document.querySelector(s), 停 = 畫.停, 亂 = a => a[Math.floor(Math.random() * a.length)];
export let S; export const 今天 = () => 測 && 參.get('day') ? 參.get('day') : 日();
export const 存 = () => 存檔(S);
const 計 = { 人: 0, 起: 0, 題: 0, 對: 0, 寫: 0, 格擋: 0, 補: 0, 自由: 0, 錯字: [], 字: [], 新靈: [], 升靈: [], 起時: 0, 例外: 0 }; if (測) window.墨 = { 計, 畫, 取字, 載字, get S() { return S; }, 存, 音 };
const 人 = 秒 => { 計.人 += 秒; };
addEventListener('error', () => 計.例外++); addEventListener('unhandledrejection', () => 計.例外++);

/* ---------- 章節資料 ---------- */
export const 章們 = {}; const 字表 = {}; let 擴 = {};
export async function 載章(n) { if (章們[n]) return 章們[n]; const d = (await import(`./資料/第${String(n).padStart(2, '0')}章.js?v=20270103024411`)).default; d.表 = d.字.trim().split('\n').map(l => { const [字, 音2, 詞, 句, 屬, 形, 招, 述] = l.split('|'); return 字表[字] = { 字, 音: 音2, 詞: 詞.split(','), 句, 屬, 形, 招, 述, 章: n }; }); return 章們[n] = d; }
let 練 = false; const 屬列 = Object.keys(屬性表), 形列 = ['射', '升', '落', '環', '波', '召', '盾'];
/* 專屬魔法的屬性、招名（內建字沿用各章寫好的） */
const 專 = c => { const m = 字魔法[c], o = {}; if (m) for (const k of ['屬', '形', '招', '述']) if (m[k]) o[k] = m[k]; return o; };
const 課字 = c => S?.家長.單元.flatMap(x => x.字).find(x => x.字 === c);
/* 詞（或詞裡的兩個字）在辭典裡是不是這個讀音 */
const 含詞 = (r, w, c) => { if (r[1].includes(w)) return true; const 表 = ` ${r[2] || ''} `, i = w.indexOf(c); return [w.slice(i, i + 2), w.slice(Math.max(0, i - 1), i + 1)].some(x => x.length === 2 && 表.includes(` ${x.replace(c, '~')} `)); };
/* 課本字的讀音：家長指定 → 只有一個讀音 → 詞對得上 → 不確定就回 null，不亂猜 */
function 判音(c, u) { const 讀 = 擴[c]; if (u?.音) return u.音; if (!讀) return 字表[c]?.音 ?? ''; if (讀.length === 1) return 讀[0][0]; const 中 = 讀.filter(r => u?.詞?.some(w => 含詞(r, w, c))); if (中.length === 1) return 中[0][0]; if (字表[c] && (!u?.詞?.length || u.詞.some(w => 字表[c].詞.includes(w)))) return 字表[c].音; if (!u?.詞?.length) { const 排 = [...讀].sort((a, b) => b[3] - a[3]), 和 = 讀.reduce((a, b) => a + (b[3] || 0), 0); if (排[0][3] >= 20 && 排[0][3] / 和 >= .9) return 排[0][0]; } return null; }
/* 一個字在好幾課出現、讀音又不一樣時，也要請家長選一個 */
const 課字們 = c => S.家長.單元.flatMap(x => x.字).filter(x => x.字 === c);
function 定音(c) { const 選 = S.家長.選音?.[c]; if (選) return 選; const us = 課字們(c); if (!us.length) return 判音(c); const r = [...new Set(us.map(u => 判音(c, u)))]; return r.length === 1 ? r[0] : null; }
export const 待選音 = () => [...new Set(S.家長.單元.flatMap(x => x.字.map(u => u.字)))].filter(c => 擴[c] && !未校.has(c) && 定音(c) === null).map(c => ({ 字: c, 詞: [...new Set(課字們(c).flatMap(u => u.詞))], 讀: [...擴[c]].filter(r => r[3] || r[1].length || 課字們(c).some(u => u.音 === r[0])).sort((a, b) => (b[3] || 0) - (a[3] || 0)).slice(0, 5) }));
/* 課本裡這個字的讀音還沒選好：課本那一塊先停用 */
export const 課待 = c => 課字們(c).length > 0 && (未校.has(c) || (!!擴[c] && 定音(c) === null));
/* 教材。內建的字在冒險裡一律用內建讀音，只有練習室點課本的字（練 = '課'）才用課本的讀音。讀音還沒選好、或課本已經刪掉又查不到的字回 null，任何題目都不會用到它 */
export function 資(c) { if (未校.has(c)) return null; const us = 課字們(c), 音2 = 定音(c), 本 = 字表[c]; if (本 && (練 !== '課' || !us.length || 音2 === null || 音2 === 本.音)) { const m = 專(c); return m.招 ? { ...本, 招: m.招, 述: m.述 || 本.述 } : 本; }   /* 有專屬演出的字，招名要跟演出一致 */ if (音2 === null || !有字(c)) return null; const e = 擴[c]?.find(r => r[0] === 音2), h = c.codePointAt(0); if (!us.length && !e) return null; const 詞 = [...new Set(us.flatMap(u => u.詞))].filter(w => us.length === 1 && !S.家長.選音?.[c] || !e || 含詞(e, w, c)); return { 字: c, 音: 音2 || '', 詞: 詞.length ? 詞 : e?.[1]?.length ? e[1] : [c], 句: us.find(u => u.句)?.句 || '', 屬: 屬列[h % 15], 形: 形列[h % 7], 招: `「${c}」字咒`, 述: '課本裡的力量，化成魔法', ...專(c) }; }
/* 這個字在冒險裡教過沒有（只在練習室用課本讀音學過的，不拿內建讀音來考） */
const 冒險學 = c => { const b = 字表[c]; if (!b) return false; const g = 章們[b.章].關.findIndex(x => x.字?.includes(c)) + 1; return !!S.過[`${b.章}-${g}`] || [S.進, S.主].some(p => p && (p.章 > b.章 || (p.章 === b.章 && p.關 > g))) || !!S.險?.includes(c); };
/* 冒險裡用內建讀音教過的字 */
const 險學 = c => { S.險 ??= []; if (!S.險.includes(c)) S.險.push(c); };
const 可出題 = c => 有字(c) && 資(c) && (!字表[c] || (課字們(c).length && 定音(c) === 字表[c].音) || 冒險學(c));
export const 可用 = () => S.教過.filter(可出題);
export async function 載課本() { const c = [...new Set([...S.家長.單元.flatMap(u => u.字.map(x => x.字)), ...S.教過.filter(x => !字表[x]), ...Object.keys(S.發).filter(x => S.發[x]?.錯), ...(S.進.補寫中 ? [S.進.補寫中] : []), ...(S.進.戰?.待 || []).map(x => x.字), ...[S.進.前?.字, ...Object.values(S.進.碑 || {}).flatMap(w => [...w]), ...(S.進.大招?.詞 || S.進.大備?.詞 || '')].filter(x => /^\p{Script=Han}$/u.test(x))])]; if (!c.length) return; await 載字(c); if (!Object.keys(擴).length) 擴 = await fetch('./資料/擴充音.json?v=20270103024411').then(r => r.ok ? r.json() : {}).catch(() => ({})); }
/* 考試範圍的字（家長勾的單元；沒勾＝全部教過的） */
export const 範圍字 = () => { const o = []; for (const k of S.家長.範圍) { if (k.startsWith('課:')) { const u = S.家長.單元.find(x => x.名 === k.slice(2)); if (u) o.push(...u.字.map(x => x.字).filter(c => !課待(c))); } else { const [a, b] = k.split('-').map(Number); if (章們[a]?.關[b - 1]) o.push(...章們[a].關[b - 1].字); } } return [...new Set(o)].filter(c => 有字(c) && 資(c)); };
/* 課本裡還沒在遊戲寫過的字（學校教過了，直接考；寫錯才教） */
const 課新 = () => { if (!S.家長.單元.length) return []; const 教 = new Set(S.教過), 全 = [...new Set([...範圍字(), ...S.家長.單元.flatMap(u => u.字.map(x => x.字))])]; return 全.filter(c => !教.has(c) && 課字(c) && 有字(c) && !課待(c) && 資(c) && (!字表[c] || 定音(c) === 字表[c].音)); };
/* 這一關的生字：第一次寫到就算開始學（不先教；寫錯了才看筆順、描一次） */
const 學到 = c => { if (練 || !章們[S.進.章]?.關[S.進.關 - 1]?.字?.includes(c)) return false; if (!S.教過.includes(c)) S.教過.push(c); 險學(c); return true; };
const 收課 = c => { if (!S.教過.includes(c)) S.教過.push(c); 存(); };
/* 內建的課本生字：每個版本只放進存檔一次，家長刪掉就不會再出現 */
/* 舊檔的內建詞還是改版前的樣子、或少了例句：只換掉跟舊內建完全一樣的，家長自己改過的不動 */
const 舊詞 = { 胖: '胖子,很胖', 思: '思考,意思' };
function 補內建() { let 改 = false; for (const u of 課本單元) { const 舊 = S.家長.單元.find(x => x.名 === u.名); if (舊) for (const x of u.字) { const y = 舊.字.find(z => z.字 === x.字); if (!y) continue; if (舊詞[x.字] && y.詞.join() === 舊詞[x.字]) { y.詞 = [...x.詞]; 改 = true; } if (x.句 && !y.句 && y.詞.join() === x.詞.join()) { y.句 = x.句; 改 = true; } } } if (改) 存(); }
function 放課本() { 補內建(); if ((S.課版 || 0) >= 課本版 || (測 && !參.has('book'))) return; const P = S.家長; for (const u of 課本單元) { const 舊 = P.單元.find(x => x.名 === u.名); if (舊) { for (const x of u.字) if (!舊.字.some(y => y.字 === x.字)) 舊.字.push({ ...x }); } else P.單元.push({ 名: u.名, 字: u.字.map(x => ({ ...x })) }); if (!P.範圍.includes('課:' + u.名)) P.範圍.push('課:' + u.名); } S.課版 = 課本版; 存(); }
/* 預：只是拿來提示，不一定會考到，不算進出題的輪次 */
const 選字 = (n, 避 = [], 可 = 可用(), 預 = false) => { const a = 挑題(S.R, n, { 位: S.R.位 || 0, 可考: 可.filter(c => 有字(c) && 資(c)), 範圍: 範圍字(), 考試日: S.家長.考試日 || null, 今天: 今天(), 避開: 避 }); if (!預) S.R.位 = (S.R.位 || 0) + a.length; return a; };
const 值 = k => S.寶.filter(b => b[2] === k).reduce((a, b) => a + b[3], 0);
const 滿心 = () => 5 + 值('心'), 等級 = () => 1 + Math.floor(Object.values(S.R.字).reduce((a, x) => a + x.ok, 0) / 20);
/* 整關成績跟著存檔，中途離開再回來不會少算 */
/* 教材：學過的字用課本和冒險的，其他字用自由寫字的 */
export const 材 = c => 資(c) || 自由資(c, 屬列);
const 計鍵 = ['自由', '題', '對', '寫', '格擋', '補', '錯字', '字', '新靈', '升靈'], 存計 = () => { if (S.進.章) S.進.計 = Object.fromEntries(計鍵.map(k => [k, 計[k]])); 存(); };
/* 首領戰自己的待考清單：只有這一章的字；默寫對了才劃掉，寫錯放回去 */
const 章字 = () => 章們[S.進.章].關.flatMap(x => [...x.字]);
function 備首() { return S.進.首 ??= { 待: 首領題(S.R, 章字()), 考: [] }; }
function 首記(c, 對, 型) { const q = S.進.首; if (!q || !章字().includes(c)) return; if (對 && 型 !== '默寫') return; q.待 = q.待.filter(x => x !== c); if (對) { if (!q.考.includes(c)) q.考.push(c); } else { q.考 = q.考.filter(x => x !== c); q.待.splice(Math.min(3, q.待.length), 0, c); } }
/* 練習室的作答只記到單字和每日紀錄，不算進暫停中的關卡，也不能代替首領戰 */
export const 設練 = v => { 練 = v; };
/* 普通補考開始以後，在這一關新寫錯、還沒補考的字（重玩別關的不算；門前考過的會拿掉） */
const 記新錯 = (鍵, c) => { const a = S.進[鍵]; if (!練 && Array.isArray(a) && !a.includes(c)) a.push(c); }, 除新錯 = (鍵, c) => { const a = S.進[鍵]; if (Array.isArray(a)) S.進[鍵] = a.filter(x => x !== c); };
/* 自己發現、還沒教過的字：寫錯了當天、隔天、三天後各再寫一次；不算「學會」 */
function 發記(c, 對) { const x = S.發[c] ??= { n: 0, ok: 0 }, 今 = 今天(); x.n++; if (!對) { x.階 = 0; x.錯 = 今; 記新錯('發新', c); } else { x.ok++; if (x.錯 && x.錯 <= 今) { x.階 = (x.階 || 0) + 1; if (x.階 > 2) { delete x.錯; delete x.階; } else x.錯 = 加日(今, [1, 3][x.階 - 1]); } } 存(); }
const 發欠 = () => Object.keys(S.發).filter(c => S.發[c].錯 && S.發[c].錯 <= 今天() && 有字(c) && !未校.has(c) && !可用().includes(c));   /* 正式教過的改走一般複習，不重複排 */
const 發題 = c => ({ 題: `<b style="color:var(--金)">自己發現的字</b>　<span class="大字">${c}</span>　照正確的筆順寫一次`, 念: c });
function 記(c, 對, 型, 錯處) { if (型 === '發') return 發記(c, 對); if (練) { const e = 記錄(S.R, c, 對, 今天(), 型, 錯處); 存(); return e; } const 前 = 等級(), e = 記錄(S.R, c, 對, 今天(), 型, 錯處); if (型 === '補寫') { 計.補++; 存計(); return e; } if (!對) 記新錯('新錯', c); if (型 === '自由') { if (!對 && !計.錯字.includes(c)) 計.錯字.push(c); 首記(c, 對, 型); 存計(); return e; } 計.題++; if (對) 計.對++; else if (!計.錯字.includes(c)) 計.錯字.push(c); if (!計.字.includes(c)) 計.字.push(c); 首記(c, 對, 型); 存計(); if (等級() > 前) setTimeout(() => { 字幕(`升到第 ${等級()} 級！`, '魔法傷害變強了', '#8ffff0'); 音.響('勝'); }, 900); return e; }

/* 不看答案寫對：收進圖鑑或升級，旁邊跳一張小卡，不打斷遊戲 */
function 收靈(c) { const k = 升鑑(S.鑑, c, 今天()); if (!k) return; if (!練) (k === 1 ? 計.新靈 : 計.升靈).push(c); 練 ? 存() : 存計(); 鑑訊(`<span class="靈 階${k}">${c}</span><span>${k === 1 ? '收進圖鑑' : `升成${階名[k]}色字靈！`}</span>`); if (k > 1) setTimeout(() => 音.響('發現'), 700); }
let 訊時; function 鑑訊(h) { const e = $('#鑑訊'); e.innerHTML = h; if (藏字) 遮(藏字); e.classList.add('現'); clearTimeout(訊時); 訊時 = setTimeout(() => e.classList.remove('現'), 2600); }
const 階 = c => S.鑑[c]?.級 || 0;

/* ---------- 介面小工具 ---------- */
const 顯 = (s, v) => { $(s).hidden = !v; if (s === '#圖小' && !v) $('#院圖').hidden = true; };
let 幕號 = 0; export function 字幕(t, 小 = '', 色 = '#ffb13d', 秒 = 1.5) { const e = $('#字幕'), n = ++幕號; e.style.setProperty('--c', 色); e.innerHTML = `${t}${小 ? `<small>${小}</small>` : ''}`; if (藏字) 遮(藏字); e.classList.add('現'); 停(秒).then(() => n === 幕號 && e.classList.remove('現')); }
function 飄字(t, E, 大, 色) { const [x, y] = 畫.投影(畫.敵心(E)), b = document.createElement('b'), 幕 = $('#字幕'), 底 = 幕.classList.contains('現') ? Math.min(innerHeight * .62, 幕.getBoundingClientRect().bottom + (大 ? 133 : 112)) : 0;   /* 往上飄也不要蓋到字幕的說明 */ b.textContent = t; b.className = 大 ? '大' : ''; b.style.cssText = `left:${x}px;top:${Math.max(y - 40, 底)}px;--c:${色}`; $('#傷').append(b); setTimeout(() => b.remove(), 1400); }
const 點擊 = e => new Promise(r => { const f = ev => { e.removeEventListener('click', f); r(ev); }; e.addEventListener('click', f); });
let 心 = 5, 魔 = 0;
let 有盾 = false; function 畫頂() { const m = 滿心(); $('#心').innerHTML = (m > 7 ? `<i class="${心 > 0 ? '' : '空'}"></i><em>${心}／${m}</em>` : Array.from({ length: m }, (_, i) => `<i class="${i < 心 ? '' : '空'}"></i>`).join('')) + (有盾 ? '<b class="盾">🛡️</b>' : ''); const q = $('.魔條'); q.querySelector('i').style.width = Math.min(100, 魔) + '%'; q.classList.toggle('滿', 魔 >= 100); q.querySelector('b').textContent = 魔 >= 100 ? '大招準備好了' : '魔力'; }

/* ---------- 對話 ---------- */
export async function 話(列, 出場 = true) {
  const e = $('#話'), 略 = e.querySelector('.略'); let 跳 = false, 前 = ''; 略.onclick = ev => { ev.stopPropagation(); 跳 = true; 音.靜(); e.click(); };
  for (const [誰, 句] of 列) { if (跳) break; if (出場 && 誰 !== 前) { await 畫.請出(誰); 前 = 誰; } 顯('#話', 1); e.querySelector('.名').textContent = 誰 === '旁白' ? '' : 誰; const p = e.querySelector('.句'); p.textContent = 句; 音.響('話', 誰 === '摺摺'); 音.念(句); 人(1.5 + 句.length * .2); if (自動) await 停(.1); else await 點擊(e); }
  顯('#話', 0); 音.靜(); if (出場) 畫.送客();
}

/* 邊走邊聽：故事放在畫面上方自己往下播，不用點、不擋走路和寫字（寫字、看對話時先停著） */
let 旁號 = 0; async function 旁話(列) {
  const n = ++旁號, e = $('#旁話'); if (自動) return; const 忙 = () => ['#寫', '#話', '#紙頁'].some(s => !$(s).hidden);
  for (const [誰, 句] of 列) { while (忙()) { await 停(.3); if (n !== 旁號) return; } e.querySelector('b').textContent = 誰 === '旁白' ? '' : 誰; e.querySelector('span').textContent = 句; 顯('#旁話', 1); 音.念(句); for (let t = 1.8 + 句.length * .2; t > 0 && !忙(); t -= .2) { await 停(.2); if (n !== 旁號) return; } 顯('#旁話', 0); await 停(.25); if (n !== 旁號) return; }
}
const 收旁 = () => { 旁號++; 顯('#旁話', 0); };

/* ---------- 走路 ---------- */
async function 走(k, 文) {
  顯('#標的', 1); 顯('#搖', 1); $('#標的 span').textContent = 文; 畫.玩.可動 = true;
  const t = 畫.時(); 顯('#圖小', 1); const 看守 = setInterval(() => { 野看(); 畫小圖(); }, 200);
  const 到 = new Promise(r => 畫.設目標(k, r)); if (自動) 畫.自走(); await 到;
  畫.設目標(null); 畫.玩.可動 = false; clearInterval(看守); 野收(); 人((畫.時() - t) * .6);
  顯('#標的', 0); 顯('#搖', 0); 顯('#圖小', 0); 搖歸零();
}
/* 主線只在本關場景出現。保留舊的野怪編號，免得上次還沒放完的魔法打到別隻。 */
const 六件 = [...'123GMT'];
const 各區 = (章 = S.進.章) => 章圖[章]?.區 || {};
const 區址 = (區, 章 = S.進.章) => 章圖[章]?.舊鍵 ? 區 : 章 + '-' + 區;
const 野號 = (區, 章 = S.進.章) => 章圖[章]?.野號?.[區] ?? 各區(章)[區]?.野號;
const 中心 = () => 章圖[S.進.章]?.中心;
const 本區 = () => S.進.區 === 野.家;
const 區鍵 = k => 本區() ? k : S.進.區 + k;
const 記號 = k => `${S.進.章}-${S.進.關}-${區鍵(k)}`;
/* 早期主區、借道、後來共用的鍵都要認。題目寫到一半仍用進.碑及碑位續寫。 */
const 所屬關 = 區 => 本章().關.findIndex(g => !g.首領 && g.景 === 區) + 1;
const 小記 = i => 各區()[S.進.區] ? `${S.進.章}-${S.進.區}${i}` : 記號(i);
function 區紀錄(表, k, 區 = S.進.區) {
  if (!各區()[區]) return 表[記號(k)];
  const 前 = S.進.章 + '-', 關 = 所屬關(區), 舊 = Object.keys(表).find(t => t.startsWith(前) && t.endsWith('-' + 區 + k) && 表[t]);
  return 表[前 + 區 + k] || (關 && 表[前 + 關 + '-' + k]) || 表[舊];
}
const 找過 = (i, 區) => !!區紀錄(S.發現, i, 區);
const 有碑 = k => !!區紀錄(S.碑, k);
const 可寫碑 = k => !有碑(k) || !!S.進.碑?.[區鍵(k)];
const 已見 = c => !!S.發[c]?.ok || (S.教過.includes(c) && 可出題(c));
const 待學 = () => [...本關().字].filter(c => !已見(c));
const 進門 = (區, 從) => Object.keys(各區()[區]?.通 || {}).find(k => 各區()[區].通[k][0] === 從);
const 門名 = k => 各區()[S.進.區]?.通[k]?.[0];
/* 外環任兩地若不相鄰，都能經過本章中心，最多走兩扇門。 */
const 回程 = () => 本區() ? null : 進門(S.進.區, 野.家) || 進門(S.進.區, 中心());
const 剩下 = () => 六件.filter(k => !S.進.做[k]);
function 進度() {
  S.進.步 = 對應步(S.進.做);
  S.進.魔 = 魔;
  畫.醒來(.24 + .76 * (6 - 剩下().length) / 6);
  存();
};
const 足跡 = () => S.足跡 ??= {};
/* 舊版只在每關記擊倒日。把存檔和暫存主線的日期都帶過來，還沒回訪就換關也不會重領。 */
function 沿用野日() {
  for (const p of [S.進, S.主]) {
    const 關 = 章們[p?.章]?.關[p?.關 - 1];
    if (!關 || 關.首領 || !p.敵) continue;
    for (const 區 of Object.keys(各區(p.章))) for (const [j, k] of [...'xy'].entries()) {
      const e = p.敵[(區 === 關.景 ? 3 : 野號(區, p.章)) + j], 鍵 = 區址(區, p.章) + k;
      if (e?.血 === 0 && e.日 > (S.野日[鍵] || '')) S.野日[鍵] = e.日;
    }
  }
}
async function 佈區(區, 從) {
  const p = S.進, 主 = 區 === 野.家, 關 = 本關();
  await 畫.進場景(區, { 區表: 各區(), 借道: !主, 點亮: S.點亮[區址(區)] });
  野.敵 = {}; 野.找寫 = 0; 野.標記 = null; 野.導 = null; 野.近 = null;
  p.區 = 區; p.入口 = 進門(區, 從); if (各區()[區]) 足跡()[區址(區)] = 1;
  if (p.入口) 畫.入門(p.入口);
  else if (主 && p.步 > 1) {
    const 上次 = p.聽 || p.步 >= 8 ? 'T' : ['1', 'G', 'M', '2', '3'].reverse().find(k => p.做[k]);
    if (上次) 畫.站(上次);
  }
  const 加怪 = async (i, k, [名, 幾, 弱], 野生) => {
    const 舊 = p.敵[i]; if (!畫.去格(k) || 舊?.血 <= 0) return;
    const E = await 畫.叫敵(名, k, 1), 滿 = 野生 ? 300 : 幾 * 100;
    野.敵[i] = { k, 野生, E, 名: 野生 ? '野生的' + 名 : 名, 狀: { 場: i, 滿, 血: 滿 * (舊?.血 ?? 1), 弱, 破: true, 用: { ...(舊?.用 || {}) }, 次: 舊?.次 || 0, 待: [], 盾: false } };
  };
  if (主) for (const [i, w] of 關.戰.entries()) if (!p.做[i + 1]) await 加怪(i, String(i + 1), w, false);
  for (const [j, k] of [...'xy'].entries()) {
    const i = (主 ? 3 : 野號(區)) + j;
    if (p.敵[i]?.血 === 0 && p.敵[i].日 < 今天()) delete p.敵[i];
    if (各區()[區] && S.野日[區址(區) + k] >= 今天()) {   /* 今天打倒過：重玩時打的也算，剩半條血的那份一起收掉 */
      if (p.敵[i]?.血 > 0) { delete p.敵[i]; if (p.待反 === i) delete p.待反; }
      continue;
    }
    await 加怪(i, k, 關.戰[j], true);
  }
  for (const k of 'wv') if (!可寫碑(k)) 畫.熄碑(k);
  for (const [j, k] of [...'abc'].entries()) if (找過(j)) 畫.移除物(k);
  if (主) for (const k of 'GMT') if (p.做[k]) 畫.移除物(k);
  畫.移除物('L'); 進度();
}
async function 換區(k, 去 = 門名(k)) {
  const 從 = S.進.區, 導 = k && 野.回家 && 野.導 === k;
  畫.設目標(null); 野收(); 野.等 = false;
  野.換區 = true;
  try { await 佈區(去, k ? 從 : 進門(去, 從) ? 從 : 中心()); }
  catch (e) {
    if (畫.世界()?.名 !== 從) throw e;
    字幕('門還沒打開', '等一下再試試看。'); 畫.入門(k || 進門(從, 去) || 'A'); return;
  } finally { 野.換區 = false; }
  野.接著帶 = 導; 野.回家 = false;
  字幕(去, 本區() ? '回來了！' : '這裡可以' + 各區()[去].互動.名 + '！', '#ffe08a', 1.5);
}
function 目標字(k) {
  if (門名(k)) return (野.回家 || 野.導 === k ? '前往' : '逛完再去') + 門名(k) + (野.回家 && 門名(k) !== 野.家 ? '，再回' + 野.家 : '');
  if (k === 'H') return 各區()[S.進.區].互動.名;
  if (k === 'T') return 待學().length ? '到寶箱旁練字' : '打開封印寶箱';
  return ({ G: '紫色光柱・' + 本章().機關, M: '藍色光柱・複習', E: '走到大門過關' })[k] || '趕走' + 本關().戰[+k - 1][0] + '・按寫字';
}
/* 每次用實際可走的格數找路。手動轉向時取消帶路，走到其他任務旁也能先做。 */
function 導覽(指定 = null, 帶 = false) {
  const 剩 = 剩下(), 回 = 回程();
  const 續 = 畫.帶路中() && 野.導 && (剩.includes(野.導) || 門名(野.導) || ['H', 'E'].includes(野.導));
  const k = 指定 || (續 ? 野.導 : 回 || (剩.length ? 畫.最近(剩) : 'E'));
  if (!k) return;
  if (k !== 野.標記 || !畫.有目標()) {
    野.標記 = k; 野.導 = null;
    畫.設目標(k, null, true, '123H'.includes(k) ? 4.6 : k === 'T' ? 5.1 : 門名(k) ? 1.15 : 1.8);
  }
  if (指定 || 帶 || 野.接著帶 || 自動) 野.回家 = !指定 && !!回;
  else if (!續 && 野.導 !== k) 野.回家 = false;
  const 名 = 各區()[S.進.區] ? S.進.區 + '　' : '';
  const 文 = 名 + (本區() ? (6 - 剩.length) + '／6　' : '') + 目標字(k);
  if ($('#標的 span').textContent !== 文) $('#標的 span').textContent = 文;
  if (測) window.墨.步 = 目標字(k);
  野.等 = '123'.includes(k);
  if (指定 || 帶 || 自動 || 野.接著帶) { 野.接著帶 = false; 野.導 = k; 畫.自走(); }
  return k;
}
async function 解封() {
  const p = S.進, 缺 = 待學();
  if (缺.length || p.單?.箱前?.n < p.單?.箱前?.列.length) {
    if (缺.length) await 話([['摺摺', `還差 ${缺.length} 個字：${缺.join('、')}。先跟我練，再聽寫！`]], false);
    const o = 單('箱前');
    if (!o.列.length) { o.列 = 缺; 存(); }
    for (let i = o.n; i < o.列.length; i++) {
      const c = o.列[i];
      await 寫到對(c, { 後: () => o.n = i + 1 });
    }
    if (待學().length) { delete p.單.箱前; 存(); return; }
  }
  await 聽寫([...本關().字]); await 開箱(本關(), () => { p.做.T = 1; delete p.聽; 進度(); });
  畫.移除物('T');
}
async function 做一件(k) {
  if (!本區() || S.進.做[k]) return;
  if (k === 'T') return 解封();
  if (k === 'G') await 做機關(本關()); else await 做暖身(本關());
  S.進.做[k] = 1; 畫.移除物(k); 進度();
}
const 探索鈕 = ['#標的', '#搖', '#圖小'];
async function 支線(f) {
  if (!野 || 野.忙 || 看中 || !畫.玩.可動) return;
  野.忙 = 畫.玩.忙 = true; 搖歸零(); 畫.玩.可動 = false;
  for (const s of ['#寫鈕', '#看', '#敵條', ...探索鈕]) 顯(s, 0);
  try { await f(); } finally {
    關板(); 野.忙 = 畫.玩.忙 = false;
    if (野.標 && $('#紙頁').hidden) {
      畫.玩.可動 = true; 探索鈕.forEach(s => 顯(s, 1)); 導覽(); 畫小圖();
    }
  }
}
function 附近() {
  const p = S.進, 門 = Object.keys(各區()[p.區]?.通 || {}).find(k => 畫.過門(k));
  if (門) return 支線(() => 換區(門));
  if (本區()) {
    for (const k of 'GM') if (!p.做[k] && 畫.近點(k) && (!畫.帶路中() || 野.導 === k)) return 支線(() => 做一件(k));
    if (!p.做.T && 畫.靠近('T', 5.5)) {
      const 缺 = 待學(), 文 = 缺.length ? `還差 ${缺.length} 字：${缺.join('')}　跟摺摺練` : '打開封印寶箱';
      if (野.導 === 'T' && (自動 || !缺.length)) return 支線(() => 做一件('T'));
      return 看鈕(文, () => 支線(() => 做一件('T')));
    }
    if (畫.靠近('E', 2.3)) {
      if (!剩下().length) return 野.出();
      if (野.近 !== 'E') 字幕('大門還沒開', '還有 ' + 剩下().length + ' 件事，跟著光點走吧！');
      野.近 = 'E';
    } else 野.近 = null;
  }
  const n = 畫.近物(), 碑 = !n && 畫.近碑(), 點 = 各區()[p.區]?.互動, 近寫處 = 點 && 畫.靠近('H', 5.6);
  /* 從地圖說要去寫字處：走到了就先給寫字鈕，離開以後才換回石碑和小發現 */
  if (野.找寫 === 1 && 近寫處) 野.找寫 = 2; else if (野.找寫 === 2 && !近寫處) 野.找寫 = 0;
  const 寫鈕 = () => 看鈕((S.點亮[區址(p.區)] ? '再寫一次・' : '寫字・') + 點.名, () => 支線(() => 寫場景(點)));
  if (野.找寫 === 2) return 寫鈕();
  if (n) 看鈕('看一看', () => 發現(n));
  else if (碑) 看鈕('詞語石碑', () => 寫碑(碑));
  else if (近寫處) 寫鈕();
  else 顯('#看', 0);
}
function 看鈕(文, f) {
  const b = $('#看'); b.textContent = 文; b.onclick = f; b.hidden = 自動 || !$('#院圖').hidden;   /* 地圖攤開時先收起來，才不會疊在一起 */
}
/* 一個走路迴圈管六件事，切區也不回到選單。 */
async function 探索(關) {
  const p = S.進, 做 = p.做;
  if (!做.開場) { 旁話(關.開場); 做.開場 = 1; 進度(); }
  if (做.E) return;
  let 上次 = 畫.時(); 野.標 = 畫.玩.可動 = true;
  探索鈕.forEach(s => 顯(s, 1));
  const 出口 = new Promise(r => 野.出 = r);
  const 看守 = () => {
    const 現在 = 畫.時(), 經過 = 現在 - 上次; 上次 = 現在;
    if (野.忙 || 看中 || !畫.玩.可動 || !$('#紙頁').hidden) return;
    人(經過 * .6); /* 寫字和播動畫時不用再估一次走路時間 */
    if (!做.途中 && 做.G && 做.M && 做[1]) { 做.途中 = 1; 旁話(關.途中); 進度(); }
    if (!剩下().length && !做.補考) {
      支線(async () => { await 普通補考('補考'); p.補序 = S.R.序; 做.補考 = 1; 進度(); }); return;
    }
    導覽(); 畫小圖(); 野看(); if (!野.忙) 附近();
  };
  野.倒 = i => { if (i < 3) { 做[i + 1] = 1; 進度(); } };
  看守(); const 表 = setInterval(看守, 120); await 出口; clearInterval(表);
  畫.設目標(null); 畫.玩.可動 = 野.標 = false; 野收(); 收旁(); 搖歸零();
  for (const s of [...探索鈕, '#看']) 顯(s, 0);
  /* 出門前只補這一關寫錯、補考還沒考到或之後又錯的；以前欠的、重玩別關錯的留給首頁和下一關（很早的存檔沒有補序，照舊全補），不會一次考一大批 */
  const 新 = 欠().filter(c => p.新錯 ? p.新錯.includes(c) : p.補序 === undefined ? !(p.補過 || []).includes(c) : 計.錯字.includes(c) && (!(p.補過 || []).includes(c) || S.R.字[c].seq > p.補序));
  if (新.length || 發欠().some(c => !p.發新 || p.發新.includes(c)) || p.單?.門前) await 普通補考('門前', 新);
  await 話(關.收尾未 && !S.點亮[區址(關.景)] ? [關.收尾未, ...關.收尾.slice(1)] : 關.收尾); 做.E = 1; 進度();
}
/* 詞語石碑：看注音把兩個字的詞寫回去，寫對就放出詞語魔法 */
async function 寫碑(k) {
  if (!野 || 野.忙 || 看中 || !畫.玩.可動 || 畫.近碑() !== k) return; const id = 區鍵(k), 號 = 記號(k), 知 = new Set([...可用(), ...(本關().字 || '')]); let w = [...(S.進.碑?.[id] || '')].length === 2 && [...S.進.碑[id]].every(材) ? S.進.碑[id] : '';
  /* 本關指定的兩座碑仍先續寫舊題。借道時保留依學習範圍選詞的規則。 */
  const 指定 = 本區() && 本關().碑詞?.[k === 'w' ? 0 : 1];
  if (!w && 指定 && [...指定].every(c => 知.has(c) && 資(c))) {
    w = 指定; (S.進.碑 ??= {})[id] = w; 存();
  }
  if (!w) { const a = [...new Set([...知].flatMap(c => 資(c)?.詞 || []).concat('風雨', '火光', '姊妹', '你們'))].filter(x => (合音.has(x) || '風雨火光姊妹你們'.includes(x)) && x[0] !== x[1] && [...x].every(c => 知.has(c))), 生 = a.filter(x => [...x].some(c => 本關().字.includes(c))), 他 = ['w', 'v'].flatMap(j => [S.進.碑?.[區鍵(j)], S.碑[記號(j)]]), 選 = l => 洗牌(l).find(x => !他.includes(x)); w = 選(生) || 選(a); if (!w) { 字幕('石碑還在睡覺', '多學幾個字再來看看', '#ffe08a', 1.6); return; } (S.進.碑 ??= {})[id] = w; 存(); }
  await 支線(async () => { await 話([['旁白', '石碑上少了兩個字。把這個詞寫回去吧！']], false); const 位 = S.進.碑位 ??= {}; for (const [i, c] of [...w].entries()) { if (i < (位[id] || 0)) continue; await 寫到對(c, { 收: false, 題: 碑題(w, i), 藏: [...w].slice(i).join(''), 念: `${w}的${c}`, 源: { w, i }, 後: () => 位[id] = i + 1 }); 近寫.push(c); } 關板();
    /* 舊檔或重玩可能在另一關領過同一碑。保留未完成的字，寫完仍可看演出。 */
    const [甲, 乙] = [...w].map(材), 已領 = 有碑(k);
    if (!已領) {
      S.詞[w] = (S.詞[w] || 0) + 1; S.碑[號] = w;
      S.進.魔 = 魔 = Math.min(100, 魔 + 25); S.進.心 = 心 = Math.min(滿心(), 心 + 1);
    }
    delete S.進.碑[id]; delete 位[id]; 畫.熄碑(k); 存(); 畫頂();
    const t = 詞技(w, 甲.屬, 乙, 查合(甲.屬, 乙.屬)); 字幕(`「${w}」！`, 已領 ? '石碑上的字寫好啦！' : '石碑亮了　魔力 +25、心補回一顆', t.色, 2.4); 音.響('發現'); 音.念(w); const b = 畫.合體(null, t, 甲.屬, 乙.屬, [...w].map(c => 取字(c)?.s)); await b.中了; 音.屬響(乙.屬, .9); await b.完; });
}
/* 石碑寫到一半離開：回來補寫時，還是用整個詞的題目，下一格也要遮住 */
const 續碑 = c => {
  const 題 = (w, i) => ({ 題: 碑題(w, i), 藏: [...w].slice(i).join(''), 念: `${w}的${c}` }), 源 = S.進.補源;
  if (源 === null) return {};   /* 不是石碑的題目 */
  if (源 && [...源.w][源.i] === c && [...源.w].every(材)) return 題(源.w, 源.i);
  /* 舊存檔沒記是哪一座：只有一座對得上就用它，不只一座就全部遮住 */
  const 候 = Object.entries(S.進.碑 || {}).filter(([id, w]) => { const i = (S.進.碑位?.[id] || 0) - 1; return i >= 0 && [...w][i] === c && [...w].every(材); });
  return 候.length === 1 ? 題(候[0][1], S.進.碑位[候[0][0]] - 1) : 候.length ? { 藏: 候.map(x => x[1]).join('') } : {};
};
/* 唸起來一樣的詞不只一個：給一句意思，才知道是哪一個 */
const 詞意 = { 枝葉: '長在大樹上，密密的一片，可以遮太陽', 樹葉: '秋天會變黃，一片一片飄下來', 花園: '種了好多漂亮植物的地方', 上課: '老師開始教大家了', 世界: '地球上所有的地方', 助手: '在旁邊幫忙做事的人', 問題: '不懂的時候，向老師提出來的', 回憶: '想起以前的事', 城市: '很多高樓、很多人的地方', 家人: '爸爸、媽媽、兄弟姊妹', 寶玉: '很珍貴，綠綠的，可以做手環', 寶石: '亮晶晶、很珍貴，可以做戒指', 山洞: '熊冬天睡覺的地方', 山羊: '有鬍子、很會爬高的動物', 岩石: '又大又硬，海邊常常看到', 布袋: '裝東西用的，軟軟的', 幫助: '別人有困難，伸手出力', 忘記: '想不起來了', 恆心: '一直做，不放棄', 打鼓: '咚咚咚，用棒子敲的樂器', 把手: '開門的時候，握住的地方', 教室: '在學校裡讀書的房間', 是非: '對和錯', 晴天: '有太陽，沒有下雨', 樹木: '公園裡一棵一棵的，有葉子', 樹枝: '小鳥喜歡停在上面', 歷史: '很久以前發生的事', 河流: '彎彎曲曲，一直往大海跑', 清晨: '太陽剛出來的時候', 清醒: '睡飽了，一點也不想睡', 甜蜜: '像吃糖一樣，很幸福', 第一: '跑得最快，拿到金牌', 細心: '做事很仔細，不會漏掉', 茶葉: '泡在熱水裡，喝起來香香的', 蜜蜂: '嗡嗡嗡，會採花粉的昆蟲', 記憶: '腦袋裡留住的事情', 說話: '開口告訴別人', 課本: '上學要帶的書', 軍人: '保護國家的阿兵哥', 運輸: '用車子、船把東西送過去', 開花: '春天，植物最漂亮的時候', 電話: '可以和遠方的外婆聊天', 風車: '一吹就會轉的東西', 馬路: '車子走的地方，要看紅綠燈' };
const 意示 = w => 詞意[w] ? `<br><small>${詞意[w]}</small>` : '';
const 碑示 = (w, k) => {
  const 提 = 本章()?.碑示?.[w]?.[k];
  return 提 ? `<br><small>${提}</small>` : 意示(w);
};
const 碑題 = (w, k) => `<b style="color:var(--金)">詞語石碑　第 ${k + 1} 個字</b>　${[...w].map((x, i) => i < k ? x : `<b class="空">${注音(材(x).音)}</b>`).join('')}${形示({ 字: w[k] })}${碑示(w, k)}`;
/* 小地圖（探索時跟著位置和選定路線更新） */
function 畫小圖() {
  const m = 畫.地圖資(), e = $('#圖小'); if (!m || e.hidden) return; const g = e.getContext('2d'), s = Math.min(e.width / (m.列 + .6), (e.height - 50) / (m.行 + .6)), ox = (e.width - s * m.列) / 2 + s / 2, oy = (e.height - 50 - s * (m.行 - 1)) / 2, X = c => ox + c * s, Y = r => oy + r * s, 點 = (c, r, 色, 大 = .3) => { g.fillStyle = 色; g.beginPath(); g.arc(X(c), Y(r), s * 大, 0, 7); g.fill(); };
  g.clearRect(0, 0, e.width, e.height); g.fillStyle = 'rgba(150,180,230,.42)'; m.圖.forEach((l, r) => [...l].forEach((k, c) => { if (k !== ' ') g.fillRect(X(c) - s * .5, Y(r) - s * .5, s - 1, s - 1); }));
  for (const k of 'abc') if (m.在[k] && m.有物(k)) 點(...m.在[k][0], '#ffe9a0', .2);
  for (const k of 'wv') if (m.在[k] && 可寫碑(k)) 點(...m.在[k][0], '#ffb13d');
  for (const [k, 色] of [['G', '#c79bff'], ['M', '#6ff2e4'], ['T', '#fff291']]) if (m.在[k] && m.有物(k)) 點(...m.在[k][0], 色);
  if (m.在.E) 點(...m.在.E[0], 剩下().length ? '#788197' : '#a4fc77', .4);
  for (const x of 野敵()) 點(x.E.本[0] / 5, x.E.本[1] / 5, x.野生 ? '#fa968a' : '#ff5040', x.野生 ? .23 : .35);
  for (const [c,r] of m.在.R || []) 點(c, r, m.架閉 ? '#6b4550' : '#9aff9e', .38);
  if (m.在.H) {
    const [c, r] = m.在.H[0]; g.fillStyle = S.點亮[區址(m.名)] ? '#93ffe1' : '#ff9fd9'; g.textAlign = 'center'; g.font = 'bold 32px sans-serif';
    g.fillText('✦', X(c), Y(r) + 11);
  }
  for (const k of Object.keys(各區()[m.名]?.通 || {})) if (m.在[k]) {
    const [c, r] = m.在[k][0]; g.fillStyle = '#ffde9c'; g.fillRect(X(c) - 12, Y(r) - 12, 24, 24);
    const 去 = 各區()[m.名].通[k][0];
    g.fillStyle = '#231e3c'; g.font = 'bold 22px sans-serif'; g.textAlign = 'center'; g.fillText(各區()[去].簡稱 || 去[0], X(c), Y(r) + 8);
  }
  if (m.標) { g.strokeStyle = '#fff'; g.lineWidth = 3; g.beginPath(); g.arc(X(m.標[0]), Y(m.標[1]), s * (.5 + Math.sin(Date.now() / 250) * .1), 0, 7); g.stroke(); }
  e.dataset.zone = m.名;
  if (野?.家) {
    g.fillStyle = '#ffde9c'; g.textAlign = 'center'; g.font = 'bold 28px sans-serif';
    g.fillText('點我選路線', e.width / 2, e.height - 16);
  }
  g.save(); g.translate(X(m.x), Y(m.z)); g.rotate(-m.yaw); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(0, -s * .55); g.lineTo(s * .36, s * .42); g.lineTo(0, s * .2); g.lineTo(-s * .36, s * .42); g.fill(); g.restore();
}
const 庭記 = [['紙風車', '風停了，它還在轉。摺摺偷偷吹了一口氣。'], ['月光花', '把手放近一點，花瓣就會亮起來。'], ['腳印', '小小的腳印從花台一路跑上了天空。']];
let 看中 = false;
async function 發現(k) {
  if (看中 || !k || 野.忙 || 畫.近物() !== k || !畫.玩.可動) return;
  const i = 'abc'.indexOf(k), d = (本區() ? 本關().發現 : 本章().關[所屬關(S.進.區) - 1]?.發現 || 庭記)[i];
  if (!d || 找過(i)) return;
  看中 = true; 畫.玩.可動 = false; 顯('#看', 0); 搖歸零(); 畫.移除物(k); 音.響('發現');
  S.發現[小記(i)] = 1; S.進.魔 = 魔 = Math.min(100, 魔 + 10); 畫頂(); 存();
  await 話([['旁白', `【${d[0]}】${d[1]}`]], false);
  字幕('小發現！', `魔力 +10・這一區找到 ${[0, 1, 2].filter(j => 找過(j)).length}／3`);
  畫.玩.可動 = true; if (自動) 畫.自走(); 看中 = false;
}
function 展圖() {
  const 區 = S.進.區, 圖 = $('#院圖');
  if (!野?.家 || 野.忙 || 看中 || !畫.玩.可動) return;
  if (!圖.hidden) { 圖.hidden = true; return; }
  畫.轉頭(0, 0); 搖歸零();
  const 家 = 本區(), 件 = 剩下();
  圖.dataset.chapter = S.進.章;
  圖.innerHTML = `<header><b>${各區()[區] ? 區 : 本關().名}</b><button>收起地圖</button></header><span>紅點是怪物，橘點是石碑，白圈是目標。</span>`;
  圖.querySelector('header button').onclick = () => 圖.hidden = true;
  if (家) {
    const 路 = document.createElement('div'); 路.className = '路線';
    for (const k of 六件) {
      const b = document.createElement('button'); b.disabled = !件.includes(k);
      b.textContent = (b.disabled ? '✓ ' : '') + ({ G: '機關', M: '複習', T: '寶箱' }[k] || '怪物 ' + k);
      b.onclick = () => { 圖.hidden = true; 導覽(k); }; 路.append(b);
    }
    圖.append(路);
  } else {
    const 字 = document.createElement('span'); 字.textContent = '回' + 野.家 + '繼續冒險，還有 ' + 件.length + ' 件事。'; 圖.append(字);
  }
  if (各區()[區]) {
    const 寫 = document.createElement('button'); 寫.className = '寫處';
    寫.textContent = '✦ 帶我去' + 各區()[區].互動.名 + (S.點亮[區址(區)] ? '　✓ ' + S.點亮[區址(區)] : '');
    寫.onclick = () => { 圖.hidden = true; 野.找寫 = 1; 導覽('H'); }; 圖.append(寫);
    const 分組 = 名 => {
      const 題 = document.createElement('strong'), 列 = document.createElement('div');
      題.textContent = 名; 列.className = '院路'; 圖.append(題, 列); return 列;
    };
    const 門 = 分組('走到門口');
    if (Object.keys(各區()[區].通).length === 4) 門.style.gridTemplateColumns = 'repeat(2,1fr)';
    for (const [k, [名]] of Object.entries(各區()[區].通)) {
      const b = document.createElement('button'); b.textContent = '去' + 名;
      const 記 = document.createElement('small'); 記.textContent = 足跡()[區址(名)] ? '走過了' : '沒去過'; b.append(記);
      b.onclick = () => { 圖.hidden = true; 導覽(k); }; 門.append(b);
    }
    const 傳 = 分組('傳送　✦ 已寫過　・　小發現');
    for (const 名 of Object.keys(各區())) {
      const b = document.createElement('button'); b.dataset.to = 名; b.disabled = 區 === 名;
      const 數 = [0, 1, 2].filter(i => 找過(i, 名)).length;
      b.innerHTML = `${名}<small>${S.點亮[區址(名)] ? '✦ ' : ''}${b.disabled ? '在這裡' : 名 === 野.家 ? '本關' : 足跡()[區址(名)] ? '走過了' : '沒去過'}　${數}/3</small>`;
      b.onclick = () => { 圖.hidden = true; if (區 === S.進.區 && !S.進.待發) 支線(() => 換區(null, 名)); }; 傳.append(b);
    }
  }
  圖.hidden = false; 圖.scrollTop = 0; 顯('#看', 0);
}
let 搖歸零 = () => { };
function 接操作() {
  const j = $('#搖'), n = j.querySelector('i'); let id = null; const 動 = e => { const r = j.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * 2 - 1, y = (e.clientY - r.top) / r.height * 2 - 1, l = Math.max(1, Math.hypot(x, y)); 畫.玩.mx = x / l; 畫.玩.my = -y / l; n.style.transform = `translate(${x / l * 42}px,${y / l * 42}px)`; }; 搖歸零 = () => { id = null; 畫.玩.mx = 畫.玩.my = 0; n.style.transform = ''; };
  j.addEventListener('pointerdown', e => { id = e.pointerId; try { j.setPointerCapture(id); } catch { } 動(e); }); j.addEventListener('pointermove', e => e.pointerId === id && 動(e)); for (const t of ['pointerup', 'pointercancel']) j.addEventListener(t, e => e.pointerId === id && 搖歸零());
  const c = $('#景'); let v = null; c.addEventListener('pointerdown', e => { v = [e.pointerId, e.clientX, e.clientY]; try { c.setPointerCapture(e.pointerId); } catch { } }); c.addEventListener('pointermove', e => { if (!v || v[0] !== e.pointerId) return; /* 往哪滑就看哪（使用者 2027-01-02） */ 畫.轉頭((e.clientX - v[1]) * .0042, (e.clientY - v[2]) * .0032); v[1] = e.clientX; v[2] = e.clientY; }); for (const t of ['pointerup', 'pointercancel']) c.addEventListener(t, () => v = null);
  const K = {}; const 鍵 = () => { 畫.玩.mx = (K.KeyD || K.ArrowRight ? 1 : 0) - (K.KeyA || K.ArrowLeft ? 1 : 0); 畫.玩.my = (K.KeyW || K.ArrowUp ? 1 : 0) - (K.KeyS || K.ArrowDown ? 1 : 0); }; addEventListener('keydown', e => { if (/INPUT|TEXTAREA/.test(e.target.tagName)) return; K[e.code] = 1; 鍵(); }); addEventListener('keyup', e => { K[e.code] = 0; 鍵(); });
  $('#寫鈕').onclick = () => { 音.響('鈕'); 野寫(); }; $('#圖小').onclick = 展圖; $('#帶路').onclick = () => { 音.響('鈕'); if (野?.家) { 野.導 = null; 導覽(null, true); } else 畫.自走(); }; addEventListener('resize', () => { 畫.尺寸(); if (!$('#寫').hidden) { 讓位(); 量板(); } }); for (const t of ['gesturestart', 'dblclick', 'contextmenu']) document.addEventListener(t, e => e.preventDefault()); addEventListener('touchmove', e => { if (!e.target.closest('#紙頁,#院圖')) e.preventDefault(); }, { passive: false });
  addEventListener('pointerdown', () => { 音.解鎖(); }, { capture: true }); let t0 = Date.now(); setInterval(() => { const t = Date.now(), d = (t - t0) / 1000; t0 = t; if (!document.hidden && d < 15 && S && !$('#頂').hidden) { S.秒 += d; const x = S.R.每日[今天()] ??= { n: 0, ok: 0, 秒: 0 }; x.秒 = (x.秒 || 0) + d; if (S.進.步 || S.進.計) S.進.秒 = (S.進.秒 || 0) + d; } }, 5000); addEventListener('pagehide', () => S && 存()); document.addEventListener('visibilitychange', () => { if (document.hidden) { S && 存(); 音.靜(); 搖歸零(); } });
}

/* ---------- 寫字 ---------- */
let 板; const 說 = (t, c = '') => { $('#寫 .說').innerHTML = t ? `<span class="${c}">${t}</span>` : ''; if (藏字) 遮(藏字); };
/* 正在考的字，畫面上別的地方也不能寫出來：按鈕、機關名、敵人名、弱點、門牌都先換成注音，寫完再換回來 */
let 藏字 = '', 藏著 = []; const 藏音 = c => c === '重' ? 'ㄔㄨㄥˊ' : 材(c).音;
function 遮(cs) {
  藏字 = cs; 畫.遮牌(cs); const 有 = t => [...cs].some(c => t.includes(c));
  for (const 根 of document.querySelectorAll('#寫 .題,#寫 .說,#寫 .鈕列,#敵條,#我,#標的,#旁話,#鑑訊,#卡,#寫鈕,#看,#字幕,#紙頁')) {
    const W = document.createTreeWalker(根, NodeFilter.SHOW_TEXT), 列 = []; while (W.nextNode()) if (有(W.currentNode.data)) 列.push(W.currentNode);
    for (const n of 列) { const e = document.createElement('span'); e.className = '藏'; for (const x of n.data) 有(x) ? e.insertAdjacentHTML('beforeend', 藏音(x) ? 注音(藏音(x)) : '〇') : e.append(x); n.replaceWith(e); 藏著.push([e, n]); }
  }
}
function 揭() { 藏字 = ''; 畫.遮牌(''); for (const [e, n] of 藏著) if (e.parentNode) e.replaceWith(n); 藏著 = []; }
const 直 = () => innerHeight > innerWidth;
const 開板 = 題 => { 幕號++; $('#字幕').classList.remove('現'); $('#寫').classList.remove('解'); 顯('#寫', 1); $('#寫 .題').innerHTML = 題; $('#寫 .鈕列').innerHTML = ''; 說(''); if (藏字) 遮(藏字); 讓位(); 量板(); };
const 讓位 = () => 直() ? 畫.構圖(0, -.24) : 畫.構圖(S.設定.左手 ? .24 : -.24, 0);
/* 橫向：依題頭和按鈕的實際高度縮放方格，不蓋到上排、不超出下緣 */
function 量板() { const e = $('#寫'); if (e.hidden) return; if (直()) { e.style.width = ''; return; } for (let i = 0; i < 2; i++) { const 題 = e.querySelector('.題').offsetHeight, 列 = Math.max(48, e.querySelector('.鈕列').offsetHeight); e.style.width = Math.max(220, Math.min(innerWidth * .5, innerHeight - 70 - 12 - 題 - 列 - 18)) + 'px'; } }
const 關板 = () => { 板.關(); 顯('#寫', 0); 說(''); 畫.構圖(0, 0); 鈕(''); };
function 鈕(模, 話句 = '') { const 列 = $('#寫 .鈕列'); 列.innerHTML = 模 === '寫' ? '<button id="聽">聽題目</button><button id="提示">想不起來</button><button id="重寫">整個重寫</button>' : 模 === '描' ? '<button id="聽">聽一聽</button><button id="再看">再看一次筆順</button>' : ''; const f = (s, g) => { const b = 列.querySelector(s); if (b) b.onclick = () => { 音.響('鈕'); g(); }; }; f('#聽', () => 音.念(話句, true)); f('#提示', () => 板.提示(!!練 || S.進.章 !== 3 && S.進.章 !== 4)); f('#重寫', () => 板.重寫()); 量板(); return f; }
/* 機器人寫一個字：真的一筆一筆交給判定 */
async function 機寫(c, 模) { const m = 取字(c).m, 錯 = 模 !== '描' && Math.random() < (+參.get('err') || .14) && m.length > 1 ? Math.floor(Math.random() * (m.length - 1)) : -1, j = () => (Math.random() - .5) * (模 === '描' ? 26 : 44); let 錯過 = false, n = 0, 前 = -1, 次 = 0; while (板.可寫 && 次++ < m.length * 4 + 20) { /* 跟著 判.i 走：可能會退回前一筆 */ const i = 板.判.i; if (i !== 前) { await 停(.05); 前 = i; n = 0; if (!板.可寫) break; } if (i === 錯 && !錯過) { 錯過 = true; 板.交筆(m[i + 1].map(([x, y]) => [x + j(), y + j()])); continue; } n++; { const a = j(), b = j(), q = n > 3 ? 0 : 1; 板.交筆(m[i].map(([x, y]) => [x + a * q + j() * .25 * q, y + b * q + j() * .25 * q])); } } }
async function 等寫(c, 模, 色, 只 = null) { const p = 板.寫(c, 模, 色, 只); 人(模 === '描' ? 1.5 + 取字(c).m.length * 1.7 : 4 + 取字(c).m.length * 1.6); if (自動) 機寫(c, 模); const r = await p; 計.寫++; return r; }
/* 姊、姐都通用：只看句子分不出要寫哪一個，題目講清楚 */
const 形示 = q => q.字 === '姊' ? '<small style="white-space:nowrap">（不是右邊寫「且」的那個）</small>' : '';
const 題文 = q => `${注音(q.音)}　${形示(q)}${q.句 ? 填(q.句, `<b class="空">${注音(q.音)}</b>`) : q.詞[0].length > 1 ? q.詞.slice(0, 3).map(w => w.split(q.字).join('<b class="空">　</b>')).join('、') : `一共 ${取字(q.字).m.length} 筆，開頭是 ${字圖(q.字, i => i < Math.ceil(取字(q.字).m.length * .35) ? '#fff3d6' : null, 54)}`}`;
const 題念 = q => q.句 ? q.句 : `${q.詞[0]}的${q.字}`;
/* 考默寫。回傳結果；寫錯會馬上看到正確筆順和解說 */
export async function 考寫(c, { 型 = '默寫', 收 = true, 模 = '默', 題 = '', 念 = '', 後 = null, 藏 = '' } = {}) {   /* 藏：同一題裡還沒寫的字（兩個字的詞） */
  const q = 材(c), 色 = 屬性表[q.屬].色; 開板(題 || 題文(q)); 念 ||= 題念(q); 學到(c); 鈕('寫', 念); if (型 !== '發' && 模 !== '環') { 遮(藏 || c); 量板(); } 音.念(念); const r = await 等寫(c, 模, 色), 剩字 = 藏.replace(c, ''); 揭(); if (剩字) 遮(剩字); 鈕(''); if (型 === '補寫' && !r.對 && !r.提示 && !r.錯.順序 && !r.錯.方向 && !r.錯.連筆 && !r.錯.轉折) { r.對 = true; r.級 = 1; } 記(c, r.對, 型, r.錯處); if (r.對 && 型 === '默寫' && 模 === '默') 收靈(c); 後?.(r);   /* 後：跟成績同時存進度，這時離開也不會重算一次 */
  if (r.級) { 音.響(r.級 === 3 ? '完美' : '對'); const 名 = ['', '成功！', '漂亮！', '完美！'][r.級]; 說(`${名}　工整 ${r.工整} 分`, '教'); await 停(.75); } else await 解說(c, r);
  if (收) 關板(); return r;
}
/* 結局寫名字的題目（離開再回來補寫也用同一個） */
const 名題 = (關, i) => ({ 題: `<b style="color:var(--金)">把他的名字寫回來　第 ${i + 1} 個字</b>　${注音(資(關.終.字[i]).音)}　${關.終.提[i]}`, 念: 關.終.念[i] });
/* 補對的那一刻就把「還沒補」清掉，成功畫面還在時離開也不用再寫一次 */
const 補好 = r => { if (r.對 && !練) { delete S.進.補寫中; delete S.進.補源; 存(); } };
/* 一定要自己寫對才往下：寫錯先看解說、描一次，再不看自己寫。回傳第一次的結果 */
export async function 寫到對(c, o = {}) { 
  if (!練 && 野?.家 && 本關().字.includes(c) && !已見(c)) {
    await 描練(c, '先學這個字，等一下自己寫'); 關板(); 學到(c); 存();
  }
  const 首次 = await 考寫(c, { ...o, 後: r => { if (!r.對 && !練) { S.進.補寫中 = c; S.進.補源 = o.源 || null; } o.後?.(r); if (!練) 存(); } }); let r = 首次; while (!r.對) { await 描練(c); r = await 考寫(c, { ...o, 後: 補好, 型: '補寫', 模: '默', 題: o.念 ? o.題 : '' }); } if (!練 && S.進.補寫中) { delete S.進.補寫中; 存(); } return 首次.對 ? 首次 : { ...首次, 級: 1, 補: true }; }
async function 描練(c, 話句 = '照著描，等一下不看再寫一次') { const q = 材(c), 色 = 屬性表[q.屬].色; 開板(`<b style="color:var(--金)">先描一次「${c}」</b>　${注音(q.音)}<br><small>${話句}</small>`); await 板.示範(c, 色, 1.1); await 等寫(c, '描', 色); 說('描好了！', '教'); await 停(.4); }
async function 解說(c, r) {
  const d = 取字(c), q = 材(c); 音.響('錯'); $('#寫').classList.add('解'); $('#寫 .題').innerHTML = `<b style="color:var(--金)">「${c}」的正確筆順</b>　${r.錯處 ? `剛才：${r.錯處}` : ''}<div class="順列">${d.m.length <= 12 ? d.m.map((m, i) => `<figure>${字圖(c, j => j < i ? 'rgba(255,255,255,.55)' : j === i ? '#ffb13d' : null, 34)}<br>${i + 1} ${筆名(m)}</figure>`).join('') : `一共 ${d.m.length} 筆，看示範`}</div>`; if (藏字) 遮(藏字); 量板();
  說(''); 人(7 + d.m.length * .5); await 板.示範(c, 屬性表[q.屬].色, 1.25); const 列 = $('#寫 .鈕列'); 列.innerHTML = '<button id="再播">再看一次</button><button class="主" id="懂">我知道了</button>'; if (藏字) 遮(藏字); 量板(); 列.querySelector('#再播').onclick = () => 板.示範(c, 屬性表[q.屬].色); if (自動) await 停(.1); else await 點擊(列.querySelector('#懂')); 列.innerHTML = '';
}
/* 教一個新字：示範→描寫→自己默寫→施一次法 */
export async function 教(c, 第, 共, 後 = null) {
  const q = 資(c), 色 = 屬性表[q.屬].色; 開板(`<span style="color:${色};font-weight:700">新咒語 ${第}／${共}</span>　<span class="大字">${c}</span>　${注音(q.音)}　${q.詞.join('、')}`); 鈕(''); 音.念(`${c}，${q.詞.join('，')}`); 說(`看仔細，「${c}」有 ${取字(c).m.length} 筆`, '教'); 人(2); await 板.示範(c, 色, .95);
  for (let 完 = false; !完;) { const f = 鈕('描', `${c}，${q.詞.join('，')}`); let 再 = false; f('#再看', () => { 再 = true; const g = 板.完; 板.完 = null; g?.(null); }); 說(''); if (!$('#寫 .題 .換')) { $('#寫 .題').insertAdjacentHTML('beforeend', '<br><small class="換">換你了！從亮點開始，照著描一次</small>'); 量板(); } const r = await 等寫(c, '描', 色); if (再) await 板.示範(c, 色); else 完 = true; }
  音.響('對'); await 停(.45); $('#寫 .題').innerHTML = `<b style="color:var(--金)">不看，自己寫一次！</b>　${題文(q)}`; 鈕('寫', 題念(q)); 說(''); 遮(c); 量板(); const r = await 等寫(c, '默', 色); 揭(); 鈕(''); 記(c, r.對, '默寫', r.錯處); if (r.對) 收靈(c); if (!S.教過.includes(c)) S.教過.push(c); if (!練) 險學(c); 後?.(); 存();
  if (r.級) { 音.響(r.級 === 3 ? '完美' : '對'); 說(`${['', '成功！', '漂亮！', '完美！'][r.級]}　工整 ${r.工整} 分`, '教'); await 停(.6); } else await 解說(c, r);
  關板(); 字幕(q.招, q.述, 色, 1.9); 音.響('施'); 音.字響(c, .9, .2); const a = 畫.施法(null, { 字: c, 描: 取字(c).s, 屬: q.屬, 形: q.形, 級: Math.max(1, r.級) }); await a.中了; 音.屬響(q.屬, 音.有字音(c) ? .35 : .8); await a.完; 存(); return r;
}

/* ---------- 選擇題 ---------- */
/* ---------- 戰鬥 ---------- */
const 本章 = () => 章們[S.進.章], 本關 = () => 本章().關[S.進.關 - 1];
let 近寫 = [], 連 = 0;
const 避近 = n => 近寫.slice(-Math.min(n, Math.max(0, S.教過.length - 4)));
/* 雙字大招：題目和朗讀都用整個詞，不沿用單字的例句 */
function 大招題(w, k) { const 藏 = [...w].slice(k).join(''); if (!合音.has(w)) return { 藏 }; return { 藏, 題: `<b style="color:var(--金)">雙字大招　第 ${k + 1} 個字</b>　${[...w].map((x, i) => i < k ? x : `<b class="空">${注音(資(x).音)}</b>`).join('')}${形示({ 字: w[k] })}${意示(w)}`, 念: `${w}的${w[k]}` }; }
function 大招詞() { const 池 = S.進.首 ? 章字() : 可用(), 教 = new Set(池), a = 池.flatMap(c => 資(c)?.詞 || []).filter(w => 合音.has(w) && [...w].every(x => 教.has(x))); const 弱 = w => [...w].reduce((s, c) => s + (S.R.字[c]?.learned ? 0 : 1) + (S.R.字[c]?.ng ? 1 : 0), 0); const b = 洗牌([...new Set(a)]).filter(w => w !== 大招詞.前).sort((p, q) => 弱(q) - 弱(p)); return 大招詞.前 = b[0] || a[0] || (x => x.length > 1 ? x : 選字(2, [], 池, true))(選字(2, 避近(2), 池, true)).join(''); }
/* 魔力滿了才有；學過的字湊不出兩個就先不給 */
const 可大 = () => { if (魔 < 100) return null; const w = 大招詞(); return [...w].length === 2 ? w : null; };
async function 選卡(手, 敵弱, 逼) {
  const e = $('#卡'), 大 = 可大(); e.innerHTML = 手.map((c, i) => { const q = 資(c), A = 屬性表[q.屬]; return `<button class="咒" data-i="${i}" style="--c:${A.色}" ${逼 >= 0 && 逼 !== i ? 'disabled' : ''}><span class="屬">${q.屬}屬性　${q.屬 === 敵弱 ? '<span class="弱">弱點</span>' : ''}${逼 === i ? '<span class="弱">一定要用</span>' : ''}</span><span class="句">${q.句 ? 填(q.句, `<b class="空">${注音(q.音)}</b>`) + 形示(q) : 題文(q)}</span></button>`; }).join('') + (大 ? `<button class="咒 大" data-i="大" style="--c:#ffe08a"><span class="屬">${合音.has(大) ? '雙字大招' : '大招：連寫兩題'}</span><span class="句">${[...大].map(c => `<b class="空">${注音(資(c).音)}</b>`).join('')}<br>連寫兩個字，傷害加倍</span></button>` : ''); 遮(手.join('') + (大 || '')); 顯('#卡', 1); 人(5); let r; if (自動) { await 停(.1); r = 大 ? '大' : 逼 >= 0 ? 逼 : Math.floor(Math.random() * 手.length); } else r = await new Promise(f => e.onclick = ev => { const b = ev.target.closest('.咒'); if (b && !b.disabled) f(b.dataset.i); }); e.onclick = null; 揭(); 顯('#卡', 0); 音.響('鈕'); return r === '大' ? 大 : +r;
}
/* 戰鬥進度：血量、回合、寫過的字、還沒擋的攻擊、魔力一起存，重開不能跳過 */
const 存戰 = 狀 => { if ('場' in 狀) { if (狀.場 >= 0) { const 用 = { ...狀.用 }, t = 狀.待[0]; if (t && !t.大 && !t.自 && 用[t.字] && --用[t.字] < 1) delete 用[t.字]; S.進.敵[狀.場] = { 血: 狀.血 / 狀.滿, 用, 次: 狀.次, 日: 今天() }; if (狀.場 < 3 && 狀.血 <= 0) S.進.做[狀.場 + 1] = 1; }   /* 還沒飛出去就離開：這個字不算用過 */ S.進.盾 = 狀.盾; S.進.魔 = 魔; S.進.心 = 心; S.進.連 = 連; return 存(); } S.進.戰 = { 血: 狀.血 / 狀.滿, 破: 狀.破, 輪: 狀.輪, 擋: 狀.擋, 用: 狀.用, 待: 狀.待, 盾: 狀.盾, 大: 狀.大 || null }; S.進.魔 = 魔; S.進.心 = 心; S.進.連 = 連; 存(); };   /* 待＝已經寫好、還沒打出去的魔法 */
/* 格擋要寫的字另外放：重開還是同一個字 */
const 問號 = 狀 => `${S.進.章}-${S.進.關}-${S.進.步}-${狀.輪}`;
/* 詞語魔法：用兩個字的屬性做特效。屬性剛好也是一組組合技，就用那組的顏色和動作 */
const 詞技 = (詞, 甲, q, 配) => ({ 名: 詞, 述: '', 色: 配?.色 || 屬性表[q.屬].色, 色2: 配?.色2 || 屬性表[甲].色, 動: 配?.動 || { 升: '湧', 落: '落', 環: '旋', 波: '湧', 射: '聚', 召: '聚', 盾: '聚' }[q.形] || '聚' });
/* 寫對了還沒放出來的魔法，一發一發記著；放一發就少一發 */
const 記待 = (狀, ...t) => { S.進.待發 = t.map(x => ({ 場: 狀.場, t: x })); }, 描線 = c => 有字(c) ? 取字(c).s : [];
async function 出招(E, 狀, c, 倍 = 1, 大招 = false, r) {
  const q = 材(c), A = 屬性表[q.屬], 前 = S.進.前, 能合 = r.級 && 倍 && !r.描過, 詞 = 能合 && 前 && (r.詞 === 前.字 + c || 是詞(前.字, c)) ? 前.字 + c : '', 食 = r.自 && !大招 && !!食用(c) && (!詞 || 食詞(前.字, c)), 吃 = 食 && r.級 && 倍 ? 食用(c) : '', 配 = 能合 && !食 ? 查合(前?.屬, q.屬) : null, 合 = 詞 ? 詞技(詞, 前.屬, q, 配) : 配, 新合 = 詞 ? !S.詞[詞] : 合 && !S.合[合.鍵], 弱 = q.屬 === 狀.弱, 用 = r.自 && !大招 && r.級 && 倍 ? (詞 ? 詞用途(詞) : 用途(c)) : ''; if (用) 倍 *= .5; if (r.級 === 3) 連++; else if (!r.級) 連 = 0; const k = [0, .75, 1, 1.35][r.級] * (弱 ? 1.25 : 1) * 倍 * (r.級 === 3 ? 1 + Math.min(.4, (連 - 1) * .1) : 1) * (詞 ? 2 : 合 ? 1.6 : 1), 原傷 = Math.round(100 * k * (1 + 值('傷') * .03 + (等級() - 1) * .01 + [0, 0, .08, .16][階(c)])), 傷 = !E || 食 ? 0 : r.描過 || !狀.破 ? Math.max(0, Math.min(原傷, Math.ceil(狀.血) - 1)) : 原傷;   /* 最後一擊要先寫對過指定的咒語；筆順寫錯的也不行 */
  if ('場' in 狀 && S.進.待發) { S.進.待發 = [].concat(S.進.待發).slice(1); if (!S.進.待發.length) delete S.進.待發; } const 偽食 = 詞 && !!食用(c) && r.自 && (!食 || 異圖(前.字, c)), 前血 = 狀.血;   /* 偽食＝書包的包：第一段不要演吃東西 */
  S.進.前 = !能合 ? null : 合 ? null : { 字: c, 屬: q.屬 }; if (配) S.合[配.鍵] = (S.合[配.鍵] || 0) + 1; if (詞) S.詞[詞] = (S.詞[詞] || 0) + 1; const 傷2 = 合 ? Math.round(傷 * (詞 ? .5 : .375)) : 0, 傷1 = 傷 - 傷2;   /* 連續兩招湊成一對：多六成；湊成詞語：兩倍 */
  狀.血 = Math.max(0, 狀.血 - 傷); 狀.待 = 狀.血 > 0 ? 狀.待.slice(1) : []; const 滿 = 心 >= 滿心(); const 餐 = 吃 && 詞, 加魔 = (餐 ? 15 : 0) + (用 === '魔' ? 25 : 用 === '補' && 滿 ? (吃 ? 20 : 15) : 用 === '盾' && 狀.盾 && 吃 ? 15 : 0), 補了 = !滿 && (用 === '補' || 餐); if (用 === '盾' || 餐) 狀.盾 = true; const 前心 = 心, 前魔 = 魔, 新盾 = 狀.盾 && !有盾; if (補了) 心 = Math.min(滿心(), 心 + (餐 && 用 === '補' ? 2 : 1)); 魔 = Math.min(100, 魔 + 加魔); const 加心 = 心 - 前心, 實魔 = Math.round(魔 - 前魔);   /* 吃的湊成詞語＝一頓大餐：補心、回魔、護盾都有 */ if (狀.血 <= 0 && 野?.敵[狀.場]?.野生) {
    const 區 = S.進.區, 鍵 = 區址(區) + 野.敵[狀.場].k;
    const 前 = 魔; if (!各區()[區] || !(S.野日[鍵] >= 今天())) 魔 = Math.min(100, 魔 + 20); 狀.獎 = Math.round(魔 - 前);
    if (各區()[區]) S.野日[鍵] = 今天();
  } 存戰(狀);   /* 先存再演：這時離開，傷害也不會不見 */
  if (r.級) 字幕(偽食 ? `「${c}」` : 大招 ? `${q.招}・極` : q.招, r.級 === 3 && 連 > 1 ? `完美連續 ${連} 次！` : 偽食 ? '' : q.述, A.色, 1.7); else 字幕('墨光散開了', '筆順寫對，魔法才打得中', '#9fb0c8', 1.4); 音.響('施'); if (!偽食) 音.字響(c, .9, .2); const a = 畫.施法(食 ? null : E, { 字: 偽食 ? '' : c, 描: 描線(c), 屬: q.屬, 形: q.形, 級: r.級, 大招, 階: 階(c) }); await a.中了; 音.屬響(q.屬, (.6 + r.級 * .2) * (音.有字音(c) ? .45 : 1)); if (E && !食) 音.響('中'); if (E && !食) 飄字(傷 ? 傷1 * 10 + (弱 ? ' 弱點！' : '') : '沒打中', E, r.級 === 3 || 大招, A.色); $('#敵條 div i').style.width = (合 && !食 ? Math.max(0, 前血 - 傷1) : 狀.血) / 狀.滿 * 100 + '%'; if (用) { 有盾 = 狀.盾; 畫頂(); 音.字響(用, .8) || 音.響('擋'); 字幕(餐 ? '吃了一頓大餐！' : 加心 ? '心補回一顆！' : 用 === '盾' && (新盾 || !吃) ? '張開護盾！' : 實魔 ? `魔力 +${實魔}` : '能量滿滿！', 餐 ? [加心 && `補 ${加心} 顆心`, 實魔 && '魔力 +' + 實魔, 新盾 && '張開護盾'].filter(Boolean).join('　') || '心和魔力都滿了' : 用 === '盾' && (新盾 || !吃) ? '下一次沒擋住，護盾會保護你' : '', '#8ffff0', 餐 ? 1.8 : 1.2); } await a.完;
  if (合) { const 二 = (屬, v, 晚) => setTimeout(() => 音.屬響(屬, v), 晚); 字幕(詞 ? `「${詞}」！` : `${合.名}！`, 詞 ? `${新合 ? '新的詞語魔法　' : ''}${詞名[詞]?.[1] || (吃 ? '一頓大餐' : '傷害兩倍')}` : 新合 ? `發現新的組合技：${前.字} ＋ ${c}` : `${前.字} ＋ ${c}　${合.述}`, 合.色, 2.2); 音.響(新合 ? '發現' : '施'); if (詞) 音.念(詞); const b = 詞 ? 畫.施法(吃 || 用 ? null : E, { 字: c, 描: 描線(c), 屬: q.屬, 形: q.形, 級: 3, 大招: true, 階: 3, 詞 }) : 畫.合體(E, 合, 前.屬, q.屬); await b.中了; 二(前.屬, .9, 0); 二(q.屬, .9, 120); if (E && !吃) { 音.響('中'); if (傷2) 飄字(傷2 * 10 + (詞 ? ' 詞語！' : ' 合體！'), E, true, 合.色); } $('#敵條 div i').style.width = 狀.血 / 狀.滿 * 100 + '%'; await b.完; }
}
/* 自由寫字：想寫什麼就寫什麼。寫好的魔法放進 狀.待，回傳 '打'，或 '大'＝改放雙字大招。用：這一場寫過幾次 */
const 該複 = c => { const x = S.R.字[c]; return !!x && x.step !== null && x.due <= 今天(); };
async function 自由寫(取狀, 靈, 點 = null) {
  let 狀 = 取狀(), 用 = 狀.用; const 場 = '場' in 狀, 色 = 屬性表[狀.弱 || '光'].色, 大 = !場 ? 可大() : 狀.場 < 0 ? null : S.進.大備?.詞 || 可大(), 挑戰 = 發欠().find(c => !用[c]);
  const 卡 = c => { const q = 資(c), w = q.詞.find(x => x.length > 1) || c; return `<span>${w.split(c).map(x => x).join(`<b class="空">${注音(q.音)}</b>`)}</span>`; };
  const 上 = S.進.前, 詞示 = (() => { if (!/^\p{Script=Han}$/u.test(上?.字)) return ''; const 知 = new Set(可用()), a = 接詞(上.字, 知), b = a.length ? a : 接詞(上.字), c = 洗牌(b)[0]; return c ? `<span class="可合">詞語 ${上.字}<b class="空">${注音(接音(上.字, c))}</b></span>` : ''; })(), 接 = /^\p{Script=Han}$/u.test(上?.字) ? 可接(上.屬) : [], 接屬 = new Set(接.map(x => x.屬)), 接列 = 接.length ? `<div class="接">「${上.字}」接${接.map(x => `<i class="${S.合[x.k.鍵] ? '知' : ''}" style="--c:${屬性表[x.屬].色}">${x.屬}</i>`).join('')}</div>` : '';
  const 頭 = 點 ? `<b style="color:var(--金)">${點.名}</b><br><small>${點.提}</small>` : `<b style="color:var(--金)">想寫什麼字，就寫什麼！</b><br><small>${狀.弱 ? `牠怕「${狀.弱}」　` : ''}防守：盾、傘、牆</small>${接列}<div class="靈感"><i>靈感</i>${詞示}${(詞示 ? 靈.slice(0, 2) : 靈).map(c => 卡(c).replace('<span>', 接屬.has(資(c).屬) ? '<span class="可合">✦' : '<span>')).join('')}${挑戰 ? `<span>再挑戰「${挑戰}」</span>` : ''}</div>`;
  for (;;) {
    開板(頭); 板.自由(色); const 列 = $('#寫 .鈕列'); 列.innerHTML = `${場 ? '<button id="收">收起來</button>' : ''}<button id="擦">擦一筆</button><button id="全擦">${場 ? '全擦' : '全部擦掉'}</button>${大 ? '<button id="大">雙字大招</button>' : ''}<button class="主" id="放">施放！</button>`; 量板();
    列.querySelector('#擦').onclick = () => { 音.響('鈕'); 板.擦(); }; 列.querySelector('#全擦').onclick = () => { 音.響('鈕'); 板.擦(true); };
    let 想 = ''; if (自動) { const 池 = Math.random() < .5 ? 可用() : [...'山水火木日月人大小中龍車魚鳥花草樹馬牛羊天地']; 想 = 亂(池.filter(c => !用[c])) || 亂(池) || '山'; await 載字([想]); 人(5 + 取字(想).m.length * 1.5); const m = 取字(想).m.map(s => s.map(([x, y]) => [x + (Math.random() - .5) * 20, y + (Math.random() - .5) * 20])); if (m.length > 1 && Math.random() < (+參.get('err') || .14)) [m[0], m[1]] = [m[1], m[0]]; for (const s of m) 板.交筆(s); await 停(.05); }
    const 選 = 自動 ? (大 ? '大' : '放') : await new Promise(r => { 列.querySelector('#放').onclick = () => { if (板.判.寫.length) r('放'); else 說('先在格子裡寫一個字', '錯'); }; const b = 列.querySelector('#大'); if (b) b.onclick = () => r('大'); const 收 = 列.querySelector('#收'); if (收) 收.onclick = () => r('取消'); });   /* 取消是兩個字，不會跟寫出來的字（例如「收」）混在一起 */
    音.響('鈕'); if (選 === '大' || 選 === '取消') { 關板(); return 選; }
    const 筆們 = 板.判.寫.slice(); 板.可寫 = false; 列.innerHTML = ''; const { 字們, 確定 } = await 認(筆們, S.教過); let c = 字們[0], r = c && 評(c, 筆們);
    /* 認不準，或筆順看起來不對：先問清楚寫的是哪個字，不要教錯字 */
    const 新見 = x => !S.發[x] && !可用().includes(x) && !課新().includes(x);
    if (c && !(確定 && r.對 && !新見(c))) { 說(''); $('#寫 .題').innerHTML = `<b style="color:var(--金)">你寫的是哪一個字？</b>${確定 && r.對 ? '<br><small>第一次寫的字，確認一下再放魔法</small>' : ''}`; 列.innerHTML = 字們.map(x => `<button class="認" data-c="${x}">${x}</button>`).join('') + '<button data-c="">都不是</button>'; 量板(); c = 自動 ? (字們.includes(想) ? 想 : 字們[0]) : await new Promise(f => 列.onclick = e => { const b = e.target.closest('button'); if (b) f(b.dataset.c); }); 列.onclick = null; 列.innerHTML = ''; r = c && 評(c, 筆們); }
    if (!c) { 說('這個字我還不認識，換一個字試試看', '錯'); await 停(1.3); if (自動) 計.認不得 = (計.認不得 || 0) + 1; continue; }
    if (未校.has(c)) { 說(`「${c}」的筆順我還要再確認，先換一個字`, '教'); await 停(1.5); continue; }
    if (場) { 狀 = 取狀(); 用 = 狀.用; }   /* 邊走邊寫：打誰，以寫完那一刻為準 */
    計.自由++; { const d = S.R.每日[今天()] ??= { n: 0, ok: 0, 秒: 0 }; d.自寫 = (d.自寫 || 0) + 1; } if (自動 && c !== 想) 計.認錯 = (計.認錯 || 0) + 1; 近寫.push(c); const 課 = 課新().includes(c), 學過 = 課 || 可用().includes(c) || 學到(c), 次 = 用[c] = (用[c] || 0) + 1, 首見 = !學過 && !S.發[c], 該 = 學過 && 該複(c);
    if (!r.對) S.進.補源 = null; if (點 && !r.對) S.進.補寫中 = c;
    if (課) 收課(c); if (學過) { if (!r.對 || 次 <= 3) 記(c, r.對, '自由', r.錯處); } else 發記(c, r.對); if (r.對 && c !== 挑戰) 收靈(c); 存計();
    if (點) {
      if (!r.對) {
        await 解說(c, r); await 描練(c, '先描一次，再自己寫出魔法。');
        delete S.進.補寫中; 存(); continue;
      }
      if (!點.字.includes(c) && !(點.收食材 && 食材(c))) {
        說(`「${c}」寫對了！不過這裡要的是別的。${點.提}`, '教'); await 停(2.6); continue;
      }
      關板(); return c;
    }
    let 倍 = [1, .6, .35, 0][Math.min(3, 次 - 1)] * (.7 + Math.min(20, 取字(c).m.length) * .03) * (靈.includes(c) || c === 挑戰 ? 1.4 : 該 ? 1.25 : 1);
    狀.待 = [{ 字: c, 自: true, 級: r.對 ? r.級 : 1, 倍: r.對 ? 倍 : 倍 * .5, ...(r.對 ? {} : { 描過: true, 補: true }) }]; if (r.對) { if (倍) 魔 = Math.min(100, 魔 + [0, 10, 14, 18][r.級] + 值('魔') * .4); } else if (場) S.進.補寫中 = c; if (場) { const 前 = S.進.前; 記待(狀, { ...狀.待[0], 詞: r.對 && 是詞(前?.字, c) ? 前.字 + c : '' }); if (!r.對) S.進.前 = null; }   /* 還沒放出來就離開：回來接著放 */   /* 看解說時離開，回來要先補寫 */
    存戰(狀);   /* 筆順錯了：看解說、照著描一次，魔法還是會出來，只是比較弱 */
    if (r.對) { 音.響(r.級 === 3 ? '完美' : '對'); 說(次 > 3 ? `「${c}」的魔力用完了，換個字試試看！` : 次 > 1 ? `「${c}」寫過了，威力變小，換個字更強！` : 首見 ? `發現新的字「${c}」！` : `${['', '成功！', '漂亮！', '完美！'][r.級]}　工整 ${r.工整} 分`, '教'); await 停(.75); }
    else await 解說(c, r);
    if (r.對) 關板(); return 場 ? 狀 : '打';
  }
}
/* 寫字處共用認字、看筆順與記錄。用獨立的次數，不消耗戰鬥的字、連招、盾和大招。 */
async function 寫場景(點) {
  if (!畫.靠近('H', 5.6) || 各區()[S.進.區]?.互動 !== 點) return;
  if (!可自由() && !await 載自由()) { 字幕('認字的書還沒到', '等一下再來試試看吧。'); return; }
  const 區 = S.進.區, 狀 = { 場: -1, 弱: '', 用: (S.進.場用 ??= {}) };   /* 同一關裡同一個字最多記三次，重開寫字處也接著算 */
  野收(); await 畫.轉向寫處();
  const c = await 自由寫(() => 狀, [], 點); if (c === '取消') return;
  const 新 = !S.點亮[區址(區)], 前 = 魔;
  S.點亮[區址(區)] = c;
  if (新) S.進.魔 = 魔 = Math.min(100, 魔 + 15);
  存(); 畫頂(); 畫.寫亮(c, true); 音.響(新 ? '發現' : '施'); 音.字響(c, .8);
  const 結語 = 點.結語?.(c) || 點.成;
  if (點.朗讀) 音.念(結語);
  字幕(結語, `「${c}」` + (新 ? 魔 > 前 ? '　魔力 +' + Math.round(魔 - 前) : '　魔力已滿' : '　又成功了！'), '#ffe9a0', 2.1);
  await 停(.8);
}
/* ---------- 場景裡直接打怪：不切畫面、不出卡片，隨時想寫就寫（使用者 2027-01-01） ---------- */
let 野 = null, 野樂 = '';
const 野敵 = () => Object.values(野?.敵 || {}), 鎖敵 = () => 野 ? 畫.前敵(野敵().map(x => x.E)) : null;
const 野狀 = () => { const E = 鎖敵(), x = E && 野敵().find(y => y.E === E); return x ? Object.assign(x.狀, { 盾: 有盾, E }) : { 場: -1, 滿: 1, 血: 1, 弱: '', 破: true, 用: S.進.空用 ??= {}, 次: 0, 待: [], 盾: 有盾, E: null };   /* 沒有怪的時候，同一個字寫多了一樣會沒力 */ };
const 換野樂 = t => { if (野樂 !== t) 音.換樂(野樂 = t); };
/* 走路時每 0.2 秒看一次：最近的怪、血條、寫字鈕 */
function 野看() {
  if (!野) return; const 開 = $('#紙頁').hidden; if (S.進.待發 && 開 && $('#寫').hidden && !野.忙 && !看中 && 畫.玩.可動) { 續發(); return; } 顯('#寫鈕', 開 && !野.忙 && !看中 && !自動); if (野.忙) return; const E = 鎖敵(), x = E && 野敵().find(y => y.E === E); 畫.鎖定(E); 顯('#敵條', !!x); 換野樂(x ? '戰' : '探索'); if (x) { $('#敵條 b').textContent = x.名; $('#敵條 .弱').textContent = `弱點：${x.狀.弱}`; $('#敵條 div i').style.width = x.狀.血 / x.狀.滿 * 100 + '%'; }
  if (自動 && 野.等 && E && 畫.距(E) < 8) 野寫();
}
function 野收() { 顯('#寫鈕', 0); 顯('#敵條', 0); 畫.鎖定(null); if (野) 換野樂('探索'); }
/* 雙字大招的兩題：寫完一題記一題，中途離開回來接著寫。兩題都對就備好，按一下就能放 */
async function 場大招(w, 得) {
  S.進.大招 = { 詞: w, 得 }; 存(); for (const [k, c] of [...w].entries()) { if (k < 得.length) continue; await 考寫(c, { 收: false, ...大招題(w, k), 後: x => { 得.push({ 對: x.對, 級: x.級 }); if (k) { delete S.進.大招; if (得.every(y => y.對)) S.進.大備 = { 詞: w, 級: Math.min(...得.map(y => y.級)) }; } 存(); } }); 近寫.push(c); } 關板();
}
/* 認字資料載不到時的備用：改成選一張咒語卡、照題目默寫，一樣能打怪 */
async function 咒卡寫(手) { const 狀 = 野狀(), i = await 選卡(手, 狀.弱, -1); if (typeof i === 'string') return 狀.場 >= 0 ? '大' : '取消'; const c = 手[i]; if (!已見(c) && !課新().includes(c)) { await 描練(c, '先學這個字，等一下自己寫'); 關板(); 學到(c); 存(); } const r = await 考寫(c, { 後: x => { if (課字(c)) 收課(c); if (!x.對) { S.進.補寫中 = c; S.進.補源 = null; } if (x.級) 魔 = Math.min(100, 魔 + [0, 14, 18, 24][x.級]); 狀.待 = [{ 字: c, 級: x.對 ? x.級 : 1, 倍: x.對 ? 1 : .5, ...(x.對 ? {} : { 描過: true, 補: true }) }]; 記待(狀, { ...狀.待[0], 詞: x.對 && 是詞(S.進.前?.字, c) ? S.進.前.字 + c : '' }); if (!x.對) S.進.前 = null; 存戰(狀); } }); 近寫.push(c); return 狀; }   /* 跟成績同時記下來，這時離開也不會少打一發 */
async function 野寫() {
  if (!野 || 野.忙 || 看中 || !畫.玩.可動) return; 野.忙 = 畫.玩.忙 = true; document.body.classList.add('寫中'); const 前顯 = ['#標的', '#圖小'].filter(s => !$(s).hidden); 顯('#寫鈕', 0); 顯('#看', 0); 顯('#標的', 0); 顯('#圖小', 0); let 倒 = null;
  try {
    const 生 = 洗牌([...(本關().字 || '')].filter(c => 有字(c) && !可用().includes(c))).slice(0, 2), 課 = 課新().filter(c => !生.includes(c)).slice(0, 生.length ? 1 : 2), 靈 = [...生, ...課]; if (靈.length < 3 && 可用().length) 靈.push(...選字(3 - 靈.length, [...靈, ...避近(3)], undefined, true)); if (!有詞表()) 載自由(); const r = 可自由() || await 載自由() ? await 自由寫(野狀, 靈) : await 咒卡寫([...new Set([...靈, ...(本關().字 || '')])].filter(c => 有字(c) && 資(c)).slice(0, 3)); 人(1.5);
    if (r === '大') { const 狀 = 野狀(); if (!S.進.大備) await 場大招(大招詞.前, []); if (S.進.大備) { const { 詞, 級 } = S.進.大備; delete S.進.大備; 魔 = S.進.魔 = 0; 記待(狀, ...[...詞].map((c, i) => { const 甲 = i ? 詞[0] : S.進.前?.字; return { 字: c, 級, 倍: .9, 大: true, 詞: 是詞(甲, c) ? 甲 + c : '' }; })); 存(); 畫頂(); for (const c of 詞) if (倒 === null) 倒 = await 野打(狀, { 字: c, 級, 倍: .9, 大: true }); if (S.進.待發) { delete S.進.待發; 存(); } } else { 字幕('大招沒有成功', '兩個字都寫對才會放出來，魔力幫你留著', '#9fb0c8', 1.8); await 停(1.6); } }
    else if (r !== '取消') { const t = r.待[0]; if (t.補) { await 描練(t.字, '跟著描一次，就能施放魔法'); 關板(); delete S.進.補寫中; 存(); } 倒 = await 野打(r, t); }
  } finally { 野.忙 = 畫.玩.忙 = false; document.body.classList.remove('寫中'); if (野.標) { 顯('#標的', 1); 顯('#圖小', 1); } else 前顯.forEach(s => 顯(s, 1));   /* 走向首領的路上也要恢復 */ if (倒 !== null) 野.倒?.(倒); }
}
/* 寫對了、魔法還沒放就離開：回來把它放完，字、詞語和反擊都不會漏 */
async function 續發() {
  const { 場, t } = [].concat(S.進.待發)[0]; 野.忙 = 畫.玩.忙 = true; 顯('#寫鈕', 0); let 倒 = null;
  try { await 載自由().catch(() => {}); await 載字([t.字]).catch(() => {}); const x = 野敵().find(y => y.狀.場 === 場); if (t.大 && 場 >= 0 && !x) { delete S.進.待發; 存(); return; } 字幕('剛才的魔法還沒放完', `接著放「${t.字}」`, '#ffe6a0', 1.3); await 停(1.2); 倒 = await 野打(x ? Object.assign(x.狀, { 盾: 有盾, E: x.E }) : { 場: -1, 滿: 1, 血: 1, 弱: '', 破: true, 用: S.進.空用 ??= {}, 次: 0, 待: [], 盾: 有盾, E: null }, t); if (倒 !== null && S.進.待發) { delete S.進.待發; 存(); } }
  catch (e) { console.warn('續發', e); delete S.進.待發; 存(); }
  finally { 野.忙 = 畫.玩.忙 = false; if (倒 !== null) 野.倒?.(倒); }
}
/* 打一下。回傳打倒的怪的編號，沒倒是 null */
async function 野打(狀, t) {
  const { E, 場 } = 狀; if (E) { 畫.鎖定(E); await 畫.面向(E); 狀.次++; if (狀.次 % 3 === 0) S.進.待反 = 場; }   /* 輪到牠反擊：先記著，這時離開，回來照樣要挨 */ await 出招(E, 狀, t.字, t.倍, !!t.大, { 級: t.級, 描過: t.描過, 自: t.自, 詞: t.詞 }); 有盾 = 狀.盾; 畫頂(); if (!E) return null; const 名 = 野.敵[場].名;
  if (狀.血 <= 0) { delete S.進.待反; 音.響('倒'); await 畫.敵倒(E); 字幕('趕走了！', 狀.獎 > 0 ? `魔力 +${狀.獎}` : '', '#8ffff0', 1.2); delete 野.敵[場]; return 場; }
  /* 每挨三下反擊一次，前一下會先預告：不出題、不倒數，寫防禦的字就能擋 */
  if (狀.次 % 3 === 2) { 音.響('敵'); 字幕(`${名}在蓄力…`, 有盾 ? '護盾會保護你，放心寫！' : '寫「盾、傘、牆」可以擋', '#c79bff', 1.3); await 停(.5); }
  else if (狀.次 % 3 === 0) { const 擋 = 有盾; if (擋) 有盾 = 狀.盾 = false; else 心--; delete S.進.待反; 存戰(狀); 畫.敵攻(E, 擋); await 停(.55); 音.響(擋 ? '擋' : '受'); if (擋) 字幕('護盾擋住了！', '', '#8ffff0', 1.1); else if (心 > 0 && 心 <= 2) 字幕('心快沒了！', '寫「飯、麵、湯」，吃飽就能補心', '#ffb0c0', 1.8); 畫頂(); await 停(.4); if (心 <= 0) { 畫.玩.可動 = false; await 話([['摺摺', '還好嗎？我的紙給你靠一下。來，心補滿了，我們繼續！']]); 心 = 滿心(); 畫頂(); 存戰(狀); 畫.玩.可動 = true; } }
  return null;
}
/* 單：指定要考的字順序（首領總複習用） */
async function 戰鬥(E, [名, 幾, 弱], { 首領 = false, 始 = null, 段 = '' } = {}) {
  if (S.進.戰?.血 === 0) return E;   /* 上次已經打贏、還沒走到下一步就離開 */
  const 狀 = { 滿: 幾 * 100, 血: 幾 * 100 * (始 ?? S.進.戰?.血 ?? 1), 弱, 破: !!S.進.戰?.破, 輪: S.進.戰?.輪 || 0, 擋: !!S.進.戰?.擋, 用: { ...(S.進.戰?.用 || {}) }, 待: (S.進.戰?.待 || []).filter(x => 有字(x.字)), 盾: !!S.進.戰?.盾, 大: S.進.戰?.大 && [...S.進.戰.大.詞].length === 2 && [...S.進.戰.大.詞].every(有字) ? S.進.戰.大 : null }; 有盾 = 狀.盾; 畫頂(); await 畫.對戰鏡頭(E); 音.換樂(首領 ? '首領' : '戰'); 顯('#敵條', 1); $('#敵條 b').textContent = 名 + 段; $('#敵條 .弱').textContent = `弱點：${弱}`; $('#敵條 div i').style.width = 狀.血 / 狀.滿 * 100 + '%'; 音.響('敵'); 字幕(名, 首領 ? '一層一層，把墨洗掉' : '寫出咒語，把墨趕走！', '#c79bff', 1.3); await 停(1);
  const 首 = 首領 ? 備首() : null; let 剛錯 = '', 剛數 = {};
  const 補 = () => { if (首) for (const c of 首.待) { if (手.length >= 3) break; if (!手.includes(c) && (c !== 剛錯 || 首.待.length < 4)) 手.push(c); } const 池 = 首 ? 章字() : 可用(); if (手.length < 3) for (const c of 選字(3 - 手.length, [...手, ...避近(3)], 池)) 手.push(c); if (!手.length) 手.push(...選字(3, [], 池)); }; const 手 = [], 略 = {}, 用 = 狀.用;
  const 沒對 = async c => { 剛錯 = c; 剛數[c] = (剛數[c] || 0) + 1; if (剛數[c] >= 2) { await 描練(c); 關板(); } };
  /* 首領反擊：寫對一個字就擋下來（不出選擇題，使用者 2027-01-02）。要寫的字先記下來，重開還是同一個 */
  const 反擊 = async () => {
    音.響('敵'); 字幕(`${名} 要攻擊了！`, '寫對一個字，就能擋下來', '#c79bff', 1); await 停(.8); const 守 = 首 ? 章字() : 可用(); let c = 讀小('問', 問號(狀))?.字; if (!c || !資(c) || !守.includes(c)) { c = 首?.待.find(x => !手.includes(x) && x !== 剛錯) || 選字(1, [...手, ...避近(2)], 守)[0] || 亂(守); 存小('問', 問號(狀), { 字: c }); }
    let 罩 = false; const { 對: ok } = await 考寫(c, { 題: `<b style="color:var(--金)">寫對就能擋住！</b>　${題文(資(c))}`, 後: ({ 對 }) => { 計.格擋++; if (對) 魔 = Math.min(100, 魔 + 10); 罩 = !對 && 狀.盾; if (罩) 狀.盾 = false; else if (!對) 心--; 狀.擋 = false; 存小('問'); 存計(); 存戰(狀); } }); 近寫.push(c); if (ok) { 畫.敵攻(E, true); await 停(.5); 音.響('擋'); 字幕('擋住了！', '魔力 +10', '#ffe6a0', 1); } else if (罩) { 有盾 = false; 畫.敵攻(E, true); await 停(.5); 音.響('擋'); 字幕('護盾幫你擋住了！', '用掉了，再寫一個防禦的字就會回來', '#8ffff0', 1.4); } else { 畫.敵攻(E, false); await 停(.5); 音.響('受'); } 畫頂(); await 停(.5); if (心 <= 0) { await 停(.3); await 話([['摺摺', '還好嗎？我的紙給你靠一下。來，心補滿了，我們繼續！']]); 心 = 滿心(); 畫頂(); await 畫.對戰鏡頭(E); }
  };
  /* 把寫好的魔法打出去。要補描的先描完；中途離開，回來從這裡接 */
  const 打 = async 接 => { while (狀.待.length && 狀.血 > 0) { const t = 狀.待[0]; if (t.補) { if (接) await 話([['摺摺', `剛才的「${t.字}」還沒描完，描好就能施放魔法。`]], false); await 描練(t.字, '跟著描一次，就能施放魔法'); 關板(); t.補 = false; 存戰(狀); } await 出招(E, 狀, t.字, t.倍, !!t.大, { 級: t.級, 描過: t.描過, 自: t.自 }); } };
  await 打(true);
  while (狀.血 > 0) {
    if (狀.擋 && !狀.大) { await 反擊(); continue; }
    補(); const 逼 = 手.findIndex(c => 略[c] >= 2); let i;
    /* 平常兩次自由寫、一次墨盾（要用指定的咒語打破）；首領三次指定、一次自由 */
    /* 沒破盾又只剩一口氣：直接進墨盾 */
    const 續大 = 狀.大, 自 = !續大 && 可自由() && !(!狀.破 && 狀.血 <= 狀.滿 * .12) && (首 ? 狀.輪 % 4 === 3 : 狀.輪 % 3 !== 2); if (!續大) { 狀.輪++; 狀.擋 = 狀.輪 % 2 === 0; }
    if (續大) { i = 續大.詞; 字幕('雙字大招', '剛才寫到一半，接著寫完', '#ffe6a0', 1.2); await 停(.8); }
    else if (自) { const f = await 自由寫(() => 狀, 手.slice(0, 3)); if (f === '大') i = 大招詞.前; else await 打(); }
    else { if (可自由() && !首) { 音.響('敵'); 字幕('墨盾！', '用指定的咒語才能打破', '#c79bff', 1.1); await 停(.8); } if (!首) { const 新 = 課新().filter(c => !手.includes(c)).slice(0, Math.max(0, 2 - 手.filter(c => !S.教過.includes(c)).length)); for (const c of 新) { const k = 手.findIndex(x => S.教過.includes(x) && !(略[x] >= 2)); if (k >= 0) 手[k] = c; } }   /* 墨盾優先用課本的字 */
      i = await 選卡(手, 弱, 手.findIndex(c => 略[c] >= 2)); }
    if (i === undefined) { /* 已經用自由寫字打過了 */ }
    else if (typeof i === 'string') {
      狀.大 ||= { 詞: i, 得: [] }; 存戰(狀); const a = [...狀.大.得];   /* 選了大招就記下來：中途離開，回來接著考還沒寫的那個字 */
      for (const [k, c] of [...i].entries()) { if (k < a.length) continue; await 考寫(c, { 收: false, ...大招題(i, k), 後: r => { a.push({ 對: r.對, 級: r.級 }); 狀.大.得 = a.slice(); if (k) { 狀.大 = null; if (a.every(x => x.對)) { 狀.破 = true; 魔 = 0; const 級 = Math.min(...a.map(x => x.級)); 狀.待 = [...i].map(x => ({ 字: x, 級, 倍: .9, 大: true })); } } 存戰(狀); } }); 近寫.push(c); } 關板(); for (const c of i) { const k = 手.indexOf(c); if (k >= 0) 手.splice(k, 1); }
      if (a.every(x => x.對)) { 畫頂(); await 打(); }
      else { 字幕('大招沒有成功', '兩個字都寫對才會放出來，魔力幫你留著', '#9fb0c8', 1.8); await 停(1.6); for (const [k, c] of [...i].entries()) if (!a[k].對) await 沒對(c); }
    }
    else { const c = 手[i]; 手.forEach(x => 略[x] = (略[x] || 0) + 1); 手.splice(i, 1); delete 略[c]; const r = await 考寫(c, { 後: r => { if (課字(c)) 收課(c); if (r.對) 狀.破 = true; if (r.級) 魔 = Math.min(100, 魔 + [0, 14, 18, 24][r.級] + 值('魔') * .4); 狀.待 = [{ 字: c, 級: r.級, 倍: 1 }]; 存戰(狀); } }); 近寫.push(c); if (r.級) { 剛錯 = ''; 畫頂(); } await 打(); if (!r.對) await 沒對(c); }
    if (狀.血 > 0) 存戰(狀);
  }
  有盾 = false; 畫頂(); 顯('#敵條', 0); 音.換樂('探索'); return E;   /* 血 0 留在存檔裡，等這一步過了才清 */
}

/* ---------- 機關：每章一種 ---------- */
/* 機關一句話說明，不用點 */
const 示 = async () => { 字幕(本章().機關, 本章().機關說明, '#c79bff', 1.7); await 停(1.5); };
/* 這一關機關和複習光柱的題單：{ 列: 題目, n: 寫完幾題 }，離開再回來接著同一題 */
const 單 = 名 => (S.進.單 ??= {})[名] ??= { 列: [], n: 0 };
const 機關 = {
  async 點亮(關) { await 示(); const o = 單('點'); if (!o.列.length) { o.列 = 洗牌([...關.字].filter(有字)).slice(0, 2); 存(); } const 試 = o.列; for (let i = o.n; i < 2; i++) { const r = await 寫到對(試[i], { 後: () => o.n = i + 1 }); 近寫.push(試[i]); const q = 資(試[i]), a = 畫.施法(null, { 字: 試[i], 描: 取字(試[i]).s, 屬: q.屬, 形: '環', 級: Math.max(1, r.級) }); await a.中了; 音.響('發現'); 字幕(`點亮了 ${i + 1}／2`, '', '#ffe08a', 1); await a.完; } await 鎖('光之鎖', 3); }
};
/* 給 機關.js 用的工具 */
const 工具箱 = () => ({ S, 單, 存, 資, 話, 示, 考寫: 寫到對, 鎖, 選字, 記, 停, 音, 畫, 字幕, 自動, 人, 開板, 關板, 等補, 大招詞, 大招題, 說明: 本章().機關說明, 教過: 可用(), 近: c => 近寫.push(c),
  async 施(c, r, 大招 = false) { 近寫.push(c); 音.字響(c, .9, .2); const q = 資(c), a = 畫.施法(null, { 字: c, 描: 取字(c).s, 屬: q.屬, 形: q.形, 級: Math.max(1, r.級), 大招 }); await a.中了; 音.屬響(q.屬, 音.有字音(c) ? .35 : .8); await a.完; } });
/* 補一筆：只判定缺的那一筆 */
async function 等補(c, k, 題, 後 = null) { 開板(題); 說('想一想少了哪一筆，把它補上去'); const p = 板.寫(c, '補', 屬性表[資(c).屬].色, k); 人(6); if (自動) { await 停(.05); if (Math.random() < .12) 板.交筆([[100, 100], [900, 950]]); let n = 0; while (板.可寫 && n++ < 6) 板.交筆(取字(c).m[k]); } const r = await p; 記(c, r.對, '缺筆', r.對 ? null : `第 ${k + 1} 筆補錯`); 後?.(r.對); 存(); 音.響(r.對 ? '對' : '錯'); 說(`補好了！這是「${c}」的第 ${k + 1} 筆，一共 ${取字(c).m.length} 筆。`, '教'); await 停(1); 關板(); return r.對; }
/* 寫對 n 個字才會打開。題：這一種機關的題目樣子（不給就用一般題目） */
async function 鎖(名, n, 濾 = () => true, 題 = null) {
  const 全 = 可用(), 廣 = 全.length < 6 ? [...new Set([...全, ...(本關().字 || '')])].filter(c => 有字(c) && 資(c)) : 全, 合 = 廣.filter(濾), 池 = 合.length >= n ? 合 : 廣, o = 單(名);
  for (let i = o.n; i < n; i++) { const 避 = o.列.slice(0, i); let c = o.列[i]; if (!c || !有字(c) || !資(c)) { c = o.列[i] = 選字(1, [...避, ...避近(2)], 池)[0] || 選字(1, 避, 池)[0] || 亂(池); 存(); } await 寫到對(c, { 後: () => o.n = i + 1, 題: `<b style="color:var(--金)">${名}　${i + 1}／${n}</b>　${題 && 濾(c) ? 題(c) : ''}${題文(資(c))}` }); 近寫.push(c); 關板(); 畫.閃光(0xffe08a, .2); 音.響('發現'); 字幕(`${名}　${i + 1}／${n}`, '', '#ffe08a', .7); await 停(.35); }
}

/* ---------- 一關 ---------- */
function 首領步(關) { return [['開場'], ['預備'], ['首領', 0], ['首領', 1], ['首領', 2], ['首領寶'], ['補考'], ...(關.終 ? [['終']] : []), ['收尾']]; }
/* 優先複習以前學過的字和課本生字。新玩家題庫不夠時，才加入這一關的生字，先描再考。 */
async function 做暖身(關) {
  const o = 單('暖');
  if (!o.列.length) {
    const 課 = 課新().filter(c => !關.字.includes(c)).slice(0, 3), 池 = 可用().filter(c => !關.字.includes(c));
    const 舊 = 池.length ? 選字(Math.min(課.length ? 3 : 5, 池.length), [], 池) : [], 範 = 範圍字(), 急 = 舊.filter(c => S.R.字[c]?.step === 0 || 到期錯(c, 今天()) || 範.includes(c));
    o.列 = [...急, ...課, ...舊.filter(c => !急.includes(c))];   /* 範圍裡的新字排在範圍外的熟字前面 */
    if (o.列.length < 5) o.列.push(...選字(5 - o.列.length, [], [...關.字]));
    存();
  }
  for (let i = o.n; i < o.列.length; i++) {
    let c = o.列[i];
    /* 課本被刪掉、這個字沒有教材了：換一個能考的，題數不變 */
    if (!有字(c) || !資(c)) { c = [...選字(1, o.列), ...選字(1, o.列, [...關.字])].find(x => !o.列.includes(x)); if (!c) continue; o.列[i] = c; 存(); }
    await 寫到對(c, { 後: () => { o.n = i + 1; if (課新().includes(c)) 收課(c); } }); 關板(); 近寫.push(c);
  }
}
const 做機關 = async 關 => { const 名 = 本章().機關; await (機關[名] ? 機關[名](關) : 機關表[名](關, 工具箱())); };
/* 還沒進到關卡就讀不到東西（斷線）：不要停在沒有按鈕的畫面 */
let 進好 = false;
async function 玩關(章, 關號) {
  進好 = false;
  try { return await 玩關內(章, 關號); }
  catch (e) {
    if (進好 || 自動) throw e;
    console.warn('進關讀取失敗', e); 顯('#載', 0); 畫.藏杖(true);
    const 頁 = 開頁('<div class="板" style="max-width:560px"><h2>門還沒打開</h2><p>有些東西還沒讀到，可能是網路斷了。進度都還在。</p><div class="鈕列"><button id="回">回到標題</button><button class="主" id="再試">再試一次</button></div></div>');
    頁.querySelector('#回').onclick = () => { 音.響('鈕'); 標題(); };
    頁.querySelector('#再試').onclick = () => { 音.響('鈕'); 畫.藏杖(false); 玩關(章, 關號); };
  }
}
async function 玩關內(章, 關號) {
  await 載章(章); if (S.進.章 !== 章 || S.進.關 !== 關號) S.進 = { 章, 關: 關號, 步: 0 }; const 關 = 本關(), 步們 = 關.首領 ? 首領步(關) : []; if (關.首領) S.進.排 = 2; else S.進 = 探索進度(S.進); delete S.進.問; 收旁(); const 名 = 找場景(章, 關號, 關); 收頁(); Object.assign(計, { 人: 0, 題: 0, 對: 0, 寫: 0, 格擋: 0, 補: 0, 自由: 0, 錯字: [], 字: [], 新靈: [], 升靈: [] }, S.進.計 || {}, { 起時: 畫.時() }); 心 = S.進.心 > 0 ? Math.min(S.進.心, 滿心()) : 滿心(); 魔 = S.進.魔 || 0; 連 = S.進.連 || 0; 近寫 = [];
  if (關.首領 && S.進.步 >= 步們.length && !計.題) S.進 = { 章, 關: 關號, 步: 0 };
  /* 存檔裡的進度要和這一關對得上，對不上就回到還沒完成的那一步 */
  if (關.首領) { const q = S.進.首, 全 = 章字(); if (q) { q.考 = [...new Set(q.考)].filter(c => 全.includes(c)); q.待 = [...new Set(q.待)].filter(c => 全.includes(c) && !q.考.includes(c)); q.待.push(...全.filter(c => !q.考.includes(c) && !q.待.includes(c))); } if (q ? 計.對 < q.考.length : S.進.步 > 5) S.進 = { 章, 關: 關號, 步: 0 }; else if (S.進.步 > 5 && q.待.length) S.進.步 = 5; }
  else { const q = S.進.聽; if (q && !([...關.字].every(c => q.列.includes(c)) && q.列.length === 關.字.length && Array.isArray(q.錯))) delete S.進.聽; else if (q) { q.錯 = q.錯.filter(c => 關.字.includes(c)); if (!(q.補 >= 0)) q.補 = 0; } if (S.進.做.T && (!計.題 || ![...關.字].every(c => S.教過.includes(c) || S.發[c]?.ok))) {
    for (const k of ['T', '補考', 'E']) delete S.進.做[k];
    S.進.步 = 對應步(S.進.做);
  } }
  S.進.敵 ??= {}; if (!關.首領 && S.進.戰) { const i = ({ 1: 0, 5: 1, 6: 2 })[S.進.步]; if (i !== undefined) { const 幾 = 關.戰[i][1], 發 = (S.進.戰.待 || []).reduce((a, t) => a + [0, .75, 1, 1.35][t.級 || 0] * (t.倍 ?? 1), 0), 血 = S.進.戰.血 ?? 1; S.進.敵[i] ??= { 血: 血 <= 0 ? 0 : Math.max(.03, 血 - 發 / 幾), 用: S.進.戰.用 || {}, 次: 0 }; if (!S.進.敵[i].血) S.進.做[i + 1] = 1; } if (S.進.戰.盾) S.進.盾 = true; S.進.戰 = null; }   /* 舊版打到一半的存檔 */
  有盾 = !關.首領 && !!S.進.盾; 野 = { 家: 關.首領 ? null : 名, 敵: {}, 忙: false }; 野樂 = ''; 畫.玩.忙 = false; 畫.玩.鎖 = null; document.body.classList.remove('寫中');
  const 景 = 各區()[名] || 場景表[名], 續 = S.進.步; let E = {}; 顯('#載', 1); $('#載').style.opacity = 1; 載入條(.1); await 載課本(); await 載自由(); await 畫.預載([...[...S.教過, ...關.字].map(c => 具表[c]?.全).filter(Boolean), 景.牆 || '牆', '地板', '拱門', '吊燈', '書架', '摺摺', '寶箱', '門', ...Object.values(景.擺 || {}), ...關.戰.map(x => x[0]), '名碑', ...[...new Set([...S.教過, ...關.字].map(c => 資(c)?.屬).filter(Boolean))].map(a => '效_' + 屬性表[a].模)].filter(x => 模型表[x]), p => 載入條(.1 + p * .8)); 
  if (關.首領) {
    await 畫.進場景(名);
    if (續 < 5) E[0] = await 畫.叫敵(關.戰[0][0], '1', 2);
    畫.醒來(.15 + .85 * 續 / 步們.length);
  } else {
    const 區 = 各區()[名] && Object.hasOwn(各區(), S.進.區) ? S.進.區 : 名;
    if (各區()[區]) 沿用野日();
    await 佈區(區, 各區()[區]?.通[S.進.入口]?.[0]);
  }
  進好 = true; 顯('#頂', 1); 畫頂(); 音.換樂('探索'); $('#載').style.opacity = 0; await new Promise(r => setTimeout(r, 400)); 顯('#載', 0);
  字幕(關.名, 續 ? '接著上次的地方繼續' : `第 ${章} 章　第 ${關號} 關`, '#ffb13d', 2.2); await 停(1.6);
  /* 上次寫錯、還沒補對就離開：先把那個字補寫完 */
  /* 上次斷線、讀不到字形的字先記在 補欠，不會被別題清掉；讀得到了再補 */
  if (!S.進.補寫中 && S.補欠?.length) { await 載字([...S.補欠]).catch(() => { }); const c = S.補欠.find(有字); if (c) { S.補欠 = S.補欠.filter(x => x !== c); S.進.補寫中 = c; 存(); } }
  if (S.進.補寫中) { const c = S.進.補寫中; if (!有字(c)) await 載字([c]).catch(() => { }); if (有字(c) && !未校.has(c)) { await 話([['摺摺', `剛才的「${c}」還沒寫好，我們先把它寫完。`]]); let r; const 名 = !資(c) ? 發題(c) : 步們[S.進.步]?.[0] === '終' && S.進.名 && 關.終.字[S.進.名 - 1] === c ? 名題(關, S.進.名 - 1) : 續碑(c); do { await 描練(c); r = await 考寫(c, { ...名, 型: '補寫', 後: 補好 }); } while (!r.對); 關板(); } if (有字(c) || 未校.has(c)) { delete S.進.補寫中; 存(); } else { S.補欠 = [...new Set([...(S.補欠 || []), c])]; delete S.進.補寫中; 存(); 字幕(`「${c}」還沒寫好`, '現在讀不到這個字，網路好了再回來寫', '#ffd0a0', 2); await 停(1.2); } }
  if (S.進.大招) { const { 詞, 得 } = S.進.大招; if (!關.首領 && [...詞].length === 2 && [...詞].every(c => 有字(c) && 資(c)) && Array.isArray(得)) { await 話([['摺摺', '剛才的雙字大招寫到一半，接著把它寫完。']]); await 場大招(詞, 得); if (S.進.大備) 字幕('大招準備好了！', '靠近怪物，按「雙字大招」就能放', '#ffe6a0', 2); } delete S.進.大招; 存(); }
  if (S.進.待反 !== undefined) { const 場 = S.進.待反; delete S.進.待反; if (!關.首領 && S.進.敵?.[場]?.血 > 0) { const 擋 = 有盾; const 倒 = !擋 && 心 <= 1; if (擋) S.進.盾 = 有盾 = false; else S.進.心 = 心 = 倒 ? 滿心() : 心 - 1; 存(); 畫頂(); 音.響(擋 ? '擋' : '受'); 字幕(擋 ? '護盾擋住了！' : '剛才的反擊打過來了！', '', 擋 ? '#8ffff0' : '#ffb0c0', 1.6); await 停(1); if (倒) await 話([['摺摺', '還好嗎？我的紙給你靠一下。來，心補滿了，我們繼續！']]); } 存(); }
  if (!關.首領) await 探索(關);
  else for (; S.進.步 < 步們.length;) {
    const [類, a, b] = 步們[S.進.步]; 測 && (window.墨.步 = 類 + (a ?? ''));
    if (類 === '開場') await 話(關.開場);
    else if (類 === '終') {
      if (!S.進.名) await 話(關.終.前); S.進.名 ??= 0; for (let i = S.進.名; i < 關.終.字.length;) { const c = 關.終.字[i]; let r = null; r = await 寫到對(c, { ...名題(關, i), 後: () => { S.進.名++; 存(); } }); i++; 畫.閃光(0xffe6a0, .5); 音.響('完美'); 字幕([...關.終.字].slice(0, i).join('　'), '', '#ffe08a', 1.3); await 停(1); }
      畫.閃光(0xfff4d0, 1); 音.響('勝'); 字幕(關.終.字, '名字回來了', '#ffe08a', 3); await 停(2.6); await 話(關.終.後);
    }
    else if (類 === '補考') {
      await 補考(章字()); S.進.補過 = 欠();
      const o = 單('加考'); const 外錯 = () => 欠().filter(c => 計.錯字.includes(c) && !章字().includes(c) && 有字(c));
      if (!o.定) { o.列 = [...new Set([...外錯(), ...到期補(3)])]; o.定 = 1; 存(); }   /* 這一場自由寫錯的前章字也要補；題單存起來，重開也還是這些字 */
      const 次 = o.次 ??= {}, 記次 = c => 次[c] = (次[c] || 0) + 1;   /* 每個前章字最多考三次；次數存起來，重開不重算 */
      for (let i = o.n; i < o.列.length; i++) { const c = o.列[i]; if (!有字(c) || !要補(c)) { o.n = i + 1; 存(); continue; } await 寫到對(c, { 後: () => { o.n = i + 1; 記次(c); } }); 近寫.push(c); }
      for (let a; (a = 外錯().filter(c => (次[c] || 0) < 3)).length;) for (const c of a) { await 寫到對(c, { 後: () => 記次(c) }); 近寫.push(c); }
      關板(); await 齊考(關);   /* 剛才又寫錯的本章字，要重新考到對才算過關 */
    }
    else if (類 === '收尾') { await 齊考(關); await 話(關.收尾); }
    else if (類 === '預備') { await 話([['摺摺', '進去之前，先確認幾個咒語！']]); const q = 備首(); S.進.子 ??= 0; while (S.進.子 < 6 && q.待.length) { const c = q.待[0]; await 考寫(c, { 後: () => { S.進.子++; 存(); } }); 近寫.push(c); } delete S.進.子; }
    else if (類 === '首領') {
      const q = 備首(); if (!a) await 走('1', `靠近${關.首領}`); const w = 關.戰[0], 次 = S.進.層?.[0] === a ? S.進.層[1] : Math.max(Math.ceil(w[1] / 3), Math.round(q.待.length / (3 - a) * .6)); S.進.層 = [a, 次]; 存();   /* 這一層的血量上限只算一次，重開也一樣 */ if (a) await 話([關.途中[a - 1] || 關.途中[0], ['摺摺', a === 1 ? '第一層洗掉了！累了就按右上角休息，進度會存好。' : '只剩最後一層！休息一下也沒關係，進度會存好。']], false);
      await 戰鬥(E[0], [w[0], 次, w[2]], { 首領: true, 始: null, 段: `　第 ${a + 1} 層墨` }); 畫.閃光(0xffe6a0, .8); 音.響('倒'); if (a === 2) await 畫.淨化(E[0]); await 停(.4);
    }
    else if (類 === '首領寶') { await 齊考(關); await 開箱(關); }
    S.進.步++; S.進.戰 = null; delete S.進.聽; delete S.進.名; S.進.魔 = 魔; 畫.醒來(.15 + .85 * S.進.步 / 步們.length); 存();
  }
  await 過關(章, 關號, 關);
}
/* 寶箱封印＝聽寫這一關的 8 個新字；寫錯的最後再補一次（補寫不重複計分，今天稍後和明天會再考） */
async function 聽寫(字) {
  if (!Array.isArray(S.進.聽?.列)) S.進.聽 = { 列: 洗牌(字), n: 0, 錯: [], 補: 0 }; const q = S.進.聽; 存(); await 話([['摺摺', q.n ? `封印還剩 ${q.列.length - q.n} 個字，繼續！` : '寶箱要聽寫！八個字都寫回去，封印才會打開。']]);
  while (q.n < q.列.length) { const c = q.列[q.n]; await 寫到對(c, { 後: r => { if (!r.對) q.錯.push(c); q.n++; 存(); } }); 近寫.push(c); 關板(); 字幕(`封印 ${q.n}／${q.列.length}`, '', '#ffe08a', .8); 音.響('發現'); }
  if (q.錯.length) { if (!q.補) await 話([['摺摺', `再把${q.錯.map(c => `「${c}」`).join('')}寫一次，就大功告成！`]]); while (q.補 < q.錯.length) { const c = q.錯[q.補]; await 寫到對(c, { 後: () => { q.補++; 存(); } }); 近寫.push(c); } 關板(); }
}
/* 今天寫錯、還沒補對的字，這一關結束前再考一次 */
const 欠 = () => { const 可 = 可用(); return Object.keys(S.R.字).filter(c => S.R.字[c].step === 0 && 可.includes(c)); };
/* 首頁提醒：剛錯的，加上以前錯過、今天該再寫、還沒學會的 */
const 到期錯 = (c, 今) => { const x = S.R.字[c]; return !!x && x.step >= 1 && x.ng > 0 && (!x.learned || x.step <= 2) && x.due <= 今; };
const 該補 = () => { const 可 = 可用(), 今 = 今天(); return [...new Set([...欠(), ...Object.keys(S.R.字).filter(c => { return 到期錯(c, 今) && 可.includes(c); })])]; };
/* 每關結束前一定考到：今天到期、以前錯過的字。輪不到的、做不了機關的都在這裡補 */
const 到期補 = (n = 5) => { const 今 = 今天(), 可 = 可用(); return Object.keys(S.R.字).filter(c => 到期錯(c, 今) && 可.includes(c) && 有字(c)).sort((a, b) => { const p = S.R.字[a], q = S.R.字[b]; return p.learned - q.learned || (p.due < q.due ? -1 : p.due > q.due ? 1 : 0); }).slice(0, n); };
/* 排進題單以後，可能已經在練習室或別關補對了：還需要才考 */
const 要補 = c => S.R.字[c]?.step === 0 || (!!S.R.字[c] && 到期錯(c, 今天()));
/* 首領關：這一章的字全部默對，才能過關 */
async function 齊考(關) {
  const q = 備首(); for (const c of 章字()) if (!q.考.includes(c) && !q.待.includes(c)) q.待.push(c);
  if (!q.待.length) return; await 話([[關.首領, '我身上還有幾個字沒有亮。幫我寫完，好嗎？']]);
  while (q.待.length) { const c = q.待[0]; const r = await 寫到對(c); 關板(); if (r.對) 字幕(c, '', '#ffe08a', .7); }
}
/* 自由探索的補考也保留每輪題序。第一輪做完後，只重考還沒補對的字。 */
async function 普通補考(名, 限 = null) {
  const o = 單(名), p = S.進;
  p.新錯 ??= 限 ? [...限] : 欠().filter(c => 計.錯字.includes(c) && !(p.補過 || []).includes(c));
  p.發新 ??= 發欠();
  if (!o.列.length) {
    o.列 = 限 ? 洗牌(欠()).filter(c => 限.includes(c)) : (d => { const 本 = 欠().filter(c => 計.錯字.includes(c)), 舊 = 欠().filter(c => !本.includes(c)); return [...洗牌([...本, ...洗牌(舊).slice(0, Math.max(0, 10 - 本.length - d.length))]), ...d.filter(c => !本.includes(c))]; })(到期補());   /* 這一關寫錯的全部都考；以前留下的才有上限 */
    o.輪 = 0; if (!限) S.進.補過 = [...new Set([...(S.進.補過 || []), ...o.列])]; 存();   /* 只有真的考到的才算補過 */
  }
  /* 補考中斷後又寫錯的字，接在後面 */
  else if (限) { const 又 = 限.filter(c => !o.列.slice(o.n).includes(c)); if (又.length) { o.列.push(...洗牌(又)); 存(); } }
  p.新錯 = p.新錯.filter(c => !o.列.slice(o.n).includes(c));
  const 剩 = o.列.slice(o.n).filter(要補).length;
  if (剩) await 話([['摺摺', `有 ${剩} 個字溜走了。我們把它們找回來！`]]);
  while (o.列.length) {
    for (let i = o.n; i < o.列.length; i++) {
      const c = o.列[i]; if (!可用().includes(c) || !要補(c)) { o.n = i + 1; 存(); continue; }
      await 寫到對(c, { 後: () => { o.n = i + 1; 除新錯('新錯', c); } }); 近寫.push(c);
    }
    if (o.輪 >= 2) break;
    const 再 = 欠().filter(c => o.列.includes(c)); if (!再.length) break;
    o.列 = 洗牌(再); o.輪++; o.n = 0; 存();
  }
  const b = 單(名 + '發');
  { const 又 = 發欠().filter(c => (!限 || p.發新.includes(c)) && !b.列.slice(b.n).includes(c)); if (又.length) { b.列.push(...洗牌(又)); 存(); } }   /* 中斷後又寫錯的也接在後面 */
  if (b.n < b.列.length) await 話([['摺摺', '你自己發現的字，有幾個筆順還不熟。再寫一次就記住了！']]);
  for (let i = b.n; i < b.列.length; i++) {
    const c = b.列[i]; if (發欠().includes(c)) await 寫到對(c, { ...發題(c), 型: '發', 後: () => { b.n = i + 1; 除新錯('發新', c); } });
  }
  關板();
}
async function 補考(限 = null) { await 補欠(限); const b = 洗牌(發欠()); if (b.length) { await 話([['摺摺', '你自己發現的字，有幾個筆順還不熟。再寫一次就記住了！']]); for (const c of b) await 寫到對(c, { ...發題(c), 型: '發' }); 關板(); } }
async function 補欠(限) { let a = 洗牌(欠()).filter(c => !限 || 限.includes(c)).slice(0, 限 ? 40 : 10); if (!a.length) return; await 話([['摺摺', `有 ${a.length} 個字剛才溜走了。我們把它們找回來！`]]); for (let 輪 = 0; a.length && 輪 < 3; 輪++) { for (const c of a) { await 寫到對(c); 近寫.push(c); } const 前 = a; a = 洗牌(欠()).filter(c => 前.includes(c)); } 關板(); }
async function 開箱(關, 領 = null) { if (!領) await 畫.開箱(); const [類, 名, k, v] = 關.寶; if (!S.寶.some(b => b[1] === 名)) S.寶.push(關.寶); if (領) { 心 = S.進.心 = 滿心(); 領(); await 畫.開箱(); } 音.響('勝'); 字幕(名, `得到${類}：${{ 傷: '魔法傷害', 心: '心', 魔: '魔力' }[k]} +${v}`, '#ffe08a', 2.4); 心 = S.進.心 = 滿心(); 畫頂(); await 停(2); 存(); }
async function 過關(章, 關號, 關) {
  const 遊 = 畫.時() - 計.起時, 率 = 計.題 ? 計.對 / 計.題 : 0, 星 = 率 >= .95 ? 3 : 率 >= .8 ? 2 : 1, k = `${章}-${關號}`, 舊 = S.過[k]; S.過[k] = { 星: Math.max(星, 舊?.星 || 0), 日: 今天() }; const 分 = Math.round((S.進.秒 || 0) / 60); S.段.push({ k, 日: 今天(), 題: 計.題, 對: 計.對, 分 }); S.段 = S.段.slice(-200); let 下 = 關號 < 6 ? [章, 關號 + 1] : [章 + 1, 1]; if (S.主) { 下 = [S.主.章, S.主.關]; } S.進 = S.主 || { 章: 下[0], 關: 下[1], 步: 0 }; delete S.主; 存(); 音.響('勝'); 畫.玩.可動 = false; if (測) window.墨.果 = { k, 遊戲秒: Math.round(遊), 孩子秒: Math.round(計.人), 分: +((遊 + 計.人) / 60).toFixed(1), 題: 計.題, 對: 計.對, 寫: 計.寫, 格擋: 計.格擋, 補: 計.補, 字: 計.字.length };
  const 章完 = 關號 === 6, 頁 = 開頁(`<div class="板"><h2>${章完 ? `第 ${章} 章完成！` : `${關.名}　過關`}</h2><div class="數"><div><b>${'★'.repeat(星)}${'☆'.repeat(3 - 星)}</b>星星</div><div><b>${計.題}</b>題</div><div><b>${Math.round(率 * 100)}%</b>答對率</div><div><b>${計.字.length}</b>個不同的字</div></div>${!計.題 ? '' : 計.錯字.length ? `<h3>這一關練過的錯字，過幾天還會再見面</h3><div class="字磚">${計.錯字.map(c => `<b class="錯">${c}</b>`).join('')}</div>${(a => a.length ? `<p>${a.map(c => `「${c}」`).join('')}還沒自己寫對，回到標題可以先練一次。</p>` : '')(計.錯字.filter(c => 欠().includes(c)))}` : '<h3>全部答對，太厲害了！</h3>'}${計.新靈.length || 計.升靈.length ? `<p class="收果">${計.新靈.length ? `收進 ${計.新靈.length} 個新字靈` : ''}${計.新靈.length && 計.升靈.length ? '，' : ''}${計.升靈.length ? `${計.升靈.length} 個升級` : ''}！</p>` : ''}<p>${分 ? `這一段玩了 ${分} 分鐘。` : ''}眼睛休息一下，看看遠方再回來。</p><div class="鈕列"><button id="回">回到標題</button>${下[0] <= 可玩章 ? '<button class="主" id="下">繼續下一關</button>' : ''}</div></div>`);
  頁.querySelector('#回').onclick = 標題; const n = 頁.querySelector('#下'); if (n) n.onclick = () => 玩關(...下); if (下[0] > 可玩章) 頁.querySelector('p').textContent += 下[0] > 總章 ? '　恭喜你把整座學院寫回來了！練習室每天都有新的複習等你。' : '　下一章正在準備中，可以先到練習室複習。';
}

/* ---------- 頁面 ---------- */
export function 開頁(h, 類 = '') { 畫.玩.可動 = false; const e = $('#紙頁'); e.className = 類; e.innerHTML = h; e.scrollTop = 0; if (藏字) 遮(藏字); 顯('#紙頁', 1); 顯('#頂', 0); 顯('#標的', 0); 顯('#搖', 0); 顯('#看', 0); 顯('#寫鈕', 0); 顯('#圖小', 0); return e; }
export const 收頁 = () => { 顯('#紙頁', 0); $('#紙頁').innerHTML = ''; };
const 載入條 = p => { $('#載 .條 i').style.width = p * 100 + '%'; };
export function 標題() {
  收旁(); 音.換樂('標題'); 畫.藏杖(true); 畫.送客(); const 新 = !S.教過.length && !S.進.步, 欠字 = 該補(), 完 = S.進.章 > 可玩章, g = 完 ? null : 章們[S.進.章].關[S.進.關 - 1];
  const e = 開頁(`<div class="題名"><h1>墨光學院</h1><p>寫出筆順正確的字，字就會變成魔法。</p>${完 ? `<p>${可玩章 >= 總章 ? '全部章節都完成了！每天到練習室複習，字才會記得牢。' : '目前的章節都完成了，下一章準備中。'}</p>` : `<button class="主" id="玩">${新 ? '開始冒險' : `${S.主 ? '繼續重玩' : '繼續'}：第 ${S.進.章} 章　${g.名}`}</button>`}${S.主 ? '<button id="主線">結束重玩，回到主線</button>' : ''}${欠字.length ? `<button id="欠">今天還有 ${欠字.length} 個字要再寫一次</button>` : ''}<button id="鑑">字靈圖鑑　${Object.keys(S.鑑).length}</button><button id="章">選擇關卡</button><button id="練">練習室</button><button id="家">家長專區</button></div>`, '標題'); const f = (s, g2) => { const b = e.querySelector(s); if (b) b.onclick = () => { 音.解鎖(); 音.響('鈕'); g2(); }; };
  f('#玩', () => { 畫.藏杖(false); 玩關(S.進.章, S.進.關); }); f('#主線', () => { S.進 = S.主; delete S.主; 存(); 標題(); }); f('#欠', () => 練這些(洗牌(欠字).slice(0, 10))); f('#鑑', () => 圖鑑頁()); f('#章', 選關); f('#練', () => 練習頁()); f('#家', () => 家長頁());
}
function 選關() {
  const 線 = S.主 || S.進;
  const e = 開頁(`<div class="板"><div class="頂列"><h2>選擇關卡</h2><button id="回">回到標題</button></div>${Object.values(章們).map(d => `<h3>第 ${d.章} 章　${d.名}</h3><div class="關列">${d.關.map((g, i) => { const k = `${d.章}-${i + 1}`, 過 = S.過[k], 今 = 線.章 === d.章 && 線.關 === i + 1, 可 = 過 || 今; return `<button data-k="${k}" class="${今 ? '今' : ''}" ${可 ? '' : 'disabled'}>${i + 1}　${g.名}<small>${過 ? '★'.repeat(過.星) + '☆'.repeat(3 - 過.星) : 今 ? '進行到這裡' : '還沒開放'}　${g.字 ? [...g.字].join(' ') : '首領總複習'}</small></button>`; }).join('')}</div>`).join('')}<p>重玩舊關卡不會影響進度，練習紀錄照樣會算。</p></div>`); e.querySelector('#回').onclick = 標題;
  e.querySelectorAll('[data-k]').forEach(b => b.onclick = () => { const [c, n] = b.dataset.k.split('-').map(Number), 主 = { ...線 }; if (S.主 && !(S.進.章 === c && S.進.關 === n) && (S.進.步 > 0 || S.進.計?.題) && !b.dataset.好) return 換重玩(() => { b.dataset.好 = 1; b.onclick(); }); 畫.藏杖(false); if (線.章 === c && 線.關 === n) { if (S.主) { S.進 = S.主; delete S.主; } return 玩關(c, n); } if (S.主 && S.進.章 === c && S.進.關 === n) return 玩關(c, n); S.主 = 主; S.進 = { 章: c, 關: n, 步: 0 }; 玩關(c, n); });
}
/* 只留一份重玩進度：換關之前先說清楚 */
function 換重玩(換) {
  const g = 章們[S.進.章].關[S.進.關 - 1], e = 開頁(`<div class="板" style="max-width:560px"><h2>「${g.名}」還沒玩完</h2><p>換別的關卡，這一關下次要從頭開始。主線進度、星星和寫過的字都會留著。</p><div class="鈕列"><button id="留">接著玩這一關</button><button class="主" id="換">換關卡</button></div></div>`);
  e.querySelector('#留').onclick = () => { 畫.藏杖(false); 玩關(S.進.章, S.進.關); }; e.querySelector('#換').onclick = 換;
}
async function 暫停() { 音.響('鈕'); if (野?.換區 || !$('#紙頁').hidden) return; const 動 = 畫.玩.可動; 畫.玩.可動 = false; 畫.凍結(true); 音.靜(); const 顯著 = ['#標的', '#搖', '#寫鈕', '#圖小'].filter(s => !$(s).hidden); const o = S.設定, e = 開頁(`<div class="板" style="max-width:560px"><h2>休息一下</h2><p id="存況" role="status">正在存進度…</p><p>${[['樂', '音樂'], ['聲', '音效'], ['念', '朗讀'], ['左手', '左手寫字']].map(([k, t]) => `<label><input type="checkbox" data-k="${k}" ${o[k] ? 'checked' : ''}>${t}</label>`).join('')}</p><div class="鈕列"><button id="回">存檔，回到標題</button><button class="主" id="續">繼續</button></div></div>`); e.querySelectorAll('input').forEach(i => i.onchange = () => { o[i.dataset.k] = i.checked; 套設定(); 存(); }); e.querySelector('#續').onclick = () => { 收頁(); 畫.凍結(false); 顯('#頂', 1); 顯著.forEach(s => 顯(s, 1)); 畫.玩.可動 = 動; }; const 況 = async () => { S.進.魔 = 魔; const 好 = await 存穩(S), p = e.querySelector('#存況'); if (p) p.textContent = 好 ? '進度已經存好了。' : '進度還沒存好，可能是這台裝置的空間滿了。先不要關掉，清出空間後再按一次「存檔」。'; if (藏字) 遮(藏字); return 好; }; 況();
  e.querySelector('#回').onclick = async () => { const b = e.querySelector('#回'); b.disabled = true; if (await 況()) setTimeout(() => location.reload(), 60); else b.disabled = false; }; }
export function 套設定() { try { 音.設音(S.設定); } catch { } document.body.classList.toggle('左手', !!S.設定.左手); }

/* ---------- 開機 ---------- */
(async () => {
  try {
    過期時(() => {
      const d = document.createElement('div'); d.id = '舊頁'; d.style.cssText = 'position:fixed;inset:0;z-index:99;display:grid;place-items:center;background:rgba(10,15,30,.88)';
      d.innerHTML = '<div style="max-width:min(520px,86vw);text-align:center;color:#fff2cf;background:#1d2746;border:2px solid #ffd98a;border-radius:22px;padding:10px 30px 24px"><h2>找到更新的進度</h2><p>你之前已經玩到更後面了。按一下，接著玩。</p><div class="鈕列"><button class="主">接著玩</button></div></div>';
      d.querySelector('button').onclick = () => location.reload(); document.body.append(d); try { 畫.玩.可動 = false; 音.靜(); } catch { }
    });
    S = await 讀檔() || 新檔(); if (測 && 參.has('new')) S = 新檔(); 放課本(); 載入條(.1); for (let i = 1; i <= 可玩章; i++) await 載章(i); await 載課本(); 載入條(.3); 板 = new 寫字板($('#寫 canvas'), 說); if (測) window.墨.板 = 板; 接操作(); 套設定(); $('#停鈕').onclick = 暫停; await 畫.啟動($('#景')); 載入條(.5); 畫.玩.速 = +參.get('speed') || 1;
    if (測 && 參.get('at')) { const [c, g, b] = 參.get('at').split('-').map(Number); S.進 = { 章: c, 關: g, 步: b || 0 }; if (參.has('know')) S.教過 = 章們[c].關.slice(0, g - 1).flatMap(x => [...x.字]).concat(b > 2 ? [...章們[c].關[g - 1].字] : []), S.險 = [...S.教過]; }
    if (自動) { $('#載').hidden = true; return 玩關(S.進.章, S.進.關); }
    await 畫.預載(['牆', '地板', '拱門', '吊燈', '書架', '摺摺', '寶箱', '門'], p => 載入條(.5 + p * .5)); await 畫.進場景(章圖[1].中心); 畫.醒來(Object.keys(S.過).length ? 1 : .35); 標題(); $('#載').style.pointerEvents = 'none'; $('#載').style.opacity = 0; setTimeout(() => 顯('#載', 0), 500);
  } catch (e) { console.error(e.stack || e); $('#載 p').textContent = '載入失敗，請重新整理再試一次。進度還在，不會不見。'; }
})();
