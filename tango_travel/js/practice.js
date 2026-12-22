/* =========================================================
   単語トラベル 練習（聞く・話す・書く・読む）
   ========================================================= */
const Practice = (() => {
  /* 中国語（簡体字）の切りかえ（js/zh.js、2026-12-19）。有効にしていない生徒は今までどおり日本語だけ。 */
  const ZX = window.TTZH || {fix: () => "ja", enabled: () => false, on: () => false, M: w => w.ja, sw: () => "", T: (a) => esc(a), L: (a) => a, mn: w => esc(w.ja)};
  const mn = w => ZX.mn(w), T = (ja, zh) => ZX.T(ja, zh), L = (ja, zh) => ZX.L(ja, zh), M = w => ZX.M(w);

  const SESSION = 10;
  const norm = s => String(s).toLowerCase().replace(/[’‘`]/g, "'").replace(/\s+/g, " ").trim();
  const isRight = (w, typed) => [w.en].concat(w.alt || []).some(a => norm(a) === norm(typed));

  /* ---------- 単語のまとまり ---------- */
  const progWords = (g, p) => DB.words.filter(w => w.req && w.grade === g && w.prog === p);
  const catWords = c => DB.words.filter(w => w.cat === c);
  const basicWords = c => DB.words.filter(w => w.basic && (!c || w.cat === c));
  function setWords(set) {
    if (!set) return [];
    if (set.t === "prog") return progWords(set.g, set.p);
    if (set.t === "cat") return set.r ? DB.words.filter(w => w.cat === set.c && w.region === set.r) : catWords(set.c);
    if (set.t === "basic") return basicWords(set.c);
    if (set.t === "kadai") { const k = (TT.get() || {}).kadai, ids = k && k.cur ? k.cur.ids : []; const byId = {}; DB.words.forEach(w => { byId[w.id] = w; }); return ids.map(i => byId[i]).filter(w => w && w.spell); }   // 12/22 あなたの課題（つづりを練習する単語だけ）
    return [];
  }
  function setName(set) {
    if (set.t === "prog") return `${set.g}年 Program ${set.p}`;
    if (set.t === "cat") return set.r ? `${set.c}（${set.r}）` : set.c;
    if (set.t === "basic") return (set.first ? "小学校で出会った単語" : "基本の単語チャレンジ") + (set.c ? "：" + set.c : "");
    if (set.t === "kadai") return "あなたの課題";
    return "";
  }
  const progs = g => [...new Set(DB.words.filter(w => w.req && w.grade === g).map(w => w.prog))].sort((a, b) => a - b);

  /* ---------- 道しるべ ---------- */
  function defaultSet() {
    const s = TT.get();
    const g = TT.grade() || 1; const DS = [].concat(TT.C.DEFAULT_PROGRAM || []);
    // 1年のProgram 8への切替は日本時間。以前選んだ練習の記録は残す。
    const japanDay = new Date(Date.now() + 9 * 60 * 60 * 1000).toISOString().slice(0, 10);
    const D = DS.find(x => x.grade === g && (!x.until || (g === 1 ? japanDay : TT.today()) <= x.until));
    if (g === 1 && D && D.program === 8) return {t: "prog", g, p: D.program};
    if (s.lastSet) return s.lastSet;
    if (D) return {t: "prog", g, p: D.program};
    return {t: "prog", g, p: progs(g)[0] || 1};
  }
  function recommend() {
    const set = defaultSet(); const ws = setWords(set);
    const m = TT.masteredCount(ws); const left = ws.length - m;
    const today = TT.today();
    const due = ws.filter(w => { const r = TT.get().words[w.id]; return r && !TT.mastered(w) && r.ok >= (TT.C.MASTER_OK || 5) - 1; }).length;
    let text = `${setName(set)}：${m} / ${ws.length} 語を覚えた。`;
    text += left === 0 ? "全部覚えた！ ほかのProgramやカテゴリにも挑戦しよう。" : due ? `あと1回正解すると覚えられる単語が ${due} 語あります。` : `あと ${left} 語。どの練習でも、5回正解で覚えたになるよ。`;
    return {set, text, short: setName(set)};
  }
  /* ---------- 特別練習（期間限定。学年ごとに1つ。おすすめ練習のボタンと入れかわる） ----------
     どちらも冬休みの間の特別練習（宿題ではない）。2027年1月8日（金）の終わり（1月9日 0:00 日本時間）までホームに出す。
     そのあとは自動でいつものおすすめ練習にもどる。predict: 0 なので「予想得点」（16点満点）は出さない。完走の＋5ポイントはつく。
     ・1年：Our Project 2 の New Words 10語（id 244〜253。データ上は Program 7 のまとまり）
     ・2年：Our Project 5 の New Words 13語（id 743〜755。データ上は Program 6 のまとまり）
     （前回：1年 Program 7 単語テスト、2026年12月11日 14:00 まで、予想得点あり） */
  const TESTS = [
    {grade: 1, prog: 7, until: Date.UTC(2027, 0, 8, 15, 0, 0), label: "Our Project 2 特別練習", sub: "1月8日まで", predict: 0,
      ids: [244, 245, 246, 247, 248, 249, 250, 251, 252, 253]},
    {grade: 2, prog: 6, until: Date.UTC(2027, 0, 8, 15, 0, 0), label: "Our Project 5 特別練習", sub: "1月8日まで", predict: 0,
      ids: [743, 744, 745, 746, 747, 748, 749, 750, 751, 752, 753, 754, 755]}
  ];
  function testFocus() { const g = TT.grade() || 1; return TESTS.find(t => t.grade === g && Date.now() < t.until) || null; }
  /* 単語テスト練習の最後に出す「予想得点」（この練習のときだけ出す）。本番は16問・13問正解が合格ライン。
     1回目で正解した割合 × 16（切り捨て）。やり直しの問題は数えない。 */
  function predictImg(fok, n) { const sc = Math.floor(fok / n * 16 + 1e-9); return sc >= 12 ? "test_" + sc : "test_low"; }
  function predictBox(fok, n) {
    const sc = Math.floor(fok / n * 16 + 1e-9);
    const m = sc >= 16 ? ["🏆", "完ぺき！あなたは16点満点の可能性があります。", "#c48a00"]
      : sc >= 15 ? ["🌟", "かなりいい成績を取っています。", "#1f8a4c"]
      : sc >= 14 ? ["⭕", "合格ラインに入っています。", "#1f8a4c"]
      : sc >= 13 ? ["⚠️", "合格ラインギリギリです。", "#2f7fd8"]
      : sc >= 12 ? ["💪", "合格ラインまであと少し！", "#d98a00"]
      : ["📚", "合格ライン（13点）に到達するまでがんばろう！", "#c0392b"];
    return `<div style="margin:10px auto;padding:10px 14px;border-radius:14px;background:#fff;border:3px solid ${m[2]};max-width:520px">
      <div style="font-size:17px;font-weight:800">1回目で正解：${fok} / ${n}</div>
      <div style="font-size:24px;font-weight:900;color:${m[2]}">あなたの予想得点は <span style="font-size:40px">${sc}</span> 点（16点満点）</div>
      <div style="font-size:19px;font-weight:800">${m[0]} ${m[1]}</div></div>`;
  }
  function startTest() {
    const T = testFocus(); if (!T) return startRecommend();
    const ws = DB.words.filter(w => T.ids.indexOf(w.id) >= 0);
    run({t: "prog", g: T.grade, p: T.prog}, shuffle(ws).map(w => ({w, m: w.spell ? "tiles" : "listen"})), T.label, {retry: 1, predict: T.predict ? 1 : 0, sandbox: 1, again: startTest});
  }
  function startRecommend() {
    const set = defaultSet(); const ws = setWords(set); const today = TT.today(); const S = TT.get();
    const score = w => { const r = S.words[w.id]; if (!r) return 0; if (TT.mastered(w)) return 99; return r.ok; };
    const pick = shuffle(ws).sort((a, b) => score(a) - score(b)).slice(0, SESSION);
    const items = pick.map(w => { const r = S.words[w.id] || {}; let m;
      if (!r.ok) m = Math.random() < .6 ? "listen" : "read";
      else if (!r.L) m = Math.random() < .6 ? "listen" : (w.spell ? "listenType" : "listen");
      else if (w.spell && !r.W) m = Math.random() < .5 ? "tiles" : "type";
      else m = ["listen", "read", w.spell ? "tiles" : "read"][Math.random() * 3 | 0];
      return {w, m}; });
    run(set, items, "おすすめ練習");
  }

  /* ---------- メニュー ---------- */
  let tab = "prog";
  function menu(kind) {
    const g = TT.grade() || 1; const s = TT.get();
    const T = (id, label) => `<button class="${tab === id ? "btn small" : "btn small gray"}" style="width:auto;display:inline-block;margin:4px" data-tab="${id}">${label}</button>`;
    let body = "";
    if (tab === "prog") {
      body = [1, 2, 3].filter(x => x <= Math.max(g, 1)).reverse().map(gg => `<div class="area">${gg}年生</div><div class="grid">${progs(gg).map(p => {
        const ws = progWords(gg, p); const m = TT.masteredCount(ws);
        return `<button class="tile" data-set='${JSON.stringify({t: "prog", g: gg, p})}'><span class="ic">📘</span>Program ${p}<small>${m} / ${ws.length} 語</small><div class="prog" style="width:80%;height:8px"><i style="width:${ws.length ? m / ws.length * 100 : 0}%"></i></div></button>`; }).join("")}</div>`).join("");
    } else if (tab === "cat") {
      const cats = [...new Set(DB.words.filter(w => !w.cat.startsWith("国")).map(w => w.cat))];
      const order = ["食べ物・飲み物", "動物", "スポーツ", "学校・教科", "家族・人", "仕事", "体・健康", "気持ち・考え", "様子・気持ち（形容詞）", "動作（動詞）", "時・日", "天気・季節", "自然", "場所・建物", "乗り物", "身の回りの物", "楽器・趣味・行事", "社会・環境・平和", "数", "順番（〜番目）", "色", "熟語・表現", "文をつくることば", "そのほかのことば"];
      cats.sort((a, b) => (order.indexOf(a) + 99) % 199 - (order.indexOf(b) + 99) % 199);
      const regions = [...new Set(DB.words.filter(w => w.cat.startsWith("国")).map(w => w.region))];
      body = `<div class="hint">やってもやらなくてもOKの自由練習です。入試に向けた復習にも使えます。</div>
        <div class="grid" style="margin-top:10px">${cats.map(c => { const ws = catWords(c); return `<button class="tile" data-set='${JSON.stringify({t: "cat", c})}'>${esc(c)}<small>${TT.masteredCount(ws)} / ${ws.length} 語</small></button>`; }).join("")}</div>
        <div class="area">🌏 国・都市・言語・〜人（地域別）</div>
        <div class="grid">${regions.map(r => { const ws = DB.words.filter(w => w.region === r); return `<button class="tile" data-set='${JSON.stringify({t: "cat", c: "国・都市・言語・〜人", r})}'>${esc(r)}<small>${ws.length} 語</small></button>`; }).join("")}</div>`;
    } else {
      return basicMenu(false, kind);
    }
    show(`<div class="bar"><button class="back" onclick="showHome()">← もどる</button><div class="t">練習する</div>${ZX.sw()}<span class="chip"><img src="img/ui/ui_coin.webp">${s.points}</span></div>
      <div>${T("prog", "📘 Program")}${T("cat", "🗂 カテゴリ")}${T("basic", "🎒 基本の単語チャレンジ")}</div>${body}`);
    bindMenu(kind);
  }
  function bindMenu(kind) {
    document.querySelectorAll("[data-tab]").forEach(b => b.onclick = () => { tab = b.dataset.tab; menu(kind); });
    document.querySelectorAll("[data-set]").forEach(b => b.onclick = () => modes(JSON.parse(b.dataset.set), kind));
  }
  function basicMenu(first, kind) {
    tab = "basic";
    const ws = basicWords(); const cats = [...new Set(ws.map(w => w.cat))];
    const T = (id, label) => `<button class="${tab === id ? "btn small" : "btn small gray"}" style="width:auto;display:inline-block;margin:4px" data-tab="${id}">${label}</button>`;
    show(`<div class="bar"><button class="back" onclick="showHome()">← もどる</button><div class="t">${first ? "小学校で出会った単語" : "基本の単語チャレンジ"}</div></div>
      ${first ? "" : `<div>${T("prog", "📘 Program")}${T("cat", "🗂 カテゴリ")}${T("basic", "🎒 基本の単語チャレンジ")}</div>`}
      <div class="hint">${first ? "小学校でもう ${ws.length} 語も英語に出会っています。どれくらい覚えているか、遊びながらたしかめよう！".replace("${ws.length}", ws.length) : "よく使う基本の単語です。ゲームでどんどん遊ぼう。"}</div>
      <div class="grid" style="margin-top:10px"><button class="tile" data-set='${JSON.stringify({t: "basic", first})}'><span class="ic">🌈</span>ぜんぶまぜる<small>${ws.length} 語</small></button>
      ${cats.map(c => `<button class="tile" data-set='${JSON.stringify({t: "basic", c, first})}'>${esc(c)}<small>${TT.masteredCount(basicWords(c))} / ${basicWords(c).length} 語</small></button>`).join("")}</div>`);
    bindMenu(kind);
  }

  const MODES = [
    {id: "listen", ic: "🎧", name: "聞いて選ぶ", k: "L"},
    {id: "listenType", ic: "👂", name: "聞いて書く", k: "LW", spell: 1},
    {id: "speak", ic: "🗣️", name: "発音する", k: "S"},
    {id: "tiles", ic: "🔤", name: "スペルタイル", k: "W", spell: 1},
    {id: "type", ic: "✏️", name: "意味から書く", k: "W", spell: 1},
    {id: "read", ic: "📖", name: "英語を読んで選ぶ", k: "R"}
  ];
  const GAMES = [
    {id: "memory", ic: "🃏", name: "神経衰弱"},
    {id: "mole", ic: "🔨", name: "もぐらたたき"},
    {id: "jigsaw", ic: "🧩", name: "ジグソーパズル"},
    {id: "hanabi", ic: "🎆", name: "花火大会", spell: 1},
    {id: "meteor", ic: "☄️", name: "隕石ディフェンス", spell: 1},
    {id: "race", ic: "🏎️", name: "ライバルレース", spell: 1},
    {id: "rocket", ic: "🚀", name: "ロケット発射", spell: 1},
    {id: "spell", ic: "📝", name: "スペルチャレンジ", spell: 1}
  ];
  const KADAI_MODES = ["tiles", "type"];
  function modes(set, kind) {
    const ws = setWords(set); const sp = ws.filter(w => w.spell); const s = TT.get();
    if (set.t === "prog") { s.lastSet = set; TT.save(); }
    const cost = TT.C.GAME_COST || 10;
    const kd = set.t === "kadai";   // 12/22 上村先生：あなたの課題は「スペルタイル（パネルを選ぶ）」と「意味から書く」だけ。ほかの練習・ゲームは出さない
    const M = m => { const n = m.spell ? sp.length : ws.length; const off = n < 4;
      return `<button class="tile ${off ? "off" : ""}" data-m="${m.id}" ${off ? "disabled" : ""}><span class="ic">${m.ic}</span>${m.name}${m.spell ? `<small>つづり ${sp.length} 語</small>` : ""}</button>`; };
    show(`<div class="bar"><button class="back" id="bk">← もどる</button><div class="t">${esc(setName(set))}</div><span class="chip"><img src="img/ui/ui_coin.webp">${s.points}</span></div>
      <div class="hint">${ws.length} 語のうち ${TT.masteredCount(ws)} 語を覚えた（${kd ? "スペルタイルか意味から書くで" : "どの練習でも"}合計5回正解で「覚えた」）</div>
      ${kd ? `<div class="area">あなたの課題の練習（ポイントがたまる）</div><div class="grid">${MODES.filter(m => KADAI_MODES.indexOf(m.id) >= 0).map(M).join("")}</div>
      <button class="btn gray" id="list">単語の一覧を見る</button>` : `
      ${kind === "game" ? "" : `<div class="area">練習（ポイントがたまる）</div><div class="grid">${MODES.map(M).join("")}</div>`}
      <div class="area">単語ゲームで練習（ポイントがたまる）</div><div class="grid">${GAMES.map(M).join("")}</div>
      ${kind === "game" ? "" : `<button class="btn gray" id="list">単語の一覧を見る</button>`}`}`);
    showBonus();
    if (set.t === "kadai") setTimeout(() => { try { if (typeof kadaiCheck === "function") kadaiCheck(); } catch (e) {} }, 300);   // 課題を全部覚えたら、その場でボーナス
    $("bk").onclick = () => set.t === "kadai" ? showKadai() : set.t === "basic" ? basicMenu(!!set.first, kind) : menu(kind);
    if ($("list")) $("list").onclick = () => wordList(set, kind);
    document.querySelectorAll("[data-m]").forEach(b => b.onclick = () => {
      const id = b.dataset.m; const mo = MODES.find(m => m.id === id);
      if (mo) { const pool = mo.spell ? sp : ws; const pick = pickWords(pool, SESSION); return run(set, pick.map(w => ({w, m: id})), mo.name, {back: () => modes(set, kind), backTo: setName(set) + "の練習を選ぶ"}); }
      const g = GAMES.find(x => x.id === id);
      live = null; coinMode = id; Games.start(id, g.spell ? sp : ws, set, () => modes(set, kind));
    });
  }
  function pickWords(pool, n) {
    const S = TT.get();
    return shuffle(pool).sort((a, b) => (TT.mastered(a) ? 1 : 0) - (TT.mastered(b) ? 1 : 0) || ((S.words[a.id] || {ok: 0}).ok - (S.words[b.id] || {ok: 0}).ok) * .3).slice(0, n);
  }
  function wordList(set, kind) {
    const ws = setWords(set);
    show(`<div class="bar"><button class="back" id="bk">← もどる</button><div class="t">${esc(setName(set))}</div></div>
      <div class="list">${ws.map(w => `<div class="it"><button class="iconbtn" style="width:36px;height:36px;font-size:16px" data-say="${esc(w.en)}">🔈</button><b style="flex:1">${esc(w.en)}</b><span style="flex:1.3">${mn(w)}</span>${TT.mastered(w) ? "⭐" : ""}</div>`).join("")}</div>`);
    $("bk").onclick = () => modes(set, kind);
    document.querySelectorAll("[data-say]").forEach(b => b.onclick = () => say(b.dataset.say));
  }

  /* ---------- 1問正解でもらえるコイン（2026-12-09 上村先生が決めた配分） ----------
     練習・ゲームの種類ごとに決める。端数は今までどおり TT.earn がためておき、1になったら1枚ふえる。会員カードの倍率もそのままかかる。
     都市に着いた＋10、全問正解＋5、特別練習の完走＋5 など、ほかのコインは変えない。旅の歩数・学習記録・「覚えた」も変えない。 */
  const COIN = {
    listen: .1, listenType: 1, speak: .1, tiles: .2, type: 1.5, read: .1,
    memory: .1, mole: .3, jigsaw: .1, hanabi: 3, meteor: 2, race: 2, rocket: 3, spell: .2
  };
  const COIN_TEST = 1;    // 単語テスト特別練習（タイルでもキーボードでも同じ。完走の＋5は result() で別につく）
  let coinMode = "";      // いま答えている練習・ゲームの種類（run と modes で決める）
  function coinFor(kind) {
    if (live && live.sb) return COIN_TEST;
    if (coinMode && COIN[coinMode] != null) return COIN[coinMode];
    return kind === "G" ? .5 : 1;   // どれにも当てはまらないときは今までの数
  }

  /* ---------- 答えの記録（ゲームからも呼ぶ） ---------- */
  let sessionSteps = 0;
  /* いま動いている練習（run）の印。特別練習（単語テスト練習）は sb: true。
     特別練習の1回目の答えは、ふつうの練習とまったく同じに記録する（問題数・正解数・覚えた単語・コイン・旅）。
     答えを見たあとの解き直し（re）と、終わった特別練習からの答えは記録しない（mute）。完走の5ポイントは result() で別につける。 */
  let live = null;
  const isSandbox = () => !!(live && live.sb && (live.mute || live.ended));
  function answer(w, ok, kind) {
    if (isSandbox()) return;
    const was = ok && TT.mastered(w);
    TT.record(w, ok, kind);
    // Programの単語を初めて全部覚えたら、そのProgramのボーナス（表示はあとでまとめて）
    if (ok && !was && w.req && w.prog && TT.mastered(w)) {
      const ws = progWords(w.grade, w.prog);
      if (ws.length && ws.every(x => TT.mastered(x))) TT.programDone(w.grade + "-" + w.prog, "Program " + w.prog);
    }
    if (ok) { TT.earn(coinFor(kind), kind === "G" ? "ゲームで正解" : "練習で正解"); sessionSteps++; }
  }
  function finishSession(back, extraHTML) {
    if (live) live.ended = true;
    const arrived = TT.step(sessionSteps); sessionSteps = 0;
    arrive(arrived, () => back());
  }

  /* ---------- 練習の進行 ---------- */
  // まちがい選択肢：日本語の意味も中国語の意味も、正解やほかの選択肢と重ならないものだけ（どちらの言語で見ても選択肢が一意になる）
  const sameMean = (a, b) => a.ja === b.ja || (!!a.zh && !!b.zh && a.zh === b.zh);
  function pickUnique(w, pool, n) {
    const out = [];
    for (const x of shuffle(pool)) { if (out.length >= n) break; if (!sameMean(x, w) && !out.some(y => sameMean(x, y) || x.en === y.en)) out.push(x); }
    return out;
  }
  function distractors(w, n, from) {
    let pool = (from || []).filter(x => x.id !== w.id && !sameMean(x, w) && x.en !== w.en);
    let out = pickUnique(w, pool, n);
    if (out.length >= n) return out;
    pool = DB.words.filter(x => x.id !== w.id && !sameMean(x, w) && x.cat === w.cat);
    out = pickUnique(w, pool, n);
    if (out.length < n) { pool = DB.words.filter(x => x.id !== w.id && !sameMean(x, w) && x.grade === w.grade); out = pickUnique(w, pool, n); }
    return out;
  }
  let curPool = [];
  let phHold = null;   // 「聞いて書く」で音とつづりのヒントを出すときだけ入る（次の問題へ進むのを「次へ」まで待つ）
  function run(set, items, title, opt) {
    opt = opt || {}; items = items.slice();
    const me = {sb: !!opt.sandbox, ended: false}; live = me; let timer = 0;   // この練習だけの印（特別練習かどうかもここで固定）
    curPool = setWords(set);
    let i = 0, okn = 0, fok = 0; const n0 = items.length; sessionSteps = 0;
    const next = () => {
      if (i >= items.length) return result();
      const it = items[i]; me.mute = !!it.re;   // 解き直しの問題だけ記録しない
      if (ZX.fix) ZX.fix();   // この問題の言語をここで決める（答え合わせまで変えない）
      const head = `<div class="bar"><button class="back" id="quit">× ${T("やめる", "结束")}</button><div class="t">${esc(title)}</div>${ZX.sw()}<span class="chip">${i + 1} / ${items.length}</span></div>
        <div class="prog" style="margin-bottom:12px"><i style="width:${i / items.length * 100}%"></i></div>`;
      coinMode = it.m;
      Q[it.m](it.w, head, ok => { if (me.ended || live !== me) return; if (ok !== null) { if (ok) { okn++; if (!it.re) fok++; } else if (opt.retry && !it.re) items.push({w: it.w, m: it.m, re: 1}); } i++; const go = () => { if (!me.ended && live === me) next(); }, h = phHold; phHold = null;
        if (h && ok !== null && h(go)) return;   // 音とつづりのヒントが出た問題だけ「次へ」で進む
        timer = setTimeout(go, ok === null ? 0 : (ok ? 650 : 1500)); });
      $("quit").onclick = () => result(true);
    };
    const result = quit => {
      if (me.ended) return; me.ended = true; clearTimeout(timer);   // 終わった練習の「次の問題」の予約を取り消す
      const s = TT.get();
      const pimg = opt.predict && !quit ? predictImg(fok, n0) : "";
      // 特別練習を最後まで解いたら、得点に関係なく1回の完走につき5ポイント（コインだけ。学習記録・旅は変えない）。
      // この練習（me）につき1回だけ。中断（quit）ではつかない。「もう一度」は新しい練習なので、また完走すればもう1回。
      let fin = 0;
      if (me.sb && !quit && !me.paid) { me.paid = true; fin = TT.addPoints(5, title + "を完走"); }
      show(`<div class="card center">${pimg ? `<img src="img/ui/${pimg}.webp" style="width:200px">` : `<img src="img/ui/ui_${okn >= items.length * .8 ? "trophy" : "star"}.webp" style="width:120px">`}
        <div class="h1">${quit ? "おつかれさま" : "練習おわり！"}</div><div class="big">${okn} / ${items.length}</div>
        ${opt.predict && !quit ? predictBox(fok, n0) : ""}${fin ? `<div style="font-size:21px;font-weight:900;color:#c48a00;margin:6px 0">最後までがんばったね！ ＋5ポイント</div>` : ""}<div class="hint">${me.sb ? "1回目で正解した数だけ旅が進みます（解き直しは数えません）。" : "正解した数だけ旅が進みます。"}</div>
        <button class="btn gold" id="again">もう一度</button><button class="btn" id="home">← 1つ前にもどる<small style="display:block;font-size:13px;font-weight:700;opacity:.9">${esc(opt.backTo || "ホーム画面へ")}</small></button></div>`);
      if (okn === items.length && items.length >= 5) { TT.addPoints(5, "全問正解ボーナス"); pop("全問正解 +5", "#f0a919"); }
      SND.ok(); showBonus();
      $("again").onclick = () => finishSession(() => opt.again ? opt.again() : title === "おすすめ練習" ? startRecommend() : run(set, items.map(x => x).sort(() => Math.random() - .5), title, opt));
      // 結果画面のボタンは「1つ前にもどる」：練習を選んだ画面（Program・カテゴリ・基本の単語の練習メニュー）へ。ホームから始めた練習（おすすめ・単語テスト）はホームへ。
      $("home").onclick = () => finishSession(() => opt.back ? opt.back() : showHome());
    };
    next();
  }

  /* ---------- 問題の形 ---------- */
  function judge(w, ok, kind, done, fbEl, extra) {
    answer(w, ok, kind);
    if (ok) { SND.ok(); pop("⭕"); } else { SND.ng(); }
    if (fbEl) { fbEl.className = "feedback " + (ok ? "ok" : "ng"); fbEl.innerHTML = ok ? T("せいかい！", "答对了！") : `${T("正解は", "正确答案是")} <b>${esc(w.en)}</b>（${mn(w)}）${extra || ""}`; }
    done(ok);
  }
  function choiceQ(w, head, done, kind, showEn) {
    const opts = shuffle([w].concat(distractors(w, 3, curPool)));
    show(head + `<div class="qbox">
      ${showEn ? `<div class="qword">${esc(w.en)}</div>` : `<button class="speak" id="sp">🔊</button><div class="hint" style="margin-top:6px">${T("聞いて、意味を選ぼう（何回でも聞ける）", "听一听，选出意思（可以听很多次）")}</div>`}
      <div class="choices">${opts.map((o, k) => `<button class="choice" data-k="${k}">${mn(o)}</button>`).join("")}</div>
      <div class="feedback" id="fb"></div></div>`);
    if (!showEn) { $("sp").onclick = () => say(w.en); setTimeout(() => say(w.en), 300); }
    let lock = false;
    document.querySelectorAll(".choice").forEach(b => b.onclick = () => {
      if (lock) return; lock = true; const o = opts[+b.dataset.k]; const ok = o.id === w.id;
      b.classList.add(ok ? "ok" : "ng");
      document.querySelectorAll(".choice").forEach(x => { if (opts[+x.dataset.k].id === w.id) x.classList.add("ok"); });
      if (showEn || !ok) say(w.en);
      const fb = $("fb");
      judge(w, ok, kind, done, fb);
      // 聞いてえらぶ：答え合わせのあとだけ、正解の英単語のスペルを見せる（正解したときも）。答える前は出さない。
      if (!showEn && ok && fb && fb.isConnected) fb.innerHTML = `${T("せいかい！", "答对了！")} <b>${esc(w.en)}</b>（${mn(w)}）`;
    });
  }
  function typeQ(w, head, done, listen) {
    show(head + `<div class="qbox">
      ${listen ? `<button class="speak" id="sp">🔊</button><div class="hint" style="margin-top:6px">${T("聞こえた英語を書こう", "写出听到的英语")}</div>` : `<div class="qjp">${mn(w)}</div><button class="iconbtn" id="sp">🔈</button>`}
      <input class="tinput" id="in" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" style="margin-top:14px">
      <div class="row" style="justify-content:center;margin-top:10px"><button class="btn small" style="width:auto;padding:11px 26px" id="ok">${T("こたえる", "回答")}</button><button class="btn small gray" style="width:auto;padding:11px 20px" id="hint">${T("ヒント", "提示")}</button></div>
      <div class="feedback" id="fb"></div></div>`);
    const sp = () => say(w.en); $("sp").onclick = sp; if (listen) setTimeout(sp, 300);
    let hints = 0, lock = false;
    $("in").focus();
    $("hint").onclick = () => { hints = Math.min(w.en.length, hints + 1); $("fb").className = "feedback"; $("fb").textContent = w.en.slice(0, hints) + "…"; };
    phHold = null;
    const go = () => { if (lock || !$("in").value.trim()) return; lock = true; const ok = isRight(w, $("in").value); if (!ok || listen) say(w.en);
      if (listen && window.Phonics && Phonics.has(w)) { const fb = $("fb"); phHold = next => Phonics.after(w, fb, {say: () => say(w.en), onNext: next}); }
      judge(w, ok, listen ? "LW" : "W", done, $("fb"));
      const bn = isSandbox() ? 0 : TT.typeResult(w, ok); if (bn) note("前にまちがえた単語、今日は書けたね！ ＋" + bn + "ポイント"); };
    $("ok").onclick = go; $("in").onkeydown = e => { if (e.key === "Enter") go(); };
  }
  // 特別練習のときだけ、タイルのかわりにキーボードでも答えられる（えらんだ方式は次の問題にも引きつぐ）。
  // 同じ問題・同じ正答判定（isRight）・同じ記録（"W"）。方式を切りかえても次の問題には進まない。正解の自動補完やヒントはなし。
  let kbMode = false;
  function tilesQ(w, head, done) {
    if (!(live && live.sb)) return tilesBody(w, head, done);
    const sw = on => `<div class="row" style="justify-content:center;gap:8px;margin:2px 0 10px"><button class="btn small ${on ? "gray" : ""}" style="width:auto;padding:9px 16px" id="mTile">🔤 タイルで答える</button><button class="btn small ${on ? "" : "gray"}" style="width:auto;padding:9px 16px" id="mKey">⌨️ キーボードで答える</button></div>`;
    let fin = false; const doneOnce = ok => { if (fin) return; fin = true; done(ok); };
    const draw = () => {
      const qh = $("quit") && $("quit").onclick;   // 切りかえで画面をかき直しても「× やめる」が効くように引きつぐ
      if (kbMode) keyBody(w, head + sw(true), doneOnce); else tilesBody(w, head + sw(false), doneOnce);
      if (qh && $("quit")) $("quit").onclick = qh;
      const mt = $("mTile"), mk = $("mKey");
      if (mt) mt.onclick = () => { if (fin || !kbMode) return; kbMode = false; draw(); };
      if (mk) mk.onclick = () => { if (fin || kbMode) return; kbMode = true; draw(); };
    };
    draw();
  }
  function keyBody(w, head, done) {
    show(head + `<div class="qbox"><div class="qjp">${mn(w)}</div><button class="iconbtn" id="sp">🔈</button>
      <label for="in" style="display:block;margin-top:12px;font-size:15px;font-weight:800">${T("英語の答え", "英语答案")}</label>
      <input class="tinput" id="in" type="text" inputmode="text" lang="en" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" style="margin-top:4px">
      <div class="hint" style="margin-top:6px">${T("日本語キーボードが出たら、🌐（地球儀マーク）で英語に切りかえてね。", "如果出现日文或中文键盘，请按🌐（地球图标）切换成英文。")}</div>
      <div class="row" style="justify-content:center;margin-top:10px"><button class="btn small" style="width:auto;padding:11px 26px" id="ok">${T("こたえる", "回答")}</button></div>
      <div class="feedback" id="fb"></div></div>`);
    $("sp").onclick = () => say(w.en);
    let lock = false;
    const go = () => { const v = $("in").value; if (lock || !v.trim()) return; lock = true; $("in").disabled = true;
      const ok = isRight(w, v); say(w.en); judge(w, ok, "W", done, $("fb")); };
    $("ok").onclick = go; $("in").onkeydown = e => { if (e.key === "Enter" && !e.isComposing) { e.preventDefault(); go(); } };
    try { $("in").focus(); } catch (e) {}
  }
  function tilesBody(w, head, done) {
    const chars = [...w.en]; const fixed = c => /[^A-Za-z]/.test(c);
    const letters = shuffle(chars.map((c, k) => ({c, k})).filter(x => !fixed(x.c)));
    let typed = [];
    const render = () => {
      let t = 0;
      $("slots").innerHTML = chars.map(c => fixed(c) ? `<div class="slot" style="border:0">${c === " " ? "&nbsp;" : esc(c)}</div>` : `<div class="slot">${typed[t] != null ? esc(letters[typed[t++]].c) : (t++, "")}</div>`).join("");
      document.querySelectorAll(".ltile").forEach(b => b.classList.toggle("used", typed.includes(+b.dataset.n)));
    };
    show(head + `<div class="qbox"><div class="qjp">${mn(w)}</div><button class="iconbtn" id="sp">🔈</button>
      <div class="slots" id="slots"></div><div class="tiles">${letters.map((x, n) => `<button class="ltile" data-n="${n}">${esc(x.c)}</button>`).join("")}</div>
      <div class="row" style="justify-content:center;margin-top:12px"><button class="btn small gray" style="width:auto;padding:10px 20px" id="bk">⌫ ${T("1つもどす", "退一格")}</button><button class="btn small gray" style="width:auto;padding:10px 20px" id="clr">${T("やりなおす", "重来")}</button></div>
      <div class="feedback" id="fb"></div></div>`);
    $("sp").onclick = () => say(w.en);
    render(); let lock = false;
    document.querySelectorAll(".ltile").forEach(b => b.onclick = () => {
      if (lock) return; typed.push(+b.dataset.n); render();
      if (typed.length === letters.length) {
        lock = true; let t = 0; const ans = chars.map(c => fixed(c) ? c : letters[typed[t++]].c).join("");
        const ok = isRight(w, ans); say(w.en); judge(w, ok, "W", done, $("fb"));
      }
    });
    $("bk").onclick = () => { if (!lock) { typed.pop(); render(); } };
    $("clr").onclick = () => { if (!lock) { typed = []; render(); } };
  }
  function speakQ(w, head, done) {
    // 2026-12-18 ホーム画面のアイコンから開いたときは Safari の音声認識が動かないので、録音して iPad の中で文字にする（js/whisper.js）
    const W = window.TTWhisper && TTWhisper.standalone && navigator.mediaDevices && window.MediaRecorder ? TTWhisper : null;
    const R = W ? "whisper" : (window.SpeechRecognition || window.webkitSpeechRecognition);
    show(head + `<div class="qbox"><div class="qword">${esc(w.en)}</div><div class="hint">${mn(w)}</div>
      <div class="row" style="justify-content:center;margin:14px 0"><button class="iconbtn" id="sp" style="width:64px;height:64px;font-size:28px">🔈</button>
      <button class="speak" id="mic">🎤</button></div>
      <div class="hint" id="st">${R ? T("🔈でお手本を聞いて、🎤をおして言ってみよう", "按🔈听示范，再按🎤说一说") : T("この端末では音声認識が使えません。声に出して言ってから「言えた」をおそう。", "这台设备不能语音识别。请大声说出来，再按「说好了」。")}</div>
      <div class="row" style="justify-content:center;margin-top:10px">${R ? "" : `<button class="btn small green" style="width:auto;padding:11px 22px" id="said">${T("言えた", "说好了")}</button>`}<button class="btn small gray" style="width:auto;padding:11px 22px" id="skip">${T("スキップ", "跳过")}</button></div>
      <div class="feedback" id="fb"></div></div>`);
    $("sp").onclick = () => say(w.en, .8); setTimeout(() => say(w.en, .8), 300);
    let lock = false;
    $("skip").onclick = () => { if (!lock) { lock = true; done(null); } };
    if ($("said")) $("said").onclick = () => { if (!lock) { lock = true; answer(w, true, "S"); SND.ok(); done(true); } };
    if (!R) { $("mic").disabled = true; $("mic").style.opacity = .4; return; }
    // 聞こえた英語が、その単語か
    const heardOK = list => {
      const alts = list.map(a => norm(a.replace(/[.,!?]/g, "")));
      const target = norm(w.en.replace(/[.,!?]/g, "").replace(/~|〜|～|\.\.\./g, "")).trim();
      return {alts, ok: alts.some(a => a === target || a.includes(target) || (target.length > 3 && target.includes(a) && a.length >= target.length - 2))};
    };
    if (W) {
      let recOn = false, busy = false, starting = false, gone = false, auto = null;
      const micEl = $("mic");
      const live = () => !gone && !lock && micEl.isConnected;   // この問題の画面がまだ出ているか
      const quit = () => { gone = true; clearTimeout(auto); recOn = false; W.cancel(); };
      const setSt = t => { const el = $("st"); if (el && micEl.isConnected) el.textContent = t; };
      const prep = () => { if (W.ready()) return Promise.resolve(); setSt(L("音声認識を準備中…（初回だけ時間がかかります）", "正在准备语音识别…（只有第一次需要时间）"));
        return W.load(p => { if (!recOn) setSt(L("音声認識を準備中… " + p + "%（初回だけ。このまま待ってね）", "正在准备语音识别… " + p + "%（只有第一次。请稍等）")); })
          .then(() => { if (!recOn && !lock) setSt(L("準備ができました。🎤をおして言ってみよう", "准备好了。按🎤说一说")); }); };
      const prepFail = () => setSt(L("音声認識の準備ができませんでした。インターネットにつながっているか確かめて、もう一度🎤をおしてね（スキップしてもOK）。", "语音识别没有准备好。请确认网络后，再按一次🎤（也可以跳过）。"));
      prep().catch(prepFail);
      micEl.onclick = async () => {
        if (lock || busy || starting || gone) return;
        if (!W.ready()) { busy = true; try { await prep(); } catch (e) { prepFail(); } busy = false; return; }
        if (!recOn) {
          starting = true;
          try { await W.start(live); } catch (e) { starting = false; if (!live()) return; setSt(L("マイクが使えません。iPadの「設定」→「Safari」→「マイク」を「許可」にしてね（スキップしてもOK）。", "不能使用麦克风。请在iPad的「设置」→「Safari」→「麦克风」选「允许」（也可以跳过）。")); return; }
          starting = false;
          if (!live()) { W.cancel(); return; }   // 許可を待つあいだに、スキップや画面の移動があった
          recOn = true; micEl.style.transform = "scale(1.15)"; micEl.style.background = "#e04f4f";
          setSt(L("● 録音中… 言い終わったら、もう一度🎤をおしてね", "● 正在录音… 说完后再按一次🎤"));
          auto = setTimeout(() => { if (!live()) return quit(); if (recOn) micEl.onclick(); }, 5000);   // 5秒で自動で止める
          return;
        }
        clearTimeout(auto); recOn = false; busy = true; micEl.style.transform = ""; micEl.style.background = "";
        setSt(L("文字にしています…", "正在转成文字…"));
        let txt = ""; try { txt = await W.stopAndRead(); } catch (e) { busy = false; setSt(L("うまく聞きとれませんでした。もう一度🎤をおすか、スキップしよう。", "没听清楚。请再按一次🎤，或者跳过。")); return; }
        busy = false; if (!live()) return;
        const r = heardOK([txt]);
        setSt(L("聞こえた言葉：", "听到的话：") + (r.alts[0] || ""));
        if (r.ok) { lock = true; judge(w, true, "S", done, $("fb")); }
        else { $("fb").className = "feedback ng"; $("fb").textContent = L("もう一度！（スキップしてもOK）", "再来一次！（也可以跳过）"); }
      };
      $("skip").addEventListener("click", quit, true);   // スキップしたら、録音中でも許可待ちでもマイクを止める
      // 別の画面に移ったら（もどる・中断など）、マイクを止める
      const watch = new MutationObserver(() => { if (!micEl.isConnected) { watch.disconnect(); if (recOn || starting) quit(); else gone = true; } });
      watch.observe(document.body, {childList: true, subtree: true});
      return;
    }
    $("mic").onclick = () => {
      if (lock) return;
      const rec = new R(); rec.lang = "en-US"; rec.maxAlternatives = 5; rec.interimResults = false;
      $("st").textContent = L("聞いています…", "正在听…"); $("mic").style.transform = "scale(1.15)";
      rec.onresult = e => {
        const {alts, ok} = heardOK([...e.results[0]].map(a => a.transcript));
        $("st").textContent = L("聞こえた言葉：", "听到的话：") + (alts[0] || "");
        if (ok) { lock = true; judge(w, true, "S", done, $("fb")); }
        else { $("fb").className = "feedback ng"; $("fb").textContent = L("もう一度！（スキップしてもOK）", "再来一次！（也可以跳过）"); }
      };
      rec.onerror = () => { $("st").textContent = L("うまく聞きとれませんでした。もう一度🎤をおすか、スキップしよう。", "没听清楚。请再按一次🎤，或者跳过。"); };
      rec.onend = () => { $("mic").style.transform = ""; };
      try { rec.start(); } catch (e) {}
    };
  }
  const Q = {
    listen: (w, h, d) => choiceQ(w, h, d, "L", false),
    read: (w, h, d) => choiceQ(w, h, d, "R", true),
    listenType: (w, h, d) => typeQ(w, h, d, true),
    type: (w, h, d) => typeQ(w, h, d, false),
    tiles: tilesQ, speak: speakQ
  };

  return {menu, basicMenu, recommend, startRecommend, testFocus, startTest, answer, finishSession, distractors, isRight, setName, setWords, modes};   // modes：「あなたの課題をこれで克服！！」から開く（12/22）
})();
