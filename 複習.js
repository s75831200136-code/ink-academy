/* 複習排程：純資料運算，不碰畫面，可用 node 直接測（工具/測複習.mjs）。
   每個字一筆紀錄：
   n 作答次數、ok 答對、ng 答錯、first 第一次是否答對、step 複習階段、due 下次該複習的日子、learned 學會了沒
   step：0 剛答錯（當天要再考）→ 1 當天已補對或第一次就對（隔天考）→ 2 隔天以後答對＝學會（再過 3 天考）→ 3（7 天）→ 4（14 天）→ 5（30 天） */
const 間隔 = [0, 1, 3, 7, 14, 30];
export const 日 = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const 加日 = (s, n) => { const [y, m, d] = s.split('-').map(Number); return 日(new Date(y, m - 1, d + n, 12)); };
export const 差日 = (a, b) => { const f = s => { const [y, m, d] = s.split('-').map(Number); return Date.UTC(y, m - 1, d); }; return Math.round((f(b) - f(a)) / 864e5); };

/* 改版前自由寫和默寫記在一起。讀檔時補一次：沒默寫過的字全算自由寫；整份都是自由寫的，每天也算 */
export const 補自 = R => {
  if (R.分自) return; R.分自 = 1;
  const 日們 = Object.values(R.每日), 舊 = (R.題型.自由?.n || 0) - 日們.reduce((a, d) => a + (d.自 || 0), 0); if (舊 <= 0) return;
  for (const x of Object.values(R.字)) if (x.自 === undefined && (x.first ?? null) === null && x.n) { x.自 = x.n; x.自對 = x.ok; }
  if (Object.entries(R.題型).every(([k, t]) => k === '自由' || !t.n)) for (const d of 日們) { d.自 = d.n; d.自對 = d.ok; }
};
export const 新複習 = () => ({ 序: 0, 字: {}, 每日: {}, 題型: {} });

/* 記一次作答。型：'默寫' 會推進學習階段；其他題型（第幾筆、下一筆…）只有答錯才會把字排回來複習 */
export function 記錄(R, 字, 對, 今天, 型 = '默寫', 錯處 = null) {
  if (型 === '補寫') return R.字[字];   /* 看完解說馬上補寫，不算作答，也不算複習過 */
  R.序++;
  const it = R.字[字] ??= { n: 0, ok: 0, ng: 0, first: null, step: null, due: null, learned: false, seq: 0 };
  const 沒默寫過 = it.step === null;
  it.n++; 對 ? it.ok++ : it.ng++; it.seq = R.序; it.last = 今天;
  if (型 === '自由') { it.自 = (it.自 || 0) + 1; if (對) it.自對 = (it.自對 || 0) + 1; }   /* 自由寫另外記，答對率只看默寫 */
  if (it.first === null && 型 === '默寫') it.first = !!對;
  const d = R.每日[今天] ??= { n: 0, ok: 0, 秒: 0 }; d.n++; if (對) d.ok++; if (型 === '自由') { d.自 = (d.自 || 0) + 1; if (對) d.自對 = (d.自對 || 0) + 1; }
  const t = R.題型[型] ??= { n: 0, ok: 0 }; t.n++; if (對) t.ok++;
  if (!對) {
    it.step = 0; it.due = 今天; it.learned = false; it.wrongDay = 今天;
    if (錯處) it.錯處 = 錯處;
  } else if (型 === '默寫') {
    if (沒默寫過) { it.step = 1; it.due = 加日(今天, 1); }
    else if (it.step === 0) {
      if (it.wrongDay < 今天) { it.step = 2; it.learned = true; it.due = 加日(今天, 間隔[2]); }
      else { it.step = 1; it.due = 加日(今天, 1); }
    } else if (it.due <= 今天) {
      it.step = Math.min(it.step + 1, 5); it.learned = true; it.due = 加日(今天, 間隔[it.step]);
    }
  }
  return it;
}

/* 字靈圖鑑：不看答案寫對才算。銅 → 隔 1 天以後 → 銀 → 再隔 3 天以後 → 金。回傳升到第幾級，沒升＝0 */
export const 鑑隔 = [0, 1, 3];
export function 升鑑(鑑, 字, 今天) { const x = 鑑[字]; if (!x) { 鑑[字] = { 級: 1, 日: 今天 }; return 1; } if (x.級 >= 3 || 差日(x.日, 今天) < 鑑隔[x.級]) return 0; x.級++; x.日 = 今天; return x.級; }
/* 圖鑑上線前的舊存檔：照以前的紀錄補 */
export const 補鑑 = (R, 發) => { const o = {}; for (const [c, x] of Object.entries(R.字)) if (x.ok > 0) o[c] = { 級: x.step >= 3 ? 3 : x.step === 2 || x.learned ? 2 : 1, 日: x.last || '2027-01-01' }; for (const [c, x] of Object.entries(發 || {})) if (x?.ok > 0 && !o[c]) o[c] = { 級: 1, 日: '2027-01-01' }; return o; };

