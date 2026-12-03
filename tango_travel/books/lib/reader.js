/* 単語トラベル 本のリーダー
   window.BOOK（book.js）を読んで、表紙 → もくじ → 1ページずつ を表示する。
   読んでいた場所は、この端末の localStorage("tt_book_pos") に本ごとに残す（単語トラベルの記録とは別）。 */
(function () {
  var B = window.BOOK, root = document.getElementById("rd");
  if (!B || !root) return;
  var esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return {"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;"}[c]; }); };
  var POS = "tt_book_pos";
  var getPos = function () { try { return (JSON.parse(localStorage.getItem(POS)) || {})[B.id]; } catch (e) { return null; } };
  var setPos = function (v) { try { var o = JSON.parse(localStorage.getItem(POS)) || {}; o[B.id] = v; localStorage.setItem(POS, JSON.stringify(o)); } catch (e) {} };
  var N = B.pages.length;

  function top(label) {
    return '<div class="top"><a class="btn" href="../../index.html">← 単語トラベル</a><span class="bt">' + esc(label || B.title) + '</span>' +
      '<button class="btn" data-go="toc">もくじ</button></div>';
  }
  function render(html) {
    root.innerHTML = '<div class="fade">' + html + '</div><div class="cr"><a href="../../about.html">© 豊中市立第十七中学校　著作権と利用について</a></div>';
    window.scrollTo(0, 0);
    root.querySelectorAll("[data-go]").forEach(function (b) {
      b.onclick = function () { var g = b.getAttribute("data-go"); g === "toc" ? toc() : g === "cover" ? cover() : g === "end" ? end() : page(+g); };
    });
  }

  function cover() {
    var p = getPos();
    render(top() + '<div class="cover"><img src="' + esc(B.cover) + '" alt="' + esc(B.title) + 'の表紙">' +
      '<h1>' + esc(B.title) + '</h1><div class="sub">' + esc(B.sub) + '</div>' +
      '<div class="intro">' + (B.intro || []).map(function (x) { return '<div>' + esc(x) + '</div>'; }).join("") + '</div>' +
      '<div class="row"><button class="btn main" data-go="0">はじめから読む</button>' +
      (p != null && p > 0 && p < N ? '<button class="btn" data-go="' + p + '">続きから（' + esc(B.pages[p].title) + '）</button>' : "") +
      '<button class="btn" data-go="toc">もくじ</button></div></div>');
  }

  function card(p, i) {
    return '<button class="tc' + (p.img ? "" : " noimg") + '" data-go="' + i + '">' + (p.img ? '<img loading="lazy" src="' + esc(p.img) + '" alt="">' : "") +
      '<small>' + esc(p.kicker || "") + '</small><b>' + esc(p.title) + '</b></button>';
  }
  function toc() {
    var html = top() + '<div class="toc"><h2>' + esc(B.tocTitle || "もくじ") + '</h2>';
    if (B.groups) {
      B.groups.forEach(function (g) {
        var items = B.pages.map(function (p, i) { return [p, i]; }).filter(function (x) { return x[0].group === g; });
        if (!items.length) return;
        html += '<div class="g">' + esc(g) + '</div><div class="grid">' + items.map(function (x) { return card(x[0], x[1]); }).join("") + '</div>';
      });
    } else {
      html += '<div class="grid">' + B.pages.map(card).join("") + '</div>';
    }
    if (B.end) html += '<div class="g">おわりに</div><div class="grid"><button class="tc" data-go="end"><img loading="lazy" src="' + esc(B.end) + '" alt=""><b>おわりに</b></button></div>';
    html += '<div class="row" style="margin-top:18px"><button class="btn" data-go="cover">表紙へ</button></div></div>';
    render(html);
  }

  function speak(t) {
    try {
      var ss = window.speechSynthesis; if (!ss) return; ss.cancel();
      var u = new SpeechSynthesisUtterance(t); u.lang = "en-US"; u.rate = 0.9;
      var v = (ss.getVoices() || []).filter(function (x) { return /^en(-|_)/i.test(x.lang); });
      if (v.length) u.voice = v.find(function (x) { return /en-US/i.test(x.lang); }) || v[0];
      ss.speak(u);
    } catch (e) {}
  }

  function block(b) {
    var h = "";
    if (b.h || b.p || b.li) {
      h += '<div class="sec' + (b.style ? " " + b.style : "") + '">' + (b.h ? '<h2>' + esc(b.h) + '</h2>' : "");
      if (b.img && b.h) h += '<figure><img loading="lazy" src="' + esc(b.img) + '" alt="' + esc(b.h) + 'の絵">' + (b.cap ? '<figcaption>' + esc(b.cap) + '</figcaption>' : "") + '</figure>';
      (b.p || []).forEach(function (t) { if (t) h += '<p>' + esc(t) + '</p>'; });
      if (b.li && b.li.length) h += '<ul>' + b.li.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join("") + '</ul>';
      h += '</div>';
    } else if (b.img) {
      h += '<figure><img loading="lazy" src="' + esc(b.img) + '" alt="">' + (b.cap ? '<figcaption>' + esc(b.cap) + '</figcaption>' : "") + '</figure>';
    }
    return h;
  }

  function page(i) {
    if (i < 0) return cover();
    if (i >= N) return B.end ? end() : toc();
    var p = B.pages[i]; setPos(i);
    var h = top(p.title) + '<div class="pg">';
    if (p.door) h += '<figure><img src="' + esc(p.door) + '" alt="' + esc(p.group) + '地方の風景"><figcaption>' + esc(p.group) + '</figcaption></figure>';
    h += '<div class="k">' + esc(p.kicker || "") + '</div><h1>' + esc(p.title) + '</h1>' + (p.sub ? '<div class="sub">' + esc(p.sub) + '</div>' : "");
    if (p.img) h += '<img class="hero" src="' + esc(p.img) + '" alt="' + esc(p.title) + 'の絵">';
    if (p.ask) h += '<div class="ask">' + esc(p.ask) + '</div>';
    if (p.facts && p.facts.length) h += '<table class="facts">' + p.facts.map(function (f) { return '<tr><th>' + esc(f[0]) + '</th><td>' + esc(f[1]) + '</td></tr>'; }).join("") + '</table>';
    if (p.terms) h += '<div class="sec"><h2>地図帳で探す 3つの地形・地名</h2></div><div class="terms">' + p.terms.map(function (t) { return '<div><small>' + esc(t.y) + '</small><b>' + esc(t.n) + '</b></div>'; }).join("") + '</div>';
    if (p.timeline) h += '<div class="sec"><h2>この章の年表</h2></div><div class="tl">' + p.timeline.map(function (t) { return '<div><b>' + esc(t[0]) + '</b><span>' + esc(t[1]) + '</span></div>'; }).join("") + '</div>';
    (p.blocks || []).forEach(function (b) { h += block(b); });
    if (p.en && p.en.en) h += '<div class="en"><div class="t"><small>英語ミニコーナー　' + esc(p.en.name) + '</small><b lang="en">' + esc(p.en.en) + '</b><span>' + esc(p.en.ja) + '</span></div><button class="btn" id="say" aria-label="英語を聞く">🔈 聞く</button></div>';
    if (p.qa && p.qa.length) {
      h += '<div class="qa"><h2>一問一答</h2>' + p.qa.map(function (q, k) {
        return '<div class="q">' + (q.n ? 'Q' + esc(q.n) + '　' : "") + esc(q.q) + '</div><div class="a" id="a' + k + '" hidden>答え：' + esc(q.a) + '</div><button class="btn" data-a="' + k + '">答えを見る</button>';
      }).join("") + '</div>';
    }
    if (p.sources && p.sources.length) {
      h += '<details class="src"' + (p.blocks && p.blocks.length <= 1 ? " open" : "") + '><summary>出典・参考資料（' + p.sources.length + '）</summary><ol>' + p.sources.map(function (s) {
        return '<li>' + esc(s.t) + (s.u ? '<br><a href="' + esc(s.u) + '" target="_blank" rel="noopener">' + esc(s.u) + '</a>' : "") + '</li>';
      }).join("") + '</ol></details>';
    }
    if (B.note) h += '<div class="note">' + esc(B.note) + '</div>';
    h += '<div class="nav"><button class="btn" data-go="' + (i - 1) + '">← 前へ</button><span class="pgn">' + (i + 1) + ' / ' + N + '</span>' +
      (i + 1 < N ? '<button class="btn main" data-go="' + (i + 1) + '">次へ →</button>' : (B.end ? '<button class="btn main" data-go="end">おわりに →</button>' : '<button class="btn main" data-go="toc">もくじへ</button>')) + '</div></div>';
    render(h);
    var s = document.getElementById("say"); if (s) s.onclick = function () { speak(p.en.en); };
    root.querySelectorAll("[data-a]").forEach(function (b) {
      b.onclick = function () { var a = document.getElementById("a" + b.getAttribute("data-a")); a.hidden = !a.hidden; b.textContent = a.hidden ? "答えを見る" : "答えをかくす"; };
    });
  }

  function end() {
    setPos(null);
    render(top() + '<div class="end"><img src="' + esc(B.end) + '" alt="">' + (B.endText || []).map(function (t) { return '<p>' + esc(t) + '</p>'; }).join("") +
      '<div class="row"><button class="btn" data-go="toc">もくじ</button><a class="btn main" href="../../index.html">単語トラベルにもどる</a></div></div>');
  }

  document.addEventListener("keydown", function (e) {
    var g = root.querySelector('.nav [data-go]');
    if (!g) return;
    var btns = root.querySelectorAll('.nav [data-go]');
    if (e.key === "ArrowRight" && btns[1]) btns[1].click();
    if (e.key === "ArrowLeft" && btns[0]) btns[0].click();
  });
  cover();
})();
