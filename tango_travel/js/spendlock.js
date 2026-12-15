/* =========================================================
   コインの交換とBGMを止める時間（2026-12-12 上村先生の決定）
   平日（月〜金）の 8:30〜15:40 は、コインを使う交換（TT.spend）をしない。BGMも流さない（すべてのBGM）。
   ・祝日はできる（祝日は holidays-jp の一覧を1日1回読みに行く。読めないときは下の一覧）
   ・冬休み 12/24〜1/10・春休み 3/24〜4/8・夏休み 7/20〜8/25 は一日中できる
   ・先生用の番号（テスト番号）はいつでもできる
   ・買ってあるもの（ゲームの残り回数・本・曲）を使うのは止めない
   core.js・config.js は変えない。core.js のあとに読みこむと、TT.spend を包む。
   ========================================================= */
(function () {
  if (window.TTLock) return;
  var LOCK_FROM = 8 * 60 + 30, LOCK_TO = 15 * 60 + 40;
  var OPEN_PERIODS = [["12-24", "01-10"], ["03-24", "04-08"], ["07-20", "08-25"]];   // 毎年この期間（月-日）は一日中できる（冬・春・夏休み）
  var HOLI_FALLBACK = ["2026-01-01","2026-01-12","2026-02-11","2026-02-23","2026-03-20","2026-04-29","2026-05-03","2026-05-04","2026-05-05","2026-05-06","2026-07-20","2026-08-11","2026-09-21","2026-09-22","2026-09-23","2026-10-12","2026-11-03","2026-11-23",
    "2027-01-01","2027-01-11","2027-02-11","2027-02-23","2027-03-21","2027-03-22","2027-04-29","2027-05-03","2027-05-04","2027-05-05","2027-07-19","2027-08-11","2027-09-20","2027-09-23","2027-10-11","2027-11-03","2027-11-23"];
  var HOLI_KEY = "tt_holidays_v1";
  var MSG = "平日の昼間（8時30分〜15時40分）は、コインの交換とゲームはできません。放課後や土日・祝日に使ってね。（本や音楽など交換ずみのものは、いつでも使えます）";
  function pad(n) { return (n < 10 ? "0" : "") + n; }
  function holidays() {
    var set = {}; HOLI_FALLBACK.forEach(function (d) { set[d] = 1; });
    try { var c = JSON.parse(localStorage.getItem(HOLI_KEY)); if (c && c.days) Object.keys(c.days).forEach(function (d) { set[d] = 1; }); } catch (e) {}
    return set;
  }
  try {
    var c = JSON.parse(localStorage.getItem(HOLI_KEY) || "null"), today = new Date().toDateString();
    if (!(c && c.at === today) && window.fetch) {
      fetch("https://holidays-jp.github.io/api/v1/date.json", {cache: "no-store"}).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) {
        if (j && typeof j === "object" && Object.keys(j).length > 5) { try { localStorage.setItem(HOLI_KEY, JSON.stringify({at: today, days: j})); } catch (e) {} }
      }).catch(function () {});
    }
  } catch (e) {}
  function isTester() { try { return !!(window.TT && TT.isTester && TT.isTester()); } catch (e) { return false; } }
  function locked(d) {
    d = d || new Date();
    if (isTester()) return false;
    d = new Date(d.getTime() + 9 * 3600 * 1000);   // 端末のタイムゾーンによらず日本時間（JST）で判定（getUTC* で読む）
    var wd = d.getUTCDay(); if (wd === 0 || wd === 6) return false;
    var md = pad(d.getUTCMonth() + 1) + "-" + pad(d.getUTCDate());
    for (var i = 0; i < OPEN_PERIODS.length; i++) {
      var a = OPEN_PERIODS[i][0], b = OPEN_PERIODS[i][1];
      if (a <= b ? (md >= a && md <= b) : (md >= a || md <= b)) return false;
    }
    if (holidays()[d.getUTCFullYear() + "-" + md]) return false;
    var m = d.getUTCHours() * 60 + d.getUTCMinutes();
    return m >= LOCK_FROM && m < LOCK_TO;
  }
  var MSG_MUSIC = "平日の昼間（8時30分〜15時40分）は、音楽は流せません。放課後や土日・祝日に聞いてね。";
  var MSG_BGM = "平日の昼間（8時30分〜15時40分）は、BGMは流せません。放課後や土日・祝日に流せます。";
  function pon() {
    try {
      var A = window.AudioContext || window.webkitAudioContext; if (!A) return;
      var ac = pon.ac || (pon.ac = new A()); if (ac.state === "suspended") ac.resume();
      var t = ac.currentTime, o = ac.createOscillator(), g = ac.createGain();
      o.type = "sine"; o.frequency.setValueAtTime(880, t); o.frequency.exponentialRampToValueAtTime(660, t + 0.18);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.25, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.35);
      o.connect(g); g.connect(ac.destination); o.start(t); o.stop(t + 0.4);
    } catch (e) {}
  }
  // ポンと鳴って、お知らせの窓を出す。窓のどこかをタップすると消える
  function show(text) {
    try {
      var old = document.getElementById("ttLockToast"); if (old) old.remove();
      var bg = document.createElement("div"); bg.id = "ttLockToast"; bg.setAttribute("role", "alertdialog");
      bg.style.cssText = "position:fixed;inset:0;z-index:2147483646;background:rgba(0,0,0,.35);display:flex;align-items:center;justify-content:center;padding:20px";
      bg.innerHTML = '<div style="max-width:460px;width:100%;background:#fff;border-radius:18px;padding:22px 20px 16px;text-align:center;box-shadow:0 12px 40px rgba(0,0,0,.3);font-family:inherit;color:#333">' +
        '<div style="font-size:34px;line-height:1">ℹ️</div><div style="font-weight:800;font-size:17px;line-height:1.7;margin:10px 0 16px"></div>' +
        '<button type="button" style="min-width:120px;padding:10px 22px;border:0;border-radius:999px;background:#2f80d6;color:#fff;font-weight:800;font-size:16px">OK</button></div>';
      bg.querySelector("div div:nth-child(2)").textContent = typeof text === "string" ? text : MSG;
      bg.onclick = function () { bg.remove(); };
      document.body.appendChild(bg); pon();
    } catch (e) {}
  }

  // 直近の交換操作が時間制限で止まったかを返す。前の操作の判定は引き継がない。
  var lastSpendBlocked = false;
  function justBlocked() { return lastSpendBlocked; }
  if (window.TT && TT.spend) {
    var spend = TT.spend;
    TT.spend = function () {
      lastSpendBlocked = locked();
      if (lastSpendBlocked) { show(); return false; }   // 交換しない（コインは減らない）
      return spend.apply(this, arguments);
    };
  }
  // BGM：止める時間は流さない。流れている途中で止める時間になったら止める（1分ごとに見る）
  var quietFns = [];
  function onQuiet(fn) { quietFns.push(fn); }
  function bgm(el) { onQuiet(function () { try { el.pause(); } catch (e) {} }); return el; }
  setInterval(function () { if (locked()) quietFns.forEach(function (f) { try { f(); } catch (e) {} }); }, 60 * 1000);
  // ゲーム・本などのページ：止める時間は画面をふさぐ（script に data-guard を付けたページだけ）。開いている間に時間になってもふさぐ
  var me = document.currentScript, guard = !!(me && me.hasAttribute("data-guard"));
  var home = me ? me.src.replace(/js\/spendlock\.js.*$/, "index.html") : "../../index.html";
  var GUARD_MSG = "平日の昼間（8時30分〜15時40分）は、ゲームはできません。放課後や土日・祝日に楽しんでね。";
  function block() {
    if (document.getElementById("ttLockBlock") || !document.body) return;
    try { document.querySelectorAll("audio,video").forEach(function (m) { m.pause(); }); } catch (e) {}
    try { quietFns.forEach(function (f) { try { f(); } catch (e) {} }); } catch (e) {}
    var d = document.createElement("div"); d.id = "ttLockBlock"; d.setAttribute("role", "dialog");
    d.style.cssText = "position:fixed;inset:0;z-index:2147483646;background:#FBF7EF;display:flex;align-items:center;justify-content:center;padding:24px;font-family:'Hiragino Maru Gothic ProN','Hiragino Sans','Meiryo',sans-serif;color:#2E3440";
    d.innerHTML = '<div style="max-width:440px;text-align:center;line-height:1.8"><div style="font-size:22px;font-weight:700;margin-bottom:8px">⏰ 今は使えない時間です</div>' +
      '<div style="font-size:16px;margin-bottom:18px">' + GUARD_MSG + '</div>' +
      '<a href="' + home + '" style="display:inline-block;background:#3B5B7A;color:#fff;text-decoration:none;border-radius:999px;padding:12px 24px;font-size:16px">単語トラベルへもどる</a></div>';
    document.body.appendChild(d); document.body.style.overflow = "hidden";
  }
  if (guard) {
    var chk = function () { if (locked()) block(); };
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", chk); else chk();
    onQuiet(block);
    document.addEventListener("visibilitychange", function () { if (!document.hidden) chk(); });
  }
  window.TTLock = { justBlocked: justBlocked, guardMessage: GUARD_MSG, block: block, bgmMessage: MSG_BGM, musicMessage: MSG_MUSIC, locked: locked, quiet: locked, message: MSG, show: show, onQuiet: onQuiet, bgm: bgm };
})();
