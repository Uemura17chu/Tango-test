/* 日本語の文をタップすると読み上げる
   作品ごとに window.TAPREAD_SEL（読む場所）と window.TAPREAD_DIR（音声のフォルダ）を決める。
   音声ファイルは ja_（文のハッシュ8けた）.mp3。音声がまだ無い文は、iPadの声で読む。 */
(function () {
  var SEL = window.TAPREAD_SEL || "", DIR = window.TAPREAD_DIR || "audio/ja/";
  if (!SEL) return;
  var cur = null, au = null;
  function key(t) { return t.replace(/\s+/g, ""); }
  function hash(s) { var x = 0x811c9dc5; for (var i = 0; i < s.length; i++) { x ^= s.charCodeAt(i); x = Math.imul(x, 0x01000193) >>> 0; } return ("0000000" + x.toString(16)).slice(-8); }
  window.TAPREAD_FILE = function (t) { return "ja_" + hash(key(t)) + ".mp3"; };
  function off() { if (cur) { cur.classList.remove("tr-on"); cur = null; } }
  function stop() { if (au) { au.pause(); au = null; } try { speechSynthesis.cancel(); } catch (e) {} off(); }
  function voice() {
    var vs = speechSynthesis.getVoices() || [], ja = vs.filter(function (v) { return /^ja/i.test(v.lang); });
    return ja.filter(function (v) { return /Kyoko|O-ren|Otoya|Hattori/i.test(v.name); })[0] || ja[0] || null;
  }
  function speak(t, el) {
    if (!("speechSynthesis" in window)) { off(); return; }
    var u = new SpeechSynthesisUtterance(t); u.lang = "ja-JP"; u.rate = 0.95;
    var v = voice(); if (v) u.voice = v;
    u.onend = u.onerror = function () { if (cur === el) off(); };
    speechSynthesis.speak(u);
  }
  var st = document.createElement("style");
  st.textContent = SEL.split(",").map(function (s) { return s.trim() + "{cursor:pointer}"; }).join("") +
    ".tr-on{background:rgba(255,214,102,.30);border-radius:6px;box-shadow:0 0 0 3px rgba(255,214,102,.30)}";
  document.head.appendChild(st);
  window.addEventListener("click", function (e) {
    var ctl = e.target.closest("a,button,input");
    if (ctl) { if (cur && SEL === ".subs small") stop(); return; }
    var el = e.target.closest(SEL); if (!el) return;
    e.stopPropagation();                       // 作品の「タップで次へ」とぶつからないように
    if (el === cur) { stop(); return; }        // もう一度タップで止める
    stop();
    // 字幕を読む間は上映を止め、もとの英語と重ならないようにする。
    if (SEL === ".subs small") {
      var pause = document.querySelector("[data-pause]");
      if (pause && pause.textContent.trim() === "一時停止") pause.click();
    }
    var t = (el.innerText || el.textContent || "").trim(); if (!t) return;
    cur = el; el.classList.add("tr-on");
    var a = new Audio(DIR + window.TAPREAD_FILE(t)), fell = false; au = a;
    var fall = function () { if (fell || au !== a) return; fell = true; au = null; speak(t, el); };
    a.onended = function () { if (au === a) { au = null; off(); } };
    a.onerror = fall;
    var p = a.play(); if (p && p.catch) p.catch(fall);
  }, true);
  document.addEventListener("visibilitychange", function () { if (document.hidden) stop(); });
  window.addEventListener("pagehide", stop);
  try { speechSynthesis.getVoices(); } catch (e) {}
})();
