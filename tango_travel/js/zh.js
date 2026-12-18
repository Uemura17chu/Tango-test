/* =========================================================
   単語トラベル：中国語（簡体字）の切りかえ（2026-12-19 上村先生）
   ・ホームのいちばん下の小さな「中文」で有効にした生徒だけ、練習の画面に「日本語｜中文」の切りかえが出る。
   ・中国語にするのは練習の問題（単語の意味と、問題の画面の文）だけ。ゲームなどは日本語のまま。
   ・設定はこの端末の localStorage "tt_zh_v1" だけ（{en:有効, lang:"zh"|"ja"}）。単語トラベルの記録（tangoTravel_v1）・成績QR・引っ越しQRには入らない。
   ・中国語の意味（data/words_zh.tsv：id タブ 意味）は、有効にした端末でだけ読みこむ。
   ========================================================= */
window.TTZH = (function () {
  var K = "tt_zh_v1", map = null, loading = null;
  // eff：いま画面に出している言語。問題が出ている間は変えない（出題〜答え合わせまで固定）。
  // 次の問題を出すとき（fix）か、問題が出ていない画面でだけ、生徒の選んだ言語（lang）にそろえる。
  // 中文は、訳データの読みこみが終わってからでないと eff にしない。
  var eff = "ja", seq = 0;
  function st() { try { return JSON.parse(localStorage.getItem(K)) || {}; } catch (e) { return {}; } }
  function put(o) { try { localStorage.setItem(K, JSON.stringify(o)); } catch (e) {} }
  function enabled() { return !!st().en; }
  function want() { var s = st(); return s.en && s.lang === "zh" ? "zh" : "ja"; }
  function inQ() { return !!document.querySelector(".qbox"); }
  function fix() { eff = want() === "zh" && map ? "zh" : "ja"; return eff; }
  function on() { return eff === "zh" && !!map && enabled(); }
  function apply() {
    if (!map || typeof DB === "undefined" || !DB.words) return;
    DB.words.forEach(function (w) { if (map[w.id]) w.zh = map[w.id]; });
  }
  function load() {
    if (map) { apply(); return Promise.resolve(map); }
    if (loading) return loading;
    loading = fetch("data/words_zh.tsv?v=20261219").then(function (r) { return r.text(); }).then(function (t) {
      var m = {}; t.split("\n").forEach(function (l) { var i = l.indexOf("\t"); if (i > 0) m[+l.slice(0, i)] = l.slice(i + 1).trim(); });
      if (!m[1] && Object.keys(m).length < 100) throw new Error("bad");
      map = m; apply();
      if (!inQ()) { fix(); refresh(); }   // 問題が出ていたら何も変えない（次の問題から）
      return map;
    }).catch(function () { loading = null; return null; });
    return loading;
  }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return {"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"}[c]; }); }
  function M(w) { return on() && w && w.zh ? w.zh : (w ? w.ja : ""); }
  // 練習画面の上に出す切りかえ（有効にした生徒だけ）
  function sw() {
    if (!enabled()) return "";
    var z = on();
    return '<span class="zhsw" role="group" aria-label="意味の言語"><button type="button" data-zl="ja" class="' + (z ? "" : "on") + '">日本語</button><button type="button" data-zl="zh" class="' + (z ? "on" : "") + '">中文</button></span>';
  }
  // 問題の文（有効にした生徒だけ、切りかえで入れかわる）
  function T(ja, zh) {
    if (!enabled()) return esc(ja);
    return '<span class="tx" data-ja="' + esc(ja) + '" data-zh="' + esc(zh) + '">' + esc(on() ? zh : ja) + "</span>";
  }
  function L(ja, zh) { return on() ? zh : ja; }
  function mn(w) { return '<span class="mn" data-w="' + w.id + '">' + esc(M(w)) + "</span>"; }
  // 画面の文と意味を、今の言語に入れかえる（問題は進めない）
  function refresh() {
    var z = on();
    document.querySelectorAll(".mn").forEach(function (e) {
      var id = +e.getAttribute("data-w"), w = null;
      if (typeof DB !== "undefined") for (var i = 0; i < DB.words.length; i++) if (DB.words[i].id === id) { w = DB.words[i]; break; }
      if (w) e.textContent = M(w);
    });
    document.querySelectorAll(".tx").forEach(function (e) { e.textContent = z ? e.getAttribute("data-zh") : e.getAttribute("data-ja"); });
    document.querySelectorAll(".zhsw button").forEach(function (b) { b.classList.toggle("on", (b.getAttribute("data-zl") === "zh") === z); });
  }
  // 問題が出ている間は、その問題の文字は変えない（選択肢の重なり・まちがった記録を防ぐ）。次の問題から切りかわる。
  // 問題が出ていない画面（練習メニュー・単語の一覧）は、その場で切りかえる。
  function setLang(l) {
    var s = st(); if (!s.en) return; s.lang = l === "zh" ? "zh" : "ja"; put(s);
    var q0 = inQ(), my = ++seq;   // あとから別の言語が選ばれたら、この選択の続き（読みこみ完了後）は何もしない
    var go = function (m) {
      if (my !== seq) return;
      if (s.lang === "zh" && !m) return fail();
      if (!q0 && !inQ()) { fix(); return refresh(); }
      document.querySelectorAll(".zhsw button").forEach(function (b) { b.classList.toggle("on", (b.getAttribute("data-zl") === "zh") === (s.lang === "zh")); });
      var n = document.getElementById("zhnext");
      if (!n) { n = document.createElement("div"); n.id = "zhnext"; n.className = "hint"; n.style.cssText = "text-align:center;font-weight:800;color:#1f4e78;margin:4px 0"; var q = document.querySelector(".qbox"); if (q) q.parentNode.insertBefore(n, q); }
      n.textContent = s.lang === eff ? "" : (s.lang === "zh" ? "次の問題から中文になります／从下一题开始显示中文" : "次の問題から日本語になります／从下一题开始显示日语");
    };
    if (s.lang === "zh") load().then(go); else go(map);
  }
  // 読みこみ失敗：日本語のまま続ける（記録は変えない）。もう一度「中文」をおせば読みこみ直す。
  function fail() {
    var s = st(); s.lang = "ja"; put(s);
    document.querySelectorAll(".zhsw button").forEach(function (b) { b.classList.toggle("on", (b.getAttribute("data-zl") === "zh") === (eff === "zh")); });
    var n = document.getElementById("zhnext");
    if (!n) { n = document.createElement("div"); n.id = "zhnext"; n.className = "hint"; n.style.cssText = "text-align:center;font-weight:800;color:#b03a2e;margin:4px 0"; var q = document.querySelector(".qbox") || document.querySelector(".zhsw"); if (q && q.classList.contains("qbox")) q.parentNode.insertBefore(n, q); else if (q) q.parentNode.parentNode.insertBefore(n, q.parentNode.nextSibling); }
    if (n) n.textContent = "中文を読みこめませんでした。通信を確かめて、もう一度「中文」をおしてね／中文加载失败，请检查网络后再按一次「中文」";
  }
  function enable(v) { seq++; var s = st(); s.en = v ? 1 : 0; s.lang = v ? "zh" : "ja"; put(s); if (v) return load(); fix(); refresh(); return Promise.resolve(null); }
  document.addEventListener("click", function (e) {
    var b = e.target && e.target.closest ? e.target.closest(".zhsw button") : null;
    if (b) { e.preventDefault(); setLang(b.getAttribute("data-zl")); }
  });
  if (enabled()) load();
  return {enabled: enabled, on: on, fix: fix, load: load, apply: apply, M: M, sw: sw, T: T, L: L, mn: mn, refresh: refresh, setLang: setLang, enable: enable};
})();
