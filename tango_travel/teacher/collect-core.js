/* 先生の回収ページの、共通の中身（12/27 上村先生：新旧どちらの画面からも、同じ一覧に書きこむ）
   collect.html（新しい画面：動画・写真）と collect_old.html（前の画面：写真）が、どちらもこれを使う。
   しまう場所は、この端末の localStorage「tt_teacher_collect_v1」1つだけ。画面ごとに作るのは grid()（番号のマス）と say()（お知らせ）。 */
const $ = id => document.getElementById(id);
const esc = s => String(s == null ? "" : s).replace(/[&<>"]/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;"}[c]));
const KEY = "tt_teacher_collect_v1";
let DB = {}, saveNG = false;
function load() {
  DB = {}; try { const raw = localStorage.getItem(KEY); try { DB = JSON.parse(raw) || {}; } catch (e) { localStorage.setItem(KEY + "_yomenai", raw); } } catch (e) {}   // 読めない記録は、消さずに別の名前でとっておく
  DB.st = DB.st || {}; DB.parts = DB.parts || {}; DB.dup = DB.dup || {};   // dup：番号の重なり。解決するまで、ページを閉じても残す
  DB.peer = DB.peer || {}; DB.term = DB.term || {}; DB.set = DB.set || {};   // set：学年と組・最後の番号（開き直しても残す）   // peer：もう1人の先生が読めた番号と時刻。term：回収期間 {from, to}（yyyy-mm-dd）
}
load();
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(DB)); saveNG = false; } catch (e) { saveNG = true; } };

