/* =========================================================
   音とつづり（松香フォニックスのきまりで、答え合わせのあとに出すヒント）
   ・「聞いて書く」の答え合わせのあと、js/phonics-data.js に載っている単語だけに出る（正解でも不正解でも）。
   ・単語を区切って表示し、きまりに当たる部分（例：c・oa・t の oa）がボタン。押すとその単語での説明と例が開く。
   ・きまりの名前（礼儀正しい母音など）のボタンを押すと「何のこと？」が開く。
   ・ヒントが出た問題だけ「次へ」を押すまで次の問題に進まない（読む時間をとるため）。ヒントのない問題は今までどおり自動で進む。
   ・何も保存しない（単語トラベルの記録・コイン・成績QRには関係しない）。
   ・説明は mpi松香フォニックスの公式解説を参考に、単語トラベル用に書き起こしたもの。公式の文・絵・音声は使っていない。
   ========================================================= */
window.Phonics = (function () {
  var D = window.PHONICS_DATA || {R: [], W: {}};
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return {"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;"}[c]; }); };

  // きまりの名前と「何のこと？」（グループ分けは松香フォニックスにあわせる。「その他のきまり」は松香の4つのグループの外）
  var TAG = {
    g1: {name: "1文字1音", what: "1つの文字が1つの音を表す、いちばん基本のきまり（第1グループ）。文字の音を順に読めば、そのまま単語になる。"},
    se: {name: "eのついた母音", what: "「母音字＋子音字1つ＋e」で終わると、最後の e は読まず、前の母音字をアルファベットの名前の音で読む（第2グループ）。たとえば cap に e がつくと cape（ケイプ）。"},
    pv: {name: "礼儀正しい母音", what: "母音字が2つ並ぶとき、1番目がアルファベットの名前の音で先に話し、2番目は礼儀正しく引き下がって読まない（第2グループ）。"},
    vd: {name: "2文字母音", what: "母音字2つが組になって、新しい1つの音になる（第3グループ）。w や y も、ow・aw・oy のような組では母音の側に入ることがある。"},
    cd: {name: "2文字子音", what: "子音字2つが組になって、新しい1つの音になる（第3グループ）。たとえば rich の ch、fish の sh。"},
    ex: {name: "その他のきまり", what: "r がつくと母音の音が変わるもの（ar・ur など）や、同じ子音字が2つ並んで1つの音になるもの（ll・ss など）。"}
  };
  var NAMEKANA = {a: "エイ", e: "イー", i: "アイ", o: "オウ", u: "ユー（ウー）"};
  var KANA = {EY: "エイ", IY: "イー", AY: "アイ", OW: "オウ", UW: "ウー", "Y UW": "ユー", UH: "ウ（短く）", AW: "アウ", OY: "オイ", AO: "オー",
    SH: "シュ", CH: "チ", F: "フ", W: "ウ", TH: "舌を歯ではさんで息だけ（「ス」に近い）", DH: "舌を歯ではさんで声を出す（「ズ」に近い）", K: "ク", NG: "ン（グは言わない）"};

  function explain(r, wordParts) {
    var kind = r[0], s = r[1], p = r[2], kana = KANA[p] || "";
    if (kind === "pv") return "<b>" + esc(s[0]) + "</b> がアルファベットの名前の音で先に話し、後ろの <b>" + esc(s[1]) + "</b> は礼儀正しく引き下がる。この単語では " + esc(s[0]) + " の音（" + kana + "）だけを読むよ。" +
      (s === "ow" ? "<br>同じ ow でも、now のように「アウ」と読む単語もあるよ（2文字母音）。" : "");
    if (kind === "se") return "最後の <b>e</b> は読まず、前の <b>" + esc(s[0]) + "</b> を名前の音（" + NAMEKANA[s[0]] + "）で読む。";
    if (kind === "vd") {
      var t = "<b>" + esc(s) + "</b> は2文字で新しい1つの音（" + kana + "）。";
      if (s === "ow") t += "<br>同じ ow でも、snow のように「オウ」と読む単語もあるよ（礼儀正しい母音）。";
      if (s === "ou") t += "<br>ow（now）と同じ音。";
      if (s === "oo") t += p === "UH" ? "<br>oo には、zoo のようにのばす「ウー」もあるよ。" : "<br>oo には、book のように短い「ウ」もあるよ。";
      if (s === "oi" || s === "oy") t += "<br>oi と oy は同じ音。";
      if (s === "au" || s === "aw") t += "<br>au と aw は同じ音（「アー」に近く聞こえることもある）。";
      return t;
    }
    if (kind === "cd") return "<b>" + esc(s) + "</b> は2文字で新しい1つの音（" + kana + "）。" + (s === "ch" ? "「ク」や「ハ」ではなく「チ」。" : "");
    if (kind === "ex") {
      if (s === "ar") return "<b>ar</b> は口を大きくあけて「アー」。";
      if (s === "ur" || s === "ir" || s === "er") return "<b>" + esc(s) + "</b> は口をあまり開けずに「アー」。ur・ir・er は同じ音。";
      if (s === "or") return "<b>or</b> は「オー」とのばす音。";
      return "<b>" + esc(s) + "</b> は同じ文字が2つ並んで、1つ分の " + esc(s[0]) + " の音。";
    }
    return "1つの文字が1つの音。" + esc(wordParts.join("・")) + " を順に読むと、そのまま単語になるよ。";
  }
  function examples(r, self) {
    var ex = (r[3] || []).filter(function (x) { return x.toLowerCase() !== self; }).slice(0, 3);
    return ex.length ? "<div class=\"ph-ex\">ほかの例：" + ex.map(esc).join("、") + "</div>" : "";
  }
  function entry(w) { var key = String((w && w.en) || "").trim(); return D.W[key.toLowerCase()] ? key : ""; }
  function has(w) { return !!entry(w); }

  var styled = false;
  function style() {
    if (styled) return; styled = true;
    var st = document.createElement("style");
    st.textContent = ".phonics{margin:12px auto 0;max-width:520px;padding:12px 14px;border:2px solid #d7e6f3;border-radius:14px;background:#f7fbff;text-align:left;font-size:16px;line-height:1.6}" +
      ".ph-top{display:flex;align-items:center;flex-wrap:wrap;gap:8px}.ph-lab{font-size:13px;font-weight:800;color:#5b6f80}" +
      ".ph-w{font-size:26px;font-weight:900;letter-spacing:.02em;color:#20374a}.ph-dot{color:#9bb0c2;margin:0 1px}" +
      ".ph-part{font:inherit;font-weight:900;color:#c25400;background:#fff3d6;border:2px solid #f1b54a;border-radius:9px;padding:0 7px;min-height:44px;cursor:pointer}" +
      ".ph-part[aria-expanded=true]{background:#ffe1a0}.ph-say{margin-left:auto;min-height:44px;padding:4px 12px;border-radius:10px;border:2px solid #b9cfe2;background:#fff;font-size:15px;font-weight:800;color:#20507a}" +
      ".ph-tags{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}.ph-tag{min-height:40px;padding:4px 10px;border-radius:999px;border:1.5px solid #8fb3d3;background:#fff;color:#20507a;font-size:14px;font-weight:800}" +
      ".ph-tag[aria-expanded=true]{background:#e3f0fb}.ph-pop{margin-top:8px;padding:10px 12px;background:#ffeef3;border-radius:10px;border:1.5px solid #e2ebf3;font-size:16px}" +
      ".ph-ex{margin-top:4px;color:#4b6275;font-size:15px}.ph-about{margin-top:8px;font-size:14px;color:#4b6275}.ph-about summary{cursor:pointer;font-weight:800;min-height:36px;display:flex;align-items:center}" +
      ".ph-about a{color:#1d5fa0}.ph-next{display:block;margin:12px auto 0;min-height:48px;padding:10px 34px;border:0;border-radius:12px;background:#1f78c8;color:#fff;font-size:18px;font-weight:900}";
    document.head.appendChild(st);
  }

  /* 答え合わせのすぐあとに呼ぶ。w＝単語、afterEl＝この要素のすぐ下に出す、opt.say＝発音を聞き直す関数、opt.onNext＝「次へ」で呼ぶ関数
     出したときは true を返す */
  function after(w, afterEl, opt) {
    opt = opt || {};
    try {
      var key = entry(w);
      if (!key || !afterEl || !afterEl.parentNode) return false;
      style();
      var e = D.W[key.toLowerCase()], parts = e[0].split("."), rules = e[1];
      var shown = [], pos = 0;   // 表示は元の大文字・小文字のまま（August など）
      parts.forEach(function (p) { shown.push(key.substr(pos, p.length)); pos += p.length; });
      var partRule = {};
      rules.forEach(function (r, ri) { if (D.R[r[r.length - 1]][0] !== "g1") r.slice(0, -1).forEach(function (h) { partRule[h] = ri; }); });
      var box = document.createElement("div"); box.className = "phonics";
      var word = shown.map(function (s, i) {
        return (i ? '<span class="ph-dot">・</span>' : "") + (partRule[i] != null ? '<button type="button" class="ph-part" data-r="' + partRule[i] + '" aria-expanded="false">' + esc(s) + "</button>" : esc(s));
      }).join("");
      var tags = [], seenTag = {};
      rules.forEach(function (r) { var k = D.R[r[r.length - 1]][0]; if (!seenTag[k]) { seenTag[k] = 1; tags.push(k); } });
      box.innerHTML = '<div class="ph-top"><span class="ph-lab">音とつづり</span><span class="ph-w">' + word + "</span>" +
        (opt.say ? '<button type="button" class="ph-say">🔊 もう一度聞く</button>' : "") + "</div>" +
        '<div class="ph-tags">' + tags.map(function (k) { return '<button type="button" class="ph-tag" data-k="' + k + '" aria-expanded="false">' + TAG[k].name + "って？</button>"; }).join("") + "</div>" +
        '<div class="ph-pop" hidden></div>' +
        '<details class="ph-about"><summary>松香フォニックスとは？</summary>英語の文字と音のつながりを学ぶ方法です。このページのヒントは、mpi松香フォニックスの公式解説を参考に、単語トラベル用に書き起こしています。<br><a href="https://www.mpi-j.co.jp/store/phonics/" target="_blank" rel="noopener">mpi松香フォニックス公式：英語の基礎基本フォニックス</a></details>' +
        (opt.onNext ? '<button type="button" class="ph-next">次へ ▶</button>' : "");
      var pop = box.querySelector(".ph-pop"), open = "";
      function toggle(btn, id, html) {
        box.querySelectorAll("[aria-expanded]").forEach(function (b) { b.setAttribute("aria-expanded", "false"); });
        if (open === id) { open = ""; pop.hidden = true; return; }
        open = id; btn.setAttribute("aria-expanded", "true"); pop.innerHTML = html; pop.hidden = false;
      }
      // 1文字1音の単語は、単語全体の説明を最初から開いておく（押す場所がないので）
      if (tags.length === 1 && tags[0] === "g1") { pop.innerHTML = explain(D.R[rules[0][rules[0].length - 1]], shown); pop.hidden = false; open = "g1-auto"; }
      box.querySelectorAll(".ph-part").forEach(function (b) {
        b.onclick = function () { var r = rules[+b.dataset.r], R = D.R[r[r.length - 1]]; toggle(b, "p" + b.dataset.r, explain(R, shown) + examples(R, key.toLowerCase())); };
      });
      box.querySelectorAll(".ph-tag").forEach(function (b) { b.onclick = function () { toggle(b, "t" + b.dataset.k, TAG[b.dataset.k].what); }; });
      var sb = box.querySelector(".ph-say"); if (sb) sb.onclick = function () { opt.say(); };
      var nb = box.querySelector(".ph-next"); if (nb) nb.onclick = function () { nb.disabled = true; opt.onNext(); };
      afterEl.parentNode.insertBefore(box, afterEl.nextSibling);
      return true;
    } catch (err) { return false; }
  }
  return {after: after, has: has};
})();
