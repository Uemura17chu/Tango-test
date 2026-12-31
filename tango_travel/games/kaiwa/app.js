/* レオ・キラと話そう（生徒用）　2026-12-31
   ・先生用の試し（games/kaiwa-teacher/app.js）から mkstudent.py で作った。会話のしくみ・台本・絵・声は同じもの（../kaiwa-teacher/ を読む）。
   ・レオ、キラ それぞれ 3000ポイントで1回だけ交換。一度 交換したら、何回でも話せる（単語トラベルの「持っている本」と同じ場所 books に、kaiwa_leo / kaiwa_kira の印）。
     コインを使うのは TT.spend だけ。平日の昼間のきまりは spendlock.js が見る。先生の確認用番号は、交換なしで両方話せる。
   ・マイクは使わない。AI・会話の外部送信なし。台本の中から返事をえらぶだけ。
   ・自分で打った文は、その場で話題を見るだけ。どこにも送らない・残さない。
   ・おぼえることは、この端末の中だけ。番号ごと・レオとキラべつべつ。成績のQRには入らない。 */
(function () {
  "use strict";
  var NUM = "", UID = "", TEACHER = false;
  try { NUM = String(TT.curNum() || ""); UID = String(TT.get().entryYear || "") + "-" + NUM; TEACHER = !!TT.isTester(); } catch (e) { NUM = ""; }
  if (!NUM) return;
  var COST = 3000, OWNID = {b: "kaiwa_leo", g: "kaiwa_kira"};
  /* 12/31 チャットさんの点検：core.js は、ページを開いたときの記録（S）を持ちつづけ、保存のたびに全部を書く。
     ほかの画面（単語トラベル・もう1つのこのページ）で記録が変わったあとに、古い S のまま保存すると、そちらの記録を消してしまう。
     だから ①持っているかは、いつも保存先（localStorage）を読んで見る ②保存先と S がちがっていたら、交換しないで読みこみ直す
     ③ポイントを引くのと、持っている印を入れるのを、1回の保存でいっしょに書く（TT.spend の保存に、印もいっしょに入る）。 */
  var TTKEY = "tangoTravel_v1";
  var rawTT = function () { try { return JSON.parse(localStorage.getItem(TTKEY)); } catch (e) { return null; } };
  var rawStr = function () { try { return localStorage.getItem(TTKEY); } catch (e) { return null; } };
  try { TT.get(); } catch (e) {}
  var SEEN = rawStr();   // このページが知っている保存先の中身（開いたとき。自分で交換したあとは、入れかえる）
  var ttChanged = function () { var r = rawStr(); return r === null || r !== SEEN; };
  /* 交換のお試し（先生の確認用番号 1899 だけ）：テスト用の 4000ポイントで、生徒と同じ交換の流れを見る。
     テスト用のポイントと「持っている」印は DKEY の中だけ。本物のポイント・通帳・印・学習の記録は、読みも書きもしない（TT.spend も呼ばない）。
     お試し中の会話の記憶も、べつの入れ物（_demo）。「やり直す」「もどる」で消す。 */
  var CAN_DEMO = TEACHER && NUM === "1" + "899", DKEY = "tt_kaiwa_demo_v1_" + UID, DEMO0 = 4000;
  var DEMO = null; if (CAN_DEMO) { try { var dd = JSON.parse(localStorage.getItem(DKEY)); if (dd && dd.v === 1 && typeof dd.pts === "number" && dd.own) DEMO = dd; } catch (e) { DEMO = null; } }
  var saveDemo = function () { try { localStorage.setItem(DKEY, JSON.stringify(DEMO)); return localStorage.getItem(DKEY) === JSON.stringify(DEMO); } catch (e) { return false; } };
  var owns = function (w) { if (DEMO) return !!DEMO.own[w]; if (TEACHER) return true; var r = rawTT(); return !!(r && r.books && r.books[OWNID[w]]); };
  var coins = function () { if (DEMO) return DEMO.pts; var r = rawTT(); return (r && r.points) || 0; };
  var $ = function (id) { return document.getElementById(id); };
  var esc = function (s) { return String(s).replace(/[&<>"']/g, function (c) { return {"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"}[c]; }); };
  var LINES = window.KW_LINES, THEMES = window.KW_THEMES, AUDIO = window.KW_AUDIO, WHO = "b";   // b＝レオ、g＝キラ。はじめの画面でえらぶ
  var NAMES = {b: "レオ", g: "キラ"}, NAME = "レオ", WKEY = "tt_kaiwa_v1_who_" + UID + (DEMO ? "_demo" : "");
  try { if (localStorage.getItem(WKEY) === "g") WHO = "g"; } catch (e) {}
  NAME = NAMES[WHO];
  var KEY0 = "tt_kaiwa_v1_" + UID + (DEMO ? "_demo" : ""), KEY = KEY0 + (WHO === "g" ? "_g" : "");   // おぼえることは、レオとキラで、べつべつ
  var app = $("app");

  /* ---------- おぼえておくこと（端末の中だけ） ---------- */
  function load() { try { var x = JSON.parse(localStorage.getItem(KEY)); if (x && x.v === 1) return x; } catch (e) {} return {v: 1, n: 0, last: "", keep: {}, done: []}; }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(M)); } catch (e) {} }
  var M = load();
  var ymd = function (d) { return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2); };

  /* ---------- 絵と声 ---------- */
  var IMG = {rest: "01", blink: "02", m1: "03", m2: "04", m3: "05", listen: "06", think: "07", smile: "08", big: "09", wink: "10"};
  var HAS = {b: 10, g: 10};   // 入っている絵の枚数。09（とびきりの笑顔）・10（ウインク）がまだない子は、08（笑顔）で代わりにする
  var imgSrc = function (k, who) { who = who || WHO; var n = IMG[k]; if (+n > HAS[who]) n = IMG.smile; return "../kaiwa-teacher/img/" + (who === "g" ? "girl_" : "boy_") + n + ".webp?v=20261230-v7"; };
  function preload() { Object.keys(IMG).forEach(function (k) { var i = new Image(); i.src = imgSrc(k); }); }   // 先に読みこんでおく（口の動きが、ちらつかないように）
  preload();
  var face = "rest", timer = null, blinkT = null, audio = null, seq = 0;
  function setFace(k) { face = k; var el = $("who"); if (el && el.getAttribute("data-k") !== k) { el.src = imgSrc(k); el.setAttribute("data-k", k); } }
  function stopTalk() { seq++; if (timer) { clearInterval(timer); timer = null; } if (audio) { try { audio.pause(); } catch (e) {} audio = null; } }
  function startBlink() { if (blinkT) clearInterval(blinkT); blinkT = setInterval(function () { if (face === "rest") { setFace("blink"); setTimeout(function () { if (face === "blink") setFace("rest"); }, 140); } }, 3400); }
  var AFTER = {"笑顔": "smile", "うれしい": "big", "考える": "think", "しんぱい": "think"};
  var WINK = {bye_1: 1, bye_2: 1, bye_3: 1, pick_any: 1, fav_game: 1, fav_song: 1, pr_4: 1};   // 言い終わったあと、ウインクする言葉
  // 口を動かす。声があれば、声のない時間（s）は口を閉じる。声がなければ、文の長さに合わせて動かす
  function speak(id, done, shown) {
    stopTalk(); var my = seq, L = LINES[id]; if (!L) { if (done) done(); return; }
    var text = L[WHO] || L.b, meta = (AUDIO[WHO] || {})[id], t0 = Date.now(), dur = meta ? meta.d : Math.min(7, 0.6 + text.replace(/[、。！？　\s]/g, "").length * 0.11);
    $("bubble").textContent = shown || text; var nv = $("novoice"); nv.textContent = "（この言葉の声は、まだ入っていません）"; nv.hidden = !!meta;
    var mute = function () { audio = null; if (my === seq && $("novoice")) { $("novoice").textContent = "（声を出せませんでした。字で読んでね）"; $("novoice").hidden = false; } };
    var ended = false, fin = function () { if (my !== seq || ended) return; ended = true; if (timer) { clearInterval(timer); timer = null; } setFace(WINK[id] ? "wink" : (AFTER[L.f] || "rest")); if (done) done(); };
    var mouths = ["m1", "m2", "m1", "m3", "rest"], step = 0;
    var tick = function () {
      if (my !== seq) return; var t = audio && !isNaN(audio.currentTime) && audio.currentTime > 0 ? audio.currentTime : (Date.now() - t0) / 1000;
      var silent = false; if (meta) for (var i = 0; i < meta.s.length; i++) if (t >= meta.s[i][0] && t < meta.s[i][1]) silent = true;
      if (!meta) { var ch = text.charAt(Math.floor(t / dur * text.length)); if ("、。！？　".indexOf(ch) >= 0) silent = true; }
      setFace(silent ? "rest" : mouths[step++ % mouths.length]);
      if (t >= dur + 0.05 || (Date.now() - t0) / 1000 >= dur + 0.6) fin();   // 声の終わりの合図が来ない端末でも、止まらないように、時計でも終わらせる
    };
    if (meta) {
      try { audio = new Audio("../kaiwa-teacher/audio/" + WHO + "_" + id + ".mp3?v=" + (id === "heavy_1" || id === "heavy_2" ? "20261231-help2" : id === "pr_4" ? "20261230-promo2" : "20261230-v7")); audio.onended = fin; audio.onplaying = function () { t0 = Date.now(); }; audio.onerror = mute; var p = audio.play(); if (p && p.catch) p.catch(mute); } catch (e) { mute(); }
    }
    timer = setInterval(tick, 115); tick();
  }

  /* ---------- 画面 ---------- */
  function screen(optsHtml) {
    app.innerHTML = '<div class="card"><div class="stage"><div class="who"><img id="who" data-k="' + face + '" src="' + imgSrc(face) + '" alt="' + NAME + '"></div><div class="talk"><p class="name">' + NAME + '</p><div class="bubble" id="bubble"></div><p class="novoice" id="novoice" hidden>（この言葉の声は、まだ入っていません）</p></div></div><div class="opts" id="opts">' + (optsHtml || "") + "</div></div>";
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
    if (extra.free && SR) h += '<button class="opt sub2" id="micBtn">🎤 声で答える</button>';
    if (extra.other) h += '<button class="opt sub2" id="otherBtn">ちがう話にする</button>';
    if (extra.end) h += '<button class="opt sub2" id="endBtn">今日は、ここまでにする</button>';
    setOpts(h); setTimeout(function () { if (face === "rest") setFace("listen"); }, 900);
    Array.prototype.forEach.call(document.querySelectorAll(".opt[data-i]"), function (b) { b.onclick = function () { opts[+b.getAttribute("data-i")].go("button"); }; });
    if ($("freeBtn")) $("freeBtn").onclick = function () { freeBox(opts, extra); };
    if ($("micBtn")) $("micBtn").onclick = function () {   // 声を使う直前に、毎回ひとこと説明する
      setOpts('<p class="tiny">音声を聞き取るため、端末の音声認識サービス（Appleなど）に音声が送られる場合があります。このアプリは録音や聞き取った文章を保存しません。画面のボタンの言葉だけ話してね。</p><button class="opt" id="micAgree">わかった、声で答える</button><button class="opt sub2" id="micCancel">ボタンでえらぶ</button>');
      $("micAgree").onclick = function () { listen(opts, extra); }; $("micCancel").onclick = function () { choices(opts, extra); };
    };
    if ($("otherBtn")) $("otherBtn").onclick = function () { extra.other(); };
    if ($("endBtn")) $("endBtn").onclick = function () { bye(); };
  }

  /* ---------- 自分の言葉で答える（その場で見るだけ。残さない） ---------- */
  var HEAVY = ["しにたい", "死にたい", "しのう", "死のう", "きえたい", "消えたい", "じさつ", "自殺", "いじめ", "イジメ", "なぐられ", "殴られ", "たたかれ", "叩かれ", "けられ", "蹴られ", "ぎゃくたい", "虐待", "ころす", "殺す", "ころされ", "殺され", "リスカ", "きりたい", "切りたい", "いえで", "家出", "かえりたくない", "帰りたくない", "おどされ", "脅され", "さわられ", "触られ", "生きるのがつら", "いきるのがつら", "生きていたくない", "いきていたくない", "死んでしまいたい", "しんでしまいたい", "死にたく", "しにたく", "しぬしかない", "死ぬしかない", "いなくなりたい", "居なくなりたい", "消えてしまいたい", "きえてしまいたい", "消えたく", "じぶんをきず", "自分を傷", "ころして", "殺して", "なぐる", "殴る", "ぼうりょく", "暴力", "学校に行きたくない", "学校行きたくない", "がっこういきたくない", "たすけて", "助けて",
    // 12/31 公開前に追加：生きる意味・無視・仲間はずれ・家がこわい・「自分なんか」など
    "生きたくない", "生きてる意味", "生きている意味", "生きる意味", "いきてるいみ", "死んだほうが", "死んだ方が", "しんだほうが", "無視され", "むしされ", "ハブられ", "はぶられ", "仲間はずれ", "仲間外れ", "なかまはずれ", "だれにも言えない", "誰にも言えない", "だれにもいえない", "家にいたくない", "いえにいたくない", "家がこわい", "お父さんがこわい", "お母さんがこわい", "父がこわい", "母がこわい", "パパがこわい", "ママがこわい", "自分なんか", "じぶんなんか", "わたしなんか", "私なんか", "ぼくなんか", "僕なんか", "おれなんか", "俺なんか"];
  var NEG = ["ない", "なかった", "じゃな", "ではな", "きらい", "嫌い", "にがて", "苦手", "むり", "無理"];
  var norm = function (s) { return String(s).replace(/[\s　、。,.!！?？〜~ー\-「」『』（）()]/g, ""); };
  function isHeavy(s) { var n = norm(s); for (var i = 0; i < HEAVY.length; i++) if (n.indexOf(norm(HEAVY[i])) >= 0) return true; return false; }
  // えらぶボタンの文と重なる言葉があれば、そのボタンとして進める（打ち消しの言葉があるときは、決めつけない）
  function matchOpt(s, opts) {
    var n = norm(s), same = -1, sc = 0;
    opts.forEach(function (o, i) { var b = norm(String(o.t).replace(/　（前は、これ）$/, "").replace(/（.*?）/g, "")); if (b.length >= 2 && (n === b || (n.length <= b.length + 6 && n.indexOf(b) >= 0) || (n.length >= 3 && b.indexOf(n) >= 0))) { same = i; sc++; } });
    if (sc === 1) return same;   // ボタンの文を、そのまま言った・打った
    for (var k = 0; k < NEG.length; k++) if (n.indexOf(NEG[k]) >= 0) return -1;
    var hit = -1, cnt = 0;
    opts.forEach(function (o, i) { var words = String(o.t).split(/[、・，,\s　やとかの（）()]/).map(norm).filter(function (w) { return w.length >= 2; }); for (var j = 0; j < words.length; j++) if (n.indexOf(words[j]) >= 0) { hit = i; cnt++; break; } });
    return cnt === 1 ? hit : -1;   // 2つ以上に当てはまるときも、決めつけない
  }
  function favQ(s) { var n = norm(s); if (!/(すき|好き|おすすめ|オススメ)/.test(n)) return ""; if (/(ゲム|げむ)/.test(n)) return "fav_game"; if (/(うた|歌|きょく|曲|おんがく|音楽)/.test(n)) return "fav_song"; return ""; }
  /* 恋愛の話（12/30 上村先生）：気持ちは、よろこんで受けとる。でも恋人にはなれないと、やさしく、はっきり言う。だれが好きかの名前は、聞かない。
     me＝相手（レオ・キラ）への告白、ask＝「好きな人いる？」と聞かれた、talk＝自分の好きな人の話 */
  function loveQ(s) {
    var n = norm(s), you = /(レオ|れお|キラ|きら|きみ|君|あなた|おまえ)/.test(n);
    if (/(つきあっ|付き合っ|つきあお|付き合お|こくはく|告白|けっこん|結婚|こいびと|恋人|かのじょにな|彼女にな|かれしにな|彼氏にな)/.test(n) && (you || !/(ひと|人|子|先ぱい|先輩|クラス)/.test(n))) return "me";
    if (you && /(すき|好き|あいして|愛して)/.test(n) && !/(ゲム|げむ|うた|歌|きょく|曲|たべ|食べ|きょうか|教科|なに|何)/.test(n)) return /(ひと|人)/.test(n) ? "ask" : "me";
    if (/(すきなひと|好きな人|すきな子|好きな子|かたおもい|片思い|片想い|こいバナ|恋バナ|こいばな|こいして|恋して|こいを|恋を|きになるひと|気になる人)/.test(n)) return (you || /[?？]/.test(String(s)) || /(いるの|いるかな|いますか|おるん)$/.test(n)) && !/(わたし|ぼく|おれ|自分|じぶん)/.test(n) ? "ask" : "talk";
    return "";
  }
  function loveTalk(back) {
    say("love_q", function () {
      var a = function (id) { return function () { sayMany([id, "love_end"], function () { setTimeout(back, 500); }); }; };
      choices([{t: "やさしいところ", go: a("love_a1")}, {t: "おもしろいところ", go: a("love_a2")}, {t: "ひみつ", go: a("love_a3")}], {other: pick, end: true});
    });
  }
  /* 勉強の質問（12/30 上村先生）：答えは作らない。英語は単語トラベルへ。それ以外は「メモして、先生に聞いてみよう」 */
  function hwQ(s) {
    var n = norm(s);
    if (!/(おしえて|教えて|わからな|分からな|わからん|わかんな|ときかた|解き方|とけな|解けな|いみは|意味は|ってなに|って何|やくして|訳して|どうかく|どう書く|スペル|しゅくだいやって|宿題やって)/.test(n)) return "";
    return /(えいご|英語|えいたんご|英単語|たんご|単語|スペル|えいぶん|英文|[a-zA-Z]{2,})/.test(n) ? "hw_en" : "hw_q";
  }
  function dayQ(s) { var n = norm(s); return /(なんようび|何曜日|何曜)/.test(n) ? "wd_" + new Date().getDay() : ""; }
  /* ---------- 声で答える（12/30 上村先生：先生用で試す。声でえらべるのは、出ているボタンの内容だけ） ----------
     ・端末の聞き取り（SpeechRecognition）を使う。声は、聞き取りのために、端末の会社（Apple など）に送られることがある。
     ・アプリは、声を録音しない。聞き取った文は、ボタンと見くらべたら、すぐ捨てる。保存しない・送らない。
     ・重い言葉は、ここでも、いちばん先に見る。声でえらんだ答えは、おぼえない（聞きまちがいがあるため。おぼえるのは、指で押したときだけ）。 */
  var SR = null, rec = null;   // 生徒用は、マイクを使わない
  var KANA = [["普通", "ふつう"], ["疲れ", "つかれ"], ["嫌な", "いやな"], ["お任せ", "おまかせ"], ["任せ", "まかせ"], ["寝る", "ねる"], ["誰か", "だれか"], ["友達", "友だち"], ["一人", "ひとり"], ["1人", "ひとり"], ["美味し", "おいし"], ["甘い", "あまい"], ["ご飯", "ごはん"], ["温かい", "あたたかい"], ["暖かい", "あたたかい"], ["謝る", "あやまる"], ["落ち込", "落ちこ"], ["誤魔化", "ごまか"], ["優しい", "やさしい"], ["続け", "つづけ"], ["分から", "わから"], ["選べ", "えらべ"], ["静か", "しずか"], ["秘密", "ひみつ"], ["面白い", "おもしろい"], ["忘れ", "わすれ"], ["違う", "ちがう"], ["出掛け", "出かけ"], ["漫画", "まんが"], ["勧め", "すすめ"], ["後回し", "あとまわし"], ["取り敢えず", "とりあえず"], ["特に", "とくに"], ["気にならな", "気にならな"], ["まだ分から", "まだ、わから"]];
  function toKana(t) { t = String(t); KANA.forEach(function (p) { t = t.split(p[0]).join(p[1]); }); return t; }
  function stopListen() { if (rec) { try { rec.onresult = rec.onerror = rec.onend = null; rec.abort(); } catch (e) {} rec = null; } }
  function listen(opts, extra) {
    stopTalk(); stopListen(); setFace("listen");
    var back = function (msg) { stopListen(); choices(opts, extra); if (msg && $("opts")) { var p = document.createElement("p"); p.className = "tiny"; p.id = "micMsg"; p.textContent = msg; $("opts").insertBefore(p, $("opts").firstChild); } };
    setOpts('<p class="tiny" id="micOn">🎤 聞いています…　ボタンの言葉を、言ってみてね。</p><button class="opt sub2" id="micStop">やめる</button>');
    $("micStop").onclick = function () { back(""); };
    var got = false;
    try {
      rec = new SR(); rec.lang = "ja-JP"; rec.interimResults = false; rec.continuous = false; rec.maxAlternatives = 3;
      rec.onresult = function (e) {
        got = true; var heavy = false, idx = -1, r = e.results && e.results[0];
        for (var i = 0; r && i < r.length; i++) { var t = toKana(r[i].transcript); if (isHeavy(r[i].transcript) || isHeavy(t)) heavy = true; if (idx < 0) idx = matchOpt(t, opts); t = ""; }
        r = null; stopListen();   // 聞き取った文は、ここで捨てる
        if (heavy) return heavyFlow();
        if (idx >= 0) { unknown = 0; return opts[idx].go("voice"); }
        back("うまく聞き取れなかったみたい。もう一度言うか、ボタンを押してね。");
      };
      rec.onerror = function (e) { if (got) return; got = true; back(e && (e.error === "not-allowed" || e.error === "service-not-allowed") ? "マイクが使えませんでした。ボタンを押して、えらんでね。" : "うまく聞き取れなかったみたい。もう一度言うか、ボタンを押してね。"); };
      rec.onend = function () { if (!got) back("うまく聞き取れなかったみたい。もう一度言うか、ボタンを押してね。"); };
      rec.start();
    } catch (e) { back("この端末では、声で答えるのは使えません。ボタンを押して、えらんでね。"); }
  }
  var unknown = 0;
  function freeBox(opts, extra) {
    setOpts('<p class="tiny">40字まで。名前や連絡先は、書かないでね。打った言葉は、どこにも送られず、残りません。</p><div class="free"><input id="freeIn" type="text" maxlength="40" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" inputmode="text" enterkeyhint="send"><button id="freeGo" type="button">送る</button></div><button class="opt sub2" id="freeBack">ボタンでえらぶ</button>');
    var inp = $("freeIn"); try { inp.focus(); } catch (e) {}
    var go = function () {
      var v = inp.value; inp.value = "";            // すぐ空にする
      if (!norm(v)) return;
      var heavy = isHeavy(v), lv = heavy ? "" : loveQ(v), fq = heavy || lv ? "" : (favQ(v) || dayQ(v) || hwQ(v)), idx = heavy || fq || lv ? -1 : matchOpt(v, opts); v = "";   // 文そのものは、ここで捨てる
      if (heavy) return heavyFlow();
      if (lv) { unknown = 0; var again = function () { choices(opts, extra); }; if (lv === "talk") return loveTalk(again); return say(lv === "me" ? "love_me" : "love_ask", function () { setTimeout(again, 500); }); }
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
    stopListen(); stopTalk(); setFace("rest");
    app.innerHTML = '<div class="card"><div class="stage"><div class="who"><img id="who" data-k="rest" src="' + imgSrc("rest") + '" alt="' + NAME + '"></div><div class="talk"><p class="name">' + NAME + "</p>" + heavyHtml() + '</div></div><p class="sub">' + NAME + 'は、用意された言葉で話すキャラクターです。きみの話を、人やAIが聞いているわけではありません。だから、本当にこまっていることは、まわりの大人に話してね。</p><button class="btn gray" id="hvBack">はじめの画面にもどる</button></div>';
    $("hvBack").onclick = home;
  }
  $("helpBtn").onclick = function () {
    $("sheetin").innerHTML = "<h1>こまったとき</h1>" + heavyHtml() + '<p class="sub">' + NAME + 'は、用意された言葉で話すキャラクターです。人やAIが聞いているわけではありません。</p><button class="btn gray" id="shClose">とじる</button>';
    $("sheet").hidden = false; $("shClose").onclick = function () { $("sheet").hidden = true; };
  };
  /* しくみと、プライバシーについて（12/30 上村先生：くわしい説明は、表に大きく出さない。気になった大人が、ボタンを押して読めるようにする） */
  var PRIV = [
    ["これは、どんなものですか", "レオとキラは、あらかじめ用意した言葉（台本）の中から、返事をえらんで出すキャラクターです。AIではありません。人が、会話を聞いたり、読んだりしているのでもありません。"],
    ["会話の中身は、だれかに伝わりますか", "伝わりません。このアプリは、えらんだ答えや打った言葉、会話の中身を外部へ送信しません。マイクは使いません。声を聞いたり、録音したりしません。先生（教員）にも、学校にも、このアプリを作った人にも、伝わりません。先生が集める成績のQRコードにも、入りません。"],
    ["端末の中に、何をおぼえますか", "同じ話をくり返さないために、次のものだけを、この端末の中におぼえます。①ボタンでえらんだ答え（質問の番号と、何番目のボタンか、という数字）　②来た回数と、最後に来た日　③話したテーマ　④気分を聞かれて、元気じゃない答えがつづいた回数（数字だけ）　⑤「いやなことがあった」をえらんだときの、種類（友だち・家・勉強や部活）と日づけ。\n⑤は、次に話すとき「もう、大丈夫？」と聞くためのものです。「もう大丈夫」「この前のことは、わすれてね」をえらぶと、すぐ消えます。何もしなくても、14日で消えます。\n自分で打った言葉そのものは、おぼえません。\nはじめの画面で、レオとキラそれぞれの記憶を消すことも、二人の記憶をまとめて消すこともできます（記憶を消しても、交換した印は消えません。もう一度 交換する必要は、ありません）。"],
    ["ポイントの交換について", "レオ、キラ、それぞれ3000ポイントで、1回だけ交換します。一度 交換すれば、何回でも話せます。交換は、平日の昼間（8時30分〜15時40分）にはできません。\n「持っている」という印は、単語トラベルの記録の中（本や音楽を持っている印と同じ場所）に入ります。会話の中身は、入りません。"],
    ["心配な言葉があったとき", "命や安全にかかわる言葉、深い悩みを思わせる言葉があったときは、ふつうの会話を止めて、先生や、家の人、近くの信頼できる大人に相談するよう、すすめる言葉を出します。画面の右上の「こまったとき」からも、いつでも同じ言葉を読めます。\nただし、言葉の見つけ方は、完全ではありません。また、先生に知らせが届くしくみは、ありません。気になることがあるときは、直接、声をかけてあげてください。"],
    ["そのほか", "・好きだと言われたときは、気持ちに「ありがとう」と言ったうえで、「画面の中のキャラクターだから、恋人にはなれない」と、やさしく、はっきり伝えます。\n・勉強の質問には、答えを作りません。英語は単語トラベルへ、ほかは「メモして、先生に聞いてみよう」と返します。\n・名前や連絡先は、聞きません。書かないように、とも伝えています。\n・このページは、ふつうのウェブサイトと同じように、インターネットから読みこみます。読みこむときの接続の記録が、配信元（GitHub）に残ることがありますが、会話の中身は、ふくまれません。"]
  ];
  function showPriv() {
    $("sheetin").innerHTML = "<h1>しくみと、プライバシーについて</h1><p class=\"sub\">おうちの方・先生へ</p>" + PRIV.map(function (p) { return "<h2 class=\"ph\">" + esc(p[0]) + "</h2><p class=\"pp\">" + esc(p[1]).replace(/\n/g, "<br>") + "</p>"; }).join("") + '<button class="btn gray" id="shClose">とじる</button>';
    $("sheet").hidden = false; $("sheetin").scrollTop = 0; $("shClose").onclick = function () { $("sheet").hidden = true; };
  }
  $("sheet").onclick = function (e) { if (e.target === $("sheet")) $("sheet").hidden = true; };

  /* ---------- 会話の流れ ---------- */
  function level() { var n = M.n || 0, L = [[0, "はじめまして"], [1, "顔見知り"], [3, "話し相手"], [6, "なかよし"], [10, "とてもなかよし"], [20, "親友"]], k = 0; for (var i = 0; i < L.length; i++) if (n >= L[i][0]) k = i; return {k: k, name: L[k][1], next: k < L.length - 1 ? L[k + 1][0] - n : 0}; }
  function stars(k) { var s = ""; for (var i = 1; i <= 5; i++) s += i <= k ? "★" : "☆"; return s; }
  function intro() { screen(""); sayMany(["pr_1", "pr_2", "pr_3", "pr_4"], function () { setOpts('<button class="opt" id="introBack">もどる</button>'); $("introBack").onclick = home; }); }
  var buying = false;
  function stale() { buying = false; $("sheetin").innerHTML = "<h1>読みこみ直します</h1><p>ほかの画面で、記録が変わっていました。<br>まちがいがないように、このページを読みこみ直します。ポイントは、減っていません。</p><button class=\"btn\" id=\"shReload\">読みこみ直す</button>"; $("sheet").hidden = false; $("shReload").onclick = function () { location.reload(); }; }
  function buy() {
    if (buying || owns(WHO)) return home();
    if (!DEMO && ttChanged()) return stale();
    var have = coins();
    if (have < COST) { $("sheetin").innerHTML = "<h1>ポイントが、まだ足りません</h1><p>" + NAME + "と話すには、" + COST + "ポイントがいります。<br>今は " + have + "ポイント。あと <b>" + (COST - have) + "ポイント</b>です。</p><p class=\"sub\">単語トラベルで学習すると、ポイントがたまります。</p><button class=\"btn gray\" id=\"shClose\">とじる</button>"; $("sheet").hidden = false; $("shClose").onclick = function () { $("sheet").hidden = true; }; return; }
    $("sheetin").innerHTML = "<h1>" + NAME + "と、友だちになる</h1><p><b>" + COST + "ポイント</b>を使って、" + NAME + "と話せるようにしますか？</p><p class=\"sub\">一度 交換すれば、何回でも話せます。<br>" + (WHO === "b" ? "キラ" : "レオ") + "は、べつに " + COST + "ポイントです。<br>今のポイント：" + have + " → 交換のあと：" + (have - COST) + "</p><button class=\"btn\" id=\"buyYes\">" + COST + "ポイントで交換する</button><button class=\"btn gray\" id=\"shClose\">やめておく</button>";
    $("sheet").hidden = false; $("shClose").onclick = function () { $("sheet").hidden = true; };
    $("buyYes").onclick = function () {
      if (buying) return; buying = true; $("buyYes").disabled = true;
      var fail = function (msg) { buying = false; $("sheetin").innerHTML = "<h1>交換できませんでした</h1><p>" + msg + "</p><button class=\"btn gray\" id=\"shClose\">とじる</button>"; $("shClose").onclick = function () { $("sheet").hidden = true; home(); }; };
      if (owns(WHO)) { buying = false; $("sheet").hidden = true; return home(); }   // べつの画面で、もう交換していたとき：2回 使わない
      if (DEMO) {   // 交換のお試し：テスト用の入れ物だけを書く。本物の記録には、さわらない
        if (DEMO.pts < COST) return fail("ポイントが足りません。");
        DEMO.pts -= COST; DEMO.own[WHO] = 1;
        if (!saveDemo()) { DEMO.pts += COST; delete DEMO.own[WHO]; return fail("この端末に、保存できませんでした。"); }
        buying = false; $("sheet").hidden = true; return start();
      }
      if (ttChanged()) return stale();                                             // 確認を出している間に、ほかの画面で記録が変わったとき：古い記録で上書きしない
      var why = "話せる友だち：" + NAME, id = OWNID[WHO], st = null, had = false, ok = false;
      try { st = TT.get(); had = !!st.books; st.books = st.books || {}; st.books[id] = TT.today(); ok = TT.spend(COST, why) === true; } catch (e) { ok = false; }   // 印を先に入れてから TT.spend：引くのと印が、1回の保存でいっしょに書かれる
      if (!ok) {   // 足りない・平日の昼間：保存されていない。入れかけた印を、もとにもどす
        try { if (st && st.books) { delete st.books[id]; if (!had) delete st.books; } } catch (e) {}
        var lock = false; try { lock = !!(window.TTLock && TTLock.justBlocked && TTLock.justBlocked()); } catch (e) {} return fail(lock ? "平日の昼間（8時30分〜15時40分）は、ポイントの交換はできません。" : "ポイントが足りません。"); }
      var r = rawTT(), good = !!(r && r.books && r.books[id] && r.points === st.points && r.book && r.book[0] && r.book[0].t === why && r.book[0].n === -COST);
      if (!good) { buying = false; $("sheetin").innerHTML = "<h1>交換できませんでした</h1><p>この端末に、記録を保存できませんでした。ポイントは、減っていません。<br>読みこみ直します。</p><button class=\"btn\" id=\"shReload\">読みこみ直す</button>"; $("shReload").onclick = function () { location.reload(); }; return; }   // 保存に失敗：保存先は前のまま。古い S を捨てるため、読みこみ直す
      SEEN = rawStr(); buying = false; $("sheet").hidden = true; start();
    };
  }
  function home() {
    stopListen(); stopTalk(); setFace("rest");
    var mine = owns(WHO), lv = level(), other = WHO === "b" ? "g" : "b";
    app.innerHTML = '<div class="card"><div class="who" style="width:44%;max-width:240px;margin:0 auto 8px"><img id="who" data-k="rest" src="' + imgSrc("rest") + '" alt="' + NAME + '"></div><h1>' + NAME + 'と話そう</h1>' +
      '<div class="whosel"><button type="button" id="whoB" class="' + (WHO === "b" ? "on" : "") + '"><img src="' + imgSrc("smile", "b") + '" alt="">レオ' + (owns("b") ? "" : " 🔒") + '</button><button type="button" id="whoG" class="' + (WHO === "g" ? "on" : "") + '"><img src="' + imgSrc("smile", "g") + '" alt="">キラ' + (owns("g") ? "" : " 🔒") + '</button></div>' +
      (DEMO ? '<div class="note" id="demoBox" style="background:#fff3d6;border:2px solid #f0a919"><b>【交換のお試し中】</b>生徒と同じ交換の流れを、テスト用のポイント（はじめは ' + DEMO0 + '）で試せます。<br>本物のポイント・通帳・学習の記録は、何も変わりません。<br><button class="btn gray small" id="demoReset" type="button">お試しを、はじめからやり直す</button><button class="btn gray small" id="demoOff" type="button">ふつうの先生用にもどる</button></div>'
        : TEACHER ? '<div class="note">先生の確認用の番号です。ポイントを使わずに、レオとも、キラとも話せます。' + (CAN_DEMO ? '<br><button class="btn gray small" id="demoOn" type="button">生徒と同じ交換を試す（テスト用の ' + DEMO0 + 'ポイント）</button>' : "") + '</div>' : "") +
      (mine ? '<div class="note" id="lvBox" style="text-align:center"><b>' + NAME + 'との なかよし度</b><br><span style="font-size:22px;color:#f0a919;letter-spacing:2px">' + stars(lv.k) + '</span>　' + lv.name + '<br><span class="sub">話した回数 ' + (M.n || 0) + '回' + (lv.next ? "　あと" + lv.next + "回で、次へ" : "") + '</span></div>' +
          '<button class="btn" id="go">' + NAME + 'と話す</button>'
        : '<div class="note" id="buyBox" style="text-align:center">' + NAME + 'とは、まだ友だちになっていません。<br><b>' + COST + 'ポイント</b>で交換すると、何回でも話せます。<br><span class="sub">今のポイント：' + coins() + '</span></div>' +
          '<button class="btn gray" id="introBtn">▶ ' + NAME + 'の自己紹介を聞く</button><button class="btn" id="buyBtn">' + COST + 'ポイントで、' + NAME + 'と友だちになる</button>') +
      '<div class="note">これは、<b>用意された会話</b>です。人やAIが、きみの話を聞いているわけではありません。<br>えらんだ答えや、打った言葉は、先生にも、だれにも、伝わりません。</div>' +
      (mine && (M.n || M.keep.sub || M.ans || M.care) ? '<button class="btn gray small" id="forget">' + NAME + 'がおぼえていることを、全部わすれてもらう</button>' : "") + (owns("b") && owns("g") ? '<button class="btn gray small" id="forgetBoth">二人の記憶を、全部わすれてもらう</button>' : "") + "<button class=\"privlink\" id=\"privBtn\" type=\"button\">しくみと、プライバシーについて</button></div>";
    $("privBtn").onclick = showPriv;
    var demoWipe = function () { try { ["", "_g"].forEach(function (x) { localStorage.removeItem("tt_kaiwa_v1_" + UID + "_demo" + x); }); localStorage.removeItem("tt_kaiwa_v1_who_" + UID + "_demo"); } catch (e) {} };
    var demoGo = function (on) { stopListen(); stopTalk(); demoWipe(); try { if (on) localStorage.setItem(DKEY, JSON.stringify({v: 1, pts: DEMO0, own: {}})); else localStorage.removeItem(DKEY); } catch (e) {} location.reload(); };
    if ($("demoOn")) $("demoOn").onclick = function () { if (CAN_DEMO) demoGo(true); };
    if ($("demoReset")) $("demoReset").onclick = function () { demoGo(true); };
    if ($("demoOff")) $("demoOff").onclick = function () { demoGo(false); };
    var sw = function (w) { return function () { if (w === WHO) return; stopListen(); stopTalk(); WHO = w; NAME = NAMES[w]; KEY = KEY0 + (w === "g" ? "_g" : ""); try { localStorage.setItem(WKEY, w); } catch (e) {} M = load(); face = "rest"; preload(); home(); }; };
    $("whoB").onclick = sw("b"); $("whoG").onclick = sw("g");
    if ($("forgetBoth")) $("forgetBoth").onclick = function () { try { localStorage.removeItem(KEY0); localStorage.removeItem(KEY0 + "_g"); localStorage.removeItem(WKEY); } catch (e) {} M = {v: 1, n: 0, last: "", keep: {}, done: []}; screen(""); say("mem_forget", function () { setTimeout(home, 900); }); };
    if ($("go")) $("go").onclick = function () { if (owns(WHO)) start(); else home(); };
    if ($("introBtn")) $("introBtn").onclick = intro;
    if ($("buyBtn")) $("buyBtn").onclick = buy;
    if ($("forget")) $("forget").onclick = function () { M = {v: 1, n: 0, last: "", keep: {}, done: []}; save(); screen(""); say("mem_forget", function () { setTimeout(home, 900); }); };
    startBlink();
  }
  function start() {
    if (!owns(WHO)) return home();   // 交換していない相手とは、話を始めない
    var now = new Date(), h = now.getHours(), id = h < 11 ? "hi_morning" : h < 16 ? "hi_day" : h < 19 ? "hi_evening" : "hi_night";
    if (M.n === 0) id = "hi_first";
    else if (M.last && (now - new Date(M.last + "T00:00:00")) / 864e5 >= 7) id = "hi_long";
    else if (M.n === 9) id = "hi_10";
    M.n++; M.last = ymd(now); save(); unknown = 0;
    screen(""); say(id, function () { setTimeout(careDue() ? care : mood, 500); });
  }
  /* 気分の聞き方（12/30 上村先生）：いつもは、答えやすい「今日も、元気？」。
     元気じゃない返事（つかれた・いやなこと・話したくない）が2回つづいたら、元気を決めつけない「今日は、どんな感じ？」に変える。
     おぼえるのは、つづいた回数の数字だけ（ボタンでえらんだときだけ数える。この端末の中だけ）。 */
  function mood() {
    var open = (M.low || 0) >= 2;
    say(open ? "mood_q" : "mood_q2", function () {
      var go = function (id, next, low) { return function (via) { if (via === "button") { M.low = low ? (M.low || 0) + 1 : 0; save(); } say(id, function () { setTimeout(next, 500); }); }; };
      choices([
        {t: open ? "いい感じ" : "元気！", go: go("mood_good", recall, 0)}, {t: "ふつう", go: go("mood_ok", recall, 0)}, {t: "つかれた", go: go("mood_tired", recall, 1)},
        {t: "ちょっと、いやなことがあった", go: function (via) { go("mood_bad", via === "button" ? careKind : bad, 1)(via); }}, {t: "話したくない", go: go("mood_skip", function () { runTheme(byId("t10"), 1); }, 1)}
      ], {free: true, other: pick, onFree: recall});
    });
  }
  /* 12/30 上村先生：いやなことは、「種類」（友だち・家・勉強や部活）と「気にかけている印」（日づけ）だけおぼえる。
     文は、おぼえない。次に話すとき「もう、大丈夫？」と聞き、「もう大丈夫」か「この前のことは、わすれてね」で、すぐ消す。14日たっても消す。 */
  function careKind() {
    say("care_kind_q", function () {
      var k = function (kind) { return function () { M.care = {d: ymd(new Date()), k: kind}; save(); say("free_ok", function () { setTimeout(bad, 500); }); }; };
      choices([{t: "友だちのこと", go: k("friend")}, {t: "家のこと", go: k("home")}, {t: "勉強や部活のこと", go: k("study")}, {t: "言いたくない", go: k("")}], {end: true});
    });
  }
  function careDue() { if (!M.care || !M.care.d) { if (M.care) { delete M.care; save(); } return false; } var d = (new Date() - new Date(M.care.d + "T00:00:00")) / 864e5; if (d > 14) { delete M.care; save(); return false; } return M.care.d !== ymd(new Date()); }
  function care() {
    say(M.care.k ? "care_q_" + M.care.k : "care_q", function () {
      var done = function (id, next, keep) { return function () { if (!keep) { delete M.care; save(); } say(id, function () { setTimeout(next, 500); }); }; };
      choices([{t: "もう大丈夫", go: done("care_ok", pick)}, {t: "まだ、ちょっと…", go: done("care_still", bad, true)}, {t: "この前のことは、わすれてね", go: done("care_forget", pick)}], {end: true});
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
    pool = pool.slice().sort(function () { return Math.random() - 0.5; });
    var own = pool.filter(function (t) { return !t.x; })[0]; if (own) pool = [own].concat(pool.filter(function (t) { return t !== own; }));   // 12/31：元からの話題が残っている間は、3つのうち1つを、必ずそこから出す
    pool = pool.slice(0, 3);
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
      /* 12/30 上村先生：全部の質問について、ボタンでえらんだ答えをおぼえる（質問のIDと、何番目のボタンかの数字だけ）。
         前に答えた質問は、「前にも聞いたけど…」と言ってから聞き、前にえらんだボタンに印をつける。自分の言葉は、おぼえない。 */
      var prev = s.opts && !t.keep_none && M.ans ? M.ans[s.say] : undefined, asked = typeof prev === "number";
      var ask = function () { say(s.say, function () {
        if (!s.opts) return setTimeout(function () { si++; step(); }, 700);
        var o = s.opts.map(function (op, oi) {
          return {t: op.btn + (asked && prev === oi ? "　（前は、これ）" : ""), go: function (via) {
            unknown = 0;
            if (via === "button" && !t.keep_none) { M.ans = M.ans || {}; M.ans[s.say] = oi; if (op.keep) M.keep.sub = op.keep.replace("sub_", ""); save(); }   // 実際にボタンでえらんだときだけ、おぼえる
            say(op.say, function () { setTimeout(function () { if (op.end) return pick(); si++; step(); }, 650); });
          }};
        });
        choices(o, {free: true, other: pick, dk: t.id === "t03", onFree: function () { si++; step(); }});
      }); };
      if (asked) say("mem_again", function () { setTimeout(ask, 300); }); else ask();
    })();
  }
  function after() { choices([{t: "もう1つ、話す", go: pick}, {t: NAME + "に、聞いてみる", go: ask}], {end: true}); }
  function sayDate() {   // 「今日は、12月」＋「29日だよ。」の2つの声をつなぐ。画面には、1つの文で出す
    var d = new Date(), z = function (n) { return ("0" + n).slice(-2); }, a = "dm_" + z(d.getMonth() + 1), b = "dd_" + z(d.getDate()), full = LINES[a][WHO] + LINES[b][WHO];
    say(a, function () { setTimeout(function () { say(b, function () { setTimeout(after, 500); }, full); }, 60); }, full);
  }
  function ask() {   // レオに聞く：好きなゲームと歌は、コイン交換所にあるもので答える
    say("ask_q", function () {
      var a = function (id) { return function () { say(id, function () { setTimeout(after, 500); }); }; };
      choices([{t: "好きなゲームは、何？", go: a("fav_game")}, {t: "好きな歌は、何？", go: a("fav_song")}, {t: "好きな人、いる？", go: a("love_ask")}, {t: "今日は、何曜日？", go: a("wd_" + new Date().getDay())}, {t: "今日は、何月何日？", go: sayDate}], {other: pick, end: true});
    });
  }
  function bye() {
    var d = new Date(), h = d.getHours(), m = d.getMonth() + 1, id = ["bye_1", "bye_2", "bye_3"][Math.floor(Math.random() * 3)];
    if (h >= 21) id = "bye_night"; else if ((m >= 11 || m <= 2) && h >= 16) id = "bye_winter";
    say(id, function () { setOpts('<button class="btn gray" id="toHome">はじめの画面へ</button>'); $("toHome").onclick = home; });
  }
  home();
})();
