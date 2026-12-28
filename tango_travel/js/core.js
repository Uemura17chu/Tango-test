/* =========================================================
   単語トラベル 共通部分（本体とミッションで共有）
   保存先：この端末の localStorage（キー TT_KEY）
   ========================================================= */
(function () {
  const C = window.TT_CONFIG || {};
  const TT_KEY = "tangoTravel_v1";

  /* ---------- 日付 ---------- */
  const pad = n => String(n).padStart(2, "0");
  const ymd = d => d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
  const today = () => ymd(new Date());
  const parseYmd = s => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); };
  const jpDate = s => { const d = parseYmd(s); return d.getFullYear() + "年" + (d.getMonth() + 1) + "月" + d.getDate() + "日"; };

  // 学年が切りかわる日（config の GRADE_START。ふつうは始業式の日）
  const GS = (C.GRADE_START || "04-08").split("-").map(Number);
  function gradeStart(entryYear, g) { return new Date(entryYear + g - 1, GS[0] - 1, GS[1]); }
  function gradeOf(entryYear, date) {
    const d = date || new Date();
    if (d < gradeStart(entryYear, 2)) return 1;
    if (d < gradeStart(entryYear, 3)) return 2;
    return 3;
  }
  // その日に g 年生である人の入学年度
  function entryYearFor(g, date) {
    const d = date || new Date();
    const base = d >= new Date(d.getFullYear(), GS[0] - 1, GS[1]) ? d.getFullYear() : d.getFullYear() - 1;
    return base - (g - 1);
  }
  function gradYear(entryYear) { return entryYear + 3; }
  function wipeDate(entryYear) {
    const y = String(gradYear(entryYear)); const W = C.WIPE_DATES || {};
    if (W[y] && W[y].slice(0, 4) === y) return parseYmd(W[y]);
    return new Date(gradYear(entryYear), 1, 28);
  }

  /* ---------- 出席番号 ---------- */
  // 4けた：学年・組・番号2けた（例 1415 = 1年4組15番）
  function checkNumber(s, needGrade) {
    s = String(s || "").replace(/[０-９]/g, c => String.fromCharCode(c.charCodeAt(0) - 65248)).trim();
    if (!/^\d{4}$/.test(s)) return {ok: false, msg: "4けたの数字で入れてください（例：1801 → 1年8組1番）"};
    const g = +s[0], k = +s[1], n = +s.slice(2);
    if (g < 1 || g > 3) return {ok: false, msg: "最初の数字は学年（1〜3）です"};
    if (k < 1) return {ok: false, msg: "2けため（組）が0になっています"};
    if (n < 1 || n > 99) return {ok: false, msg: "番号（下2けた）は01〜99です"};
    if (needGrade && g !== needGrade) return {ok: false, msg: `今は${needGrade}年生の番号（${needGrade}から始まる番号）を入れてください`};
    return {ok: true, num: s, g, k, n, label: `${g}年${k}組${n}番`};
  }

  /* ---------- 保存 ---------- */
  function blank() {
    return {
      v: 1, created: today(), entryYear: 0, nums: {}, avatar: null,
      words: {}, stat: {}, days: {}, points: 0, pend: 0, book: [],
      city: 1, step: 0, stamps: [], rank: "", rankSince: "", serial: {},
      missions: {}, sound: false, lastSet: null, fixUsed: [], wiped: "", hi: {}
    };
  }
  let S = null;
  function load() {
    try { const x = JSON.parse(localStorage.getItem(TT_KEY)); if (x && x.v === 1) return x; } catch (e) {}
    return null;
  }
  function save() { try { localStorage.setItem(TT_KEY, JSON.stringify(S)); return true; } catch (e) { return false; } }
  function get() { if (!S) S = load(); return S; }
  function reset() { S = blank(); save(); return S; }
  function clearAll() { try { localStorage.removeItem(TT_KEY); } catch (e) {} S = null; }
  try { navigator.storage && navigator.storage.persist && navigator.storage.persist(); } catch (e) {}

  /* ---------- 学年と番号 ---------- */
  function grade() { const s = get(); return s && s.entryYear ? gradeOf(s.entryYear) : 0; }
  function name() { const s = get(); return (s && s.name) || ""; }
  function curNum() { const s = get(); const g = grade(); return s && s.nums[g] ? s.nums[g] : ""; }
  function needNumber() { const s = get(); if (!s || !s.entryYear) return 1; const g = grade(); return s.nums[g] ? 0 : g; }
  /* 試し用の番号（先生がQRの読みとりを試すための、作りものの記録。12/28）
     この3つの番号の記録は、ふつうの番号に移せないようにする（修正QR・進級の番号入れ・引っ越しのどれでも）。 */
  const DEMO_NUMS = ["1851", "1852", "1853"];
  const isDemoNum = n => DEMO_NUMS.indexOf(String(n)) >= 0;
  function isDemo() { const s = get(); return !!s && (!!s.demo || [1, 2, 3].some(g => isDemoNum((s.nums || {})[g]))); }
  function register(num) {
    const r = checkNumber(num); if (!r.ok) return r;
    S = blank(); S.entryYear = entryYearFor(r.g); S.nums[r.g] = r.num; S.created = today();
    addPoints(C.WELCOME_POINTS || 0, "ようこそボーナス");
    save(); return r;
  }
  function setGradeNumber(num) {
    const g = grade(); const r = checkNumber(num, g); if (!r.ok) return r;
    if (isDemo() || isDemoNum(r.num)) return {ok: false, msg: "試し用の番号（1851〜1853）の記録は、作りものです。ほかの番号には移せません"};
    S.nums[g] = r.num; save(); return r;
  }

  /* ---------- ポイント通帳 ---------- */
  function rate() { const r = rankInfo(); return r ? r.rate : 1; }
  function addPoints(n, why) {
    const s = get(); if (!s || !n) return 0;
    s.points += n;
    s.book.unshift({d: today(), t: why, n, b: s.points});
    if (s.book.length > 300) s.book.length = 300;
    save(); return n;
  }
  // 正解1問ごと：カードの倍率をかけて、端数はためておく
  function earn(base, why) {
    const s = get(); s.pend = (s.pend || 0) + base * rate();
    const n = Math.floor(s.pend + 1e-9); s.pend -= n;
    if (n > 0) {
      const top = s.book[0];
      if (top && top.d === today() && top.t === why) { s.points += n; top.n += n; top.b = s.points; save(); }
      else addPoints(n, why);
    } else save();
    return n;
  }
  // 先生の確認用の番号（config.js の TEST_NUM）で登録した端末は、コインを減らさずに使える
  // TEST_NUM（1つ）に加えて TEST_NUMS（いくつでも）の番号も先生の確認用にする
  function isTester() {
    const list = [].concat(C.TEST_NUM || [], C.TEST_NUMS || []).map(String).filter(Boolean);
    const n = curNum(); return !!n && list.indexOf(n) >= 0;
  }
  function spend(n, why) {
    if (isTester()) return true;
    const s = get(); if (s.points < n) return false;
    s.points -= n; s.book.unshift({d: today(), t: why, n: -n, b: s.points}); save(); return true;
  }

  /* ---------- ボーナス（学習ポイントに足す。QRには新しい項目を入れない） ---------- */
  // 日本時間の今日（端末の時計を使い、時差だけ日本に合わせる）
  function jstToday() { const d = new Date(Date.now() + 9 * 3600e3); return d.getUTCFullYear() + "-" + pad(d.getUTCMonth() + 1) + "-" + pad(d.getUTCDate()); }
  function bonusBox() { const s = get(); return s.bonus || (s.bonus = {pc: {}, ev: {}, q: []}); }
  // 決まった日のプレゼント。その年に1回だけ
  function dayBonus(dateOverride) {
    const s = get(); if (!s || !s.entryYear) return [];
    const t = dateOverride || jstToday(); const md = t.slice(5); const b = bonusBox(); const got = [];
    (C.BONUS_DAYS || []).forEach(e => {
      if (!e.pts || md > e.to) return;
      if (md < e.from && !(e.teacherFrom && md >= e.teacherFrom && isTester())) return;  // 先生の確認用番号だけ、少し前から開ける
      if (e.grades && e.grades.indexOf(grade()) < 0) return;
      const key = e.id + t.slice(0, 4); if (b.ev[key]) return;
      b.ev[key] = t; b.q.push(e.manga ? {h: e.text, n: e.pts, m: e.manga} : {h: e.text, n: e.pts}); if (e.manga) b.ms = {h: e.text, n: e.pts, m: e.manga};
      addPoints(e.pts, e.text.replace(/！$/, "")); got.push(e);
    });
    return got;
  }
  // Programの単語が初めて全部「覚えた」になったとき。1人・1Programにつき1回
  function programDone(key, title) {
    const n = C.BONUS_PROGRAM || 0; if (!n) return 0;
    const b = bonusBox(); if (b.pc[key]) return 0;
    b.pc[key] = today(); b.q.push({h: title + " コンプリート！", n});
    return addPoints(n, title + " コンプリート");
  }
  // 書く練習（キーボードで書く問題）の結果。まちがいを数え、規定回数以上まちがえた単語が初めて書けたら1回だけ
  function typeResult(word, ok) {
    const s = get(); const w = s && s.words[word.id]; if (!w || w.tb) return 0;
    if (!ok) { w.tw = (w.tw || 0) + 1; save(); return 0; }
    if ((w.tw || 0) < (C.BONUS_RECOVER_MISS || 5) || !C.BONUS_RECOVER) return 0;
    w.tb = today();
    return addPoints(C.BONUS_RECOVER, "前にまちがえた単語が書けた");
  }
  function mangaSeen() { const s = get(); if (s && s.bonus && s.bonus.ms) { delete s.bonus.ms; save(); } }
  function takeBonusQueue() { const s = get(); if (s && s.bonus && s.bonus.ms && !s.bonus.q.some(x => x.m)) s.bonus.q.push(s.bonus.ms); if (!s || !s.bonus || !s.bonus.q.length) return []; const q = s.bonus.q.splice(0); save(); return q; }

  /* ---------- 旅した日・会員カード ---------- */
  function activeDays30() {
    const s = get(); const now = new Date(); let n = 0;
    for (let i = 0; i < 30; i++) { const d = new Date(now); d.setDate(d.getDate() - i); if ((s.days[ymd(d)] || 0) >= (C.ACTIVE_DAY_MIN || 5)) n++; }
    return n;
  }
  function totalDays() { const s = get(); return Object.values(s.days).filter(v => v >= (C.ACTIVE_DAY_MIN || 5)).length; }
  function rankFor(days) { let r = null; (C.CARD_RANKS || []).forEach(x => { if (days >= x.days) r = x; }); return r; }
  function rankInfo() { return rankFor(activeDays30()); }
  // ランクの変化を調べる（上がった：up、下がった：down）
  function checkRank() {
    const s = get(); const r = rankInfo(); const id = r ? r.id : "";
    const ids = (C.CARD_RANKS || []).map(x => x.id);
    const before = s.rank; let change = "";
    if (id !== before) {
      change = ids.indexOf(id) > ids.indexOf(before) ? "up" : "down";
      s.rank = id; if (change === "up" || !s.rankSince) s.rankSince = today(); save();
    }
    return {rank: r, change};
  }
  function nextRankInfo() {
    const d = activeDays30(); const nx = (C.CARD_RANKS || []).find(x => x.days > d);
    return nx ? {rank: nx, need: nx.days - d} : null;
  }

  /* ---------- 単語の記録と「覚えた」 ---------- */
  // w[id] = {d:[正解した日（3つまで）], L:聞いて正解, W:つづり正解, ok, ng}
  function record(word, ok, kind) {
    const s = get(); const id = word.id;
    const w = s.words[id] || (s.words[id] = {d: [], L: 0, W: 0, ok: 0, ng: 0});
    const t = today(); const was = mastered(word);
    s.days[t] = (s.days[t] || 0) + 1;
    const g = grade() || 1;
    const st = s.stat[g] || (s.stat[g] = {L: 0, S: 0, W: 0, R: 0, G: 0, q: 0, ok: 0, sess: 0});
    st.q++;
    if (ok) {
      st.ok++; for (const k of kind) st[k] = (st[k] || 0) + 1;
      w.ok++;
      if (w.d[w.d.length - 1] !== t) { w.d.push(t); if (w.d.length > 3) w.d.shift(); }
      if (kind.indexOf("L") >= 0) w.L = 1;
      if (kind.indexOf("W") >= 0) w.W = 1;
    } else w.ng++;
    // 学期ごとの成績用：日ごとの正解数・新しく覚えた単語数（問題数は s.days）
    if (ok) { s.dok = s.dok || {}; s.dok[t] = (s.dok[t] || 0) + 1; }
    if (!was && mastered(word)) { s.dm = s.dm || {}; s.dm[t] = (s.dm[t] || 0) + 1; }
    save();
    return w;
  }
  function mastered(word) {
    const w = get().words[word.id]; if (!w) return false;
    // 覚えた＝練習の形を問わず、合計で MASTER_OK 回（ふつう5回）正解
    return w.ok >= (C.MASTER_OK || 5);
  }
  function masteredCount(list) { let n = 0; list.forEach(x => { if (mastered(x)) n++; }); return n; }

  /* ---------- 旅の進み ---------- */
  // 正解1問 = 1歩。STEPS_PER_CITY 歩で次の都市へ
  function step(n) {
    const s = get(); const per = C.STEPS_PER_CITY || 40; let arrived = [];
    s.step += n;
    while (s.step >= per && s.city < 217) {
      s.step -= per; s.city++; s.stamps.push({no: s.city, d: today()}); arrived.push(s.city);
      addPoints(10, s.city + "都市目に到着");
    }
    if (s.city >= 217) s.step = Math.min(s.step, per);
    save(); return arrived;
  }

  /* ---------- ミッション（夏休み・冬休み など） ---------- */
  // 1日分を終えたときに呼ぶ。同じ日は1回だけポイントが入る
  function missionDay(id, dayKey, pts) {
    const s = get(); if (!s || !s.entryYear) return 0;
    const m = s.missions[id] || (s.missions[id] = {days: [], done: 0});
    if (m.days.indexOf(String(dayKey)) >= 0) return 0;
    m.days.push(String(dayKey));
    const t = today(); s.days[t] = Math.max(s.days[t] || 0, C.ACTIVE_DAY_MIN || 5);
    save();
    return addPoints(pts || 30, "ミッション " + dayKey);
  }
  // ミッションの記録（そのミッションの成果QRと同じ中身）を、報告QR用にとっておく
  function missionData(id, p) {
    const s = get(); if (!s || !s.entryYear) return;
    const m = s.missions[id] || (s.missions[id] = {days: [], done: 0});
    if (m.p === p) return; m.p = p; m.g = m.g || grade(); save();
  }
  function missionComplete(id, title, pts) {
    const s = get(); if (!s || !s.entryYear) return 0;
    const m = s.missions[id] || (s.missions[id] = {days: [], done: 0});
    if (m.done) return 0;
    m.done = today(); save();
    return addPoints(pts || 300, (title || "ミッション") + " 完走ボーナス");
  }

  /* ---------- 報告QRの中身 ---------- */
  // TT1|学年|通し番号|1年番号|2年番号|3年番号|カード|都市|覚えた数|問題数|正解数|L|S|W|R|G|30日|旅した日|ポイント|ミッション|Program別|日付|ミッションの記録（id=成果QRの中身）|名前(base64)|日ごとの記録
  // 日ごとの記録（直近 DAILY_DAYS 日・練習した日だけ）：MMDD問題数.正解数.覚えた数（数は36進）をカンマでつなぐ
  function dailyText() {
    const s = get(), n = C.DAILY_DAYS || 35, now = new Date(), out = [];
    for (let i = n - 1; i >= 0; i--) {
      const d = new Date(now); d.setDate(d.getDate() - i); const k = ymd(d);
      const q = s.days[k] || 0; if (!q) continue;
      out.push(k.slice(5).replace("-", "") + q.toString(36) + "." + ((s.dok || {})[k] || 0).toString(36) + "." + ((s.dm || {})[k] || 0).toString(36));
    }
    return out.join(",");
  }
  function reportText(progMap) {
    const s = get(); const g = grade();
    s.serial[g] = (s.serial[g] || 0) + 1; save();
    const st = s.stat[g] || {};
    const ms = Object.entries(s.missions).map(([k, v]) => k + ":" + v.days.length + (v.done ? "C" : "")).join(",");
    const f = [
      "TT1", g, s.serial[g], s.nums[1] || "", s.nums[2] || "", s.nums[3] || "",
      s.rank || "-", s.city, progMap ? progMap.total : 0,
      st.q || 0, st.ok || 0, st.L || 0, st.S || 0, st.W || 0, st.R || 0, st.G || 0,
      activeDays30(), totalDays(), s.points, ms, progMap ? progMap.text : "", today().replace(/-/g, ""),
      Object.entries(s.missions).filter(([k, v]) => v.p && (!v.g || v.g === g)).map(([k, v]) => k + "=" + v.p).join(","),
      s.name ? b64e(s.name) : "",
      dailyText()
    ];
    return f.join("|");
  }
  function chunks(text) {
    const n = C.QR_CHUNK || 600;
    if (text.length <= n) return [text];
    const parts = []; for (let i = 0; i < text.length; i += n) parts.push(text.slice(i, i + n));
    const id = Date.now().toString(36).slice(-4);
    return parts.map((p, i) => `TTP|${id}|${i + 1}/${parts.length}|` + p);
  }

  /* ---------- 先生の修正QR（番号・名前をまちがえたとき） ----------
     中身：F1.まちがった番号.正しい番号.名前(base64).使える最後の日(yyyymmdd).id.チェック
     学習記録にはさわらない。7日まで。1台1回。番号が合う端末でだけ効く */
  const FIX_SALT = "tango-travel-fix-2026";
  function fnv(x) { let h = 0x811c9dc5; for (let i = 0; i < x.length; i++) { h ^= x.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return h.toString(36); }
  const b64e = x => btoa(unescape(encodeURIComponent(x))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  const b64d = x => decodeURIComponent(escape(atob(x.replace(/-/g, "+").replace(/_/g, "/"))));
  function makeFix(wrong, right, nm, days) {
    const d = new Date(); d.setDate(d.getDate() + (days || 7));
    const body = ["F1", wrong, right, nm ? b64e(nm) : "", ymd(d).replace(/-/g, ""), Date.now().toString(36)].join(".");
    return body + "." + fnv(body + FIX_SALT);
  }
  function parseFix(text) {
    try {
      const m = String(text).match(/F1\.[0-9]{4}\.[0-9]{4}\.[A-Za-z0-9_-]*\.[0-9]{8}\.[a-z0-9]+\.[a-z0-9]+/); if (!m) return null;
      const f = m[0].split("."); const body = f.slice(0, 6).join(".");
      if (fnv(body + FIX_SALT) !== f[6]) return {bad: true};
      return {wrong: f[1], right: f[2], name: f[3] ? b64d(f[3]) : "", until: f[4], id: f[5]};
    } catch (e) { return null; }
  }
  // 使えるかどうか調べる（使えるなら ok:true）
  function checkFix(fx) {
    const s = get(); if (!fx || fx.bad) return {ok: false, msg: "このQRは修正QRではないか、こわれています"};
    if (!s || !s.entryYear) return {ok: false, msg: "まだ登録していない端末です。ふつうに登録してください"};
    if (isDemo() || isDemoNum(fx.wrong) || isDemoNum(fx.right)) return {ok: false, msg: "試し用の番号（1851〜1853）の記録は、作りものです。ほかの番号には移せません。ふつうの番号で使うときは、引っ越しの画面の「この端末の記録を消す」で消してから、登録し直してください"};
    if (today().replace(/-/g, "") > fx.until) return {ok: false, msg: "このQRは期限（7日）が切れています。先生にもう一度出してもらってください"};
    if ((s.fixUsed || []).indexOf(fx.id) >= 0) return {ok: false, msg: "このQRは、この端末でもう使いました"};
    const cur = curNum();
    if (fx.wrong !== cur) return {ok: false, msg: `この端末の番号（${cur}）と、QRの「まちがった番号」（${fx.wrong}）が合いません`};
    const r = checkNumber(fx.right, grade()); if (!r.ok) return {ok: false, msg: "正しい番号が今の学年の番号になっていません：" + r.msg};
    return {ok: true, label: r.label};
  }
  function applyFix(fx) {
    const c = checkFix(fx); if (!c.ok) return c;
    const s = get(); const g = grade();
    s.nums[g] = fx.right; if (fx.name) s.name = fx.name;
    s.fixUsed = (s.fixUsed || []).concat(fx.id); save();
    // 冬休みミッションなど、番号と名前を持っているミッションの記録も合わせる
    try { const k = "fuyuLS_v2"; const f = JSON.parse(localStorage.getItem(k)); if (f && f.num) { if (f.num === fx.wrong) f.num = fx.right; if (fx.name) f.nm = fx.name; localStorage.setItem(k, JSON.stringify(f)); } } catch (e) {}
    return {ok: true, label: c.label};
  }

  /* ---------- 卒業 ---------- */
  // "final"：最後の報告の時期 / "farewell"：お別れして消す / "fresh"：古いデータを黙って消す
  function lifecycle() {
    const s = get(); if (!s || !s.entryYear) return "";
    const now = new Date(); const gy = gradYear(s.entryYear);
    if (now >= new Date(gy, 3, 1)) return "fresh";
    if (now >= wipeDate(s.entryYear)) return "farewell";
    if (now >= new Date(gy, 0, 25)) return "final";
    return "";
  }

  window.TT = {
    C, KEY: TT_KEY, today, ymd, parseYmd, jpDate, gradeOf, entryYearFor, checkNumber,
    get, save, reset, clearAll, grade, curNum, isTester, name, needNumber, register, setGradeNumber,
    addPoints, earn, spend, rate, activeDays30, totalDays, rankInfo, checkRank, nextRankInfo,
    makeFix, parseFix, checkFix, applyFix, b64e, b64d, isDemo, isDemoNum,
    mangaSeen, record, mastered, masteredCount, step, jstToday, dayBonus, programDone, typeResult, takeBonusQueue, missionDay, missionData, missionComplete, reportText, chunks, lifecycle
  };
})();
