/* 字靈圖鑑：不看答案寫對的字會收進來。銅＝第一次寫對；隔天以後再寫對＝銀；再過三天寫對＝金。只升不降。
   還沒收到的字只給注音，不露出字，免得變成看著抄。 */
import { S, 開頁, 收頁, 標題, 章們, 材, 課待, 可玩章 } from './遊戲.js?v=20270102203024';
import { 有字, 載字, 取字, 未校, 注音 } from './字.js?v=20270102203024';
import { 差日, 加日, 鑑隔 } from './複習.js?v=20270102203024';
import { 組合表 } from './組合.js?v=20270102203024';
import { 有詞表, 是詞, 載自由 } from './自由.js?v=20270102203024';
import { 屬性表 } from './世界.js?v=20270102203024';
import * as 畫 from './畫面3D.js?v=20270102203024'; import * as 音 from './音效.js?v=20270102203024';
export const 階名 = ['', '銅', '銀', '金'];
const 逃 = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])), 月日 = d => d.split('-').slice(1).map(Number).join('/');
const 區們 = () => { const 用 = new Set(), 區 = []; for (let n = 1; n <= 可玩章; n++) { const d = 章們[n]; if (d) for (const g of d.關) if (g.字) 區.push({ 名: `第 ${n} 章　${g.名}`, 字: [...g.字] }); } for (const u of S.家長.單元) 區.push({ 名: u.名, 字: u.字.map(x => x.字).filter(c => !課待(c)) });
  for (const q of 區) q.字 = [...new Set(q.字)].filter(c => !用.has(c) && !未校.has(c) && 有字(c) && 材(c) && 用.add(c)); const 他 = Object.keys(S.鑑).filter(c => !用.has(c)); return [...區.filter(q => q.字.length), ...(他.length ? [{ 名: '自己發現的字', 字: 他 }] : [])]; };