/* 距離考試幾天（沒設或已過＝null） */
export const 倒數日 = (考試日, 今天) => { if (!考試日) return null; const n = 差日(今天, 考試日); return n < 0 ? null : n; };
export const 考前衝刺 = (考試日, 今天) => { const n = 倒數日(考試日, 今天); return n !== null && n <= 7; };

/* 從「已經教過的字」挑 n 個來考。避開：剛剛才考過的字。
   位＝以前一共出過幾題：每次只挑一題也照樣輪得到「每 4 題 1 個範圍外」。
   平常：該複習的和沒考過的輪流出（範圍內優先）；考前 7 天：錯過的字先出。 */
export function 挑題(R, n, { 可考, 範圍 = [], 考試日 = null, 今天, 避開 = [], 位 = 0, 亂 = Math.random }) {
  const 內 = new Set(範圍), 避 = new Set(避開), 洗 = a => a.map(x => [亂(), x]).sort((p, q) => p[0] - q[0]).map(x => x[1]);
  const 排內 = a => { const s = 洗(a); return [...s.filter(c => 內.has(c)), ...s.filter(c => !內.has(c))]; };
  const all = [...new Set(可考)].filter(c => !避.has(c)), I = c => R.字[c];
  const 當錯全 = 排內(all.filter(c => I(c)?.step === 0 && (I(c).wrongDay < 今天 || R.序 - I(c).seq >= 3)));
  /* 有設範圍時，範圍外剛寫錯的字也算在「每 4 題最多 1 個範圍外」裡，不會插到前面 */
  const 當天錯 = 內.size ? 當錯全.filter(c => 內.has(c)) : 當錯全, 外剛錯 = 內.size ? 當錯全.filter(c => !內.has(c)) : [];
  const 到期 = 排內(all.filter(c => I(c) && I(c).step >= 1 && I(c).due <= 今天)).sort((a, b) => (內.has(b) - 內.has(a)) || (I(b).ng > 0) - (I(a).ng > 0));
  const 沒考過 = 排內(all.filter(c => !I(c) || I(c).step === null));
  for (const a of [到期, 沒考過]) { a.內 = a.filter(c => 內.has(c)); a.外 = a.filter(c => !內.has(c)); } 到期.外錯 = 到期.外.filter(c => I(c).ng > 0 && (!I(c).learned || I(c).step <= 2 || I(c).ng > I(c).ok)).sort((a, b) => I(a).learned - I(b).learned || (I(a).due < I(b).due ? -1 : I(a).due > I(b).due ? 1 : 0));   /* 範圍內先出；範圍外錯過還沒學會的、學會後第一次回測的、常錯的才插隊，等最久的先 */
  const 率 = c => I(c).ok / I(c).n;
  const 曾錯 = all.filter(c => I(c)?.ng > 0 && !(I(c).step === 0 && I(c).wrongDay === 今天)).sort((a, b) => (內.has(b) - 內.has(a)) || 率(a) - 率(b) || I(a).seq - I(b).seq);
  const 其他 = all.filter(c => I(c)).sort((a, b) => (I(a).learned - I(b).learned) || I(a).seq - I(b).seq);
  const 曾錯內 = 曾錯.filter(c => 內.has(c)), 其他內 = 其他.filter(c => 內.has(c));
  const 出 = [], 用 = new Set(), 取 = q => { while (q.length) { const c = q.shift(); if (!用.has(c)) { 用.add(c); 出.push(c); return true; } } return false; };
  const 衝 = 考前衝刺(考試日, 今天);
  while (出.length < n) {
    if (取(當天錯)) continue;
    const k = 位 + 出.length;
    if (衝 && 內.size) { const 弱外 = c => !內.has(c) && !I(c).learned; if (k % 4 === 3) { if (取(外剛錯)) continue; const i = 曾錯.findIndex(c => 弱外(c) && !用.has(c)); if (i >= 0 && 取([曾錯[i]])) continue; }
      if ((k % 3 < 2 && 取(曾錯內)) || 取(沒考過.內) || 取(到期.內) || 取(曾錯內) || 取(其他內) || 取(外剛錯) || 取(曾錯) || 取(到期) || 取(沒考過)) continue; }
    else if (衝) { if ((k % 3 < 2 && 取(曾錯)) || 取(到期) || 取(沒考過) || 取(曾錯) || 取(其他)) continue; }
    else if (內.size) { if (k % 4 === 3 && (取(外剛錯) || 取(到期.外錯))) continue; if (k % 2 ? 取(到期.內) || 取(沒考過.內) : 取(沒考過.內) || 取(到期.內)) continue; if (取(外剛錯)) continue; if (k % 2 ? 取(到期.外) || 取(沒考過.外) : 取(沒考過.外) || 取(到期.外)) continue; }
    else if (k % 2 ? 取(到期) || 取(沒考過) : 取(沒考過) || 取(到期)) continue;
    if (取(其他)) continue;
    break;
  }
  return 出;
}

