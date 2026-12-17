"use strict";
/* 漫画「漢字トラベル 東海道五十七次」の本だな。
   ・巻ごとに交換（第1巻100コイン、第2〜6巻は1000コイン。値段は eps.js の vols[].cost）。
   ・持っているかどうかは単語トラベルの記録 books[巻のid]（コイン交換所で買っても、ここで買っても同じ）。
   ・先生の確認用番号（TT.isTester）は全部読める。 */
const app = document.querySelector("#app"), statusBar = document.querySelector("#status"), balance = document.querySelector("#balance");
const D = window.TOKAIDO;
const esc = x => String(x).replace(/[&<>"']/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"})[c]);
let timer = null;
function notice(s) { clearTimeout(timer); statusBar.textContent = s; timer = setTimeout(() => { statusBar.textContent = ""; }, 4600); }
const reg = () => { try { const s = TT.get(); return !!(s && s.entryYear); } catch (e) { return false; } };
const owns = v => { try { if (TT.isTester()) return true; const s = TT.get() || {}; return !!(s.books || {})[v.id]; } catch (e) { return false; } };
const volOf = n => D.vols.find(v => n >= v.from && n <= v.to);
const ready = v => { for (let n = v.from; n <= v.to; n++) if (D.eps[n]) return true; return false; };
function syncBalance() { try { const s = TT.get(); balance.textContent = s && s.entryYear ? "🪙 " + s.points : ""; } catch (e) { balance.textContent = ""; } }
function toTop() { window.scrollTo(0, 0); }

