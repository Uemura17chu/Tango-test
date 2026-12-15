/* 夜明けまで、あと5枚 × 単語トラベル のつなぎ
   ・「交換」を決めたときだけ、単語トラベルのコインを1回だけ使う（値段は config.js の GAME_COST）。
   ・ゲームの進み具合（切符の回数・アルバム）は、この端末の localStorage "tt_aurora_v1" に保存する。
     単語トラベルの記録・報告QRには入らない。 */
(function () {
  var KEY = "tt_aurora_v1";
  var cost = function () { return (window.TT && TT.C && TT.C.GAME_COST) || 120; };
  var model = null;
  var getModel = function () { return model ? Promise.resolve(model) : import("./model.mjs").then(function (m) { model = m; return m; }); };
  var load = function (m) {
    try { var x = JSON.parse(localStorage.getItem(KEY)); if (x && x.version === 1) return x; } catch (e) {}
    return m.fresh();
  };
  var keep = function (s) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) { throw new Error("保存できませんでした。もう一度お試しください。"); } };
  var out = function (s) { var o = JSON.parse(JSON.stringify(s)); o.cost = cost(); return o; };
  var busy = false;
  window.AuroraRewardStore = {
    status: function () { return getModel().then(function (m) { return out(load(m)); }); },
    action: function (_id, a) {
      return getModel().then(function (m) {
        if (busy) return out(load(m));
        busy = true;
        try {
          var s = load(m);
          if (a.type === "redeem" && !s.unlocked) {
            if (!window.TT || !TT.get || !TT.get()) throw new Error("先に単語トラベルで出席番号を登録してね。");
            if (!TT.spend(cost(), "ゲーム：夜明けまで、あと5枚")) throw new Error((function(){try{return !!(window.TTLock&&TTLock.justBlocked&&TTLock.justBlocked());}catch(e){return false;}})() ? "平日の昼間（8時30分〜15時40分）は、コインの交換はできません。" : "コインが足りません（" + cost() + "コイン必要）。練習でコインをためよう。");
          }
          var n = m.apply(s, a);
          keep(n);
          return out(n);
        } finally { busy = false; }
      });
    }
  };
})();