/* 首領總複習：這一章每個字都要考到；答錯過的排前面 */
export function 首領題(R, 章字, 亂 = Math.random) {
  const s = 章字.map(c => [亂(), c]).sort((a, b) => a[0] - b[0]).map(x => x[1]), e = c => R.字[c];
  const 分 = c => (e(c)?.ng > 0 && !e(c).learned ? 0 : e(c)?.ng > 0 ? 1 : !e(c)?.learned ? 2 : 3);
  return s.sort((a, b) => 分(a) - 分(b));
}

export const 洗牌 = (a, 亂 = Math.random) => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(亂() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };

/* 學習報告。單元：[{名, 字:[…]}]；範圍：考試範圍的字（沒設就是全部單元） */
export function 報告(R, { 範圍, 單元, 今天, 考試日 }) {
  const e = c => R.字[c], 考過 = 範圍.filter(c => e(c)?.n), 會 = 範圍.filter(c => e(c)?.learned);
  const sum = (cs, k) => cs.reduce((a, c) => a + (e(c)?.[k] || 0), 0), /* 改版前沒分開記：從沒默寫過（first 是空的）的字，那些次數都是自由寫 */
    只自 = c => !R.分自 && e(c) && e(c).自 === undefined && (e(c).first ?? null) === null && R.題型?.自由?.n > 0,
    自 = c => 只自(c) ? [e(c).n, e(c).ok] : [e(c)?.自 || 0, e(c)?.自對 || 0], 默 = cs => sum(cs, 'n') - cs.reduce((a, c) => a + 自(c)[0], 0), 默對 = cs => sum(cs, 'ok') - cs.reduce((a, c) => a + 自(c)[1], 0), 百 = (a, b) => b ? Math.round(a / b * 100) : null;
  /* 每日紀錄：舊的沒分開。整份都是自由寫就能確定，不然在家長頁註明 */
  const 日們 = Object.values(R.每日), 舊自 = (R.題型?.自由?.n || 0) - 日們.reduce((a, d) => a + (d.自 || 0), 0), 全自 = Object.entries(R.題型 || {}).every(([k, t]) => k === '自由' || !t.n);
  const 每日 = 舊自 > 0 && 全自 ? Object.fromEntries(Object.entries(R.每日).map(([k, d]) => [k, { ...d, 自: d.n, 自對: d.ok }])) : R.每日;
  const 首 = 考過.filter(c => e(c).first !== null && e(c).first !== undefined);
  const 各 = 單元.map(u => ({ 名: u.名, 總: u.字.length, 考過: u.字.filter(c => e(c)?.n).length, 會: u.字.filter(c => e(c)?.learned).length, 默過: u.字.filter(c => 默([c]) > 0).length, 答對率: 百(默對(u.字), 默(u.字)) })).filter(u => u.總);
  return {
    總: 範圍.length, 考過: 考過.length, 會: 會.length, 完成: 百(會.length, 範圍.length) ?? 0, 練過: 百(考過.length, 範圍.length) ?? 0,
    答對率: 百(默對(範圍), 默(範圍)), 首次答對率: 百(首.filter(c => e(c).first).length, 首.length),
    最弱: 各.filter(u => u.答對率 !== null && u.默過 >= 2).sort((a, b) => a.答對率 - b.答對率).slice(0, 3), 單元: 各,
    還沒會: 考過.filter(c => !e(c).learned).sort((a, b) => e(b).ng - e(a).ng).map(c => ({ 字: c, 錯: e(c).ng, 作答: e(c).n, 下次: e(c).due, 錯處: e(c).錯處 || '' })),
    沒考過: 範圍.filter(c => !e(c)?.n), 倒數: 倒數日(考試日, 今天), 每日: 每日, 舊混: 舊自 > 0 && !全自, 題型: R.題型
  };
}
