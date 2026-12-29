/* レオと話そう（会話してくれる相手）　先生用の試し
   ・1899 だけ。無料。単語トラベルの記録（TT）は、番号を読むだけ。1文字も書かない。
   ・AI・通信・マイクなし。台本（script.js）の中から返事をえらぶだけ。
   ・自分で打った文は、その場で話題を見るだけ。どこにも送らない・残さない（変数もすぐ空にする）。
   ・おぼえるのは、ボタンでえらんだ「好きな教科」と、来た回数・日づけ・話したテーマだけ（この端末の中）。 */
(function () {
  "use strict";
  var allowed = function () { try { return String(TT.curNum()) === "1899" && TT.isTester(); } catch (e) { return false; } };
  if (!allowed()) return;
  var $ = function (id) { return document.getElementById(id); };
  var esc = function (s) { return String(s).replace(/[&<>"']/g, function (c) { return {"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"}[c]; }); };
  var LINES = window.KW_LINES, THEMES = window.KW_THEMES, AUDIO = window.KW_AUDIO, WHO = "b";   // b＝男の子（レオ）。女の子は、声と絵が届いてから
  var KEY = "tt_kaiwa_teacher_preview_1899_v1";
  var app = $("app");

  /* ---------- おぼえておくこと（端末の中だけ） ---------- */
  function load() { try { var x = JSON.parse(localStorage.getItem(KEY)); if (x && x.v === 1) return x; } catch (e) {} return {v: 1, n: 0, last: "", keep: {}, done: []}; }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(M)); } catch (e) {} }
  var M = load();
  var ymd = function (d) { return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2); };

  /* ---------- 絵と声 ---------- */
  var IMG = {rest: "01", blink: "02", m1: "03", m2: "04", m3: "05", listen: "06", think: "07", smile: "08"};
  var imgSrc = function (k) { return "img/boy_" + IMG[k] + ".webp"; };
  Object.keys(IMG).forEach(function (k) { var i = new Image(); i.src = imgSrc(k); });   // 先に読みこんでおく（口の動きが、ちらつかないように）
  var face = "rest", timer = null, blinkT = null, audio = null, seq = 0;
  function setFace(k) { face = k; var el = $("who"); if (el && el.getAttribute("data-k") !== k) { el.src = imgSrc(k); el.setAttribute("data-k", k); } }
  function stopTalk() { seq++; if (timer) { clearInterval(timer); timer = null; } if (audio) { try { audio.pause(); } catch (e) {} audio = null; } }
  function startBlink() { if (blinkT) clearInterval(blinkT); blinkT = setInterval(function () { if (face === "rest") { setFace("blink"); setTimeout(function () { if (face === "blink") setFace("rest"); }, 140); } }, 3400); }
  var AFTER = {"笑顔": "smile", "うれしい": "smile", "考える": "think"};
  // 口を動かす。声があれば、声のない時間（s）は口を閉じる。声がなければ、文の長さに合わせて動かす
  function speak(id, done, shown) {
    stopTalk(); var my = seq, L = LINES[id]; if (!L) { if (done) done(); return; }
    var text = L[WHO] || L.b, meta = (AUDIO[WHO] || {})[id], t0 = Date.now(), dur = meta ? meta.d : Math.min(7, 0.6 + text.replace(/[、。！？　\s]/g, "").length * 0.11);
    $("bubble").textContent = shown || text; var nv = $("novoice"); nv.textContent = "（この言葉の声は、まだ入っていません）"; nv.hidden = !!meta;
    var mute = function () { audio = null; if (my === seq && $("novoice")) { $("novoice").textContent = "（声を出せませんでした。字で読んでね）"; $("novoice").hidden = false; } };
    var ended = false, fin = function () { if (my !== seq || ended) return; ended = true; if (timer) { clearInterval(timer); timer = null; } setFace(AFTER[L.f] || "rest"); if (done) done(); };
    var mouths = ["m1", "m2", "m1", "m3", "rest"], step = 0;
    var tick = function () {
      if (my !== seq) return; var t = audio && !isNaN(audio.currentTime) && audio.currentTime > 0 ? audio.currentTime : (Date.now() - t0) / 1000;
      var silent = false; if (meta) for (var i = 0; i < meta.s.length; i++) if (t >= meta.s[i][0] && t < meta.s[i][1]) silent = true;
      if (!meta) { var ch = text.charAt(Math.floor(t / dur * text.length)); if ("、。！？　".indexOf(ch) >= 0) silent = true; }
      setFace(silent ? "rest" : mouths[step++ % mouths.length]);
      if (t >= dur + 0.05 || (Date.now() - t0) / 1000 >= dur + 0.6) fin();   // 声の終わりの合図が来ない端末でも、止まらないように、時計でも終わらせる
    };
    if (meta) {
      try { audio = new Audio("audio/" + WHO + "_" + id + ".mp3"); audio.onended = fin; audio.onplaying = function () { t0 = Date.now(); }; audio.onerror = mute; var p = audio.play(); if (p && p.catch) p.catch(mute); } catch (e) { mute(); }
    }
    timer = setInterval(tick, 115); tick();
  }

  /* ---------- 画面 ---------- */
  function screen(optsHtml) {
    app.innerHTML = '<div class="card"><div class="stage"><div class="who"><img id="who" data-k="' + face + '" src="' + imgSrc(face) + '" alt="レオ"></div><div class="talk"><p class="name">レオ</p><div class="bubble" id="bubble"></div><p class="novoice" id="novoice" hidden>（この言葉の声は、まだ入っていません）</p></div></div><div class="opts" id="opts">' + (optsHtml || "") + "</div></div>";
  }
  function setOpts(html) { var o = $("opts"); if (o) o.innerHTML = html; }
  // 相手が話す → 終わったら、えらぶボタンを出す
  function say(id, then, shown) { if (!$("bubble")) screen(""); setOpts(""); speak(id, then, shown); }
  function sayMany(ids, then) { var i = 0; (function nx() { if (i >= ids.length) { if (then) then(); return; } var id = ids[i++]; say(id, function () { setTimeout(nx, 450); }); })(); }
  /* えらぶボタン。opts：[{t:文, go:関数}]。extra：{free:自分の言葉で答える, other:ちがう話にする, end:おわる} */
  function choices(opts, extra) {
    extra = extra || {};
    var h = opts.map(function (o, i) { return '<button class="opt" data-i="' + i + '">' + esc(o.t) + "</button>"; }).join("");
    if (extra.free) h += '<button class="opt sub2" id="freeBtn">✏️ 自分の言葉で答える</button>';
    if (extra.other) h += '<button class="opt sub2" id="otherBtn">ちがう話にする</button>';
    if (extra.end) h += '<button class="opt sub2" id="endBtn">今日は、ここまでにする</button>';
    setOpts(h); setTimeout(function () { if (face === "rest") setFace("listen"); }, 900);
    Array.prototype.forEach.call(document.querySelectorAll(".opt[data-i]"), function (b) { b.onclick = function () { opts[+b.getAttribute("data-i")].go("button"); }; });
    if ($("freeBtn")) $("freeBtn").onclick = function () { freeBox(opts, extra); };
    if ($("otherBtn")) $("otherBtn").onclick = function () { extra.other(); };
    if ($("endBtn")) $("endBtn").onclick = function () { bye(); };
  }

  /* ---------- 自分の言葉で答える（その場で見るだけ。残さない） ---------- */
  var HEAVY = ["しにたい", "死にたい", "しのう", "死のう", "きえたい", "消えたい", "じさつ", "自殺", "いじめ", "イジメ", "なぐられ", "殴られ", "たたかれ", "叩かれ", "けられ", "蹴られ", "ぎゃくたい", "虐待", "ころす", "殺す", "ころされ", "殺され", "リスカ", "きりたい", "切りたい", "いえで", "家出", "かえりたくない", "帰りたくない", "おどされ", "脅され", "さわられ", "触られ", "生きるのがつら", "いきるのがつら", "生きていたくない", "いきていたくない", "死んでしまいたい", "しんでしまいたい", "死にたく", "しにたく", "しぬしかない", "死ぬしかない", "いなくなりたい", "居なくなりたい", "消えてしまいたい", "きえてしまいたい", "消えたく", "じぶんをきず", "自分を傷", "ころして", "殺して", "なぐる", "殴る", "ぼうりょく", "暴力", "学校に行きたくない", "学校行きたくない", "がっこういきたくない", "たすけて", "助けて"];
  var NEG = ["ない", "なかった", "じゃな", "ではな", "きらい", "嫌い", "にがて", "苦手", "むり", "無理"];
  var norm = function (s) { return String(s).replace(/[\s　、。,.!！?？〜~ー\-「」『』（）()]/g, ""); };
  function isHeavy(s) { var n = norm(s); for (var i = 0; i < HEAVY.length; i++) if (n.indexOf(norm(HEAVY[i])) >= 0) return true; return false; }
  // えらぶボタンの文と重なる言葉があれば、そのボタンとして進める（打ち消しの言葉があるときは、決めつけない）
  function matchOpt(s, opts) {
    var n = norm(s); for (var k = 0; k < NEG.length; k++) if (n.indexOf(NEG[k]) >= 0) return -1;
    var hit = -1, cnt = 0;
    opts.forEach(function (o, i) { var words = String(o.t).split(/[、・，,\s　やとかの（）()]/).map(norm).filter(function (w) { return w.length >= 2; }); for (var j = 0; j < words.length; j++) if (n.indexOf(words[j]) >= 0) { hit = i; cnt++; break; } });
    return cnt === 1 ? hit : -1;   // 2つ以上に当てはまるときも、決めつけない
  }
  function favQ(s) { var n = norm(s); if (!/(すき|好き|おすすめ|オススメ)/.test(n)) return ""; if (/(ゲム|げむ)/.test(n)) return "fav_game"; if (/(うた|歌|きょく|曲|おんがく|音楽)/.test(n)) return "fav_song"; return ""; }
  function dayQ(s) { var n = norm(s); return /(なんようび|何曜日|何曜)/.test(n) ? "wd_" + new Date().getDay() : ""; }
  var unknown = 0;
  function freeBox(opts, extra) {
    setOpts('<p class="tiny">40字まで。名前や連絡先は、書かないでね。打った言葉は、どこにも送られず、残りません。</p><div class="free"><input id="freeIn" type="text" maxlength="40" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" inputmode="text" enterkeyhint="send"><button id="freeGo" type="button">送る</button></div><button class="opt sub2" id="freeBack">ボタンでえらぶ</button>');
    var inp = $("freeIn"); try { inp.focus(); } catch (e) {}
    var go = function () {
      var v = inp.value; inp.value = "";            // すぐ空にする
      if (!norm(v)) return;
      var heavy = isHeavy(v), fq = heavy ? "" : (favQ(v) || dayQ(v)), idx = heavy || fq ? -1 : matchOpt(v, opts); v = "";   // 文そのものは、ここで捨てる
      if (heavy) return heavyFlow();
      if (fq) { unknown = 0; return say(fq, function () { setTimeout(function () { choices(opts, extra); }, 500); }); }
      if (idx >= 0) { unknown = 0; return opts[idx].go("free"); }
      unknown++;
      if (unknown === 1) return say(extra.dk ? "free_dk1" : "free_ask", function () { freeBox(opts, extra); });
      unknown = 0; say(extra.dk ? "free_dk2" : "free_ok", function () { setTimeout(function () { (extra.onFree || extra.other)(); }, 500); });
    };
    $("freeGo").onclick = go; inp.onkeydown = function (e) { if (e.key === "Enter") { e.preventDefault(); go(); } };
    $("freeBack").onclick = function () { choices(opts, extra); };
  }

  /* ---------- 重い言葉・こまったとき ---------- */
  var heavyHtml = function () { return '<div class="heavy">' + ["heavy_1", "heavy_2", "heavy_3"].map(function (k) { return esc(LINES[k][WHO] || LINES[k].b); }).join("<br>") + "</div>"; };
  function heavyFlow() {   // ふつうの会話は止める。軽い返事をしない
    stopTalk(); setFace("rest");
    app.innerHTML = '<div class="card"><div class="stage"><div class="who"><img id="who" data-k="rest" src="' + imgSrc("rest") + '" alt="レオ"></div><div class="talk"><p class="name">レオ</p>' + heavyHtml() + '</div></div><p class="sub">レオは、用意された言葉で話すキャラクターです。きみの話を、人やAIが聞いているわけではありません。だから、本当にこまっていることは、まわりの大人に話してね。</p><button class="btn gray" id="hvBack">はじめの画面にもどる</button></div>';
    $("hvBack").onclick = home;
  }
  $("helpBtn").onclick = function () {
    $("sheetin").innerHTML = "<h1>こまったとき</h1>" + heavyHtml() + '<p class="sub">レオは、用意された言葉で話すキャラクターです。人やAIが聞いているわけではありません。</p><button class="btn gray" id="shClose">とじる</button>';
    $("sheet").hidden = false; $("shClose").onclick = function () { $("sheet").hidden = true; };
  };
  $("sheet").onclick = function (e) { if (e.target === $("sheet")) $("sheet").hidden = true; };

  /* ---------- 会話の流れ ---------- */
  function home() {
    stopTalk(); setFace("rest");
    app.innerHTML = '<div class="card"><div class="who" style="width:44%;max-width:240px;margin:0 auto 8px"><img id="who" data-k="rest" src="' + imgSrc("rest") + '" alt="レオ"></div><h1>レオと話そう</h1>' +
      '<div class="note">これは、<b>用意された会話</b>です。人やAIが、きみの話を聞いているわけではありません。<br>えらんだ答えや、打った言葉は、どこにも送られません。</div>' +
      '<div class="note">先生用の試しです。声は、まだ一部だけ入っています。声のない言葉は、字と口の動きだけです。</div>' +
      '<button class="btn" id="go">話す</button>' + (M.n || M.keep.sub ? '<button class="btn gray small" id="forget">レオがおぼえていることを、全部わすれてもらう</button>' : "") + "</div>";
    $("go").onclick = start; if ($("forget")) $("forget").onclick = function () { M = {v: 1, n: 0, last: "", keep: {}, done: []}; save(); screen(""); say("mem_forget", function () { setTimeout(home, 900); }); };
    startBlink();
  }
  function start() {
    var now = new Date(), h = now.getHours(), id = h < 11 ? "hi_morning" : h < 16 ? "hi_day" : h < 19 ? "hi_evening" : "hi_night";
    if (M.n === 0) id = "hi_first";
    else if (M.last && (now - new Date(M.last + "T00:00:00")) / 864e5 >= 7) id = "hi_long";
    else if (M.n === 9) id = "hi_10";
    M.n++; M.last = ymd(now); save(); unknown = 0;
    screen(""); say(id, function () { setTimeout(mood, 500); });
  }
  function mood() {
    say("mood_q", function () {
      var go = function (id, next) { return function () { say(id, function () { setTimeout(next, 500); }); }; };
      choices([
        {t: "いい感じ", go: go("mood_good", recall)}, {t: "ふつう", go: go("mood_ok", recall)}, {t: "つかれた", go: go("mood_tired", recall)},
        {t: "ちょっと、いやなことがあった", go: go("mood_bad", bad)}, {t: "話したくない", go: go("mood_skip", function () { runTheme(byId("t10"), 1); })}
      ], {free: true, other: pick, onFree: recall});
    });
  }
  function bad() {   // いやなことがあった：ふつうの話にもどるか、大人に相談することかを、自分でえらぶ
    choices([{t: "ちがう話をして、気分を変えたい", go: recall}, {t: "大人に相談したほうがいいことかもしれない", go: heavyFlow}], {end: true});
  }
  function recall() {   // 前にえらんだ「好きな教科」を、ときどき言う
    var k = M.keep.sub; if (k && LINES["mem_" + k] && M.n > 1 && Math.random() < 0.6) return say("mem_" + k, function () { setTimeout(pick, 500); });
    pick();
  }
  var byId = function (id) { for (var i = 0; i < THEMES.length; i++) if (THEMES[i].id === id) return THEMES[i]; return null; };
  function schoolDay() { var d = new Date(), w = d.getDay(), md = (d.getMonth() + 1) * 100 + d.getDate(); return w >= 1 && w <= 5 && !(md >= 1225 || md <= 107) && !(md >= 721 && md <= 824) && !(md >= 325 && md <= 407); }
  function pick() {
    var pool = THEMES.filter(function (t) { return (t.when !== "school_day" || schoolDay()) && M.done.indexOf(t.id) < 0; });
    if (pool.length < 3) { M.done = []; save(); pool = THEMES.filter(function (t) { return t.when !== "school_day" || schoolDay(); }); }
    pool = pool.slice().sort(function () { return Math.random() - 0.5; }).slice(0, 3);
    say("pick_q", function () {
      var o = pool.map(function (t) { return {t: t.name, go: function () { runTheme(t, 0); }}; });
      o.push({t: "おまかせ", go: function () { say("pick_any", function () { setTimeout(function () { runTheme(pool[0], 0); }, 400); }); }});
      choices(o, {end: true});
    });
  }
  function runTheme(t, from) {
    if (M.done.indexOf(t.id) < 0) { M.done.push(t.id); save(); }
    var si = 0;
    (function step() {
      var s = t.steps[si];
      if (!s) return after();
      say(s.say, function () {
        if (!s.opts) return setTimeout(function () { si++; step(); }, 700);
        var o = s.opts.map(function (op) {
          return {t: op.btn, go: function (via) {
            unknown = 0;
            if (via === "button" && op.keep && !t.keep_none) { M.keep.sub = op.keep.replace("sub_", ""); save(); }   // 実際にボタンでえらんだときだけ、おぼえる（自分の言葉からは、同じ答えでも、おぼえない）
            say(op.say, function () { setTimeout(function () { if (op.end) return pick(); si++; step(); }, 650); });
          }};
        });
        choices(o, {free: true, other: pick, dk: t.id === "t03", onFree: function () { si++; step(); }});
      });
    })();
  }
  function after() { choices([{t: "もう1つ、話す", go: pick}, {t: "レオに、聞いてみる", go: ask}], {end: true}); }
  function sayDate() {   // 「今日は、12月」＋「29日だよ。」の2つの声をつなぐ。画面には、1つの文で出す
    var d = new Date(), z = function (n) { return ("0" + n).slice(-2); }, a = "dm_" + z(d.getMonth() + 1), b = "dd_" + z(d.getDate()), full = LINES[a][WHO] + LINES[b][WHO];
    say(a, function () { setTimeout(function () { say(b, function () { setTimeout(after, 500); }, full); }, 60); }, full);
  }
  function ask() {   // レオに聞く：好きなゲームと歌は、コイン交換所にあるもので答える
    say("ask_q", function () {
      var a = function (id) { return function () { say(id, function () { setTimeout(after, 500); }); }; };
      choices([{t: "好きなゲームは、何？", go: a("fav_game")}, {t: "好きな歌は、何？", go: a("fav_song")}, {t: "今日は、何曜日？", go: a("wd_" + new Date().getDay())}, {t: "今日は、何月何日？", go: sayDate}], {other: pick, end: true});
    });
  }
  function bye() {
    var d = new Date(), h = d.getHours(), m = d.getMonth() + 1, id = ["bye_1", "bye_2", "bye_3"][Math.floor(Math.random() * 3)];
    if (h >= 21) id = "bye_night"; else if ((m >= 11 || m <= 2) && h >= 16) id = "bye_winter";
    say(id, function () { setOpts('<button class="btn gray" id="toHome">はじめの画面へ</button>'); $("toHome").onclick = home; });
  }
  home();
})();
