/* 存檔：localStorage 主檔＋前一份備份＋IndexedDB 鏡像。讀檔取序號最大、讀得懂的那份；舊版一律升級，不清掉。 */
import { 新複習, 補鑑 } from './複習.js?v=20270102160051';
const 測 = /[?&]test/.test(globalThis.location?.search || ''), 鍵 = '墨光學院_存檔' + (測 ? '_測試' : ''), 版 = 2;
export const 新檔 = () => ({ 版, 序: 0, 進: { 章: 1, 關: 1, 步: 0 }, 過: {}, R: 新複習(), 教過: [], 險: [], 發: {}, 鑑: {}, 合: {}, 詞: {}, 碑: {}, 寶: [], 發現: {}, 點亮: {}, 足跡: {}, 野日: {}, 秒: 0, 段: [], 設定: { 樂: true, 聲: true, 念: true, 左手: false }, 家長: { 考試日: '', 單元: [], 範圍: [] } });
export const 淨詞 = w => String(w).replace(/[^\p{Script=Han}]/gu, '').slice(0, 8);
export const 升級 = d => { const n = 新檔(), o = { ...n, ...d }; for (const k of ['進', 'R', '設定', '家長', '過', '發現', '發']) o[k] = { ...n[k], ...(d[k] || {}) }; for (const k of ['字', '每日', '題型']) o.R[k] ??= {}; for (const c in o.R.字) { const x = o.R.字[c] = { ...字欄, ...o.R.字[c] }; if (x.step !== null && !x.due) x.due = x.last || '2000-01-01'; if (x.step === null) x.learned = false; } for (const k of ['教過', '寶', '段', '險']) if (!Array.isArray(o[k])) o[k] = []; if (!Array.isArray(o.家長.範圍)) o.家長.範圍 = []; o.家長.單元 = (Array.isArray(o.家長.單元) ? o.家長.單元 : []).filter(u => u && Array.isArray(u.字)).map(u => ({ 名: String(u.名 ?? '生字').slice(0, 20), 字: u.字.filter(x => x && typeof x.字 === 'string' && /^\p{Script=Han}$/u.test(x.字)).map(x => ({ 字: x.字, 詞: (Array.isArray(x.詞) ? x.詞 : []).map(淨詞).filter(w => w.includes(x.字)), ...(/^[ㄅ-ㄩˊˇˋ˙]+$/.test(x.音 || '') ? { 音: x.音 } : {}), ...(typeof x.句 === 'string' && x.句.length <= 60 && x.句.includes(x.字) && /^[\p{Script=Han}，。！？、：；「」（）]+$/u.test(x.句) ? { 句: x.句 } : {}) })) })); const 名 = o.家長.單元.map(u => u.名); o.家長.範圍 = [...new Set(o.家長.範圍.filter(k => typeof k === 'string').map(k => (d.版 || 0) < 2 && 名.includes(k) && !o.家長.範圍.includes('課:' + k) ? '課:' + k : k))];   /* 第 2 版起課本的識別碼一律有「課:」 */ if (!物(o.家長.選音)) o.家長.選音 = {};
  for (const p of [o.進, o.主]) if (p) { if (p.戰 && !(物(p.戰) && p.戰.血 >= 0 && p.戰.血 <= 1)) p.戰 = null; if (p.戰) p.戰.待 = (Array.isArray(p.戰.待) ? p.戰.待 : []).filter(x => 物(x) && typeof x.字 === 'string' && /^\p{Script=Han}$/u.test(x.字) && 整(x.級, 0, 3) && x.倍 >= 0 && x.倍 <= 3).slice(0, 2); if (!Array.isArray(p.聽?.列) || !p.聽.列.length || !整(p.聽.n, 0, p.聽.列.length)) delete p.聽; else { if (!Array.isArray(p.聽.錯)) p.聽.錯 = []; if (!整(p.聽.補, 0, p.聽.錯.length)) p.聽.補 = 0; } if (p.首 && !(Array.isArray(p.首.待) && Array.isArray(p.首.考))) delete p.首; if (p.計 && !(Array.isArray(p.計.錯字) && Array.isArray(p.計.字) && 整(p.計.題, 0, 1e5))) delete p.計; if (!(Array.isArray(p.問?.列) && 整(p.問.n, 0, 8))) delete p.問; if (!整(p.名, 0, 3)) delete p.名; if (typeof p.補寫中 !== 'string') delete p.補寫中; if (p.子 !== undefined && !整(p.子, 0, 7)) delete p.子; }
  if (!物(d.鑑)) o.鑑 = 補鑑(o.R, o.發); for (const c in o.鑑) if (!/^\p{Script=Han}$/u.test(c) || !整(o.鑑[c]?.級, 1, 3) || !/^\d{4}-\d\d-\d\d$/.test(o.鑑[c].日)) delete o.鑑[c]; if (!物(o.合)) o.合 = {}; if (!物(o.詞)) o.詞 = {}; if (!物(o.碑)) o.碑 = {}; for (const w in o.詞) if (!/^\p{Script=Han}{2}$/u.test(w)) delete o.詞[w];
  for (const k of ['點亮', '足跡', '野日']) if (!物(o[k])) o[k] = {};
  for (const [區, 字] of Object.entries(o.點亮)) if (typeof 字 !== 'string' || !/^\p{Script=Han}$/u.test(字)) delete o.點亮[區];
  o.版 = 版; if (!Array.isArray(d.險)) { /* 舊檔沒記哪些字是冒險教的：課本裡沒有的就是 */ const 課 = new Set((Array.isArray(o.家長.單元) ? o.家長.單元 : []).flatMap(u => (u?.字 || []).map(x => x.字))); o.險 = o.教過.filter(c => !課.has(c)); } return o; };
