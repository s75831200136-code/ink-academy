/* 自由寫字：想寫什麼國字就寫什麼。認字、判斷筆順、沒學過的字要變成什麼魔法。 */
import { 認字, 載索引, 索引字, 預備 } from './認字.js?v=20270103024411';
import { 寫字判定, 帶名, 長, 等分, 缺段, 可點 } from './筆順.js?v=20270103024411';
import { 字魔法 } from './字魔法.js?v=20270103024411';
import { 取字, 有字, 載字 } from './字.js?v=20270103024411';
let 候選 = [], 擴 = {}, 詞表 = {}, 不薦 = new Set('娼醅'); const 表 = {};
export const 可自由 = () => 候選.length > 0;
/* 載入認字索引、讀音、各章的招式（還沒玩到的章也能先用）。失敗就回到只用咒語卡 */
/* 詞表可以單獨失敗、單獨重抓 */
const 載詞表 = async () => { if (!有詞表()) 詞表 = await fetch('./資料/詞語.json').then(r => r.ok ? r.json() : {}).catch(() => ({})); };
export async function 載自由() {
  if (候選.length) { await 載詞表(); return true; }
  try {
    擴 = await fetch('./資料/擴充音.json?v=20270103024411').then(r => r.json()).catch(() => ({}));
    for (const c of await fetch('./資料/不推薦.json').then(r => r.json()).catch(() => [])) 不薦.add(c);
    await 載詞表();
    await Promise.all(Array.from({ length: 10 }, async (_, i) => { const d = (await import(`./資料/第${String(i + 1).padStart(2, '0')}章.js?v=20270103024411`)).default; for (const l of d.字.trim().split('\n')) { const [字, 音, 詞, 句, 屬, 形, 招, 述] = l.split('|'); 表[字] = { 字, 音, 詞: 詞.split(','), 句, 屬, 形, 招, 述 }; } }));
    候選 = await 載索引('./資料/認字索引.json?v=20270103024411'); let i = 0; const 慢慢備 = () => { 預備(候選.slice(i, i += 60)); if (i < 候選.length) setTimeout(慢慢備, 30); }; 慢慢備(); return true;
  } catch (e) { console.warn('認字資料載入失敗，改用咒語卡', e); 候選 = []; return false; }
}
/* 兩個字合起來是不是真的詞（教育部辭典） */
export const 有詞表 = () => Object.keys(詞表).length > 0;
export const 是詞 = (甲, 乙) => !!甲 && !!詞表[甲]?.includes(乙);
/* 可以接在這個字後面、孩子學過或課本裡的字，用來給提示 */
export const 接詞 = (甲, 知) => [...(詞表[甲] || '')].filter(c => 表[c] && (!知 || 知.has(c)) && 童詞().has(甲 + c) && 接音(甲, c));
/* 提示只用孩子看得懂的詞：各章、課本和常用詞表裡有的 */
let 童; const 童詞 = () => 童 ??= new Set([...Object.values(表).flatMap(x => x.詞), ...Object.values(擴).flatMap(a => a.flatMap(r => r[1] || []))]);
/* 這個字在這個詞裡怎麼念（音樂的樂念 ㄩㄝˋ）。不確定就回空的，不提示 */
const 含詞 = (r, w, c) => (r[1] || []).includes(w) || ` ${r[2] || ''} `.includes(` ${w.replace(c, '~')} `);
export function 接音(甲, c) { const 讀 = 擴[c]; if (!讀?.length) return 表[c]?.音 || ''; if (讀.length === 1) return 讀[0][0]; const 中 = 讀.filter(r => 含詞(r, 甲 + c, c)); return 中.length === 1 ? 中[0][0] : ''; }
/* 國字編碼照部首排，用範圍就知道部首 → 屬性 */
const 部 = [[0x6c34, 0x706a, '水'], [0x706b, 0x7229, '火'], [0x6728, 0x6b1f, '木'], [0x8278, 0x864d, '木'], [0x7af9, 0x7ccf, '木'], [0x91d1, 0x9576, '金'], [0x5200, 0x529a, '金'], [0x7389, 0x74db, '金'], [0x8c9d, 0x8d63, '金'], [0x571f, 0x58ea, '土'], [0x5c71, 0x5dda, '土'], [0x77f3, 0x7939, '土'], [0x7530, 0x7589, '土'], [0x51ab, 0x51de, '冰'], [0x96e8, 0x9751, '雷'], [0x98a8, 0x98db, '風'], [0x7fbd, 0x8000, '風'], [0x65e5, 0x66ef, '光'], [0x767d, 0x76ad, '光'], [0x8a00, 0x8c36, '聲'], [0x53e3, 0x56d6, '聲'], [0x97f3, 0x97ff, '聲'], [0x8033, 0x807e, '聲'], [0x5fc3, 0x6207, '心'], [0x529b, 0x52f8, '力'], [0x624b, 0x652e, '力'], [0x8db3, 0x8ea9, '力'], [0x866b, 0x8862, '獸'], [0x9b5a, 0x9e1e, '獸'], [0x72ac, 0x737b, '獸'], [0x99ac, 0x9ac9, '獸'], [0x725b, 0x72ab, '獸'], [0x8c55, 0x8c9c, '獸']];
const 形列 = ['射', '落', '環', '升', '波'];
export function 自由資(c, 屬列) {
  if (表[c]) { const m = 字魔法[c]; return m?.招 ? { ...表[c], 招: m.招, 述: m.述 || 表[c].述 } : 表[c]; } const n = c.codePointAt(0), b = 部.find(([a, z]) => n >= a && n <= z)?.[2], 屬 = 屬列.includes(b) ? b : 屬列[n % 屬列.length], 讀 = [...(擴[c] || [])].sort((a, z) => (z[3] || 0) - (a[3] || 0));
  return { 字: c, 音: 讀.length === 1 ? 讀[0][0] : '', 詞: 讀[0]?.[1]?.length ? 讀[0][1] : [c], 句: '', 屬, 形: 形列[n % 形列.length], 招: `「${c}」之魔法`, 述: '自己發現的字，也有魔法', ...Object.fromEntries(['屬', '形', '招', '述'].filter(k => 字魔法[c]?.[k]).map(k => [k, 字魔法[c][k]])) };
}
/* 不是每個字都用來攻擊：有的張開護盾（擋掉下一次沒答對的攻擊），有的補心。傷害只有一半 */
const 防字 = new Set('衣裝圍柱團居反絡臣服膀站盾牆壁門傘甲護守擋防帽屋家房堡城殼罩'), 補字 = new Set('念愉春幸欣咪藥愛醫救休息睡笑');
/* 吃的喝的：不打怪，全部變成自己的好處。正餐補心、甜的和飲料回魔、長力氣的張開護盾 */
const 食 = { 補: '飯麵包餅粥湯鍋餃粽糕饅餐羹飽米麥穀糧食吃餵薯咖喝渴派酥鬆黍饈飧齋飩', 魔: '糖果桃莓蕉梨橘瓜葡萄茶汁甜蜜飲蘋椰啡嚐繽淇枇番李', 盾: '肉蛋豆參奶酪菜蔬茄筍菇蔔蘿栗鮮養薑蒜蔥煎丸腸南餞' };
/* 第二個字是吃的，整個詞不一定是（書包、如果、日食）：允＝只有這些開頭才算吃的，禁＝這些開頭不算 */
const 允 = { 包: '麵湯肉菜', 果: '水漿糖芒蔬蘋青鮮瓜堅乾仙', 南: '', 養: '', 李: '桃', 食: '主吃品熟甜素美肉蔬飽飲麵餵副零進', 奶: '牛羊餵', 鮮: '海', 派: '', 鬆: '肉', 腸: '香灌肥臘羊粉', 丸: '魚貢肉', 番: '', 喝: '大', 渴: '解止', 飽: '吃', 甜: '嘴香甘', 煎: '', 參: '丹海玄沙人', 糧: '乾米口食雜', 吃: '好大小' },
  禁 = { 餅: '尖鐵藥畫', 蛋: '倒傻壞完搗滾臉抱', 瓜: '及地寒投', 豆: '跳雲棧巴', 米: '微毫厘', 麥: '丹打', 肉: '肌著', 菜: '上名行', 桃: '打棉胡木', 汁: '墨腦膽', 茶: '代待' };
