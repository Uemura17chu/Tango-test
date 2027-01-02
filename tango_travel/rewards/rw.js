/* =========================================================
   ごほうび作品のポイント・回数の管理（街に明かりをつける／なくしもの博物館／87階の展望室）
   ・単語トラベル本体の中では TT（js/core.js）のポイントを使う。
   ・試作ページ（TT がないとき）は、この端末だけの「試作用ポイント」を使う。
   ・遊べる回数と、本・展望室を持っているかは、別の保存場所（PLAY_KEY）に入れる。
     報告QRには入らない。
   ========================================================= */
(function () {
  var C = (window.TT && TT.C) || {};
  var COST = C.REWARD_COSTS || {};
  // 作品の一覧（値段は config.js の REWARD_COSTS があればそちらを使う）
  var ITEMS = {
    town:   {title: "街に明かりをつける", kind: "plays", cost: COST.town || 120, n: 10},
    yorimichi: {title: "より道の旅", kind: "plays", cost: COST.yorimichi || 120, n: 10},
    gakki:  {title: "にじいろ木琴",       kind: "own",   cost: COST.gakki || 100},
    film01: {title: "The Lost Umbrella", kind: "own", cost: COST.film || 200},
    film02: {title: "My Robot Friend", kind: "own", cost: COST.film || 200},
    film03: {title: "The Night Train to the Stars", kind: "own", cost: COST.film || 200},
    mini_clock: {title: "時計あわせ", kind: "plays", cost: COST.mini_clock || 50, n: 10},
    mini_bingo: {title: "単語ビンゴ", kind: "plays", cost: COST.mini_bingo || 50, n: 10},
    mini_puzzle: {title: "英語パズル", kind: "plays", cost: COST.mini_puzzle || 50, n: 10},
    mini_weather: {title: "天気予報キャスター", kind: "plays", cost: COST.mini_weather || 50, n: 10},
    mini_ten: {title: "10秒ダッシュ", kind: "plays", cost: COST.mini_ten || 50, n: 10},
    restaurant: {title: "レストランしりとり", kind: "plays", cost: COST.restaurant || 30, n: 10},   // 12/25 上村先生：30コインで10回
    museum: {title: "なくしもの博物館",   kind: "own",   cost: COST.museum || 200},
    f87:    {title: "87階の展望室",       kind: "own",   cost: COST.f87 || 500}
  };
  // 12/25 上村先生：「すべてのゲーム、全部10回」（恐竜だけは何回でも）。値段は今のまま。
  // 単語トラベルの中のゲーム7つとソーラーダッシュも、1回の交換（120コイン）で10回にする
  [["bi_mole", "もぐらたたき"], ["bi_meteor", "隕石シューティング"], ["bi_rocket", "ロケット宇宙旅行"], ["bi_hanabi", "花火タップ"], ["bi_race", "連打レース"], ["bi_block", "ジェリーブロック"], ["bi_cities", "都市の神経衰弱"], ["solar", "ソーラーダッシュ"]]
    .forEach(function (g) { ITEMS[g[0]] = {title: g[1], kind: "plays", cost: C.GAME_COST || 120, n: 10}; });
  // ミュージックルームの曲（song01〜song18）。曲名は rewards/music/songs.js
  for (var si = 1; si <= 18; si++) ITEMS["song" + (si < 10 ? "0" : "") + si] = {title: si === 18 ? "窓をひらく朝" : "曲" + si, kind: "own", cost: COST.song || 100};
  ITEMS.song19 = {title: "ほどける夜", kind: "own", cost: COST.song || 100};
  ITEMS.song20 = {title: "きっと負けない（関西弁編）", kind: "own", cost: COST.song || 100};
  ITEMS.song21 = {title: "ONE TEAM! コートのビート", kind: "own", cost: COST.song || 100};
  ITEMS.song22 = {title: "空の色、覚えてる？", kind: "own", cost: 100};
  ITEMS.song23 = {title: "あの朝の、おはよう", kind: "own", cost: 100};
  ITEMS.song24 = {title: "朝がほどけていく", kind: "own", cost: 100};   // 12/23
  ITEMS.song25 = {title: "昨日より一歩、私らしく", kind: "own", cost: 100};   // 12/26
  ITEMS.song26 = {title: "ほどけた糸", kind: "own", cost: 100};   // 12/26
  ITEMS.song27 = {title: "未来への回路 — Beyond the Circuit", kind: "own", cost: 100};   // 12/31
  ITEMS.song28 = {title: "新しい朝へ — A New Beginning", kind: "own", cost: 100};   // 1/1
  ITEMS.song30 = {title: "僕の帰る街", kind: "own", cost: 100};   // 1/2
  var PROTO = !window.TT;   // 単語トラベル本体の外（試作ページ）だけ、試作用ポイントを使う
  var PLAY_KEY = PROTO ? "proto_rw_v1" : "tt_rewards_v1";
  var RUN_MS = 3 * 60 * 1000;   // 1回のゲームとみなす時間

  function load() {
    try { var x = JSON.parse(localStorage.getItem(PLAY_KEY)); if (x && x.v === 1) return x; } catch (e) {}
    return {v: 1, points: 1000, own: {}, plays: {}, active: {}};
  }
  function keep(x) { try { localStorage.setItem(PLAY_KEY, JSON.stringify(x)); return true; } catch (e) { return false; } }

  function tester() { return !PROTO && TT.isTester && TT.isTester(); }
  function points() { return PROTO ? load().points : ((TT.get() || {}).points || 0); }
  function pay(n, why) {
    if (tester()) return true;
    if (PROTO) { var x = load(); if (x.points < n) return false; x.points -= n; keep(x); return true; }
    return TT.spend(n, why);
  }

  // 引いたコインを、通帳の行ごと元にもどす（保存に失敗したとき用。新しい行は足さない）
  function unpay(n, why) {
    try { var s = TT.get(); if (!s) return; s.points += n; if (s.book && s.book[0] && s.book[0].t === why && s.book[0].n === -n) s.book.shift(); } catch (e) {}
  }
  // ディスク（localStorage）の通帳に、同じ行（理由・金額・引いたあとの残高）がいくつあるか。メモリではなく、保存されている中身を数える
  function countOnDisk(sig) {
    try {
      var d = JSON.parse(localStorage.getItem(TT.KEY || "tangoTravel_v1")), n = 0;
      if (!d || !Array.isArray(d.book)) return -1;
      d.book.forEach(function (b) { if (b && b.t === sig.t && b.n === sig.n && b.b === sig.b) n++; });
      return n;
    } catch (e) { return -1; }
  }
  // 交換のとちゅうで止まったもの（pending）を片づける。残高ではなく、ディスクの通帳にその行がふえているかで決める
  function recover() {
    if (PROTO) return;
    try {
      var x = load(), p = x.pending; if (!p) return;
      var it = ITEMS[p.id], c = p.sig ? countOnDisk(p.sig) : -1;
      if (c < 0) return;   // 読めないときは、さわらない（印を残す）
      if (it && c > p.dup) {   // コインは引かれている → 回数（持ち物）を入れて完了
        if (it.kind === "own") { if (!x.own[p.id]) x.own[p.id] = Date.now(); } else if ((x.plays[p.id] || 0) <= 0) x.plays[p.id] = it.n;
      }
      delete x.pending; keep(x);
    } catch (e) {}
  }

  var RW = {
    PROTO: PROTO, ITEMS: ITEMS,
    points: points,
    // コインを直接使う（恐竜のおせわなど、回数ではなく1回ごとに払うもの）。足りなければ false
    pay: function (n, why) { return pay(n, why); },
    registered: function () { return PROTO || !!(TT.get() && TT.get().entryYear); },
    isTester: tester,
    owns: function (id) { return tester() || !!load().own[id]; },
    plays: function (id) { return load().plays[id] || 0; },
    // 買う。plays は残り0回のときだけ買える（決まった回数にもどる。12/25から10回）。own は1回だけ
    buy: function (id) {
      var it = ITEMS[id]; if (!it) return {ok: false, msg: "見つかりません"};
      var x = load();
      if (it.kind === "own" && (x.own[id] || tester())) return {ok: true, already: true};
      if (it.kind === "plays" && (x.plays[id] || 0) > 0) return {ok: false, msg: "まだ " + x.plays[id] + " 回のこっています。使い切ってから、もう一度コインで交換してね。"};
      // 12/25：コインと回数（または持ち物）がずれないようにする（core.js は変えない）。
      //  0) 前の交換の「とちゅうの印」（pending）が残っていたら、先に片づける。片づかなければ、新しい交換はしない（印を上書きしない）
      //  1) 印を保存する。印には、この交換でできる通帳の行（理由・金額・引いたあとの残高）と、同じ行が今いくつあるか（dup）を書く
      //  2) TT.spend でコインを引く。保存できたかは、ディスク（localStorage）を読み直して、その行が1つふえたかで確かめる
      //  3) 回数（持ち物）を入れて、印を消して保存する
      //  4) 3) が失敗したら、コインをもどして保存。もどしがディスクに入ったと確かめられたときだけ、印を消す
      //  印が残ったときは、次に開いたとき recover() が、ディスクの通帳にその行があるかを見て、あれば回数を入れて完了、なければ印だけ消す
      var why = (it.kind === "plays" ? "ゲーム：" : /^song/.test(id) ? "音楽：" : "本：") + it.title;
      var NOSAVE = {ok: false, msg: "この端末に保存できないので、交換できませんでした。コインはへっていません。"};
      var AGAIN = {ok: false, msg: "保存がうまくいきませんでした。このページを開き直してから、もう一度ためしてください。"};
      var real = !PROTO && !tester();
      if (real) {
        if (x.pending) { recover(); x = load(); if (x.pending) return AGAIN; if (it.kind === "plays" && (x.plays[id] || 0) > 0) return {ok: true, recovered: true}; if (it.kind === "own" && x.own[id]) return {ok: true, already: true}; }
        var sig = {t: why, n: -it.cost, b: points() - it.cost};
        var dup = countOnDisk(sig); if (dup < 0) return NOSAVE;
        x.pending = {id: id, cost: it.cost, sig: sig, dup: dup, at: Date.now()};
      }
      if (!keep(x)) return NOSAVE;
      if (!pay(it.cost, why)) { if (real) { x = load(); delete x.pending; keep(x); } return (function(){try{return !!(window.TTLock&&TTLock.justBlocked&&TTLock.justBlocked());}catch(e){return false;}})() ? {ok: false, locked: true, msg: ""} : {ok: false, msg: "ポイントが足りません（" + it.cost + "ポイント必要）"}; }
      if (real && countOnDisk(x.pending.sig) < 0) return AGAIN;   // ディスクが読めない → 何も決めない（印を残す）
      if (real && countOnDisk(x.pending.sig) <= x.pending.dup) {   // コインの保存ができていない（ディスクは引く前のまま）→ メモリも元にもどして、印を消す
        unpay(it.cost, why); x = load(); delete x.pending; keep(x); return NOSAVE;
      }
      var pend = x.pending;
      x = load();   // pay で書きかわった試作ポイントを読み直す
      if (it.kind === "own") x.own[id] = Date.now(); else x.plays[id] = it.n;
      delete x.pending;
      if (!keep(x)) {
        if (PROTO) { var y = load(); y.points += it.cost; keep(y); return NOSAVE; }
        if (real) {
          unpay(it.cost, why); TT.save();
          var afterRefund = countOnDisk(pend.sig);
          if (afterRefund < 0) return AGAIN;   // 読み込みエラー時は印を残して再確認
          if (afterRefund > pend.dup) { TT.spend(it.cost, why); return AGAIN; }   // もどしが保存できない → メモリを「引いたまま」にそろえ、印は残す（次に開いたとき recover が回数を入れる）
          x = load(); delete x.pending; keep(x);   // もどしがディスクに入った → 印を消す（消せなくても、recover が「行なし」と見て消す）
        }
        return NOSAVE;
      }
      return {ok: true};
    },
    // ゲームを実際に始めたときだけ1回へらす。
    // 遊んでいる途中で再読み込み・とじてしまったときは、始めてから3分以内なら同じ回としてへらさない
    start: function (id) {
      var x = load(); var a = x.active[id];
      if (a && Date.now() - a < RUN_MS) return {ok: true, resumed: true, left: x.plays[id] || 0};
      if (!tester()) {
        if ((x.plays[id] || 0) <= 0) return {ok: false, left: 0};
        x.plays[id]--;
      }
      x.active[id] = Date.now();
      if (!keep(x)) return {ok: false, left: load().plays[id] || 0, nosave: true};   // 12/25：保存できないときは始めない（回数はへらない）
      return {ok: true, left: x.plays[id] || 0};
    },
    activeRun: function (id) { var a = load().active[id]; return !!(a && Date.now() - a < RUN_MS); },
    finish: function (id) { var x = load(); delete x.active[id]; keep(x); },
    // 試作用：ポイントと記録をはじめにもどす
    protoReset: function () { if (PROTO) { try { localStorage.removeItem(PLAY_KEY); } catch (e) {} } },
    protoAdd: function (n) { if (PROTO) { var x = load(); x.points += n; keep(x); } }
  };
  recover();
  window.RW = RW;
})();