/* 內容也要合理才算讀得懂，不然改用備份 */
const 整 = (v, a, b) => Number.isInteger(v) && v >= a && v <= b, 物 = v => !!v && typeof v === 'object' && !Array.isArray(v);
/* 一般關的步只給舊介面看，進度以做為準。舊版步數指向下一件要做的事。 */
const 舊步 = [0, 1, 1, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
const 順序 = ['開場', '1', 'G', 'M', '途中', '2', '3', 'T', '補考', 'E'];
export const 對應步 = 做 => { const i = 順序.findIndex(k => !做[k]); return i < 0 ? 順序.length : i; };
export function 探索進度(p) {
  if (p.關 === 6) return { ...p };
  const 做 = {}, 步 = p.排 === 3 ? 0 : p.排 === 2 ? p.步 : 舊步[p.步] || 0;
  順序.forEach((k, i) => { if (i < 步 || (p.排 === 3 || k === 'G' || k === 'M') && p.做?.[k] === 1) 做[k] = 1; });
  for (let i = 0; i < 3; i++) if (p.敵?.[i]?.血 === 0) 做[i + 1] = 1;
  const q = { ...p, 做, 排: 3, 步: 對應步(做) };
  delete q.子;
  return q;
}
/* 每關的步數不同；首領打到一半以後一定有待考清單 */
const 步合 = (p, d) => 整(p.步 ?? 0, 0, p.關 === 6 ? (p.章 === 10 ? 9 : 8) : 12) && !(p.關 === 6 && p.步 > 3 && !(Array.isArray(p.首?.待) && Array.isArray(p.首?.考))) && !(p.排 !== 2 && p.排 !== 3 && p.步 > 3 && !(d.教過?.length >= 4))   /* 新版生字邊玩邊學，不看這個 */;
export const 合理 = d => 物(d) && 物(d.R) && (d.R.字 === undefined || 物(d.R.字)) && [d.進, d.主].every((p, i) => (i && p === undefined) || (物(p) && 整(p.章, 1, 11) && 整(p.關, 1, 6) && 步合(p, d))) && (d.教過 === undefined || Array.isArray(d.教過)) && (d.寶 === undefined || Array.isArray(d.寶)) && (d.家長 === undefined || 物(d.家長));
/* 很早的格式沒有章號，就是第 1 章 */
const 補舊 = d => { if (物(d) && 物(d.進) && d.進.章 === undefined && 整(d.進.關, 1, 6)) d.進.章 = 1; return d; };
const 解 = s => { try { const d = 補舊(JSON.parse(s)); return 合理(d) ? d : null; } catch { return null; } };
const 字欄 = { n: 0, ok: 0, ng: 0, first: null, step: null, due: null, learned: false, seq: 0 };
const 庫 = () => new Promise(r => { try { const q = indexedDB.open(鍵, 1); q.onupgradeneeded = () => q.result.createObjectStore('s'); q.onsuccess = () => r(q.result); q.onerror = () => r(null); } catch { r(null); } });
async function 讀鏡() { const d = await 庫(); if (!d) return null; return new Promise(r => { const q = d.transaction('s').objectStore('s').get('檔'); q.onsuccess = () => r(q.result ? 解(q.result) : null); q.onerror = () => r(null); }); }
async function 寫鏡(s) { const d = await 庫(); if (!d) return; d.transaction('s', 'readwrite').objectStore('s').put(s, '檔'); d.close(); }
export async function 讀檔() {
  const a = []; for (const k of [鍵, 鍵 + '_備份']) { try { a.push(解(localStorage.getItem(k))); } catch { } } a.push(await Promise.race([讀鏡(), new Promise(r => setTimeout(r, 1500))]));
  try { const 原 = localStorage.getItem(鍵); if (原 && !a[0]) localStorage.setItem(鍵 + '_讀不懂', 原); } catch { }   /* 讀不懂的也留一份，不直接蓋掉 */
  const d = a.filter(Boolean).sort((x, y) => (y.序 || 0) - (x.序 || 0))[0]; navigator.storage?.persist?.().catch(() => { }); try { 末 = localStorage.getItem(鍵); } catch { } return d ? 升級(d) : null;
}
/* 兩個分頁同時開著：別頁存過新的進度，這一頁就不能再存，不然會把新的蓋掉。末＝這一頁最後讀到或寫下的內容 */
let 鏡時 = 0, 備時 = 0, 末, 舊頁 = false, 通知 = () => { };
export const 過期時 = f => { 通知 = f; if (舊頁) f(); };
const 標舊 = () => { if (舊頁) return; 舊頁 = true; clearTimeout(存檔.t); 通知(); };
globalThis.addEventListener?.('storage', e => { if (e.key === 鍵 && e.newValue !== null && 末 !== undefined && e.newValue !== 末) 標舊(); });
export function 存檔(S) {
  if (舊頁) return; try { const 今 = localStorage.getItem(鍵); if (今 !== null && 末 !== undefined && 今 !== 末) return 標舊(); } catch { }
  S.序++; const s = JSON.stringify(S), t = Date.now();
  try { if (t - 備時 > 60000) { const 舊 = localStorage.getItem(鍵); if (舊 && 解(舊)) localStorage.setItem(鍵 + '_備份', 舊); 備時 = t; } localStorage.setItem(鍵, s); 末 = s; } catch (e) { console.warn('localStorage 存不進去，改存 IndexedDB', e); 鏡時 = 0; }
  if (t - 鏡時 > 2000) { 鏡時 = t; 寫鏡(s); } else { clearTimeout(存檔.t); 存檔.t = setTimeout(() => 寫鏡(JSON.stringify(S)), 2100); }
}
/* 小東西另外放（不進存檔和備份碼）：存小(名, 號, 內容)，號對得上才讀得到；只給名＝清掉 */
export const 存小 = (名, 號, v) => { try { if (v) localStorage.setItem(鍵 + '_' + 名, JSON.stringify({ 號, v })); else localStorage.removeItem(鍵 + '_' + 名); } catch { } }, 讀小 = (名, 號) => { try { const x = JSON.parse(localStorage.getItem(鍵 + '_' + 名)); return x?.號 === 號 ? x.v : null; } catch { return null; } };
export const 匯出 = S => '墨光1:' + btoa(unescape(encodeURIComponent(JSON.stringify(S))));
export function 匯入(s) { s = s.trim(); if (!s.startsWith('墨光1:')) return null; try { const d = 補舊(JSON.parse(decodeURIComponent(escape(atob(s.slice(4)))))); return 合理(d) ? 升級(d) : null; } catch { return null; } }