/* 逐詞看過的例外，優先於上面的規則 */
const 非餐 = new Set('網咖 書齋 釐米 石筍 粉餅 調羹 澡豆 電鍋 鐵鍋 蒸鍋 飯鍋 快鍋 油鍋 腰鍋 鑼鍋 息肉 筋肉 皮肉 骨肉 葉肉 老豆 藤蘿 絲蘿 女蘿 松蘿 花梨 石蒜 巨蛋 商湯 殷湯 成湯 泡湯 金湯 糟糕 股栗 縮栗 繭栗 嘴甜 拌蒜 黑鍋 羅鍋 送餞 祖餞 釋菜 布穀 不穀 息穀 作齋 修齋 封齋 心齋 把齋 持齋 斗齋 治齋 蕭齋 甜蜜 桃李 下蛋 噴飯 麻豆 一湯 池湯 蘭湯 錢湯 盆湯 香湯 白蘋 采蘋 山茶 懷橘 租米 累黍 沙鍋 砂鍋 湯鍋 氣鍋 汽鍋 大鍋 誤餐 奉餞'.split(' ')), 是餐 = new Set('地瓜 胡桃 腰果 白果 米果 巧果 百果 蜜煎 割包 魚鬆 名菜 粗糧 細糧 軍糧 餘糧 行糧 戰糧 伙食 冷食 熱食 小食 扁食 果食 流食 生食 穀食 粉食 粗食 糖食 糧食 茶食 速食 飯食 三鮮 魚鮮 時鮮 生鮮 茶包 寒瓜 小鮮 甘鮮 茶果 生吃 偷吃 吞吃 貪吃 零吃 痛喝'.split(' '));
export const 食詞 = (甲, c) => 非餐.has(甲 + c) ? false : 是餐.has(甲 + c) ? true : 允[c] !== undefined ? 允[c].includes(甲) : !禁[c]?.includes(甲);
/* 第二個字的圖會畫成別種東西的詞（木瓜≠西瓜、番茄≠茄子）：第一段只亮字，合體用餐盤 */
const 異 = { 茄: '番', 桃: '胡', 果: '腰米白堅巧芒乾漿糖', 包: '茶割', 鬆: '魚肉' };
export const 異圖 = (甲, c) => c === '瓜' ? 甲 !== '西' : !!異[c]?.includes(甲);
/* 廚房煮湯：要真的是食物。戰鬥裡能補心的動作（吃、喝）和方位（南）不算 */
export const 食材 = c => !!食用(c) && !'南渴養吃喝餵食飽甜派鬆番李嚐煎鮮飲繽鍋'.includes(c);
export const 詞用途 = 詞 => 食用(詞[1]) && !食詞(詞[0], 詞[1]) ? '' : 用途(詞[1]);
export const 食用 = c => Object.keys(食).find(k => 食[k].includes(c)) || '';
export const 用途 = c => 食用(c) || (防字.has(c) ? '盾' : 補字.has(c) ? '補' : '');
/* 認字：回傳最像的幾個。只留字形檔載得到的 */
export async function 認(筆們, 優先) { const r = 認字(筆們, 候選, { 優先 }); let a = r.map(x => x.字).filter((c, i) => !不薦.has(c) || (!i && r.確定)).slice(0, 4);   /* 不適合小孩的字，寫得很清楚才認，不主動列出來 */
  /* 寫得太扁或太窄：拉回差不多方正再認一次，兩邊的候選都列 */
  if (!r.確定) { const x = 筆們.flat().map(p => p[0]), y = 筆們.flat().map(p => p[1]), w = Math.max(...x) - Math.min(...x), h = Math.max(...y) - Math.min(...y); if (w > 120 && h > 120 && Math.max(w / h, h / w) > 1.15) { const b = 認字(筆們.map(s => s.map(([p, q]) => [p, q * w / h])), 候選, { 優先 }).map(x => x.字).filter(c => !不薦.has(c)).slice(0, 3); a = [...new Set([a[0], b[0], a[1], b[1], a[2], b[2]].filter(Boolean))].slice(0, 5); } } /* 認不準：學過的字裡最像的也列進來，讓他自己選 */ if (!r.確定 && 優先?.length) { const 學 = new Set(優先), x = 認字(筆們, 候選.filter(c => 學.has(c)))[0]?.字; if (x && !a.includes(x)) a = [...a.slice(0, 4), x]; }
  await 載字(a).catch(() => { }); const b = a.filter((c, i) => 有字(c) && (!不薦.has(c) || (!i && r.確定))); return { 字們: b, 確定: r.確定 && b[0] === r.第一 }; }
