/* 本のページの入口：コインで買った本だけ読めるようにする。
   買った記録は 単語トラベル の保存データ（books / manga）を読むだけで、書きかえない。 */
window.TTGate = function (id, kind) {
  var ok = false;
  try {
    var s = (window.TT && TT.get) ? TT.get() : null;
    var box = s ? (kind === "manga" ? s.manga : s.books) : null;
    ok = !!(box && box[id]) || !!(window.TT && TT.isTester && TT.isTester());
  } catch (e) { ok = false; }
  if (ok) return true;
  document.addEventListener("DOMContentLoaded", function () {
    var d = document.createElement("div");
    d.setAttribute("role", "dialog");
    d.style.cssText = "position:fixed;inset:0;z-index:99999;background:#FBF7EF;display:flex;align-items:center;justify-content:center;padding:24px;font-family:'Hiragino Maru Gothic ProN','Hiragino Sans','Meiryo',sans-serif;color:#2E3440";
    d.innerHTML = '<div style="max-width:420px;text-align:center;line-height:1.8">' +
      '<div style="font-size:22px;font-weight:700;margin-bottom:8px">この本は、まだ開いていません</div>' +
      '<div style="font-size:16px;margin-bottom:18px">単語トラベルの「コインで使えるもの」から、コインで開いてね。</div>' +
      '<a href="../../index.html" style="display:inline-block;background:#3B5B7A;color:#fff;text-decoration:none;border-radius:999px;padding:12px 24px;font-size:16px">単語トラベルへもどる</a></div>';
    document.body.appendChild(d);
    document.body.style.overflow = "hidden";
  });
  return false;
};
