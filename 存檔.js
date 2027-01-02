/* 存檔：localStorage 主檔＋前一份備份＋IndexedDB 鏡像。讀檔取序號最大、讀得懂的那份；舊版一律升級，不清掉。 */
import { 新複習, 補自, 補鑑 } from './複習.js?v=20270103024411';
const 測 = /[?&]test/.test(globalThis.location?.search || ''), 鍵 = '墨光學院_存檔' + (測 ? '_測試' : ''), 版 = 2;
export const 新檔 = () => ({ 版, 序: 0, 進: { 章: 1, 關: 1, 步: 0 }, 過: {}, R: 新複習(), 教過: [], 險: [], 發: {}, 鑑: {}, 合: {}, 詞: {}, 碑: {}, 寶: [], 發現: {}, 點亮: {}, 足跡: {}, 野日: {}, 秒: 0, 段: [], 補欠: [], 設定: { 樂: true, 聲: true, 念: true, 左手: false }, 家長: { 考試日: '', 單元: [], 範圍: [] } });
export const 淨詞 = w => String(w).replace(/[^\p{Script=Han}]/gu, '').slice(0, 8);
export const 升級 = d => { const n = 新檔(), o = { ...n, ...d }; for (const k of ['進', 'R', '設定', '家長', '過', '發現', '發']) o[k] = { ...n[k], ...(d[k] || {}) }; for (const k of ['字', '每日', '題型']) o.R[k] ??= {}; for (const c in o.R.字) { const x = o.R.字[c] = { ...字欄, ...o.R.字[c] }; if (x.step !== null && !x.due) x.due = x.last || '2000-01-01'; if (x.step === null) x.learned = false; } 補自(o.R); for (const k of ['教過', '寶', '段', '險']) if (!Array.isArray(o[k])) o[k] = []; if (!Array.isArray(o.家長.範圍)) o.家長.範圍 = []; o.家長.單元 = (Array.isArray(o.家長.單元) ? o.家長.單元 : []).filter(u => u && Array.isArray(u.字)).map(u => ({ 名: String(u.名 ?? '生字').slice(0, 20), 字: u.字.filter(x => x && typeof x.字 === 'string' && /^\p{Script=Han}$/u.test(x.字)).map(x => ({ 字: x.字, 詞: (Array.isArray(x.詞) ? x.詞 : []).map(淨詞).filter(w => w.includes(x.字)), ...(/^[ㄅ-ㄩˊˇˋ˙]+$/.test(x.音 || '') ? { 音: x.音 } : {}), ...(typeof x.句 === 'string' && x.句.length <= 60 && x.句.includes(x.字) && /^[\p{Script=Han}，。！？、：；「」（）]+$/u.test(x.句) ? { 句: x.句 } : {}) })) })); const 名 = o.家長.單元.map(u => u.名); o.家長.範圍 = [...new Set(o.家長.範圍.filter(k => typeof k === 'string').map(k => (d.版 || 0) < 2 && 名.includes(k) && !o.家長.範圍.includes('課:' + k) ? '課:' + k : k))];   /* 第 2 版起課本的識別碼一律有「課:」 */ if (!物(o.家長.選音)) o.家長.選音 = {};
  for (const p of [o.進, o.主]) if (p) { if (p.戰 && !(物(p.戰) && p.戰.血 >= 0 && p.戰.血 <= 1)) p.戰 = null; if (p.戰) p.戰.待 = (Array.isArray(p.戰.待) ? p.戰.待 : []).filter(x => 物(x) && typeof x.字 === 'string' && /^\p{Script=Han}$/u.test(x.字) && 整(x.級, 0, 3) && x.倍 >= 0 && x.倍 <= 3).slice(0, 2); if (!Array.isArray(p.聽?.列) || !p.聽.列.length || !整(p.聽.n, 0, p.聽.列.length)) delete p.聽; else { if (!Array.isArray(p.聽.錯)) p.聽.錯 = []; if (!整(p.聽.補, 0, p.聽.錯.length)) p.聽.補 = 0; } if (p.首 && !(Array.isArray(p.首.待) && Array.isArray(p.首.考))) delete p.首; if (p.計 && !(Array.isArray(p.計.錯字) && Array.isArray(p.計.字) && 整(p.計.題, 0, 1e5))) delete p.計; if (!(Array.isArray(p.問?.列) && 整(p.問.n, 0, 8))) delete p.問; if (!整(p.名, 0, 3)) delete p.名; if (typeof p.補寫中 !== 'string') delete p.補寫中; for (const k of ['新錯', '發新']) if (p[k] !== undefined) { if (Array.isArray(p[k])) p[k] = p[k].filter(c => typeof c === 'string'); else delete p[k]; } if (p.子 !== undefined && !整(p.子, 0, 7)) delete p.子; }
  if (!物(d.鑑)) o.鑑 = 補鑑(o.R, o.發); for (const c in o.鑑) if (!/^\p{Script=Han}$/u.test(c) || !整(o.鑑[c]?.級, 1, 3) || !/^\d{4}-\d\d-\d\d$/.test(o.鑑[c].日)) delete o.鑑[c]; if (!物(o.合)) o.合 = {}; if (!物(o.詞)) o.詞 = {}; if (!物(o.碑)) o.碑 = {}; for (const w in o.詞) if (!/^\p{Script=Han}{2}$/u.test(w)) delete o.詞[w];
  o.補欠 = (Array.isArray(o.補欠) ? o.補欠 : []).filter(c => typeof c === 'string' && /^\p{Script=Han}$/u.test(c));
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
/* 鏡像（IndexedDB）。新版用自己的鍵「檔2」，還開著的舊版分頁只會寫「檔」，蓋不到；沒有「檔2」時才讀舊的 */
const 庫 = (版號) => new Promise(r => {
  try {
    const q = 版號 ? indexedDB.open(鍵, 版號) : indexedDB.open(鍵); q.onupgradeneeded = () => { if (!q.result.objectStoreNames.contains('s')) q.result.createObjectStore('s'); };
    q.onsuccess = () => { const d = q.result; d.onversionchange = () => d.close(); if (d.objectStoreNames.contains('s')) return r(d); const v = d.version + 1; d.close(); r(版號 ? null : 庫(v)); }; q.onerror = q.onblocked = () => r(null);
  } catch { r(null); }
});
const 取兩份 = (t, f) => { const q = t.get('檔2'); q.onsuccess = () => { if (q.result) return f(q.result); const o = t.get('檔'); o.onsuccess = () => f(o.result || null); }; };
async function 讀鏡() { const d = await 庫(); if (!d) return null; return new Promise(r => { try { const x = d.transaction('s'); x.onabort = x.onerror = () => r(null); 取兩份(x.objectStore('s'), v => { d.close(); r(v ? 解(v) : null); }); } catch { r(null); } }); }
/* 誰寫的、第幾版，放在存檔最前面。同一頁寫的一定接得上；別頁在這一頁讀檔之後又存過，這一頁就是舊的 */
const 我頁 = Math.random().toString(36).slice(2, 10).padEnd(8, '0'), 頭 = s => /^\{"序":(\d+),"頁":"(\w+)"/.exec(s || ''), 取 = k => { try { return localStorage.getItem(k); } catch { return null; } };
let 載序 = 0, 末, 末身 = '', 最新 = null, 鏡時 = 0, 備時 = 0, 舊頁 = false, 通知 = () => { };
const 別頁新 = s => { const h = 頭(s); if (h && (h[2] === 我頁 || +h[1] <= 載序)) return false; const d = s && 解(s); return !!d && d.頁 !== 我頁 && (d.序 || 0) > 載序; };
export const 過期時 = f => { 通知 = f; if (舊頁) f(); };
/* 較新：找到的那一份。交給重新載入後的自己（sessionStorage 另有空間），不用再猜哪份才對 */
const 標舊 = 較新 => { if (舊頁) return; 舊頁 = true; clearTimeout(存檔.t); if (較新) { try { sessionStorage.setItem(鍵 + '_接', 較新); } catch { } try { if (頭(取(鍵))?.[2] === 我頁) localStorage.setItem(鍵, 較新); } catch { } } 通知(); };
/* 先看現在那份是誰的，同一筆交易裡再寫，才不會蓋掉別頁的新進度。回傳有沒有真的寫好 */
async function 寫鏡(s, 序) {
  if (舊頁) return false; const d = await 庫(); if (!d) return false;
  return new Promise(r => {
    let 好 = false; const 完 = v => { try { d.close(); } catch { } r(v); };
    try {
      const x = d.transaction('s', 'readwrite'), t = x.objectStore('s'); x.oncomplete = () => 完(好); x.onabort = x.onerror = () => 完(false);
      取兩份(t, v => { if (舊頁) return; if (別頁新(v)) { t.put(s, '衝突檔'); return 標舊(v); } const h = 頭(v); 好 = true; if (h && h[2] === 我頁 && +h[1] >= 序) return; t.put(s, '檔2'); });
    } catch (e) { console.warn('鏡像寫不進去', e); 完(false); }
  });
}
export async function 讀檔() {
  let 主 = 取(鍵), 接 = null; try { 接 = 解(sessionStorage.getItem(鍵 + '_接')); } catch { } const a = [接, null, 解(主), 解(取(鍵 + '_備份'))];
  /* 鏡像太慢就先用手上的；手上什麼都沒有時多等一下，免得把「還沒讀完」當成「沒玩過」。就算等不到，寫鏡時還會再核對一次 */
  a[1] = await Promise.race([讀鏡(), new Promise(r => setTimeout(r, a[0] || a[2] || a[3] ? 1500 : 6000))]);
  const 今 = 取(鍵); if (今 !== 主) { 主 = 今; a[2] = 解(主); }   /* 等的時候別頁又存了 */
  try { if (主 && !a[2]) localStorage.setItem(鍵 + '_讀不懂', 主); } catch { }   /* 讀不懂的也留一份，不直接蓋掉 */
  const d = a.filter(Boolean).sort((x, y) => (y.序 || 0) - (x.序 || 0))[0]; navigator.storage?.persist?.().catch(() => { }); 末 = 主; 載序 = d?.序 || 0; const o = d ? 升級(d) : null; if (o) 末身 = 身(o);
  if (接 && d === 接) { const s = `{"序":${d.序},"頁":${JSON.stringify(d.頁 || '')},` + 身(d).slice(1); try { localStorage.setItem(鍵, s); 末 = s; sessionStorage.removeItem(鍵 + '_接'); } catch { } } else if (接) try { sessionStorage.removeItem(鍵 + '_接'); } catch { }   /* 主檔放不下就先留著 */
  return o;
}
const 身 = S => JSON.stringify({ ...S, 序: undefined, 頁: undefined });
/* 別頁存過沒有：localStorage 的內容變了才細看 */
const 核對 = () => { if (舊頁 || 末 === undefined) return 舊頁; const 今 = 取(鍵); if (今 !== null && 今 !== 末) { if (別頁新(今)) 標舊(); else 末 = 今; } return 舊頁; };
globalThis.addEventListener?.('storage', e => { if (e.key === 鍵) 核對(); });
globalThis.addEventListener?.('pageshow', 核對);
/* 先寫主檔，再換備份：備份占掉空間時，讓出來給主檔 */
function 寫主(s) {
  const 舊 = 取(鍵), 份 = 鍵 + '_備份', t = Date.now();
  try { localStorage.setItem(鍵, s); }
  catch (e) { const b = 取(份); if (!b) { console.warn('localStorage 存不進去，改存 IndexedDB', e); return false; } try { localStorage.removeItem(份); localStorage.setItem(鍵, s); } catch { try { localStorage.setItem(份, b); } catch { } console.warn('localStorage 存不進去，改存 IndexedDB', e); return false; } 備時 = t; }
  末 = s; if (t - 備時 > 60000) { 備時 = t; const o = 舊 && 解(舊), b = 解(取(份)); if (o && !((b?.序 || 0) > (o.序 || 0))) try { localStorage.setItem(份, 舊); } catch { } }
  return true;
}
/* 真的寫好一份才記成「存好了」；兩邊都失敗，下次會再試 */
const 送鏡 = (s, 序, 內) => 寫鏡(s, 序).then(好 => { if (好 && 最新?.s === s) 末身 = 內; return 好; });
export function 存檔(S) {
  if (核對()) return; const 內 = 身(S); if (內 === 末身) return;   /* 沒有變就不用再寫 */
  if (最新?.內 !== 內) { S.序++; 最新 = { 內, 序: S.序, s: `{"序":${S.序},"頁":"${我頁}",` + 內.slice(1) }; }
  const { s, 序 } = 最新, t = Date.now(); if (寫主(s)) { 末身 = 內; 最新.主好 = true; } else 鏡時 = 0;
  clearTimeout(存檔.t); if (t - 鏡時 > 2000) { 鏡時 = t; 送鏡(s, 序, 內); } else 存檔.t = setTimeout(() => { 鏡時 = Date.now(); 送鏡(s, 序, 內); }, 2100);
}
/* 要離開前用：等到至少有一份真的寫好。回傳 false＝都寫不進去，不要重新載入 */
export async function 存穩(S) {
  存檔(S); if (舊頁 || 身(S) === 末身) return true; const { s, 序, 內 } = 最新;
  return await Promise.race([送鏡(s, 序, 內), new Promise(r => setTimeout(() => r(false), 8000))]) || 舊頁;
}
/* 小東西另外放（不進存檔和備份碼）：存小(名, 號, 內容)，號對得上才讀得到；只給名＝清掉 */
export const 存小 = (名, 號, v) => { try { if (v) localStorage.setItem(鍵 + '_' + 名, JSON.stringify({ 號, v })); else localStorage.removeItem(鍵 + '_' + 名); } catch { } }, 讀小 = (名, 號) => { try { const x = JSON.parse(localStorage.getItem(鍵 + '_' + 名)); return x?.號 === 號 ? x.v : null; } catch { return null; } };
export const 匯出 = S => '墨光1:' + btoa(unescape(encodeURIComponent(JSON.stringify(S))));
export function 匯入(s) { s = s.trim(); if (!s.startsWith('墨光1:')) return null; try { const d = 補舊(JSON.parse(decodeURIComponent(escape(atob(s.slice(4)))))); return 合理(d) ? 升級(d) : null; } catch { return null; } }