/* ---------- 冬休みミッションの成果QR（fuyu_eigo と同じ読み方） ---------- */
const FUYU_SALT = "kami-fuyu-2026";
function fnv16(s) { let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return h.toString(16); }
function parseFuyu(code) {
  try {
    const m = String(code).match(/(?:^|[#&]q=)(3\.[A-Za-z0-9_.-]+)/); if (!m) return null;
    const f = m[1].split("."); if (f.length !== 10 || f[0] !== "3") return null;
    const body = f.slice(0, 9).join(".");
    if (parseInt(fnv16(body + FUYU_SALT), 16).toString(36) !== f[9]) return {bad: true};
    const days = f[8].padEnd(120, "0"), d = [];
    for (let i = 0; i < 20; i++) {
      const g = days.substr(i * 6, 6), a = parseInt(g[0], 36);
      d.push({c: a & 1, l: parseInt(g[1], 36), k: (a >> 1) & 1, s: a >> 2, b: parseInt(g.substr(2, 2), 16), r: parseInt(g[4], 36), w: parseInt(g[5], 36)});
    }
    const pr = f[6] ? f[6].split("-").map(x => parseInt(x, 36)) : null, po = f[7] ? f[7].split("-").map(x => parseInt(x, 36)) : null;
    return {n: f[1], nm: TT.b64d(f[2]), t: parseInt(f[3], 36), course: +f[4], pre: pr, post: po, d};
  } catch (e) { return null; }
}
// 冬休みの65列：名前・番号・スタンプ数・力だめし前・後・20日×（リスニング点・スピーキング・つづり）
function fuyuCols(p) {
  const done = p.d.filter(x => x.k === 1 && x.s >= 1 && x.w > 0).length;
  const out = [p.nm, p.n, done, p.pre ? p.pre[0] : "", p.post ? p.post[0] : ""];
  p.d.forEach(x => out.push(x.k || x.l ? x.l : "", x.s ? (x.s >= 2 ? "クリア" : "飛ばした") : "", x.w ? "済" : ""));
  return out;
}

/* ---------- 単語トラベルの報告QR ---------- */
function parseTT(text) {
  const f = String(text).split("|"); if (f[0] !== "TT1" || f.length < 22) return null;
  const g = +f[1];
  const r = {g, serial: +f[2], nums: {1: f[3], 2: f[4], 3: f[5]}, rank: f[6], city: +f[7], mastered: +f[8], q: +f[9], ok: +f[10],
    L: +f[11], S: +f[12], W: +f[13], R: +f[14], G: +f[15], d30: +f[16], days: +f[17], points: +f[18], ms: f[19], prog: f[20], date: f[21],
    missions: {}, name: ""};
  (f[22] || "").split(",").filter(Boolean).forEach(x => { const i = x.indexOf("="); r.missions[x.slice(0, i)] = x.slice(i + 1); });
  try { if (f[23]) r.name = TT.b64d(f[23]); } catch (e) {}
  // 日ごとの記録：MMDD問題数.正解数.覚えた数（36進）。年は報告日から決める
  r.daily = {};
  (f[24] || "").split(",").filter(Boolean).forEach(x => {
    const m = x.match(/^(\d\d)(\d\d)([0-9a-z]+)\.([0-9a-z]+)\.([0-9a-z]+)$/); if (!m || !/^\d{8}$/.test(r.date)) return;
    let y = +r.date.slice(0, 4); if (+m[1] > +r.date.slice(4, 6)) y--;
    r.daily[y + "-" + m[1] + "-" + m[2]] = [parseInt(m[3], 36), parseInt(m[4], 36), parseInt(m[5], 36)];
  });
  r.num = r.nums[g];
  // 番号・学年・通し番号・日付・名前が、きちんと読めないものは使わない
  if (![1, 2, 3].includes(g) || !/^\d{4}$/.test(r.num || "") || !/^\d+$/.test(f[2]) || !/^\d{8}$/.test(r.date) || f.slice(7, 19).some(x => !/^-?\d+(\.\d+)?$/.test(x)) || (f[23] && !r.name)) return null;
  return r;
}
const RANK = {bronze: "ブロンズ", silver: "シルバー", gold: "ゴールド", platinum: "プラチナ", "-": ""};

/* ---------- 同じ人かどうか（しまう前に、必ずここを通す） ----------
   12/27 22:27 チャットさんの再検証を受けて、決まりをきびしくした。
   ・本人の名前は、単語トラベルの報告（本体）の名前だけ。本体がまだないときだけ、冬休みQRの名前。
   ・報告の中に入っている冬休みの名前や、相手の先生から来た別名は、本人のしょうこに使わない。
   ・先生がこの端末で「同じ人だった」と確かめた名前（alias）だけ、本人の別名にする。
   ・同じ番号の記録がもうあって、名前が本人の名前と合わない・名前がないときは「重なり」。先の記録には何も書かない。 */
const nk = x => String(x || "").normalize("NFKC").replace(/\s/g, "");
const has = s => !!s && !!(s.tt || Object.keys(s.ms || {}).length || Object.keys(s.daily || {}).length);
const NON = "名前なし";
const ids = s => (s.tt ? [s.tt.name] : [s.name, s.ms && s.ms.fuyu2026 && s.ms.fuyu2026.cols[0]]).concat(s.alias || []).filter(nk);
const isMe = (s, name) => ids(s).map(nk).includes(nk(name) || nk(NON));
function clash(num, name) {
  const s = DB.st[num]; if (!has(s)) return null;
  return isMe(s, name) ? null : {a: ids(s)[0] || NON, b: nk(name) ? String(name) : NON};
}
// 冬休みの記録が、この人（本体の名前 body）のものか。名前があれば名前で、なければ番号で確かめる
const msMine = (s, body, nm, n) => nk(nm) ? (!!nk(body) && nk(nm) === nk(body)) || (s.alias || []).map(nk).includes(nk(nm)) : n === s.num;
/* ---------- 名前のちがう冬休みの記録は、入れずにあずかる（先生が確かめるまで） ----------
   DB.hold[番号] = {nm: 冬休みの名前, body: 報告の名前, ms: あずかっている記録} */
const holds = () => DB.hold || (DB.hold = {});
function keep(num, nm, body, ms) { const h = holds()[num]; if (!h || msNewer(ms, h.ms)) holds()[num] = {nm, body, ms}; }
/* ---------- 番号の重なり（12/27 上村先生：重大案件。すぐに2人の名前を出し、番号を直して、2人とも読み直す） ----------
   DB.dup[番号] = {n: [名前…], first: 先に入っていた名前, wait: 読み直し待ちか, ok: {名前: 読めた番号}, old: 読み直しのために外した前の記録} */
function raise(num, a, b, pn) {   // pn：もう1人の先生が読んだ名前
  const d = DB.dup[num] || (DB.dup[num] = {n: [], ok: {}});
  if (pn) d.pn = [...new Set((d.pn || []).concat(pn))];
  if (d.wait) { d.wait = 0; d.ok = {}; }   // 直したはずなのに、また重なった
  d.first = a; [a, b].forEach(x => { if (!d.n.some(y => nk(y) === nk(x))) d.n.push(x); }); alarm(1);
}
// 読めた人が、読み直し待ちの人なら、しるしをつける。前の日ごとの記録も引きつぐ。全員読めたら終わり
function settle(num, names) {
  const mine = names.filter(nk).map(nk); if (!mine.length) mine.push(nk(NON));
  Object.entries(DB.dup).forEach(([k, d]) => {
    const w = d.wait && d.n.find(x => mine.includes(nk(x))); if (!w) return;
    const o = d.old, s = DB.st[num];
    if (o && s && nk(o.name || NON) === nk(w)) {
      s.daily = s.daily || {}; Object.entries(o.daily || {}).forEach(([x, v]) => { const q = s.daily[x]; if (!q || v[0] > q[0]) s.daily[x] = v; });
      Object.entries(o.ms || {}).forEach(([id, v]) => { if (!s.ms[id]) { s.ms[id] = v; if (id === "fuyu2026") v.cols[1] = num; } }); d.old = null;
    }
    d.ok[w] = num; if (d.n.every(x => d.ok[x])) { R.fixed.push(d.n.map(x => d.ok[x] + " " + x).join("、")); delete DB.dup[k]; delete R.dup[k]; }
  });
  alarm();
}
function alarm(ring) {
  const L = Object.entries(DB.dup).sort((a, b) => a[0].localeCompare(b[0])), HL = Object.entries(holds()).sort((a, b) => a[0].localeCompare(b[0]));
  $("alarm").innerHTML = L.map(([k, d]) => `<div class="alarm"><h2>🚨 重大：番号 ${esc(k)} に、${d.n.length}人います</h2><div><div class="nm">${d.n.map(x => `<div class="${d.ok[x] ? "done" : ""}">${esc(x)}<small>${d.wait ? d.ok[x] ? /^\d{4}$/.test(d.ok[x]) ? "✔ " + d.ok[x] + " で読めました" : "もう1人の先生の端末で、読み直してもらいます" : "読み直し待ち" : (d.pn || []).some(y => nk(y) === nk(x)) ? "もう1人の先生が、この番号で読んだ人" : nk(x) === nk(d.first) ? "この番号で、先に入っている" : "この番号で出したが、まだ入れていない"}</small></div>`).join("")}</div>
    ${d.wait ? `<ol start="4"><li><b>${d.n.length}人とも</b>「先生に報告」を開き直してもらい、下の「動画か写真」で読みます。全員読めると、この赤い枠は消えます。</li></ol>` : `<ol><li>${d.n.length}人を呼んで、名簿で正しい番号を確かめる</li><li>まちがっていた人の番号を直す<br><a class="btn" href="fix.html#w=${esc(k)}" target="_blank" rel="noopener">🔧 番号を直すQRを作る</a></li><li>直したら、下のボタンを押す<br><button class="btn gold" data-re="${esc(k)}">直したので、${d.n.length}人とも読み直す</button></li></ol>`}
    <button class="btn gray" style="font-size:14px;padding:10px 14px" data-same="${esc(k)}">同じ人だった（名前の書き方がちがうだけ）</button></div></div>`).join("") +
    HL.map(([k, h]) => `<div class="alarm" style="border-color:#e08a00"><h2 style="background:#e08a00">⚠ 番号 ${esc(k)}：冬休みの記録の名前が、ちがいます</h2><div><div class="nm"><div style="border-color:#e08a00">${esc(h.body || NON)}<small>単語トラベルの報告の名前（一覧に入っています）</small></div><div style="border-color:#e08a00">${esc(h.nm)}<small>冬休みの記録の名前（まだ入れていません）</small></div></div>
    <p>名簿で確かめてください。同じ人なら、冬休みの記録を入れます。</p><button class="btn gold" data-hs="${esc(k)}">同じ人です。冬休みの記録も入れる</button><button class="btn gray" data-hx="${esc(k)}">ちがう人です。入れない</button></div></div>`).join("");
  document.querySelectorAll("[data-hs]").forEach(b => b.onclick = () => {
    const k = b.dataset.hs, h = holds()[k], s = DB.st[k]; if (!h || !confirm((h.body || NON) + "さん と " + h.nm + "さんは、同じ人ですか？")) return;
    if (s) { s.alias = [...new Set((s.alias || []).concat([h.nm]))]; if (h.ms && msNewer(h.ms, s.ms.fuyu2026)) { h.ms.cols[1] = k; s.ms.fuyu2026 = h.ms; } }
    delete holds()[k]; delete R.ms[k]; save(); alarm(); draw(); grid();
  });
  document.querySelectorAll("[data-hx]").forEach(b => b.onclick = () => { const k = b.dataset.hx; if (!confirm(k + " の、名前のちがう冬休みの記録を、入れずに消しますか？")) return; delete holds()[k]; delete R.ms[k]; save(); alarm(); grid(); });
  document.querySelectorAll("[data-re]").forEach(b => b.onclick = () => {
    const k = b.dataset.re, d = DB.dup[k]; if (!confirm("番号は直しましたか？\n" + k + " の記録をいったん外して、" + d.n.join("さん、") + "さんを読み直します。")) return;
    d.old = DB.st[k] || d.old || null; delete DB.st[k]; d.wait = 1; d.ok = {}; delete R.who[k]; delete R.dup[k]; R.seen = new Set();
    // もう1人の先生が読んだ人は、相手の端末で読み直してもらう。前に受けとった名前は消す（相手の次の「読めた人」のQRで、また入る）
    (d.pn || []).forEach(x => { if (!d.old || !isMe(d.old, x)) d.ok[x] = "相手"; }); const p = pOf(k); if (p) { p.n = []; DB.peer[k] = p; } delete R.peer[k];
    if (d.n.every(x => d.ok[x])) delete DB.dup[k];
    save(); alarm(); draw(); grid();
  });
  document.querySelectorAll("[data-same]").forEach(b => b.onclick = () => {
    const k = b.dataset.same, d = DB.dup[k]; if (!confirm(d.n.join("さん と ") + "さんは、同じ人ですか？\nちがう人なら「キャンセル」を押してください。")) return;
    const o = DB.st[k] || (DB.st[k] = d.old || {num: k, name: "", tt: null, ms: {}, at: 0}); o.alias = (o.alias || []).concat(d.n); delete DB.dup[k]; delete R.dup[k]; R.seen = new Set(); save(); alarm(); draw(); grid();
    say("同じ人としてまとめました。いま止めたほうの記録を入れるには、もう一度読んでください。");
  });
  if (ring) { if (L.length + HL.length) $("alarm").scrollIntoView({block: "start"}); if (ac) [0, 250, 500].forEach(t => setTimeout(beep, t)); }
}

/* ---------- もう1人の先生が読めた人の名前も、照合に使う（12/27 22:51 チャットさんの指摘：相手のQRを先に読むと、重なりを見逃す） ----------
   DB.peer[番号] = {t: 受けとった時刻, n: [名前…]}（前の版は時刻の数字だけ。そのまま読める）。名前は、この端末の中だけに置く。成績には何も書かない。
   回収期間の中（期間を決めていないときは24時間以内）に受けとった名前だけを使う。どちらを先に読んでも、同じ結果になる。 */
const pOf = num => { const p = DB.peer[num]; return !p ? null : typeof p === "number" ? {t: p, n: []} : {t: +p.t || 0, n: Array.isArray(p.n) ? p.n.map(String) : []}; };
const pLive = num => { const p = pOf(num), lim = since(); return p && p.t >= (lim === Infinity ? Date.now() - 864e5 : lim) ? p : null; };
function peerCheck(num) {   // この番号の記録と、相手の先生が読んだ名前が合わない・名前がないときは、赤い枠
  const s = DB.st[num], p = pLive(num); if (!p || !p.n.length) return false;
  const mine = has(s), bad = mine ? p.n.find(x => !isMe(s, x)) : p.n.find(x => nk(x) !== nk(p.n[0]));
  if (bad === undefined) return false;
  raise(num, mine ? ids(s)[0] || NON : p.n[0], bad, p.n); R.dup[num] = 1; return true;
}

/* ---------- 1人分の記録をしまう（新しいものだけ残す） ---------- */
// どちらが新しい報告か（12/27 上村先生：日付で比べる。生徒は報告に関係なくQRを開くので、回数ではなく日付）。
// 報告日が新しいほうを残す。同じ日のときだけ、通し番号（その学年でQRを開いた回数）の大きいほう。学年が変わったら、新しい学年のほう。
const newer = (r, o) => !o || o.g !== r.g || String(r.date) > String(o.date) || (String(r.date) === String(o.date) && r.serial > o.serial);
// 記録を消して登録し直した子：日付は新しいのに、通し番号が小さくなっている
const redone = (r, o) => !!o && o.g === r.g && String(r.date) > String(o.date) && r.serial < o.serial;
// 冬休みの記録は、終えた日が多いほうを残す（消してやり直した子の、空に近い記録で上書きしない）。同じなら新しいほう
const msNewer = (v, q) => !q || ((v.sum || 0) !== (q.sum || 0) ? (v.sum || 0) > (q.sum || 0) : (v.t || 0) > (q.t || 0));
function stu(num) { return DB.st[num] || (DB.st[num] = {num, name: "", tt: null, ms: {}, at: 0}); }
function putTT(r) {
  const c = clash(r.num, r.name);   // 本体の名前だけで、本人かどうかを確かめる
  if (c) { raise(r.num, c.a, c.b); return {k: "dup", who: r.num, ...c}; }
  const s = stu(r.num); s.seen = Date.now();
  // 日ごとの記録は、読むたびに足していく（同じ日は大きいほう＝あとの記録を残す）
  s.daily = s.daily || {};
  Object.entries(r.daily || {}).forEach(([k, v]) => { const o = s.daily[k]; if (!o || v[0] >= o[0]) s.daily[k] = v; });
  // 中の冬休みの記録：名前が報告と同じ（番号を直した子は、中の番号が前のままでもよい）か、名前がなくて番号が同じときだけ入れる。
  // 番号が同じで名前がちがうときは、入れずにあずかって、先生に確かめてもらう
  const fu = r.missions.fuyu2026 ? parseFuyu(r.missions.fuyu2026) : null, good = fu && !fu.bad, own = good && msMine(s, r.name, fu.nm, fu.n), held = good && !own && fu.n === r.num && !!nk(fu.nm);
  if (held) keep(r.num, fu.nm, r.name, fuyuRec(fu, r.num));
  const out = {k: "same", who: r.num, name: r.name || s.name, kind: "単語トラベル", ms: r.missions.fuyu2026 && !own ? (!good ? "中身がおかしい" : held ? "名前が「" + fu.nm + "」で、報告の名前とちがう" : "番号が " + fu.n) : ""};
  if (held) alarm(1);
  if (!newer(r, s.tt)) { settle(r.num, [r.name]); peerCheck(r.num); return out; }
  if (redone(r, s.tt)) out.redo = 1;
  s.tt = r; if (r.name) s.name = r.name; s.at = Date.now();
  Object.entries(r.missions).forEach(([id, code]) => { if (id !== "fuyu2026" || own) putMission(id, code, s); });
  settle(r.num, [r.name]); peerCheck(r.num); out.k = "ok"; return out;
}
// 前の版でしまった記録に、報告の名前とちがう名前の冬休みが入っていたら、外してあずかる（先生が確かめるまで、Excelにも出さない）
function tidy() {
  Object.keys(DB.parts).forEach(k => { if (!/^\d{4}[a-z0-9]{14}$/.test(k)) delete DB.parts[k]; });   // 前にしまった、前の形の紙は使わない
  Object.values(DB.st).forEach(s => { const f = s.tt && s.ms && s.ms.fuyu2026, fn = f ? f.cols[0] : ""; if (f && nk(fn) && !msMine(s, s.tt.name, fn, s.num)) { keep(s.num, fn, s.tt.name, f); delete s.ms.fuyu2026; } }); }
const fuyuRec = (p, num) => { const cols = fuyuCols(p); cols[1] = num; return {t: p.t, cols, sum: p.d.filter(x => x.k === 1 && x.s >= 1 && x.w > 0).length}; };
function putMission(id, code, s) {
  if (id === "fuyu2026") {
    const p = parseFuyu(code); if (!p || p.bad) return "bad";
    if (p.nm && !s.name && !s.tt) s.name = p.nm;
    const v = fuyuRec(p, s.num); if (!msNewer(v, s.ms[id])) return "same";
    s.ms[id] = v; s.at = Date.now(); return "ok";
  }
  // ひな形で作ったミッション：. で区切った値を、そのまま65列に入れる
  s.ms[id] = {t: Date.now(), cols: String(code).split(".").slice(0, TT_LAYOUT.COLS)}; return "ok";
}
// 分かれたQRの中身全体から計算する14文字（js/app.js の repSum と同じ計算）
function sum(t) {
  let a = 0xdeadbeef, b = 0x41c6ce57;
  for (let i = 0; i < t.length; i++) { const c = t.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909); b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
  return [a, b].map(x => (x >>> 0).toString(36).padStart(7, "0")).join("");
}
// 分かれたQR（TTP|合い言葉|1/2|…）を集める。合い言葉は、番号4＋計算14文字の新しい形だけ
const OLDMULTI = "旧形式の複数枚QRです。この生徒は後で個別に回収してください。生徒の『先生に報告』を開き直して、新しいQRで回収してください。";
function join(id, i, n, body) {
  // 12/27 23:18 上村先生の確定指示：前の形の、分かれたQR（合い言葉が4文字）は、受けとった時点で断る。
  // 前の形は中身を確かめる文字がなく、ほかの子の紙と混ざっても見分けられないため。しまわない・つながない。1枚目なら、だれのものかだけ知らせる
  if (/^[a-z0-9]{4}$/.test(id)) { const f = i === 1 ? String(body).split("|") : [], who = f[0] === "TT1" && /^[123]$/.test(f[1]) && /^\d{4}$/.test(f[2 + +f[1]] || "") ? f[2 + +f[1]] : ""; return {k: "oldmulti", who, msg: OLDMULTI}; }
  const now = Date.now();
  if (!/^\d{4}[a-z0-9]{14}$/.test(id) || n < 2 || n > 60 || i < 1 || i > n || !body) return {k: "bad"};
  let P = DB.parts[id];
  if (P && now - (P.at || 0) > 864e5) P = null;   // 1日より前の残りとは、つながない
  if (!P) P = DB.parts[id] = {n, p: {}, at: now};
  if (P.x) return {k: "again"};
  // 同じ合い言葉なのに、枚数や中身がちがう。使わず、撮り直してもらう
  if (P.n !== n || (P.p[i] !== undefined && P.p[i] !== body)) { P.x = 1; P.p = {}; return {k: "again"}; }
  P.p[i] = body; const c = Object.keys(P.p).length;
  if (c < n) return {k: "part", who: id.slice(0, 4), rest: n - c};
  const L = P.p[1].length, all = Array.from({length: n}, (_, x) => P.p[x + 1]), text = all.join(""); delete DB.parts[id];
  if (all.some((x, y) => y < n - 1 ? x.length !== L : x.length > L)) return {k: "again"};
  const r = parseTT(text); if (!r || r.num !== id.slice(0, 4) || sum(text) !== id.slice(4)) return {k: "again"};   // 番号と、中身全体から計算した14文字が合うときだけ
  return {text};
}
/* ---------- 先生どうしのQR（12/27 上村先生：先生2台で1クラスを読むとき、読めた人をQRで伝え合う） ----------
   中身：TTC|1|学年と組|席の番号.名前(base64),…|計算14文字。成績は入れない。受けとった側は、マスに「相手」と出すだけで、一覧やExcelには入れない。
   同じ番号で、こちらの一覧とちがう名前の人がいたら、番号の重なりとして知らせる（2台に分かれていても、どちらを先に読んでも見つける。peerCheck）。 */
const peerList = cls => [...new Set(Object.keys(R.who).concat(Object.keys(DB.st)))].filter(x => x.slice(0, 2) === cls && done(x)).sort();
const termText = () => { const b = "TTS|1|" + DB.term.from + "|" + (DB.term.to || ""); return b + "|" + sum(b); };
function peerText(cls) {
  const b = "TTC|1|" + cls + "|" + peerList(cls).map(x => x.slice(2) + "." + (nameOf(x) ? TT.b64e(nameOf(x)) : "")).join(",");
  return b + "|" + sum(b);
}
function peer(data) {
  const m = data.match(/^(TTC\|1\|(\d\d)\|([0-9A-Za-z_.,-]*))\|([a-z0-9]{14})$/); if (!m || sum(m[1]) !== m[4]) return {k: "bad"};
  let n = 0;
  for (const e of m[3].split(",").filter(Boolean)) {
    const i = e.indexOf("."), num = m[2] + e.slice(0, i); let nm = ""; if (!/^\d{4}$/.test(num)) return {k: "bad"};
    try { nm = e.slice(i + 1) ? TT.b64d(e.slice(i + 1)) : ""; } catch (x) { return {k: "bad"}; }
    const o = pLive(num) || {t: 0, n: []}, x = nk(nm) ? nm : NON; if (!o.n.some(y => nk(y) === nk(x))) o.n.push(x);
    o.t = Date.now(); DB.peer[num] = o; R.peer[num] = nm; n++; peerCheck(num);
  }
  save(); return {k: "peer", n, cls: m[2]};
}
/* ---------- 回収したデータを、QRでもう1人の先生に送る（12/27 上村先生：何ページになってもよい。1人にまとめる） ----------
   中身：TTD|中身全体から計算した14文字|何枚目/全部|本体。本体は、生徒の記録（JSON）を小さくして文字にしたもの。
   受けとる側は、順番に関係なく集め、全部そろって計算が合ったときだけ入れる。1人ずつ、生徒のQRと同じ「同じ人かどうか」の確かめを通す。 */
const b64 = u => { let s = ""; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode.apply(null, u.subarray(i, i + 8192)); return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); };
const unb64 = t => Uint8Array.from(atob(t.replace(/-/g, "+").replace(/_/g, "/")), x => x.charCodeAt(0));
function xferParts(list, size) {
  const body = b64(pako.deflate(new TextEncoder().encode(JSON.stringify(list.filter(s => !isDemo(s.num)).map(s => ({num: s.num, name: s.name, tt: s.tt, ms: s.ms, daily: s.daily || {}, seen: s.seen || 0}))))));
  const id = sum(body), n = Math.ceil(body.length / size);
  return Array.from({length: n}, (_, i) => `TTD|${id}|${i + 1}/${n}|` + body.slice(i * size, (i + 1) * size));
}
function mergeIn(o) {   // もう1人の先生から来た1人分。新しいほうを残す決まりは、生徒のQRと同じ
  try {
    if (!o || !/^\d{4}$/.test(o.num)) return "bad";
    const tt = o.tt && typeof o.tt === "object" && [1, 2, 3].includes(o.tt.g) && Number.isFinite(o.tt.serial) && o.tt.nums && o.tt.missions && /^\d{8}$/.test(o.tt.date) ? o.tt : null, ms = o.ms && typeof o.ms === "object" ? o.ms : {};
    if (tt) { ["city", "mastered", "q", "ok", "L", "S", "W", "R", "G", "d30", "days", "points"].forEach(k => tt[k] = +tt[k] || 0); tt.name = String(tt.name || ""); tt.rank = String(tt.rank); tt.prog = String(tt.prog || ""); tt.num = o.num; }
    for (const v of Object.values(ms)) { if (!v || !Array.isArray(v.cols)) return "bad"; v.cols = v.cols.map(x => typeof x === "number" ? x : String(x)); v.t = +v.t || 0; if ("sum" in v) v.sum = +v.sum || 0; }
    const dl = o.daily && typeof o.daily === "object" ? o.daily : {}, fz = ms.fuyu2026, fn = fz ? String(fz.cols[0] || "") : "";
    if (!tt && !Object.keys(ms).length && !Object.keys(dl).length) return "bad";
    // 本人の名前は、本体の名前だけ（本体がなければ冬休みの名前）。相手の先生の別名は使わない
    const me = tt ? tt.name : String(o.name || fn || ""), c = clash(o.num, me); if (c) { raise(o.num, c.a, c.b); R.dup[o.num] = 1; return "dup"; }
    const s = stu(o.num); s.daily = s.daily || {};
    Object.entries(dl).forEach(([k, v]) => { if (!/^\d{4}-\d\d-\d\d$/.test(k) || !Array.isArray(v)) return; v = v.slice(0, 3).map(x => +x || 0); const q = s.daily[k]; if (!q || v[0] >= q[0]) s.daily[k] = v; });
    if (tt && newer(tt, s.tt)) { if (redone(tt, s.tt)) R.redo[o.num] = 1; s.tt = tt; if (tt.name) s.name = tt.name; }
    Object.entries(ms).forEach(([id, v]) => {
      if (id === "fuyu2026" && s.tt && nk(fn) && !msMine(s, s.tt.name, fn, o.num)) { keep(o.num, fn, s.tt.name, v); R.ms[o.num] = "名前が「" + fn + "」で、報告の名前とちがう"; return; }   // 名前のちがう冬休みは、あずかる
      if (msNewer(v, s.ms[id])) { s.ms[id] = v; if (id === "fuyu2026") v.cols[1] = o.num; }
    });
    if (!s.name && me) s.name = me;
    s.seen = Math.max(s.seen || 0, +o.seen || 0); s.at = Date.now();
    R.who[o.num] = R.who[o.num] || {name: s.name}; settle(o.num, [me]); return peerCheck(o.num) ? "dup" : "ok";
  } catch (e) { return "bad"; }
}
function xfer(data) {
  const m = data.match(/^TTD\|([a-z0-9]{14})\|(\d{1,3})\/(\d{1,3})\|([A-Za-z0-9_-]+)$/); if (!m) return {k: "bad"};
  const id = m[1], i = +m[2], n = +m[3]; if (n < 1 || n > 600 || i < 1 || i > n) return {k: "bad"};
  if (R.xdone[id]) return {k: "xsame"};
  const P = R.xfer[id] || (R.xfer[id] = {n, p: {}});
  if (P.n !== n || (P.p[i] !== undefined && P.p[i] !== m[4])) { delete R.xfer[id]; return {k: "again"}; }
  P.p[i] = m[4]; const c = Object.keys(P.p).length; if (c < n) return {k: "xpart", rest: n - c, n};
  const body = Array.from({length: n}, (_, x) => P.p[x + 1]).join(""); delete R.xfer[id];
  if (sum(body) !== id) return {k: "again"};
  let list; try { list = JSON.parse(pako.inflate(unb64(body), {to: "string"})); } catch (e) { return {k: "bad"}; }
  if (!Array.isArray(list) || list.length > 2000) return {k: "bad"};
  let ok = 0, dup = 0, bad = 0; list.forEach(o => { const r = mergeIn(o); r === "dup" ? dup++ : r === "bad" ? bad++ : ok++; });
  R.xdone[id] = 1; save(); return {k: "xfer", ok, dup, bad, msg: `データを受けとりました：${ok}人` + (dup ? `（番号の重なりで止めた人 ${dup}人。赤い枠を見てください）` : "") + (bad ? `（中身がおかしくて入れなかった人 ${bad}人）` : "")};
}
function take(data) {
  data = String(data);
  if (/^TTD\|/.test(data)) return xfer(data);
  if (/^TTC\|/.test(data)) return peer(data);
  // 回収期間を合わせるQR（TTS|1|始まり|終わり|計算14文字）。学年と組は入れない（先生がそれぞれ自分で入れる）
  if (/^TTS\|/.test(data)) { const m = data.match(/^(TTS\|1\|(\d{4}-\d\d-\d\d)\|(\d{4}-\d\d-\d\d)?)\|([a-z0-9]{14})$/); return m && sum(m[1]) === m[4] && (!m[3] || m[3] >= m[2]) ? {k: "term", from: m[2], to: m[3] || ""} : {k: "bad"}; }
  if (/^TTP\|/.test(data)) { const m = data.match(/^TTP\|([a-z0-9]+)\|(\d{1,2})\/(\d{1,2})\|([\s\S]*)$/); if (!m) return {k: "bad"}; const j = join(m[1], +m[2], +m[3], m[4]); if (!j.text) return j; data = j.text; }
  if (/^TT1\|/.test(data)) { const r = parseTT(data); return r ? putTT(r) : {k: "bad"}; }
  const p = parseFuyu(data);
  if (p && !p.bad) {
    if (!/^\d{4}$/.test(p.n)) return {k: "bad"};
    const c = clash(p.n, p.nm); if (c) { raise(p.n, c.a, c.b); return {k: "dup", who: p.n, ...c}; }
    const k = putMission("fuyu2026", data.replace(/^[\s\S]*[#&]q=/, ""), stu(p.n)); DB.st[p.n].seen = Date.now(); settle(p.n, [p.nm]); peerCheck(p.n); return {k, who: p.n, name: p.nm, kind: "冬休み"};
  }
  if (p && p.bad) return {k: "bad"};
  if (/[#&]fix=/.test(data)) return {k: "fix"};
  return {k: "other"};
}

/* ---------- 1枚の写真から、QRをいくつでも読む ---------- */
async function readAll(file, prog) {
  let img; try { img = await loadImage(file); } catch (e) { return {err: "img", list: []}; }
  const iw = img.naturalWidth || img.width, ih = img.naturalHeight || img.height;
  const found = new Set();
  const cv = document.createElement("canvas"), cx = cv.getContext("2d", {willReadFrequently: true});
  const scan = (sx, sy, sw, sh, size) => {
    const sc = Math.min(2.5, size / Math.max(sw, sh));
    cv.width = Math.max(1, Math.round(sw * sc)); cv.height = Math.max(1, Math.round(sh * sc));
    cx.fillStyle = "#fff"; cx.fillRect(0, 0, cv.width, cv.height); cx.imageSmoothingQuality = "high";
    cx.drawImage(img, sx, sy, sw, sh, 0, 0, cv.width, cv.height);
    // 見つけたQRは白でぬりつぶして、同じ写真をもう一度探す
    for (let t = 0; t < 8; t++) {
      let hit = null;
      for (const mode of [0, 1]) {
        let id = cx.getImageData(0, 0, cv.width, cv.height); if (mode) id = enhance(id);
        const r = jsQR(id.data, id.width, id.height, {inversionAttempts: mode ? "attemptBoth" : "dontInvert"});
        if (r && r.data) { hit = r; break; }
      }
      if (!hit) break;
      found.add(hit.data);
      const L = hit.location, xs = [L.topLeftCorner.x, L.topRightCorner.x, L.bottomLeftCorner.x, L.bottomRightCorner.x], ys = [L.topLeftCorner.y, L.topRightCorner.y, L.bottomLeftCorner.y, L.bottomRightCorner.y];
      const pad = (Math.max(...xs) - Math.min(...xs)) * .12;
      cx.fillStyle = "#fff"; cx.fillRect(Math.min(...xs) - pad, Math.min(...ys) - pad, Math.max(...xs) - Math.min(...xs) + pad * 2, Math.max(...ys) - Math.min(...ys) + pad * 2);
    }
  };
  const grids = [[1, 1], [2, 1], [1, 2], [2, 2], [3, 2], [2, 3], [3, 3]];
  let n = 0; const total = grids.reduce((a, g) => a + g[0] * g[1], 0) * 2;
  for (const [gx, gy] of grids) {
    for (let a = 0; a < gx; a++) for (let b = 0; b < gy; b++) {
      const ow = .18; // となりの区切りと少し重ねる
      const sw = iw / gx * (1 + ow), sh = ih / gy * (1 + ow);
      const sx = Math.max(0, Math.min(iw - sw, iw / gx * a - iw / gx * ow / 2)), sy = Math.max(0, Math.min(ih - sh, ih / gy * b - ih / gy * ow / 2));
      for (const size of [900, 1400]) { scan(sx, sy, Math.min(sw, iw), Math.min(sh, ih), size); n++; if (n % 4 === 0) { prog(Math.round(n * 100 / total) + "%"); await new Promise(r => setTimeout(r, 0)); } }
    }
  }
  if (img.close) img.close();
  return {list: [...found]};
}

/* ---------- 回収期間（12/27 上村先生：例 1月8日〜1月15日。休んだ子が「まだ」のままわかるように） ----------
   期間を決めると、始まりの日からあとに読めた人は、ページを閉じても次の日も「読めた」。期間がないときは、今回開いている間に読めた人だけ。 */
const since = () => /^\d{4}-\d\d-\d\d$/.test(DB.term.from || "") ? new Date(DB.term.from + "T00:00:00").getTime() : Infinity;
const done = x => !!R.who[x] || (has(DB.st[x]) && (DB.st[x].seen || 0) >= since());
const byPeer = x => x in R.peer || ((pOf(x) || {}).t || 0) >= since();
const nameOf = x => (R.who[x] && R.who[x].name) || (DB.st[x] && DB.st[x].name) || "";

/* ---------- 今回読んだもの ---------- */
const fresh = () => ({who: {}, half: {}, dup: {}, ms: {}, oldm: {}, old: 0, peer: {}, xfer: {}, xdone: {}, xp: null, redo: {}, fixed: [], res: {}, seen: new Set(), bad: 0, again: 0, other: 0});
let R = fresh(), busy = false;   // 今回読めた人。一覧（DB）とは別で、保存しない
let ac; const wake = () => { try { ac = ac || new (window.AudioContext || webkitAudioContext)(); ac.resume(); } catch (e) {} };
function beep() { try { const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime; o.frequency.value = 1320; g.gain.setValueAtTime(.15, t); g.gain.exponentialRampToValueAtTime(.001, t + .12); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + .13); } catch (e) {} }
function got(text) {   // 読めた文字を1つ入れる。同じ文字は1回だけ
  if (/^TTD\|/.test(text)) {   // 先生どうしのデータ。何回写っても、足りない紙だけを集める
    const x = take(text);
    if (x.k === "xpart") { if (!R.xp || R.xp.rest !== x.rest) { R.xp = {rest: x.rest, n: x.n}; grid(); } }
    else if (x.k === "xfer") { R.xp = null; R.note = x.msg; beep(); alarm(); draw(); grid(); }
    else if (x.k === "again") { R.xp = null; R.again++; grid(); }
    else if (x.k === "bad" && !R.seen.has(text)) { R.seen.add(text); R.bad++; grid(); }
    return x;
  }
  if (R.seen.has(text)) return R.res[text]; R.seen.add(text);
  const x = R.res[text] = take(text);
  if (x.k === "oldmulti") { R.old++; if (x.who) R.oldm[x.who] = 1; }
  else if (x.k === "part") { if (x.who) R.half[x.who] = x.rest; }
  else if (x.k === "ok" || x.k === "same") { if (!R.who[x.who]) beep(); R.who[x.who] = R.who[x.who] || {name: x.name}; delete R.half[x.who]; if (x.ms) R.ms[x.who] = x.ms; if (x.redo) R.redo[x.who] = 1; }
  else if (x.k === "dup") { R.dup[x.who] = 1; delete R.half[x.who]; save(); draw(); }
  else if (x.k === "peer") { beep(); draw(); }
  else if (x.k === "term") {
    const md = d => +d.slice(5, 7) + "月" + +d.slice(8) + "日", t = md(x.from) + "から" + (x.to ? md(x.to) + "まで" : "");
    if (DB.term.from === x.from && (DB.term.to || "") === x.to) { x.msg = "回収期間は、もう同じです（" + t + "）"; if (R.note) { R.seen.delete(text); grid(); return x; } }
    else if (confirm("もう1人の先生の回収期間に合わせますか？\n" + t)) { DB.term = {from: x.from, to: x.to}; save(); x.msg = "回収期間を合わせました（" + t + "）"; } else x.msg = "回収期間は変えていません";
    R.note = x.msg; R.seen.delete(text);
  }
  else if (x.k === "bad") R.bad++; else if (x.k === "again") R.again++; else R.other++;
  grid(); return x;
}

/* ---------- 一覧 ---------- */
/* 試し用の番号（単語トラベルの 1851・1852・1853。作りものの記録。12/28）
   カメラの試しには使えるが、一覧に「試し用」と出し、Excelにも、ほかの先生へ送るデータにも入れない。 */
const DEMO_NUMS = ["1851", "1852", "1853"], isDemo = n => DEMO_NUMS.indexOf(String(n)) >= 0;
function rows() {
  const c = $("cls").value;
  return Object.values(DB.st).filter(s => !c || s.num.slice(0, 2) === c).sort((a, b) => a.num.localeCompare(b.num));
}
function draw() {
  const all = Object.values(DB.st); const sel = $("cls").value;
  const cl = [...new Set(all.map(s => s.num.slice(0, 2)))].sort();
  $("cls").innerHTML = `<option value="">全員</option>` + cl.map(c => `<option value="${c}" ${c === sel ? "selected" : ""}>${c[0]}年${c[1]}組</option>`).join("");
  const rs = rows(); $("cnt").textContent = rs.length + "人";
  $("tb").innerHTML = `<tr><th>番号</th><th>名前</th><th>カード</th><th>都市</th><th>覚えた単語</th><th>正解数</th><th>冬休み 終えた日</th><th>力だめし 前→後</th><th>報告日</th><th></th></tr>` +
    rs.map(s => { const t = s.tt, f = s.ms.fuyu2026;
      return `<tr${DB.dup[s.num] ? ' class="warn"' : ""}><td>${esc(s.num)}${DB.dup[s.num] ? " ⚠確認中" : ""}${isDemo(s.num) ? ' <b style="color:#b3261e">🧪試し用</b>' : ""}</td><td>${esc(s.name)}</td><td>${t ? RANK[t.rank] || "" : ""}</td><td>${t ? esc(t.city) : ""}</td><td>${t ? esc(t.mastered) : ""}</td><td>${t ? esc(t.ok) : ""}</td>
        <td>${f ? esc(f.sum) + " / 20" : ""}</td><td>${f ? esc(f.cols[3] === "" ? "－" : f.cols[3]) + " → " + esc(f.cols[4] === "" ? "－" : f.cols[4]) : ""}</td>
        <td>${t ? esc(t.date.replace(/(\d{4})(\d\d)(\d\d)/, "$2/$3")) : ""}</td><td><button class="x" data-del="${esc(s.num)}">✖</button></td></tr>`; }).join("");
  document.querySelectorAll("[data-del]").forEach(b => b.onclick = () => { if (confirm(b.dataset.del + " の記録を消しますか？")) { const n = b.dataset.del; delete DB.st[n]; delete R.who[n]; delete R.dup[n]; delete DB.dup[n]; delete holds()[n]; delete R.ms[n]; R.seen = new Set(); save(); alarm(); draw(); grid(); } });
}
$("cls").onchange = draw;
$("clr").onclick = () => { if (confirm("この端末に読みとった記録を、ぜんぶ消しますか？（生徒のiPadの記録は消えません）")) { DB = {st: {}, parts: {}, dup: {}, hold: {}, peer: {}, term: DB.term, set: DB.set}; R = fresh(); save(); alarm(); draw(); grid(); } };

/* ---------- Excel（607列） ---------- */
function blockOf(id) {
  const m = (window.TT_MISSIONS || []).find(x => x.id === id); if (!m) return null;
  return TT_LAYOUT.missions.findIndex(b => b.grade === (m.grades || [])[0] && b.season === m.season);
}
$("xl").onclick = () => {
  // 番号の重なりが解決していない番号は、だれの成績かわからないので、Excelに入れない（12/27 22:27 チャットさんの指摘）
  const dd = Object.keys(DB.dup).filter(k => DB.st[k]).sort(), L = TT_LAYOUT, rs = rows().filter(s => !DB.dup[s.num] && !isDemo(s.num)), dm = rows().filter(s => isDemo(s.num)).map(s => s.num);
  if (dm.length) alert("試し用の番号（" + dm.join("、") + "）は、作りものの記録なので、Excelに入れていません。");
  if (dd.length) alert("番号の重なりが、まだ解決していません（" + dd.join("、") + "）。\nこの番号の成績は、Excelに入れていません。解決してから、もう一度保存してください。");
  const h1 = L.base.map((x, i) => i ? "" : "単語トラベル"), h2 = L.base.slice();
  L.missions.forEach(b => b.cols.forEach((c, i) => { h1.push(i ? "" : b.title); h2.push(c); }));
  const data = [h1, h2];
  rs.forEach(s => {
    const t = s.tt || {};
    const row = [s.num, s.name, t.g || "", t.serial || "", t.nums ? t.nums[1] : "", t.nums ? t.nums[2] : "", t.nums ? t.nums[3] : "", RANK[t.rank] || "", t.city || "",
      t.mastered ?? "", t.q ?? "", t.ok ?? "", t.L ?? "", t.S ?? "", t.W ?? "", t.R ?? "", t.G ?? "", t.d30 ?? "", t.days ?? "", t.points ?? "", t.prog || "",
      t.date ? t.date.replace(/(\d{4})(\d\d)(\d\d)/, "$1/$2/$3") : ""];
    const blocks = L.missions.map(() => Array(L.COLS).fill(""));
    Object.entries(s.ms).forEach(([id, v]) => { const k = blockOf(id); if (k >= 0) v.cols.forEach((x, i) => blocks[k][i] = x); });
    blocks.forEach(b => row.push(...b));
    data.push(row);
  });
  const ws = XLSX.utils.aoa_to_sheet(data);
  ws["!freeze"] = {xSplit: 2, ySplit: 2};
  const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, ws, "回収");
  // 2枚目：日ごとの記録（1行＝1人の1日）
  const dl = [["出席番号", "名前", "日付", "解いた数", "正解した数", "新しく覚えた単語"]];
  rs.forEach(s => Object.keys(s.daily || {}).sort().forEach(k => { const v = s.daily[k]; dl.push([s.num, s.name, k.replace(/-/g, "/"), v[0], v[1], v[2]]); }));
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(dl), "日ごとの記録");
  const d = new Date(), y = d.getFullYear() + String(d.getMonth() + 1).padStart(2, "0") + String(d.getDate()).padStart(2, "0");
  XLSX.writeFile(wb, `単語トラベル回収_${$("cls").value || "全員"}_${y}.xlsx`);
};

/* ---------- 新旧2つの画面を行き来しても、いつも同じ一覧にする ---------- */
const redo = () => { if (!busy) { load(); tidy(); alarm(); draw(); grid(); } };
addEventListener("storage", e => { if (e.key === KEY || e.key === null) redo(); });   // もう1つの画面で書きこまれたとき
addEventListener("pageshow", e => { if (e.persisted) redo(); });                      // 「戻る」で帰ってきたとき
// 読みとりは、同時に1つの画面だけ（両方で同時に書いて、片方が消えるのを防ぐ）
async function reading(f) {
  if (busy) return; busy = true;
  const go = async lock => { if (!lock) { say("もう1つの画面で読みとり中です。終わってから、もう一度選んでください。"); return; } load(); tidy(); await f(); };
  try { await (navigator.locks ? navigator.locks.request(KEY, {ifAvailable: true}, go) : go(1)); } finally { busy = false; }
}

tidy();
/* ---------- 暗証番号（12/27 上村先生）。単語トラベルの入口で通っていれば聞かない。アドレスを直接開いたときは、ここで聞く ---------- */
(function gate() {
  try { if (sessionStorage.getItem("tt_col_ok") === "1") return; } catch (e) {}
  const w = document.querySelector(".wrap"), d = document.createElement("div"); w.style.display = "none"; d.className = "wrap";
  d.innerHTML = `<div class="card" style="max-width:420px;margin:40px auto;text-align:center"><h1>📥 QRを読みとる（先生用）</h1><label for="pw" class="hint" style="display:block">暗証番号</label>
    <input id="pw" type="password" inputmode="numeric" maxlength="6" autocomplete="off" style="width:100%;box-sizing:border-box;font-size:30px;letter-spacing:.3em;text-align:center;padding:10px;border-radius:12px;border:3px solid #cfdcea;margin:8px 0">
    <div class="msg ng" id="pwm" role="alert" style="display:none">暗証番号がちがいます</div><button class="btn" id="pwo">ひらく</button><div class="nav" style="justify-content:center"><a href="../index.html">← 単語トラベル</a></div></div>`;
  document.body.prepend(d);
  const p = $("pw"), go = () => { if (sum("col" + p.value.trim()) === "1agxirk12r1aun") { try { sessionStorage.setItem("tt_col_ok", "1"); } catch (e) {} d.remove(); w.style.display = ""; return; } $("pwm").style.display = ""; p.value = ""; p.focus(); };
  $("pwo").onclick = go; p.onkeydown = e => { if (e.key === "Enter") go(); }; p.focus();
})();
