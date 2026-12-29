/* 人生 分かれ道ゲーム：画面
   ・コインを使うのは「新しい人生を始める」ときの1回だけ（単語トラベルの TT.spend。平日の昼間のきまりは spendlock.js が見る）。
   ・とちゅうの記録とアルバムは、この端末の localStorage "tt_wakare_v1" に入れる。単語トラベルの成績・報告QR・引っ越しQRには入れない。
   ・本名・出席番号は、ゲームの中では使わない。 */
(function () {
  var WHY = "ゲーム：人生 分かれ道ゲーム";
  var TTKEY = "tangoTravel_v1";   // 単語トラベルの記録の保存先（読むだけ。書くのは TT.spend と TT.save にまかせる）
  var L = window.WKL, KEY = "tt_wakare_v1", COST = (window.TT && TT.C && TT.C.WAKARE_COST) || 100;
  var $ = function (id) { return document.getElementById(id); };
  var face = function (i, small) { return '<img class="fc' + (small ? " s" : "") + '" src="img/f' + (i < 9 ? "0" : "") + (i + 1) + '.webp" alt="">'; };   // 10人の顔（絵）
  var esc = function (s) { return String(s).replace(/[&<>"']/g, function (c) { return {"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"}[c]; }); };
  var num = function (n) { return Math.round(n).toLocaleString("ja-JP"); };
  /* 保存の形：{v:2, u:{ "番号": {life, album} }}。同じ端末で番号が変わっても（番号の直し・登録のし直し）、前の番号の続きやアルバムは出さない。
     番号は、もともとこの端末の単語トラベルの記録に入っているもの。ここから外へは送らない。 */
  var me = function () { try { return String(TT.curNum() || ""); } catch (e) { return ""; } };
  /* ---------- ほかの画面（別のタブ）で記録が変わったとき ----------（12/29 チャットさんの点検 3回目）
     この画面は、開いたときの記録をメモリに持っている。開いたまま、別のタブで練習してポイントがふえたあとに、ここで書きこむと、
     古い記録で上書きして、ふえたポイントを消してしまう。そこで、書きこむ直前に、保存されている中身と、この画面が持っている中身が同じかを見る。ちがっていたら、何も書かずに「読みこみ直す」を出す（単語トラベルの記録も、このゲームの記録も）。 */
  var rawGet = function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } };
  try { if (window.TT && TT.get) TT.get(); } catch (e) {}
  var SEEN_WK = rawGet(KEY), dead = false;
  // 単語トラベルの記録：「保存されている中身」と「この画面がメモリに持っている中身」が同じか（同じでなければ、この画面は古い）
  var ttChanged = function () { try { var r = rawGet(TTKEY); if (r === null) return false; return JSON.stringify(JSON.parse(r)) !== JSON.stringify(TT.get()); } catch (e) { return true; } };
  var wkChanged = function () { return rawGet(KEY) !== SEEN_WK; };
  function staleStop() {
    dead = true; busy = false;
    try { $("sheet").hidden = true; $("age").hidden = true; $("dots").hidden = true; $("statBtn").hidden = true; } catch (e) {}
    $("app").innerHTML = '<div class="card"><div class="big">🔄</div><h1>読みこみ直してね</h1><p class="q">ほかの画面で、記録が新しくなりました。\nこの画面は古いので、ここからは進めません。コインも記録も、へっていません。</p><button class="btn" id="rl2">読みこみ直す</button></div>';
    $("rl2").onclick = function () { location.reload(); };
  }
  var app = $("app"), ALL = loadAll(), D = mine(), busy = false;
  SEEN_WK = rawGet(KEY);
  function loadAll() { try { var x = JSON.parse(localStorage.getItem(KEY)); if (x && x.v === 2 && x.u) return x; } catch (e) {} return {v: 2, u: {}}; }
  function mine() {
    var k = me(), d = ALL.u[k] || {life: null, album: []};
    /* 「始める」のとちゅうで止まった記録（paid:0）の後しまつ（12/29 チャットさんの点検で2回直した）
       端末に本当に保存されているコインの記録を見て、3つに分ける。
        1) この開始の支払いが、保存されている → 支払いずみ。続きから遊べる（コインだけ消えることがない）
        2) 記録を始める前までさかのぼれて、支払いがない → 支払いの前に止まった。その人生はなかったことにして、前の人生にもどす（コインはへっていない）
        3) 記録が古すぎて、くらべられない → 支払いずみにもしないし、消しもしない。「とっておく」（holds）に足して、前の人生にもどす。
           次に開くたびに、もう一度たしかめる。たしかめられたら 1) か 2) にする。 */
    var ch = false;
    if (d.life && d.life.paid === 0) {
      var pf = proof(d.life);
      if (pf === "yes") d.life.paid = 1;
      else if (pf === "no") d.life = d.prev || null;
      else { d.holds = (d.holds || []).concat([d.life]); d.life = d.prev || null; }   // とっておくものは、いくつでも持てる（前のものを上書きしない）
      delete d.prev; ch = true;
    }
    if (d.hold) { d.holds = (d.holds || []).concat([d.hold]); delete d.hold; ch = true; }   // 第5版の形（1つだけ）からの引きつぎ
    if (d.holds) {
      var keep = [];
      d.holds.forEach(function (h) {
        var ph = proof(h);
        if (ph === "no") { ch = true; return; }
        if (ph === "yes" && (!d.life || d.life.done)) { d.life = h; d.life.paid = 1; ch = true; return; }
        keep.push(h);
      });
      if (keep.length) d.holds = keep; else delete d.holds;
    }
    if (ch) { ALL.u[k] = d; try { localStorage.setItem(KEY, JSON.stringify(ALL)); } catch (e) {} }
    return d;
  }
  /* ---------- 支払いの証こ ----------
     日づけや残高が「たまたま同じ」ことは、証こにしない（チャットさんの再現 1）。使うのは次の2つだけ。
      ・印：コインを使った直後に、その1行に、この開始だけの番号（sid）をつける（wk）。記録が何行ふえても、300行のこっているあいだは見つかる（再現 2）
      ・場所：「始める」の直前にいちばん新しかった行（top）の、すぐ次に書かれた行が、このゲームの−100の行であること
        （①の保存と②の支払いのあいだに、ほかの行が書かれることはない）
     見るのは、メモリの中ではなく、端末に本当に保存されている記録（再現 3：単語トラベルの保存だけ失敗したとき、支払いずみにしない） */
  function disk() { try { var x = JSON.parse(localStorage.getItem(TTKEY)); return x && Array.isArray(x.book) ? x : null; } catch (e) { return null; } }
  function ekey(e) { return e ? JSON.stringify([e.d, e.t, e.n, e.b, e.wk || ""]) : ""; }
  function isPay(e, sid) { return !!e && e.t === WHY && e.n === -COST && (e.wk === sid || e.wk === undefined); }
  // 返すもの："yes"＝支払いが保存されている／"no"＝支払っていない／"unknown"＝くらべられない
  function proof(life) {
    try {
      if (window.TT && TT.isTester && TT.isTester()) return "yes";   // 先生は0コインで、コインの記録がつかない
      var x = disk(); if (!x) return "unknown";
      var book = x.book, i;
      for (i = 0; i < book.length; i++) if (book[i] && book[i].wk === life.sid) return "yes";
      if (life.top === "") { if (book.length >= 300) return "unknown"; i = book.length; }
      else { for (i = 0; i < book.length; i++) if (ekey(book[i]) === life.top) break; if (i >= book.length) return "unknown"; }
      return i > 0 && isPay(book[i - 1], life.sid) ? "yes" : "no";
    } catch (e) { return "unknown"; }
  }
  function save() {
    if (dead) return false;
    if (wkChanged()) { staleStop(); return false; }   // 別のタブで、このゲームが進んだ。古い人生で上書きしない
    var ok = false;
    try { var k = me(); if (!k) return false; ALL.u[k] = D; localStorage.setItem(KEY, JSON.stringify(ALL)); ok = localStorage.getItem(KEY) !== null; } catch (e) { ok = false; }
    SEEN_WK = rawGet(KEY); return ok;
  }
  var tester = function () { try { return !!(window.TT && TT.isTester && TT.isTester()); } catch (e) { return false; } };
  var registered = function () { try { return !!(window.TT && TT.get && TT.get() && TT.curNum && TT.curNum()); } catch (e) { return false; } };
  var coins = function () { try { return TT.get().points; } catch (e) { return 0; } };
  function show(html) { if (dead) return; app.innerHTML = html; window.scrollTo(0, 0); }
  function chrome(on) {
    var life = D.life;
    $("age").hidden = !on; $("dots").hidden = !on; $("statBtn").hidden = !on;
    if (!on || !life) { document.body.style.background = ""; return; }
    $("age").textContent = life.age + "歳";
    $("dots").innerHTML = WK_STAGES.map(function (s, i) { return '<i class="' + (i < life.st ? "on" : i === life.st ? "now" : "") + '" title="' + esc(s.n) + '"></i>'; }).join("");
    document.body.style.background = WK_STAGES[life.st].bg; document.body.style.backgroundAttachment = "fixed";
  }
  function gainsHTML(g) {
    if (!g || !g.length) return "";
    var m = {}; g.forEach(function (x) { m[x[0]] = (m[x[0]] || 0) + x[1]; });
    return '<div class="gains">' + Object.keys(m).map(function (k) { return '<span class="gain">' + esc(L.NAME[k]) + " ＋" + num(m[k]) + "</span>"; }).join("") + "</div>";
  }
  function statsHTML(s) {
    var mx = 1; L.KEYS.forEach(function (k) { mx = Math.max(mx, s[k]); });
    return L.KEYS.map(function (k, i) { return '<div class="stat' + (i >= 5 ? " soft" : "") + '"><span>' + esc(L.NAME[k]) + '</span><i><u style="width:' + Math.max(3, Math.round(Math.sqrt(s[k] / mx) * 100)) + '%"></u></i><em>' + num(s[k]) + "</em></div>"; }).join("");
  }
  function sheet(html) { $("sheetin").innerHTML = html; $("sheet").hidden = false; }
  function closeSheet() { $("sheet").hidden = true; $("sheetin").innerHTML = ""; }
  $("sheet").onclick = function (e) { if (e.target === $("sheet")) closeSheet(); };
  $("statBtn").onclick = function () {
    if (!D.life) return; var c = WK_CHARS[D.life.ch];
    sheet('<h2>' + face(D.life.ch, 1) + esc(c.n) + "（" + D.life.age + "歳）の力</h2><p class=\"sub\">力は、へりません。青は教科、オレンジは教科ではない力です。</p>" + statsHTML(D.life.s) + '<button class="btn gray" id="shx">とじる</button>');
    $("shx").onclick = closeSheet;
  };

  /* ---------- はじめの画面 ---------- */
  function home() {
    chrome(false);
    var life = D.life, h = "";
    if (!registered()) { show('<div class="card"><div class="big">🧭</div><h1>人生 分かれ道ゲーム</h1><p class="q">先に、単語トラベルで出席番号を登録してね。</p><a class="btn" href="../../index.html">単語トラベルへ</a></div>'); return; }
    if (tester()) h += '<div class="note">先生の確認用の番号です。コインを使わずに、何回でもためせます。</div>';
    if (D.holds && D.holds.length) h += '<div class="note">前に始めようとした人生が' + D.holds.length + 'つ、とってあります。コインを使ったかどうか、記録が古くて確かめられませんでした。先生に知らせてね。<br><button class="btn gray" id="hx" style="margin-top:8px">とってある人生を消す</button></div>';
    h += '<div class="card"><img class="hero" src="img/cover.webp" alt=""><h1>人生 分かれ道ゲーム</h1>' +
      '<p class="q" style="text-align:center">生まれてから、30歳まで。\nどの道を行くかは、きみが決める。</p>' +
      '<p class="sub">・分かれ道は、自分でえらぶ。とちゅうで道を変えてもいい。<br>・力は、へらない。失敗しても、何かの力がふえる。<br>・仕事の試験と面接だけは、ルーレット。力が大きいほど、受かりやすい。<br>・1回は、15分くらい。とちゅうでやめても、つづきから遊べる。</p>';
    if (life && !life.done) h += '<button class="btn gold" id="cont">つづきから（' + esc(WK_CHARS[life.ch].n) + "・" + life.age + '歳）</button><button class="btn gray" id="new">この人生をやめて、新しい人生を始める（' + (tester() ? "先生は0" : COST) + "コイン）</button>";
    else h += '<button class="btn gold" id="new">新しい人生を始める（' + (tester() ? "先生は0" : COST) + "コイン）</button>";
    h += '<p class="sub" style="text-align:center;margin:10px 0 0">今のコイン：' + num(coins()) + "</p></div>";
    if (D.album.length) h += '<div class="card"><h2>📔 これまでの人生（' + D.album.length + '）</h2><div class="album">' + D.album.slice(0, 30).map(function (a) { return "<div><b>" + esc(a.ic) + " " + esc(a.ch) + "</b>　" + esc(a.type) + "<br>" + esc(a.job) + "　<span class=\"sub\">" + esc(a.d) + "</span></div>"; }).join("") + "</div></div>";
    show(h);
    if ($("cont")) $("cont").onclick = play;
    if ($("hx")) $("hx").onclick = function () { sheet('<h2>とってある人生（' + D.holds.length + 'つ）を、消しますか？</h2><p>消すと、もとにもどせません。コインは、ふえもへりもしません。</p><button class="btn" id="hy">消す</button><button class="btn gray" id="hn">消さない</button>'); $("hy").onclick = function () { closeSheet(); delete D.holds; save(); home(); }; $("hn").onclick = closeSheet; };
    $("new").onclick = function () {
      if (life && !life.done) { sheet('<h2>今の人生を、やめますか？</h2><p>とちゅうの人生は消えて、新しい人生が始まります（' + (tester() ? "先生は0" : COST) + 'コイン）。</p><button class="btn" id="sy">やめて、新しく始める</button><button class="btn gray" id="sn">やめない</button>'); $("sy").onclick = function () { closeSheet(); pickChar(); }; $("sn").onclick = closeSheet; }
      else pickChar();
    };
  }
  function pickChar() {
    chrome(false); var sel = -1, started = false;   // started：1回始まったら、同じボタンが何回押されても、もうコインを使わない
    var draw = function () {
      show('<div class="card"><h1>だれの人生を歩く？</h1><p class="sub" style="text-align:center">生まれたときは、みんな合計100。ちがうのは、分け方だけ。</p><div class="chars">' +
        WK_CHARS.map(function (c, i) { return '<button class="ch' + (i === sel ? " sel" : "") + '" data-i="' + i + '"><span>' + face(i) + "</span><b>" + esc(c.n) + "</b><small>" + esc(c.good) + "が得意</small></button>"; }).join("") + "</div>" +
        (sel >= 0 ? '<div style="margin-top:12px"><h2>' + face(sel, 1) + esc(WK_CHARS[sel].n) + "の、生まれたときの力</h2>" + statsHTML(WK_CHARS[sel].s) + '<button class="btn gold" id="go">' + esc(WK_CHARS[sel].n) + "で始める（" + (tester() ? "先生は0" : COST) + "コイン）</button></div>" : "") +
        '<button class="btn gray" id="bk">もどる</button><div id="msg"></div></div>');
      app.querySelectorAll(".ch").forEach(function (b) { b.onclick = function () { sel = +b.getAttribute("data-i"); draw(); var g = $("go"); if (g && g.scrollIntoView) g.scrollIntoView({block: "center"}); }; });
      $("bk").onclick = home;
      if ($("go")) $("go").onclick = function () {
        if (busy || started || dead) return;
        // ⓪ 書きこむ前に：別のタブで記録が変わっていたら、何も書かずに止める（古い記録で上書きして、ポイントを消さないため）
        if (ttChanged() || wkChanged()) { staleStop(); return; }
        busy = true;
        var old = D.life;   // 始められなかったときは、前の人生（とちゅうのものも）を、そのまま残す
        var back = function (t, reload) {
          D.life = old; delete D.prev; save(); busy = false;
          $("msg").innerHTML = '<div class="warn">' + t + "</div>" + (reload ? '<button class="btn" id="rl">読みこみ直す</button>' : "");
          if (reload) { started = true; $("rl").onclick = function () { location.reload(); }; }   // 読みこみ直すまで、もう始められない
        };
        // ① 新しい人生を「まだコインを使っていない」印（paid:0）つきで保存する。この開始だけの番号（sid）と、今いちばん新しいコインの記録（top）、前の人生も残す
        var life = L.newLife(sel, Math.random), dk = disk();
        life.paid = 0; life.sid = Date.now().toString(36) + Math.random().toString(36).slice(2, 8); life.top = dk && dk.book[0] ? ekey(dk.book[0]) : "";
        D.prev = old && !old.done ? old : null; D.life = life;
        if (!save()) { D.life = old; delete D.prev; busy = false; $("msg").innerHTML = '<div class="warn">この端末に保存できないので、始められません。コインはへっていません。</div>'; return; }
        // ② コインを使う（今までの TT.spend。先生は0コイン。平日の昼間のきまりは spendlock.js が見る）
        var ok = false; try { ok = TT.spend(COST, WHY) === true; } catch (e) { ok = false; }
        if (!ok) { var lock = false; try { lock = !!(window.TTLock && TTLock.justBlocked && TTLock.justBlocked()); } catch (e) {} return back(lock ? "平日の昼間（8時30分〜15時40分）は、コインの交換はできません。" : "コインが足りません（" + COST + "コイン必要）。練習でコインをためよう。"); }
        // ③ 今書かれた1行に、この開始の番号の印をつけて保存する（先生は行がないので、何もしない）
        if (!tester()) { try { var b0 = TT.get().book[0]; if (isPay(b0, life.sid) && b0.wk === undefined) { b0.wk = life.sid; if (TT.save() !== true) delete b0.wk; } } catch (e) {} }
        // ④ 端末に本当に保存されたかを、読みもどして確かめる。保存されていなければ、始めない（読みこみ直すと、コインは元の数にもどる）
        if (proof(life) !== "yes") return back("この端末に、コインの記録を保存できませんでした。ゲームは始めていません。読みこみ直すと、コインは元の数にもどります。", true);
        // ⑤ 「コインを使った」印（paid:1）にして保存する。ここで失敗しても、次に開いたとき、③④の記録から「支払いずみ」とわかる
        started = true; life.paid = 1; delete D.prev; save(); busy = false;
        play();
      };
    };
    draw();
  }

  /* ---------- 人生を進める ---------- */
  function next() { save(); play(); }
  function result(headHTML, r, cb) {
    show('<div class="card">' + headHTML + (r.text ? '<div class="res">' + esc(r.text) + "</div>" : "") + gainsHTML(r.gains) + '<button class="btn" id="nx">つぎへ →</button></div>');
    chrome(true); $("nx").onclick = cb || next;
  }
  function play() {
    var life = D.life; if (!life) return home();
    var v = L.view(life), c = WK_CHARS[life.ch];
    chrome(true);   // view のあとで（マスの年れいを、右上に正しく出すため）
    if (v.t === "intro") {
      // 時期の絵（12/29 チャットさん作・切り絵ふう。0〜6の時期。7「大人の道」は、30歳のマスで絵を出す）
      show('<div class="card">' + (v.st <= 6 ? '<img class="hero h32" src="img/st' + v.st + '.webp" alt="">' : '<div class="big">' + v.ic + '</div>') + '<h1>' + esc(v.name) + '</h1>' + (v.age === v.name ? "" : '<p class="q" style="text-align:center">' + esc(v.age) + "</p>") + (v.st === 0 ? '<p class="sub" style="text-align:center">' + face(life.ch, 1) + esc(c.n) + "の人生が、始まる。</p>" : "") + '<button class="btn" id="nx">すすむ →</button></div>');
      $("nx").onclick = function () { L.act(life, 0, Math.random); next(); };
    } else if (v.t === "choice") {
      var m30 = life.st === 7 && life.q[life.i] && life.q[life.i].a === 30;   // 30歳：職場体験の中学生に聞かれる場面
      show('<div class="card">' + (m30 ? '<img class="hero h32" src="img/adult30.webp" alt="">' : '<div class="big">' + v.ic + "</div>") + (v.big ? '<p class="sub" style="text-align:center;font-weight:900;color:#b0532a">— 分かれ道 —</p>' : "") + '<p class="q">' + esc(v.q) + "</p>" + v.o.map(function (o, i) { return '<button class="opt" data-i="' + i + '">' + esc(o) + "</button>"; }).join("") + "</div>");
      app.querySelectorAll(".opt").forEach(function (b) {
        b.onclick = function () {
          if (busy) return; busy = true; var i = +b.getAttribute("data-i"), label = v.o[i], r = L.act(life, i, Math.random); busy = false; save();
          if (!r.text && !r.gains.length) return play();
          result('<div class="big">' + v.ic + '</div><p class="sub">えらんだ道：<b>' + esc(label) + "</b></p>", r);
        };
      });
    } else if (v.t === "event") {
      var r = L.act(life, 0, Math.random); save();
      result('<div class="big">' + v.ic + '</div><p class="q">' + esc(v.text) + "</p>", r);
    } else if (v.t === "eng") {
      show('<div class="card"><div class="big">' + v.ic + '</div><p class="sub" style="text-align:center;font-weight:900;color:#1d6b40">— 英語のチャンス —</p><p class="q">' + esc(v.scene) + "\n" + esc(v.q) + "</p>" + v.o.map(function (o, i) { return '<button class="opt" data-i="' + i + '" lang="en">' + esc(o) + "</button>"; }).join("") + "</div>");
      app.querySelectorAll(".opt").forEach(function (b) { b.onclick = function () { if (busy) return; busy = true; var r2 = L.act(life, +b.getAttribute("data-i"), Math.random); busy = false; save(); result('<div class="big">' + (r2.ok ? "⭕" : "🌱") + "</div>", r2); }; });
    } else if (v.t === "roul") roulette(v);
    else if (v.t === "jobpick") jobpick(v);
    else if (v.t === "goal") goal();
    else home();
  }
  function roulette(v) {
    var life = D.life;
    show('<div class="card"><div class="big">' + v.ic + "</div><h2 style=\"text-align:center\">" + esc(v.title) + '</h2><p class="sub" style="text-align:center">合う力：' + esc(v.keys.join("・")) + "　→　<b>" + esc(v.word) + '</b></p><div class="rule">ルーレットは1〜100。<br><b class="m' + v.mult + '">' + v.mult + "の倍数が出たら、合格</b>（100のうち" + v.n + 'こ）</div><div class="reel" id="reel">？</div><button class="btn gold" id="spin">ルーレットを回す</button><p class="sub">不合格でも、力はへりません。<br>※ これはゲームの中の数です。本当の試験の合格率ではありません。</p></div>');
    $("spin").onclick = function () {
      if (busy) return; busy = true; $("spin").disabled = true;
      var roll = 1 + Math.floor(Math.random() * 100), t = 0, reel = $("reel");
      var r = L.act(life, 0, Math.random, roll); save();   // 結果は先に決めて保存する（回しているとちゅうで閉じても、やり直しにならない）
      var iv = setInterval(function () {
        t++; reel.textContent = 1 + Math.floor(Math.random() * 100);
        if (t >= 22) {
          clearInterval(iv); reel.textContent = roll; reel.className = "reel " + (r.pass ? "pass" : "fail"); busy = false;
          var d = document.createElement("div");
          d.innerHTML = '<div class="res">' + roll + "が出た。" + (r.pass ? v.mult + "の倍数！　" : v.mult + "の倍数ではなかった。") + (r.text ? "\n" + esc(r.text) : "") + "</div>" + gainsHTML(r.gains) + '<button class="btn" id="nx">つぎへ →</button>';
          $("spin").replaceWith(d); $("nx").onclick = play; chrome(true);
        }
      }, 70);
    };
  }
  function jobRow(j, tag) {
    return '<button class="job" data-n="' + esc(j.n) + '">' + (tag ? '<span class="tag ' + (tag === "出会いから" ? "t3" : tag === "新しい挑戦" ? "t2" : "") + '">' + esc(tag) + "</span>" : "") + (j.ok ? "" : '<span class="tag need">' + (j.late ? "30歳では、まだとちゅう" : (j.byExp ? "経験が" : "学ぶ年数が") + "あと" + j.years + "年必要") + "</span>") +
      "<b>" + esc(j.n) + "</b><small>合う力：" + esc(j.keys.join("・")) + '（' + esc(j.word) + "）" + (j.late ? "　→　えらぶと、「めざしているとちゅう」のゴールになる" : "　→　<b class=\"m" + j.mult + '">' + j.mult + "の倍数で合格</b>") + "</small></button>";
  }
  function jobpick(v) {
    var life = D.life, cs = L.cands(life, Math.random), all = L.allJobs().map(function (j) { return L.info(life, j); }), cats = {};
    all.forEach(function (j) { (cats[j.c] = cats[j.c] || []).push(j); });
    show('<div class="card"><div class="big">🧭</div><p class="sub" style="text-align:center;font-weight:900;color:#b0532a">— 分かれ道 —</p><p class="q">' + life.age + "歳。" + (v.first ? "何を仕事にする？\n10この候補が出た。力に合う仕事も、まだ力が小さい仕事もある。えらぶのは、きみ。" : "もう一度、仕事をえらぼう。") + '</p><p class="sub">※ 資格をとるための学校・年数・試験のきまりは、ゲーム用にかんたんにしてあります。本当になりたいときは、先生や公式の案内で確かめよう。</p>' +
      cs.map(function (j) { return jobRow(j, j.tag); }).join("") +
      '<details id="co"><summary>🏢 会社員になる（業界と仕事をえらぶ）</summary><select id="ind">' + WK_IND.map(function (x, i) { return '<option value="' + i + '">' + esc(x.n) + "（" + esc(x.d) + "）</option>"; }).join("") + '</select><select id="role">' + WK_ROLES.map(function (x, i) { return '<option value="' + i + '">' + esc(x.n) + "</option>"; }).join("") + '</select><div id="cobox"></div></details>' +
      '<details><summary>📚 全部の仕事から、さがす（' + all.length + "）</summary>" + Object.keys(cats).map(function (c) { return "<details><summary>" + esc(c) + "（" + cats[c].length + "）</summary>" + cats[c].map(function (j) { return jobRow(j, ""); }).join("") + "</details>"; }).join("") + "</details></div>");
    var byName = {}; all.concat(cs).forEach(function (j) { byName[j.n] = j; });
    var wire = function () { app.querySelectorAll(".job").forEach(function (b) { b.onclick = function () { confirmJob(byName[b.getAttribute("data-n")]); }; }); };
    var co = function () { var j = L.company(life, +$("ind").value, +$("role").value); byName[j.n] = j; $("cobox").innerHTML = jobRow(j, ""); wire(); };
    $("ind").onchange = $("role").onchange = co; co(); wire();
  }
  function confirmJob(j) {
    var life = D.life;
    sheet("<h2>" + esc(j.n) + "</h2>" + (j.p ? '<p class="sub">' + esc(j.p) + (j.l ? "<br>資格：" + esc(j.l) : "") + "</p>" : "") + (j.note ? '<p class="sub">' + esc(j.note) + "</p>" : "") +
      "<p>合う力：<b>" + esc(j.keys.join("・")) + "</b>（" + esc(j.word) + "）" + (j.ok || !j.late ? "<br>試験・面接は、<b class=\"m" + j.mult + '">' + j.mult + "の倍数で合格</b>（100のうち" + j.cnt + "こ）" : "") + "</p>" +
      (j.ok ? "" : '<div class="warn">この仕事の試験を受けるには、<b>' + esc(j.needTxt) + "</b>ことが必要。" + (j.late ? "今は" + life.age + "歳なので、30歳までには終わらない。それでも、めざして歩き始めることはできる（30歳のゴールは「めざしているとちゅう」になる）。" : "あと" + j.years + "年かかる（" + (life.age + j.years) + "歳で試験）。そのあいだに、この仕事に合う力がのびる。") + "</div>") +
      '<button class="btn gold" id="jy">' + (j.ok ? "この仕事を受ける" : j.late ? "めざして、歩き始める" : (j.byExp ? "経験をつんで" : "学んで") + "、この仕事をめざす") + '</button><button class="btn gray" id="jn">ほかも見る</button>');
    $("jn").onclick = closeSheet;
    $("jy").onclick = function () {
      if (busy) return; busy = true; closeSheet();
      var r = L.chooseJob(life, j, Math.random, false); if (r.needRedo) r = L.chooseJob(life, j, Math.random, true);
      busy = false; save();
      if (r.text) result('<div class="big">' + (r.goal ? "🌱" : "🔁") + "</div>", r); else play();
    };
  }
  function goal() {
    var life = D.life, c = WK_CHARS[life.ch];
    if (!life.done) { L.act(life, 0, Math.random); var g0 = L.goal(life); D.album.unshift({d: today(), ch: c.n, ic: g0.ic, type: g0.type, job: g0.job || (g0.aim ? "「" + g0.aim + "」をめざしている" : "これから見つける")}); D.album = D.album.slice(0, 30); save(); }
    var g = L.goal(life); chrome(true);
    var jobLine = g.job ? "仕事：<b>" + esc(g.job) + "</b>" : g.aim ? (g.study ? "「" + esc(g.aim) + "」をめざして、" + esc(g.aimTxt || "学んでいるところ") : "「" + esc(g.aim) + "」の夢を、追いつづけているところ") : "仕事は、これから見つける";
    var praise = g.job ? "えらんだ道も、ぐうぜんの出来事も、全部がきみの力になった。" : "30歳は、ゴールではなく、とちゅう。夢に向かって歩いている今のきみも、りっぱな大人だ。";
    show('<div class="card"><img class="hero" src="img/goal.webp" alt=""><div class="big">' + g.ic + '</div><p class="sub" style="text-align:center">30歳になった ' + face(life.ch, 1) + esc(c.n) + ' は……</p><h1>' + esc(g.type) + '</h1><p class="sub" style="text-align:center">ふつうの人生とくらべて、とくに大きく育った力：<b>' + esc(g.grew) + '</b></p><p class="q" style="text-align:center">' + jobLine + '</p><div class="res" style="text-align:center">ここまで、よく歩いてきたね。\n' + praise + "</div></div>" +
      '<div class="card"><h2>🛤️ 歩いてきた道</h2><ul class="log">' + g.log.map(function (x) { return "<li><small>" + esc(x[0]) + "</small>" + esc(x[1]) + "</li>"; }).join("") + '</ul><p class="sub">この人生は、<b>' + esc(g.combo) + "</b>" + (/数$/.test(g.combo) ? "の通りの中の、" : "の中の、") + "たった1つ。まったく同じ人生の人は、まずいない。</p></div>" +
      '<div class="card"><h2>📊 30歳の力（合計 ' + num(g.total) + "）</h2><p class=\"sub\">生まれたときは、合計100だった。</p>" + statsHTML(life.s) + "</div>" +
      '<div class="card"><p class="q open">30歳。ここまでが、きみの歩いてきた道。\nこの先は、まだ決まっていない。\nこれからどうなるかは、きみしだいだ。</p><button class="btn gold" id="again">もう一度、ちがう人生を歩く（' + (tester() ? "先生は0" : COST) + 'コイン）</button><a class="btn gray" href="../../index.html" style="text-decoration:none">単語トラベルへもどる</a></div>');
    $("statBtn").hidden = true;
    $("again").onclick = function () { D.life = null; save(); pickChar(); };
  }
  function today() { var d = new Date(); return d.getFullYear() + "/" + (d.getMonth() + 1) + "/" + d.getDate(); }
  home();
})();