/* 字形讀不到（斷線）也不要卡住圖鑑 */
const 試載 = cs => 載字(cs).catch(() => {});
async function 重演(e, c, 階, 詞, 頁) {
  const 鈕 = [...e.querySelectorAll('button')]; if (鈕[0].disabled) return; const 捲 = e.scrollTop; 鈕.forEach(x => x.disabled = true); await 試載([c]);
  if (!有字(c)) { 鈕.forEach(x => x.disabled = false); let n = e.querySelector('.讀不到'); if (!n) { n = document.createElement('p'); n.className = '讀不到'; n.setAttribute('role', 'status'); n.style.cssText = 'color:#ffd0a0;font-weight:800'; } n.textContent = '現在讀不到這個魔法，網路好了再點一次。'; const 下 = e.querySelector('.字卡 .下'); if (下) 下.after(n); else { n.style.cssText += ';position:fixed;left:50%;bottom:calc(22px + env(safe-area-inset-bottom));transform:translateX(-50%);margin:0;padding:12px 22px;border-radius:16px;background:#1d2746;border:2px solid #ffd0a0;z-index:5;width:max-content;max-width:86vw;text-align:center'; e.append(n); } clearTimeout(重演.t); 重演.t = setTimeout(() => n.remove(), 6000); return; }
  收頁(); try { await 演字(c, 材(c), 階, 詞); } catch (x) { console.warn('重演', x); 畫.藏杖(true); } 圖鑑頁(頁, 捲);
}
export async function 圖鑑頁(頁 = '字', 捲 = 0) {
  await 試載(Object.keys(S.鑑)); await 載自由(); const 區 = 區們(), 數 = k => Object.values(S.鑑).filter(x => x.級 === k).length, 全 = 區.reduce((a, q) => a + q.字.length, 0), 收 = Object.keys(S.鑑).length, 合 = 組合表.filter(k => S.合[k.鍵]).length, 詞 = Object.keys(S.詞).filter(w => w.length === 2 && 是詞(w[0], w[1]));
  const 字頁 = () => 區.map(q => `<h3>${逃(q.名)}　<small>${q.字.filter(c => S.鑑[c]).length}／${q.字.length}</small></h3><div class="靈磚">${q.字.map(c => { const x = S.鑑[c]; return x ? `<button class="靈 階${x.級}" data-c="${c}">${c}</button>` : `<div class="靈 無" aria-label="還沒收到">${注音(材(c).音)}</div>`; }).join('')}</div>`).join('');
  const 合頁 = () => `<p>連續寫兩個不同屬性的字，魔法就有機會合體。試試看還有哪些配方！</p><div class="合磚">${組合表.map(k => { const 有 = S.合[k.鍵], 屬 = [...k.鍵]; return `<div class="合 ${有 ? '有' : ''}" style="--c:${k.色}"><b>${有 ? k.名 : '？？？'}</b><span>${有 ? 屬.join(' ＋ ') : `${屬[0]} ＋ ？`}</span>${有 ? `<small>${k.述}</small>` : ''}</div>`; }).join('')}</div>`;
  const 詞頁 = () => `<p>連著寫的兩個字，合起來是一個詞，就會放出兩倍威力的詞語魔法！點一下收到的詞，可以再看一次。例如先寫「火」，再寫「山」。吃的詞（像「麵包」）是一頓大餐，會補心、回魔力、張開護盾。</p>${詞.length ? `<div class="詞磚">${詞.sort((a, b) => S.詞[b] - S.詞[a]).map(w => `<button data-w="${w}">${w}${S.詞[w] > 1 ? `<small>×${S.詞[w]}</small>` : ''}</button>`).join('')}</div>` : 有詞表() ? '<p>還沒有收到詞語，快去試試看！</p>' : '<p>詞語暫時讀不到，收藏都還在，等一下再打開看看。</p>'}`;
  const e = 開頁(`<div class="板 鑑"><div class="頂列"><h2>字靈圖鑑</h2><button id="回">回到標題</button></div><div class="數"><div><b>${收}<small>／${全}</small></b>收進圖鑑</div><div class="階3"><b>${數(3)}</b>金</div><div class="階2"><b>${數(2)}</b>銀</div><div class="階1"><b>${數(1)}</b>銅</div></div><div class="鈕列 分頁"><button id="頁字" class="${頁 === '字' ? '主' : ''}">字靈</button><button id="頁合" class="${頁 === '合' ? '主' : ''}">組合技　${合}／${組合表.length}</button><button id="頁詞" class="${頁 === '詞' ? '主' : ''}">詞語　${詞.length}</button></div>${頁 === '字' ? '<p>寫對就收進來。隔天再寫對升銀，再過三天寫對升金，魔法也會更強、更華麗。</p>' + 字頁() : 頁 === '詞' ? 詞頁() : 合頁()}</div>`);
  e.scrollTop = 捲; e.querySelector('#回').onclick = () => { 音.響('鈕'); 標題(); }; e.querySelectorAll('[data-w]').forEach(b => b.onclick = () => { const w = b.dataset.w; 音.念(w, true); 重演(e, w[1], 3, w, '詞'); }); for (const k of ['字', '合', '詞']) e.querySelector('#頁' + k).onclick = () => { 音.響('鈕'); 圖鑑頁(k); }; e.querySelectorAll('[data-c]').forEach(b => b.onclick = () => { 音.響('發現'); 字卡(e, b.dataset.c); });
}
function 字卡(e, c) {
  const x = S.鑑[c], q = 材(c), A = 屬性表[q.屬], d = document.createElement('div'); d.className = '字卡'; const 下 = x.級 < 3 ? `${月日(加日(x.日, 鑑隔[x.級]))} 以後再寫對，就會升成${階名[x.級 + 1]}` : '已經是最高等級，永遠記住了！';
  d.innerHTML = `<div class="卡面 階${x.級}" style="--c:${A.色}"><div class="級">${階名[x.級]}　${q.屬}屬性</div><div class="巨">${c}</div><div>${注音(q.音)}　${逃(q.詞.slice(0, 3).join('、'))}</div><b>${q.招}</b><p>${q.述}</p><p class="下">${下}</p><div class="鈕列"><button id="聽字">聽一聽</button><button id="看法">看魔法</button><button class="主" id="關卡">好</button></div></div>`;
  e.append(d); const 關 = () => d.remove(); d.onclick = v => { if (v.target === d) 關(); }; d.querySelector('#關卡').onclick = () => { 音.響('鈕'); 關(); }; d.querySelector('#聽字').onclick = () => 音.念(`${c}，${q.詞[0]}的${c}`, true); d.querySelector('#看法').onclick = () => 重演(e, c, x.級, '', '字');
}
async function 演字(c, q, 階, 詞 = '') { 畫.藏杖(false); 音.響('施'); 音.字響(c, .9, .2); const a = 畫.施法(null, { 字: c, 描: 取字(c).s, 屬: q.屬, 形: q.形, 級: 3, 階, 大招: !!詞, 詞 }); await a.中了; 音.屬響(q.屬, 音.有字音(c) ? .4 : 1); await a.完; 畫.藏杖(true); }
