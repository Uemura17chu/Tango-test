/* =========================================================
   単語トラベル 引っ越し（ほかの端末へ記録を移す）
   ・引っ越し専用のQR（先頭 TTM1）。先生への報告QR（TT1）とは別もので、報告QRには何も足さない。
   ・ネットは使わない。古い端末の画面に出したQRを、新しい端末で写して取りこむ。
   ・合わせ方
       単語・旅の進み・カード・Program・ハイスコア：良いほう（進んでいるほう）
       日ごとの記録・練習の合計・ミッションの日：2台の分を合わせる（足す）
       ポイント：足す。ただし2台ともでもらった同じボーナスは1回分を引く（0より下にはしない）
   ・同じ引っ越しQRを2回取りこまない。古い端末は、新しい端末で読めたのを確かめてから消す。
   ========================================================= */
const Move = (() => {
  const VER = 1, HEAD = "TTM1", CHUNK = 900, DAY0 = Date.UTC(2020, 0, 1);
  const FUYU_KEY = "fuyuLS_v2", RW_KEY = "tt_rewards_v1", AU_KEY = "tt_aurora_v1";
  const SALT_FUYU = "kami-fuyu-2026";
  const C = () => TT.C;
  const dn = s => Math.round((Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10)) - DAY0) / 864e5);
  const ds = n => { const d = new Date(DAY0 + n * 864e5); return d.getUTCFullYear() + "-" + String(d.getUTCMonth() + 1).padStart(2, "0") + "-" + String(d.getUTCDate()).padStart(2, "0"); };
  const fnv = x => { let h = 0x811c9dc5; for (let i = 0; i < x.length; i++) { h ^= x.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return h.toString(36); };
  const getJSON = k => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } };
  const setJSON = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } };
  const B64 = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";
  function b64(bytes) { let s = ""; for (let i = 0; i < bytes.length; i += 3) { const n = (bytes[i] << 16) | ((bytes[i + 1] || 0) << 8) | (bytes[i + 2] || 0); s += B64[n >> 18 & 63] + B64[n >> 12 & 63] + (i + 1 < bytes.length ? B64[n >> 6 & 63] : "") + (i + 2 < bytes.length ? B64[n & 63] : ""); } return s; }
  function unb64(s) { const out = []; for (let i = 0; i < s.length; i += 4) { const a = B64.indexOf(s[i]), b = B64.indexOf(s[i + 1]), c = i + 2 < s.length ? B64.indexOf(s[i + 2]) : 0, d = i + 3 < s.length ? B64.indexOf(s[i + 3]) : 0; if (a < 0 || b < 0 || c < 0 || d < 0) throw Error("b64"); const n = (a << 18) | (b << 12) | (c << 6) | d; out.push(n >> 16 & 255); if (i + 2 < s.length) out.push(n >> 8 & 255); if (i + 3 < s.length) out.push(n & 255); } return new Uint8Array(out); }
  // 単語の一覧が同じかどうか（端末どうしでアプリの版がちがうと、単語の順番がずれるため）
  const dbSig = () => fnv(DB.words.map(w => w.id).join(","));

  /* ---------- 1台分の記録を、短い形にまとめる ---------- */
  function pack() {
    const s = TT.get(); if (!s || !s.entryYear) return null;
    const A = C().ACTIVE_DAY_MIN || 5;
    // 単語：一覧の順に1語2文字（正解数／聞いた・書いた・つまずきボーナス済み・書きまちがい数）
    let w = "";
    DB.words.forEach(x => {
      const r = s.words[x.id];
      if (!r) { w += "AA"; return; }   // まだ練習していない単語
      const ok = Math.min(r.ok || 0, 63), fl = (r.L ? 1 : 0) | (r.W ? 2 : 0) | (r.tb ? 4 : 0) | (Math.min(r.tw || 0, 5) << 3);
      w += B64[ok] + B64[fl];
    });
    // 日ごとの記録：直近60日はくわしく、それより前は「旅した日」だけ
    const today = dn(TT.today()), dy = [], old = [];
    Object.keys(s.days || {}).forEach(k => {
      const n = dn(k), q = s.days[k] || 0;
      if (today - n <= 60) dy.push([n, q, (s.dok || {})[k] || 0, (s.dm || {})[k] || 0]);
      else if (q >= A) old.push(n);
    });
    const ms = {}; Object.entries(s.missions || {}).forEach(([k, v]) => { ms[k] = {d: v.days || [], c: v.done || 0, p: v.p || "", g: v.g || 0}; });
    const fy = getJSON(FUYU_KEY);
    return {
      v: VER, db: dbSig(), t: Date.now(), e: s.entryYear, nums: [s.nums[1] || "", s.nums[2] || "", s.nums[3] || ""], nm: s.name || "", av: s.avatar || null, cr: s.created || "",
      w, st: s.stat || {}, dy, old, pt: s.points || 0, pe: s.pend || 0,
      ci: s.city || 1, sp: s.step || 0, sm: (s.stamps || []).map(x => [x.no, dn(x.d)]),
      rk: s.rank || "", rs: s.rankSince || "", se: s.serial || {}, ms, hi: s.hi || {},
      bk: Object.keys(s.books || {}), mu: Object.keys(s.music || {}), mg: Object.keys(s.manga || {}),
      fx: s.fixUsed || [], ls: s.lastSet || null, bo: {pc: (s.bonus || {}).pc || {}, ev: (s.bonus || {}).ev || {}},
      mv: {out: ((s.mv || {}).out || []).slice(-20), in: ((s.mv || {}).in || []).slice(-20)},
      fy: fy && fy.v === 2 ? {num: fy.num, nm: fy.nm, co: fy.course || 0, pre: fy.pre, post: fy.post, d: Object.keys(fy.d).map(i => { const x = fy.d[i]; return [x.c, x.l, x.k, x.s, x.r, x.b, x.w]; }), yes: fy.yes, tp: fy.tp || 0} : null,
      rw: (() => { const r = getJSON(RW_KEY); return r && r.v === 1 ? {own: r.own || {}, plays: r.plays || {}} : null; })(),
      au: (() => { const a = getJSON(AU_KEY); return a && a.version === 1 ? {u: a.unlocked ? 1 : 0, n: a.used || 0, al: a.album || []} : null; })()
    };
  }

  /* ---------- 引っ越しのときの「その時点の記録」をおぼえておく ----------
     2台を何回行き来しても同じ記録を2回数えないように、送ったとき・受けとったときの
     足し算する項目（ポイント・練習の合計・日ごとの記録・ミッションの日・ボーナス）をしまっておき、
     次に同じ相手と合わせるときは「そのあと増えた分」だけを足す。 */
  function snapOf(m) {
    const tb = []; for (let i = 0; i < m.w.length / 2; i++) if (B64.indexOf(m.w[i * 2 + 1]) & 4) tb.push(i);
    m = JSON.parse(JSON.stringify(m));   // その時点の写し（あとで記録が変わっても、写しは変わらない）
    return {t: m.t, pt: m.pt, st: m.st, dy: m.dy, ms: Object.fromEntries(Object.entries(m.ms || {}).map(([k, v]) => [k, {d: v.d, c: v.c}])),
      bo: m.bo, tb, rp: (m.rw && m.rw.plays) || {}, au: m.au ? m.au.u : 0};
  }
  function keepSnap(s, id, m) {
    s.mv = s.mv || {out: [], in: [], snap: {}}; s.mv.snap = s.mv.snap || {};
    s.mv.snap[id] = snapOf(m);
    const ids = Object.keys(s.mv.snap).sort((a, b) => s.mv.snap[b].t - s.mv.snap[a].t);
    ids.slice(6).forEach(k => delete s.mv.snap[k]);   // 新しい6回分だけ
  }
  // 相手との「いちばん新しい共通の引っ越し」
  function common(s, m) {
    const mv = s.mv || {}, snap = mv.snap || {};
    const ids = [].concat((m.mv.out || []).filter(x => (mv.in || []).indexOf(x) >= 0), (m.mv.in || []).filter(x => (mv.out || []).indexOf(x) >= 0))
      .filter(x => snap[x]).sort((a, b) => snap[b].t - snap[a].t);
    return ids.length ? snap[ids[0]] : null;
  }

  /* ---------- QRにする（TTM1|id|i/n|番号|チェック|中身） ---------- */
  function makeQR() {
    const s = TT.get(); const m = pack(); if (!m) return null;
    const id = (Date.now().toString(36) + Math.random().toString(36).slice(2, 5)).slice(-7);
    m.id = id;
    const data = b64(pako.deflateRaw(new TextEncoder().encode(JSON.stringify(m)), {level: 9}));
    const sum = fnv(data), n = Math.max(1, Math.ceil(data.length / CHUNK)), num = TT.curNum();
    // 送った時点の記録をおぼえる（次にこの端末と合わせるとき、2回数えないため）
    s.mv = s.mv || {out: [], in: [], snap: {}}; s.mv.out.push(id); keepSnap(s, id, m); TT.save();
    const parts = []; for (let i = 0; i < n; i++) parts.push([HEAD, id, (i + 1) + "/" + n, num, sum, data.slice(i * CHUNK, (i + 1) * CHUNK)].join("|"));
    return {id, parts, bytes: data.length};
  }
  function parseChunk(text) {
    const f = String(text || "").trim().split("|");
    if (f[0] !== HEAD || f.length !== 6) return null;
    const m = f[2].match(/^(\d+)\/(\d+)$/); if (!m) return null;
    return {id: f[1], i: +m[1], n: +m[2], num: f[3], sum: f[4], data: f[5]};
  }
  function assemble(chunks) {
    const n = chunks[0].n, data = Array.from({length: n}, (_, i) => chunks.find(c => c.i === i + 1).data).join("");
    if (fnv(data) !== chunks[0].sum) throw Error("sum");
    return JSON.parse(new TextDecoder().decode(pako.inflateRaw(unb64(data))));
  }

  /* ---------- 冬休みミッション（ミッションのページと同じ合わせ方・同じ記録の形） ---------- */
  function fuyuBlank() { const d = {}; for (let i = 1; i <= 20; i++) d[i] = {c: 0, l: 0, k: 0, s: 0, r: 0, b: 0, w: 0}; return {v: 2, num: "", nm: "", course: 0, pre: null, post: null, d, prog: null, yes: null, prompted: 0, tp: 0, cur: null, tcur: null}; }
  function fuyuMerge(st, p) {
    if (!st) { st = fuyuBlank(); st.num = p.num; st.nm = p.nm; st.course = p.co || 0; }
    for (let i = 1; i <= 20; i++) {
      const a = st.d[i], [c, l, k, s, r, b, w] = p.d[i - 1] || [0, 0, 0, 0, 0, 0, 0];
      if (l > a.l) a.c = c;
      a.l = Math.max(a.l, l); a.k = Math.max(a.k, k); a.s = Math.max(a.s, s); a.b = a.b | b; a.r = a.r | r;
      if (!a.w && w) a.w = w;
    }
    st.tp = Math.max(st.tp || 0, p.tp || 0);
    if (st.tcur && st.tcur.city < Math.floor(st.tp / 8)) st.tcur = null;
    if (p.pre && (!st.pre || p.pre.ts < st.pre.ts)) { st.pre = p.pre; st.prog = st.prog && st.prog.type === "pre" ? null : st.prog; }
    if (p.post && (!st.post || p.post.ts < st.post.ts)) { st.post = p.post; st.prog = st.prog && st.prog.type === "post" ? null : st.prog; }
    if (st.yes === null && p.yes !== null && p.yes !== undefined) st.yes = p.yes;
    if (st.yes === null && st.pre) st.yes = -1;
    return st;
  }
  // 報告QRに入る冬休みの記録（ミッションのページの payloadStr と同じ作り方）
  function fuyuPayload(st) {
    const hx = s => { let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return h.toString(16); };
    let days = "";
    for (let i = 1; i <= 20; i++) { const x = st.d[i]; days += (x.c + 2 * x.k + 4 * x.s).toString(36) + x.l.toString(36) + x.b.toString(16).padStart(2, "0") + x.r.toString(36) + x.w.toString(36); }
    days = days.replace(/0+$/, "");
    const f = [3, st.num, TT.b64e(st.nm), Date.now().toString(36), st.course, (st.tp || 0).toString(36),
      st.pre ? st.pre.sc.toString(36) + "-" + st.pre.ts.toString(36) : "",
      st.post ? st.post.sc.toString(36) + "-" + st.post.ts.toString(36) + "-" + st.post.done.toString(36) : "", days].join(".");
    return f + "." + parseInt(hx(f + SALT_FUYU), 16).toString(36);
  }

  /* ---------- 取りこめるか確かめる ---------- */
  function check(m) {
    const s = TT.get();
    // 試し用の番号（作りものの記録）は、引っ越しで出し入れしない（12/28）
    if (TT.isDemo && (TT.isDemo() || (m.nums || []).some(TT.isDemoNum))) return "試し用の番号（1851〜1853）の記録は、作りものです。ほかの番号には移せません（引っ越しもできません）。";
    if (m.v !== VER) return "この引っ越しQRは、アプリの版がちがいます。両方の端末で単語トラベルを開き直してから、もう一度出してください。";
    if (m.db !== dbSig()) return "単語の一覧がちがいます。両方の端末で単語トラベルを開き直してから（最新にしてから）、もう一度出してください。";
    if (s && s.entryYear) {
      const g = TT.grade(), mine = s.nums[g] || "", theirs = m.nums[g - 1] || "";
      if (mine && theirs && mine !== theirs) return `出席番号がちがうので取りこめません（このQR：${theirs}　この端末：${mine}）。`;
      const mv = s.mv || {in: [], out: []};
      if (mv.in.indexOf(m.id) >= 0) return "この引っ越しQRは、この端末でもう取りこみました。";
      if (mv.out.indexOf(m.id) >= 0) return "これは、この端末で出した引っ越しQRです。";
    }
    return "";
  }

  /* ---------- 2台の記録を合わせる ---------- */
  function merge(m) {
    const C0 = C(); let s = TT.get(); const fresh = !s || !s.entryYear;
    if (fresh) { s = TT.reset(); s.entryYear = m.e; s.nums = {}; [1, 2, 3].forEach(g => { if (m.nums[g - 1]) s.nums[g] = m.nums[g - 1]; }); s.name = m.nm; s.avatar = m.av; s.created = m.cr || TT.today(); s.points = 0; s.book = []; }
    let dup = 0; const why = [];
    const cm = fresh ? null : common(s, m);   // 前にこの相手と引っ越ししたときの記録
    const inSnap = {pc: (cm && cm.bo.pc) || {}, ev: (cm && cm.bo.ev) || {}, ms: (cm && cm.ms) || {}, tb: new Set((cm && cm.tb) || [])};
    // はじめての登録ボーナスは2台とももらっている（前に合わせたことがあれば、もう調整ずみ）
    if (!fresh && !cm) { dup += C0.WELCOME_POINTS || 0; why.push("はじめての登録"); }
    if (!s.name && m.nm) s.name = m.nm;
    if (!s.avatar && m.av) s.avatar = m.av;
    [1, 2, 3].forEach(g => { if (!s.nums[g] && m.nums[g - 1]) s.nums[g] = m.nums[g - 1]; });
    if (m.cr && (!s.created || m.cr < s.created)) s.created = m.cr;
    // 単語
    let recDup = 0;
    DB.words.forEach((x, i) => {
      const ok = B64.indexOf(m.w[i * 2]), fl = B64.indexOf(m.w[i * 2 + 1]);
      if (ok <= 0 && fl <= 0) return;
      const r = s.words[x.id] || (s.words[x.id] = {d: [], L: 0, W: 0, ok: 0, ng: 0});
      const tb = fl & 4, tw = fl >> 3;
      if (tb && r.tb && !inSnap.tb.has(i)) recDup++;
      r.ok = Math.max(r.ok || 0, ok); if (fl & 1) r.L = 1; if (fl & 2) r.W = 1;
      r.tw = Math.max(r.tw || 0, tw); if (tb && !r.tb) r.tb = TT.today();
    });
    if (recDup) { dup += recDup * (C0.BONUS_RECOVER || 0); why.push("つまずいた単語 " + recDup + "語"); }
    // 練習の合計（学年ごと）・日ごとの記録：足す
    // （前に合わせた時点の分は、もう入っているので引く）
    const cst = (cm && cm.st) || {}, cdy = {}; ((cm && cm.dy) || []).forEach(([n, q, ok, mm]) => { cdy[n] = [q, ok, mm]; });
    Object.entries(m.st || {}).forEach(([g, v]) => { const t = s.stat[g] || (s.stat[g] = {L: 0, S: 0, W: 0, R: 0, G: 0, q: 0, ok: 0, sess: 0}); const c0 = cst[g] || {};
      Object.keys(v).forEach(k => { t[k] = Math.max(0, (t[k] || 0) + Math.max(0, (v[k] || 0) - (c0[k] || 0))); }); });
    s.dok = s.dok || {}; s.dm = s.dm || {};
    (m.dy || []).forEach(([n, q, ok, mm]) => { const k = ds(n), c0 = cdy[n] || [0, 0, 0];
      const dq = Math.max(0, q - c0[0]), dok = Math.max(0, ok - c0[1]), dmm = Math.max(0, mm - c0[2]);
      if (dq) s.days[k] = (s.days[k] || 0) + dq; if (dok) s.dok[k] = (s.dok[k] || 0) + dok; if (dmm) s.dm[k] = (s.dm[k] || 0) + dmm; });
    (m.old || []).forEach(n => { const k = ds(n); s.days[k] = Math.max(s.days[k] || 0, C0.ACTIVE_DAY_MIN || 5); });
    // 旅の進み：進んでいるほう
    if (m.ci > s.city || (m.ci === s.city && m.sp > s.step)) { s.city = m.ci; s.step = m.sp; s.stamps = (m.sm || []).map(([no, n]) => ({no, d: ds(n)})); }
    // カード・ハイスコア・報告の番号：大きいほう
    const ids = (C0.CARD_RANKS || []).map(x => x.id);
    if (ids.indexOf(m.rk) > ids.indexOf(s.rank)) { s.rank = m.rk; s.rankSince = m.rs; }
    Object.entries(m.hi || {}).forEach(([k, v]) => { s.hi = s.hi || {}; if (v > (s.hi[k] || 0)) s.hi[k] = v; });
    Object.entries(m.se || {}).forEach(([g, v]) => { if (v > (s.serial[g] || 0)) s.serial[g] = v; });
    // 買った本・音楽・漫画
    [["bk", "books"], ["mu", "music"], ["mg", "manga"]].forEach(([a, b]) => { s[b] = s[b] || {}; (m[a] || []).forEach(k => { if (!s[b][k]) s[b][k] = TT.today(); }); });
    s.fixUsed = [...new Set((s.fixUsed || []).concat(m.fx || []))];
    if (!s.lastSet && m.ls) s.lastSet = m.ls;
    // ミッション：日を合わせる。2台ともで終えた日・完走はポイントが重なっている
    Object.entries(m.ms || {}).forEach(([k, v]) => {
      const t = s.missions[k] || (s.missions[k] = {days: [], done: 0});
      const c0 = inSnap.ms[k] || {d: [], c: 0};
      v.d.forEach(d => { if (t.days.indexOf(d) >= 0) { if (c0.d.indexOf(d) < 0) { dup += 30; why.push("ミッション " + d); } } else t.days.push(d); });
      if (v.c && t.done && !c0.c) { dup += 300; why.push("ミッション完走"); }
      if (v.c && (!t.done || v.c < t.done)) t.done = v.c;
      if (!t.g && v.g) t.g = v.g;
      if (!t.p && v.p) t.p = v.p;
    });
    // ボーナス（Programコンプリート・決まった日）
    s.bonus = s.bonus || {pc: {}, ev: {}, q: []};
    Object.entries(m.bo.pc || {}).forEach(([k, v]) => { if (s.bonus.pc[k]) { if (!inSnap.pc[k]) { dup += C0.BONUS_PROGRAM || 0; why.push("Program " + k.split("-")[1] + " コンプリート"); } } else s.bonus.pc[k] = v; });
    Object.entries(m.bo.ev || {}).forEach(([k, v]) => {
      if (s.bonus.ev[k] && inSnap.ev[k]) return;
      if (s.bonus.ev[k]) { const e = (C0.BONUS_DAYS || []).find(x => k.indexOf(x.id) === 0) || (/^korean-[0-3]$/.test(k) ? {pts: 500, text: "チャレッソヨ"} : null); if (e) { dup += e.pts; why.push(e.text.replace(/！$/, "")); } }
      else s.bonus.ev[k] = v;
    });
    // 冬休みミッションの記録
    if (m.fy) {
      const st = fuyuMerge(getJSON(FUYU_KEY) && getJSON(FUYU_KEY).v === 2 ? getJSON(FUYU_KEY) : null, m.fy);
      setJSON(FUYU_KEY, st);
      const t = s.missions.fuyu2026 || (s.missions.fuyu2026 = {days: [], done: 0});
      if (st.num) { t.p = fuyuPayload(st); t.g = t.g || TT.grade(); }
    }
    // ごほうび作品・夜明けまで
    if (m.rw) { const r = getJSON(RW_KEY); const x = r && r.v === 1 ? r : {v: 1, points: 0, own: {}, plays: {}, active: {}};
      Object.keys(m.rw.own || {}).forEach(k => { if (!x.own[k]) x.own[k] = m.rw.own[k]; });
      const rp = (cm && cm.rp) || {};
      Object.entries(m.rw.plays || {}).forEach(([k, v]) => { x.plays[k] = Math.max(0, (x.plays[k] || 0) + v - (rp[k] || 0)); });
      x.active = {}; setJSON(RW_KEY, x); }
    if (m.au && !(cm && cm.au)) { const a = getJSON(AU_KEY); const x = a && a.version === 1 ? a : {version: 1, unlocked: false, used: 0, active: null, album: []};
      const left = (x.unlocked ? 5 - x.used : 0) + (m.au.u ? 5 - m.au.n : 0);
      if (m.au.u) x.unlocked = true; if (x.unlocked) x.used = Math.max(0, 5 - Math.min(5, left));
      (m.au.al || []).forEach(e => { const f = x.album.find(y => y.ending === e.ending); if (f) f.echo = f.echo || e.echo; else x.album.push(e); });
      x.active = null; setJSON(AU_KEY, x); }
    // ポイント：足して、重なったボーナスを引く（0より下にはしない）
    const before = s.points || 0, add = (m.pt || 0) - ((cm && cm.pt) || 0), total = Math.max(0, before + add - dup);
    s.pend = Math.max(s.pend || 0, m.pe || 0);
    s.points = total;
    s.book.unshift({d: TT.today(), t: cm ? "引っ越し：前に合わせたあと、もう1台で増えたポイント" : "引っ越し：もう1台のポイントを合わせた", n: add, b: before + add});
    if (dup) s.book.unshift({d: TT.today(), t: "引っ越し：2台で重なったボーナスを調整", n: total - (before + add), b: total});
    if (s.book.length > 300) s.book.length = 300;
    // 同じQRをもう一度取りこまないための記録
    s.mv = s.mv || {out: [], in: [], snap: {}};
    s.mv.in = [...new Set(s.mv.in.concat([m.id]))].slice(-40);
    keepSnap(s, m.id, m);   // 受けとった時点の記録をおぼえる
    TT.save();
    return {fresh, add, dup, why, total, again: !!cm};
  }

  /* ---------- 古い端末を消す ---------- */
  function wipe() {
    [FUYU_KEY, RW_KEY, AU_KEY, "tt_museum_read", "tt_book_pos", "tt_phonics_v1"].forEach(k => { try { localStorage.removeItem(k); } catch (e) {} });
    TT.clearAll();
  }

  /* ---------- 画面 ---------- */
  // 1/2 上村先生：引っ越しの画面に「移るもの・移らないもの」を出す（移るものを先に）。QRを出す前にも同じものを見せて、たしかめる。
  const MOVE_LISTS = `<div style="margin-top:10px;padding:10px 12px;border-radius:12px;background:#eaf7ee;font-size:15px;line-height:1.8;text-align:left"><b>⭕ 移るもの</b><br>・覚えた単語と、練習の記録（詳しい日ごとの記録は直近60日分）<br>・旅の進み、スタンプ、ランク<br>・ポイント（コイン）<br>・コインで交換したもの（交換済みの情報）<br>・冬休みミッションの、日ごとの達成と力だめしの結果</div>
      <div style="margin-top:8px;padding:10px 12px;border-radius:12px;background:#fdecec;font-size:15px;line-height:1.8;text-align:left"><b>❌ 移らないもの</b>（もとの端末に残ります）<br>・英文法トラベルの進み<br>・歴史・地理・公民・数学・理科・漢字など、ほかのトラベルの記録<br>・まだコインにかえていない「星のかけら」（先にコインにかえ、単語トラベルの残高に反映されたことを確かめてね）<br>・レオ・キラとの会話<br>・分かれ道ゲームの記録<br>・ポイント通帳の細かい明細や、一部のゲームの途中の記録<br>・冬休みミッションの、とちゅうの問題（区切りまで終えてから引っ越してね）</div>`;
  function menu() {
    const s = TT.get(), reg = s && s.entryYear;
    show(`<div class="bar"><button class="back" id="mb">← もどる</button><div class="t">📦 引っ越し</div></div>
      <div class="card"><div class="hint" style="font-size:16px;line-height:1.8">ほかの端末（iPad・スマホ）に、単語トラベルの記録をまとめて移します。<br>
      ネットは使いません。できるだけ同じ端末で学習し、必要なときだけ引っ越しをしてください。</div>
      ${MOVE_LISTS}
      ${reg ? `<button class="btn gold" id="send">この端末から送る（QRを出す）</button>` : ""}
      <button class="btn ${reg ? "gray" : "gold"}" id="recv">この端末で受けとる（QRを写す）</button>
      <div class="hint" style="margin-top:10px">・送ったあとも、この端末の記録は残ります（スマホの記録が消えたときの控えになります）。<br>・両方の端末に記録があるときは、2台分を合わせます（覚えた単語は良いほう、練習の記録とポイントは合計）。何回行き来しても、同じ記録を2回数えません。<br>・2台ともでもらった同じボーナスは、1回分だけ引きます。</div>
      ${reg ? `<button class="back" id="wipe" style="margin-top:14px;font-size:13px">この端末の記録を消す（もう使わないとき）</button>` : ""}</div>`);
    $("mb").onclick = () => reg ? showHome() : showTitle();
    if ($("send")) $("send").onclick = send;
    if ($("wipe")) $("wipe").onclick = confirmWipe;
    $("recv").onclick = recv;
  }
  let out = null;
  const demoStop = () => { show(`<div class="card center"><div class="msg warn">試し用の番号（1851〜1853）の記録は、作りものです。ほかの番号には移せません（引っ越しはできません）。</div><button class="btn" id="dmb">もどる</button></div>`); $("dmb").onclick = menu; return true; };
  // QRを出す前のたしかめ（ここではまだQRを作らない）。「やめる」を目立たせる。
  function send() {
    if (TT.isDemo && TT.isDemo()) return demoStop();
    show(`<div class="bar"><button class="back" id="mb">← もどる</button><div class="t">📦 引っ越しの前に</div></div>
      <div class="card"><div class="hint" style="font-size:16px;line-height:1.8">引っ越しで移るのは、単語トラベルの記録です。できるだけ同じ端末で学習してください。移らないものもあります。それでも引っ越ししますか？</div>
      ${MOVE_LISTS}
      <button class="btn gold" id="mvNo" style="margin-top:12px">やめる（もどる）</button>
      <button class="btn gray" id="mvYes">引っ越しする（QRを表示）</button></div>`);
    $("mb").onclick = menu; $("mvNo").onclick = menu; $("mvYes").onclick = sendGo;
  }
  function sendGo() {
    if (TT.isDemo && TT.isDemo()) return demoStop();
    if (!window.pako) return show(`<div class="card"><div class="msg ng">引っ越しの準備ができませんでした。ネットにつないで開き直してください。</div><button class="btn" onclick="showHome()">もどる</button></div>`);
    out = makeQR(); if (!out) return showHome();
    let i = 0;
    const draw = () => {
      const q = qrcode(0, "M"); q.addData(out.parts[i]); q.make();
      show(`<div class="bar"><button class="back" id="mb">← やめる</button><div class="t">📦 この端末から送る</div></div>
        <div class="card center">
        <div class="h1">${out.parts.length > 1 ? `${i + 1} / ${out.parts.length} 枚目` : "引っ越しQR"}</div>
        <div class="qrwrap" style="margin:10px 0">${q.createSvgTag({cellSize: 6, margin: 2, scalable: true})}</div>
        <div class="hint">新しい端末の「📦 引っ越し」→「この端末で受けとる」で、このQRを写してね。</div>
        ${out.parts.length > 1 ? `<button class="btn" id="nx">${i + 1 < out.parts.length ? "新しい端末で読めたら → 次のQRへ" : "最初のQRにもどる"}</button>` : ""}
        <button class="btn gray" id="done">おわる</button>
        <div class="hint" style="margin-top:8px">この端末の記録は、そのまま残ります。両方で続けても、次に引っ越すときに同じ記録を2回数えることはありません。</div></div>`);
      $("mb").onclick = () => { out = null; showHome(); };
      if ($("nx")) $("nx").onclick = () => { i = (i + 1) % out.parts.length; draw(); };
      $("done").onclick = () => { out = null; showHome(); };
    };
    draw();
  }
  function confirmWipe() {
    const o = overlay(`<div class="h1" style="font-size:20px">この端末の記録を消しますか？</div>
      <div class="hint" style="text-align:left;line-height:1.8">この端末を使わなくなったときだけ消してください。<br>新しい端末に記録が移ったのを、先に確かめてね。<br><b>消した記録は、もどせません。</b></div>
      <button class="btn" id="w1" style="background:#d64545">はい、この端末の記録を消す</button><button class="btn gray" id="w0">まだ消さない</button>`);
    o.querySelector("#w0").onclick = () => o.remove();
    o.querySelector("#w1").onclick = () => {
      wipe(); o.remove(); out = null; showTitle("この端末の記録を消しました。新しい端末で続きをどうぞ。");
    };
  }
  let got = [];
  function recv() {
    if (TT.isDemo && TT.isDemo()) return demoStop();
    got = [];
    if (!window.pako) return show(`<div class="card"><div class="msg ng">引っ越しの準備ができませんでした。ネットにつないで開き直してください。</div><button class="btn" id="mb">もどる</button></div>`), ($("mb").onclick = menu);
    drawRecv("");
  }
  function drawRecv(msg, ng) {
    const n = got.length ? got[0].n : 0;
    show(`<div class="bar"><button class="back" id="mb">← やめる</button><div class="t">📦 この端末で受けとる</div></div>
      <div class="card"><div class="hint" style="font-size:16px;line-height:1.8">古い端末で「📦 引っ越し」→「この端末から送る」を押し、出たQRをこの端末で写してください。${n > 1 ? `<br><b>${got.length} / ${n} 枚 読めました。</b>古い端末で「次のQRへ」を押して、${got.length + 1}枚目を写してね。` : ""}</div>
      <label class="btn gold" style="text-align:center">📷 ${n > 1 ? (got.length + 1) + "枚目の" : ""}QRを写す・選ぶ<input type="file" id="mf" accept="image/*" style="display:none"></label>
      <div class="msg ${msg ? (ng ? "ng" : "ok") : "hide"}" id="mm">${esc(msg || "")}</div>
      <div class="hint" style="margin-top:8px">途中でやめたときは、この端末の記録は何も変わりません。</div></div>`);
    $("mb").onclick = () => { got = []; menu(); };
    $("mf").onchange = async e => {
      const f = e.target.files[0]; if (!f) return; const m = $("mm"); m.className = "msg"; m.textContent = "読み取り中…";
      let r; try { r = await readQR(f, t => m.textContent = "読み取り中…（" + t + "）"); } catch (er) { r = {err: "img"}; }
      if (r.err) return drawRecv(r.err === "img" ? "写真を読みこめませんでした。もう一度撮ってください" : "QRが見つかりませんでした。QRが大きく、まっすぐ写るように撮ってください", true);
      take(r.data);
    };
  }
  function take(text) {
    const c = parseChunk(text);
    if (!c) return drawRecv(/^TT1\|/.test(text) ? "これは「先生に報告」のQRです。引っ越しQRを写してね" : "これは引っ越しQRではありません", true);
    const s = TT.get(), g = TT.grade();
    if (s && s.entryYear && s.nums[g] && c.num && c.num !== s.nums[g]) return drawRecv(`番号がちがう引っ越しQRです（このQR：${c.num}　この端末：${s.nums[g]}）。記録には入れません`, true);
    if (got.length && (c.id !== got[0].id)) { got = []; return drawRecv("ちがう回の引っ越しQRがまざりました。はじめからもう一度やってください", true); }
    if (got.find(x => x.i === c.i)) return drawRecv(`これはもう読めています。${got.length + 1}枚目を写してね`, true);
    got.push(c);
    if (got.length < c.n) return drawRecv(`${got.length} / ${c.n} 枚 読めました`);
    let m;
    try { m = assemble(got); } catch (e) { got = []; return drawRecv("うまく読みとれませんでした。はじめからもう一度やってください", true); }
    const err = check(m); if (err) { got = []; return drawRecv(err, true); }
    const sMine = TT.get();
    const o = overlay(`<div class="h1" style="font-size:20px">記録を取りこみますか？</div>
      <div class="hint" style="text-align:left;line-height:1.8">出席番号 ${esc(m.nums[(TT.grade() || 1) - 1] || c.num)}　${esc(m.nm)}さんの記録<br>
      ${sMine && sMine.entryYear ? "この端末の記録と合わせます。" : "この端末で、続きから始められます。"}</div>
      <button class="btn gold" id="ty">取りこむ</button><button class="btn gray" id="tn">やめる</button>`);
    o.querySelector("#tn").onclick = () => { o.remove(); got = []; menu(); };
    o.querySelector("#ty").onclick = () => {
      o.remove(); const r = merge(m); got = [];
      show(`<div class="card center"><img src="img/ui/ui_trophy.webp" style="width:100px"><div class="h1">引っ越しできました</div>
        <div class="hint" style="font-size:16px;line-height:1.8">ポイント：${r.total}${r.dup ? `<br><small>2台で重なったボーナス（${esc([...new Set(r.why)].slice(0, 6).join("・"))}${r.why.length > 6 ? " など" : ""}）の分、${r.dup}ポイントを調整しました。</small>` : ""}<br><br>
        古い端末の記録は、そのまま残しておいて大丈夫です（控えになります）。</div>
        <button class="btn" id="go">旅を続ける</button></div>`);
      $("go").onclick = () => { const s2 = TT.get(); if (TT.needNumber()) return showGradeNumber(); if (!s2.name) return showNameOnce(); if (!s2.avatar) return showAvatar(); showHome(); };
    };
  }
  return {menu, send, pack, makeQR, parseChunk, assemble, merge, check, wipe, take, fuyuPayload, fuyuMerge};
})();
