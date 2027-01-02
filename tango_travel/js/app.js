/* =========================================================
   単語トラベル 本体（画面）
   ========================================================= */
const $ = id => document.getElementById(id);
const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"}[c]));
const app = $("app");
const show = h => { app.innerHTML = h; window.scrollTo(0, 0); try { demoTag(); } catch (e) {} };
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };

/* ---------- 旅の後半：次の都市までに必要な正解数（2026-12 変更） ----------
   130都市目までは今までどおり40問。131都市目から1都市ごとに2問ずつ増やす（131=42, 132=44 …）。上限は100問（160都市目で100、それ以降も100）。
   core.js・config.js は変えず、ここで TT.step（旅を進める処理）だけを同じ計算に差し替える。「あと○問」の表示も同じ stepsTo() を使う。
   到着ずみの都市・スタンプ・ポイント・途中の歩数は減らさない（必要数は40以上にしかならないので、今の途中歩数で勝手に進んだり戻ったりしない）。
   ゴール（217）のあとの歩数の上限は、今までどおり STEPS_PER_CITY（40）のまま。 */
function stepsTo(no) { const base = TT.C.STEPS_PER_CITY || 40; return no <= 130 ? base : Math.min(100, base + 2 * (no - 130)); }
TT.step = function (n) {
  const s = TT.get(); const arrived = [];
  s.step += n;
  while (s.city < 217 && s.step >= stepsTo(s.city + 1)) {
    s.step -= stepsTo(s.city + 1); s.city++; s.stamps.push({no: s.city, d: TT.today()}); arrived.push(s.city);
    TT.addPoints(10, s.city + "都市目に到着");
  }
  if (s.city >= 217) s.step = Math.min(s.step, TT.C.STEPS_PER_CITY || 40);
  TT.save(); return arrived;
};