function home() {
  stopSound();
  syncBalance();
  app.innerHTML = `<section class="hero"><img src="art/cover.webp" alt="5人が東海道を歩き出す">
    <h1>漢字トラベル 東海道五十七次</h1>
    <p>はると・れんと・ひなた・みさき・みなみの5人が、<br>江戸の日本橋から大坂の高麗橋まで、東海道を旅するお話。<br>こまったときは、スマホの力で解決！</p></section>
    <div class="vols">${D.vols.map(v => {
      const r = ready(v), o = owns(v);
      return `<button class="vol${r ? "" : " soon"}" data-v="${v.n}"><b>第${v.n}巻</b><small>第${v.from}〜${v.to}話</small>
        <span class="st${o ? " own" : ""}">${!r ? "準備中" : o ? "読める" : "🪙 " + v.cost + "コイン"}</span></button>`;
    }).join("")}</div>`;
  toTop();
}
function vol(n) {
  stopSound();
  const v = D.vols.find(x => x.n === n); if (!v || !ready(v)) return;
  syncBalance();
  const o = owns(v);
  const list = [];
  for (let i = v.from; i <= v.to; i++) {
    const e = D.eps[i];
    list.push(`<button class="ep${e ? "" : " soon"}" data-e="${i}"><span class="no">${i}</span><span><b>${e ? esc(e.title) : "準備中"}</b><small>${e ? esc(e.st) : "もうすぐ公開"}</small></span></button>`);
  }
  app.innerHTML = `<h1>第${v.n}巻（第${v.from}〜${v.to}話）</h1>
    ${o ? "" : `<div class="lock">この巻は <b>${v.cost}コイン</b> で交換できます。<br>1回交換すれば、この巻の話は何回でも読めます。<br>${reg() ? "" : "先に単語トラベルで、出席番号を登録してね。"}
      ${reg() ? `<button class="btn gold" id="buy">🪙 ${v.cost}コインで第${v.n}巻を交換する</button>` : ""}</div>`}
    <div class="eplist">${list.join("")}</div>
    <button class="btn gray" id="back">← 巻をえらぶ</button>`;
  if (document.getElementById("buy")) document.getElementById("buy").onclick = () => buy(v);
  document.getElementById("back").onclick = home;
  toTop();
}
function buy(v) {
  if (owns(v)) return vol(v.n);
  if (!reg()) return notice("先に単語トラベルで、出席番号を登録してね。");
  if (!confirm(v.cost + "コインを使って、第" + v.n + "巻を交換しますか？")) return;
  if (!TT.spend(v.cost, "漫画：東海道五十七次 第" + v.n + "巻")) {
    let locked = false; try { locked = !!(window.TTLock && TTLock.justBlocked && TTLock.justBlocked()); } catch (e) {}
    if (!locked) notice("コインが足りません（" + v.cost + "コイン必要）");
    return;
  }
  const s = TT.get(); s.books = s.books || {}; s.books[v.id] = TT.today(); TT.save();
  vol(v.n);
}
function bubbles(L) {
  return '<div class="mbubs">' + (L || []).map(b => `<div class="mbub ${b[4] === "n" ? "nar" : "say"}" style="left:${b[0]}%;top:${b[1]}%;width:${b[2]}%">${esc(b[3])}</div>`).join("") + "</div>";
}
/* 音を流す：押したら、その話のせりふを最後まで続けて流す（1話1本のMP3）。もう一度押すと一時停止、また押すと続きから。開いただけでは流れない。 */
let snd = null;
function stopSound() { if (snd) { try { snd.pause(); } catch (e) {} snd = null; } }
function soundBtn(b) {
  if (!snd) return;
  b.textContent = snd.ended ? "🔊 もう一度 音を流す" : snd.paused ? (snd.currentTime > 0 ? "▶ つづきから流す" : "🔊 音を流す") : "⏸ 一時停止";
}
function toggleSound(b, src) {
  if (!snd || snd.src.indexOf(src) < 0) { stopSound(); snd = new Audio(src); ["play", "pause", "ended"].forEach(k => snd.addEventListener(k, () => soundBtn(b))); }
  if (snd.paused || snd.ended) { if (snd.ended) snd.currentTime = 0; snd.play().catch(() => notice("この端末では音を流せませんでした。")); } else snd.pause();
}
function read(n) {
  const e = D.eps[n], v = volOf(n); if (!e || !v) return;
  stopSound();
  if (!owns(v)) return vol(v.n);
  const pad = String(n).padStart(2, "0");
  const prev = D.eps[n - 1] && owns(volOf(n - 1)) ? n - 1 : 0, next = D.eps[n + 1] && volOf(n + 1) ? n + 1 : 0;
  app.innerHTML = `<article class="reader"><h1>第${n}話　${esc(e.title)}</h1><p class="sub">${esc(e.st)}</p>
    ${e.audio ? `<div class="snd"><button class="btn" id="snd">🔊 音を流す</button><small>せりふを最後まで続けて読みます。もう一度押すと止まります。　<a href="https://ondoku3.com/ja/" target="_blank" rel="noopener noreferrer">音声：音読さん</a></small></div>` : ""}
    ${e.pages.map((L, i) => `<div class="mimg"><img src="art/ep${pad}_p${i + 1}.webp" alt="第${n}話 ${i + 1}ページ" ${i ? 'loading="lazy"' : ""} decoding="async">${bubbles(L)}</div>`).join("")}
    <div class="nav">${prev ? `<button class="btn gray" data-e="${prev}">← 第${prev}話</button>` : ""}${next ? `<button class="btn" data-e="${next}">第${next}話 →</button>` : ""}</div>
    <button class="btn gray" data-v="${v.n}">第${v.n}巻の目次へ</button></article>`;
  if (e.audio) { const b = document.getElementById("snd"); b.onclick = () => toggleSound(b, e.audio); }
  toTop();
}
app.addEventListener("click", ev => {
  const b = ev.target.closest("button"); if (!b) return;
  if (b.dataset.v) return vol(+b.dataset.v);
  if (b.dataset.e && !b.classList.contains("soon")) return read(+b.dataset.e);
});
document.getElementById("home").onclick = home;
(function start() {
  const q = new URLSearchParams(location.search);
  if (q.get("ep")) return read(+q.get("ep"));
  if (q.get("v")) return vol(+q.get("v"));
  home();
})();
