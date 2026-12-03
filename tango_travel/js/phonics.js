/* =========================================================
   音とつづり（答え合わせのあとに1行だけ出すヒント）
   ・「聞いて書く」で、下の表にある単語だけに出る。表にない単語には何も出ない。
   ・同じきまりは最初の3回だけ自動で出し、そのあとは「音のヒント」ボタンで見られる。
   ・何回見たかは、この端末の localStorage "tt_phonics_v1" に残す（単語トラベルの記録・報告QRには入らない）。
   ・単語を足すときは、つづりのきまりどおりに読む単語だけを入れる。
     parts＝区切り、hi＝強調する区切りの番号（0から）、rule＝きまりの名前、text＝説明
   ========================================================= */
window.Phonics = (function () {
  var AUTO = 3, KEY = "tt_phonics_v1";
  var T = {
    rich:   {parts: ["r", "i", "ch"],           hi: [2],    rule: "ch",  text: "ch は2文字で「チ」の一つの音。"},
    skill:  {parts: ["s", "k", "i", "ll"],      hi: [3],    rule: "ll",  text: "ll は2文字で一つの l の音。"},
    feed:   {parts: ["f", "ee", "d"],           hi: [1],    rule: "ee",  text: "ee は「イー」とのばす音。"},
    bamboo: {parts: ["b", "a", "m", "b", "oo"], hi: [4],    rule: "oo",  text: "oo はこの単語では「ウー」とのばす音。"},
    plane:  {parts: ["pl", "a", "n", "e"],      hi: [1, 3], rule: "a_e", text: "最後の e は読まず、a を名前の音「エイ」で読む。"},
    gate:   {parts: ["g", "a", "t", "e"],       hi: [1, 3], rule: "a_e", text: "最後の e は読まず、a を名前の音「エイ」で読む。"},
    grove:  {parts: ["gr", "o", "v", "e"],      hi: [1, 3], rule: "o_e", text: "最後の e は読まず、o を名前の音「オウ」で読む。"},
    now:    {parts: ["n", "ow"],                hi: [1],    rule: "ow",  text: "ow はこの単語では「アウ」に近い音。"},
    around: {parts: ["a", "r", "ou", "n", "d"], hi: [2],    rule: "ou",  text: "ou は「アウ」に近い音。"},
    far:    {parts: ["f", "ar"],                hi: [1],    rule: "ar",  text: "ar は口を大きくあけて「アー」。"},
    turtle: {parts: ["t", "ur", "t", "le"],     hi: [1],    rule: "ur",  text: "ur は口をあまり開けずに「アー」。"}
  };
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return {"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;"}[c]; }); };
  function seen() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } }
  function mark(rule) { try { var s = seen(); s[rule] = (s[rule] || 0) + 1; localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) {} }
  function line(h) {
    var p = h.parts.map(function (x, i) { return h.hi.indexOf(i) >= 0 ? '<b class="ph-hi">' + esc(x) + '</b>' : esc(x); }).join("・");
    return '<span class="ph-lab">音とつづり</span>｜<span class="ph-w">' + p + '</span>　' + esc(h.text);
  }
  /* 答え合わせのすぐあとに呼ぶ。w＝単語、after＝この要素のすぐ下に出す */
  function after(w, afterEl) {
    try {
      if (!w || !afterEl || !afterEl.parentNode) return;
      var h = T[String(w.en || "").trim().toLowerCase()];
      if (!h) return;
      var box = document.createElement("div"); box.className = "phonics";
      if ((seen()[h.rule] || 0) < AUTO) { box.innerHTML = line(h); mark(h.rule); }
      else {
        box.innerHTML = '<button type="button" class="ph-btn">🔤 音のヒント</button>';
        box.querySelector("button").onclick = function () { box.innerHTML = line(h); };
      }
      afterEl.parentNode.insertBefore(box, afterEl.nextSibling);
    } catch (e) {}
  }
  return {after: after, table: T};
})();