/* 判斷筆順。自由寫的字大小、位置隨意，先對齊到標準字的框，再一筆一筆交給同一套判定 */
export function 評(c, 筆們) {
  const r = 評筆數(c, 筆們);
  if (!r.對 && r.筆數提示 && !r.錯處.includes(r.筆數提示)) r.錯處 += '。' + r.筆數提示;
  return r;
}
function 評筆數(c, 筆們) {
  const r = 評一次(c, 筆們), n = 取字(c).m.length, 差 = 筆們.length - n;
  /* 分寫的橫和撇已經逐段驗過，後面若寫錯，保留真正的錯處。 */
  if (r.對 || !差 || r.分寫 && 差 === 1) return r;
  /* 筆數不對：找出是多了哪一筆、少了哪一筆，找不到就只說多或少 */
  if (差 === 1) { const k = 筆們.findIndex((_, i) => 評一次(c, 筆們.filter((_, j) => j !== i)).對); return { ...r, 錯處: k >= 0 ? `第 ${k + 1} 筆是多寫的` : '多寫了一筆' }; }
  if (差 === -1 && /連在一起/.test(r.錯處)) { const 連 = +r.錯處.match(/第 (\d+)/)[1] - 1, a = 合度(接(取字(c).m, 連), 筆們), b = Math.min(...取字(c).m.map((_, i) => 合度(取字(c).m.filter((_, j) => j !== i), 筆們))); if (a < b) return r; }   /* 真的是兩筆接起來才說連筆；更像少寫一筆就照少一筆說 */
  if (差 === -1) { const k = 少哪筆(c, 筆們); return { ...r, 錯處: k >= 0 ? `少了第 ${k + 1} 筆${帶名(取字(c).m[k])}` : '少寫了一筆，看看是哪一筆' }; }
  return 差 > 1 ? { ...r, 錯處: `多寫了 ${差} 筆` } : r;
}
const 接 = (m, k) => [...m.slice(0, k), [...m[k], ...m[k + 1]], ...m.slice(k + 2)];
/* 少了哪一筆：每個可能都拿來比，實寫的筆畫跟「少了它的字」位置、方向最合的才是。兩個差不多合就不說死（回 -1） */
function 少哪筆(c, 筆們) {
  const m = 取字(c).m, 差們 = m.map((_, i) => 合度(m.filter((_, j) => j !== i), 筆們));
  const 序 = 差們.map((d, i) => [d, i]).sort((a, b) => a[0] - b[0]); return 序[1] && 序[1][0] < 序[0][0] * 1.3 + 30 ? -1 : 序[0][1];
}
/* 寫的和標準線（筆數一樣）有多合：越小越合 */
function 合度(標, 筆們) {
    const U = 筆們.map(p => 等分(p.length > 1 ? p : [p[0], p[0]])), R = 標.map(s => 等分(s)), a = U.flat(), b = R.flat(), N = a.length, 心 = p => [p.reduce((s, q) => s + q[0], 0) / N, p.reduce((s, q) => s + q[1], 0) / N], A = 心(a), B = 心(b); let ab = 0, aa = 0; a.forEach((p, k) => { ab += (p[0] - A[0]) * (b[k][0] - B[0]) + (p[1] - A[1]) * (b[k][1] - B[1]); aa += (p[0] - A[0]) ** 2 + (p[1] - A[1]) ** 2; }); const k = aa ? Math.max(.5, Math.min(3, ab / aa)) : 1;
    /* 每一筆：位置差＋方向差，差最多的那一筆算重一點 */ const e = U.map((u, t) => { const r = R[t], 遠 = u.reduce((s, p, q) => s + Math.hypot((p[0] - A[0]) * k - r[q][0] + B[0], (p[1] - A[1]) * k - r[q][1] + B[1]), 0) / u.length, v = [u.at(-1)[0] - u[0][0], u.at(-1)[1] - u[0][1]], w = [r.at(-1)[0] - r[0][0], r.at(-1)[1] - r[0][1]], l = Math.hypot(...v) * Math.hypot(...w); return 遠 + (l > 400 ? (1 - (v[0] * w[0] + v[1] * w[1]) / l) * 120 : 0); }); return e.reduce((s, x) => s + x, 0) + Math.max(...e);
}
const 框 = ps => { const x = ps.flat().map(p => p[0]), y = ps.flat().map(p => p[1]), a = Math.min(...x), b = Math.min(...y), w = Math.max(...x) - a, h = Math.max(...y) - b; return { x: a + w / 2, y: b + h / 2, 大: Math.max(w, h, 60) }; };
/* 已經寫完的字不能回頭改：形狀、長度、轉彎都對，只是位置偏一點的才放過 */
function 只偏位(j, q, i) { const r = j.r[i], 心 = a => a.reduce((s, p) => [s[0] + p[0] / a.length, s[1] + p[1] / a.length], [0, 0]), u = q.length < 2 ? null : 等分(q.map(p => j.校(p))), a = 心(r), b = 心(u || [j.校(q[0])]), d = [a[0] - b[0], a[1] - b[1]]; if (Math.hypot(...d) > 170) return false; if (!u) return 可點(j.m[i], j.m[i + 1]) && !((j.折[i] || []).length > 1); return j.比(u.map(p => [p[0] + d[0], p[1] + d[1]]), i).可 && 缺段(q, j.折[i]) < 0; }
function 評一次(c, 筆們) {
  const d = 取字(c), A = 框(筆們), B = 框(d.m), k = Math.max(.6, Math.min(2.6, B.大 / A.大));
  const j = new 寫字判定(d.m, { 寬鬆: 1.2, 折: d.折 }); let 因 = '';
  for (const p of 筆們) {
    if (j.完成) { 因 ||= '多寫了一筆'; break; } const q = (長(p) < 14 ? [p[0]] : p).map(([x, y]) => [(x - A.x) * k + B.x, (y - A.y) * k + B.y]), r = j.交(q); if (r.好 && !r.退) continue;
    if (!r.好 && !r.退 && !r.不計 && r.因 === '形狀' && !r.亂畫 && !r.重 && j.錯.形狀 <= 1 && 只偏位(j, q, j.i)) { j.寫.push(q); j.i++; j.本筆錯 = 0; continue; }   /* 已經寫完的字不能回頭改，位置差一點允許一次 */
    const i = r.第 ?? j.i; 因 ||= j.錯處 || (r.不計 ? `第 ${i + 1} 筆寫得太短或重疊了` : `第 ${i + 1} 筆${d.m[i] ? 帶名(d.m[i]) : ''}不對`); break;
  }
  if (!因 && !j.完成) 因 = `少了第 ${j.i + 1} 筆${帶名(d.m[j.i])}`;
  const r = j.結果(); return 因 || !r.對 ? { ...r, 對: false, 級: 0, 錯處: 因 || r.錯處 } : r;
}
