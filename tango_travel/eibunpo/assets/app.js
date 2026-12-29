/* 英文法トラベル（英文法を一気に総復習） — 画面の枠（ダミーで画面遷移できるところまで）
   読み上げ・採点・ポイント・保存の本実装は ChatGPT が GR_HOOKS を差し替えて行います。 */
(function () {
  "use strict";

  /* ---------- 設定 ---------- */
  var CONFIG = {
    DEMO: false,           // 確認用ボタン（足もと）を出す。公開時は false に。
    PASS_RATE: 0.8,        // 8割合格の基準（完了したセットの正答率）
    SET_SIZES: [5, 10, 20], // 1セットの問題数の選択肢
    POINT_NAME: "ポイント",   // 単語トラベルと同じポイント（ポイントは1つにまとめる：上村先生の決定）
    POINT_UNIT: "",
    POINT_PER_CORRECT: 0.2,   // 1問正解で0.2ポイント（5問で1ポイント）。会員カードの倍率はかけない（12/11 決定）。受けとりは単語トラベル側
    POINT_WHY: "英文法の総復習で正解", // ポイント通帳に出る文字
    TT_KEY: "tangoTravel_v1",
    TT_ONLY: true             // 単語トラベルに登録している端末だけ使える
  };

  /* ---------- 単語トラベルのポイント ----------
     このアプリは単語トラベル（tango_travel/eibunpo/）の中にあり、単語トラベルの最初の画面から開く。
     保存場所が同じなので、ポイントは単語トラベルのものを使う。英文法トラベルは tangoTravel_v1 に書きこまない（受けとりは単語トラベル側）。 */
  function ttRead() {
    try {
      if (window.TT && TT.get) { var s = TT.get(); return s && s.entryYear ? { points: Math.max(0, Math.floor(s.points || 0)) } : null; }
      var x = JSON.parse(localStorage.getItem(CONFIG.TT_KEY));
      if (x && x.v === 1 && x.entryYear) return { points: Math.max(0, Math.floor(x.points || 0)) };
    } catch (e) {}
    return null;
  }

  /* ---------- 今いる都市（単語トラベルの旅。表示するだけ。英文法トラベルの正解では旅は進まない） ---------- */
  var CITY = null;
  // ===== ポイント（12/11）=====
  // 英文法トラベルは単語トラベルの記録（tangoTravel_v1）に一切書きこまない。正解は tt_gram_log に書くだけ。
  // 単語トラベルの画面がそれを受けとってポイントにする（js/app.js の applyGrammarPoints）。1問0.2・倍率なし。
  function ttRaw() { try { var x = JSON.parse(localStorage.getItem("tangoTravel_v1")); return x && x.v === 1 && x.entryYear ? x : null; } catch (e) { return null; } }
  function gramWho(s) { return s && s.entryYear && s.gram && s.gram.id ? s.gram.id : ""; }
  // この画面を開いたときの「だれ」。とちゅうで登録が変わったら（消す・登録し直す）、この画面は止めて、開きなおしてもらう
  // 番号（出席番号）だけを先生の修正QRで直したときも、同じように止める（直したあとの番号で、もう一度開いてもらう）
  function whoSig(s) { var w = gramWho(s); return w ? w + "|" + [1, 2, 3].map(function (g) { return (s.nums || {})[g] || ""; }).join("/") + "|" + (s.entryYear || "") : ""; }
  var SESSION_WHO = gramWho(ttRaw()), SESSION_SIG = whoSig(ttRaw()), LOCKED = false;
  function whoChanged() { return whoSig(ttRaw()) !== SESSION_SIG; }
  function lockScreen() {
    if (LOCKED) return; LOCKED = true;
    try { if (HOOKS.stopAudio) HOOKS.stopAudio(); } catch (e) {}
    var o = document.createElement("div");
    o.setAttribute("role", "alertdialog");
    o.style.cssText = "position:fixed;inset:0;z-index:999;background:rgba(10,40,70,.55);display:flex;align-items:center;justify-content:center;padding:20px";
    o.innerHTML = '<div style="background:#fff;border-radius:18px;padding:24px;max-width:520px;text-align:center;box-shadow:0 10px 30px rgba(0,0,0,.25)"><div style="font-size:22px;font-weight:900;margin-bottom:8px">登録が変わりました</div><div style="font-size:16px;line-height:1.7;margin-bottom:16px">この画面は終わります。<br>単語トラベルから、もう一度はじめてください。</div><a href="../index.html" style="display:inline-block;padding:14px 28px;border-radius:16px;background:linear-gradient(#ffd25e,#f0a919);color:#4a2f00;font-weight:800;text-decoration:none;box-shadow:0 4px 0 #b97900">単語トラベルへ</a></div>';
    document.body.appendChild(o);
  }
  function gJSON(k, d) { try { var x = JSON.parse(localStorage.getItem(k)); return x == null ? d : x; } catch (e) { return d; } }
  function gState(s) { return s && s.gram && typeof s.gram.done === "number" ? s.gram : { done: 0, carry: 0 }; }
  function pointsNow() {
    var s = ttRaw(); if (!s) return 0; var who = gramWho(s), g = gState(s), sum = 0, log = who ? gJSON("tt_gram_log", []) : [];
    (Array.isArray(log) ? log : []).forEach(function (e) { if (e && e.w === who && +e.q > g.done) sum += +e.b || 0; });
    return (s.points || 0) + Math.floor((+g.carry || 0) + sum + 1e-9);
  }
  var gramSeq = 0;
  // 12/22 21:25 dot さん：古い画面（英文法の記録だけ消された など、runtime の isStale）からも、ポイントの記録を書かない
  function staleNow() {
    if (LOCKED || whoChanged()) { lockScreen(); return true; }
    try { if (typeof HOOKS !== "undefined" && HOOKS.isStale && HOOKS.isStale()) return true; } catch (e) {}
    return false;
  }
  function logCorrect(qid) {
    if (staleNow()) return 0;   // 登録が変わった・消された・古い画面 → 何も書かない
    var s = ttRaw(); if (!s || !gramWho(s)) return 0;
    var who = gramWho(s), g = gState(s), before = pointsNow();
    var log = gJSON("tt_gram_log", []); if (!Array.isArray(log)) log = [];
    var q = Math.max(Date.now() * 100 + (gramSeq++ % 100), (log.length ? +log[log.length - 1].q || 0 : 0) + 1);
    // 受けとりずみでも30日は残しておく（古い単語画面が古い記録を保存して受けとり印がもどっても、受けとりなおせるように）
    var keepFrom = (Date.now() - 30 * 864e5) * 100;
    log = log.filter(function (e) { return e && (+e.q > keepFrom || (e.w === who && +e.q > g.done)); });
    log.push({ w: who, q: q, b: CONFIG.POINT_PER_CORRECT, id: String(qid || "") });
    try { localStorage.setItem("tt_gram_log", JSON.stringify(log.slice(-2000))); } catch (e) { return 0; }
    return pointsNow() - before;
  }
  window.addEventListener("storage", function (e) { if (e.key === "tangoTravel_v1" || e.key === null) { if (whoChanged()) { lockScreen(); return; } try { refreshPoints(); } catch (x) {} } });
  document.addEventListener("visibilitychange", function () { if (!document.hidden && whoChanged()) lockScreen(); });
  window.addEventListener("pageshow", function () { if (whoChanged()) lockScreen(); });

  function cityNo() { try { var st = window.TT && TT.get && TT.get(); return st && st.entryYear && st.city >= 1 && st.city <= 217 ? st.city : 0; } catch (e) { return 0; } }
  // 単語トラベルで今いる都市の絵（単語トラベルと同じ img/cities/cityNNN.webp）
  function cityImgHTML() { var n = cityNo(); return n ? '<img class="city-img" src="../img/cities/city' + String(n).padStart(3, "0") + '.webp" alt="" onerror="this.remove()">' : ""; }
  /* 単語トラベルで作ったアバター（単語トラベルの app.js と同じ並べ方。絵は ../img/chars/ をそのまま使う） */
  var AV_H = {1: 1.00, 2: .98, 3: 1.02, 4: .94, 5: 1.04, 6: 1.03, 7: 1.00, 8: 1.10, 9: .97, 10: 1.03};
  var AV_GROUPS = { A: [1, 6, 7], B: [2, 3, 8], C: [8, 9, 10], D: [2, 4, 5], I: [3, 4, 5, 9, 10], H: [6, 7, 8, 1, 2], F: [6, 7, 8, 9, 10], G: [1, 2, 3, 4, 5] };
  function avMembers(av) {
    if (!av || !av.lead) return [];
    if (av.group === "solo" || !AV_GROUPS[av.group]) return [av.lead];
    return [av.lead].concat(AV_GROUPS[av.group].filter(function (x) { return x !== av.lead; }));
  }
  function avatarsHTML(av) {
    var ms = avMembers(av); if (!ms.length) return "";
    var pos = ms.length === 1 ? [50] : ms.length === 3 ? [50, 27, 73] : [50, 31, 69, 13, 87], poses = ["wave", "point", "wave", "walk", "point"];
    return ms.map(function (n, i) {
      var hgt = 84 * (AV_H[n] || 1) * (i === 0 ? 1 : .9);
      return '<img src="../img/chars/char' + String(n).padStart(2, "0") + "_" + (i === 0 ? "wave" : poses[i]) + '.webp" style="left:' + pos[i] + "%;height:" + hgt + "%;z-index:" + (10 - i) + '" alt="">';
    }).join("");
  }
  // 今いる都市の絵＋アバター（表示するだけ）
  function sceneEl() {
    var n = cityNo(); if (!n) return null;
    var st = TT.get(), el = h("div", { class: "gscene", "aria-label": "単語トラベルで今いる都市" });
    el.innerHTML = cityImgHTML() + '<div class="glabel"><small>' + n + '都市目（単語トラベルの旅）</small><b id="sceneCity">' + (cityText() || "") + '</b></div><div class="gwho">' + avatarsHTML(st.avatar) + "</div>";
    return el;
  }
  function cityText() {
    try { var st = window.TT && TT.get && TT.get(); if (!st || !st.entryYear || !CITY) return ""; var c = CITY[st.city]; return c ? c : ""; } catch (e) { return ""; }
  }
  fetch("../data/route.csv").then(function (r) { return r.text(); }).then(function (t) {
    var m = {}; t.split(/\r?\n/).slice(1).forEach(function (line) { var f = [], cur = "", q = false; for (var i = 0; i < line.length; i++) { var ch = line[i]; if (ch === '"') q = !q; else if (ch === "," && !q) { f.push(cur); cur = ""; } else cur += ch; } f.push(cur); if (f.length > 4 && +f[0]) m[+f[0]] = f[2] + (f[4] && f[4] !== f[2] ? "（" + f[4] + "）" : ""); });
    CITY = m; refreshPoints(); var t2 = document.getElementById("sceneCity"); if (t2) t2.textContent = cityText();
  }).catch(function () {});

  /* ---------- 差し替え口（ChatGPT が本実装に置きかえる） ---------- */
  var memory = { progress: {}, points: 0 };   // 枠の中だけの仮の記録（保存しない）
  var HOOKS = window.GR_HOOKS = Object.assign({
    // 問題を読み込む。unit.bank（例 "M03"）から grammar-M03.json を読む想定。今はダミー3問。
    loadQuestions: function (unit, count) {
      return Promise.resolve(window.GR_SAMPLE_QUESTIONS.slice(0, count));
    },
    // 読み上げ。opts.kind = "sentence" | "choice" | "completed" | "token"
    // 答え合わせ前の文は、空欄を読まないように text に空欄を含めず渡します。
    speak: function (text, opts) { /* ここに読み上げを実装 */ },
    // 採点（ダミー）。本実装では正規化などを ChatGPT が行う。
    check: function (q, answer) {
      if (q.type === "reorder") return answer.join(",") === q.answerTokenIds.join(",");
      return answer === q.answerOptionId;
    },
    // セット完了時。{unitId, correct, total} を受け取り、保存・ポイントを処理して記録を返す。
    onSetFinished: function (r) {
      var rate = r.total ? r.correct / r.total : 0;
      var best = memory.progress[r.unitId];
      if (!best || rate > best.rate) memory.progress[r.unitId] = { rate: rate, correct: r.correct, total: r.total };
      return {};   // 獲得ポイントは1問ごとに awardCorrect で足している
    },
    getProgress: function (unitId) { return memory.progress[unitId] || null; },
    getPoints: function () { return pointsNow(); },
    // 1問正解したとき。tt_gram_log に書くだけ（単語トラベルが受けとる）。画面に出すポイントが増えた数を返す。
    awardCorrect: function (q) {
      try { return logCorrect(q && q.id); } catch (e) {}
      return 0;
    }
  }, window.GR_HOOKS || {});

  /* ---------- 小さな道具 ---------- */
  var app = document.getElementById("app");
  function h(tag, attrs, kids) {
    var el = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) {
      var v = attrs[k];
      if (k === "class") el.className = v;
      else if (k === "html") el.innerHTML = v;
      else if (k.slice(0, 2) === "on") el.addEventListener(k.slice(2), v);
      else if (v !== false && v != null) el.setAttribute(k, v === true ? "" : v);
    });
    (kids || []).forEach(function (c) { if (c != null) el.appendChild(typeof c === "string" ? document.createTextNode(c) : c); });
    return el;
  }
  /* ---------- レベルのお寿司（12/18 上村先生：むずかしいレベルほどネタを豪華に。1巻ずつの小さなアイコン。絵はdot） ---------- */
  var SUSHI = {
    L1: "かっぱ巻き", L2: "玉子", L3: "サーモン", L4: "まぐろ", L5: "うにの軍艦", L6: "大トロ（金ぱくのせ）"
  };
  /* 単元パネルのお寿司（12/18 上村先生：レベルの見出しではなく、be動詞・三単現などの単元パネルの文字の右に。単元ごとにちがうネタ）
     やさしい単元ほど身近なネタ、むずかしい単元ほど豪華なネタ。絵は dot（256×256・背景透過 webp）。
     [ネタの名前, 絵のファイル]。絵がまだないときは、何も出さない（こわれた絵は出さない）。 */
  var UNIT_SUSHI = {
    // L1 中学1年
    be: ["かっぱ巻き", "sushi_L1"], verb: ["納豆巻き", "u/verb"], "3sg": ["かんぴょう巻き", "u/3sg"], wh: ["玉子", "sushi_L2"],
    commands: ["いなり", "u/commands"], pronoun: ["おしんこ巻き", "u/pronoun"], noun: ["ツナマヨ軍艦", "u/noun"], prep: ["コーン軍艦", "u/prep"],
    // L2 中学2年
    past: ["えび", "u/past"], prog: ["いか", "u/prog"], modal: ["たこ", "u/modal"], future: ["サーモン", "sushi_L3"], compare: ["はまち", "u/compare"],
    inf: ["あじ", "u/inf"], gerund: ["しめさば", "u/gerund"], conj: ["ねぎとろ軍艦", "u/conj"], syntax: ["とびっこ軍艦", "u/syntax"],
    // L3 中学3年
    passive: ["まぐろ", "sushi_L4"], perfect: ["炙りサーモン", "u/perfect"], "perfect-progressive": ["ほたて", "u/perfect-progressive"],
    participle: ["甘えび", "u/participle"], relative: ["えんがわ", "u/relative"], indirect: ["かつお", "u/indirect"], subj1: ["いくら軍艦", "u/subj1"],
    // L4 高校2年
    tense2: ["中トロ", "u/tense2"], modal2: ["穴子", "u/modal2"], inf2: ["ぶり", "u/inf2"], passive2: ["真鯛", "u/passive2"],
    gerund2: ["赤貝", "u/gerund2"], compare2: ["生しらす軍艦", "u/compare2"],
    // L5 高校3年
    partcon: ["うにの軍艦", "sushi_L5"], relative2: ["大トロ", "u/relative2"], subj2: ["車えび", "u/subj2"], emphasis: ["ずわいがに", "u/emphasis"],
    linking2: ["のどぐろ", "u/linking2"], speech: ["金目鯛", "u/speech"], nouns2: ["ぼたんえび", "u/nouns2"], pronoun2: ["あわび", "u/pronoun2"],
    agreement: ["うなぎ", "u/agreement"], syntax2: ["かずのこ", "u/syntax2"],
    // L6 準1級
    inversion: ["大トロ（金ぱくのせ）", "sushi_L6"], linking: ["キャビアのせ", "u/linking"], complex: ["伊勢えび", "u/complex"], usage: ["うに・いくらのこぼれ軍艦", "u/usage"]
  };
  /* お寿司をタップすると、ネタの漢字と読み方が出る（12/18 上村先生）。
     n：ネタの名前の漢字と読み方。f：ネタの名前と魚（中身）の名前がちがうときだけ、魚（中身）の漢字と読み方。
     豆知識は入れない（dot の確認 18:31）。 */
  var SUSHI_INFO = {
    "かっぱ巻き": { n: ["河童巻き", "かっぱまき"], f: ["中身", "胡瓜", "きゅうり"] },
    "納豆巻き": { n: ["納豆巻き", "なっとうまき"] },
    "かんぴょう巻き": { n: ["干瓢巻き", "かんぴょうまき"] },
    "玉子": { n: ["玉子", "たまご"] },
    "いなり": { n: ["稲荷", "いなり"] },
    "おしんこ巻き": { n: ["御新香巻き", "おしんこまき"] },
    "ツナマヨ軍艦": { f: ["魚", "鮪", "まぐろ"] },
    "コーン軍艦": { f: ["中身", "玉蜀黍", "とうもろこし"] },
    "えび": { n: ["海老", "えび"] },
    "いか": { n: ["烏賊", "いか"] },
    "たこ": { n: ["蛸", "たこ"] },
    "サーモン": { f: ["魚", "鮭", "さけ"] },
    "はまち": { n: ["魬", "はまち"] },
    "あじ": { n: ["鯵", "あじ"] },
    "しめさば": { n: ["〆鯖", "しめさば"], f: ["魚", "鯖", "さば"] },
    "ねぎとろ軍艦": { f: ["魚", "鮪", "まぐろ"] },
    "とびっこ軍艦": { f: ["魚", "飛魚の卵", "とびうおのたまご"] },
    "まぐろ": { n: ["鮪", "まぐろ"] },
    "炙りサーモン": { f: ["魚", "鮭", "さけ"] },
    "ほたて": { n: ["帆立", "ほたて"] },
    "甘えび": { n: ["甘海老", "あまえび"] },
    "えんがわ": { n: ["縁側", "えんがわ"], f: ["魚", "鮃・鰈", "ひらめ・かれい"] },
    "かつお": { n: ["鰹", "かつお"] },
    "いくら軍艦": { f: ["魚", "鮭の卵", "さけのたまご"] },
    "中トロ": { f: ["魚", "鮪", "まぐろ"] },
    "穴子": { n: ["穴子", "あなご"] },
    "ぶり": { n: ["鰤", "ぶり"] },
    "真鯛": { n: ["真鯛", "まだい"] },
    "赤貝": { n: ["赤貝", "あかがい"] },
    "生しらす軍艦": { f: ["魚", "鰯の子ども", "いわしのこども"] },
    "うにの軍艦": { n: ["雲丹", "うに"] },
    "大トロ": { f: ["魚", "鮪", "まぐろ"] },
    "車えび": { n: ["車海老", "くるまえび"] },
    "ずわいがに": { n: ["楚蟹", "ずわいがに"] },
    "のどぐろ": { n: ["喉黒", "のどぐろ"], f: ["魚", "赤鯥", "あかむつ"] },
    "金目鯛": { n: ["金目鯛", "きんめだい"] },
    "ぼたんえび": { n: ["牡丹海老", "ぼたんえび"] },
    "あわび": { n: ["鮑", "あわび"] },
    "うなぎ": { n: ["鰻", "うなぎ"] },
    "かずのこ": { n: ["数の子", "かずのこ"], f: ["魚", "鰊の卵", "にしんのたまご"] },
    "大トロ（金ぱくのせ）": { f: ["魚", "鮪", "まぐろ"] },
    "キャビアのせ": { f: ["魚", "蝶鮫の卵", "ちょうざめのたまご"] },
    "伊勢えび": { n: ["伊勢海老", "いせえび"] },
    "うに・いくらのこぼれ軍艦": { f: ["中身", "雲丹・鮭の卵", "うに・さけのたまご"] }
  };
  var sushiOpen = null;   // 開いている窓（1つだけ）
  function sushiClose() {
    if (!sushiOpen) return;
    var o = sushiOpen; sushiOpen = null;
    document.removeEventListener("keydown", o.onKey, true); document.removeEventListener("pointerdown", o.onOut, true);
    window.removeEventListener("hashchange", sushiClose);
    o.pop.remove();
    if (o.from && o.from.isConnected) o.from.focus();   // 開く前のお寿司にもどる
  }
  function sushiPop(name, from) {
    var k = SUSHI_INFO[name]; if (!k) return;
    sushiClose();
    var closeBtn = h("button", { type: "button", class: "sp-close" }, ["とじる"]);
    var pop = h("div", { class: "sushi-pop", role: "dialog", "aria-modal": "false", "aria-label": name + "の漢字と読み方" }, [
      h("div", { class: "sp-name" }, ["🍣 " + name]),
      k.n ? h("div", { class: "sp-row" }, [h("span", { class: "sp-kanji" }, [k.n[0]]), h("span", { class: "sp-yomi" }, [k.n[1]])]) : null,
      k.f ? h("div", { class: "sp-row sp-fish" }, [h("span", { class: "sp-label" }, [k.f[0]]), h("span", { class: "sp-kanji" + (k.n ? " small" : "") }, [k.f[1]]), h("span", { class: "sp-yomi" }, [k.f[2]])]) : null,
      closeBtn
    ]);
    document.body.appendChild(pop);
    var r = from.getBoundingClientRect(), w = pop.offsetWidth, ht = pop.offsetHeight;
    var left = Math.max(8, Math.min(window.innerWidth - w - 8, r.left + r.width / 2 - w / 2));
    var top = r.bottom + 8 + ht > window.innerHeight ? r.top - ht - 8 : r.bottom + 8;
    pop.style.left = left + "px"; pop.style.top = Math.max(8, top) + "px";
    var o = { pop: pop, from: from,
      onKey: function (e) { if (e.key === "Escape") { e.preventDefault(); sushiClose(); } },
      onOut: function (e) { if (!pop.contains(e.target) && e.target !== from && !from.contains(e.target)) sushiClose(); } };
    sushiOpen = o;
    closeBtn.onclick = sushiClose;
    document.addEventListener("keydown", o.onKey, true); document.addEventListener("pointerdown", o.onOut, true);
    window.addEventListener("hashchange", sushiClose);
    closeBtn.focus();
  }
  // 単元ボタンとは別のボタン（入れ子にしない）。押しても単元は開かない。Tab で移り、Enter・Space で開く（button なので自然にそうなる）
  function unitSushiBtn(u) {
    var s = UNIT_SUSHI[u.id]; if (!s) return null;
    var btn = h("button", { type: "button", class: "unit-sushi-btn", "aria-haspopup": "dialog",
      "aria-label": u.title + "のお寿司「" + s[0] + "」の漢字と読み方を見る" },
      [h("img", { src: "assets/sushi/" + s[1] + ".webp?v=20261218b", alt: "", width: 40, height: 40, loading: "lazy", decoding: "async" })]);
    btn.firstChild.onerror = function () { btn.remove(); };   // 絵がまだないときは出さない
    btn.onclick = function (e) { e.stopPropagation(); if (sushiOpen && sushiOpen.from === btn) return sushiClose(); sushiPop(s[0], btn); };
    return btn;
  }
  function sushiIcon(lv) {
    return h("span", { class: "level-icon sushi" }, [h("img", { src: "assets/sushi/sushi_" + lv.id + ".webp?v=20261218", alt: SUSHI[lv.id], width: 72, height: 72, loading: "lazy", decoding: "async" })]);
  }
  var ICONS = {
    coin: '<svg viewBox="0 0 64 64" aria-hidden="true"><defs><linearGradient id="cg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff4c2"/><stop offset=".45" stop-color="#f5c843"/><stop offset="1" stop-color="#c98a0c"/></linearGradient><linearGradient id="cg2" x1="1" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#ffe58a"/><stop offset="1" stop-color="#d99b12"/></linearGradient></defs><circle cx="32" cy="32" r="29" fill="url(#cg)" stroke="#9a6a06" stroke-width="2.5"/><circle cx="32" cy="32" r="22" fill="url(#cg2)" stroke="#b07a08" stroke-width="1.5"/><path d="M32 25c-4-3-9-3.6-13-3v16c4-.6 9 0 13 3zM32 25c4-3 9-3.6 13-3v16c-4-.6-9 0-13 3z" fill="#fff8dc" stroke="#9a6a06" stroke-width="1.8" stroke-linejoin="round"/><path d="M32 25v16" stroke="#9a6a06" stroke-width="1.8"/><path d="M15 20a20 20 0 0 1 12-8" stroke="#fff" stroke-width="3" stroke-linecap="round" fill="none" opacity=".8"/></svg>',
    ttcoin: '<svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="29" fill="#5fb7e5" stroke="#1f6f99" stroke-width="2.5"/><circle cx="32" cy="32" r="22" fill="#9fd8f3" stroke="#2b86b8" stroke-width="1.5"/><path d="M18 36l28-12-6 8 6 8-10-4-4 6-2-7z" fill="#fff" stroke="#1f6f99" stroke-width="1.8" stroke-linejoin="round"/></svg>',
    speaker: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4z" fill="#1f6f99"/><path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" stroke="#1f6f99" stroke-width="2" fill="none" stroke-linecap="round"/></svg>',
    sprout: '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M16 28V15" stroke="#2f8a4a" stroke-width="3" stroke-linecap="round"/><path d="M16 16c-1-6-6-9-11-8 0 6 5 9 11 8zM16 13c1-5 5-8 10-7 0 5-4 8-10 7z" fill="#5fc46f"/></svg>',
    leaf: '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M6 26C6 12 15 5 27 5c0 13-8 21-21 21z" fill="#5fc46f"/><path d="M7 25L22 10" stroke="#2f8a4a" stroke-width="2.5" stroke-linecap="round"/></svg>',
    tree: '<svg viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="12" r="9" fill="#5fc46f"/><rect x="14" y="18" width="4" height="10" rx="2" fill="#8a5a2b"/></svg>',
    hill: '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M2 27c5-12 10-16 14-16s9 4 14 16z" fill="#7cc46a"/><circle cx="24" cy="8" r="4" fill="#f2b92c"/></svg>',
    mountain: '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M2 27L12 9l6 9 3-4 9 13z" fill="#5a9fc4"/><path d="M12 9l3 5-3-1-2 2z" fill="#fff"/></svg>',
    star: '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M16 3l3.8 8 8.7 1-6.4 6 1.7 8.6L16 22.4 8.2 26.6 9.9 18 3.5 12l8.7-1z" fill="#f2b92c" stroke="#b9820b" stroke-width="1.5" stroke-linejoin="round"/></svg>',
    check: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="#7cc46a"/><path d="M7 12.5l3.2 3.2L17 9" stroke="#fff" stroke-width="2.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    medal: '<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M20 4h10l4 18h-10zM44 4H34l-4 18h10z" fill="#2c8fd1"/><circle cx="32" cy="40" r="18" fill="#f2c94c" stroke="#b9820b" stroke-width="3"/><path d="M32 29l3.4 7 7.6.8-5.7 5.1 1.6 7.5L32 45.6l-6.9 3.8 1.6-7.5-5.7-5.1 7.6-.8z" fill="#fff6d6"/></svg>',
    pass: '<svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="28" fill="#7cc46a"/><path d="M19 33l9 9 18-19" stroke="#fff" stroke-width="6" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    flag: '<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M16 8v50" stroke="#3d5f75" stroke-width="4" stroke-linecap="round"/><path d="M18 10h30l-6 9 6 9H18z" fill="#7fd0f2"/></svg>'
  };
  function icon(name) { return h("span", { class: "ico", html: ICONS[name] || "" }); }
  function findUnit(id) {
    for (var i = 0; i < GR_LEVELS.length; i++) for (var j = 0; j < GR_LEVELS[i].units.length; j++)
      if (GR_LEVELS[i].units[j].id === id) return { level: GR_LEVELS[i], unit: GR_LEVELS[i].units[j] };
    return null;
  }
  function stateOf(unitId) {
    var p = HOOKS.getProgress(unitId);
    if (!p) return { key: "none", label: "未挑戦" };
    if (p.rate >= 1) return { key: "perfect", label: "完全制覇しました。" };
    if (p.rate >= CONFIG.PASS_RATE) return { key: "pass", label: "8割合格しました。" };
    return { key: "tried", label: "最高 " + Math.round(p.rate * 100) + "%" };
  }
  function coinBadge(value, big) {
    return h("span", { class: "coin-badge" + (big ? " big" : ""), "aria-label": CONFIG.POINT_NAME + " " + value + CONFIG.POINT_UNIT },
      [h("span", { class: "coin", html: '<img src="../img/ui/ui_coin.webp" alt="" style="width:100%;height:100%">' }), h("span", { class: "coin-num" }, [String(value)])].concat(CONFIG.POINT_UNIT ? [h("span", { class: "coin-unit" }, [CONFIG.POINT_UNIT])] : []));
  }
  function refreshPoints() {
    var box = document.getElementById("points"); if (!box) return;
    box.innerHTML = "";
    var ct = cityText(); if (ct) box.appendChild(h("span", { class: "city-badge", title: "単語トラベルで今いる都市" }, ["📍 " + ct]));
    box.appendChild(coinBadge(HOOKS.getPoints()));
    box.appendChild(h("span", { class: "coin-name" }, [CONFIG.POINT_NAME]));
  }
  function readyCount(u) { return HOOKS.questionCount ? HOOKS.questionCount(u) : (u.bank ? 1 : 0); }
  function focusMain() { app.focus({ preventScroll: true }); window.scrollTo(0, 0); }
  // 読み上げボタンの見た目（再生中の表示）
  function sayButton(content, text, kind, cls) {
    var b = h("button", { type: "button", class: "say " + (cls || ""), "aria-label": "読み上げ：" + text }, [content]);
    b.addEventListener("click", function () {
      b.classList.add("speaking"); setTimeout(function () { b.classList.remove("speaking"); }, 900);
      HOOKS.speak(text, { kind: kind });
    });
    return b;
  }
  // 英文の各単語をさわると、その単語だけが鳴る（文法の問題では文全体は読み上げない）。空欄（　）はそのまま
  function wordLine(line, cls) {
    var box = h("div", { class: "say words " + (cls || "") });
    String(line).split(/(\(　\))/).forEach(function (part) {
      if (part === "(　)") { box.appendChild(h("span", { class: "blank", "aria-label": "空欄" }, ["　"])); return; }
      part.split(/([A-Za-z][A-Za-z'’\-]*[A-Za-z]|[A-Za-z])/).forEach(function (bit, i) {
        if (!bit) return;
        if (i % 2 === 1) {
          var w = h("span", { class: "w", role: "button", tabindex: "0", "aria-label": "発音：" + bit }, [bit]);
          var go = function (e) { w.classList.add("speaking"); setTimeout(function () { w.classList.remove("speaking"); }, 600); HOOKS.speakWord ? HOOKS.speakWord(bit) : HOOKS.speak(bit, { kind: "word" }); };
          w.addEventListener("click", go);
          w.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); go(); } });
          box.appendChild(w);
        } else box.appendChild(document.createTextNode(bit));
      });
    });
    return box;
  }
  // 空欄つきの文を表示用ノードに
  function withBlank(line) {
    var parts = line.split("(　)"); var span = h("span");
    parts.forEach(function (p, i) { span.appendChild(document.createTextNode(p)); if (i < parts.length - 1) span.appendChild(h("span", { class: "blank", "aria-label": "空欄" }, ["　"])); });
    return span;
  }
  // 答え合わせ前の読み上げ用：空欄は読まない
  function speakableBeforeCheck(line) { return line.replace(/^[AB]: /, "").replace("(　)", "…"); }

  // 誤答解説「① … ② … ③ …」を項目ごとに分けて表示
  function steps(text) {
    var parts = String(text).split(/\s*(?=[②③])/);
    if (parts.length < 2) return h("p", null, [text]);
    return h("ul", { class: "fb-steps" }, parts.map(function (t) { return h("li", null, [t.trim()]); }));
  }


  /* ---------- バックミュージック ----------
     iPad（Safari）は、さわる操作のあとでないと音を出せません。
     「総復習をはじめる」か「音楽」ボタンをさわったときに鳴りはじめます。
     切れ目なくくり返すため、Web Audio でループさせます。
     読み上げ中は GR_BGM.duck() で小さくし、終わったら GR_BGM.unduck() でもどしてください。 */
  var BGM = window.GR_BGM = (function () {
    // 静かなピアノ曲「しずかなページ」
    var FILE = "assets/audio/shizukana-page.mp3", VOL = 0.22, DUCK = 0.06, KEY = "grammarReview_bgm";
    var ctx = null, gain = null, src = null, buffer = null, loading = null, on = true;
    try { on = localStorage.getItem(KEY) !== "off"; } catch (e) {}
    function load() {
      if (buffer) return Promise.resolve(buffer);
      if (loading) return loading;
      loading = fetch(FILE).then(function (r) { return r.arrayBuffer(); })
        .then(function (ab) { return new Promise(function (ok, ng) { ctx.decodeAudioData(ab, ok, ng); }); })
        .then(function (b) { buffer = b; return b; })
        .catch(function () { loading = null; });
      return loading;
    }
    function play() {
      if (!on || !FILE) return;
      try { if (window.TTLock && TTLock.quiet()) return; } catch (e) {}   // 平日 8:30〜15:40 は流さない
      var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
      if (!ctx) { ctx = new AC(); gain = ctx.createGain(); gain.gain.value = VOL; gain.connect(ctx.destination); }
      if (ctx.state === "suspended") ctx.resume();
      if (src) return;
      load().then(function (b) {
        if (!b || src || !on || document.hidden) return;
        try { if (window.TTLock && TTLock.quiet()) return; } catch (e) {}
        src = ctx.createBufferSource(); src.buffer = b; src.loop = true; src.connect(gain); src.start();
      });
    }
    function stop() { if (src) { try { src.stop(); } catch (e) {} src = null; } }
    try { if (window.TTLock) TTLock.onQuiet(stop); } catch (e) {}
    function set(v) {
      on = v; try { localStorage.setItem(KEY, v ? "on" : "off"); } catch (e) {}
      if (v) play(); else stop();
      document.querySelectorAll("[data-bgm]").forEach(function (b) { paint(b); });
    }
    function ramp(v) { if (gain) gain.gain.setTargetAtTime(v, ctx.currentTime, 0.15); }
    function paint(b) { b.setAttribute("aria-pressed", on ? "true" : "false"); b.textContent = on ? "♪ 音楽 ON" : "♪ 音楽 OFF"; }
    document.addEventListener("visibilitychange", function () {
      if (!ctx) return;
      if (document.hidden) ctx.suspend(); else if (on) ctx.resume();
    });
    return {
      play: play, stop: stop, set: set, isOn: function () { return on; },
      duck: function () { ramp(DUCK); }, unduck: function () { ramp(VOL); },
      button: function () {
        var b = h("button", { type: "button", class: "bgm-btn", "data-bgm": "1", onclick: function () { if (!on) { try { if (window.TTLock && TTLock.quiet()) TTLock.show(TTLock.bgmMessage); } catch (e) {} } set(!on); } });
        paint(b); return b;
      }
    };
  })();

  /* ---------- 画面：タイトル ---------- */
  function viewTitle() {
    var pts = HOOKS.getPoints(), tt = ttRead();
    var blocked = CONFIG.TT_ONLY && (!tt || !SESSION_WHO) && !CONFIG.DEMO;   // 確認用（DEMO）のときは、登録なしでも開ける
    return h("section", { class: "title-screen", "aria-label": "タイトル" }, [
      h("div", { class: "title-bg", "aria-hidden": "true", html: TITLE_BG }),
      h("div", { class: "title-sound" }, [BGM.button()]),
      // 単語トラベルへもどるボタン：単語トラベル最初の画面の「📘 英文法トラベル」と同じく、左上に小さく（黄色）。2026-12-13 上村先生
      // 12/22 上村先生：「単語トラベルへ」ではなく「ほかのトラベルへ」（押すと、ほかの6つのトラベルが並ぶ）
      h("a", { class: "tt-back tt-pill to-travels", href: "#", role: "button", "aria-label": "ほかのトラベルへ" }, ["🧳 ほかのトラベルへ"]),
      h("div", { class: "title-card" }, [
        h("p", { class: "title-en" }, ["GRAMMAR ", h("span", null, ["TRAVEL"])]),
        // 本と星のアイコンは、題名「英文法トラベル」の右に小さく（2026-12-13 上村先生：単語トラベルのようにシンプルに）
        h("h1", { class: "title-ja" }, [h("span", null, ["英文法トラベル"]), h("img", { class: "title-icon", src: "assets/icons/icon.svg", alt: "", width: 44, height: 44 })]),
        h("p", { class: "title-sub2" }, ["英文法を一気に総復習"]),
        h("p", { class: "title-sub" }, ["中学1年から準1級レベルまで"]),
        tt ? h("div", { class: "title-coins" }, [coinBadge(pts, true), h("span", null, [CONFIG.POINT_NAME])]) : null,
        // 12/22 上村先生：ポイントのすぐ下に、オレンジの「あなたの課題をこれで克服！！」
        // 12/22 21:21 上村先生：タイトル画面のオレンジの課題ボタンはいらない（上の小さいボタン kadaiTop だけ）

      ]),
      h("div", { class: "title-right" }, [
        tt ? sceneEl() : null,
        blocked ? h("p", { class: "gate-note", role: "alert" }, [tt ? "単語トラベルの「📘 英文法トラベル」ボタンから開いてね。" : "単語トラベルで「旅に出る」から登録すると使えるよ。"])
                : h("a", { class: "btn start", href: "#/levels", onclick: function () { BGM.play(); } }, ["▶ 総復習をはじめる"])
      ])
    ]);
  }
  // 背景は空と雲だけ（2026-12-13：題名カードを小さくしたら、うしろの英語の文字（the など）と星が見えてじゃまになったので消した）
  var TITLE_BG = '<svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#bfe9fb"/><stop offset="1" stop-color="#e9f7fd"/></linearGradient></defs><rect width="400" height="300" fill="url(#sky)"/><g fill="#ffffff" opacity=".85"><ellipse cx="70" cy="60" rx="46" ry="14"/><ellipse cx="96" cy="52" rx="26" ry="14"/><ellipse cx="320" cy="90" rx="52" ry="15"/><ellipse cx="346" cy="80" rx="28" ry="15"/><ellipse cx="230" cy="250" rx="70" ry="16"/></g></svg>';

  /* ---------- 画面：ホーム ---------- */
  function viewHome() {
    var wrap = h("div");
    // 12/22 19:24 上村先生：ホームの大きいオレンジの課題ボタンはいらない。上の小さいオレンジのボタン（kadaiTop）だけ。今の課題のようすと「つづける」は、課題の画面にある。
    wrap.appendChild(h("p", { class: "lead" }, ["レベルを選んで、苦手な文法の単元に挑戦しよう。正答率8割で合格、全問正解で完全制覇です。"]));
    var levels = h("div", { class: "levels" }); wrap.appendChild(levels);
    GR_LEVELS.forEach(function (lv) {
      var units = h("div", { class: "units" });
      lv.units.forEach(function (u) {
        var st = readyCount(u) ? stateOf(u.id) : { key: "none", label: "準備中" };
        var btn = h("button", { type: "button", class: "unit-btn is-" + st.key + (readyCount(u) ? "" : " is-empty"),
          "aria-label": u.title + "（" + st.label + "）", onclick: function () { location.hash = "#/unit/" + u.id; } },
          [h("span", { class: "unit-name" }, [u.title]), h("span", { class: "unit-state" }, [st.label])]);
        if (st.key === "pass") btn.appendChild(h("span", { class: "mark", html: ICONS.check }));
        if (st.key === "perfect") btn.appendChild(h("span", { class: "mark", html: ICONS.star }));
        var sb = unitSushiBtn(u);
        units.appendChild(h("div", { class: "unit-card" + (sb ? " has-sushi" : "") }, [btn, sb]));   // 単元ボタンとお寿司ボタンをならべる（入れ子にしない）
      });
      levels.appendChild(h("section", { class: "level", "aria-labelledby": "lv-" + lv.id }, [
        h("div", { class: "level-head" }, [
          h("span", { class: "level-icon", html: ICONS[lv.icon] }),   // 12/18 上村先生：お寿司はレベルの見出しではなく単元パネルへ。見出しはもとのアイコン
          h("div", null, [h("h2", { class: "level-title", id: "lv-" + lv.id }, [lv.title]), h("span", { class: "level-guide" }, ["目安：" + lv.guide])])
        ]), units]));
    });
    // 単語トラベルと同じ「ことばの部屋」（英語の級・中国語・ロシア語）へ
    // 単語トラベルと同じタイル。押すと単語トラベルのその画面を開く（記録・成績QRは単語トラベルのものをそのまま使う）
    var st = (window.TT && TT.get && TT.get()) || {};
    var tiles = [
      ["card", "💳", "会員カード", ""], ["map", "🗺️", "旅の地図", (st.city || 1) + " / 217都市"], ["alb", "📸", "旅のアルバム", ""],
      ["book", "📒", "ポイント通帳", ""], ["rep", "📮", "先生に報告", "報告QR"]
    ];
    if (window.TT && TT.isTester && TT.isTester()) tiles.splice(3, 0, ["allalb", "🗺️", "全都市アルバム", "先生だけ確認できます"]);
    wrap.appendChild(h("div", { class: "tt-tiles" }, tiles.map(function (t) {
      var href = t[0] === "kotoba" ? "../kotoba.html" : t[0] === "allalb" ? "../album-preview.html" : "../index.html";
      return h("a", { class: "kotoba-tile", href: href, "data-go": t[0] }, [h("span", { class: "ic" }, [t[1]]), h("b", null, [t[2]])].concat(t[3] ? [h("small", null, [t[3]])] : []));
    })));
    return wrap;
  }

  /* ---------- 画面：単元 ---------- */
  function viewUnit(id) {
    var f = findUnit(id); if (!f) return viewHome();
    var st = stateOf(id);
    var badgeCls = st.key === "perfect" ? "perfect" : st.key === "pass" ? "pass" : "none";
    var btns = h("div", { class: "row" });
    var size = readyCount(f.unit), sizes = CONFIG.SET_SIZES.filter(function (n) { return n <= size; });
    if (!size) sizes = [CONFIG.SET_SIZES[0]];
    sizes.forEach(function (n) {
      btns.appendChild(h("button", { type: "button", class: "btn", disabled: !size,
        onclick: function () { startSet(f.unit, n); } }, [n + "問に挑戦"]));
    });
    btns.appendChild(h("a", { class: "btn sub", href: "#/levels" }, ["単元一覧へもどる"]));
    return h("div", { class: "panel" }, [
      h("p", { class: "crumb" }, [f.level.title + "（目安：" + f.level.guide + "）"]),
      h("h1", { style: "margin:0 0 8px" }, [f.unit.title]),
      h("span", { class: "badge " + badgeCls }, [st.label]),
      f.unit.bank ? null : h("p", { class: "lead", style: "margin-top:12px" }, ["この単元の問題は準備中です。"]),
      btns
    ]);
  }

  /* ---------- 練習セット ---------- */
  var run = null; // {unit, qs, i, correct, answered}
  function startSet(unit, n) {
    HOOKS.loadQuestions(unit, n).then(function (qs) {
      if (!qs || !qs.length) return;
      run = { unit: unit, qs: qs, i: 0, correct: 0, earned: 0, answered: {}, id: String(Date.now()) + "-" + String(Math.random()).slice(2) };
      location.hash = "#/play";
    });
  }

  function viewPlay() {
    if (!run || !run.qs.length) { location.hash = "#/levels"; return h("div"); }
    var q = run.qs[run.i], total = run.qs.length;
    var root = h("div", { class: "panel" });
    root.appendChild(h("div", { class: "q-top" }, [
      h("div", { class: "progress", role: "progressbar", "aria-valuemin": 0, "aria-valuemax": total, "aria-valuenow": run.i + 1 },
        [h("span", { style: "width:" + ((run.i) / total * 100) + "%" })]),
      h("span", { class: "count" }, [(run.i + 1) + " / " + total])
    ]));
    // 横長（iPad）では 左＝問題文と解説、右＝選択肢とボタン の2列。縦長・スマホでは1列。
    var layout = h("div", { class: "q-layout" });
    var qbox = h("div", { class: "q-box" });
    var fbSlot = h("div", { class: "q-fb" });
    root.appendChild(layout);
    qbox.appendChild(h("p", { class: "instruction" }, [q.instructionJa, q.type === "reorder" ? null : h("span", { class: "hint" }, ["　単語をさわると、その単語の発音が聞けます"])]));

    // 本文・会話・問題文（タップで読み上げ。空欄は読まない）
    var sent = h("div", { class: "sentence-list" });
    if (q.context && q.type === "mc-reading") sent.appendChild(wordLine(q.context, "sentence"));
    else if (q.type === "reorder") sent.appendChild(h("div", { class: "say jp" }, [q.prompt]));
    else q.prompt.split("\n").forEach(function (line) { sent.appendChild(wordLine(line, "sentence")); });
    qbox.appendChild(sent);
    layout.appendChild(qbox);

    var area = h("div", { class: "q-area" }); layout.appendChild(area);
    var checkBtn = h("button", { type: "button", class: "btn", disabled: true }, ["答え合わせ"]);
    var answer = null;

    if (q.type === "reorder") {
      var line = h("div", { class: "answer-line", "aria-label": "並べた答え" });
      var bank = h("div", { class: "token-bank" });
      var placed = [];
      // 表示順はシャッフル（本実装でも同様に）
      var shown = q.tokens.slice().sort(function () { return Math.random() - .5; });
      function redraw() {
        line.innerHTML = ""; bank.innerHTML = "";
        placed.forEach(function (t, idx) {
          line.appendChild(h("button", { type: "button", class: "token placed", "aria-label": t.text + "（もどす）",
            onclick: function () { placed.splice(idx, 1); redraw(); } }, [t.text]));
        });
        shown.forEach(function (t) {
          if (placed.indexOf(t) >= 0) return;
          bank.appendChild(h("button", { type: "button", class: "token", onclick: function () { placed.push(t); redraw(); } }, [t.text]));   // 答えのカードは押しても読み上げない（2026-12-13）
        });
        answer = placed.map(function (t) { return t.id; });
        checkBtn.disabled = placed.length !== q.tokens.length;
      }
      area.appendChild(line); area.appendChild(bank); redraw();
    } else {
      var list = h("div", { class: "choices", role: "radiogroup", "aria-label": "選択肢" });
      var shownOpts = q.options.slice().sort(function () { return Math.random() - .5; }); // 並び順と正答は切りはなす
      shownOpts.forEach(function (o, k) {
        var card = h("div", { class: "choice", "data-id": o.id });
        // 選択肢をさわると、その選択肢を選ぶだけ（読み上げない）。答え合わせまでは何度でも選び直せる
        var main = h("button", { type: "button", class: "choice-main", role: "radio", "aria-checked": "false",
          onclick: function () {
            answer = o.id; checkBtn.disabled = false;
            list.querySelectorAll(".choice").forEach(function (c) { c.classList.toggle("selected", c === card); c.querySelector(".choice-main").setAttribute("aria-checked", c === card ? "true" : "false"); });
          } }, [h("span", { class: "choice-key" }, [String(k + 1)]), o.text]);
        card.appendChild(main); list.appendChild(card);
      });
      area.appendChild(list);
    }

    var actions = h("div", { class: "row q-actions" }, [checkBtn, h("a", { class: "btn sub", href: "#/unit/" + run.unit.id }, ["単元へもどる"])]);
    var vSlot = h("div", { class: "video-slot" }), vInfo = videoFor(q), vOpen = null;
    if (vInfo) {
      actions.appendChild(h("button", { type: "button", class: "btn sub video-btn", onclick: function () {
        if (vOpen) { vOpen.remove(); vOpen = null; return; }
        vOpen = videoPanel(vInfo, "この文法のミニ授業です。", q); vSlot.appendChild(vOpen);
        vOpen.scrollIntoView({ behavior: "smooth", block: "nearest" });
      } }, ["📺 ミニ授業を見る"]));
    }
    layout.appendChild(vSlot); layout.appendChild(fbSlot); layout.appendChild(actions);

    checkBtn.addEventListener("click", function () {
      if (staleNow()) return;   // 古い画面では採点しない（キーボードの Enter などからも、ここを通る）
      if (run.answered[q.id]) return;   // 同じ問題で2回ポイントがつかないように
      run.answered[q.id] = 1;
      var ok = HOOKS.check(q, answer);
      if (ok) { run.correct++; run.earned += HOOKS.awardCorrect(q) || 0; refreshPoints(); try { kadaiMarkOk(q.id); } catch (e) {} }
      checkBtn.disabled = true;
      area.querySelectorAll("button").forEach(function (b) { b.disabled = true; });
      if (q.type !== "reorder") area.querySelectorAll(".choice").forEach(function (c) {
        var id = c.getAttribute("data-id");
        if (id === q.answerOptionId) c.classList.add("correct");
        else if (id === answer) c.classList.add("wrong");
      });
      var fb = h("div", { class: "feedback " + (ok ? "ok" : "ng"), role: "status" }, [
        h("h3", null, [ok ? "正解！" : "おしい！"]),
        ok ? h("p", null, [q.explanationJa]) : steps(q.type === "reorder" ? (q.orderFeedbackJa || q.explanationJa) : (q.feedbackByOptionId[answer] || q.explanationJa)),
        h("p", { class: "label" }, ["完成した英文（単語をさわると発音）"]),
        wordLine(q.completedSentence, "completed"),
        h("p", { class: "label" }, ["日本語の意味"]),
        h("p", null, [q.translationJa])
      ]);
      if (!ok) root.classList.add("is-wrong");   // まちがえたときは問題文の欄を低くして、解説を見やすく
      if (!ok && vInfo) {   // まちがえたときは、対応するミニ授業を解説の下に出して、見るようにすすめる
        if (vOpen) { vOpen.remove(); vOpen = null; }
        var vb = actions.querySelector(".video-btn"); if (vb) vb.remove();   // 下の解説に出したので、ボタンは消す
        fb.appendChild(videoPanel(vInfo, "まちがえたときは、このミニ授業で確かめてから、次へ進もう。", q));
      }
      fbSlot.appendChild(fb);
      fb.scrollIntoView({ behavior: "smooth", block: "nearest" });
      var last = run.i >= run.qs.length - 1;
      var next = h("button", { type: "button", class: "btn", onclick: function () {
        if (last) location.hash = "#/result"; else { run.i++; render(); }
      } }, [last ? "結果を見る" : "次の問題"]);
      actions.insertBefore(next, actions.firstChild);
      checkBtn.remove(); next.focus();
    });
    return root;
  }

  /* ---------- 文法ミニ授業（動画）：その問題に対応する動画があるときだけ出す（2026-12-13 上村先生） ---------- */
  function videoFor(q) {
    var V = window.GR_VIDEOS; if (!V || !q) return null;
    var k = V.byQuestion[q.id]; return k == null ? null : V.videos[k];
  }
  function videoPanel(v, lead, q) {
    // 場面がいくつかある動画（仮定法など）は、その問題に合う場面から始める（12/29）。#t=秒 は、動画の決まった書き方
    var sc = q && window.GR_VIDEOS.sceneByQuestion && v.scenes ? window.GR_VIDEOS.sceneByQuestion[q.id] : 0, at = sc && v.scenes[sc - 1] ? "#t=" + v.scenes[sc - 1] : "";
    var vid = h("video", { class: "mini-video", src: (window.GR_VIDEOS.base || "") + v.src + at, controls: "", playsinline: "", "webkit-playsinline": "", preload: "metadata" });
    vid.addEventListener("play", function () { if (HOOKS.stopAudio) HOOKS.stopAudio(); BGM.duck(); });
    vid.addEventListener("pause", function () { BGM.unduck(); });
    vid.addEventListener("ended", function () { BGM.unduck(); });
    return h("div", { class: "mini-lesson" }, [
      h("p", { class: "mini-lead" }, [lead]),
      h("p", { class: "mini-title" }, ["📺 ミニ授業 " + v.n + "「" + v.title + "」（約" + v.sec + "秒）"]),
      vid
    ]);
  }

  /* ---------- 画面：結果 ---------- */
  var lastResult = null;
  function viewResult() {
    if (run) {
      var r = { unitId: run.unit.id, correct: run.correct, total: run.qs.length, runId: run.id };
      var extra = HOOKS.onSetFinished(r) || {};
      lastResult = { unit: run.unit, correct: r.correct, total: r.total, earned: extra.earnedPoints != null ? extra.earnedPoints : run.earned };
      run = null; refreshPoints();
    }
    if (!lastResult) { location.hash = "#/levels"; return h("div"); }
    setTimeout(function () { try { kadaiBonus(); } catch (e) {} }, 400);
    return resultPanel(lastResult);
  }
  function resultPanel(res) {
    var rate = res.total ? res.correct / res.total : 0;
    var kind = rate >= 1 ? "perfect" : rate >= CONFIG.PASS_RATE ? "pass" : "none";
    var msg = kind === "perfect" ? "完全制覇しました。" : kind === "pass" ? "8割合格しました。" : "あと少し！ 8割で合格です。";
    return h("div", { class: "panel result" }, [
      h("p", { class: "crumb" }, [res.unit.title]),
      h("p", { class: "score" }, [res.correct + " / " + res.total]),
      h("p", { class: "rate" }, ["正答率 " + Math.round(rate * 100) + "%"]),
      h("div", { class: "award " + kind }, [h("span", { html: ICONS[kind === "perfect" ? "medal" : kind === "pass" ? "pass" : "flag"] }), h("strong", null, [msg])]),
      h("p", { class: "earned" }, ["このセットで増えた" + CONFIG.POINT_NAME + "：", coinBadge("+" + res.earned)]),
      h("div", { class: "row", style: "justify-content:center" }, [
        res.unit.id === "kadai" ? h("button", { type: "button", class: "btn", style: "background:#f07c12", onclick: function () { kadaiStart(res.total); } }, ["つづける"]) : h("button", { type: "button", class: "btn", onclick: function () { startSet(res.unit, res.total); } }, ["もう一度"]),
        h("a", { class: "btn sub", href: "#/unit/" + res.unit.id }, [res.unit.id === "kadai" ? "課題へもどる" : "単元へもどる"]),
        h("a", { class: "btn sub", href: "#/levels" }, ["単元一覧へ"])
      ])
    ]);
  }

  /* ---------- あなたの課題をこれで克服！！（2026-12-22 上村先生） ----------
     漢字トラベル・単語トラベルと同じ考え方。押すと今の自分のようす＋質問 → 案内先から「あなたの課題」（約300問、まだ正解していない問題）を作る。
     ・得意 →「今習っている文法の8割以上がわかる？」わかる：今の単元（まだ8割合格していない最初の単元）から／わからない：1年の最初の単元（be動詞）から。
     ・苦手 →「どこからつまずいた？」（単元を順にえらぶ）→ そこから。苦手な子は、超かんたんな問題（basic・選ぶ問題・短い文）から順に出す。
     ・課題の問題を全部、1回ずつ正解したら、1回だけ 1500ポイント（すごい画面）。ふつうに自分で単元を選んだときは出ない。同じ課題で二度はもらえない。
     ・記録は英文法トラベルの保存場所（生徒ごと）の memory.kadai だけ（runtime.js の kadaiGet／kadaiPut）。tangoTravel_v1 には書かない。
     ・ポイントは、ふつうの正解と同じく tt_gram_log に1件（b:1500）足すだけ。単語トラベルを開くと、applyGrammarPoints が1回だけ受けとる（1件の上限なし）。
       ログに書いたあと、課題の「もらった」印の保存に失敗したら、ログから消してもとにもどす（二重にならない・消えない）。 */
  var KADAI_N = 300, KADAI_MIN = 100, KADAI_BONUS = 1500;
  var DIFF = { basic: 0, standard: 1, advanced: 2 };
  function kadaiOn() { return !!(HOOKS.kadaiGet && SESSION_WHO && ttRead()); }
  function kState() { return HOOKS.kadaiGet ? HOOKS.kadaiGet() : { cur: null, ok: {}, done: {} }; }
  function kSig(ids) { var t = ids.slice().sort().join(","), x = 0; for (var i = 0; i < t.length; i++) x = (x * 31 + t.charCodeAt(i)) >>> 0; return ids.length + ":" + x.toString(36); }
  function kLeft(k) { k = k || kState(); return k.cur ? k.cur.ids.filter(function (id) { return !k.ok[id]; }).length : 0; }
  function bankUnits() { var a = []; GR_LEVELS.forEach(function (lv) { lv.units.forEach(function (u) { if (u.bank && readyCount(u)) a.push(u); }); }); return a; }
  // 正解した問題を覚えておく（どの練習でも。課題の「あと◯問」に使う）。前からの正解は tt_gram_log に残っている分も使う
  function kadaiMarkOk(qid) {
    if (!kadaiOn() || !qid || staleNow()) return;
    var k = kState(); if (k.ok[qid]) return;
    k.ok = Object.assign({}, k.ok); k.ok[qid] = 1; HOOKS.kadaiPut(k);
  }
  function kOkFromLog(k) {
    var log = gJSON("tt_gram_log", []), ok = Object.assign({}, k.ok);
    (Array.isArray(log) ? log : []).forEach(function (e) { if (e && e.w === SESSION_WHO && e.id && !/^kadai:/.test(e.id)) ok[e.id] = 1; });
    return ok;
  }
  function kLoad(units) { return Promise.all(units.map(function (u) { return HOOKS.loadBank(u.bank).then(function (a) { return a.map(function (q, i) { return { q: q, u: u, i: i }; }); }); })); }
  // 課題を作る：start の単元から順に、まだ正解していない問題を集める。easy（苦手）のときは、かんたんな問題から
  function kadaiBuild(startId, easy) {
    var all = bankUnits(), si = Math.max(0, all.findIndex(function (u) { return u.id === startId; }));
    var k = kState(), ok = kOkFromLog(k), units = all.slice(si);
    return kLoad(units).then(function (lists) {
      var cand = [];
      lists.forEach(function (L, ui) {
        L.filter(function (x) { return !ok[x.q.id]; })
          .sort(function (a, b) { return (DIFF[a.q.difficulty] || 0) - (DIFF[b.q.difficulty] || 0) || a.i - b.i; })
          .forEach(function (x) { x.ui = ui; cand.push(x); });
      });
      if (easy) {   // 超かんたんから：むずかしさ → 選ぶ問題（並べかえはあと）→ 単元の順 → 短い文
        var shortLen = function (x) { return String(x.q.prompt || "").length; };
        var easyCut = cand.filter(function (x) { return x.ui < 4 || DIFF[x.q.difficulty] === 0; });   // つまずいた単元とその近く（4単元）を中心に
        cand = (easyCut.length >= KADAI_N ? easyCut : cand).sort(function (a, b) {
          return (DIFF[a.q.difficulty] || 0) - (DIFF[b.q.difficulty] || 0) || (a.q.type === "reorder") - (b.q.type === "reorder") || a.ui - b.ui || shortLen(a) - shortLen(b);
        });
      }
      var pick = cand.slice(0, KADAI_N), from = [];
      pick.forEach(function (x) { if (from.indexOf(x.u.title) < 0) from.push(x.u.title); });
      return { ids: pick.map(function (x) { return x.q.id; }), from: from, ok: ok };
    });
  }
  function kadaiBonus() {   // 全部こなしたら1回だけ
    if (staleNow()) return false;   // 登録が変わった・消された古い画面からは出さない
    if (!kadaiOn()) return false;
    var k = kState(), cur = k.cur; if (!cur || cur.doneAt || kLeft(k) > 0) return false;
    var sig = kSig(cur.ids), big = cur.ids.length >= KADAI_MIN && !k.done[sig];
    var log = gJSON("tt_gram_log", []); if (!Array.isArray(log)) log = [];
    var qid = "kadai:" + sig, q = Math.max(Date.now() * 100 + (gramSeq++ % 100), (log.length ? +log[log.length - 1].q || 0 : 0) + 1);
    if (big) {
      if (log.some(function (e) { return e && e.w === SESSION_WHO && e.id === qid; })) big = false;   // もう書いてある（念のため）
      else { log.push({ w: SESSION_WHO, q: q, b: KADAI_BONUS, id: qid }); try { localStorage.setItem("tt_gram_log", JSON.stringify(log.slice(-2000))); } catch (e) { return false; } }
    }
    var nk = { cur: Object.assign({}, cur, { doneAt: KT_today() }), ok: k.ok, done: Object.assign({}, k.done) }; nk.done[sig] = KT_today();
    if (!HOOKS.kadaiPut(nk)) {   // 印が保存できなかった → ログから消してもとにもどす
      if (big) try { var l2 = gJSON("tt_gram_log", []); localStorage.setItem("tt_gram_log", JSON.stringify((Array.isArray(l2) ? l2 : []).filter(function (e) { return !(e && e.id === qid && e.w === SESSION_WHO); }))); } catch (e) {}
      return false;
    }
    refreshPoints(); kadaiCelebrate(cur.ids.length, big); return true;
  }
  function KT_today() { var d = new Date(Date.now() + 9 * 3600e3); return d.toISOString().slice(0, 10); }
  /* コインがジャラジャラ落ちる＋ジャラジャラの音（約5秒）。12/22 上村先生「本当にジャラジャラ落として、音も5秒くらい」 */
  function coinShower(o, sec) {
    sec = sec || 5;
    var st = document.createElement("style");
    st.textContent = "@keyframes cfDrop{0%{transform:translate(0,-14vh) rotate(0)}85%{transform:translate(var(--dx),var(--y)) rotate(var(--r))}92%{transform:translate(var(--dx),calc(var(--y) - 3vh)) rotate(var(--r))}100%{transform:translate(var(--dx),var(--y)) rotate(var(--r))}}";
    o.appendChild(st);
    var n = 170;
    for (var i = 0; i < n; i++) {
      var e = document.createElement("div"); e.textContent = "🪙";
      var dur = 0.9 + (i * 7 % 10) / 10, delay = (i / n) * (sec - 0.9) + (i * 13 % 7) / 20;
      e.style.cssText = "position:absolute;top:0;left:" + ((i * 61) % 100) + "%;font-size:" + (30 + (i * 17) % 34) + "px;pointer-events:none;opacity:1;" +
        "--dx:" + (((i * 29) % 21) - 10) + "vw;--y:" + (78 + (i * 7) % 18) + "vh;--r:" + ((i * 97) % 720 - 360) + "deg;" +
        "transform:translate(0,-14vh);animation:cfDrop " + dur + "s cubic-bezier(.45,0,.9,.6) " + delay + "s forwards;filter:drop-shadow(0 2px 2px rgba(120,60,0,.45))";
      o.appendChild(e);
    }
  }
  document.addEventListener("pointerdown", function () { try { var A = window.AudioContext || window.webkitAudioContext; if (!A) return; coinJingle.ctx = coinJingle.ctx || new A(); if (coinJingle.ctx.state === "suspended") coinJingle.ctx.resume(); } catch (e) {} }, true);
  function coinJingle(sec, ctx) {
    sec = sec || 5;
    try {
      var A = window.AudioContext || window.webkitAudioContext; if (!A) return;
      var c = ctx || coinJingle.ctx || (coinJingle.ctx = new A());
      if (c.state === "suspended" && c.resume) c.resume();
      var t0 = c.currentTime + 0.05, master = c.createGain(); master.gain.value = 0.9; master.connect(c.destination);
      var len = Math.floor(c.sampleRate * 0.05), nb = c.createBuffer(1, len, c.sampleRate), d = nb.getChannelData(0);
      for (var j = 0; j < len; j++) d[j] = (Math.random() * 2 - 1) * Math.pow(1 - j / len, 3);
      var count = Math.round(sec * 26);
      for (var i = 0; i < count; i++) {
        var t = t0 + Math.pow(Math.random(), 1.15) * sec * 0.97, f = 2300 + Math.random() * 3200, v = 0.05 + Math.random() * 0.07;
        [1, 1.51, 2.27].forEach(function (m, k) {
          var os = c.createOscillator(), g = c.createGain();
          os.type = k ? "sine" : "triangle"; os.frequency.value = f * m;
          g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v / (k + 1), t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.09 + Math.random() * 0.12);
          os.connect(g); g.connect(master); os.start(t); os.stop(t + 0.25);
        });
        if (i % 2 === 0) {
          var ns = c.createBufferSource(), hp = c.createBiquadFilter(), ng = c.createGain();
          ns.buffer = nb; hp.type = "highpass"; hp.frequency.value = 3500 + Math.random() * 2500; ng.gain.value = 0.12 + Math.random() * 0.1;
          ns.connect(hp); hp.connect(ng); ng.connect(master); ns.start(t);
        }
      }
      master.gain.setValueAtTime(0.9, t0 + sec - 0.6); master.gain.linearRampToValueAtTime(0.0001, t0 + sec + 0.3);
    } catch (e) {}
  }
  function kadaiCelebrate(n, bonus) {   // すごい画面（漢字トラベルと同じ）
    var o = document.createElement("div"); o.setAttribute("role", "alertdialog");
    o.style.cssText = "position:fixed;inset:0;z-index:1000;display:flex;align-items:center;justify-content:center;overflow:hidden;background:radial-gradient(circle at 50% 40%,#fff6c9 0%,#ffb347 45%,#f07c12 75%,#b54a00 100%)";
    var st = document.createElement("style");
    st.textContent = "@keyframes ktFall{0%{transform:translateY(-12vh) rotate(0)}100%{transform:translateY(112vh) rotate(720deg)}}@keyframes ktPop{0%{transform:scale(.2);opacity:0}60%{transform:scale(1.12);opacity:1}100%{transform:scale(1)}}@keyframes ktGlow{0%,100%{text-shadow:0 0 18px #fff,0 0 40px #ffd700}50%{text-shadow:0 0 30px #fff,0 0 80px #ffea00}}@keyframes ktSpin{to{transform:rotate(360deg)}}";
    o.appendChild(st);
    var ray = document.createElement("div");
    ray.style.cssText = "position:absolute;width:180vmax;height:180vmax;left:50%;top:45%;margin:-90vmax 0 0 -90vmax;background:repeating-conic-gradient(rgba(255,255,255,.28) 0 10deg,transparent 10deg 20deg);animation:ktSpin 14s linear infinite";
    o.appendChild(ray);
    var bits = ["🎉", "🪙", "⭐", "✨", "🎊", "🏆", "💮"];
    for (var i = 0; i < 46; i++) { var e = document.createElement("div"); e.textContent = bits[i % bits.length];
      e.style.cssText = "position:absolute;top:0;left:" + (i * 37 % 100) + "%;font-size:" + (26 + (i * 13) % 30) + "px;animation:ktFall " + (2.6 + (i % 7) * 0.5) + "s linear " + ((i % 11) * 0.25) + "s infinite;pointer-events:none"; o.appendChild(e); }
    var c = document.createElement("div");
    c.style.cssText = "position:relative;z-index:2;text-align:center;color:#fff;padding:24px;animation:ktPop .9s ease-out both;max-width:92vw";
    c.innerHTML = '<div style="font-size:92px;line-height:1">🏆</div>' +
      '<div style="font-size:40px;font-weight:900;margin:8px 0;color:#8a2a00;animation:ktGlow 1.6s ease-in-out infinite">課題、ぜんぶ克服！！</div>' +
      '<div style="font-size:22px;font-weight:800;color:#5a2500;background:rgba(255,255,255,.85);border-radius:14px;padding:8px 14px;display:inline-block">' + n + '問を、ぜんぶ正解したよ。すごい！</div>' +
      (bonus ? '<div style="font-size:64px;font-weight:900;margin:14px 0 4px;color:#8a2a00;animation:ktGlow 1.2s ease-in-out infinite">🪙 +' + KADAI_BONUS + '</div>' +
        '<div style="font-size:18px;font-weight:800;color:#5a2500;background:rgba(255,255,255,.85);border-radius:12px;padding:6px 12px;display:inline-block">課題をやりきったボーナス！ 単語トラベルのポイントに入ります</div>' : '') +
      '<br><button class="btn" id="ktCelOk" style="margin-top:18px;font-size:22px;background:#f5b21b;color:#5a2500">やったね！ とじる</button>';
    o.appendChild(c); coinShower(o, 5); document.body.appendChild(o); coinJingle(5);
    o.querySelector("#ktCelOk").onclick = function () { o.remove(); };
  }
  var ORANGE = "background:#f07c12;color:#fff;border:none;border-radius:999px;font-weight:900;cursor:pointer";
  function kadaiTopBtn() {   // ヘッダーのポイントのとなり（上のほう）
    var tr = document.querySelector(".top-right"); if (!tr || document.getElementById("kadaiTop")) return;
    if (!kadaiOn()) return;
    var b = h("a", { id: "kadaiTop", href: "#/kadai", style: ORANGE + ";padding:7px 12px;font-size:14px;text-decoration:none;white-space:nowrap" }, ["📊 あなたの課題をこれで克服！！"]);
    tr.insertBefore(b, document.getElementById("points"));
  }
  function kadaiCard() {   // 単元一覧の上：今の課題のようす
    if (!kadaiOn()) return null;
    var k = kState(), cur = k.cur;
    var sub = !cur ? "自分のようすを見て、課題を決めよう（やりきったら 1500ポイント）" : cur.doneAt ? "課題（" + cur.ids.length + "問）をやりきった！ 新しい課題を作ろう" :
      "いまの課題：" + cur.ids.length + "問　あと " + kLeft(k) + " 問" + (cur.ids.length >= KADAI_MIN ? "・全部正解したら 1500ポイント" : "");
    var wrap = h("div", { style: "margin:0 0 14px" }, [
      h("a", { href: "#/kadai", style: ORANGE + ";display:block;text-align:center;padding:14px;border-radius:16px;font-size:22px;text-decoration:none" },
        ["📊 あなたの課題をこれで克服！！", h("small", { style: "display:block;font-size:14px;font-weight:700" }, [sub])])
    ]);
    if (cur && !cur.doneAt) wrap.appendChild(h("a", { href: "#/unit/kadai", class: "btn", style: "display:block;margin-top:8px;background:#fff3e3;color:#7a3b00;border:3px solid #f07c12;text-align:center" }, ["🔥 課題の問題を練習する（あと " + kLeft(k) + " 問）"]));
    return wrap;
  }
  // 今の自分のようす
  function kadaiStatus() {
    var us = bankUnits(), tried = [], weak = [], k = kState(), okN = Object.keys(kOkFromLog(k)).length;
    us.forEach(function (u) { var p = HOOKS.getProgress(u.id); if (p) { tried.push(u); if (p.rate < CONFIG.PASS_RATE) weak.push(u.title + "（" + Math.round(p.rate * 100) + "%）"); } });
    var pass = us.filter(function (u) { var p = HOOKS.getProgress(u.id); return p && p.rate >= CONFIG.PASS_RATE; }).length;
    return h("div", { class: "panel" }, [
      h("h2", { style: "margin:0 0 8px" }, ["📊 今の自分"]),
      h("p", { style: "font-size:18px;margin:4px 0" }, ["8割合格した単元：", h("b", { style: "font-size:24px" }, [String(pass)]), " / " + us.length + "　ためした単元：" + tried.length]),
      h("p", { style: "font-size:17px;margin:4px 0" }, ["正解したことのある問題：", h("b", null, [String(okN)]), "問"]),
      h("p", { style: "font-size:17px;margin:4px 0" }, ["まだ8割にとどいていない単元：", weak.length ? weak.slice(0, 6).join("、") : "なし"])
    ]);
  }
  function qBox(title, btns) { return h("div", { class: "panel" }, [h("p", { style: "font-size:21px;font-weight:800;margin:4px 0 12px" }, [title])].concat(btns)); }
  function bigBtn(label, fn, gray) { return h("button", { type: "button", class: "btn" + (gray ? " sub" : ""), style: "display:block;width:100%;margin:6px 0;font-size:20px", onclick: fn }, [label]); }
  function viewKadai() {
    var root = h("div");
    if (!kadaiOn()) { root.appendChild(h("p", { class: "lead" }, ["単語トラベルに登録している端末で使えます。"])); return root; }
    kadaiBonus();
    root.appendChild(h("h1", { style: "margin:0 0 10px;color:#c25e00" }, ["📊 あなたの課題をこれで克服！！"]));
    var k = kState();
    if (k.cur && !k.cur.doneAt) root.appendChild(h("div", { class: "panel", style: "border:3px solid #f07c12" }, [
      h("p", { style: "font-size:19px;font-weight:800;margin:0" }, ["🔥 いまの課題：" + k.cur.ids.length + "問　あと " + kLeft(k) + " 問（" + (k.cur.from || []).join("・") + "）"]),
      h("a", { href: "#/unit/kadai", class: "btn", style: "display:inline-block;margin-top:8px;background:#f07c12" }, ["課題の問題を練習する"])]));
    root.appendChild(kadaiStatus());
    var step = h("div"); root.appendChild(step);
    function show(el) { step.innerHTML = ""; step.appendChild(el); }
    function offer(startId, easy, lead) {
      show(h("div", { class: "panel" }, [h("p", null, ["課題を作っています…"])]));
      kadaiBuild(startId, easy).then(function (r) {
        var n = r.ids.length, cur = kState().cur;
        var box = h("div", { class: "panel", style: "background:linear-gradient(135deg,#fff3c4,#ffd56b);border:3px solid #f07c12;text-align:center" }, [
          h("p", { style: "font-size:19px;font-weight:800;margin:0 0 6px" }, [lead]),
          h("p", { style: "font-size:22px;font-weight:900;margin:4px 0" }, ["🔥 あなたの課題：「" + r.from.slice(0, 4).join("・") + (r.from.length > 4 ? "…" : "") + "」から、まだ正解していない問題 ", h("span", { style: "font-size:30px" }, [String(n)]), " 問"]),
          n >= KADAI_MIN ? h("p", { style: "font-size:20px;font-weight:900;margin:4px 0" }, ["ぜんぶ正解したら、ボーナス ", h("span", { style: "font-size:28px" }, ["🪙" + KADAI_BONUS]), " ポイント！"]) :
            h("p", { style: "font-size:16px;font-weight:700" }, [n ? "もう少しで全部だね！（100問より少ない課題は、ボーナスはありません）" : "ここからの問題は、もう全部正解しています。すごい！"]),
          h("p", { style: "font-size:15px;font-weight:700;margin:4px 0" }, ["1問ずつのポイントとは別に、1回だけもらえます。ポイントは単語トラベルに入ります。"])
        ]);
        if (n) box.appendChild(h("button", { type: "button", class: "btn", style: "background:#f07c12;font-size:20px;margin-top:8px", onclick: function () {
          if (cur && !cur.doneAt && kLeft() > 0 && !confirm("今の課題（あと" + kLeft() + "問）をやめて、新しい課題にしますか？")) return;
          var st = kState(), nk = { cur: { ids: r.ids, at: KT_today(), from: r.from, easy: !!easy }, ok: r.ok, done: st.done };
          if (!HOOKS.kadaiPut(nk)) { alert("保存できませんでした。もう一度ためしてね。"); return; }
          location.hash = "#/unit/kadai";
        } }, ["🔥 この課題にする"]));
        show(box);
      });
    }
    var us = bankUnits();
    function cur1() { var u = us.find(function (x) { var p = HOOKS.getProgress(x.id); return !(p && p.rate >= CONFIG.PASS_RATE); }); return u || us[0]; }
    show(qBox("しつもん①　あなたは、英文法が得意ですか？ 苦手ですか？", [
      bigBtn("😊 得意", function () {
        var c = cur1();
        show(qBox("しつもん②　今習っている文法の8割以上が、わかりますか？", [
          bigBtn("✍️ わかる", function () { offer(c.id, false, "すごい！ 今の単元「" + c.title + "」から進めよう。"); }),
          bigBtn("🤔 そこまではわからない", function () { offer(us[0].id, false, "だいじょうぶ。1年の最初の単元「" + us[0].title + "」から、少しずつ進めよう。"); }, true)
        ]));
      }),
      bigBtn("😣 苦手", function () {
        var list = us.filter(function (u) { return /^L[12]$/.test(findUnit(u.id).level.id); });
        show(qBox("しつもん②　どこからつまずきましたか？（いちばん最初に「わからない」と思った単元をえらぼう）",
          [h("div", { style: "display:grid;grid-template-columns:repeat(auto-fill,minmax(160px,1fr));gap:8px" }, list.map(function (u) {
            return h("button", { type: "button", class: "btn sub", style: "font-size:18px", onclick: function () { offer(u.id, true, "だいじょうぶ。「" + u.title + "」の、超かんたんな問題から1つずつやろう。"); } }, [u.title]);
          }))]));
      }, true)
    ]));
    return root;
  }
  function viewKadaiUnit() {
    var k = kState(), cur = k.cur;
    if (!kadaiOn() || !cur) { location.hash = "#/kadai"; return h("div"); }
    kadaiBonus();
    var left = cur.ids.filter(function (id) { return !k.ok[id]; });
    var btns = h("div", { class: "row" });
    [10, 20].forEach(function (n) { btns.appendChild(h("button", { type: "button", class: "btn", style: "background:#f07c12", disabled: !left.length, onclick: function () { kadaiStart(n); } }, [n + "問に挑戦"])); });
    btns.appendChild(h("a", { class: "btn sub", href: "#/kadai" }, ["課題の画面へ"]));
    btns.appendChild(h("a", { class: "btn sub", href: "#/levels" }, ["単元一覧へ"]));
    return h("div", { class: "panel" }, [
      h("p", { class: "crumb" }, ["📊 あなたの課題をこれで克服！！"]),
      h("h1", { style: "margin:0 0 8px" }, ["🔥 あなたの課題（" + cur.ids.length + "問）"]),
      h("p", { style: "font-size:20px;font-weight:800" }, [cur.doneAt ? "🎉 やりきった！" : "あと " + left.length + " 問"]),
      h("div", { class: "progress" }, [h("span", { style: "width:" + Math.round(100 * (cur.ids.length - left.length) / cur.ids.length) + "%" })]),
      cur.ids.length >= KADAI_MIN && !cur.doneAt ? h("div", { style: "background:linear-gradient(135deg,#fff3c4,#ffd56b);border:3px solid #f07c12;border-radius:16px;padding:12px;margin:10px 0;text-align:center;font-size:20px;font-weight:900" },
        ["🔥 課題の問題を全部正解したら、ボーナス 🪙" + KADAI_BONUS + " ポイント！"]) : null,
      h("p", { class: "lead" }, ["まだ正解していない問題から、順に出ます。" + (cur.easy ? "かんたんな問題からです。" : "")]),
      btns
    ]);
  }
  function kadaiStart(n) {
    var k = kState(), cur = k.cur; if (!cur) return;
    var want = cur.ids.filter(function (id) { return !k.ok[id]; }).slice(0, n), set = {};
    want.forEach(function (id) { set[id] = 1; });
    var banks = {}; want.forEach(function (id) { var m = id.match(/grammar-([A-Z]\d+)-/); if (m) banks[m[1]] = 1; });
    Promise.all(Object.keys(banks).map(function (b) { return HOOKS.loadBank(b); })).then(function (lists) {
      var byId = {}; lists.forEach(function (L) { L.forEach(function (q) { byId[q.id] = q; }); });
      var qs = want.map(function (id) { return byId[id]; }).filter(Boolean);
      if (!qs.length) return;
      run = { unit: { id: "kadai", title: "あなたの課題", bank: null }, qs: qs, i: 0, correct: 0, earned: 0, answered: {}, id: String(Date.now()) + "-" + String(Math.random()).slice(2) };
      location.hash = "#/play";
    });
  }
  /* ---------- 画面の切りかえ ---------- */
  /* 12月15日（火）3時（日本時間）から、iPadのSafariで直接開いたときは使えない（単語トラベルと同じ決まり）。
     ホーム画面の単語トラベルのアイコンから入ったときと、先生の確認用番号の端末は、今までどおり使える */
  var GATE_AT = Date.UTC(2026, 11, 14, 18, 0, 0);
  function iconGate() {
    var ua = navigator.userAgent;
    var ipad = /iPad/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
    var icon = !!(window.navigator.standalone || (window.matchMedia && matchMedia("(display-mode: standalone)").matches));
    var tester = false; try { tester = !!(window.TT && TT.isTester && TT.isTester()); } catch (e) {}
    return ipad && !icon && Date.now() >= GATE_AT && !tester;
  }
  function viewGate() {
    var d = document.createElement("section"); d.className = "card";
    d.style.cssText = "max-width:600px;margin:24px auto;text-align:center;line-height:1.8";
    d.innerHTML = '<div style="font-size:22px;font-weight:900;color:#b42323">⚠️ ここからは開けません</div>' +
      '<p style="font-size:17px;margin:10px 0">12月15日（火）から、英文法トラベルは、<b>ホーム画面の「単語トラベル」のアイコン</b>から開いてください。<br>アイコンから単語トラベルを開き、最初の画面の「📘 英文法トラベル」を押すと使えます。</p>' +
      '<a class="btn start" href="../index.html" style="display:inline-block;margin-top:6px">アイコンの作り方を見る（単語トラベルへ）</a>';
    return d;
  }
  function render() {
    if (iconGate()) {
      if (HOOKS.stopAudio) HOOKS.stopAudio();
      BGM.stop(); var bs = document.getElementById("bgmSlot"); if (bs) bs.innerHTML = "";   // 音楽ボタンも出さない
      document.body.classList.remove("on-title"); app.innerHTML = ""; app.appendChild(viewGate()); return;
    }
    var hash = location.hash || "#/", view;
    if (CONFIG.TT_ONLY && !ttRead() && !CONFIG.DEMO && hash !== "#/") { location.replace("#/"); hash = "#/"; }
    var m = hash.match(/^#\/unit\/([\w-]+)/);
    if (m && m[1] === "kadai") view = viewKadaiUnit();
    else if (hash === "#/kadai") view = viewKadai();
    else if (m) view = viewUnit(m[1]);
    else if (hash === "#/play") view = viewPlay();
    else if (hash === "#/result") view = viewResult();
    else if (hash === "#/levels") view = viewHome();
    else view = viewTitle();
    document.body.classList.toggle("on-title", view.classList.contains("title-screen"));
    app.innerHTML = ""; app.appendChild(view); refreshPoints(); focusMain();
  }
  window.addEventListener("hashchange", function () { if (HOOKS.stopAudio) HOOKS.stopAudio(); render(); });

  /* ---------- 確認用（ダミーの達成状態） ---------- */
  if (CONFIG.DEMO) {
    var bar = document.getElementById("demoBar"); bar.hidden = false;
    bar.addEventListener("click", function (e) {
      var v = e.target.getAttribute && e.target.getAttribute("data-demo"); if (!v) return;
      if (v === "reset") { memory.progress = {}; lastResult = null; location.hash = "#/levels"; render(); return; }
      var u = GR_LEVELS[0].units[v === "80" ? 0 : 1];
      var total = 10, correct = v === "80" ? 8 : 10;
      var extra = HOOKS.onSetFinished({ unitId: u.id, correct: correct, total: total }) || {};
      lastResult = { unit: u, correct: correct, total: total, earned: extra.earnedPoints || 0 };
      location.hash = "#/result"; render();
    });
  }

  document.getElementById("pointNote").textContent = "正解すると、単語トラベルのポイントが増えます。";
  var slot = document.getElementById("bgmSlot"); if (slot && !iconGate()) slot.appendChild(BGM.button());
  // どこかを最初にさわったときにも鳴らしはじめる（iPad の決まりに合わせる）
  document.addEventListener("pointerdown", function once() { if (iconGate()) return; BGM.play(); document.removeEventListener("pointerdown", once); });
  // 12/22 上村先生：「ほかのトラベルへ」を押すと、ほかの6つのトラベルが並ぶ（単語・漢字・理科・歴史・地理・公民。今いる英文法はのせない）
  function showTravels() {
    if (document.getElementById("tvBox")) return;
    var L = [["🌏 単語トラベル", "../index.html", "#f0a919", "#3a2600", "tt-back"], ["✍️ 漢字トラベル", "/kanji-travel/", "#7b4fc9"], ["🔬 理科トラベル", "/rika-travel/", "#2f9e62"],
      ["🏺 歴史トラベル", "/rekishi-travel/", "#8a2a3a"], ["🗺️ 地理トラベル", "/chiri-travel/", "#1f6f8b"], ["🏛️ 公民トラベル", "/koumin-travel/", "#c8661c"]];
    var o = document.createElement("div"); o.id = "tvBox"; o.setAttribute("role", "dialog"); o.setAttribute("aria-label", "ほかのトラベル");
    o.style.cssText = "position:fixed;inset:0;z-index:9999;background:rgba(10,20,40,.6);display:flex;align-items:center;justify-content:center;padding:16px";
    o.innerHTML = '<div style="background:#fff;border-radius:18px;padding:20px;width:min(92vw,440px);max-height:90vh;overflow:auto;box-shadow:0 10px 30px rgba(0,0,0,.25)">' +
      '<div style="font-size:22px;font-weight:900;margin-bottom:12px;color:#1a2340">🧳 ほかのトラベル</div>' +
      L.map(function (x) { return '<a class="' + (x[4] || "") + '" href="' + x[1] + '" style="display:block;text-align:center;text-decoration:none;font-size:19px;font-weight:900;padding:14px;margin:0 0 10px;border-radius:14px;background:' + x[2] + ';color:' + (x[3] || "#fff") + '">' + x[0] + '</a>'; }).join("") +
      '<button type="button" id="tvBack" style="display:block;width:100%;font-size:18px;font-weight:800;padding:12px;border:0;border-radius:14px;background:#e7ebf2;color:#1a2340;cursor:pointer">もどる</button></div>';
    document.body.appendChild(o);
    var close = function () { document.removeEventListener("keydown", key); o.remove(); };
    var key = function (e) { if (e.key === "Escape") close(); };
    document.addEventListener("keydown", key);
    o.querySelector("#tvBack").onclick = close; o.onclick = function (e) { if (e.target === o) close(); };
    try { o.querySelector("a").focus(); } catch (e) {}
  }
  document.addEventListener("click", function (e) {
    var t = e.target.closest && e.target.closest("a.to-travels");
    if (t) { e.preventDefault(); showTravels(); }
  });
  // 単語トラベルへもどるときは、最初の画面ではなく単語トラベルのホームへ（単語トラベルの tt_back のしくみ）
  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest("a.tt-back, a.kotoba-tile");
    if (a) try { var g = a.getAttribute("data-go"); sessionStorage.setItem("tt_back", g && /^(card|map|alb|book|rep)$/.test(g) ? "go:" + g : g === "kotoba" || g === "allalb" ? "gram" : "home"); if (g === "kotoba") sessionStorage.setItem("tt_kfrom", "gram"); } catch (x) {}
  });
  try { if (!iconGate()) kadaiTopBtn(); } catch (e) {}
  refreshPoints(); render();
})();
