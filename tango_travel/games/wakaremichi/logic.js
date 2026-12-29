/* 人生 分かれ道ゲーム：しくみ（画面を使わない部分。テストでも同じものを動かす）
   ・人生は「マスの列」（life.q）。分かれ道で選ぶと、その先のマスが足される。
   ・力は、へらない。ふえる大きさは年代で変わる（WK_BASE）。
   ・試験と面接は、1〜100のルーレット。合う力が大きいほど、合格する数がふえる（2・3・5・10・50の倍数）。 */
(function (root) {
  var W = root;
  var KEYS = W.WK_STATS.map(function (x) { return x[0]; }), NAME = {}; W.WK_STATS.forEach(function (x) { NAME[x[0]] = x[1]; });
  var SOFT = "TYUGDCAOLN".split("");
  // ルーレットの基準（この数より大きいと「とても大きい」）。試し遊び（自動で何千回）で決めた数。
  var REF = {hs: 2000, kosen: 1500, u6: 30000, job: 110000};
  var CUT = [[1, 2, "とても大きい"], [0.6, 3, "大きい"], [0.3, 5, "ふつう"], [0.12, 10, "小さい"], [0, 50, "とても小さい"]];
  // 「どんな人になったか」は、ふつうの人生とくらべて、とくに大きく育った力で決める（試し遊び3000回の、まん中の数）
  var TYPEMED = {T: 10205, Y: 135400, U: 78040, G: 18195, D: 60030, C: 60450, A: 29835, O: 21270, L: 59105, N: 90790};   // 30歳までの通しで取り直した まん中の値（12/29）
  var END = 30;   // ゴールの年れい（12/29 上村先生：25歳 → 30歳。医学部など6年の学部や、入り直した人も、仕事につくところまで行けるように）
  function pick(rng, a) { return a[Math.floor(rng() * a.length)]; }
  function sample(rng, a, n) { var b = a.slice(), o = []; while (o.length < n && b.length) o.push(b.splice(Math.floor(rng() * b.length), 1)[0]); return o; }
  function parse(g) { var o = []; (g || "").split(/\s+/).forEach(function (t) { if (t) o.push([t[0], +t.slice(1) || 1]); }); return o; }
  function gain(life, g, base) {
    var b = base || W.WK_BASE[life.st], out = [];
    parse(g).forEach(function (x) { var n = x[1] * b; life.s[x[0]] = (life.s[x[0]] || 0) + n; out.push([x[0], n]); });
    return out;
  }
  function val(life, keys) { var t = 0, k = keys.split(""); k.forEach(function (c) { t += life.s[c] || 0; }); return t * 2 / k.length; }
  function level(life, keys, ref) { var r = val(life, keys) / ref; for (var i = 0; i < CUT.length; i++) if (r >= CUT[i][0]) return {mult: CUT[i][1], word: CUT[i][2], n: Math.floor(100 / CUT[i][1])}; }
  function mulCombo(life, n) { try { life.combo = String(BigInt(life.combo || "1") * BigInt(Math.max(1, n))); } catch (e) {} }
  function ins(life, arr) { Array.prototype.splice.apply(life.q, [life.i + 1, 0].concat(arr)); }
  function ev(rng, st, n) { return sample(rng, W.WK_EV[st], n).map(function (x) { return {k: "ev", x: x}; }); }
  function engQ(rng) { var i = Math.floor(rng() * W.WK_ENG.length), q = W.WK_ENG[i], opts = sample(rng, [0, 1, 2], 3); return {k: "eng", qi: i, ord: opts}; }

  function stageQueue(life, rng, st) {
    var fix = JSON.parse(JSON.stringify(W.WK_FIX[st])), q = [{k: "intro", st: st}];
    /* 大人の道（26〜30歳）：仕事についた年れい（ja）に合わせて、出すマスをえらぶ（12/29 チャットさんの点検：28歳で仕事についた直後に
       「仕事にも、なれてきた」「はたらき始めて、何年かたった」と出ていた）。
       マスの a（そのマスの年れい）が、ja ＋ x（そのマスに必要な、はたらいた年数）以上のものだけ出す。30歳のマス（x:0）は、かならず出る。 */
    var nev = st === 6 ? 0 : 2;
    if (st === 7) {
      var ja = life.f.ja === undefined ? life.age : life.f.ja;
      fix = fix.filter(function (m) { return m.k === "goal" || (m.k === "eng" ? ja <= 27 : m.a >= ja + (m.x || 0)); });
      nev = ja <= 25 ? 2 : ja <= 27 ? 1 : 0;
    }
    var evs = ev(rng, st, nev + (st === 7 ? 1 : 0)), at = [Math.max(2, Math.floor(fix.length / 2)), fix.length - 1];
    if (st === 7) { if (ja > 25) evs = evs.filter(function (e) { return e.x[0].indexOf("後から入った人") < 0; }); evs = evs.slice(0, nev); }   // 1つ多く引いておき、合わない出来事をはずす
    fix.forEach(function (m, i) {
      if (m.k === "eng") m = engQ(rng);
      if (evs.length && i === at[0]) { var e = evs.shift(); e.base = 1; q.push(e); at.shift(); }
      q.push(m);
    });
    // のこった出来事は、最後のマスの前に入れる（最後のマスは、次の道を決めるマスのことが多い）
    while (evs.length) { var e2 = evs.shift(); e2.base = 1; q.splice(q.length - 1, 0, e2); }
    if (st === 7 && life.f.m === "later") { for (var qi = 0; qi < q.length; qi++) if (q[qi].a >= 29) { q.splice(qi, 0, {k: "marry2"}); break; } }   // 「今はしない」と答えた人に、大人になってからもう一度聞く
    return q;
  }
  function newLife(ci, rng) {
    var c = W.WK_CHARS[ci], life = {v: 1, ch: ci, s: JSON.parse(JSON.stringify(c.s)), st: 0, i: 0, age: 0, log: [], f: {edu: "h", meet: []}, combo: "1", job: null, aim: null, n: 0};
    life.q = stageQueue(life, rng, 0);
    return life;
  }
  function nextStage(life, rng) {
    if (life.st >= 7) return;
    if (life.st === 6 && life.f.ja === undefined) life.f.ja = life.age;   // 仕事についた年れい（前の版でとちゅうだった人生は、ここで入れる）
    life.st++; life.age = Math.max(life.age, W.WK_STAGES[life.st].a0);
    if (life.st === 6) life.age = Math.min(END, Math.max(life.age, (life.f.edu === "6" || life.f.redo ? 24 : 22) + (life.f.ron || 0)));
    life.q = life.q.concat(stageQueue(life, rng, life.st));
  }
  function u6again(life, m) { return (m.redo ? 20 : 18) + 6 + (life.f.ron || 0) + 1 <= END; }   // もう1年受け直しても、卒業が30歳までに間に合うか
  function log(life, head, text) { life.log.push([head, text]); }
  /* ---------- 資格と、学ぶ課程（12/29 チャットさんの点検で直した） ----------
     f：この課程（のどれか）を出ていることが必要　y：その課程の年数　ex：そのあと、さらに必要な年数（大学院・上の課程など）
     edu：s＝専門学校・高専・大学など／u＝大学　exp：学校のかわりに、これだけの年数はたらいた経験でもよい
     ここにない仕事は、学歴を問わない（試験や採用で決まる）。じっさいの制度を、ゲーム用にかんたんにしたもの。 */
  var C = function (n) { return n + "の課程"; };
  var REQ = {
    "医師": {f: ["医学部"], y: 6, note: "医師の免許をとったあと、2年以上の臨床研修がある。"}, "歯科医師": {f: ["歯学部"], y: 6, note: "歯科医師の免許をとったあと、1年以上の臨床研修がある。"},
    "薬剤師": {f: ["薬学部"], y: 6}, "獣医師": {f: ["獣医学部"], y: 6},
    "看護師": {f: [C("看護師")], y: 3}, "助産師": {f: [C("看護師")], y: 3, ex: 1}, "保健師": {f: [C("看護師")], y: 3, ex: 1},
    "理学療法士": {f: [C("理学療法士")], y: 3}, "作業療法士": {f: [C("作業療法士")], y: 3}, "言語聴覚士": {f: [C("言語聴覚士")], y: 3}, "臨床検査技師": {f: [C("臨床検査技師")], y: 3},
    "診療放射線技師": {f: [C("診療放射線技師")], y: 3}, "臨床工学技士": {f: [C("臨床工学技士")], y: 3}, "歯科衛生士": {f: [C("歯科衛生士")], y: 3}, "鍼灸師": {f: [C("鍼灸師")], y: 3}, "柔道整復師": {f: [C("柔道整復師")], y: 3},
    "救急救命士": {f: [C("救急救命士")], y: 2}, "栄養士": {f: ["栄養の学校"], y: 2}, "管理栄養士": {f: ["栄養の学校"], y: 2, ex: 2},
    "美容師": {f: [C("美容師")], y: 2}, "理容師": {f: [C("理容師")], y: 2},
    "小学校の先生": {f: ["教育学部"], y: 4}, "養護教諭（保健室の先生）": {f: ["教育学部"], y: 4}, "幼稚園の先生": {f: ["教育学部", "保育・福祉の学校"], y: 2},
    "中学校・高校の先生": {edu: "u", y: 4, note: "大学で、教える教科の教職課程をとって、免許をとる。"}, "学芸員": {edu: "u", y: 4}, "司書": {edu: "u", y: 2},
    "研究者": {edu: "u", y: 4, ex: 2, note: "大学のあと、大学院で研究をつづける。"}, "公認心理師": {f: ["心理・福祉の学部"], y: 4, ex: 2, note: "大学のあと、大学院などで学ぶ。"}, "臨床心理士": {edu: "u", y: 4, ex: 2, note: "大学のあと、指定の大学院で学ぶ。"},
    "社会福祉士": {f: ["心理・福祉の学部", "保育・福祉の学校"], y: 2}, "精神保健福祉士": {f: ["心理・福祉の学部", "保育・福祉の学校"], y: 2},
    "保育士": {f: ["保育・福祉の学校", "教育学部"], y: 2, exp: 2}, "介護福祉士": {f: ["保育・福祉の学校"], y: 2, exp: 3}, "調理師・料理人": {f: ["調理・製菓の学校"], y: 1, exp: 2},
    "建築士": {f: ["工学部", "高専"], y: 2, exp: 7}, "自動車整備士": {f: ["自動車整備の学校"], y: 2, exp: 1}, "技術士": {exp: 4, note: "一次試験のあと、4年以上の実務経験をつんで、二次試験を受ける。"}, "樹木医": {exp: 7},
    "社会保険労務士": {edu: "s", y: 2, exp: 3}, "税理士": {edu: "s", y: 2, exp: 2}, "パイロット": {edu: "s", y: 2},
    "弁護士": {note: "予備試験か法科大学院 → 司法試験 → 約1年の司法修習をへて、なる。"}, "裁判官": {note: "司法試験 → 約1年の司法修習をへて、任命される。"}, "検察官": {note: "司法試験 → 約1年の司法修習をへて、任命される。"}
  };
  function eduOK(life, e) { var x = life.f.edu; return e === "s" ? (x === "s" || x === "u" || x === "6") : (x === "u" || x === "6"); }
  function worked(life) { return life.f.wf === undefined ? 0 : Math.max(0, life.age - life.f.wf); }
  function enroll(life, field, gradAge) { life.f.enr = life.f.enr || {}; if (life.f.enr[field] === undefined || gradAge < life.f.enr[field]) life.f.enr[field] = gradAge; }
  // その仕事の試験を受けられるまで、あと何年かかるか（0＝今すぐ受けられる）
  function status(life, name) {
    var r = REQ[name]; if (!r || (!r.f && !r.edu && r.exp === undefined)) return {ok: true, years: 0, note: r ? r.note || "" : ""};
    var enr = life.f.enr || {}, study = Infinity, way = "", ex = r.ex || 0;
    if (r.f) r.f.forEach(function (f) { var t = (enr[f] !== undefined ? Math.max(0, enr[f] - life.age) : r.y) + ex; if (t < study) { study = t; way = f; } });
    else if (r.edu) { study = (eduOK(life, r.edu) ? 0 : r.y) + ex; way = r.edu === "u" ? "大学" : "専門学校・大学など"; }
    var ex2 = r.exp !== undefined ? Math.max(0, r.exp - worked(life)) : Infinity, years = Math.min(study, ex2), byExp = ex2 < study;
    var txt = byExp ? "あと" + years + "年、はたらいて経験をつむ" : (r.f ? (enr[way] !== undefined ? way + "を卒業する" : way + "で学ぶ（" + r.y + "年）") : way + "で学ぶ") + (ex ? "＋さらに" + ex + "年" : "");
    return {ok: years === 0, years: years, byExp: byExp, way: way, txt: txt, note: r.note || "", late: life.age + years > END};
  }
  function need(life, name) { return status(life, name).ok; }

  /* ---------- 今のマスを、画面に出す形にする ---------- */
  function view(life) {
    var m = life.q[life.i], S = W.WK_STAGES[life.st];
    if (!m) return {t: "end"};
    var ch = function (ic, q, labels, extra) { var o = {t: "choice", ic: ic, q: q, o: labels}; if (extra) for (var k in extra) o[k] = extra[k]; return o; };
    switch (m.k) {
      case "intro": return {t: "intro", st: m.st, name: W.WK_STAGES[m.st].n, age: W.WK_STAGES[m.st].age, ic: W.WK_STAGES[m.st].ic};
      case "c": if (m.a) life.age = Math.min(END, Math.max(life.age, m.a));   // マスを見せるときに、その年れいにする（文は「30歳。」なのに、右上が29歳のままになっていた）
        return ch(m.ic || S.ic, m.q, m.o.map(function (x) { return x[0]; }), {big: m.big});
      case "len": return ch("🛤️", "この先、どちらの道を行く？", ["いろいろ経験する道（マスが多い。そのぶん、力がたくさんのびる）", "早く進む道（マスが少ない。早く次へ行ける）"]);
      case "ev": return {t: "event", ic: S.ic, text: m.x[0]};
      case "eng": var q = W.WK_ENG[m.qi]; return {t: "eng", ic: "🗣️", scene: q[0], q: q[1], o: m.ord.map(function (j) { return q[2 + j]; })};
      case "club": return ch("🏅", "中学生になった。部活は、どうする？", W.WK_CLUBS.map(function (x) { return x[0]; }), {big: 1});
      case "clubev": return {t: "event", ic: "🏅", text: (W.WK_CLUBS[life.f.club] ? "【" + W.WK_CLUBS[life.f.club][2] + "】" : "") + W.WK_CLUBEV[m.x === undefined ? 0 : m.x][0]};
      case "after15": return ch("🧭", "もうすぐ15歳。中学を出たら、どの道へ進む？", ["高校を受ける", "高専（5年間、技術を深く学ぶ学校）を受ける", "通信制の高校に進む（学ぶ時間と場所を、自分で決める）", "定時制の高校に進む（昼・夕方・夜から、自分に合う時間に通う）"], {big: 1});
      case "hspick": return ch("🏫", "どんな高校を受ける？　（その高校に合う力が大きいほど、受かりやすい）", W.WK_HS.map(function (x) { return x[0] + "　［" + x[1].split("").map(function (c) { return NAME[c]; }).join("・") + "］"; }));
      case "roul": var lv = level(life, m.keys, REF[m.ref]); return {t: "roul", ic: "🎡", title: m.title, keys: m.keys.split("").map(function (c) { return NAME[c]; }), mult: lv.mult, word: lv.word, n: lv.n};
      case "track":
        if (life.f.path === "kosen") return ch("⚙️", "高専に入った。どの学科で学ぶ？", ["機械・電気", "情報", "建築"], {big: 1});
        if (life.f.path === "tsushin") return ch("🗓️", "通信制の高校での毎日が始まった。\nこの道をえらぶ理由は、人それぞれ。きみは、何をいちばん大事にする？", ["好きなこと・夢と、両立する", "自分のペースで、じっくり学ぶ", "少ない人数の中で、少しずつ人とつながる", "はたらいて、社会を知る"], {big: 1});
        if (life.f.path === "teiji") return ch("🗓️", "定時制の高校での毎日が始まった。\nこの道をえらぶ理由は、人それぞれ。きみは、何をいちばん大事にする？", ["好きなこと・夢と、両立する", "自分のペースで、じっくり学ぶ", "少ない人数の中で、少しずつ人とつながる", "はたらいて、社会を知る"], {big: 1});
        return ch("📚", "高校生になった。どちらを中心に学ぶ？", ["文系（国語・社会・英語）", "理系（数学・理科）", "どちらも広く"], {big: 1});
      case "after18":
        if (life.f.path === "kosen") return ch("🧭", "18歳。高専は、あと2年ある。そのあとは？", ["高専を卒業して、はたらく", "高専から大学に編入する"], {big: 1});
        return ch("🧭", "18歳。卒業したら、どの道へ進む？", ["大学へ進む", "専門学校へ進む", "はたらく"], {big: 1});
      case "unipick": return ch("🎓", "どの学部で学ぶ？", W.WK_UNI.map(function (x) { return x[0]; }).concat(["6年制の学部（医・歯・薬・獣医）を受ける"]), {big: 1});
      case "u6pick": return ch("🩺", "どの学部を受ける？　（試験はルーレット）", W.WK_UNI6.map(function (x) { return x[0]; }));
      case "u6fail":
        // もう1年受け直すと、卒業が30歳をこえるときは、「受け直す」を出さない（12/29 チャットさんの点検：受け直しつづけると31歳になっていた）
        if (!u6again(life, m)) return ch("🌧️", "不合格だった。でも、力はへっていない。ねばり強さは、ふえた。\n（これ以上受け直すと、卒業が" + END + "歳をこえる）\nどうする？", ["別の学部をえらぶ", "それでも、めざしつづける（" + END + "歳のゴールは「めざしているとちゅう」になる）"]);
        return ch("🌧️", "不合格だった。でも、力はへっていない。ねばり強さは、ふえた。\nどうする？", ["別の学部をえらぶ", "1年、勉強をつづけて、もう一度受ける"]);
      case "senpick": return ch("🏫", "どの専門学校で学ぶ？", W.WK_SEN.map(function (x) { return x[0]; }), {big: 1});
      case "course": return ch("📋", m.sch + "。どの資格の課程で学ぶ？\n（資格ごとに、学ぶ課程が決まっている）", W.WK_COURSE[m.sch].map(function (x) { return x + "の課程"; }), {big: 1});
      case "workpick": return ch("💼", "どんなふうに、はたらき始める？", W.WK_WORK18.map(function (x) { return x[0]; }), {big: 1});
      case "marry": return ch("💍", "18歳になった。法律では、18歳から結婚できる。\nするか、しないか、いつするかは、自分で決めていい。", ["結婚する", "今はしない（いつか、するかもしれない）", "結婚はしないと決めている"], {big: 1});
      case "marry2": return ch("💍", "大人になって、あらためて考える。結婚は？", ["結婚する", "まだ決めない", "しない"], {big: 1});
      case "meet": var x = W.WK_MEET[m.x]; return {t: "event", ic: "🤝", text: "【思いがけない出会い】" + x[0] + "に出会った。\n" + x[1] + "\n（夢の候補に「" + x[2] + "」が入った）"};
      case "change":
        if (life.f.edu === "6") return ch("💭", "学ぶことが多くて、大変な毎日。きみは……", ["このまま、やりぬく", "少し休んで、また歩き出す"]);
        return ch("💭", "ある日、ふと思った。「やっぱり、これがやりたい」。\n道は、とちゅうで変えてもいい。", ["このまま進む", "別の学校に入り直す（2年、遠回りになる。でも、今までの経験は力として残る）"], {big: 1});
      case "repick": return ch("🔁", "どこに入り直す？", ["大学", "専門学校", "6年制の学部（医・歯・薬・獣医）"]);
      case "jobpick": return {t: "jobpick", ic: "🧭", first: !life.f.tried};
      case "jobfail": var o = []; if (life.age < END) o.push("1年、力をのばして、もう一度受ける"); o.push("ほかの仕事をえらぶ"); if (life.age >= END) o.push("この夢を、追いつづける"); return ch("🌧️", "「" + m.job.n + "」は、今回は不合格だった。\nでも、力はへっていない。ねばり強さは、ふえた。どうする？", o);
      case "workev": return {t: "event", ic: "💼", text: (m.friend ? "【中学の仲間】こまっていたとき、" + m.friend + "の仲間が、助けに来てくれた。「昔、助けてもらったからな」。" : "【" + (life.job ? life.job.n : "仕事") + "】" + W.WK_WORKEV[m.x][0])};
      case "goal": return {t: "goal"};
    }
    return {t: "end"};
  }

  /* ---------- 選んだ・進んだ ---------- */
  // idx：選んだ番号（出来事・はじまりのマスは 0）。ルーレットは roll（1〜100）を入れる。返すもの：{text, gains, pass?}
  function act(life, idx, rng, roll) {
    var m = life.q[life.i], r = {text: "", gains: []}, o, g;
    var add = function (gs, base) { r.gains = r.gains.concat(gain(life, gs, base)); };
    var count = function (n) { mulCombo(life, n); };
    switch (m.k) {
      case "intro": break;
      case "c":
        o = m.o[idx]; count(m.o.length);
        if (o[4] === "subj") { ins(life, [{k: "c", ic: "✏️", q: "どの教科を、のばす？", o: W.WK_SUBJ}]); break; }
        if (m.a) life.age = Math.min(END, Math.max(life.age, m.a));
        add(o[1]); r.text = o[2]; if (m.big) log(life, m.big, o[3] || o[0]);
        break;
      case "len":
        count(2);
        if (idx === 0) { var more = ev(rng, life.st, 3); ins(life, more); r.text = "寄り道の多い道をえらんだ。出来事が、3つふえた。"; life.f.detour = (life.f.detour || 0) + 1; }
        else { for (var j = life.q.length - 1; j > life.i; j--) if (life.q[j].k === "ev" && life.q[j].base) life.q.splice(j, 1); r.text = "まっすぐな道をえらんだ。早く、次の年代へ進める。"; }
        break;
      case "ev": add(m.x[1]); break;
      case "eng":
        if (m.ord[idx] === 0) { add("E2"); r.text = "通じた！　相手が、にっこり笑った。"; r.ok = true; }
        else { add("N1 U1"); r.text = "うまく言えなかった。正しくは「" + W.WK_ENG[m.qi][2] + "」。次は言える。"; r.ok = false; }
        break;
      case "club": count(W.WK_CLUBS.length); life.f.club = idx; add(W.WK_CLUBS[idx][1]); log(life, "中学の部活", W.WK_CLUBS[idx][2]); r.text = "新しい仲間ができた。この仲間は、ずっと先で、また会うことになる。";
        var cx = sample(rng, [0, 1, 2, 3, 4], 5); for (var c2 = life.i + 1; c2 < life.q.length; c2++) if (life.q[c2].k === "clubev") life.q[c2].x = cx.pop();
        break;
      case "clubev": var ce = W.WK_CLUBEV[m.x === undefined ? 0 : m.x], cl = W.WK_CLUBS[life.f.club || 0]; if (ce[1]) add(cl[1].replace(/2/g, "1")); add(ce[2]); break;
      case "after15": count(4);
        if (idx === 0) { life.f.path = "hs"; ins(life, [{k: "hspick"}]); }
        else if (idx === 1) { ins(life, [{k: "roul", ref: "kosen", id: "kosen", keys: "MRG", title: "高専の入学試験"}]); }
        /* 通信制・定時制（12/29 上村先生「はたらきながらとは限らない。最近多い道」「特に大阪では、どのような生徒が選択しているか調べて、うまく表現して」）
           調べたこと：通信制は全国で約31万人、高校生のおよそ10人に1人（文部科学省 学校基本調査 令和8年度）。えらぶ理由は、自分のペースで学びたい・
           好きなことや夢と両立したい・人の多い教室が合わなかった・体調に合わせたい・はたらきたい、など。大阪府の定時制は、夜だけでなく、昼・夕方・夜から
           時間をえらべる学校があり、はたらく人だけでなく、学校に行きづらかった経験のある人、日本語を学んでいる人など、いろいろな人が学んでいる（大阪府教育庁
           「府立高校改革グランドデザイン」令和7年3月）。ゲームでは「どんな人が行くか」と決めつけず、「何を大事にしてえらぶか」で書く。 */
        else if (idx === 2) { life.f.path = "tsushin"; life.f.school = "通信制の高校"; log(life, "中学を出てから", "通信制の高校"); add("D1 N1 A1"); r.text = "通信制の高校に進んだ。\n今、高校生のおよそ10人に1人が、この道をえらんでいる。\n学ぶ時間も、学ぶ場所も、自分で決める。時間の使い方は、きみしだいだ。"; }
        else { life.f.path = "teiji"; life.f.school = "定時制の高校"; log(life, "中学を出てから", "定時制の高校"); add("Y1 N1 L1"); r.text = "定時制の高校に進んだ。\n昼・夕方・夜から、自分に合う時間をえらんで通う。\n年れいも、生まれた国も、くらし方も、いろいろな仲間がいる。"; }
        break;
      case "hspick": count(W.WK_HS.length); ins(life, [{k: "roul", ref: "hs", id: "hs", x: idx, keys: W.WK_HS[idx][1], title: W.WK_HS[idx][0] + "の入学試験"}]); break;
      case "roul":
        var lv = level(life, m.keys, REF[m.ref]); r.roll = roll; r.pass = roll % lv.mult === 0; life.n++;
        if (m.id === "hs") {
          if (r.pass) { life.f.school = W.WK_HS[m.x][0]; add(W.WK_HS[m.x][2]); r.text = "合格！　" + life.f.school + "に進む。"; }
          else { life.f.school = "地元の高校"; add("Y1 O1 N2"); r.text = "不合格だった。地元の高校に進むことにした。\nそこで、一生の友だちに出会うことを、きみはまだ知らない。"; }
          log(life, "中学を出てから", life.f.school);
        } else if (m.id === "kosen") {
          if (r.pass) { life.f.path = "kosen"; life.f.school = "高専"; life.f.edu = "s"; enroll(life, "高専", 20); add("G2 M1 R1"); r.text = "合格！　高専に進む。5年間、技術を深く学ぶ。"; }
          else { life.f.path = "hs"; life.f.school = "地元の高校"; add("N2 U1 Y1"); r.text = "不合格だった。地元の高校に進むことにした。\nものづくりは、高校でも、そのあとでも、つづけられる。"; }
          log(life, "中学を出てから", life.f.school);
        } else if (m.id === "u6") {
          var u = W.WK_UNI6[m.x];
          if (r.pass) { life.f.edu = "6"; life.f.field = u[0]; add(u[2]); log(life, m.redo ? "入り直した" : "18歳から", u[0]); enroll(life, u[0], (m.redo ? 20 : 18) + 6 + (life.f.ron || 0)); r.text = "合格！　" + u[0] + "で、6年間学ぶ。" + (m.redo ? "\n（卒業は" + ((m.redo ? 20 : 18) + 6 + (life.f.ron || 0)) + "歳。遠回りだけれど、今までの経験は力として残る）" : ""); if (m.redo) life.f.redo = 1; }
          else { add("N1"); ins(life, [{k: "u6fail", x: m.x, redo: m.redo}]); r.text = ""; }
        } else if (m.id === "job") {
          life.f.tried = 1;
          if (r.pass) {
            life.job = m.job; life.f.ja = life.age; log(life, "えらんだ仕事", m.job.n); r.text = "合格！　「" + m.job.n + "」として、はたらき始める。" + (REQ[m.job.n] && REQ[m.job.n].note ? "\n（" + REQ[m.job.n].note + "）" : ""); if (life.f.wf === undefined) life.f.wf = life.age;
            var w = sample(rng, [0, 1, 2, 3, 4, 5], 2).map(function (x) { return {k: "workev", x: x}; });
            if (life.f.club !== undefined && life.f.club < 7) w.splice(1, 0, {k: "workev", friend: W.WK_CLUBS[life.f.club][2]});
            ins(life, w);   // このあと「大人の道（26〜30歳）」へ進み、30歳でゴール
          } else { add("N1", W.WK_BASE[5]); ins(life, [{k: "jobfail", job: m.job}]); }
        }
        break;
      case "track": var flex = life.f.path === "tsushin" || life.f.path === "teiji"; count(flex ? 4 : 3);
        var TR = life.f.path === "kosen" ? [["G3 R1 M1", "機械・電気科"], ["M2 G2 A1", "情報科"], ["M1 G2 A2", "建築科"]] : flex ? [["A2 C2", "好きなこと・夢と両立しながら"], ["K1 M1 S1 E1 N1", "自分のペースで学びながら"], ["Y2 D1 U1", "少しずつ人とつながりながら"], ["O1 L1 N1 G1", "はたらきながら"]] : [["K2 S2 E1", "文系"], ["M2 R2 G1", "理系"], ["K1 M1 S1 R1 E1", "文系も理系も"]];
        if (flex && idx === 3) life.f.wf = 15;   // はたらくことをえらんだときだけ、15歳からはたらいた年数に数える
        add(TR[idx][0]); log(life, "15〜18歳", TR[idx][1]); r.text = flex ? ["好きなことに使える時間が、たっぷりある。その分、自分で計画を立てる力が育つ。", "わかるところまでもどって、自分の速さで進む。それも、りっぱな学び方だ。", "あいさつから。ひとこと話すところから。少しずつ、安心できる人がふえていく。", "はたらいて、お金をもらう。学校とはちがう学びが、そこにある。"][idx] : "新しい毎日が始まった。"; break;
      case "after18":
        if (life.f.path === "kosen") { count(2); if (idx === 0) { life.age = 20; life.f.wf = 20; add("G2 N1", W.WK_BASE[5]); log(life, "18歳から", "高専を卒業して、はたらく"); r.text = "20歳で高専を卒業した。学んだ技術を、仕事で使う。"; } else { life.f.edu = "u"; life.f.field = "工学部（編入）"; enroll(life, "工学部", 22); add("G2 M2", W.WK_BASE[5]); log(life, "18歳から", "高専から大学に編入"); r.text = "20歳で高専を卒業して、大学の3年生に編入した。"; } break; }
        count(3); ins(life, [{k: idx === 0 ? "unipick" : idx === 1 ? "senpick" : "workpick"}]); break;
      case "unipick":
        count(W.WK_UNI.length + 1);
        if (idx >= W.WK_UNI.length) { ins(life, [{k: "u6pick", redo: m.redo}]); break; }
        life.f.edu = "u"; life.f.field = W.WK_UNI[idx][0]; enroll(life, W.WK_UNI[idx][0], m.redo ? 24 : 22); add(W.WK_UNI[idx][1], W.WK_BASE[5]); log(life, m.redo ? "入り直した" : "18歳から", W.WK_UNI[idx][0]); if (m.redo) life.f.redo = 1; r.text = W.WK_UNI[idx][0] + "で学び始めた。"; break;
      case "u6pick": count(4); ins(life, [{k: "roul", ref: "u6", id: "u6", x: idx, keys: W.WK_UNI6[idx][1], title: W.WK_UNI6[idx][0] + "の入学試験", redo: m.redo}]); break;
      case "u6fail": count(2);
        if (idx === 0) ins(life, [{k: "unipick", redo: m.redo}]);
        else if (!u6again(life, m)) { life.aim = {n: W.WK_UNI6[m.x][0]}; life.f.aimStudy = 1; life.f.aimTxt = "受験の勉強をつづけているところ"; add("N3 R2", W.WK_BASE[5]); log(life, "めざしている道", W.WK_UNI6[m.x][0] + "をめざして、勉強をつづける"); life.age = END; life.q.splice(life.i + 1, life.q.length, {k: "goal"}); r.text = "あきらめない。受かるまで、勉強をつづけると決めた。\n今までの勉強は、全部、力として残っている。"; }
        else { life.age++; life.f.ron = (life.f.ron || 0) + 1; add("R3 M1 N2", W.WK_BASE[5]); ins(life, [{k: "roul", ref: "u6", id: "u6", x: m.x, keys: W.WK_UNI6[m.x][1], title: W.WK_UNI6[m.x][0] + "の入学試験（2回目）", redo: m.redo}]); r.text = "1年、勉強をつづけた。力がのびた。"; }
        break;
      case "senpick": count(W.WK_SEN.length); life.f.edu = "s"; life.f.field = W.WK_SEN[idx][0]; add(W.WK_SEN[idx][1], W.WK_BASE[5]); if (m.redo) life.f.redo = 1;
        if (W.WK_COURSE[life.f.field]) { ins(life, [{k: "course", sch: life.f.field, redo: m.redo}]); break; }   // 課程をえらぶ学校
        enroll(life, life.f.field, m.redo ? 22 : 20); if (life.f.wf === undefined) life.f.wf = m.redo ? 22 : 20;
        log(life, m.redo ? "入り直した" : "18歳から", life.f.field); r.text = life.f.field + "で学び始めた。"; break;
      case "course": var cs = W.WK_COURSE[m.sch], yrs = m.sch === "看護・医療の学校" && cs[idx] !== "救急救命士" ? 3 : 2; count(cs.length);
        enroll(life, cs[idx] + "の課程", (m.redo ? 20 : 18) + yrs); enroll(life, m.sch, (m.redo ? 20 : 18) + yrs); if (life.f.wf === undefined) life.f.wf = (m.redo ? 20 : 18) + yrs;
        life.f.field = m.sch + "（" + cs[idx] + "の課程）"; log(life, m.redo ? "入り直した" : "18歳から", life.f.field); r.text = cs[idx] + "の課程で、" + yrs + "年間学ぶ。\n（資格ごとに課程が決まっている。ほかの資格を受けるには、その課程で学ぶ必要がある）"; break;
      case "workpick": count(3); if (life.f.wf === undefined) life.f.wf = 18; add(W.WK_WORK18[idx][1], W.WK_BASE[5]); log(life, "18歳から", W.WK_WORK18[idx][0]); r.text = "はたらきながら、たくさんのことを覚えていく。"; break;
      case "marry": count(3); life.f.m = ["yes", "later", "no"][idx]; add(["Y2", "U1 C1", "A1 N1"][idx]); log(life, "18歳の結婚", ["結婚した", "今はしない", "しないと決めた"][idx]); r.text = ["大切な人と、いっしょに歩いていく。", "今は、自分の道を進む。いつか、そのときが来たら考える。", "1人で歩く人生も、自分でえらんだ、すてきな道だ。"][idx]; break;
      case "marry2": count(3); life.f.m = ["yes", "later", "no"][idx]; add(["Y2", "C1 U1", "A1 N1"][idx]); if (idx !== 1) log(life, "結婚", ["結婚した", "", "しないと決めた"][idx]); r.text = ["大切な人と、いっしょに歩いていく。", "あせらなくていい。自分のペースで決めればいい。", "1人で歩く人生も、自分でえらんだ、すてきな道だ。"][idx]; break;
      case "meet": var mt = W.WK_MEET[m.x]; add(mt[3]); life.f.meet.push(mt[2]); break;
      case "change": count(2);
        if (life.f.edu === "6") { add(idx === 0 ? "N2 C1" : "Y1 D1 N1"); r.text = idx === 0 ? "つらい日も、机に向かった。" : "休んだら、また歩き出せた。休むことも、大事な力だ。"; break; }
        if (idx === 0) { add("N1 C1"); r.text = "今の道を、まっすぐ進むと決めた。"; }
        else { add("U2"); ins(life, [{k: "repick"}]); r.text = "遠回りをえらんだ。今までの経験は、消えない。"; }
        break;
      case "repick": count(3); ins(life, [{k: idx === 0 ? "unipick" : idx === 1 ? "senpick" : "u6pick", redo: 1}]); break;
      case "jobpick": break;   // 仕事は chooseJob() でえらぶ
      case "jobfail":
        o = view(life).o[idx]; count(2);
        if (/もう一度/.test(o)) { life.age++; add(m.job.s.split("").map(function (c) { return c + "3"; }).join(" ")); ins(life, [{k: "roul", ref: "job", id: "job", job: m.job, keys: m.job.s, title: "「" + m.job.n + "」の試験・面接（もう一度）"}]); r.text = "1年間、力をのばした。前より、合格しやすくなっているかもしれない。"; }
        else if (/ほかの仕事/.test(o)) ins(life, [{k: "jobpick"}]);
        else { life.aim = m.job; ins(life, [{k: "goal"}]); }
        break;
      case "workev": add(m.friend ? "Y1 L1" : W.WK_WORKEV[m.x][1]); break;
      case "goal": life.done = true; life.age = END; return r;
    }
    life.i++;
    if (life.i >= life.q.length) nextStage(life, rng);
    // 出会いのマスは、だれに会うかを、そのマスに来たときに決める
    var nx = life.q[life.i]; if (nx && nx.k === "meet" && nx.x === undefined) nx.x = Math.floor(rng() * W.WK_MEET.length);
    return r;
  }

  /* ---------- 仕事 ---------- */
  function allJobs() {
    return W.WK_JOBS.map(function (j) { return {n: j.n, s: j.s, c: j.c, p: j.p, l: j.l}; })
      .concat(W.WK_ROLES.map(function (j) { return {n: j.n, s: j.s, c: "会社や団体の中の仕事", p: j.d}; }))
      .concat(W.WK_TV.map(function (j) { return {n: "テレビ局：" + j.n, s: j.s, c: "テレビ局の仕事", p: j.d}; }));
  }
  function info(life, j) { var lv = level(life, j.s, REF.job), st = status(life, j.n); return {n: j.n, s: j.s, c: j.c, p: j.p, l: j.l, mult: lv.mult, word: lv.word, cnt: lv.n, ok: st.ok, years: st.years, late: !!st.late, byExp: !!st.byExp, needTxt: st.txt || "", note: st.note || "", keys: j.s.split("").map(function (c) { return NAME[c]; })}; }
  // 候補：力に合うもの5つ＋出会いの夢＋力がまだ小さいもの。まぜて出す（10こくらい）
  function cands(life, rng) {
    var all = allJobs().map(function (j) { return info(life, j); });
    var by = all.slice().sort(function (a, b) { return val(life, b.s) - val(life, a.s); });
    var out = [], has = {}, put = function (j, tag) { if (j && !has[j.n] && out.length < 10) { has[j.n] = 1; j.tag = tag; out.push(j); } };
    by.slice(0, 5).forEach(function (j) { put(j, "力に合う"); });
    life.f.meet.forEach(function (n) { put(all.filter(function (j) { return j.n === n || j.n === "テレビ局：" + n; })[0], "出会いから"); });
    sample(rng, by.slice(Math.floor(by.length / 2)), 6).forEach(function (j) { put(j, "新しい挑戦"); });
    sample(rng, by.slice(5, 30), 4).forEach(function (j) { put(j, "力に合う"); });
    return sample(rng, out, out.length);
  }
  function company(life, ii, ri) { var a = W.WK_IND[ii], b = W.WK_ROLES[ri], s = b.s; a.s.split("").forEach(function (c) { if (s.indexOf(c) < 0) s += c; }); var co = a.co[(ii + ri) % a.co.length]; return info(life, {n: co + "（" + a.n + "）の" + b.n.replace(/（.*$/, ""), s: s, c: "会社員", p: b.d}); }
  // 仕事をえらぶ。受けるための課程や経験が足りないときは、go=true で「学ぶ／経験をつむ」を選んだことになる。
  // 30歳までに終わらないときは、試験には進まず、「めざして学んでいるとちゅう」のゴールになる。
  function chooseJob(life, j, rng, go) {
    var job = {n: j.n, s: j.s}, r = {text: "", gains: []}, st = status(life, j.n);
    mulCombo(life, 10);
    if (!st.ok) {
      if (!go) return {needRedo: true, needTxt: st.txt, years: st.years, late: st.late};
      var up = job.s.split("").map(function (c) { return c + Math.min(6, st.years + 1); }).join(" ");
      if (st.late) {
        var left = END - life.age; life.aim = job; life.f.aimStudy = 1; life.f.aimTxt = st.byExp ? "経験をつんでいるところ" : "学んでいるところ";
        r.gains = gain(life, job.s.split("").map(function (c) { return c + Math.max(1, left); }).join(" "));
        log(life, "めざす道", "「" + job.n + "」をめざして、" + (st.byExp ? "経験をつみ始めた" : st.way + "で学び始めた"));
        life.age = END; life.q[life.i] = {k: "goal"};
        r.text = "「" + job.n + "」になるには、" + st.txt + "ことが必要。" + END + "歳までには終わらない。\nそれでも、めざして歩き始めた。"; r.goal = true; return r;
      }
      life.age += st.years; r.gains = gain(life, up);
      if (!st.byExp) { var rq = REQ[j.n]; if (rq.f) enroll(life, st.way, life.age - (rq.ex || 0)); else life.f.edu = rq.edu === "u" && life.f.edu !== "6" ? "u" : (life.f.edu === "h" ? "s" : life.f.edu); life.f.redo = 1; }
      log(life, st.byExp ? "経験をつんだ" : "学び直した", "「" + job.n + "」をめざして、" + st.years + "年、" + (st.byExp ? "はたらいて経験をつんだ" : st.way + "などで学んだ"));
      r.text = st.years + "年間、" + (st.byExp ? "はたらいて経験をつんだ。" : "学んだ。") + "遠回りしたぶん、力がのびた。";
    }
    life.q.splice(life.i, 1, {k: "roul", ref: "job", id: "job", job: job, keys: job.s, title: "「" + job.n + "」の試験・面接"});
    return r;
  }
  /* ---------- ゴール ---------- */
  function goal(life) {
    var top = SOFT.slice().sort(function (a, b) { return life.s[b] / TYPEMED[b] - life.s[a] / TYPEMED[a]; }), best = KEYS.slice().sort(function (a, b) { return life.s[b] - life.s[a]; });
    var t = W.WK_TYPE[top[0]], total = 0; KEYS.forEach(function (k) { total += life.s[k]; });
    var combo = "1"; try { combo = String(BigInt(life.combo || "1")); } catch (e) {}
    var big = combo.length > 20 ? "0が" + (combo.length - 1) + "こもならぶ数" : combo.length > 16 ? "約" + combo.slice(0, combo.length - 16) + "京通り" : combo.length > 12 ? "約" + combo.slice(0, combo.length - 12) + "兆通り" : combo.length > 8 ? "約" + combo.slice(0, combo.length - 8) + "億通り" : Number(combo).toLocaleString("ja-JP") + "通り";
    return {type: t[0], ic: t[1], grew: NAME[top[0]], aimTxt: life.f.aimTxt || "", job: life.job ? life.job.n : null, aim: life.aim ? life.aim.n : null, study: !!life.f.aimStudy, top3: best.slice(0, 3).map(function (k) { return [NAME[k], life.s[k]]; }), total: total, combo: big, log: life.log, m: life.f.m, tries: life.n};
  }
  var api = {KEYS: KEYS, NAME: NAME, REF: REF, newLife: newLife, view: view, act: act, cands: cands, allJobs: allJobs, info: info, company: company, chooseJob: chooseJob, goal: goal, level: level, val: val, need: need, status: status, REQ: REQ};
  W.WKL = api;
  if (typeof module !== "undefined") module.exports = api;
})(typeof window !== "undefined" ? window : global);
