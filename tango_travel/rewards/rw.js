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
    town:   {title: "街に明かりをつける", kind: "plays", cost: COST.town || 120, n: 5},
    yorimichi: {title: "より道の旅", kind: "plays", cost: COST.yorimichi || 120, n: 5},
    gakki:  {title: "にじいろ木琴",       kind: "own",   cost: COST.gakki || 100},
    film01: {title: "The Lost Umbrella", kind: "own", cost: COST.film || 200},
    film02: {title: "My Robot Friend", kind: "own", cost: COST.film || 200},
    film03: {title: "The Night Train to the Stars", kind: "own", cost: COST.film || 200},
    mini_clock: {title: "時計あわせ", kind: "plays", cost: COST.mini_clock || 50, n: 5},
    mini_bingo: {title: "単語ビンゴ", kind: "plays", cost: COST.mini_bingo || 50, n: 5},
    mini_puzzle: {title: "英語パズル", kind: "plays", cost: COST.mini_puzzle || 50, n: 5},
    mini_weather: {title: "天気予報キャスター", kind: "plays", cost: COST.mini_weather || 50, n: 5},
    mini_ten: {title: "10秒ダッシュ", kind: "plays", cost: COST.mini_ten || 50, n: 5},
    museum: {title: "なくしもの博物館",   kind: "own",   cost: COST.museum || 200},
    f87:    {title: "87階の展望室",       kind: "own",   cost: COST.f87 || 500}
  };
  // ミュージックルームの曲（song01〜song18）。曲名は rewards/music/songs.js
  for (var si = 1; si <= 18; si++) ITEMS["song" + (si < 10 ? "0" : "") + si] = {title: si === 18 ? "窓をひらく朝" : "曲" + si, kind: "own", cost: COST.song || 100};
  ITEMS.song19 = {title: "ほどける夜", kind: "own", cost: COST.song || 100};
  ITEMS.song20 = {title: "きっと負けない（関西弁編）", kind: "own", cost: COST.song || 100};
  ITEMS.song21 = {title: "ONE TEAM! コートのビート", kind: "own", cost: COST.song || 100};
  ITEMS.song22 = {title: "空の色、覚えてる？", kind: "own", cost: 100};
  ITEMS.song23 = {title: "あの朝の、おはよう", kind: "own", cost: 100};
  ITEMS.song24 = {title: "朝がほどけていく", kind: "own", cost: 100};   // 12/23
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

  var RW = {
    PROTO: PROTO, ITEMS: ITEMS,
    points: points,
    // コインを直接使う（恐竜のおせわなど、回数ではなく1回ごとに払うもの）。足りなければ false
    pay: function (n, why) { return pay(n, why); },
    registered: function () { return PROTO || !!(TT.get() && TT.get().entryYear); },
    isTester: tester,
    owns: function (id) { return tester() || !!load().own[id]; },
    plays: function (id) { return load().plays[id] || 0; },
    // 買う。plays は残り0回のときだけ買える（5回にもどる）。own は1回だけ
    buy: function (id) {
      var it = ITEMS[id]; if (!it) return {ok: false, msg: "見つかりません"};
      var x = load();
      if (it.kind === "own" && (x.own[id] || tester())) return {ok: true, already: true};
      if (it.kind === "plays" && (x.plays[id] || 0) > 0) return {ok: false, msg: "まだ " + x.plays[id] + " 回のこっています。使い切ってから、もう一度コインで交換してね。"};
      if (!pay(it.cost, (it.kind === "plays" ? "ゲーム：" : /^song/.test(id) ? "音楽：" : "本：") + it.title)) return (function(){try{return !!(window.TTLock&&TTLock.justBlocked&&TTLock.justBlocked());}catch(e){return false;}})() ? {ok: false, locked: true, msg: ""} : {ok: false, msg: "ポイントが足りません（" + it.cost + "ポイント必要）"};   // 昼間に止めたときは「足りません」を返さない
      x = load();   // pay で書きかわった試作ポイントを読み直す
      if (it.kind === "own") x.own[id] = Date.now(); else x.plays[id] = it.n;
      keep(x); return {ok: true};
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
      x.active[id] = Date.now(); keep(x);
      return {ok: true, left: x.plays[id] || 0};
    },
    activeRun: function (id) { var a = load().active[id]; return !!(a && Date.now() - a < RUN_MS); },
    finish: function (id) { var x = load(); delete x.active[id]; keep(x); },
    // 試作用：ポイントと記録をはじめにもどす
    protoReset: function () { if (PROTO) { try { localStorage.removeItem(PLAY_KEY); } catch (e) {} } },
    protoAdd: function (n) { if (PROTO) { var x = load(); x.points += n; keep(x); } }
  };
  window.RW = RW;
})();