/* ---------- データ ---------- */
const DB = {words: [], route: [], ready: false};
function parseCSV(t) {
  const rows = []; let row = [], f = "", q = false;
  t = t.replace(/^﻿/, "");
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (q) { if (c === '"') { if (t[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += c; }
    else if (c === '"') q = true;
    else if (c === ",") { row.push(f); f = ""; }
    else if (c === "\n") { row.push(f); rows.push(row); row = []; f = ""; }
    else if (c !== "\r") f += c;
  }
  if (f || row.length) { row.push(f); rows.push(row); }
  const h = rows.shift();
  return rows.filter(r => r.length > 1).map(r => Object.fromEntries(h.map((k, i) => [k, r[i] || ""])));
}
async function loadData() {
  const [w, r, art] = await Promise.all([
    fetch("data/words.csv").then(x => x.text()),
    fetch("data/route.csv").then(x => x.text()),
    fetch("img/cities/city-art.json", {cache: "no-cache"})
      .then(x => x.ok ? x.json() : null)
      .catch(() => null)
  ]);
  if (Number.isInteger(art?.through) && art.through >= 21 && art.through <= 217) cityArtThrough = art.through;
  DB.words = parseCSV(w).map(x => ({
    id: +x.id, grade: +x.grade || 0, prog: +x.program || 0, sec: x.section, en: x.english, ja: x.japanese,
    type: x.type, spell: x.spell === "1", req: x.required === "1", cat: x.category, region: x.region,
    basic: x.basic === "1", alt: x.alt ? x.alt.split("|") : []
  }));
  DB.route = parseCSV(r).map(x => ({no: +x.no, area: x.area, city: x.city, en: x.city_en, country: x.country, tr: x.transport, kind: x.kind, memo: x.memo}));
  DB.ready = true;
  try { if (window.TTZH) TTZH.apply(); } catch (e) {}
}

/* ---------- 音 ---------- */
// 平日 8:30〜15:40（祝日・長期休みをのぞく）は BGM を流さない（js/spendlock.js の TTLock）
function bgmQuiet() { try { return !!(window.TTLock && TTLock.quiet()); } catch (e) { return false; } }
setTimeout(() => { try { if (window.TTLock) { TTLock.bgm(SND.title); TTLock.bgm(SND.album); } } catch (e) {} }, 0);
const SND = {
  title: new Audio("audio/bgm_title.mp3?v=2.4"), album: new Audio("audio/bgm_album.mp3"), ctx: null, cur: null,
  on() { const s = TT.get(); return !!(s && s.sound) || !!SND.tmp; },
  tmp: false,
  play(name) {
    if (SND.cur && SND.cur !== SND[name]) SND.cur.pause();
    SND.cur = SND[name]; SND.cur.loop = true;
    if (SND.on() && !bgmQuiet()) { SND.cur.play().catch(() => {}); }
  },
  stop() { if (SND.cur) SND.cur.pause(); },
  toggle() {
    const s = TT.get();
    if (s) { s.sound = !s.sound; TT.save(); } else SND.tmp = !SND.tmp;
    if (SND.on()) { SND.beep(880, .08); if (SND.cur && !bgmQuiet()) SND.cur.play().catch(() => {}); } else SND.stop();
    if (SND.on() && bgmQuiet()) { try { TTLock.show(TTLock.bgmMessage); } catch (e) {} }   // 平日の昼間はお知らせ
    document.querySelectorAll(".sndbtn").forEach(b => b.textContent = SND.on() ? "🔊" : "🔇");
  },
  beep(f, d, type, when) {
    if (!SND.on()) return;
    try {
      SND.ctx = SND.ctx || new (window.AudioContext || window.webkitAudioContext)();
      const c = SND.ctx, o = c.createOscillator(), g = c.createGain(), t = c.currentTime + (when || 0);
      o.type = type || "sine"; o.frequency.value = f; g.gain.setValueAtTime(.18, t); g.gain.exponentialRampToValueAtTime(.001, t + d);
      o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + d + .02);
    } catch (e) {}
  },
  ok() { SND.beep(988, .12); SND.beep(1319, .22, "sine", .1); },
  ng() { SND.beep(220, .25, "square"); },
  fan() { [523, 659, 784, 1047].forEach((f, i) => SND.beep(f, .25, "triangle", i * .13)); }
};
const sndBtn = () => `<button class="iconbtn sndbtn" onclick="SND.toggle()">${SND.on() ? "🔊" : "🔇"}</button>`;

/* ---------- 読み上げ ---------- */
let VOICE = null;
function pickVoice() {
  const vs = speechSynthesis.getVoices().filter(v => /^en(-|_)/i.test(v.lang));
  VOICE = vs.find(v => /en[-_]US/i.test(v.lang) && /Samantha|Google US|Aaron|Nicky|Allison/i.test(v.name)) || vs.find(v => /en[-_]US/i.test(v.lang)) || vs[0] || null;
}
try { pickVoice(); speechSynthesis.onvoiceschanged = pickVoice; } catch (e) {}
/* 音読さんの音声：audio/w/w_xxxxxxxxxx.mp3（英語のSHA-1の先頭10けた）があればそれを鳴らす。
   ないとき・鳴らないときは、これまでどおり端末の声で読む。 */
function sha1hex(str) {
  const b = unescape(encodeURIComponent(str)), n = b.length, w = [];
  for (let i = 0; i < n; i++) w[i >> 2] |= b.charCodeAt(i) << (24 - (i % 4) * 8);
  w[n >> 2] |= 0x80 << (24 - (n % 4) * 8); w[(((n + 8) >> 6) << 4) + 15] = n * 8;
  let h0 = 0x67452301, h1 = 0xEFCDAB89, h2 = 0x98BADCFE, h3 = 0x10325476, h4 = 0xC3D2E1F0;
  const rol = (x, c) => (x << c) | (x >>> (32 - c)), W = new Array(80);
  for (let i = 0; i < w.length; i += 16) {
    let a = h0, b2 = h1, c = h2, d = h3, e = h4;
    for (let t = 0; t < 80; t++) {
      W[t] = t < 16 ? (w[i + t] | 0) : rol(W[t - 3] ^ W[t - 8] ^ W[t - 14] ^ W[t - 16], 1);
      const f = t < 20 ? ((b2 & c) | (~b2 & d)) + 0x5A827999 : t < 40 ? (b2 ^ c ^ d) + 0x6ED9EBA1 : t < 60 ? ((b2 & c) | (b2 & d) | (c & d)) + 0x8F1BBCDC : (b2 ^ c ^ d) + 0xCA62C1D6;
      const tmp = (rol(a, 5) + f + e + W[t]) | 0; e = d; d = c; c = rol(b2, 30); b2 = a; a = tmp;
    }
    h0 = (h0 + a) | 0; h1 = (h1 + b2) | 0; h2 = (h2 + c) | 0; h3 = (h3 + d) | 0; h4 = (h4 + e) | 0;
  }
  return [h0, h1, h2, h3, h4].map(x => (x >>> 0).toString(16).padStart(8, "0")).join("");
}
const SAY_AUDIO = new Audio(), SAY_FAIL = new Set();
const SAY_INTONATION = {
  "Thsomething Thsomething?": "Th... Th...?",
  "Umsomething Isomething I can't say it!": "Um... I... I can't say it!",
  "Whosomething are they?": "Who... are they?"
};
let sayToken = 0, sayTimer = 0;
function sayTTS(t, rate, token, tries = 0) {
  if (token !== sayToken) return;
  try {
    if (!VOICE) {
      pickVoice();
      if (!VOICE && tries < 15) {
        sayTimer = setTimeout(() => sayTTS(t, rate, token, tries + 1), 100);
        return;
      }
    }
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(t);
    u.lang = "en-US"; if (VOICE) u.voice = VOICE; u.rate = rate || .9;
    speechSynthesis.speak(u);
  } catch (e) {}
}
function say(text, rate) {
  const token = ++sayToken;
  const t = String(text).replace(/~|〜|～/g, "something").replace(/\.\.\./g, "something").trim();
  clearTimeout(sayTimer);
  SAY_AUDIO.onplaying = SAY_AUDIO.onerror = SAY_AUDIO.onended = null;
  try { speechSynthesis.cancel(); } catch (e) {}
  try { SAY_AUDIO.pause(); } catch (e) {}
  if (!t) return;
  const file = "audio/w/w_" + sha1hex(t).slice(0, 10) + ".mp3";
  const words = Object.prototype.hasOwnProperty.call(SAY_INTONATION, t) ? SAY_INTONATION[t] : t;
  if (SAY_FAIL.has(file)) return sayTTS(words, rate, token);
  let finished = false;
  const finish = (fallback, missing = false) => {
    if (finished || token !== sayToken) return;
    finished = true; clearTimeout(sayTimer);
    SAY_AUDIO.onplaying = SAY_AUDIO.onerror = SAY_AUDIO.onended = null;
    if (fallback) {
      try { SAY_AUDIO.pause(); } catch (e) {}
      if (missing) SAY_FAIL.add(file);
      sayTTS(words, rate, token);
    }
  };
  SAY_AUDIO.onplaying = () => {
    clearTimeout(sayTimer);
    sayTimer = setTimeout(() => finish(true), Math.max(7000, 4500 + t.length * 150));
  };
  SAY_AUDIO.onended = () => finish(false);
  SAY_AUDIO.onerror = () => finish(true, SAY_AUDIO.error?.code === 4);
  sayTimer = setTimeout(() => finish(true), 3000);
  try {
    SAY_AUDIO.src = file;
    SAY_AUDIO.playbackRate = rate ? Math.max(.6, rate / .9) : 1;
    SAY_AUDIO.preservesPitch = true;
    const p = SAY_AUDIO.play();
    if (p && p.catch) p.catch(e => finish(true, e?.name === "NotSupportedError"));
  } catch (e) { finish(true); }
}

/* ---------- 効果 ---------- */
function pop(text, color) {
  const d = document.createElement("div"); d.className = "pop"; d.textContent = text; d.style.color = color || "#2fae66";
  $("fx").appendChild(d); setTimeout(() => d.remove(), 950);
}
// 小さめの文字で、ゆっくり出して消す（音なし）
function note(text) {
  const d = document.createElement("div"); d.className = "pop note"; d.textContent = text;
  $("fx").appendChild(d); setTimeout(() => d.remove(), 3300);
}
// ボーナスのお祝い（Programコンプリート・クリスマス・お年玉）を1つずつ出す
function showBonus() {
  const q = TT.takeBonusQueue(); if (!q.length) return;
  const one = () => {
    const x = q.shift(); if (!x) return;
    if (/^Program \d+ コンプリート！$/.test(x.h)) return pcReflect(x, one);
    if (x.m && MANGA_GIFT[x.m]) return giftManga(x, one);
    const o = overlay(`<div class="center"><img src="img/ui/ui_trophy.webp" style="width:110px"><div class="h1" style="font-size:30px">${esc(x.h)}</div><div class="big">＋${x.n}ポイント</div><button class="btn gold" id="bnok">やったね！</button></div>`);
    o.querySelector("#bnok").onclick = () => { o.remove(); one(); };
  };
  one();
}
/* ---------- クリスマス・お年玉のスーパープレゼント（2026-12-20 上村先生） ----------
   決めた期間（クリスマス12/23〜25、お年玉1/1〜3）のうち、最初に開いた日に1回。1000ポイント。
   ポイントは TT.dayBonus() で先に足してある（ここでは足さない）。受け取りの記録は今までどおり1つ（二重につかない）。
   箱をタップ→1コマ目→ボタン→2コマ目→ボタン→最後に＋ポイント。
   最後の「やったね！」を押すまでは、途中で閉じても次に開いたとき最初から出る（ポイントは増えない）。
   絵がまだないときは、絵文字の仮の絵で動く。絵は img/<id>/<id>1.webp・<id>2.webp（960×640）。 */
const MANGA_GIFT = {
  xmas: {icon: "🎄", box: "🎁", e1: "🎂", e2: "✉️",
    s1: "メリークリスマス！　いつもがんばっているきみに、みんなでケーキを用意したよ。", b1: "🍰 一切れもらう",
    s2: "最初の一切れは、きみの分。……あれ？　お皿の下に、何かあるよ。", b2: "✉️ 招待状を開く",
    endIcon: "✉️", endTitle: "つぎの旅への招待状", endText: "来年も、いっしょに世界を回ろう！"},
  otoshidama: {icon: "🎍", box: "🧧", e1: "🎍", e2: "🧧",
    s1: "あけましておめでとう！　今年も、いっしょに旅をしよう。みんなから、きみにお年玉があるよ。", b1: "🧧 ポチ袋を受け取る",
    s2: "開けてごらん。……中に、何か入っているよ。", b2: "✨ 中を見る",
    endIcon: "🧧", endTitle: "お年玉", endText: "今年も、新しい言葉と出会う旅へ！"}
};
function giftManga(x, next) {
  const g = MANGA_GIFT[x.m];
  const pic = (f, alt) => `<div style="position:relative;width:100%;aspect-ratio:3/2;border-radius:14px;overflow:hidden;background:#e8f1fb"><div style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-size:64px">${alt}</div><img src="img/${x.m}/${x.m}${f}.webp" alt="" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover" onerror="this.remove()"></div>`;
  const say = t => `<div style="font-size:19px;font-weight:700;line-height:1.6;margin:12px 0">${t}</div>`;
  const o = overlay(`<div class="center" id="xmbody"></div>`);
  const body = o.querySelector("#xmbody");
  const step = n => {
    if (n === 0) { body.innerHTML = `<div class="h1" style="font-size:28px">${g.icon} ${esc(x.h)}</div><button id="xmbox" aria-label="プレゼントを開ける" style="font-size:110px;background:none;border:none;cursor:pointer;line-height:1.2">${g.box}</button>${say("タップして開けよう！")}`; body.querySelector("#xmbox").onclick = () => step(1); return; }
    if (n === 1) { body.innerHTML = pic(1, g.e1) + say(g.s1) + `<button class="btn gold" id="xmgo" style="width:100%">${g.b1}</button>`; body.querySelector("#xmgo").onclick = () => step(2); return; }
    if (n === 2) { body.innerHTML = pic(2, g.e2) + say(g.s2) + `<button class="btn gold" id="xmgo" style="width:100%">${g.b2}</button>`; body.querySelector("#xmgo").onclick = () => step(3); return; }
    body.innerHTML = `<div style="font-size:60px">${g.endIcon}</div><div class="h1" style="font-size:26px">${g.endTitle}</div>${say(g.endText)}<div class="big">＋${x.n}ポイント</div><button class="btn gold" id="bnok">やったね！</button>`;
    body.querySelector("#bnok").onclick = () => { TT.mangaSeen(); o.remove(); next(); };
  };
  step(0);
}
/* ---------- Programコンプリートのふり返りと星（2026-12-18 上村先生） ----------
   見せ方だけ。ポイントは TT.programDone() で今までどおり先に足してある（ここでは足さない・記録しない）。
   書いた文は保存も送信もしない（画面を閉じたら消える）。スキップできる。効果音なし。
   動きを減らす設定（prefers-reduced-motion）では、星は動かさず最初から止めて出す。 */
function pcReflect(x, next) {
  const o = overlay(`<div class="center"><div class="h1" style="font-size:28px">${esc(x.h)}</div>
    <label for="pcrf" style="display:block;font-weight:700;margin:10px 0 6px">今日、使えるようになった英語を一つ書こう</label>
    <textarea id="pcrf" rows="2" maxlength="200" style="width:100%;box-sizing:border-box;font-size:18px;padding:8px;border-radius:10px;border:2px solid #f0a919" placeholder="例：I like soccer."></textarea>
    <div id="pcer" style="color:#b3261e;font-size:14px;min-height:20px;margin-top:4px"></div>
    <button class="btn gold" id="pcok" style="width:100%">書けた！</button>
    <button class="btn" id="pcsk" style="width:100%;margin-top:8px">スキップ</button></div>`);
  const ta = o.querySelector("#pcrf"), er = o.querySelector("#pcer");
  ta.oninput = () => { er.textContent = ""; };
  let done = false;
  const go = () => {
    if (done) return; done = true; ta.blur();
    const card = o.querySelector(".card"); card.classList.add("pcsky");
    const still = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
    card.innerHTML = `<div class="pcstars" aria-hidden="true"></div><div class="pcstar${still ? " still" : ""}" aria-hidden="true">★</div>
      <div class="pcmsg${still ? " still" : ""}"><div class="h1" style="color:#fff3c4;font-size:26px">完了ボーナス<br>${x.n}ポイント</div>
      <button class="btn gold" id="bnok">やったね！</button></div>`;
    const sk = card.querySelector(".pcstars");
    for (let i = 0; i < 30; i++) { const t = document.createElement("i"); t.style.left = (i * 37 % 100) + "%"; t.style.top = (i * 53 % 100) + "%"; sk.appendChild(t); }
    card.querySelector("#bnok").onclick = () => { o.remove(); next(); };
  };
  o.querySelector("#pcok").onclick = () => { if (!ta.value.trim()) { er.textContent = "書いてから押そう（書かないときは「スキップ」）"; return; } go(); };
  o.querySelector("#pcsk").onclick = go;
}
/* ---------- ほかのトラベル（12/19 上村さん：英文法・漢字・理科をまとめる。増えてもここに足すだけ） ---------- */
function goGram() { try { applyGrammarPoints(); } catch (e) {} location.href = "eibunpo/index.html"; }
function goKanji() { location.href = "/kanji-travel/"; }   // 同じ uemura17chu.github.io の中（iPad で使う）
function popClose(o, back) {   // 窓を閉じる（「もどる」・Esc）。閉じたら押したボタンにもどる
  const close = () => { document.removeEventListener("keydown", onKey); o.remove(); try { if (back && back.isConnected) back.focus(); } catch (e) {} };
  const onKey = e => { if (e.key === "Escape") close(); };
  document.addEventListener("keydown", onKey); return close;
}
// 理科トラベル（確認版）：まだ本編がないので、どこにも移らず「準備中」の窓を出すだけ。記録・コインには触らない
const RIKA_OPEN = true;   // 12/19：理科トラベルを生徒にも開く（第1話。第2話からは理科トラベルの中で「いま作っています」）。止めるときは false
function rikaLabel() { return TT.isTester() ? "先生の確認用：中を見る" : RIKA_OPEN ? "" : "準備中"; }   // 12/22 上村先生：「第1話がはじまったよ」の表記はいらない
function showRikaSoon(back) {
  if (RIKA_OPEN || TT.isTester()) { location.href = "/rika-travel/"; return; }   // 12/19：第1話から生徒にも開く（RIKA_OPEN）。先生の確認用番号はいつでも中へ
  const o = overlay(`<div class="h1" style="font-size:22px">🔬 理科トラベル</div>
    <p style="font-size:17px;font-weight:800;margin:10px 0 4px">理科トラベル・準備中</p>
    <p class="hint" style="margin:0 0 12px">もうすぐ始まります。楽しみに待っていてね。</p>
    <button class="btn gray" id="rikaBack">もどる</button>`);
  const close = popClose(o, back), b = o.querySelector("#rikaBack"); b.onclick = close; b.focus();
}
// 12/20 上村さん：歴史・地理・公民トラベルの入口。05:54「全部公開して、制作中ですというメッセージに」。公開したら、その教科だけ true にする（true にするまでは「準備中」の窓だけ。中のページには移らない）
// 12/25 上村先生：ほかのトラベル一覧に数学を追加。押したら準備中、本編へ移らない。
const SHAKAI_OPEN = {rekishi: true, chiri: true, koumin: true, sugaku: true};
const SHAKAI = {rekishi: ["🏺", "歴史トラベル", "#8a2a3a", "/rekishi-travel/"], chiri: ["🗺️", "地理トラベル", "#1f6f8b", "/chiri-travel/"], koumin: ["🏛️", "公民トラベル", "#c8661c", "/koumin-travel/"], sugaku: ["📐", "数学トラベル", "#3b5bdb", "/sugaku-travel/"]};
// 12/25 数学トラベルの事前アンケート。フォーム送信後に自己申告で100ポイント、同じ学習記録では1回だけ。
const MATH_SURVEY_URL = "https://forms.cloud.microsoft/r/qmab8LDv4W?origin=lprLink";
const MATH_SURVEY_KEY = "mathSurvey20261225";
function mathSurveyEntry(s) { return s && s.entryYear && TT.curNum() ? String(s.entryYear) + ":" + TT.curNum() : ""; }
function mathSurveyClaimed(s) { return !!(s && s.bonus && s.bonus.ev && s.bonus.ev[MATH_SURVEY_KEY]); }
function mathSurveyWasOpened(s) { try { return !!mathSurveyEntry(s) && sessionStorage.getItem(MATH_SURVEY_KEY) === mathSurveyEntry(s); } catch (_) { return false; } }
function mathSurveyAward() {
  const s = TT.get(); if (!s || !mathSurveyEntry(s) || !mathSurveyWasOpened(s)) return "notOpened";
  if (mathSurveyClaimed(s)) return "already";
  const k = TT.KEY || "tangoTravel_v1";
  let raw, disk;
  try { raw = localStorage.getItem(k); disk = JSON.parse(raw); } catch (_) { return "saveFailed"; }
  // 別タブや引っ越しで記録が変わっていれば、古いメモリで上書きしない。
  if (!disk || disk.v !== 1 || JSON.stringify(disk) !== JSON.stringify(s)) return "reload";
  if (mathSurveyClaimed(disk)) return "already";
  if (!Number.isFinite(s.points) || !Array.isArray(s.book)) return "reload";
  const old = {points:s.points, book:s.book, bonus:s.bonus, hadBonus:Object.prototype.hasOwnProperty.call(s,"bonus")};
  s.points += 100;
  s.book = [{d:TT.today(),t:"数学トラベル アンケート",n:100,b:s.points}].concat(s.book).slice(0,300);
  s.bonus = Object.assign({pc:{},ev:{},q:[]},s.bonus || {});
  s.bonus.ev = Object.assign({},s.bonus.ev || {},{[MATH_SURVEY_KEY]:TT.today()});
  let ok=false;
  try { ok = localStorage.getItem(k) === raw && TT.save() === true; } catch (_) {}
  if (!ok) { s.points=old.points; s.book=old.book; if(old.hadBonus)s.bonus=old.bonus;else delete s.bonus; return "saveFailed"; }
  return "ok";
}
function showMathSurvey(back) {
  const s=TT.get(), claimed=mathSurveyClaimed(s), opened=mathSurveyWasOpened(s);
  const o=overlay(`<div class="h1" style="font-size:22px">📐 数学トラベル</div>
    ${SHAKAI_OPEN.sugaku ? `<a class="btn" id="mathOpen" href="/sugaku-travel/" style="display:block;text-align:center;text-decoration:none;background:#3b5bdb;font-size:19px">📐 数学トラベルを開く</a>` : `<p style="font-size:17px;font-weight:800">🚧 準備中です</p>`}
    <p>中学校の数学を中心に、小学校から大学までの数学が物語でつながる旅です。みんなの意見を聞かせてね。</p>
    <p style="font-weight:800;color:#8b5611">アンケートに回答してくれた人に100ポイントプレゼント！（1回限り）</p>
    <a class="btn" id="mathSurveyForm" href="${MATH_SURVEY_URL}" target="_blank" rel="noopener" style="display:block;text-align:center;text-decoration:none;background:#3b5bdb">アンケートに答える</a>
    <p class="hint">フォームを送信したら、この画面へ戻って「回答しました」を押してね。</p>
    <button class="btn gold" id="mathSurveyClaim" ${claimed||!opened?"disabled":""}>${claimed?"100ポイント受け取り済み":"回答しました（100ポイント受け取る）"}</button>
    <p class="hint" id="mathSurveyMsg" role="status"></p>
    ${TT.isTester() && !SHAKAI_OPEN.sugaku ? `<a class="btn" href="/sugaku-travel/" style="display:block;text-align:center;text-decoration:none;background:#3b5bdb">先生用の枠を開く</a>` : ""}
    <button class="btn gray" id="mathSurveyBack">もどる</button>`);
  const close=popClose(o,back), claim=o.querySelector("#mathSurveyClaim"), msg=o.querySelector("#mathSurveyMsg");
  o.querySelector("#mathSurveyForm").onclick=()=>{
    if(!mathSurveyEntry(TT.get()))return;
    try { sessionStorage.setItem(MATH_SURVEY_KEY,mathSurveyEntry(TT.get())); } catch(_){ msg.textContent="回答後に同じ画面を開き直してください。";return; }
    if(!mathSurveyClaimed(TT.get()))claim.disabled=false;
  };
  claim.onclick=()=>{
    claim.disabled=true;
    const result=mathSurveyAward();
    if(result==="ok"||result==="already"){claim.textContent="100ポイント受け取り済み";msg.textContent=result==="ok"?"回答ありがとう！100ポイントをプレゼントしました。":"すでに受け取り済みです。";return;}
    msg.textContent=result==="notOpened"?"先にアンケートを開いて、送信してね。":result==="reload"?"記録が変わったため、ページを開き直してもう一度ためしてね。":"保存できませんでした。ポイントは増えていません。";
    claim.disabled=false;
  };
  o.querySelector("#mathSurveyBack").onclick=close;
}

function showShakai(k, back) {
  // 1/2 上村先生：公開したら、アンケートの画面は全部とばして、すぐ数学トラベルを開く（公開前＝SHAKAI_OPEN.sugaku が false の間は、今までどおりアンケートの画面）。
  if (k === "sugaku" && !SHAKAI_OPEN.sugaku) return showMathSurvey(back);
  const t = SHAKAI[k];
  if (SHAKAI_OPEN[k]) { location.href = t[3]; return; }
  const o = overlay(`<div class="h1" style="font-size:22px">${t[0]} ${t[1]}</div>
    <p style="font-size:17px;font-weight:800;margin:10px 0 4px">🚧 ${k === "sugaku" ? "準備中です" : "制作中です"}</p>
    <p class="hint" style="margin:0 0 12px">もうすぐ読めるようになります。楽しみに待っていてね。</p>
    <button class="btn gray" id="skBack">もどる</button>`);
  const close = popClose(o, back), b = o.querySelector("#skBack"); b.onclick = close; b.focus();
}
// 12/27 上村先生：「ほかのトラベル」の下の方に、すき間をあけて、級別・中国語・ロシア語・韓国語（チャレッソヨ）。全生徒に公開
const LANGS = [
  ["eiken", "📝", "級別英語練習", "聞く・読む・語順を練習", "#b0436e", "/eiken/"],
  ["chuken", "🐼", "中国語", "はじめての中国語", "#b3541e", "/chuken/"],
  ["russian", "🪆", "ロシア語", "はじめてのロシア語", "#a8323e", "rewards/russian/index.html"],
  ["korean", "🗣️", "チャレッソヨ！", "聞いて、まねする韓国語", "#5b3fa8", "korean/index.html"]
];
function goLang(k) { try { sessionStorage.setItem("tt_back", "home"); } catch (e) {} location.href = LANGS.find(x => x[0] === k)[5]; }
function showTravels(back) {
  const o = overlay(`<div class="h1" style="font-size:22px">🧳 ほかのトラベル</div>
    <button class="btn" id="tvGram" style="background:#2f7fd8">📘 英文法トラベル<small style="display:block;font-size:13px;font-weight:700;opacity:.9">英文法を一気に総復習</small></button>
    <button class="btn" id="tvKanji" style="background:#7b4fc9">✍️ 漢字トラベル<small style="display:block;font-size:13px;font-weight:700;opacity:.9">指で漢字を書く（iPad）</small></button>
    <button class="btn" id="tvRika" style="background:#2f9e62">🔬 理科トラベル${rikaLabel() ? `<small style="display:block;font-size:13px;font-weight:700;opacity:.9">${rikaLabel()}</small>` : ""}</button>
    ${Object.keys(SHAKAI).map(k => `<button class="btn" id="tv_${k}" style="background:${SHAKAI[k][2]}">${SHAKAI[k][0]} ${SHAKAI[k][1]}${(SHAKAI_OPEN[k] || k === "sugaku") ? "" /* 12/22 上村先生：「第1話は読めます（続きは制作中です）」はいらない */ : `<small style="display:block;font-size:13px;font-weight:700;opacity:.9">制作中です</small>`}</button>`).join("")}
    <div id="tvLangs" style="margin-top:34px;display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));column-gap:10px">${LANGS.map(x => `<button class="btn" id="tl_${x[0]}" style="background:${x[4]}">${x[1]} ${x[2]}<small style="display:block;font-size:13px;font-weight:700;opacity:.9">${x[3]}</small></button>`).join("")}</div>
    <button class="btn gray" id="tvBack">もどる</button>`);
  const cd = o.querySelector(".card"); cd.style.maxHeight = "100%"; cd.style.overflowY = "auto"; cd.style.webkitOverflowScrolling = "touch";   // ボタンがふえたので、小さい画面では中をスクロール
  const close = popClose(o, back);
  LANGS.forEach(x => { o.querySelector("#tl_" + x[0]).onclick = () => goLang(x[0]); });
  Object.keys(SHAKAI).forEach(k => { o.querySelector("#tv_" + k).onclick = () => { close(); showShakai(k, back); }; });
  o.querySelector("#tvGram").onclick = goGram;
  o.querySelector("#tvKanji").onclick = goKanji;
  o.querySelector("#tvRika").onclick = () => { close(); showRikaSoon(back); };
  o.querySelector("#tvBack").onclick = close;
  o.querySelector("#tvGram").focus();
}
function overlay(html) {
  const d = document.createElement("div"); d.className = "overlay"; d.innerHTML = `<div class="card">${html}</div>`;
  document.body.appendChild(d); return d;
}

/* ---------- アバター ---------- */
const H = {1: 1.00, 2: .98, 3: 1.02, 4: .94, 5: 1.04, 6: 1.03, 7: 1.00, 8: 1.10, 9: .97, 10: 1.03};
const GROUPS = [
  {id: "solo", name: "ひとり旅", m: null},
  {id: "A", name: "冬休みの3人", m: [1, 6, 7]},
  {id: "B", name: "女子2人＋男子1人", m: [2, 3, 8]},
  {id: "C", name: "男子3人", m: [8, 9, 10]},
  {id: "D", name: "女子3人", m: [2, 4, 5]},
  {id: "I", name: "女子3人＋男子2人", m: [3, 4, 5, 9, 10]},
  {id: "H", name: "男子3人＋女子2人", m: [6, 7, 8, 1, 2]},
  {id: "F", name: "男子5人", m: [6, 7, 8, 9, 10]},
  {id: "G", name: "女子5人", m: [1, 2, 3, 4, 5]}
];
const charSrc = (n, pose) => `img/chars/char${String(n).padStart(2, "0")}_${pose}.webp`;
function members(av) {
  if (!av) return [1];
  if (av.group === "solo") return [av.lead];
  const g = GROUPS.find(x => x.id === av.group); const m = g.m.filter(x => x !== av.lead);
  return [av.lead].concat(m);
}
// 並び：主人公をまん中・手前に。ほかは左右に交互
function groupHTML(av, pose, baseH) {
  const ms = members(av); baseH = baseH || 84;
  const pos = ms.length === 1 ? [50] : ms.length === 3 ? [50, 27, 73] : [50, 31, 69, 13, 87];
  const poses = ["wave", "point", "wave", "walk", "point"];
  return ms.map((n, i) => {
    const p = i === 0 ? pose : (pose === "walk" || pose === "jump" ? pose : poses[i]);
    const h = baseH * H[n] * (i === 0 ? 1 : .9);
    return `<img src="${charSrc(n, p)}" style="left:${pos[i]}%;height:${h}%;transform:translateX(-50%);z-index:${10 - i}" class="${pose === "jump" ? "hop" : ""}" alt="">`;
  }).join("");
}

/* ---------- 都市の場面 ---------- */
let cityArtThrough = 21;
const cityImg = no => no <= cityArtThrough ? `img/cities/city${String(no).padStart(3, "0")}.webp` : "";
function sceneHTML(no, pose) {
  const c = DB.route[no - 1] || DB.route[0]; const s = TT.get();
  const img = cityImg(no);
  return `<div class="scene">
    ${img ? `<div class="bg" style="background-image:url(${img})"></div>` : `<div class="noimg"><b>${esc(c.city)}</b><i>${esc(c.en)}　/　${esc(c.country)}</i></div>`}
    <div class="label"><small>${no}都市目　${esc(c.country)}</small>${esc(c.city)}</div>
    <div class="who">${groupHTML(s.avatar, pose || "wave")}</div>
  </div>`;
}

/* ---------- 起動 ---------- */
async function boot() {
  show(`<div class="title"><div class="logo"><div class="en">TANGO <span>TRAVEL</span></div><div class="ja">読みこみ中…</div></div></div>`);
  try { await loadData(); } catch (e) {
    show(`<div class="card"><div class="h1">データが読みこめませんでした</div><div class="hint">インターネットにつながっているか確かめて、もう一度開いてください。</div></div>`); return;
  }
  // この開き方で記録が残せるか、先に確かめる
  let canSave = false;
  try { localStorage.setItem("tt_check", "1"); canSave = localStorage.getItem("tt_check") === "1"; localStorage.removeItem("tt_check"); } catch (e) {}
  if (!canSave) return showNoStorage();
  if (/[#&]fix=/.test(location.hash)) { const fx = TT.parseFix(location.hash); history.replaceState(null, "", location.href.split("#")[0]); return showFixConfirm(fx); }
  try { gramDropIfNoRecord(); applyGrammarPoints(); } catch (e) {}
  try { rikaDropIfNoRecord(); applyRikaPoints(); } catch (e) {}
  try { shakaiDropIfNoRecord(); applyShakaiPoints(); } catch (e) {}
  const lc = TT.lifecycle();
  // 試し用の番号（作りものの記録）は、次の学年の番号に引きつがない。学年が変わったら消して、最初から
  if (TT.isDemo() && lc !== "fresh" && TT.needNumber()) { try { Move.wipe(); } catch (e) { TT.clearAll(); } return showTitle("試し用の記録は消しました"); }
  if (lc === "fresh") { TT.clearAll(); return showTitle("新しい旅を始めます"); }
  if (lc === "farewell") return showFarewell();
  // 作品やミッションから「もどる」で帰ってきたときは、最初の画面ではなく元の画面へ
  let bk = ""; try { bk = sessionStorage.getItem("tt_back") || ""; sessionStorage.removeItem("tt_back"); } catch (e) {}
  const s0 = TT.get();
  if (bk && s0 && s0.entryYear && !TT.needNumber() && s0.name && s0.avatar) {
    // 英文法トラベルから「ことばの部屋」「全都市アルバム」などへ行き、そこから帰ってきたときは英文法トラベルへ
    if (bk === "gram") { location.replace("eibunpo/index.html#/levels"); return; }
    if (bk === "kotoba") { location.replace("kotoba.html"); return; }
    if (bk.indexOf("play:") === 0) return Play.menu(bk.slice(5) || undefined);
    // 英文法トラベルの下のタイル（会員カード・旅の地図・旅のアルバム・ポイント通帳・先生に報告）から来たとき
    if (bk.indexOf("go:") === 0) { const f = {card: showCard, map: showMap, alb: showAlbum, book: showBook, rep: showReport}[bk.slice(3)]; showHome(); if (f) { backToGram = true; f(); } return; }
    return showHome();
  }
  showTitle();
}
function showNoStorage() {
  show(`<div class="card" style="max-width:640px;margin:30px auto">
    <div class="h1">⚠ この開き方では、記録が保存できません</div>
    <div class="hint" style="font-size:16px;line-height:1.8">このままだと、開くたびに出席番号と名前を聞かれ、練習の記録も消えてしまいます。次のどれかが原因です。</div>
    <ol style="line-height:1.9;font-size:16px">
      <li><b>プライベートブラウズになっている</b><br>Safariの画面の下（または上）が黒っぽいときはプライベートです。タブのボタン →「プライベート」を切りかえて、ふつうのタブで開き直してください。</li>
      <li><b>TeamsやLINEなど、ほかのアプリの中で開いている</b><br>右上の「…」や共有ボタンから「Safariで開く」を選んでください。</li>
      <li><b>Cookieをすべてブロックする設定になっている</b><br>「設定」→「アプリ」→「Safari」→「すべてのCookieをブロック」をオフにしてください。</li>
    </ol>
    <div class="msg ok">開き直せたら、Safariの共有ボタン（四角から上向きの矢印が出ているボタン）→「ホーム画面に追加」をして、次からはホーム画面のアイコンから開いてください。</div></div>`);
}
/* ---------- ホーム画面のアイコンへのお引っ越し（臨時のお知らせ） ---------- */
const isIOSdev = () => /iPad|iPhone/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
const isIcon = () => !!(window.navigator.standalone || matchMedia("(display-mode: standalone)").matches);
const isIPad = () => /iPad/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
const isIPhone = () => /iPhone/.test(navigator.userAgent);
// 止めるのはiPadだけ（学校のiPad）。iPhoneのSafariは今までどおり使え、小さい案内だけ出す
const needIcon = () => isIPad() && !isIcon();
/* 1/2 上村先生：スマホで使っている人には、開くたびに知らせる（使えなくはしない）。×で閉じても、消えるのはその回だけ。
   何も保存しない（前の案の tt_phoneNote は読まない・消さない）。学習の記録・成績QR・引っ越しQRには関係しない。 */
let phoneNoteShut = false;
const isSmartPhone = () => { try { return isIPhone() || /Android.+Mobile/.test(navigator.userAgent); } catch (e) { return false; } };
function phoneMoveNote() {
  if (phoneNoteShut || !isSmartPhone()) return "";
  return `<div class="card hint" id="phoneNote" style="position:relative;max-width:520px;margin:10px auto;text-align:left;line-height:1.75;padding-right:36px">📱 <b>スマホで使っている人へ</b><br>できるだけ、いつも使っている学校のiPadで学習を続けましょう。<br>引っ越しで<b>移るもの</b>：覚えた単語、旅の進み、ポイント、コインで交換したもの。<br><b>移らないもの</b>：英文法トラベルの進み、歴史・数学などほかのトラベルの記録、まだコインにかえていない「星のかけら」、レオ・キラとの会話、分かれ道ゲームの記録。<br>引っ越しは必要なときだけ。くわしくは「📦 引っ越し」の画面で見られます。<button id="phoneNoteX" aria-label="閉じる" style="position:absolute;top:4px;right:6px;border:0;background:none;font-size:24px;font-weight:900;color:#667;cursor:pointer;padding:4px 8px">×</button></div>`;
}
function phoneMoveNoteBind() { const x = $("phoneNoteX"); if (x) x.onclick = () => { phoneNoteShut = true; const n = $("phoneNote"); if (n) n.remove(); }; }
const phoneHint = () => isIPhone() && !isIcon() ? `<div class="card hint" style="max-width:520px;margin:10px auto;text-align:left">📌 記録を消さないために、Safariの共有ボタン → 「ホーム画面に追加」から開くと安心です。</div>` : "";
// iPadのSafari（Teamsから開いたときも）では練習に進めない（iPhoneは止めない）。先生の確認用番号の端末だけは進める
// 2026年12月15日（火）午前3時（日本時間）から、iPadのSafariでは練習に進めない。それまでは「まもなく」のお知らせだけ出す
const ICON_GATE_AT = Date.UTC(2026, 11, 14, 18, 0, 0);   // = 日本時間 12/15 03:00
const ICON_GATE_LABEL = "12月15日（火）";
const gateOn = () => Date.now() >= ICON_GATE_AT;
const iconGate = () => needIcon() && gateOn() && !(TT.isTester && TT.isTester());
// 全部「覚えた」になっているのに、まだコンプリートのボーナスをもらっていないProgram
function retroPrograms() {
  const s = TT.get(); if (!s || !s.entryYear) return [];
  const got = (s.bonus && s.bonus.pc) || {}, seen = {}, out = [];
  DB.words.forEach(w => { if (w.req && w.prog) seen[w.grade + "-" + w.prog] = [w.grade, w.prog]; });
  Object.keys(seen).forEach(k => {
    if (got[k]) return;
    const [g, p] = seen[k]; const ws = DB.words.filter(w => w.req && w.grade === g && w.prog === p);
    if (ws.length && ws.every(x => TT.mastered(x))) out.push({k, p});
  });
  return out;
}
// さかのぼりボーナス：ホーム画面のアイコンから開いたとき（iPad以外の端末はそのまま）に、1Programにつき1回だけ
function retroGrant() {
  if (needIcon()) return;
  retroPrograms().forEach(x => TT.programDone(x.k, "Program " + x.p + "（さかのぼり）"));
}
function iconNoteHTML(big) {
  const reg = !!(TT.get() && TT.get().entryYear);
  const rp = reg ? retroPrograms().length : 0, bonus = rp * (TT.C.BONUS_PROGRAM || 0);
  const on = gateOn();
  return `<div class="card" style="border:4px solid ${on ? "#d64545" : "#e0a400"};background:${on ? "#fff4f4" : "#fffbe8"};text-align:left;${big ? "" : "margin:10px 0"}">
    <div style="font-size:${big ? 24 : 20}px;font-weight:900;color:${on ? "#b42323" : "#7a5200"}">${on ? "⚠️ まだホーム画面にアイコンを作っていない人へ" : `📢 ${ICON_GATE_LABEL}から、Teamsより練習することができなくなります`}</div>
    <div style="font-size:${big ? 20 : 16}px;font-weight:900;margin:6px 0">${on ? "この作業をしないと、ここから先へは進めません。" : "今のうちに、ホーム画面のアイコンに引っ越してください。"}</div>
    <div class="hint" style="font-size:15px;line-height:1.7">TeamsやSafariから開くと、記録が消えてしまうことがあります。ホーム画面のアイコンから開けば安心です。${reg ? "今までの記録も、そのまま引っ越せます。" : ""}${bonus ? `<br><b style="color:#1d6b40">🎁 アイコンから開くと、さかのぼりボーナス ${bonus} コインがもらえます！</b>` : ""}</div>
    <div style="font-size:${big ? 19 : 16}px;font-weight:900;margin:10px 0 4px">あてはまる方を押してね</div>
    <button class="btn gold" id="icgOld">📚 もう単語トラベルで勉強したことがある人<small style="display:block;font-size:13px;font-weight:600">今までのポイントや記録を、QRでアイコンに引っ越す（4つの手順）</small></button>
    <button class="btn" id="icgNew" style="margin-top:8px">🌱 まだ一度も勉強したことがない人<small style="display:block;font-size:13px;font-weight:600">ホーム画面に追加するだけ（1つの手順）</small></button>
    <div style="margin-top:10px;padding:8px 12px;border-radius:10px;background:#eef6ff;font-size:17px;font-weight:800;line-height:1.7">🙋 よくわからない人は、知っている友だちに聞いてください。<br>それでもよくわからない人は、<b>12月14日（月）のお昼休み</b>に<b>4階学習室</b>に来てください。</div>
    ${reg ? `<div style="margin-top:10px;font-size:17px;font-weight:800;line-height:1.7">古い単語トラベルの引っ越しQRを保存したら、ホーム画面のアイコンから開いて、記録があるか確認してね。</div>
    <button class="btn gray" id="mvagain" style="font-size:15px">📦 古い単語トラベルの引っ越しQRを出す（もう一度出すときも、ここ）</button>` : ""}</div>`;
}
const SHARE_ICON = `<svg viewBox="0 0 24 28" width="1.1em" height="1.3em" style="vertical-align:-0.25em" fill="none" stroke="#2f7fd8" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M8 11H5v15h14V11h-3"/><path d="M12 18V2"/><path d="M7.5 6.5L12 2l4.5 4.5"/></svg>`;
// 手順の絵（SVG）
const ICON_ART = {
  send: `<svg viewBox="0 0 300 190" width="100%" style="max-width:320px"><rect x="20" y="8" width="260" height="174" rx="16" fill="#222"/><rect x="30" y="18" width="240" height="154" rx="8" fill="#f3f7fb"/>
    <text x="150" y="48" text-anchor="middle" font-size="12" font-weight="900" fill="#333">📱 ホーム画面のアイコンから開こう</text>
    <rect x="40" y="72" width="220" height="44" rx="12" fill="#f5b21b"/><text x="150" y="99" text-anchor="middle" font-size="12" font-weight="900" fill="#4a3200">📦 古い単語トラベルの引っ越しQRを出す</text>
    <text x="205" y="150" font-size="40">👆</text></svg>`,
  shot: `<svg viewBox="0 0 340 240" width="100%" style="max-width:400px">
    <rect x="40" y="44" width="270" height="180" rx="16" fill="#222"/><rect x="50" y="54" width="250" height="160" rx="8" fill="#fff"/>
    <rect x="150" y="94" width="56" height="56" fill="#fff" stroke="#000" stroke-width="3"/><rect x="157" y="101" width="13" height="13"/><rect x="186" y="101" width="13" height="13"/><rect x="157" y="130" width="13" height="13"/><rect x="176" y="116" width="8" height="8"/><rect x="188" y="132" width="8" height="8"/>
    <rect x="32" y="62" width="9" height="34" rx="3" fill="#e33"/>
    <rect x="62" y="36" width="40" height="9" rx="3" fill="#e33"/>
    <circle cx="36" cy="79" r="16" fill="none" stroke="#e33" stroke-width="3"/><circle cx="82" cy="40" r="16" fill="none" stroke="#e33" stroke-width="3"/>
    <text x="106" y="26" font-size="13" font-weight="900" fill="#b42323">左上の赤いボタン2つを、同時に押す</text>
    <text x="175" y="238" text-anchor="middle" font-size="12" font-weight="800" fill="#555">（iPadを横にして持ったとき）</text></svg>`,
  add: `<svg viewBox="0 0 300 232" width="100%" style="max-width:330px"><rect x="20" y="4" width="260" height="224" rx="14" fill="#eef1f5" stroke="#c8d0da" stroke-width="2"/>
    <rect x="128" y="12" width="44" height="30" rx="7" fill="#fff" stroke="#2f7fd8" stroke-width="3"/><g transform="translate(141,14) scale(.78)" fill="none" stroke="#2f7fd8" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M8 11H5v15h14V11h-3"/><path d="M12 18V2"/><path d="M7.5 6.5L12 2l4.5 4.5"/></g>
    <g font-size="14" font-weight="800">
      <rect x="34" y="52" width="232" height="30" rx="8" fill="#fff"/><text x="46" y="72" fill="#555">リーディングリストに追加</text><text x="246" y="74" text-anchor="middle" font-size="20" fill="#d33">✕</text>
      <rect x="34" y="88" width="232" height="30" rx="8" fill="#fff"/><text x="46" y="108" fill="#555">ブックマークを追加</text><text x="246" y="110" text-anchor="middle" font-size="20" fill="#d33">✕</text>
      <rect x="34" y="124" width="232" height="30" rx="8" fill="#fff"/><text x="46" y="144" fill="#555">お気に入りに追加</text><text x="246" y="146" text-anchor="middle" font-size="20" fill="#d33">✕</text>
      <rect x="34" y="162" width="232" height="38" rx="8" fill="#fff6d6" stroke="#1d9b50" stroke-width="4"/><text x="46" y="187" font-size="16" font-weight="900" fill="#1d6b40">ホーム画面に追加</text><text x="246" y="190" text-anchor="middle" font-size="24" fill="#1d9b50">◯</text>
    </g><text x="150" y="222" text-anchor="middle" font-size="12" font-weight="900" fill="#1d6b40">下にずらすと出てきます</text></svg>`,
  add2: `<div style="font-size:20px;font-weight:900;color:#b42323;margin:14px 0 4px">次に出る画面で、最後に<span style="font-size:26px">右上の小さい「追加」</span>を押す！</div>
    <svg viewBox="0 0 340 210" width="100%" style="max-width:380px"><rect x="10" y="6" width="320" height="196" rx="14" fill="#f2f2f7" stroke="#c8d0da" stroke-width="2"/>
    <rect x="10" y="6" width="320" height="44" rx="14" fill="#fff"/><rect x="10" y="36" width="320" height="14" fill="#fff"/><line x1="10" y1="50" x2="330" y2="50" stroke="#d5d9e0"/>
    <text x="26" y="34" font-size="15" fill="#2f7fd8">キャンセル</text>
    <text x="170" y="34" text-anchor="middle" font-size="15" font-weight="800" fill="#222">ホーム画面に追加</text>
    <text x="300" y="34" text-anchor="middle" font-size="16" font-weight="900" fill="#2f7fd8">追加</text>
    <circle cx="300" cy="29" r="22" fill="none" stroke="#e33" stroke-width="4"/>
    <rect x="26" y="66" width="288" height="70" rx="10" fill="#fff"/>
    <rect x="38" y="76" width="50" height="50" rx="11" fill="#fff" stroke="#ddd"/><image href="img/ui/ui_coin.webp" x="42" y="80" width="42" height="42"/>
    <text x="102" y="98" font-size="15" font-weight="800" fill="#222">単語トラベル</text><line x1="102" y1="106" x2="300" y2="106" stroke="#e3e3e3"/>
    <text x="102" y="124" font-size="11" fill="#888">uemura17chu.github.io</text>
    <path d="M240 186 C 270 170, 292 120, 298 62" fill="none" stroke="#e33" stroke-width="5" stroke-linecap="round"/>
    <path d="M286 74 L298 56 L308 76" fill="none" stroke="#e33" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>
    <text x="120" y="176" text-anchor="middle" font-size="14" font-weight="900" fill="#b42323">名前は変えなくてOK</text>
    <text x="120" y="196" text-anchor="middle" font-size="14" font-weight="900" fill="#b42323">ここを押す →</text></svg>`,
  open: `<svg viewBox="0 0 300 190" width="100%" style="max-width:320px"><rect x="20" y="8" width="260" height="174" rx="16" fill="#222"/><rect x="30" y="18" width="240" height="154" rx="8" fill="#7fb3e8"/>
    ${[0,1,2,3].map(c => [0,1].map(r => (c === 2 && r === 1) ? "" : `<rect x="${52 + c * 54}" y="${36 + r * 62}" width="38" height="38" rx="9" fill="#fff" opacity=".85"/>`).join("")).join("")}
    <rect x="156" y="94" width="42" height="42" rx="10" fill="#fff" stroke="#f5b21b" stroke-width="4"/><image href="img/ui/ui_coin.webp" x="161" y="99" width="32" height="32"/>
    <text x="177" y="152" text-anchor="middle" font-size="11" font-weight="900" fill="#fff">単語トラベル</text><text x="186" y="176" font-size="34">👆</text></svg>`
};
const ICON_RECV_NOTE = `<div class="hint" style="max-width:560px;margin:8px auto 0;text-align:left;font-size:15px;line-height:1.7;background:#fff;border-radius:12px;padding:8px 12px">前のポイントや都市が見えない人は、Teamsのリンクから単語トラベルを開いて引っ越しQRを保存し、アイコンに戻って「この端末で受けとる」から取り込んでね。<br>記録が見えている人は何もしなくて大丈夫です。</div>`;
function showIconGuide(back, mode) {
  const reg = !!(TT.get() && TT.get().entryYear);
  const old = mode ? mode === "old" : reg;   // 押したボタン（「勉強したことがある」＝old）で手順を決める
  const share = `<span style="display:inline-block;border:2px solid #2f7fd8;border-radius:6px;padding:0 5px;background:#fff">${SHARE_ICON}</span>`;
  const steps = old ? [
    reg ? {a: "send", t: "古い単語トラベルの記録を送るQRを出す", d: `このまま「📦 古い単語トラベルの引っ越しQRを出す」を押してください。<br>（ホームの「📦 引っ越し」→「この端末から送る」と同じです）`, b: "mvsend"}
        : {a: "send", t: "いつもの開き方で開いて、引っ越しQRを出す", d: `<b style="color:#b42323">今開いている単語トラベルには、あなたの記録が見つかりません。</b><br>いつも勉強していた開き方（Teamsのリンクなど）で単語トラベルを開いてください。そこで、この画面の「📚 もう単語トラベルで勉強したことがある人」→「📦 古い単語トラベルの引っ越しQRを出す」を押します。`},
    {a: "shot", t: "QRをスクリーンショットで撮る", d: `QRが出たら、2つのボタンを<b>同時に</b>押して写真に撮ります。<br>iPadを横にして持つと、<b>左上の角の近く</b>にボタンが2つあります。<br>（<b>左のふちの上の方に1つ</b>、<b>上のふちの左の方に1つ</b>）この2つを同時に押します。<br>QRが何枚か出たときは、「次のQRへ」を押して<b>全部</b>撮ってください。<br>全部撮ったら「おわる」を押して、3へ進んでね。`},
    {a: "add", t: "ホーム画面に追加する", d: `<span style="font-size:22px;font-weight:900">この画面の右上にある共有ボタン ${share} を押し、「ホーム画面に追加」→「追加」を押します。</span><br>ホーム画面に「単語トラベル」のアイコンができます。<div style="margin-top:8px;padding:8px 12px;border-radius:10px;background:#fff0f0;color:#b42323;font-weight:900;font-size:27px;line-height:1.5">❌「ブックマークを追加」「お気に入りに追加」「リーディングリストに追加」はダメ！<br>⭕ 押すのは「ホーム画面に追加」だけです。</div>`},
    {a: "open", t: "アイコンから開いて、記録を受けとる", d: `ホーム画面の「単語トラベル」のアイコンから開きます。<br>「📦 別の端末から引っ越してきた人」→「この端末で受けとる」→「QRを写す・選ぶ」で、さっき撮ったスクリーンショットを選び、「取りこむ」を押します。<br><b>これで完了。このあとは、必ずアイコンから開いてください。</b>`}
  ] : [
    {a: "add", t: "ホーム画面に追加する", d: `<span style="font-size:22px;font-weight:900">この画面の右上にある共有ボタン ${share} を押し、「ホーム画面に追加」→「追加」を押します。</span><div style="margin-top:8px;padding:8px 12px;border-radius:10px;background:#fff0f0;color:#b42323;font-weight:900;font-size:27px;line-height:1.5">❌「ブックマークを追加」「お気に入りに追加」「リーディングリストに追加」はダメ！<br>⭕ 押すのは「ホーム画面に追加」だけです。</div>ホーム画面にできた「単語トラベル」のアイコンから開いて、はじめてください。<br><b>このあとは、必ずアイコンから開いてください。</b>`}
  ];
  show(`<div class="bar"><button class="back" id="igb">← もどる</button><div class="t">📱 ホーム画面のアイコンから開こう</div></div>
    ${steps.map((x, i) => `<div class="card" style="text-align:left"><div style="display:flex;gap:12px;align-items:flex-start">
      <div style="flex:none;width:44px;height:44px;border-radius:50%;background:#2f7fd8;color:#fff;font-size:24px;font-weight:900;display:flex;align-items:center;justify-content:center">${i + 1}</div>
      <div><div style="font-size:20px;font-weight:900;margin-bottom:4px">${x.t}</div><div style="font-size:16px;line-height:1.8">${x.d}</div>
      <div style="margin-top:8px;text-align:center">${ICON_ART[x.a] || ""}${x.a === "add" ? ICON_ART.add2 : ""}</div>
      ${x.b === "mvsend" ? `<button class="btn gold" id="mvsend" style="margin-top:8px">📦 古い単語トラベルの引っ越しQRを出す</button>` : ""}</div></div></div>`).join("")}
    <div class="card" style="text-align:left"><div style="margin-top:10px;padding:8px 12px;border-radius:10px;background:#eef6ff;font-size:17px;font-weight:800;line-height:1.7">🙋 よくわからない人は、知っている友だちに聞いてください。<br>それでもよくわからない人は、<b>12月14日（月）のお昼休み</b>に<b>4階学習室</b>に来てください。</div></div>`);
  $("igb").onclick = () => back ? back() : (reg && !iconGate() ? showHome() : showTitle());
  if ($("mvsend")) $("mvsend").onclick = () => Move.send();
}
/* ---------- タイトル画面の宣伝（12/22 上村先生：東海道五十七次の宣伝を「あなたの課題をこれで克服！！」の宣伝に書きかえ） ----------
   12/22 6:29 上村先生（dot さん経由）：宣伝は表示だけ。押しても、登録ずみ・まだにかかわらず、どの画面にも移動しない（押せる見た目・「押せば」の文言はなし）。
   使うのは、登録したあとのホーム（2つ目の画面）の「あなたの課題をこれで克服！！」ボタンから。
   時間のめやす：課題は約300問、1問20秒ほど（まちがえて答え直す分も入れて）→ 全部で約2時間。 */
// 12/22 6:31 上村先生：名前・出席番号をまだ登録していない人には、宣伝を出さない
function promoReady() { try { const s = TT.get(); return !!(s && s.entryYear && TT.curNum() && s.name); } catch (e) { return false; } }
/* 12/24 上村先生：クリスマスなので、宣伝を「元気が出る曲 三選」（無料で聴ける）に入れかえ。
   押すと、ジュークボックスの1曲ページを全画面の枠で開く（交換所と同じしくみ。×で閉じて、この画面にもどる）。コインは使わない・記録も変えない。
   きっと負けないは、交換所・学級通信42号と同じ関西弁版。 */
const PROMO_SONGS = [
  ["853d49f560d0e16450b902f3ab8ea2a5", "song20-kansai", "きっと負けない"],
  ["d505d480ee4699452694b327361a0566", "song23", "あの朝の、おはよう"],
  ["002d17a7ca4b6bfd9c8c5721ded6a2b6", "song24", "朝がほどけていく"]
];
/* 12/25 上村先生：「元気が出る曲 三選」の宣伝は消して、レストランしりとりの宣伝にする。
   宣伝のボタンはゲームのたなを開くのみ。交換・回数消費・ゲーム開始は交換所のカードから。 */
/* 12/29 上村先生：タイトル画面の宣伝を「人生 分かれ道ゲーム」にする（イラストつき）。
   これまでと同じく、宣伝のボタンはゲームのたなを開くのみ。コインは、ゲームを始めるときに、ゲームの中でへる。 */
/* 12/30 上村先生：レオとキラ（会話してくれる相手）の宣伝は、トップ画面だけに出す。レオとキラが2人そろってから出す。
   ボタンは、自己紹介のページ（games/kaiwa/intro.html）を開くだけ。コインは使わない。交換は、1月1日から、交換所のカードで。
   人生 分かれ道ゲームの宣伝は、その下に、そのまま残す。 */
function kaiwaPromoHTML() {
  const f = (w, n) => `<div style="flex:1;min-width:0"><img src="games/kaiwa-teacher/img/${w}_08.webp?v=20261230-v7" alt="" style="display:block;width:100%;aspect-ratio:1/1;object-fit:cover;object-position:50% 12%;border-radius:14px;background:#f4ecd8"><div style="font-size:17px;font-weight:900;color:#22304a;margin-top:4px">${n}</div></div>`;
  return `<div class="card tkpromo" style="margin:16px auto 0;padding:14px 14px;border:3px solid #c8566a;background:linear-gradient(135deg,#fff4dc,#ffe9ee);width:min(420px,90%);box-sizing:border-box;text-align:center">
    <div style="font-size:15px;font-weight:900;color:#c0392b">🗓 1月1日 登場</div>
    <div style="font-size:21px;font-weight:900;color:#7a2a3a;line-height:1.35;margin:4px 0 8px;overflow-wrap:anywhere">レオとキラが やってくる！</div>
    <div style="display:flex;gap:10px">${f("boy", "レオ")}${f("girl", "キラ")}</div>
    <div style="font-size:15px;font-weight:800;color:#22304a;line-height:1.6;margin-top:8px">コイン交換所で会える、話せる友だち。<br>まずは、<b>自己紹介</b>を聞いてみよう。</div>
    <button type="button" id="pmKaiwa" style="display:block;width:100%;margin:10px 0 0;border:0;border-radius:12px;background:#c8566a;color:#fff;font-weight:900;font-size:18px;line-height:1.3;padding:12px 8px;cursor:pointer">▶ 自己紹介を聞く</button>
  </div>`;
}
function wakarePromoHTML() {
  return `<div class="card tkpromo" style="margin:16px auto 0;padding:14px 14px;border:3px solid #2f6fd6;background:linear-gradient(135deg,#eaf3ff,#fff4dc);width:min(420px,90%);box-sizing:border-box;text-align:center">
    <div style="font-size:15px;font-weight:900;color:#c0392b">🆕 新しいゲームができました</div>
    <img src="games/wakaremichi/img/cover.webp" alt="" style="display:block;width:100%;aspect-ratio:3/2;object-fit:cover;border-radius:12px;margin:8px 0 6px">
    <div style="font-size:23px;font-weight:900;color:#1f3f7a;line-height:1.35;margin:4px 0 4px">🧭 人生 分かれ道ゲーム</div>
    <div style="font-size:15px;font-weight:800;color:#22304a;line-height:1.6">生まれてから、30歳まで。<br>どの道を行くかは、<b>きみが決める</b>。</div>
    <button type="button" id="pmWakare" style="display:block;width:100%;margin:10px 0 0;border:0;border-radius:12px;background:#2f6fd6;color:#fff;font-weight:900;font-size:18px;line-height:1.3;padding:12px 8px;cursor:pointer">コイン交換所へ（1回 100コイン）</button>
  </div>`;
}
function restaurantPromoHTML() {
  let it = null; try { it = RW.ITEMS.restaurant; } catch (e) {}
  if (!it) return "";
  return `<div class="card tkpromo" style="margin:16px auto 0;padding:14px 14px;border:3px solid #7a2a2a;background:linear-gradient(135deg,#fff6ea,#ffe2a8);width:min(420px,90%);box-sizing:border-box;text-align:center">
    <div style="font-size:15px;font-weight:900;color:#c0392b">🆕 新しいゲームができました</div>
    <div style="font-size:23px;font-weight:900;color:#7a2a2a;line-height:1.35;margin:4px 0 4px">🍽️ レストランしりとり</div>
    <div style="font-size:15px;font-weight:800;color:#3a2000;line-height:1.6">コンピューターと、しりとりで勝負！<br>「れ」で終わったら…<b>レストラン</b>！ ブブー！</div>
    <button type="button" id="pmRest" style="display:block;width:100%;margin:10px 0 0;border:0;border-radius:12px;background:#7a2a2a;color:#fff;font-weight:900;font-size:18px;line-height:1.3;padding:12px 8px;cursor:pointer">コイン交換所へ（${it.cost}コインで${it.n}回）</button>
  </div>`;
}
function tokaidoPromoHTML(small) {
  const btn = (x, i) => `<button type="button" class="pmsong" data-pm="${i}" style="display:block;width:100%;margin:7px 0 0;border:0;border-radius:12px;background:#fff;color:#7a1020;font-weight:900;font-size:${small ? 17 : 18}px;line-height:1.3;padding:10px 8px;box-shadow:0 2px 0 rgba(0,0,0,.15);cursor:pointer">🎵 ${i + 1}．${x[2]}<span style="display:block;font-size:12px;font-weight:800;color:#c0392b;margin-top:2px">▶ 押すと聴けます（無料）</span></button>`;
  return `<div class="card tkpromo" style="margin:${small ? "16px auto 0" : "10px auto"};padding:14px 14px;border:3px solid #c0392b;background:linear-gradient(135deg,#e8f6ec,#ffe3e3);width:min(${small ? "420px,90%" : "400px,100%"});box-sizing:border-box;text-align:center">
    <div style="font-size:${small ? 15 : 16}px;font-weight:900;color:#1e7a3c">🎄 クリスマスプレゼント 🎁</div>
    <div style="font-size:${small ? 21 : 23}px;font-weight:900;color:#7a1020;line-height:1.35;margin:4px 0 4px">元気が出る曲 三選</div>
    <div style="font-size:${small ? 14 : 15}px;font-weight:800;color:#3a2000">今だけ、コインなしで聴けます。</div>
    ${PROMO_SONGS.map(btn).join("")}
  </div>`;
}
function bindPromoSongs() {
  document.querySelectorAll(".pmsong").forEach(b => b.onclick = () => openPromoSong(+b.dataset.pm));
}
function openPromoSong(i) {
  const x = PROMO_SONGS[i]; if (!x || document.getElementById("pmBox")) return;
  try { SND.stop && SND.stop(); } catch (e) {}
  const box = document.createElement("div"); box.id = "pmBox"; box.setAttribute("role", "dialog"); box.setAttribute("aria-label", x[2]);
  box.style.cssText = "position:fixed;inset:0;z-index:9999;background:#000";
  const fr = document.createElement("iframe"); fr.src = "/jukebox/play/?s=" + x[0] + "&from=travel"; fr.title = x[2]; fr.allow = "autoplay";
  fr.style.cssText = "border:0;width:100%;height:100%;display:block";
  box.appendChild(fr); document.body.appendChild(box); document.body.style.overflow = "hidden";
  const close = () => { window.removeEventListener("message", onmsg); document.removeEventListener("keydown", onkey); box.remove(); document.body.style.overflow = ""; };
  const onmsg = e => { const d = e.data; if (e.origin !== location.origin || e.source !== fr.contentWindow || !d || d.type !== "jukebox-close" || d.song !== x[1]) return; close(); };
  const onkey = e => { if (e.key === "Escape") close(); };
  window.addEventListener("message", onmsg); document.addEventListener("keydown", onkey);
}
/* 12/19 14:36 上村先生：タイトル画面の番号と名前の表示はやめた（2枚目のホーム画面の下のほうに出ているので十分） */
function showTitle(msg) {
  const gate = iconGate();
  const isIOS = /iPad|iPhone/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
  const standalone = window.navigator.standalone || matchMedia("(display-mode: standalone)").matches;
  show(`<div class="title"><div class="bgimg" style="background-image:url(img/cities/city001.webp)"></div>
    <div class="sound">${sndBtn()}</div>
    <div class="logo"><div class="en">TANGO <span>TRAVEL</span></div><div class="ja">単語トラベル</div>
      <div class="school">${esc(TT.C.SCHOOL_NAME || "")}</div></div>
    ${msg ? `<div class="msg ok" style="margin-top:18px">${esc(msg)}</div>` : ""}
    ${gate ? "" : `<button id="travels" class="gramsky" aria-label="ほかのトラベル（英文法・漢字・理科）">🧳 ほかのトラベル</button>`}
    <div style="width:min(420px,90%);margin-top:26px">${gate ? "" : `<button class="btn gold" id="go">✈ 旅に出る</button>`}
      ${!gate && !(TT.get() && TT.get().entryYear) && (typeof Move !== "undefined") ? `<button class="btn gray" id="mvin" style="margin-top:8px;font-size:15px">📦 別の端末から引っ越してきた人</button>${isIcon() ? ICON_RECV_NOTE : ""}` : ""}</div>
    ${needIcon() ? `<div style="max-width:560px;width:92%">${iconNoteHTML(true)}</div>` : phoneHint()}
    ${gate || !promoReady() ? "" : kaiwaPromoHTML()}
  </div>`);
  // 12/25 7:44 上村先生：宣伝からゲームは始めない。コイン交換所（ゲームのたな）を開くだけ。交換は、交換所でレストランを押してから
  if ($("pmKaiwa")) $("pmKaiwa").onclick = () => { location.href = "games/kaiwa/intro.html?v=20261231-3000"; };
  if ($("pmWakare")) $("pmWakare").onclick = () => { if (typeof Play !== "undefined" && typeof Play.menu === "function") Play.menu("game"); else alert("ページを一度更新してから開いてね。"); };
  if ($("pmRest")) $("pmRest").onclick = () => { if (typeof Play !== "undefined" && typeof Play.menu === "function") Play.menu("game"); else alert("ページを一度更新してから開いてね。"); };
  if ($("icg")) $("icg").onclick = () => showIconGuide(showTitle);
  if ($("icgOld")) $("icgOld").onclick = () => showIconGuide(showTitle, "old");
  if ($("icgNew")) $("icgNew").onclick = () => showIconGuide(showTitle, "new");
  if ($("mvagain")) $("mvagain").onclick = () => Move.send();
  SND.play("title");
  if ($("mvin")) $("mvin").onclick = () => Move.menu();
  if ($("travels")) $("travels").onclick = () => showTravels($("travels"));   // 12/19 上村さん：英文法・漢字・理科は「ほかのトラベル」1つにまとめる
  if ($("go")) $("go").onclick = () => {
    const s = TT.get();
    if (!s || !s.entryYear) return showRegister();
    if (TT.needNumber()) return showGradeNumber();
    if (!s.name) return showNameOnce();
    if (!s.avatar) return showAvatar();
    showHome();
  };
}

/* ---------- 出席番号 ---------- */
function numberForm(title, sub, onok, needGrade, askName) {
  show(`<div class="bar"><div class="t">${title}</div>${sndBtn()}</div>
    <div class="card center"><div class="hint">${sub}</div>
      <input class="tinput" id="num" inputmode="numeric" pattern="[0-9]*" maxlength="4" placeholder="例 1801" autocomplete="off">
      ${askName ? `<div class="hint" style="margin-top:12px">名前（フルネーム）　※宿題ミッションの報告に使います。この端末の中だけに入ります</div><input class="tinput" id="nm" placeholder="豊中 太郎" autocomplete="off" style="font-size:24px">` : ""}
      <div class="msg ng hide" id="err"></div>
      <button class="btn" id="ok">つぎへ</button></div>`);
  $("num").focus();
  $("ok").onclick = () => {
    const r = TT.checkNumber($("num").value, needGrade);
    if (!r.ok) { $("err").textContent = r.msg; $("err").classList.remove("hide"); return; }
    // 卒業の記録を消す日から新学年の始まりまでは、3年生の番号では登録できない（登録してもすぐ卒業画面になるため）
    { const t = TT.today(), y = t.slice(0, 4), W = (TT.C.WIPE_DATES || {})[y], w = (W && W.slice(0, 4) === y) ? W : y + "-02-28";
      if (r.g === 3 && t >= w && t < y + "-" + (TT.C.GRADE_START || "04-08")) {
        $("err").innerHTML = "3年生の旅は終わりました。卒業おめでとう！<br>3年生の番号は、" + (TT.C.GRADE_START || "04-08").split("-").map(Number).join("月") + "日から新しく使えます。"; $("err").classList.remove("hide"); return; } }
    const nm = askName ? $("nm").value.trim() : "";
    if (askName && !nm) { $("err").textContent = "名前を入れてください"; $("err").classList.remove("hide"); return; }
    show(`<div class="card center"><div class="h1">${r.label}${nm ? "　" + esc(nm) : ""}</div>
      <div class="q" style="font-size:22px;font-weight:800;margin:14px 0">この番号でまちがいない？</div>
      <div class="msg warn">あとから変えられません</div>
      <button class="btn green" id="y">はい、これでOK</button><button class="btn gray" id="n">入れなおす</button></div>`);
    $("y").onclick = () => onok(r.num, nm); $("n").onclick = () => numberForm(title, sub, onok, needGrade, askName);
  };
}
/* ---------- QRの読みとりを試すための番号（12/28 上村先生） ----------
   1851・1852・1853 で登録すると、単語トラベルも冬休みミッションも、最初から全部やってある状態で始まる（作りものの記録）。
   先生が回収ページを試すためのもの。成績の報告（TT.reportText）と保存のしくみは変えていない。3人の数字は、見分けられるように少しずつちがう。
   冬休みミッションの記録は、ミッションのページと同じ形（保存先 fuyuLS_v2、成果QRと同じ中身）で入れる。 */
const DEMO_NUMS = {"1851": 0, "1852": 1, "1853": 2};
// 暗証番号（回収ページと同じ。番号そのものは、ここには書かない）が合ったときだけ、試し用の番号で登録できる。生徒が打ちまちがえても、作りものの記録は入らない
function showDemoGate(ok) {
  const o = overlay(`<div class="h1" style="font-size:22px">🧪 試し用の番号です（先生用）</div><div class="hint">1851〜1853は、先生がQRの読みとりを試すための番号です。全部やってある作りものの記録で始まります。<br>生徒のみなさんは「もどる」を押して、自分の番号を入れてください。</div>
    <label class="hint" for="dgp" style="display:block;margin-top:8px">暗証番号</label>
    <input id="dgp" type="password" inputmode="numeric" maxlength="6" autocomplete="off" style="width:100%;box-sizing:border-box;font-size:30px;letter-spacing:.3em;text-align:center;padding:10px;border-radius:12px;border:3px solid #cfdcea;margin:6px 0">
    <div class="msg ng hide" id="dgm" role="alert">暗証番号がちがいます</div>
    <button class="btn green" id="dgo">試し用で始める</button><button class="btn gray" id="dgb">もどる</button>`);
  const q = x => o.querySelector(x), p = q("#dgp");
  const go = () => { if (repSum("col" + p.value.trim()) === "1agxirk12r1aun") { o.remove(); return ok(); } q("#dgm").classList.remove("hide"); p.value = ""; p.focus(); };
  q("#dgo").onclick = go; p.onkeydown = e => { if (e.key === "Enter") go(); }; q("#dgb").onclick = () => { o.remove(); showRegister(); }; p.focus();
}
// 試し用の端末には、どの画面でも左下に小さく「試し用」と出す（QRにはかからない位置）
function demoTag() {
  const on = TT.isDemo && TT.isDemo(); let e = document.getElementById("demoTag");
  if (!on) { if (e) e.remove(); return; }
  if (!e) { e = document.createElement("div"); e.id = "demoTag"; e.textContent = "🧪 試し用（作りものの記録）"; e.style.cssText = "position:fixed;left:6px;bottom:6px;z-index:9999;background:#b3261e;color:#fff;font-weight:800;font-size:13px;padding:4px 10px;border-radius:999px;pointer-events:none;opacity:.92"; document.body.appendChild(e); }
}
function demoFill(num) {
  const k = DEMO_NUMS[num]; if (k === undefined) return;
  const s = TT.get(); s.demo = 1; const g = TT.grade() || 1, t = TT.today(), ago = i => { const d = new Date(); d.setDate(d.getDate() - i); return TT.ymd(d); };
  // 単語：全部「覚えた」（5回以上正解・聞いて正解・つづり正解）
  DB.words.forEach(w => { s.words[w.id] = {d: [ago(2), ago(1), t], L: 1, W: 1, ok: (TT.C.MASTER_OK || 5) + 3 - k, ng: k}; });
  // Programコンプリートは「もらった」ことにしておく（何十回もお祝いの画面が出て、QRがかくれないように）
  { const b = s.bonus || (s.bonus = {pc: {}, ev: {}, q: []}); DB.words.forEach(w => { if (w.req && w.prog) b.pc[w.grade + "-" + w.prog] = t; }); }
  // 毎日の練習：35日分（日ごとの記録・旅した日・会員カード）
  let q = 0, ok = 0; s.dok = {}; s.dm = {};
  for (let i = 0; i < 35; i++) { const d = ago(i), n = 60 - k * 10 + (i % 5) * 4, o = Math.round(n * (.96 - k * .06)); s.days[d] = n; s.dok[d] = o; s.dm[d] = 6 - k + (i % 3); q += n; ok += o; }
  s.stat[g] = {L: Math.round(ok * .3), S: Math.round(ok * .1), W: Math.round(ok * .3), R: Math.round(ok * .2), G: Math.round(ok * .1), q, ok, sess: 35};
  s.rank = "platinum"; s.rankSince = t;
  // 旅：217都市を全部まわった
  s.city = 217; s.step = TT.C.STEPS_PER_CITY || 40; s.stamps = []; for (let c = 2; c <= 217; c++) s.stamps.push({no: c, d: t});
  s.points = [12000, 9800, 7600][k]; s.book.unshift({d: t, t: "試し用の記録（先生の確認用）", n: s.points, b: s.points});
  // 冬休みミッション：力だめし（前・後）と20日分を全部
  const now = Date.now(), d = {};
  for (let i = 1; i <= 20; i++) d[i] = {c: 0, l: Math.max(0, 10 - k - (i % 3 ? 0 : 1)), k: 1, s: 2, r: 3, b: [255, 15, 3][k], w: i};
  const st = {v: 2, num, nm: s.name || "", course: 0, pre: {sc: [12, 10, 8][k], ts: now - 14 * 864e5}, post: {sc: [19, 17, 15][k], ts: now, done: 20}, d, prog: null, yes: -1, prompted: 20, tp: 160, cur: null, tcur: null};
  let days = ""; for (let i = 1; i <= 20; i++) { const x = d[i]; days += (x.c + 2 * x.k + 4 * x.s).toString(36) + x.l.toString(36) + x.b.toString(16).padStart(2, "0") + x.r.toString(36) + x.w.toString(36); }
  const fnv = x => { let h = 0x811c9dc5; for (let i = 0; i < x.length; i++) { h ^= x.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return h.toString(16); };
  const f = [3, num, TT.b64e(st.nm), now.toString(36), st.course, st.tp.toString(36), st.pre.sc.toString(36) + "-" + st.pre.ts.toString(36), st.post.sc.toString(36) + "-" + st.post.ts.toString(36) + "-" + st.post.done.toString(36), days.replace(/0+$/, "")].join(".");
  s.missions.fuyu2026 = {days: Array.from({length: 20}, (_, i) => (i + 1) + "日目"), done: t, g, p: f + "." + parseInt(fnv(f + "kami-fuyu-2026"), 16).toString(36)};
  try { localStorage.setItem("fuyuLS_v2", JSON.stringify(st)); } catch (e) {}
}
function showRegister() {
  numberForm("はじめての登録", "出席番号を4けたで入れてください。<br>（学年・組・番号　例：1年8組1番 → 1801）", (num, nm) => {
    const go = () => { const r = TT.register(num); if (!r.ok) return showRegister(); TT.get().name = nm; demoFill(num); TT.save(); showAvatar(); };
    if (TT.isDemoNum(num)) return showDemoGate(go);   // 試し用の番号は、暗証番号を知っている先生だけ
    try { const f = JSON.parse(localStorage.getItem("fuyuLS_v2")); if (f && TT.isDemoNum(f.num)) localStorage.removeItem("fuyuLS_v2"); } catch (e) {}   // 前に試し用で使った端末に、作りものの冬休みの記録を残さない
    go();
  }, 0, true);
}
function showGradeNumber() {
  const g = TT.grade();
  numberForm(`${g}年生になりました！`, `${g}年生の出席番号を入れてください。<br>（${g}から始まる4けた。例：${g}801）<br>これまでの記録はそのまま続きます。`, num => {
    const r = TT.setGradeNumber(num); if (!r.ok) return showGradeNumber();
    const s = TT.get(); s.avatar ? showHome() : showAvatar();
  }, g);
}

function showNameOnce() {
  show(`<div class="bar"><div class="t">名前の登録（1回だけ）</div></div>
    <div class="card center"><div class="hint">宿題ミッションの報告に使います。この端末の中だけに入り、1回入れたら次からは聞きません。</div>
    <input class="tinput" id="nm" placeholder="豊中 太郎" autocomplete="off" style="font-size:24px">
    <div class="msg ng hide" id="err"></div><button class="btn" id="ok">OK</button></div>`);
  $("ok").onclick = () => { const v = $("nm").value.trim(); if (!v) { $("err").textContent = "名前を入れてください"; $("err").classList.remove("hide"); return; }
    const s = TT.get(); s.name = v; TT.save(); s.avatar ? showHome() : showAvatar(); };
}

/* ---------- アバター選び ---------- */
function showAvatar() {
  show(`<div class="bar"><div class="t">いっしょに旅する仲間を選ぼう</div>${sndBtn()}</div>
    <div class="avpick">${GROUPS.map(g => `<button data-g="${g.id}"><div class="pv">${groupPreview(g)}</div>${esc(g.name)}</button>`).join("")}</div>`);
  document.querySelectorAll("[data-g]").forEach(b => b.onclick = () => showLead(b.dataset.g));
}
function groupPreview(g) {
  const ms = g.m || [1, 6, 2, 8, 3];
  if (!g.m) return ms.map((n, i) => `<img src="${charSrc(n, "wave")}" style="left:${10 + i * 20}%;height:${70 * H[n]}%;transform:translateX(-50%)">`).join("");
  const pos = ms.length === 3 ? [50, 22, 78] : [50, 30, 70, 12, 88];
  return ms.map((n, i) => `<img src="${charSrc(n, "wave")}" style="left:${pos[i]}%;height:${88 * H[n] * (i ? .9 : 1)}%;transform:translateX(-50%);z-index:${9 - i}">`).join("");
}
function showLead(gid) {
  const g = GROUPS.find(x => x.id === gid); const ms = g.m || [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
  show(`<div class="bar"><button class="back" id="bk">← もどる</button><div class="t">自分になる人を選ぼう</div></div>
    <div class="hint">選んだ人がまん中・いちばん前に立ちます。</div>
    <div class="avpick">${ms.map(n => `<button data-n="${n}"><div class="pv"><img src="${charSrc(n, "point")}" style="left:50%;height:92%;transform:translateX(-50%)"></div></button>`).join("")}</div>`);
  $("bk").onclick = showAvatar;
  document.querySelectorAll("[data-n]").forEach(b => b.onclick = () => {
    const s = TT.get(); s.avatar = {group: gid, lead: +b.dataset.n}; TT.save(); showHome(true);
  });
}

/* ---------- トップ ---------- */
/* 先生からのメッセージ（js/message.js を書きかえると変わる） */
// parts を使うと、段落ごとに消える日（until）を決められる。until が "" の段落は消えない
function teacherMsg() {
  const m = window.TT_MESSAGE; if (!m) return "";
  const today = TT.today();
  const parts = Array.isArray(m.parts) ? m.parts : [{text: m.text, until: m.until}];
  const text = parts.filter(p => p && String(p.text || "").trim() && !(p.until && today > p.until))
    .map(p => String(p.text).trim()).join("\n\n");
  if (!text) return "";
  return `<div class="tmsg"><b>📣 ${esc(m.from || "先生より")}</b><span>${esc(text)}</span></div>`;
}
// ===== 英文法トラベルのポイントの受けとり（12/11）=====
// 単語トラベルの記録（tangoTravel_v1）に書きこむのは、単語トラベルの画面だけ。
// 英文法トラベルは正解を「tt_gram_log」に書くだけ。ここで受けとってポイントにする。
// 受けとった所（done）と端数（carry）は、記録そのもの（s.gram）に入れて、ポイントといっしょに1回で保存する
// → 保存に失敗しても「ポイントだけ増えた／印だけついた」にならない（二重にも、消えもしない）。
// s.gram は成績QR・引っ越しQRには入らない（reportText・Move は決まった項目だけを使う）。
// だれの記録かは、記録ごとに1つだけの番号（s.gram.id）で見分ける。登録し直す・消して登録するたびに新しい番号になる
function gramWho(s) { return s && s.entryYear && s.gram && s.gram.id ? s.gram.id : ""; }
function gramLog() { try { const x = JSON.parse(localStorage.getItem("tt_gram_log")); return Array.isArray(x) ? x : []; } catch (e) { return []; } }
// 記録が消されていたら、英文法トラベルの受けとり待ちも捨てる（あとで古い分が届いても、何も起きない）
function gramDropIfNoRecord() { try { if (localStorage.getItem("tangoTravel_v1") == null) localStorage.removeItem("tt_gram_log"); } catch (e) {} }
// ポイント通帳の記録名：これからは「英文法トラベルで正解」。今までの「文法トラベルで正解」は、
// 2026-12-17 3:00（日本時間）より後に初めて開いたとき、1回だけ書きかえる（t だけ。n・b・d・points は変えない）。
// 済みの印は s.bookRen（成績QR・引っ越しQRには入らない）。保存の直前に記録を読み直し、ほかの画面が書きかえていたら保存しない（次に開いたとき、もう一度ためす）。
const GRAM_OLD = "文法トラベルで正解", GRAM_NEW = "英文法トラベルで正解", GRAM_RENAME_AT = Date.parse("2026-12-16T18:00:00Z");
function renameGramBook() {
  try {
    if (Date.now() < GRAM_RENAME_AT) return false;
    if (!ttResync()) return false;
    const s = TT.get(); if (!s || !s.entryYear || s.bookRen === 1) return false;
    const raw = localStorage.getItem("tangoTravel_v1");
    const hit = (s.book || []).filter(b => b && b.t === GRAM_OLD);
    hit.forEach(b => { b.t = GRAM_NEW; });
    s.bookRen = 1;
    if (localStorage.getItem("tangoTravel_v1") !== raw || !TT.save()) {   // 食いちがい・保存失敗 → 元にもどす
      hit.forEach(b => { b.t = GRAM_OLD; }); delete s.bookRen; return false;
    }
    return true;
  } catch (e) { return false; }
}
function applyGrammarPoints() {
  renameGramBook();
  if (!ttResync()) return 0;                        // 記録が消えている・読みなおし中 → 何も書かない（古い記録を復活させない）
  const s = TT.get(); if (!s || !s.entryYear) return 0;
  if (!gramWho(s)) {   // この記録に初めて番号をつける（英文法トラベルはこの番号がないと記録しない）
    s.gram = {id: Date.now().toString(36) + Math.random().toString(36).slice(2, 10), done: 0, carry: 0};
    if (!TT.save()) { delete s.gram; return 0; }
  }
  const who = gramWho(s);
  const g0 = s.gram, g = {done: +g0.done || 0, carry: +g0.carry || 0};
  let sum = 0, top = g.done, kb = 0;   // kb：英文法トラベルの「課題をこれで克服」ボーナス（id が kadai: の行）。通帳では別の行に出す（12/22）
  gramLog().forEach(e => { if (e && e.w === who && +e.q > g.done) { if (String(e.id || "").indexOf("kadai:") === 0) kb += Math.floor(+e.b || 0); else sum += +e.b || 0; if (+e.q > top) top = +e.q; } });
  if (top === g.done) return 0;
  const total = g.carry + sum, n = Math.floor(total + 1e-9);
  const keep = {points: s.points, book: s.book ? s.book.slice() : s.book, b0: s.book && s.book[0] ? Object.assign({}, s.book[0]) : null, gram: s.gram};
  s.gram = {id: who, done: top, carry: Math.max(0, total - n)};
  if (n > 0) {
    const t = GRAM_NEW, d = TT.jstToday(); s.points += n;   // 新しい記録名（12/16 上村先生：英文法トラベルに統一）
    const b = s.book && s.book[0];
    if (b && b.d === d && (b.t === t || b.t === GRAM_OLD)) { b.t = t; b.n += n; b.b = s.points; } /* 同じ日の古い名前の行は、まとめて新しい名前に */ else { (s.book = s.book || []).unshift({d, t, n, b: s.points}); if (s.book.length > 300) s.book.length = 300; }
  }
  if (kb > 0) { s.points += kb; (s.book = s.book || []).unshift({d: TT.jstToday(), t: "英文法トラベル 課題をこれで克服ボーナス", n: kb, b: s.points}); if (s.book.length > 300) s.book.length = 300; }
  if (!TT.save()) {   // 保存に失敗 → 画面の記録も元にもどす（次に開いたとき、もう一度受けとる）
    s.points = keep.points; s.book = keep.book; if (keep.b0 && s.book && s.book[0]) Object.assign(s.book[0], keep.b0); s.gram = keep.gram; return 0;
  }
  return n + kb;
}
// 記録を消すとき（卒業・新学期の消去・引っ越しの消去）は、英文法トラベルの受けとり待ちもいっしょに捨てる
// 12/19 dot さんの指摘：記録を消したら、理科トラベルの受けとり待ち（tt_rika_log）もいっしょに捨てる。消したあと同じ番号で登録し直しても、前に受けとったポイントが二重に入らないように
(function () { const ca = TT.clearAll; TT.clearAll = function () { const r = ca.apply(this, arguments); try { localStorage.removeItem("tt_gram_log"); } catch (e) {} try { localStorage.removeItem("tt_rika_log"); } catch (e) {} ["tt_rekishi_log", "tt_chiri_log", "tt_koumin_log", "tt_kanji_log", "tt_sugaku_log"].forEach(k => { try { localStorage.removeItem(k); } catch (e) {} }); sugakuDropPending(); sugakuGenBump(); return r; }; })();
// 2つの画面を同時に開いていても記録が消えないように（core.js は変えない）。そろえられたら true
/* ---------- 理科トラベルのポイント受けとり（2026-12-19 上村先生） ----------
   理科トラベル（/rika-travel/、同じ uemura17chu.github.io）は、localStorage "tt_rika_log" に
   {w: "入学年-番号", q: 通し番号, b: ポイント} を足すだけ。単語トラベルの記録には書かない。
   ここで、今の学年の番号と同じ w の、まだ受けとっていない q の分だけを、1回だけポイント通帳に入れる（英文法トラベルと同じやり方）。
   1件は 1〜2000 ポイントまで（星のかけら1つ＝500、問題の正解＝10、読み終わり＝10）。 */
const RIKA_T = "理科トラベル";
function rikaLog() { try { const x = JSON.parse(localStorage.getItem("tt_rika_log")); return Array.isArray(x) ? x : []; } catch (e) { return []; } }
function rikaDropIfNoRecord() { try { if (localStorage.getItem("tangoTravel_v1") == null) localStorage.removeItem("tt_rika_log"); } catch (e) {} }
function rikaWho(s) { const n = TT.curNum(); return s && s.entryYear && n ? s.entryYear + "-" + n : ""; }
function applyRikaPoints() {
  if (!ttResync()) return 0;
  const s = TT.get(), who = rikaWho(s); if (!who) return 0;
  const r0 = s.rika && s.rika.w === who ? s.rika : {w: who, done: 0};
  let sum = 0, top = +r0.done || 0;
  rikaLog().forEach(e => { const q = +(e && e.q), b = Math.floor(+(e && e.b)); if (e && e.w === who && q > r0.done && b >= 1 && b <= 2000) { sum += b; if (q > top) top = q; } });
  if (top === (+r0.done || 0)) return 0;
  const keep = {points: s.points, book: s.book ? s.book.slice() : s.book, b0: s.book && s.book[0] ? Object.assign({}, s.book[0]) : null, rika: s.rika};
  s.rika = {w: who, done: top};
  if (sum > 0) {
    const d = TT.jstToday(); s.points += sum;
    const b = s.book && s.book[0];
    if (b && b.d === d && b.t === RIKA_T) { b.n += sum; b.b = s.points; } else { (s.book = s.book || []).unshift({d, t: RIKA_T, n: sum, b: s.points}); if (s.book.length > 300) s.book.length = 300; }
  }
  if (!TT.save()) { s.points = keep.points; s.book = keep.book; if (keep.b0 && s.book && s.book[0]) Object.assign(s.book[0], keep.b0); s.rika = keep.rika; return 0; }
  return sum;
}
/* ---------- 歴史・地理・公民トラベルのポイント受けとり（2026-12-22 上村先生「星からコインへの変換がうまくいかない」） ----------
   3つのトラベルは、理科トラベルと同じく localStorage "tt_rekishi_log"／"tt_chiri_log"／"tt_koumin_log" に
   {w: "入学年-番号", q: 通し番号, b: ポイント} を足すだけ。ここで、理科と同じやり方で1回だけポイント通帳に入れる。
   受けとった所は s.rekishi／s.chiri／s.koumin（{w, done}）。成績QR・引っ越しQRには入らない（決まった項目だけを使うため）。 */
const SHAKAI_LOGS = [["rekishi", "tt_rekishi_log", "歴史トラベル"], ["chiri", "tt_chiri_log", "地理トラベル"], ["koumin", "tt_koumin_log", "公民トラベル"],
  ["kanji", "tt_kanji_log", "漢字トラベル"],
  ["sugaku", "tt_sugaku_log", "数学トラベル"]];   // 1/2 数学トラベルのコインもつなぐ（歴史・地理・公民と同じやり方。受けとった所は s.sugaku）
// 12/22 上村先生：漢字トラベルのコインもつなぐ（同じやり方。受けとった所は s.kanji）
function shakaiLog(k) { try { const x = JSON.parse(localStorage.getItem(k)); return Array.isArray(x) ? x : []; } catch (e) { return []; } }
/* 1/2 数学：記録を消した・登録し直した（同じ番号でも）ときに変わる目じるし。数学トラベルの古い画面は、開いたときの目じるしとちがうと止まる。
   学習の記録・成績QR・引っ越しQRには入らない（localStorage "tt_sugaku_gen" だけ）。 */
function sugakuDropPending() { try { const SUGAKU_EK = "tt_sugaku_e:", ks = []; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k && k.indexOf(SUGAKU_EK) === 0) ks.push(k); } ks.forEach(k => localStorage.removeItem(k)); } catch (e) {} }
// この画面にもどってきたとき：たまっている数学の分を足す（applyShakaiPoints は、同じ分を2回足さない）。
try { window.addEventListener("focus", () => { try { applyShakaiPoints(); } catch (x) {} }); document.addEventListener("visibilitychange", () => { if (!document.hidden) { try { applyShakaiPoints(); } catch (x) {} } }); } catch (e) {}
function sugakuGenBump() { try { localStorage.setItem("tt_sugaku_gen", Date.now().toString(36) + Math.random().toString(36).slice(2, 8)); } catch (e) {} }
function shakaiDropIfNoRecord() { try { if (localStorage.getItem("tangoTravel_v1") == null) { SHAKAI_LOGS.forEach(([, k]) => localStorage.removeItem(k)); sugakuDropPending(); sugakuGenBump(); } } catch (e) {} }
function applyShakaiPoints() {
  // 数学（1/2）：はじめに「世代」と「記録の中身」を1回ずつ読んでおく。そのあと ttResync でメモリを合わせ、もう一度読んで同じかをたしかめる。
  // ちがえば、読んでいる間にほかの画面が書きかえたということなので、数学の分は今回は足さない（次の見なおしで足す）。
  let raw0 = null, sgGen = "0", sgAny = false, sgOk = true;
  // 数学の分を足すのは「今さわっている画面」だけ（1/2 上村先生「一つの画面だけでやる」）。うしろにかくれた画面・さわっていない画面は、数学の分を足さない。
  // 記録を消す・登録し直すのも、今さわっている画面でしか起こらないので、「足す」と「消す」が別々の画面で同時に重なることがなくなる。
  // 足さなかった分はキーに残っているので、その画面にもどったとき（下の focus／visibilitychange）か、次に開いたときに足す。
  try { if (document.hidden || (document.hasFocus && !document.hasFocus())) sgOk = false; } catch (x) {}
  try { sgGen = localStorage.getItem("tt_sugaku_gen") || "0"; raw0 = localStorage.getItem("tangoTravel_v1"); } catch (x) { sgOk = false; }
  if (!ttResync()) return 0;
  try { if (localStorage.getItem("tangoTravel_v1") !== raw0 || (localStorage.getItem("tt_sugaku_gen") || "0") !== sgGen) sgOk = false; } catch (x) { sgOk = false; }
  const s = TT.get(), who = rikaWho(s); if (!who) return 0;
  const keep = {points: s.points, book: s.book ? s.book.slice() : s.book, b0: s.book && s.book[0] ? Object.assign({}, s.book[0]) : null};
  SHAKAI_LOGS.forEach(([id]) => { keep[id] = s[id]; });
  let total = 0, changed = false, past = 0;
  const d = TT.jstToday();
  SHAKAI_LOGS.forEach(([id, key, title]) => {
    const r0 = s[id] && s[id].w === who ? s[id] : {w: who, done: 0};
    let sum = 0, top = +r0.done || 0;
    // 漢字：1件ごとに「その記録が送った合計（c）」と記録の目じるし（r）がある。同じ分が2つのタブから2回届いても、
    // 「今まで受けとった合計（cs[r]）より大きい分」だけを足すので、1回しか入らない（12/22 dot さんの指摘）。
    const cs = Object.assign({}, r0.cs || {});
    // 数学（1/2）：正解・読み終わりの記録には「どの話のどの問題か」の目じるし（k）がつく。同じ k は、この番号では1回しか足さない
    // （2つの画面から同じ分が2回届いても、1回だけ）。星のかけらの交換には k がないので、今までどおり通し番号だけで見る。
    const ks = Object.assign({}, r0.ks || {});
    shakaiLog(key).forEach(e => { const q = +(e && e.q); let b = Math.floor(+(e && e.b)); if (e && e.w === who && q > r0.done && b >= 1 && b <= 2000) {
      if (id === "kanji" && typeof e.r === "string" && e.r && isFinite(+e.c) && +e.c > 0) { const c = Math.floor(+e.c), was = +cs[e.r] || 0; b = Math.max(0, Math.min(b, c - was)); if (c > was) cs[e.r] = c; }
      if (id === "sugaku" && typeof e.k === "string" && e.k && e.k.length <= 24) { if (ks[e.k]) b = 0; else ks[e.k] = 1; }
      sum += b; if (q > top) top = q; if (id !== "kanji" && shakaiPastStar(e)) past += b; } });
    if (top === (+r0.done || 0)) return;
    changed = true; s[id] = id === "kanji" ? {w: who, done: top, cs} : id === "sugaku" ? {w: who, done: top, ks} : {w: who, done: top};
    if (sum > 0) {
      total += sum; s.points += sum;
      const b = s.book && s.book[0];
      if (b && b.d === d && b.t === title) { b.n += sum; b.b = s.points; } else { (s.book = s.book || []).unshift({d, t: title, n: sum, b: s.points}); if (s.book.length > 300) s.book.length = 300; }
    }
  });
  // 数学（1/2）：1件＝1つのキー（tt_sugaku_e:入学年-番号:目じるし）で届く分。通し番号は使わず、目じるし（k）だけで「1回だけ」を決める。
  try {
    const SUGAKU_K = /^(q:[0-9]{1,3}:[0-9]{1,3}|r:[0-9]{1,3}|s:[0-9]{1,3}:[A-Za-z0-9]{1,8})$/;
    // 世代（gen）：記録を消す・登録し直すたびに変わる。はじめに読んだ世代（sgGen）のキーだけを読む。ほかの世代のキーは、読まないし、消さない
    // （ここで消すと、この画面の世代が古かったとき、新しい登録の正しいキーを消してしまう。キーを消すのは、記録を消したときだけ）。
    if (!sgOk) throw 0;
    const all = "tt_sugaku_e:" + who + ":";
    const pre = all + sgGen + ":", r0 = s.sugaku && s.sugaku.w === who ? s.sugaku : {w: who, done: 0};
    const ks = Object.assign({}, r0.ks || {}); let sum = 0, any = false;
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i); if (!key || key.indexOf(pre) !== 0) continue;
      const k = key.slice(pre.length); let e = null; try { e = JSON.parse(localStorage.getItem(key)); } catch (x) {}
      const b = Math.floor(+(e && e.b));
      if (!SUGAKU_K.test(k) || !e || e.w !== who || e.k !== k || e.g !== sgGen || !(b >= 1 && b <= 2000)) continue;
      if (!ks[k]) { ks[k] = 1; sum += b; any = true; }
    }
    if (any) {
      sgAny = true;
      changed = true; s.sugaku = {w: who, done: +r0.done || 0, ks};
      total += sum; s.points += sum;
      const b = s.book && s.book[0];
      if (b && b.d === d && b.t === "数学トラベル") { b.n += sum; b.b = s.points; } else { (s.book = s.book || []).unshift({d, t: "数学トラベル", n: sum, b: s.points}); if (s.book.length > 300) s.book.length = 300; }
    }
  } catch (x) {}
  if (!changed) return 0;
  // 数学の分を足したときだけ：保存の直前に、もう一度たしかめる。足し始めたあとで、ほかの画面が記録を消した・登録し直した（世代が変わった）・
  // 記録を書きかえた、のどれかなら、この画面の古い中身は保存しない（もどして、やめる。キーは残っているので、次の見なおしで正しく入る）。
  if (sgAny) {
    let same = false; try { same = !document.hidden && !(document.hasFocus && !document.hasFocus()) && (localStorage.getItem("tt_sugaku_gen") || "0") === sgGen && localStorage.getItem("tangoTravel_v1") === raw0; } catch (x) {}   // 保存の直前にも「今さわっている画面か」を見る（第10版）
    if (!same) { s.points = keep.points; s.book = keep.book; if (keep.b0 && s.book && s.book[0]) Object.assign(s.book[0], keep.b0); SHAKAI_LOGS.forEach(([id]) => { s[id] = keep[id]; }); try { ttResync(); } catch (x) {} return 0; }
  }
  if (!TT.save()) { s.points = keep.points; s.book = keep.book; if (keep.b0 && s.book && s.book[0]) Object.assign(s.book[0], keep.b0); SHAKAI_LOGS.forEach(([id]) => { s[id] = keep[id]; }); return 0; }
  // 数学のキーは、受けとったあとも消さない。開いたままの古い画面が古い記録を保存して、受けとった分（ポイントと ks）が消えても、
  // キーが残っているので、次に見なおしたとき（ほかの画面の保存を知らせる storage でも）「ks に無い分」だけをもう一度足せる。
  // ks にある分は足さないので、何回見なおしても合計は同じ。キーを消すのは、記録を消したとき（sugakuDropPending）だけ。
  if (past > 0) { try { shakaiPastNotice(past); } catch (e) {} }   // 保存できたときだけ。お知らせは表示だけ（ポイントは上で1回だけ足した）
  return total;
}
/* 12/22 dot さん依頼：受けとりがなかったころ（修正 57b4fd7 が公開ページに届いた 2026-12-22 04:35 JST より前）に、星のかけらからかえた分が
   今回はじめて入ったときだけ、1回お知らせを出す。
   ・星のかけらの交換だけ：1件が500ポイント（STAR_PT）で、交換した時刻 t がある記録。問題の正解・読み終わり（10）は数えない。
   ・時刻 t が公開ページに届いたときより前のものだけ。t がない・数字でない記録は「前の分」と決められないので数えない。
   ・数えるのは、この受けとりで本当に入った記録だけ（受けとりずみ q は上で外れる）。保存に失敗したら出さない。
   ・入った記録はもう受けとりずみなので、開き直し・ほかのタブでも、同じお知らせは二度と出ない。 */
// 区切りの時刻：修正 57b4fd7 のコミットは 04:32:49 JST だが、公開ページは 04:33 台まで旧版、04:34 台に新版へ切りかわった（dot さんが配信を確認）。
// 配信が終わった 04:35:00 JST を区切りにする（これより前に交換した分は、受けとるしくみがまだ届いていなかった分）。
const SHAKAI_FIX_AT = Date.parse("2026-12-21T19:35:00Z"), SHAKAI_STAR_PT = 500;
function shakaiPastStar(e) { const t = e && e.t; return typeof t === "number" && isFinite(t) && t > 0 && t < SHAKAI_FIX_AT && Math.floor(+e.b) === SHAKAI_STAR_PT; }
function shakaiPastNotice(n) {
  const o = overlay(`<div class="h1">⭐ ポイントが入りました</div>
    <p style="font-size:17px;line-height:1.7">以前、星のかけらから交換した分が反映されました。<br><b style="font-size:22px">＋${Number(n).toLocaleString("ja-JP")}ポイント</b><br>交換し直す必要はありません。</p>
    <button class="btn" id="shkOk">OK</button>`);
  o.querySelector("#shkOk").onclick = () => o.remove();
}
window.addEventListener("storage", e => { if (e.key === "tangoTravel_v1" || e.key === null || SHAKAI_LOGS.some(([, k]) => k === e.key) || (e.key && e.key.indexOf("tt_sugaku_e:") === 0)) { try { applyShakaiPoints(); } catch (x) {} } });
window.addEventListener("pageshow", () => { try { applyShakaiPoints(); } catch (e) {} });
window.addEventListener("focus", () => { try { applyShakaiPoints(); } catch (e) {} });
document.addEventListener("visibilitychange", () => { if (!document.hidden) { try { applyShakaiPoints(); } catch (e) {} } });
function ttResync() {
  try {
    const raw = localStorage.getItem("tangoTravel_v1");
    if (raw == null) { gramDropIfNoRecord(); if (TT.get()) location.reload(); return false; }   // ほかの画面で記録が消された
    const s = TT.get(); const x = JSON.parse(raw);
    if (!x || x.v !== 1) { location.reload(); return false; }
    if (!s) return true;
    Object.keys(s).forEach(k => { delete s[k]; }); Object.assign(s, x);
    return true;
  } catch (e) { return false; }
}
// ほかの画面が保存したら：最新にそろえてから、受けとりも見なおす。
// （開いたままの古い画面が古い記録を保存して、受けとった分が消えても、文法の記録は残してあるので、ここですぐ受けとりなおす）
window.addEventListener("storage", e => {
  if (e.key === "tangoTravel_v1" || e.key === null || e.key === "tt_gram_log") { try { applyGrammarPoints(); } catch (x) {} }
  if (e.key === "tangoTravel_v1" || e.key === null || e.key === "tt_rika_log") { try { applyRikaPoints(); } catch (x) {} }
});
// この画面にもどってきたとき（ほかのタブ・アプリから）も、まず最新にそろえる
window.addEventListener("pageshow", () => { try { applyGrammarPoints(); } catch (e) {} try { applyRikaPoints(); } catch (e) {} });
window.addEventListener("focus", () => { try { applyGrammarPoints(); } catch (e) {} try { applyRikaPoints(); } catch (e) {} });
document.addEventListener("visibilitychange", () => { if (!document.hidden) { try { applyGrammarPoints(); } catch (e) {} try { applyRikaPoints(); } catch (e) {} } });
// 英文法トラベルのタイルから開いた画面は、「もどる」で英文法トラベルへ帰す（1回だけ）
let backToGram = false;
/* ---------- あなたの課題をこれで克服！！（2026-12-22 上村先生） ----------
   今の自分のようす＋しつもん（英単語を、見ないで書けますか？ → まだほとんど書けない／少しは書ける。12/22 上村先生）で、課題の単語リストを1つ作る。
   ・課題＝まだ「覚えた」（合計5回正解）になっていない単語を約60語（1語5回正解なので、約300問）。得意な子は今のProgramから、
     8割書けない子はまだ8割覚えていない最初のProgramから、苦手な子は小学校で出会った基本の単語（5級レベル）から順に集める。
   ・課題の単語だけで練習できる（Practice の {t: "kadai"}。どの練習・ゲームでも数える）。
   ・課題の単語を全部「覚えた」にしたら 1500ポイント（課題ごとに1回）。ふつうに自分で選んだ練習ではつかない。
   ・ずるの防止：課題は作ったときに覚えていない単語だけ／20語より少ない課題は作らない（ボーナスなし）／同じ単語リストではもらえない（もらった課題のしるし done に残す）。
     作り直すと、前の課題の進みは捨てる（覚えた単語の記録は消えない）。
   ・記録は s.kadai = {cur: {ids, at, from}, done: {しるし: 日付}} の1つだけ。成績QR（reportText）・引っ越しQR（Move.pack）は決まった項目だけを使うので、入らない。
   ・ポイントと「もらった印」は1回の保存でいっしょに書く。保存に失敗したらもとにもどす（二重にならない）。 */
const KADAI_BONUS = 1500, KADAI_N = 60, KADAI_MIN = 20, KADAI_PER = 5;
function kadaiState() { const s = TT.get(); return s && s.kadai && typeof s.kadai === "object" ? Object.assign({cur: null, done: {}}, s.kadai) : {cur: null, done: {}}; }
function kadaiSig(ids) { const t = ids.slice().sort((a, b) => a - b).join(","); let h = 0; for (let i = 0; i < t.length; i++) h = (h * 31 + t.charCodeAt(i)) >>> 0; return ids.length + ":" + h.toString(36); }
function kadaiWords(cur) { const byId = {}; DB.words.forEach(w => { byId[w.id] = w; }); return (cur && cur.ids || []).map(i => byId[i]).filter(Boolean); }
// 12/22 上村先生：課題の練習は「スペルタイル（パネルを選ぶ）」と「意味から書く」だけ。どちらも、つづりを練習する単語（spell）だけが出る。
// → 課題に入れるのは spell の単語だけ。前に作った課題に spell でない単語が入っていても、数えない（練習できないので）。
// 8:05 dot さん：表示・練習できる語数・達成の判定で、同じ「有効な語」（spell の単語）を使う。
// 有効な語が KADAI_MIN（20）語より少ない旧い課題は、ボーナスの最低条件を下げない：ボーナスなし・記録は消さない・作り直しを案内。
function kadaiValid(cur) { return kadaiWords(cur).filter(w => w.spell); }
function kadaiOK(cur) { return !!cur && kadaiValid(cur).length >= KADAI_MIN; }
function kadaiLeft(cur) { return kadaiValid(cur).filter(w => !TT.mastered(w)).length; }
function kadaiBtnHTML() {
  const cur = kadaiState().cur;
  const sub = cur && !kadaiOK(cur) ? `この課題は、練習できる単語が少なくなりました。作り直してください（覚えた記録は消えません）` : cur ? `いまの課題：${kadaiValid(cur).length}語（約${kadaiValid(cur).length * KADAI_PER}問）　あと ${kadaiLeft(cur)} 語・全部覚えたら ${KADAI_BONUS}ポイント` : `自分のようすを見て、課題を決めよう（やりきったら ${KADAI_BONUS}ポイント）`;
  return `<button class="btn" id="kadaiBig" style="background:#f07c12;margin-top:0">📊 あなたの課題をこれで克服！！<small style="display:block;font-size:13px;font-weight:700;opacity:.95">${sub}</small></button>`;
}
// 課題の単語を集める：まとまり（Program など）の順に、まだ覚えていない単語を、正解の少ない順に KADAI_N 語まで
// 12/22 上村先生：苦手な子は、超かんたんな単語から。easy のときは、つづりの短い単語から（同じ長さなら正解の少ない順）
function kadaiEasyLen(w) { return String(w.en || w.english || "").replace(/[^A-Za-z]/g, "").length || 99; }
function kadaiPick(sets, easy) {
  const R = (TT.get() || {}).words || {}, out = [], seen = {};
  sets.forEach(set => {
    if (out.length >= KADAI_N) return;
    Practice.setWords(set).filter(w => w.spell && !seen[w.id] && !TT.mastered(w)).sort((a, b) => (easy ? kadaiEasyLen(a) - kadaiEasyLen(b) : 0) || ((R[a.id] || {}).ok || 0) - ((R[b.id] || {}).ok || 0))
      .forEach(w => { if (out.length < KADAI_N) { seen[w.id] = 1; out.push(w); } });
  });
  return out;
}
function progsOf(g) { return [...new Set(DB.words.filter(w => w.req && w.grade === g).map(w => w.prog))].sort((a, b) => a - b); }
function kadaiPlan(kind) {   // kind：good（得意・書ける）／goodNo（得意・そこまでは書けない）／bad（苦手）。集める順のまとまり
  const g = TT.grade() || 1, ps = progsOf(g), P = p => ({t: "prog", g, p});
  if (kind === "bad") return [{t: "basic"}].concat(ps.map(P));
  let start;
  if (kind === "good") { const r = Practice.recommend().set; start = r && r.t === "prog" && r.g === g ? r.p : ps[0]; }
  else start = ps.find(x => { const ws = Practice.setWords(P(x)); return ws.length && TT.masteredCount(ws) < ws.length * 0.8; }) || ps[0];
  const i = Math.max(0, ps.indexOf(start));
  return ps.slice(i).concat(ps.slice(0, i)).map(P);
}
function kadaiFrom(sets) { const names = []; sets.forEach(x => { const n = Practice.setName(x); if (names.indexOf(n) < 0) names.push(n); }); return names; }
function kadaiMake(kind) {   // 課題を作る（作り直すと前の課題の進みは捨てる）。作れたら true
  const s = TT.get(), k = kadaiState(), sets = kadaiPlan(kind), ws = kadaiPick(sets, kind === "bad");
  if (ws.length < KADAI_MIN) return false;
  const ids = ws.map(w => w.id);
  if (k.done[kadaiSig(ids)]) return false;
  const used = {}; ws.forEach(w => { const st = sets.find(x => Practice.setWords(x).some(y => y.id === w.id)); if (st) used[Practice.setName(st)] = 1; });
  const keep = s.kadai;
  s.kadai = {cur: {ids, at: TT.today(), kind, from: Object.keys(used)}, done: Object.assign({}, k.done)};
  if (!TT.save()) { s.kadai = keep; return false; }
  return true;
}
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
// 課題を克服したときの、すごい画面（12/22 上村先生「全部こなした時に、すごい画面」「コインをジャラジャラ、音も5秒くらい」）
function kadaiCelebrate(nw, nq) {
  const o = document.createElement("div"); o.className = "overlay kdcel"; o.setAttribute("role", "alertdialog");
  o.style.cssText = "position:fixed;inset:0;z-index:1000;display:flex;align-items:center;justify-content:center;overflow:hidden;padding:0;background:radial-gradient(circle at 50% 40%,#fff6c9 0%,#ffb347 45%,#f07c12 75%,#b54a00 100%)";
  const st = document.createElement("style");
  st.textContent = "@keyframes kcPop{0%{transform:scale(.2);opacity:0}60%{transform:scale(1.12);opacity:1}100%{transform:scale(1)}}@keyframes kcGlow{0%,100%{text-shadow:0 0 18px #fff,0 0 40px #ffd700}50%{text-shadow:0 0 30px #fff,0 0 80px #ffea00}}@keyframes kcSpin{to{transform:rotate(360deg)}}";
  o.appendChild(st);
  const ray = document.createElement("div");
  ray.style.cssText = "position:absolute;width:180vmax;height:180vmax;left:50%;top:45%;margin:-90vmax 0 0 -90vmax;background:repeating-conic-gradient(rgba(255,255,255,.28) 0 10deg,transparent 10deg 20deg);animation:kcSpin 14s linear infinite";
  o.appendChild(ray);
  const c = document.createElement("div");
  c.style.cssText = "position:relative;z-index:2;text-align:center;padding:24px;animation:kcPop .9s ease-out both;max-width:92vw";
  c.innerHTML = `<div style="font-size:92px;line-height:1">🏆</div>
    <div class="h1" style="font-size:40px;font-weight:900;margin:8px 0;color:#8a2a00;animation:kcGlow 1.6s ease-in-out infinite">🎉 課題を克服した！</div>
    <div style="font-size:21px;font-weight:800;color:#5a2500;background:rgba(255,255,255,.88);border-radius:14px;padding:8px 14px;display:inline-block">課題の ${nw} 語（約${nq}問）を、全部「覚えた」にしました。すごい！</div>
    <div style="font-size:64px;font-weight:900;margin:14px 0 4px;color:#8a2a00;animation:kcGlow 1.2s ease-in-out infinite">＋${KADAI_BONUS}ポイント</div>
    <button class="btn gold" id="kdOk" style="margin-top:14px;font-size:22px;max-width:360px">やったね！</button>`;
  o.appendChild(c);
  coinShower(o, 5);
  document.body.appendChild(o);
  if (SND.on()) { try { SND.ctx = SND.ctx || new (window.AudioContext || window.webkitAudioContext)(); coinJingle(5, SND.ctx); } catch (e) {} }
  o.querySelector("#kdOk").onclick = () => { o.remove(); showHome(); };
}
function kadaiCheck() {   // 課題の単語を全部覚えたら、課題ごとに1回だけ 1500ポイント
  const s = TT.get(); if (!s || !s.entryYear) return 0;
  const k = kadaiState(), cur = k.cur; if (!cur || !cur.ids || !kadaiOK(cur)) return 0;   // 有効な語が20語より少ない課題はボーナスなし
  const sig = kadaiSig(cur.ids); if (k.done[sig] || kadaiLeft(cur) > 0) return 0;
  const keep = {points: s.points, book: s.book ? s.book.slice() : s.book, kadai: s.kadai};
  const done = Object.assign({}, k.done); done[sig] = TT.today();
  const nv = kadaiValid(cur).length;
  s.kadai = {cur: null, done, last: {n: nv, d: TT.today()}};
  s.points += KADAI_BONUS; (s.book = s.book || []).unshift({d: TT.jstToday(), t: "課題をこれで克服ボーナス", n: KADAI_BONUS, b: s.points}); if (s.book.length > 300) s.book.length = 300;
  if (!TT.save()) { s.points = keep.points; s.book = keep.book; s.kadai = keep.kadai; return 0; }
  kadaiCelebrate(nv, nv * KADAI_PER);
  return KADAI_BONUS;
}
function kadaiStatusHTML() {
  const s = TT.get(), g = TT.grade() || 1, R = s.words || {};
  const all = DB.words.filter(w => w.req && w.grade === g), mm = TT.masteredCount(all);
  const rec = Practice.recommend(), cws = Practice.setWords(rec.set), cm = TT.masteredCount(cws);
  const miss = DB.words.filter(w => R[w.id] && R[w.id].ng > 0 && !TT.mastered(w)).sort((a, b) => R[b.id].ng - R[a.id].ng).slice(0, 8);
  const cur = kadaiState().cur;
  return `<div class="card"><div class="h1">📊 今の自分</div>
    <p style="font-size:18px;margin:4px 0">${g}年の教科書の単語：<b style="font-size:24px">${mm}</b> / ${all.length} 語 覚えた</p>
    <div class="prog"><i style="width:${all.length ? mm / all.length * 100 : 0}%"></i></div>
    <p style="font-size:17px;margin:8px 0">今の練習（${esc(Practice.setName(rec.set))}）：${cm} / ${cws.length} 語 覚えた</p>
    <p style="font-size:17px;margin:8px 0">まちがえたことがある単語：${miss.length ? miss.map(w => `<b>${esc(w.en)}</b>`).join("、") : "まだありません"}</p>
    <div class="hint">「覚えた」＝どの練習でも、合計5回正解した単語です。</div></div>
    ${cur ? kadaiCurHTML(cur) : ""}`;
}
function kadaiCurHTML(cur) {
  const n = kadaiValid(cur).length, left = kadaiLeft(cur);
  if (n < KADAI_MIN) return `<div class="card" style="border:3px solid #f07c12"><div class="h1" style="color:#c25e00">🔥 いまの課題</div>
    <p style="font-size:18px;font-weight:800;margin:6px 0">この課題は、練習できる単語が少なくなりました（${n}語）。下の しつもん から、課題を作り直してください。</p>
    <p class="hint">覚えた単語の記録は消えません。作り直した課題をやりきると ${KADAI_BONUS}ポイントです。</p></div>`;
  return `<div class="card" style="border:3px solid #f07c12"><div class="h1" style="color:#c25e00">🔥 いまの課題</div>
    <p style="font-size:18px;margin:4px 0">${esc((cur.from || []).join("・"))} から ${n} 語（約${n * KADAI_PER}問）</p>
    <p style="font-size:22px;font-weight:900;margin:6px 0">あと ${left} 語</p>
    <div class="prog"><i style="width:${(n - left) / n * 100}%;background:#f07c12"></i></div>
    <p style="font-size:16px;font-weight:800;color:#c25e00">全部「覚えた」にしたら ${KADAI_BONUS}ポイント！（この課題で1回だけ）</p>
    <button class="btn" id="kdGo" style="background:#f07c12">✏️ 課題の単語を練習する</button></div>`;
}
function kadaiPage(title, body, back) {
  show(`<div class="bar"><button class="back" id="bk">← もどる</button><div class="t">${title}</div></div>${body}`);
  $("bk").onclick = back;
  if ($("kdGo")) $("kdGo").onclick = () => Practice.modes({t: "kadai"});
}
function kadaiResult(kind, msg) {
  const has = kadaiState().cur, ok = kadaiMake(kind), cur = kadaiState().cur;
  if (!ok) return kadaiPage("📊 あなたの課題をこれで克服！！", `<div class="card"><p style="font-size:19px;font-weight:800">${has ? "新しい課題は作れませんでした。" : ""}ここにはもう、まだ覚えていない単語が少ししかありません（${KADAI_MIN}語より少ない）。すごい！ ほかのProgramやカテゴリも練習しよう。</p></div>` + (has ? kadaiCurHTML(has) : ""), showKadai);
  kadaiPage("📊 あなたの課題", `<div class="card"><p style="font-size:20px;font-weight:800">${msg}</p>
    <p style="font-size:18px">課題：${esc(cur.from.join("・"))} から、まだ覚えていない単語 <b>${kadaiValid(cur).length}</b> 語（約<b>${kadaiValid(cur).length * KADAI_PER}</b>問）。1語を5回正解すると「覚えた」になります。</p></div>` + kadaiCurHTML(cur), showKadai);
}
function showKadai() {
  const cur = kadaiState().cur;
  kadaiPage("📊 あなたの課題をこれで克服！！", kadaiStatusHTML() + `<div class="card"><p style="font-size:21px;font-weight:800;margin:4px 0 12px">${cur ? "課題を作り直すときは、" : ""}しつもん①　英単語を、見ないで書けますか？</p>
    ${cur ? `<p class="hint">作り直すと、今の課題の進みはなくなります（覚えた単語の記録は消えません）。</p>` : ""}
    <button class="btn" id="kdBad">🌱 まだほとんど書けない</button><button class="btn" id="kdGood">✏️ 少しは書ける</button></div>`, showHome);
  $("kdGood").onclick = kadaiGood;
  $("kdBad").onclick = () => kadaiResult("bad", "だいじょうぶ。小学校で出会った、やさしい単語（5級レベル）から、1つずつ覚えていこう。");
}
function kadaiGood() {
  const rec = Practice.recommend();
  kadaiPage("📊 あなたの課題をこれで克服！！", `<div class="card"><p style="font-size:21px;font-weight:800;margin:4px 0 12px">しつもん②　今習っている「${esc(Practice.setName(rec.set))}」の単語の8割（10語のうち8語）以上を、書けますか？</p>
    <button class="btn" id="kdYes">✍️ 書ける</button><button class="btn gray" id="kdNo">🤔 そこまでは書けない</button></div>`, showKadai);
  $("kdYes").onclick = () => kadaiResult("good", "すごい！ 今習っているところから、まだ覚えていない単語を全部「覚えた」にしよう。");
  $("kdNo").onclick = () => kadaiResult("goodNo", "だいじょうぶ。まだ8割覚えていない、いちばん最初のProgramから進めよう。");
}
function showHome(first) {
  if (backToGram) { backToGram = false; location.href = "eibunpo/index.html#/levels"; return; }
  if (iconGate()) return showTitle();
  SND.play("title");
  const s = TT.get(); const c = DB.route[s.city - 1]; const nx = DB.route[s.city];
  const per = stepsTo(s.city + 1);   // 次の都市までに必要な正解数（旅を進める TT.step と同じ計算）
  const rk = TT.checkRank(); const r = rk.rank;
  // この開き方で記録が残せるか、先に確かめる
  let canSave = false;
  try { localStorage.setItem("tt_check", "1"); canSave = localStorage.getItem("tt_check") === "1"; localStorage.removeItem("tt_check"); } catch (e) {}
  if (!canSave) return showNoStorage();
  // 決まった日のプレゼント（先生の確認用番号の端末だけ、?bonusdate=2026-12-24 のように日付をためせる）
  let bd = ""; try { const q = new URLSearchParams(location.search).get("bonusdate"); if (q && TT.isTester() && /^\d{4}-\d{2}-\d{2}$/.test(q)) bd = q; } catch (e) {}
  TT.dayBonus(bd);
  const lc = TT.lifecycle(); const g = TT.grade();
  const ms = (window.TT_MISSIONS || []).filter(m => { const t = TT.today(); return (!m.from || t >= m.from) && (!m.to || t <= m.to) && (!m.grades || m.grades.indexOf(TT.grade()) >= 0) && m.ready !== false; });
  const basicTop = g === 1 && TT.today() <= (s.entryYear + "-" + (TT.C.BASIC_TOP_UNTIL || "05-31"));
  const rec = Practice.recommend();
  show(`<div class="bar"><div class="t">単語トラベル</div>
      <button class="chip" id="toTravels" style="background:#2f7fd8;color:#fff;font-weight:800;border:none;cursor:pointer">🧳 ほかのトラベルへ</button>
      <button class="chip coinbtn" id="coin"><img src="img/ui/ui_coin.webp">${s.points}<span class="coinuse">つかう</span></button>
      <button class="chip" id="kadaiTop" style="background:#f07c12;color:#fff;font-weight:800;border:none;cursor:pointer;font-size:12.5px;padding:6px 9px;white-space:nowrap">📊 あなたの課題をこれで克服！！</button>
      <span class="chip" title="${r ? esc(r.name) : "カードなし"}">${r ? `<span class="mini" style="background-image:url(img/cards/card_${r.id}.webp)"></span>` : "カードなし"}</span>
      ${sndBtn()}</div>
    ${Date.now() >= Date.UTC(2026, 11, 13, 21, 0, 0) ? (needIcon() ? iconNoteHTML(false) : phoneHint()) : ""}
    ${phoneMoveNote()}
    ${lc === "final" ? `<div class="msg warn">🎓 3年間の旅もあと少し。「先生に報告」から最後の報告をしよう。<br>報告がすんだら、自分で記録を消して卒業できます（3月1日からは、開いたときに自動で消えます）。<button class="btn gray" id="gradErase" style="margin-top:8px;width:auto;padding:8px 18px;font-size:16px">記録を消して卒業する</button></div>` : ""}
    <div class="homegrid"><div class="homeL">
    ${sceneHTML(s.city, first ? "jump" : "wave")}
    <div class="card" style="margin:10px 0"><div class="row" style="justify-content:space-between"><b>${nx ? `次は ${esc(nx.city)}（${esc(nx.tr)}）まで` : "ゴール！ おかえりなさい"}</b><span class="hint">あと ${nx ? per - s.step : 0} 問</span></div>
      <div class="prog" style="margin-top:8px"><i style="width:${nx ? s.step / per * 100 : 100}%"></i></div>
      <div class="hint" style="margin-top:6px">🧭 ${esc(rec.text)}</div></div>
    </div><div class="homeR">
    ${""/* 12/22 19:24 上村先生：ホームの大きいオレンジの課題ボタンはいらない。上のバーの小さいオレンジのボタン（kadaiTop）だけ */}
    ${Practice.testFocus() ? `<button class="btn" id="rec" style="margin-top:0">📝 ${esc(Practice.testFocus().label)}<small style="display:block;font-size:13px;font-weight:700;opacity:.9">${esc(Practice.testFocus().sub)}・タイルで全部</small></button>` : `<button class="btn" id="rec" style="margin-top:0">▶ おすすめ練習<small style="display:block;font-size:13px;font-weight:700;opacity:.9">${esc(rec.short)}</small></button>`}
    <button class="btn green" id="prac">📚 練習する<small style="display:block;font-size:13px;font-weight:700;opacity:.9">Program・カテゴリ・単語ゲーム</small></button>
    ${basicTop ? `<button class="btn gold" id="basic">🎒 小学校で出会った単語で遊ぼう</button>` : ""}
    ${ms.map((m, i) => `<button class="btn gold" data-m="${i}">${esc(m.icon || "⭐")} ${esc(m.title)}</button>`).join("")}
    ${teacherMsg()}
    </div></div>
    <div class="grid">
      <button class="tile" id="card"><span class="ic">💳</span>会員カード</button>
      <button class="tile" id="map"><span class="ic">🗺️</span>旅の地図<small>${s.city} / 217都市</small></button>
      <button class="tile" id="alb"><span class="ic">📸</span>旅のアルバム</button>
      ${TT.isTester() ? `<a class="tile" href="album-preview.html" style="text-decoration:none"><span class="ic">🗺️</span>全都市アルバム<small>先生だけ確認できます</small></a><button class="tile" id="colq"><span class="ic">📥</span>QRを読みとる<small>先生だけ・暗証番号</small></button>` : ""}
      ${""/* 12/27：漢字・理科のタイルはここから外した。上の「ほかのトラベルへ」から行く。ことばの部屋は交換所の中（無料）へ移した */}
      <button class="tile" id="book"><span class="ic">📒</span>ポイント通帳</button>
      <button class="tile" id="rep"><span class="ic">📮</span>先生に報告<small>報告QR</small></button>
    </div>
    <div class="hint center" style="margin-top:16px">${esc(TT.C.SCHOOL_NAME || "")}　${esc(numLabel())}　${esc(s.name || "")}</div>
    <div class="center"><button class="back" id="fixq" style="margin-top:8px;font-size:14px">🔧 先生のQRを読む（番号・名前の修正）</button>
      ${(typeof Move !== "undefined") ? `<button class="back" id="mvq" style="margin-top:8px;font-size:14px">📦 引っ越し（ほかの端末へ移す・受けとる）</button>` : ""}${isIcon() ? ICON_RECV_NOTE : ""}</div>
    <div class="center"><a class="back" href="https://forms.cloud.microsoft/Pages/ResponsePage.aspx?id=XAOYFsFhPEKzm9cxCnYU2k8mXNtKdMdCvBv4jfAeObRUQVdLTjE3UUU1Uk5RMU85UFBSOU1PWlhQVC4u" target="_blank" rel="noopener" style="display:inline-block;margin-top:8px;font-size:14px;color:inherit;text-decoration:none">✉️ 質問・エラー・感想報告</a></div>
    <div class="center"><a class="cr" href="about.html">© 豊中市立第十七中学校　著作権と利用について</a></div>
    <div class="center"><button type="button" class="zhon" id="zhOn" aria-label="中国語（簡体字）の切りかえを使う">${window.TTZH && TTZH.enabled() ? "中文 ✓" : "中文"}</button></div>`);
  $("fixq").onclick = showFixRead; if ($("colq")) $("colq").onclick = () => showCollectGate($("colq"));
  if ($("mvq")) $("mvq").onclick = () => Move.menu();
  $("rec").onclick = () => Practice.testFocus() ? Practice.startTest() : Practice.startRecommend();
  $("prac").onclick = () => Practice.menu();
  coinTipBind();
  phoneMoveNoteBind();
  $("coin").onclick = () => { Play.menu(); try { if (window.TTLock && TTLock.quiet()) TTLock.show(); } catch (e) {} };   // 平日の昼間はお知らせを出す
  $("kadaiTop").onclick = showKadai; if ($("kadaiBig")) $("kadaiBig").onclick = showKadai;
  setTimeout(() => { try { kadaiCheck(); } catch (e) {} }, 400);   // 課題を全部覚えていたら、ボーナス（課題ごとに1回）
  // 3年生の最後（1月25日から）：自分で記録を消して卒業できる。2回たしかめる
  if ($("gradErase")) $("gradErase").onclick = () => {
    const o = overlay(`<div class="h1" style="font-size:24px">記録を消して卒業する？</div>
      <div class="hint" style="text-align:left;line-height:1.8">この端末の単語トラベルの記録（都市・コイン・学習の記録）が、すべて消えます。もとにはもどせません。<br>先生への最後の報告（報告QR）は、すませましたか？</div>
      <div style="display:flex;gap:10px;justify-content:center;margin-top:12px;flex-wrap:wrap"><button class="btn" id="geNo">やめる</button><button class="btn gold" id="geYes">報告はすんだ。消して卒業する</button></div>`);
    o.querySelector("#geNo").onclick = () => o.remove();
    o.querySelector("#geYes").onclick = () => { o.remove(); showFarewell(); };
  };
  $("card").onclick = showCard; $("map").onclick = showMap; $("alb").onclick = showAlbum;
  $("book").onclick = showBook; $("rep").onclick = showReport;
  if ($("toTravels")) $("toTravels").onclick = () => showTravels($("toTravels"));   // 上の帯は「ほかのトラベルへ」1つだけ（コインの交換所のじゃまにならないように）
  if ($("kanjiTile")) $("kanjiTile").onclick = goKanji;   // 下のパネル（今までどおり）
  if ($("rikaTile")) $("rikaTile").onclick = () => showRikaSoon($("rikaTile"));
  if ($("icg")) $("icg").onclick = () => showIconGuide();
  if ($("icgOld")) $("icgOld").onclick = () => showIconGuide(null, "old");
  if ($("icgNew")) $("icgNew").onclick = () => showIconGuide(null, "new");
  if ($("mvagain")) $("mvagain").onclick = () => Move.send();
  // いちばん下の小さな「中文」：押すと、練習の画面で「日本語｜中文」を切りかえられるようになる（もう一度押すとやめる）
  if ($("zhOn") && window.TTZH) $("zhOn").onclick = () => {
    if (TTZH.enabled()) { if (confirm("中国語の切りかえをやめますか？\n要关闭中文切换吗？")) { TTZH.enable(false); $("zhOn").textContent = "中文"; } return; }
    TTZH.enable(true); $("zhOn").textContent = "中文 ✓";
    note("練習の画面で「日本語｜中文」を切りかえられます／练习时可以切换「日本語｜中文」");
  };
  if (basicTop) $("basic").onclick = () => Practice.basicMenu(true);
  document.querySelectorAll("[data-m]").forEach(b => b.onclick = () => { try { sessionStorage.setItem("tt_back", "home"); } catch (e) {} location.href = ms[+b.dataset.m].url; });
  if (rk.change === "up" && r) setTimeout(() => { if ($("rec")) cardUp(r); else TT.get().rank = ""; }, 400);
  else if (rk.change === "down") { const n = TT.nextRankInfo(); if (n) setTimeout(() => pop("あと" + n.need + "日旅すると" + n.rank.name.replace("カード", "") + "に戻れます", "#7a4b00"), 400); }
  retroGrant();
  showBonus();
}
/* ---------- コインが2,000をこえたときの交換案内（2026-12） ----------
   ★12/31 上村先生：ホーム（学習の画面）に出す、この大きなカードは やめた。ホームでは、もう呼んでいない。
     案内は、自分でコイン交換所に入ったときだけ、小さな1行で出す（js/play.js の menu）。下の関数は、使わないまま残してある。
   いま使えるコイン（s.points）が2,001以上のとき、ホームに閉じられる小さなカードを出す。累計ポイントは使わない。
   閉じたことは学習記録とは別に、この端末の localStorage（tt_coinTip）だけにおぼえる。成績QR・引っ越しQRには入らない。
   ホームを開いたとき残高が2,000以下なら、閉じた印を消す（もう一度2,000をこえたら、また出る）。
   ボタンは既存の本・音楽の一覧を開くだけ。押してもコインは減らない。 */
const COIN_TIP_KEY = "tt_coinTip";
function coinTipHTML(pts) {
  let closed = false;
  try { if (pts <= 2000) localStorage.removeItem(COIN_TIP_KEY); else closed = localStorage.getItem(COIN_TIP_KEY) === "closed"; } catch (e) {}
  if (pts <= 2000 || closed) return "";
  return `<div class="card" id="coinTip" style="position:relative;margin:10px 0;padding:12px 14px;border:3px solid #f0a919;background:#fffaf0">
    <button id="coinTipX" aria-label="閉じる" style="position:absolute;top:6px;right:8px;border:0;background:none;font-size:22px;font-weight:900;color:#8a6d2b;cursor:pointer">×</button>
    <div style="font-size:18px;font-weight:900;line-height:1.6;padding-right:26px">🪙 コインがたまってきたね。気になる本や音楽と交換してみませんか？</div>
    <div class="hint" style="margin-top:4px;line-height:1.7">コインの多さは成績には関係ありません。成績につながるのは、何に取り組み、どんなふうに練習を続けて、何ができるようになったかという学習の記録です。</div>
    <div class="row" style="justify-content:center;gap:8px;margin-top:8px"><button class="btn small gold" style="width:auto;padding:10px 18px" id="coinTipBook">📖 本を見に行く</button><button class="btn small" style="width:auto;padding:10px 18px" id="coinTipMusic">🎵 音楽を見に行く</button></div>
    <div class="hint" style="margin-top:6px;font-size:13px">見に行くだけではコインは減りません。交換しなくても、今までどおり練習できます。</div></div>`;
}
function coinTipBind() {
  if (!$("coinTip")) return;
  $("coinTipX").onclick = () => { try { localStorage.setItem(COIN_TIP_KEY, "closed"); } catch (e) {} $("coinTip").remove(); };
  $("coinTipBook").onclick = () => Play.menu("book");
  $("coinTipMusic").onclick = () => Play.menu("music");
}
function numLabel() { const n = TT.curNum(); const r = TT.checkNumber(n); return r.ok ? r.label : ""; }

/* ---------- 都市に着いた ---------- */
function arrive(list, then) {
  if (!list.length) return then();
  const no = list.shift(); const c = DB.route[no - 1];
  SND.fan();
  const o = overlay(`${sceneHTML(no, "jump")}
    <div style="margin:-60px 0 6px;position:relative"><span class="stamp" style="width:110px;height:110px;background-image:url(${cityImg(no) || "img/ui/ui_stamp.webp"})"><b>${no}</b></span></div>
    <div class="h1">${esc(c.city)}に着いた！</div><div class="hint">${esc(c.tr)}で到着　${esc(c.country)}　（＋10ポイント）</div>
    ${no === 217 ? `<div class="msg ok">217都市の旅、ゴール！ おかえりなさい！</div>` : ""}
    <button class="btn gold" id="aok">スタンプをもらう</button>`);
  o.querySelector("#aok").onclick = () => { o.remove(); arrive(list, then); };
}

/* ---------- 会員カード ---------- */
function cardHTML(r) {
  const s = TT.get(); const c = DB.route[s.city - 1];
  const id = r ? r.id : "bronze";
  return `<div class="mcard ${id}" style="background-image:url(img/cards/card_${id}.webp)">
    <div class="av"><img src="${charSrc(s.avatar ? s.avatar.lead : 1, "wave")}"></div>
    <div class="info"><div class="tt">TANGO TRAVEL MEMBER</div><div class="rk">${r ? esc(r.name) : "まだカードがありません"}</div>
      <dl><dt>出席番号</dt><dd>${esc(TT.curNum())}</dd><dt>今いる都市</dt><dd>${esc(c.city)}</dd>
      <dt>旅した日</dt><dd>${TT.totalDays()}日（直近30日 ${TT.activeDays30()}日）</dd><dt>会員になった日</dt><dd>${esc(TT.jpDate(s.created))}</dd></dl></div></div>`;
}
function showCard() {
  const r = TT.rankInfo(); const n = TT.nextRankInfo();
  const R = TT.C.CARD_RANKS;
  show(`<div class="bar"><button class="back" onclick="showHome()">← もどる</button><div class="t">会員カード</div></div>
    ${cardHTML(r)}
    <div class="card">${n ? `<b>あと ${n.need} 日旅すると ${esc(n.rank.name)} になれます</b>` : "<b>最高ランクのプラチナカードです！</b>"}
    <div class="hint">「旅した日」＝1日に${TT.C.ACTIVE_DAY_MIN}問以上答えた日。直近30日の日数でカードが決まります。</div>
    <div class="list" style="margin-top:10px">${R.map(x => `<div class="it ${r && r.id === x.id ? "now" : ""}"><span class="mini" style="background-image:url(img/cards/card_${x.id}.webp)"></span><b style="flex:1">${esc(x.name)}</b><span class="hint">${x.days}日〜　ポイント×${x.rate}</span></div>`).join("")}</div></div>`);
}
function cardUp(r) {
  SND.fan();
  const perks = {silver: "ポイント1.1倍・窓側の席", gold: "ポイント1.2倍・空港ラウンジ", platinum: "ポイント2倍・ビジネスクラス", bronze: "旅のはじまり"};
  const o = overlay(`<div class="h1">おめでとう！</div><div style="font-size:20px;font-weight:800;margin-bottom:10px">${esc(r.name)}になりました</div>
    ${cardHTML(r)}<div class="msg ok">特典：${perks[r.id] || ""}</div><button class="btn gold" id="cok">OK</button>`);
  o.querySelector("#cok").onclick = () => o.remove();
}

/* ---------- 旅の地図 ---------- */
function showMap() {
  const s = TT.get(); let area = "";
  show(`<div class="bar"><button class="back" onclick="showHome()">← もどる</button><div class="t">旅の地図　${s.city} / 217</div></div>
    ${DB.route.map(c => { const h = c.area !== area ? `<div class="area">${esc(c.area)}</div>` : ""; area = c.area;
      const cls = c.no === s.city ? "now" : c.no < s.city ? "done" : "";
      return h + `<div class="list"><div class="it ${cls}" ${c.no === s.city ? 'id="nowc"' : ""}><span class="no">${c.no}</span><span style="flex:1"><b>${c.no <= s.city ? esc(c.city) : "？？？"}</b> <span class="hint">${c.no <= s.city ? esc(c.country) : ""}</span></span><span class="hint">${esc(c.tr)}</span>${c.no < s.city ? "✅" : c.no === s.city ? "📍" : ""}</div></div>`; }).join("")}`);
  const n = $("nowc"); if (n) n.scrollIntoView({block: "center"});
}

/* ---------- ポイント通帳 ---------- */
function showBook() {
  const tLegacyGrammarReason = "文法トラベルで正解";
  const s = TT.get();
  show(`<div class="bar"><button class="back" onclick="showHome()">← もどる</button><div class="t">ポイント通帳</div><span class="chip"><img src="img/ui/ui_coin.webp">${s.points}</span></div>
    <button class="btn" id="calgo" style="background:#fff;color:#24303f;box-shadow:0 4px 12px rgba(20,40,80,.12);text-align:left;font-size:17px">📅 練習カレンダー<small style="display:block;font-size:13px;font-weight:700;color:#5d6b7c">いつ、どれだけやったか</small></button>
    <div class="list">${s.book.length ? s.book.map(b => `<div class="it"><span class="hint" style="width:92px">${esc(b.d.slice(5).replace("-", "/"))}</span><span style="flex:1">${esc(b.t === tLegacyGrammarReason ? "英文法トラベルで正解" : b.t)}</span><b style="color:${b.n < 0 ? "var(--ng)" : "var(--ok)"}">${b.n > 0 ? "+" : ""}${b.n}</b><span class="hint" style="width:60px;text-align:right">${b.b}</span></div>`).join("") : `<div class="it">まだ記録がありません</div>`}</div>`);
  $("calgo").onclick = () => showCal();
}
/* ---------- 練習カレンダー（12/27 上村先生：何をやったかが見えるもの。最初の画面には出さず、ポイント通帳の中に置く） ----------
   今までの日ごとの記録（days＝といた数、dok＝正解、dm＝新しく覚えた単語）を見せるだけ。何も保存しない。 */
function showCal(ym, sel) {
  const s = TT.get(), D = s.days || {}, now = TT.today(), keys = Object.keys(D).filter(k => D[k] > 0).sort(), min = (keys[0] || now).slice(0, 7), max = now.slice(0, 7), p2 = n => String(n).padStart(2, "0");
  ym = ym || max; if (sel === undefined) sel = keys.filter(k => k.slice(0, 7) === ym).pop() || "";
  const y = +ym.slice(0, 4), m = +ym.slice(5), shift = n => { const d = new Date(y, m - 1 + n, 1); return d.getFullYear() + "-" + p2(d.getMonth() + 1); };
  let c = ["日", "月", "火", "水", "木", "金", "土"].map(w => `<span class="w">${w}</span>`).join("") + "<span></span>".repeat(new Date(y, m - 1, 1).getDay()), days = 0, q = 0, w = 0;
  for (let i = 1; i <= new Date(y, m, 0).getDate(); i++) {
    const k = ym + "-" + p2(i), n = D[k] || 0, td = k === now ? " today" : ""; q += n; w += (s.dm || {})[k] || 0; if (n >= 5) days++;
    c += n ? `<button class="on l${n >= 30 ? 3 : n >= 15 ? 2 : n >= 5 ? 1 : 0}${k === sel ? " sel" : ""}${td}" data-d="${k}" aria-label="${m}月${i}日 ${n}問">${i}<em aria-hidden="true">${n >= 5 ? "✈" : "・"}</em></button>` : `<span class="d${td}">${i}</span>`;
  }
  show(`<style>.cal{display:grid;grid-template-columns:repeat(7,1fr);gap:4px;text-align:center}.cal .w{font-size:12px;color:#5d6b7c;font-weight:700}.cal button,.cal .d{aspect-ratio:1/1.05;border:0;border-radius:10px;font:700 13px/1.2 inherit;font-size:13px;font-weight:700;display:flex;flex-direction:column;align-items:center;justify-content:center;background:#f3f7fb;color:#66758a;padding:0}.cal .d{background:none}.cal .on{color:#0f3d75;cursor:pointer}.cal .l1{background:#dbeaff}.cal .l2{background:#a9cdfb}.cal .l3{background:#6fa9f2;color:#06264d}.cal em{font-style:normal;font-size:15px}.cal .today{box-shadow:inset 0 0 0 2px #2368c4}.cal .sel{outline:3px solid #f0a919}
    .calm{display:flex;align-items:center;justify-content:space-between;font-weight:800;font-size:18px;margin-bottom:8px}.calm button{width:44px;height:44px;border:0;border-radius:50%;background:#e9eef4;color:#24303f;font-size:17px}.calm button:disabled{opacity:.3}.calk{display:flex;gap:12px;flex-wrap:wrap;font-size:12px;color:#5d6b7c;margin-top:10px}.calk i{display:inline-block;width:14px;height:14px;border-radius:4px;vertical-align:-2px;margin-right:4px}.caln{display:grid;grid-template-columns:repeat(3,1fr);text-align:center;margin-top:6px}.caln b{display:block;font-size:24px}.caln small{color:#5d6b7c}#calw{max-width:600px;margin:0 auto}#calw .card{margin:12px 0}</style>
    <div class="bar"><button class="back" id="calb">← もどる</button><div class="t">練習カレンダー</div></div><div id="calw">
    <div class="card"><div class="calm"><button id="calp" aria-label="前の月"${ym <= min ? " disabled" : ""}>◀</button>${y}年${m}月<button id="caln" aria-label="次の月"${ym >= max ? " disabled" : ""}>▶</button></div><div class="cal">${c}</div>
      <div class="calk"><span><i style="background:#dbeaff"></i>5問から</span><span><i style="background:#a9cdfb"></i>15問から</span><span><i style="background:#6fa9f2"></i>30問から</span></div></div>
    <div class="card"><b>${sel ? +sel.slice(5, 7) + "月" + +sel.slice(8) + "日" : "日をえらんでね"}</b>${sel ? `<div>といた問題 ${D[sel]}問　／　正解 ${(s.dok || {})[sel] || 0}問　／　新しく覚えた単語 ${(s.dm || {})[sel] || 0}語</div>` : `<div class="hint">✈ のついた日を押すと、その日の記録が出るよ。</div>`}</div>
    <div class="card"><b>${m}月のまとめ</b><div class="caln"><div><b>${days}</b><small>練習した日</small></div><div><b>${q}</b><small>といた問題</small></div><div><b>${w}</b><small>覚えた単語</small></div></div></div></div>`);
  $("calb").onclick = showBook; $("calp").onclick = () => showCal(shift(-1)); $("caln").onclick = () => showCal(shift(1));
  document.querySelectorAll("#calw [data-d]").forEach(b => b.onclick = () => { const y0 = scrollY; showCal(ym, b.dataset.d); scrollTo(0, y0); });
}

/* ---------- 旅先のお楽しみ ---------- */
function showFun() {
  show(`<div class="bar"><button class="back" onclick="showHome()">← もどる</button><div class="t">旅先のお楽しみ</div></div>
    <div class="grid">${[["🍽️", "レストラン"], ["🎬", "映画館"], ["📚", "本屋"], ["🧳", "より道の旅"]].map(x => `<div class="tile off"><span class="ic">${x[0]}</span>${x[1]}<small>準備中</small></div>`).join("")}</div>
    <div class="hint" style="margin-top:12px">ポイントを使って楽しめる場所を、これから増やしていきます。トップのコインから使えます。</div>`);
}

/* ---------- 旅のアルバム（音楽に合わせて自動でスライド） ---------- */
const BEAT = 0.602, BEAT0 = 0.12;
function showAlbum() {
  const s = TT.get();
  const list = [{no: 1, d: s.created}].concat(s.stamps);
  const beats = list.length > 20 ? 4 : 8;
  const dur = beats * BEAT;
  const el = document.createElement("div"); el.className = "album";
  el.innerHTML = list.map((x, i) => { const c = DB.route[x.no - 1]; const img = cityImg(x.no);
    return `<div class="sl" data-i="${i}" style="${img ? `background-image:url(${img})` : "background:linear-gradient(135deg,#1f3a5f,#2f7fd8)"}"><div class="kb"></div>
      <div class="cap"><div class="n">${x.no}都市目　${esc(c.country)}　${esc(TT.jpDate(x.d))}</div><div class="c">${esc(c.city)}</div></div>
      <div class="who">${groupHTML(s.avatar, i % 3 === 1 ? "walk" : i % 3 === 2 ? "jump" : "wave", 92)}</div>
      <div class="st"><span class="stamp" style="width:100%;height:100%;background-image:url(${img || "img/ui/ui_stamp.webp"})"><b>${x.no}</b></span></div></div>`; }).join("")
    + `<button class="snd sndbtn">${SND.on() ? "🔊" : "🔇"}</button><button class="close">×</button>`;
  document.body.appendChild(el);
  const au = SND.album; SND.stop(); SND.cur = au; au.loop = true; au.currentTime = 0;
  let paused = false, t0 = performance.now(), offset = 0, idx = -1, done = false, raf = 0;
  const now = () => SND.on() && !au.paused ? au.currentTime + offset : (paused ? pauseAt : (performance.now() - t0) / 1000);
  let pauseAt = 0;
  if (SND.on() && !bgmQuiet()) au.play().catch(() => {});
  function tick() {
    if (done) return;
    let t = now();
    // 曲がくり返したときも、拍を数え続ける
    if (SND.on() && !au.paused && au.currentTime < lastAu - 1) offset += au.duration;
    lastAu = au.currentTime;
    const i = Math.max(0, Math.floor((t - BEAT0) / dur));
    if (i !== idx) {
      if (i >= list.length) return finish();
      idx = i; el.querySelectorAll(".sl").forEach(x => x.classList.toggle("on", +x.dataset.i === i));
      setTimeout(() => { if (!paused && SND.on()) SND.beep(660, .06, "triangle"); }, 900);
    }
    raf = requestAnimationFrame(tick);
  }
  let lastAu = 0;
  function finish() {
    done = true;
    const e = document.createElement("div"); e.className = "end";
    e.innerHTML = `<div>${list.length}都市を旅しました</div><div style="font-size:20px;margin-top:10px">いま：${esc(DB.route[s.city - 1].city)}</div>`;
    el.appendChild(e);
  }
  el.querySelector(".close").onclick = e => { e.stopPropagation(); done = true; cancelAnimationFrame(raf); au.pause(); el.remove(); showHome(); };
  el.querySelector(".snd").onclick = e => { e.stopPropagation(); const t = now(); SND.toggle(); if (SND.on() && !bgmQuiet()) { offset = 0; au.currentTime = t % au.duration; offset = t - au.currentTime; au.play().catch(() => {}); } else { t0 = performance.now() - t * 1000; } };
  el.onclick = () => {
    if (done) return;
    if (!paused) { pauseAt = now(); paused = true; au.pause(); const p = document.createElement("div"); p.className = "paused"; p.textContent = "⏸"; el.appendChild(p); }
    else { paused = false; el.querySelector(".paused").remove(); if (SND.on() && !bgmQuiet()) au.play().catch(() => {}); else t0 = performance.now() - pauseAt * 1000; }
  };
  tick();
}

/* ---------- 先生に報告（報告QR） ---------- */
function progMap() {
  const g = TT.grade(); const ws = DB.words.filter(w => w.req);
  const total = TT.masteredCount(ws);
  const progs = {}; ws.filter(w => w.grade === g).forEach(w => { const p = progs[w.prog] || (progs[w.prog] = [0, 0]); p[1]++; if (TT.mastered(w)) p[0]++; });
  return {total, text: Object.entries(progs).map(([p, v]) => `P${p}:${v[0]}/${v[1]}`).join(",")};
}
// 12/27 上村先生：QRは1つの画面に全部出す（1つの人は1つ、4つの人は4つ）。生徒はタブレットを上げて、先生が動画でまとめて読む。
// 報告の中身（TT.reportText）も分け方（TT.chunks）も変えていない。分かれたQRの合い言葉だけ「4けたの番号＋中身全体から計算した14文字」にする。
// ちがう報告なら必ずちがう合い言葉になり、回収ページは、つないだ中身から同じ14文字が出るかを確かめる（teacher/collect-core.js の sum と同じ計算）。前の回収ページでも読める。
function repSum(t) {
  let a = 0xdeadbeef, b = 0x41c6ce57;
  for (let i = 0; i < t.length; i++) { const c = t.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909); b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
  return [a, b].map(x => (x >>> 0).toString(36).padStart(7, "0")).join("");
}
// 12/27 上村先生：先生の番号で入ったときだけ、暗証番号を入れて回収ページへ行ける（番号そのものは、ここには書かない）
function showCollectGate(back) {
  const o = overlay(`<div class="h1" style="font-size:22px">📥 QRを読みとる（先生用）</div><label class="hint" for="cgp" style="display:block">暗証番号</label>
    <input id="cgp" type="password" inputmode="numeric" maxlength="6" autocomplete="off" style="width:100%;box-sizing:border-box;font-size:30px;letter-spacing:.3em;text-align:center;padding:10px;border-radius:12px;border:3px solid #cfdcea;margin:6px 0">
    <div class="msg ng hide" id="cgm" role="alert">暗証番号がちがいます</div>
    <button class="btn green" id="cgo">ひらく</button><button class="btn gray" id="cgb">もどる</button>`);
  const close = popClose(o, back), q = x => o.querySelector(x), p = q("#cgp");
  const go = () => { if (repSum("col" + p.value.trim()) === "1agxirk12r1aun") { try { sessionStorage.setItem("tt_col_ok", "1"); } catch (e) {} location.href = "teacher/collect.html"; return; } q("#cgm").classList.remove("hide"); p.value = ""; p.focus(); };
  q("#cgo").onclick = go; p.onkeydown = e => { if (e.key === "Enter") go(); }; q("#cgb").onclick = close; p.focus();
}
function showReport() {
  const s = TT.get(), g = TT.grade(), num = TT.curNum();
  const text = TT.reportText(progMap()), sid = num + repSum(text), parts = TT.chunks(text).map(p => p.replace(/^TTP\|[a-z0-9]+\|/, "TTP|" + sid + "|")), k = parts.length, near = k >= 7;
  show(`<div class="repfull" id="rep1" style="position:fixed;inset:0;z-index:60;background:#fff;display:flex;flex-direction:column;padding:env(safe-area-inset-top) 0 env(safe-area-inset-bottom)">
    <div style="display:flex;align-items:center;gap:10px;padding:8px 12px 2px"><button class="back" onclick="showHome()">← もどる</button>
      <div style="flex:1;text-align:right;line-height:1.15"><b style="display:block;font-size:clamp(26px,6vw,46px);letter-spacing:.04em">${esc(num)}</b><span class="hint">${g}年生の記録（No.${s.serial[g]}）${k > 1 ? "　QR " + k + "こ" : ""}</span></div></div>
    <div style="text-align:center;font-weight:800;font-size:clamp(15px,3.2vw,24px);padding:2px 10px 4px${near ? ";background:#fff3cc;color:#5a4100;margin:0 12px 4px;border-radius:14px" : ""}">${near ? "QRが" + k + "こあるので、先生のところへ来てね" : "タブレットを高く上げて、先生のほうへ向けてね"}</div>
    <div id="repbox" style="flex:1;min-height:0;display:flex;align-items:center;justify-content:center;padding:0 6px 6px"><div id="repg" style="display:grid"></div></div>
    ${formURL() ? `<div style="padding:0 12px 8px">${formBox(k)}</div>` : ""}</div>`);
  $("repg").innerHTML = parts.map((p, i) => { const qr = qrcode(0, "M"); qr.addData(p); qr.make(); return `<div role="img" aria-label="QR ${i + 1} / ${k}">${qr.createSvgTag({cellSize: 4, margin: 16, scalable: true})}</div>`; }).join("");
  $("repg").querySelectorAll("svg").forEach(v => { v.style.cssText = "display:block;width:100%;height:100%"; });
  // いちばん大きく出せる並べ方をえらぶ（向きを変えたら、並べ直す）
  const box = $("repbox"), fit = () => {
    if (!box.isConnected) return removeEventListener("resize", fit);
    const W = box.clientWidth - 12, H = box.clientHeight - 6; let best = 0, c = 1;
    for (let x = 1; x <= k; x++) { const z = Math.min(W / x, H / Math.ceil(k / x)); if (z > best + 1) { best = z; c = x; } }
    best = Math.floor(best); $("repg").style.gridTemplateColumns = `repeat(${c},${best}px)`; $("repg").style.gridAutoRows = best + "px";
  };
  addEventListener("resize", fit); fit(); bindForm();
}
// 自分でFormsで送る（QRのスクリーンショットを送る）。URLが設定されているときだけ出す
const formURL = () => { const u = String(TT.C.REPORT_FORM_URL || "").trim(); return /^https:\/\//.test(u) ? u : ""; };
let formReach = null;  // null：まだ確かめていない / true：つながる / false：つながらない
function formBox(n) {
  if (!formURL()) return "";
  return `<a class="btn green" id="form" href="${esc(formURL())}" target="_blank" rel="noopener" style="display:block;text-decoration:none;margin-top:14px">📨 自分でFormsで送る</a>
    <div class="hint" style="font-size:14px">（学校を休んだときや、先生のスキャンができなかったときなどは、この画面をスクリーンショットして、自分で送ることもできます${n > 1 ? "。QRが" + n + "枚あるときは、全部のQRが写るようにスクリーンショットしてね" : ""}）</div>
    <div class="msg ng hide" id="formng">今はインターネットにつながっていないため、Formsを開けません。スクリーンショットを撮っておいて、つながったときに、もう一度ここから送ってね。</div>`;
}
function bindForm() {
  const a = $("form"); if (!a) return;
  // 画面を出したときに、Formsにつながるか先に確かめておく（ボタンを押したときにすぐ開けるように）
  const check = () => {
    formReach = null;
    try {
      const ctl = window.AbortController ? new AbortController() : null;
      const t = setTimeout(() => { if (ctl) ctl.abort(); if (formReach === null) formReach = false; }, 8000);
      fetch(formURL(), {mode: "no-cors", cache: "no-store", signal: ctl ? ctl.signal : undefined})
        .then(() => { clearTimeout(t); formReach = true; if ($("formng")) $("formng").classList.add("hide"); })
        .catch(() => { clearTimeout(t); formReach = false; });
    } catch (e) { formReach = null; }
  };
  check();
  a.onclick = e => {
    // つながらないときは開かずに知らせ、もう一度確かめておく（つながれば、次に押したときに開く）
    if (navigator.onLine === false || formReach === false) { e.preventDefault(); $("formng").classList.remove("hide"); check(); }
  };
  // つながらない間は、この画面を開いているあいだ数秒ごとに確かめ直す（つながったら案内を消す）
  const tm = setInterval(() => { if (!$("form") || $("form") !== a) return clearInterval(tm); if (formReach === false) check(); }, 4000);
}

/* ---------- 先生の修正QRを読む ---------- */
function showFixRead() {
  show(`<div class="bar"><button class="back" onclick="showHome()">← もどる</button><div class="t">先生のQRを読む</div></div>
    <div class="card"><div class="hint" style="font-size:16px;line-height:1.8">先生が出した「修正QR」を読みこむと、出席番号や名前だけが直ります。<b>練習の記録・ポイント・都市はそのまま</b>です。<br>
    下のボタンを押して「写真を撮る」で先生のQRを写すか、QRのスクリーンショットを選んでください。</div>
    <label class="btn gold" style="text-align:center">📷 QRを写す・選ぶ<input type="file" id="ff" accept="image/*" style="display:none"></label>
    <div class="msg hide" id="fm"></div></div>`);
  $("ff").onchange = async e => {
    const f = e.target.files[0]; if (!f) return; const m = $("fm"); m.className = "msg"; m.textContent = "読み取り中…";
    let r; try { r = await readQR(f, t => m.textContent = "読み取り中…（" + t + "）"); } catch (er) { r = {err: "img"}; }
    if (r.err) { m.className = "msg ng"; m.textContent = r.err === "img" ? "写真を読みこめませんでした。もう一度撮ってください" : "QRが見つかりませんでした。QRが大きく、まっすぐ写るように撮ってください"; e.target.value = ""; return; }
    const fx = TT.parseFix(r.data);
    if (!fx) { m.className = "msg ng"; m.textContent = "これは修正QRではありません（ほかのQRです）"; e.target.value = ""; return; }
    showFixConfirm(fx);
  };
}
function showFixConfirm(fx) {
  const c = TT.checkFix(fx);
  if (!c.ok) {
    show(`<div class="card center"><div class="h1">修正できませんでした</div><div class="msg ng">${esc(c.msg)}</div><button class="btn" id="fb">もどる</button></div>`);
    $("fb").onclick = () => { const s = TT.get(); s && s.entryYear ? showHome() : showTitle(); }; return;
  }
  const s = TT.get(); const before = TT.checkNumber(TT.curNum());
  show(`<div class="card center"><div class="h1">番号・名前を直します</div>
    <div class="list" style="text-align:left;margin:12px 0">
      <div class="it"><span style="width:70px" class="hint">番号</span><span>${esc(before.label || TT.curNum())}　→　<b>${esc(c.label)}</b></span></div>
      ${fx.name ? `<div class="it"><span style="width:70px" class="hint">名前</span><span>${esc(s.name || "（なし）")}　→　<b>${esc(fx.name)}</b></span></div>` : ""}</div>
    <div class="hint">練習の記録・ポイント・都市は、そのまま残ります。</div>
    <button class="btn green" id="fy">直す</button><button class="btn gray" id="fn">やめる</button></div>`);
  $("fn").onclick = () => showHome();
  $("fy").onclick = () => { const r = TT.applyFix(fx); SND.ok();
    show(`<div class="card center"><div class="h1">${r.ok ? "直しました" : "修正できませんでした"}</div><div class="msg ${r.ok ? "ok" : "ng"}">${r.ok ? esc(r.label) + (fx.name ? "　" + esc(fx.name) : "") : esc(r.msg)}</div><button class="btn" id="fb">トップへ</button></div>`);
    $("fb").onclick = () => showHome(); };
}

/* ---------- 卒業：お別れ ---------- */
function showFarewell() {
  const s = TT.get();
  // 最後はゴールの大阪国際空港（217都市目の絵）。ラベルは「ゴール」にする
  const goal = sceneHTML(217, "jump").replace(/<small>[^<]*<\/small>/, "<small>ゴール　日本</small>");
  show(`<div class="title"><div class="bgimg" style="background-image:url(img/cities/city217.webp)"></div>
    <div class="card center" style="max-width:640px">${goal}
    <div class="h1" style="margin-top:14px">3年間の旅、おつかれさまでした</div>
    <div class="hint">大阪国際空港に帰ってきました。${s.stamps.length + 1}都市を旅しました。<br>この端末の記録は、ここで消えます。</div>
    <button class="btn gold" id="bye">ありがとう</button></div></div>`);
  SND.fan();
  TT.clearAll();
  $("bye").onclick = () => showTitle("新しい旅を始めます");
}

window.addEventListener("load", boot);
// 開いたまま修正QRのアドレスが来たとき
window.addEventListener("hashchange", () => {
  if (!/[#&]fix=/.test(location.hash) || !DB.ready) return;
  const fx = TT.parseFix(location.hash); history.replaceState(null, "", location.href.split("#")[0]); showFixConfirm(fx);
});
