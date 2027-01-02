/* 家長專區（報告、考試設定、匯入生字、備份）與練習室 */
import { $, S, 存, 今天, 開頁, 標題, 章們, 範圍字, 載課本, 待選音, 課待, 資, 可用, 設練, 考寫, 寫到對, 教, 套設定, 收頁 } from './遊戲.js?v=20270102203024';
import { 報告, 挑題 } from './複習.js?v=20270102203024';
import { 有字, 載字, 載擴充表, 未校 } from './字.js?v=20270102203024';
import { 匯出, 匯入, 淨詞, 存穩 } from './存檔.js?v=20270102203024';
import * as 畫 from './畫面3D.js?v=20270102203024';
const 逃 = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export const 全單元 = () => [...S.家長.單元.map(u => ({ 名: u.名, 鍵: '課:' + u.名, 字: u.字.map(x => x.字), 課: 1 })), ...Object.values(章們).flatMap(d => d.關.filter(g => g.字).map((g, i) => ({ 名: `第 ${d.章} 章 ${g.名}`, 鍵: `${d.章}-${i + 1}`, 字: [...g.字] })))];
/* 一行一課：「第1課：王 新 衣」或「第1課：王（國王）行（ㄒㄧㄥˊ、行走）」；括號裡可以寫詞或注音 */
export function 解析(t) { const o = []; for (const l of t.split(/\n+/)) { const s = l.trim(); if (!s) continue; const m = s.match(/^(.*?)[：:\t]\s*(.+)$/) || s.match(/^(第.+?[課單元])\s*(.+)$/), 名 = (m ? m[1] : `生字 ${o.length + 1}`).trim().slice(0, 20), 身 = m ? m[2] : s, 字 = []; for (const x of 身.matchAll(/(\p{Script=Han})(?:[（(]([^）)]*)[）)])?/gu)) if (!字.some(y => y.字 === x[1])) { const 段 = (x[2] || '').split(/[、,，\s]+/).filter(Boolean), 音 = 段.find(w => /^[ㄅ-ㄩˊˇˋ˙]+$/.test(w)); 字.push({ 字: x[1], 詞: 段.map(淨詞).filter(w => w.includes(x[1])), ...(音 ? { 音 } : {}) }); } if (字.length) o.push({ 名, 字 }); } return o; }
export function 家長頁() {
  const P = S.家長, 單元 = 全單元(), 範 = 範圍字(), 有設 = P.範圍.length > 0, 等音 = new Set(單元.filter(u => u.課 && P.範圍.includes(u.鍵)).flatMap(u => u.字).filter(c => 課待(c) && !未校.has(c))).size, 用 = P.範圍.length ? 單元.filter(u => P.範圍.includes(u.鍵)) : 單元, r = 報告(S.R, { 範圍: 有設 ? 範 : [...new Set(單元.flatMap(u => u.課 ? u.字.filter(c => !課待(c)) : u.字))], 單元: 用.map(u => u.課 ? { ...u, 字: u.字.filter(c => !課待(c)) } : u), 今天: 今天(), 考試日: P.考試日 || null }), 百 = v => v === null ? '—' : v + '%';
  const 日們 = Object.entries(S.R.每日).filter(([d]) => { const k = (new Date(今天()) - new Date(d)) / 864e5; return k >= 0 && k < 7; }).sort(([a], [b]) => a < b ? -1 : 1), e = 開頁(`<div class="板"><div class="頂列"><h2>家長專區</h2><button id="回">回到標題</button></div>
  <h3>考試範圍完成度${r.倒數 !== null ? `　距離考試 ${r.倒數} 天${r.倒數 <= 7 ? '（加強錯題中）' : ''}` : ''}</h3><div class="進度"><i style="width:${r.完成}%"></i></div>
  <div class="數" style="margin-top:12px"><div><b>${r.完成}%</b>學會 ${r.會}／${r.總} 字</div><div><b>${r.練過}%</b>練過 ${r.考過} 字</div><div><b>${百(r.答對率)}</b>答對率</div><div><b>${百(r.首次答對率)}</b>第一次就寫對</div></div>
  <p>「學會」＝隔天以後再考一次還寫對，不是當天寫對就算。${有設 ? (等音 ? `範圍裡有 ${等音} 個課本的字還沒選讀音，請先在下面選好。` : '') : '現在沒有設定考試範圍，所以算全部單元。'}</p>
  <h3>自由寫字</h3><p>${(v => v.length ? `自己發現了 ${v.length} 個還沒教過的字：${v.slice(-40).map(([c, x]) => `${逃(c)}${未校.has(c) ? "（暫停練習）" : x.錯 ? "（筆順要再練）" : ""}`).join("、")}${v.length > 40 ? "…" : ""}` : "還沒有自己發現的字。")(Object.entries(S.發).filter(([c]) => !S.教過.includes(c)))}${(a => a.length ? `<br>這些字的筆順資料還在核對，先不出題也不練習：${a.join("、")}` : "")([...new Set(單元.filter(u => u.課).flatMap(u => u.字).filter(c => 未校.has(c)))])}<br><small>自由寫字只算練習，不算「學會」；看注音默寫、隔天再寫對才算。</small></p><h3>最弱的單元</h3>${r.最弱.length ? `<table><tr><th>單元</th><th>答對率</th><th>學會</th></tr>${r.最弱.map(u => `<tr><td>${逃(u.名)}</td><td>${u.答對率}%</td><td>${u.會}／${u.總}</td></tr>`).join('')}</table>` : '<p>還沒有足夠的作答紀錄。</p>'}
  <h3>練過但還沒學會（${r.還沒會.length} 字）</h3>${r.還沒會.length ? `<table><tr><th>字</th><th>寫錯</th><th>常錯的地方</th><th>下次複習</th></tr>${r.還沒會.map(x => `<tr><td class="字">${x.字}</td><td>${x.錯}／${x.作答} 次</td><td>${逃(x.錯處 || '—')}</td><td>${x.下次 ? x.下次.slice(5).replace('-', '/') : '—'}</td></tr>`).join('')}</table>` : '<p>沒有。</p>'}
  ${日們.length ? `<h3>最近七天</h3><table><tr><th>日期</th><th>題數</th><th>答對率</th><th>遊玩</th></tr>${日們.map(([d, x]) => `<tr><td>${d.slice(5).replace('-', '/')}</td><td>${x.n}</td><td>${x.n ? Math.round(x.ok / x.n * 100) + '%' : '—'}</td><td>${Math.round((x.秒 || 0) / 60)} 分</td></tr>`).join('')}</table>` : ''}
  ${待選音().length ? `<h3>請選讀音（${待選音().length} 字）</h3><p>這些字有兩種以上的讀音。選好以後才會出題，免得教錯。</p>${待選音().map(x => `<p>${x.字}${x.詞.length ? `（${逃(x.詞.join('、'))}）` : ''}　${x.讀.map(([z, w]) => `<button data-zi="${x.字}" data-yin="${z}">${z}${w[0] ? `　${逃(w[0])}` : ''}</button>`).join(' ')}</p>`).join('')}` : ''}
  <h3>考試日期</h3><input type="date" id="日" value="${P.考試日}"> <button id="清日">清除日期</button>
  <h3>考試範圍</h3><p>勾選的單元會優先出題。都不勾＝練全部。</p>${單元.map(u => `<label><input type="checkbox" data-k="${逃(u.鍵)}" ${P.範圍.includes(u.鍵) ? 'checked' : ''}>${逃(u.名)}</label>`).join('')}
  <h3>匯入課本生字</h3><p>一行一課，例如：<br>第1課：王 新 衣 服<br>第2課：帽（帽子）行（行走）<br>有兩種讀音的字，括號裡寫一個詞或注音比較準。</p><textarea id="文" placeholder="第1課：…"></textarea><button class="主" id="入">匯入生字</button>${P.單元.length ? '<button id="刪">刪除已匯入的生字</button>' : ''}<p id="果"></p>
  <h3>備份</h3><p>建議先用 Safari 的「分享 → 加入主畫面」再玩，進度比較不會被系統清掉。換平板或更新前可以複製備份碼。</p><textarea id="碼" placeholder="貼上備份碼可以還原"></textarea><button id="出">產生備份碼</button> <button id="還">用備份碼還原</button>
  <h3>設定</h3>${[['樂', '音樂'], ['聲', '音效'], ['念', '朗讀'], ['左手', '左手寫字']].map(([k, t]) => `<label><input type="checkbox" data-s="${k}" ${S.設定[k] ? 'checked' : ''}>${t}</label>`).join('')}</div>`);
  const q = s => e.querySelector(s); q('#回').onclick = 標題; q('#日').onchange = ev => { P.考試日 = ev.target.value; 存(); 家長頁(); }; q('#清日').onclick = () => { P.考試日 = ''; 存(); 家長頁(); };
  e.querySelectorAll('[data-k]').forEach(i => i.onchange = () => { P.範圍 = [...e.querySelectorAll('[data-k]:checked')].map(x => x.dataset.k); 存(); const y = scrollY, 板 = e.scrollTop; 家長頁(); scrollTo(0, y); const 新 = document.querySelector('.頁') || e; 新.scrollTop = 板; });
  e.querySelectorAll('[data-yin]').forEach(b => b.onclick = () => { (P.選音 ??= {})[b.dataset.zi] = b.dataset.yin; 存(); 家長頁(); }); e.querySelectorAll('[data-s]').forEach(i => i.onchange = () => { S.設定[i.dataset.s] = i.checked; 套設定(); 存(); });
  q('#入').onclick = async () => {
    const a = 解析(q('#文').value), 全 = [...new Set(a.flatMap(u => u.字.map(x => x.字)))]; if (!全.length) { q('#果').textContent = '沒有讀到國字，請照範例格式貼上。'; return; }
    /* 同名的課：問要合併還是取代，不會默默蓋掉 */
    const 撞 = a.filter(u => P.單元.some(x => x.名 === u.名)).map(u => u.名), 併 = 撞.length ? confirm(`「${撞.join('、')}」已經有了。\n按「確定」＝把新的字加進去；按「取消」＝用新的清單取代。`) : true;
    await 載字(全); const 缺 = 全.filter(c => !有字(c)), 進 = new Set(); let 課 = 0;
    const 放 = (u, 合) => { const 舊 = P.單元.find(x => x.名 === u.名); if (!舊) P.單元.push(u); else if (!合) 舊.字 = u.字; else for (const x of u.字) { const y = 舊.字.find(z => z.字 === x.字); if (!y) 舊.字.push(x); else { y.詞 = [...new Set([...y.詞, ...x.詞])]; if (x.音) y.音 = x.音; } } };
    const 見 = new Set(); for (const u of a) { u.字 = u.字.filter(x => 有字(x.字)); if (!u.字.length) continue; 放(u, 併 || 見.has(u.名)); 見.add(u.名); u.字.forEach(x => 進.add(x.字)); if (!P.範圍.includes('課:' + u.名)) P.範圍.push('課:' + u.名); for (const x of u.字) if (x.音 && P.選音) delete P.選音[x.字]; } 課 = 見.size;
    存(); await 載課本(); 家長頁(); const 待 = 待選音().length; $('#果').textContent = `匯入完成：${課} 課、${進.size} 個不同的字。` + (待 ? `有 ${待} 個字要請您選讀音（在上面）。` : '') + (全.some(c => 未校.has(c)) ? `這些字的筆順資料還在核對，先暫停練習：${全.filter(c => 未校.has(c)).join('、')}。` : '') + (缺.length ? `這些字還沒有筆順資料，沒有匯入：${缺.join('、')}` : ''); $('#果').scrollIntoView({ block: 'center' });
  };
  if (q('#刪')) q('#刪').onclick = () => { if (!confirm('要刪除匯入的生字清單嗎？練習紀錄會保留。')) return; P.單元 = []; P.選音 = {}; P.範圍 = P.範圍.filter(k => !k.startsWith('課:')); 存(); 家長頁(); };
  q('#出').onclick = () => { q('#碼').value = 匯出(S); q('#碼').select(); navigator.clipboard?.writeText(q('#碼').value).catch(() => { }); }; q('#還').onclick = () => { const d = 匯入(q('#碼').value); if (!d) return alert('這不是正確的備份碼。'); if (!confirm('會用備份碼的進度取代現在的進度，確定嗎？')) return; const n = S.序; for (const k of Object.keys(S)) delete S[k]; Object.assign(S, d, { 序: Math.max(n, d.序) + 1 }); 存穩(S).then(好 => 好 ? setTimeout(() => location.reload(), 60) : alert('還沒存好，可能是空間滿了。備份碼先留著，清出空間後再按一次。')); };
}
export function 練習頁() {
  const 單元 = 全單元(), 態 = c => { const x = S.R.字[c]; return !x ? '' : x.learned ? '會' : x.step === 0 ? '錯' : ''; }, e = 開頁(`<div class="板"><div class="頂列"><h2>練習室</h2><button id="回">回到標題</button></div><p>點一個字就能練習。綠色＝學會了，紅色＝剛寫錯，還要再練。</p><button class="主" id="十">幫我挑 10 個字</button>${單元.map(u => { const 開 = u.字.filter(c => 有字(c) && (u.課 ? !課待(c) : true) && 資(c) && (u.課 || S.教過.includes(c))); return 開.length ? `<h3>${逃(u.名)}</h3><div class="字磚">${開.map(c => `<button data-c="${c}" ${u.課 ? 'data-l' : ''} class="${態(c)}">${c}</button>`).join('')}</div>` : ''; }).join('')}</div>`);
  e.querySelector('#回').onclick = 標題; const 做 = 練這些; e.querySelectorAll('[data-c]').forEach(b => b.onclick = () => 做([b.dataset.c], 'l' in b.dataset));
  const 可 = [...new Set([...可用(), ...範圍字().filter(c => !課待(c) && 單元.some(u => u.課 && u.字.includes(c)))])]; const t = e.querySelector('#十'); t.disabled = !可.length; t.onclick = () => 做(挑題(S.R, Math.min(10, 可.length), { 可考: 可, 範圍: 範圍字(), 考試日: S.家長.考試日 || null, 今天: 今天(), 位: S.R.位 || 0 }), S.家長.範圍.some(k => k.startsWith('課:')));
}
/* 練習：寫錯的字，這一輪結束前再寫一次 */
export async function 練這些(cs, 課本 = false) { 收頁(); 設練(課本 ? '課' : true); try { const 錯 = []; for (let i = 0; i < cs.length; i++) { const c = cs[i]; if (S.教過.includes(c)) { const r = await 寫到對(c); if (!r.對) 錯.push(c); } else if (!(await 教(c, i + 1, cs.length)).對) 錯.push(c); } for (const c of 錯) await 寫到對(c); } finally { 設練(false); } 練習頁(); }
