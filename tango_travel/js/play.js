/* =========================================================
   単語トラベル コインで使えるもの（単語を使わない、ごほうびのゲームなど）
   ポイントを使って遊ぶ。旅は進まない。ハイスコアを記録。
   ========================================================= */
const Play = (() => {
  const G = "img/game/";
  let timers = [], raf = 0, alive = false;
  const every = (f, ms) => { const t = setInterval(f, ms); timers.push(t); return t; };
  const later = (f, ms) => { const t = setTimeout(f, ms); timers.push(t); return t; };
  const stop = () => { alive = false; timers.forEach(t => { clearTimeout(t); clearInterval(t); }); timers = []; cancelAnimationFrame(raf); document.onkeydown = null; };
  const rnd = (a, b) => a + Math.random() * (b - a);

  const LIST = [
    {id: "mole", ic: "🔨", name: "もぐらたたき", desc: "出てきたもぐらをどんどんたたこう", bg: "game_mole_bg"},
    {id: "meteor", ic: "☄️", name: "隕石シューティング", desc: "タップで隕石をこわして町を守ろう", bg: "game_meteor_bg"},
    {id: "rocket", ic: "🚀", name: "ロケット宇宙旅行", desc: "星を集めて、隕石をよけて、宇宙の奥へ", bg: "game_rocket_bg3"},
    {id: "hanabi", ic: "🎆", name: "花火タップ", desc: "いちばん高いところでタップして大きな花火に", bg: "game_hanabi_bg"},
    {id: "race", ic: "🏎️", name: "連打レース", desc: "左右のペダルを交互に連打！", bg: "game_race_bg"},
    {id: "block", ic: "🧱", name: "ジェリーブロック", desc: "ブロックをそろえて消そう", bg: "game_puzzle_bg"},
    {id: "cities", ic: "🃏", name: "都市の神経衰弱", desc: "旅した都市の絵をそろえよう", bg: "game_memory_table"}
  ];
  const hi = id => (TT.get().hi || {})[id] || 0;
  function setHi(id, sc) { const s = TT.get(); s.hi = s.hi || {}; const best = sc > (s.hi[id] || 0); if (best) { s.hi[id] = sc; TT.save(); } return best; }

  /* ---------- コインで使えるもの（ぜんぶ・ゲーム・音楽・本） ---------- */
  let tab = "all", mus = null, musId = null;
  // 作品へ行く前に、もどったらこの一覧に帰れるよう印をつけておく
  function leave(href) { try { sessionStorage.setItem("tt_back", "play:" + tab); } catch (e) {} location.href = href; }
  const TABS = [["all", "ぜんぶ"], ["game", "🎮 ゲーム"], ["music", "🎵 音楽"], ["book", "📚 本"]];
  const dayDiff = (a, b) => Math.round((new Date(b + "T00:00:00") - new Date(a + "T00:00:00")) / 864e5);
  function items() {
    const catalog = window.TT_CATALOG || [];
    const legacyDates = new Map(catalog.filter(x => x.type === "music" && x.src).map(x => [x.id, x.added]));
    const base = catalog.map((x, i) => {
      if (x.type === "music") return null; // 音楽は曲の一覧だけを使い、入口や旧カードを重ねない。
      if (x.from && !TT.isTester() && new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10) < x.from) return null; // 12/31 from：その日（日本時間）までは、生徒に出さない（レオ・キラと話そう＝1/1 から）。先生の確認用番号には出す
      if (x.teacherOnly && !TT.isTester()) return null; // 12/31 teacherOnly：先生の確認用番号のときだけ出す（生徒には、いつになっても出ない）
      if (x.shelf) return null; // 12/20 東海道五十七次は、カードではなく上の「巻の棚」に出す（棚からは交換しない。巻のページで値段を見て交換）
      if (!x.builtin) return Object.assign({k: i}, x);
      const g = LIST.find(y => y.id === x.id); if (!g) return null;
      return Object.assign({k: i, title: g.ic + " " + g.name, desc: g.desc, img: G + g.bg + ".webp", hiTxt: "ハイスコア " + hi(g.id)}, x);
    }).filter(Boolean);
    const songs = Array.isArray(window.SONGS) ? window.SONGS : [];
    return base.concat(songs.map((s, i) => {
      if (!s || !s.id || !s.title || !s.file || !s.img) return null;
      return {k: catalog.length + i, id: s.id, type: "music", song: true,
        legacy: !!s.legacy, rw: s.legacy ? null : s.id, kind: "音楽", title: "🎵 " + s.title,
        img: "rewards/music/" + s.img, added: s.added || legacyDates.get(s.id) || "2026-12-07"};
    }).filter(Boolean));
  }
  const RWok = x => x.rw && window.RW && RW.ITEMS[x.rw];
  const owns = (s, x) => RWok(x) ? (RW.ITEMS[x.rw].kind === "own" && RW.owns(x.rw)) : TT.isTester() ? x.type !== "game" : x.type === "music" ? !!(s.music || {})[x.id] : x.type === "book" ? !!((x.manga ? s.manga : s.books) || {})[x.id] : false;
  function price(x) { const C = TT.C; if (RWok(x)) return RW.ITEMS[x.rw].cost; if (x.cost) return x.cost;   /* 作品ごとの値段（東海道五十七次：第1巻100・第2巻から1000） */ if (x.song && !x.legacy) return 100; return x.type === "game" ? (C.GAME_COST || 120) : x.type === "music" ? (C.MUSIC_COST || 50) : (C.BOOK_COST || 30); }
  function menu(t) {
    stop(); stopMusic(); SND.play("title");
    if (typeof t === "string") tab = t;
    if (tab === "music") {
      tab = "all"; // 音楽ページから戻ったときに同じページへ再移動しない
      return leave("rewards/music/index.html?deck=morning-20261208-all");
    }
    const s = TT.get(); const today = TT.today();
    const list = items().filter(x => tab === "all" || x.type === tab)
      .sort((a, b) => (a.soon ? 1 : 0) - (b.soon ? 1 : 0) || (a.added < b.added ? 1 : a.added > b.added ? -1 : a.k - b.k));
    const coin = n => `<span class="cost"><img src="img/ui/ui_coin.webp">${n}</span>`;
    const card = x => {
      const isNew = !x.soon && dayDiff(x.added, today) >= 0 && dayDiff(x.added, today) < 14;
      const own = owns(s, x);
      const left = RWok(x) && RW.ITEMS[x.rw].kind === "plays" ? (TT.isTester() ? 99 : RW.plays(x.rw)) : -1;
      const tag = x.soon ? "" : x.free ? `<span class="cost" style="color:#1d6b40;padding:3px 10px">無料</span>` : left > 0 ? `<span class="cost" style="color:#1d6b40;padding:3px 10px">${TT.isTester() ? "遊べる" : "のこり" + left + "回"}</span>` : left === 0 ? `<span class="cost"><img src="img/ui/ui_coin.webp">${price(x)}<small style="font-size:11px;margin-left:2px">${RW.ITEMS[x.rw].n}回</small></span>` : own ? `<span class="cost" style="color:#1d6b40;padding:3px 10px">${x.type === "music" ? "聞ける" : x.kind === "楽器" ? "使える" : "読める"}</span>`
        : x.ticket ? `<span class="cost"><img src="img/ui/ui_coin.webp">${price(x)}<small style="font-size:11px;margin-left:2px">5回</small></span>` : coin(price(x));
      const sub = x.soon ? "準備中" : x.freeTxt ? x.freeTxt : x.hiTxt ? x.hiTxt : left >= 0 ? (left > 0 ? "" : "1回の交換で" + RW.ITEMS[x.rw].n + "回遊べる") : x.type === "game" ? (x.ticket ? "1回の交換で5回" : "1回ごと") : own ? "" : "1回交換すれば何回でも";
      return `<button class="pcard${x.soon ? " soon" : ""}" data-c="${x.k}" style="background-image:url(${esc(x.img)})${x.bg ? ";" + esc(x.bg) : ""}">${tag}
        ${isNew ? `<span class="newtag">NEW</span>` : ""}
        <span class="pt">${x.kind ? `<small style="font-weight:800">${esc(x.kind)}</small>` : ""}<b>${esc(x.title)}</b><small>${esc(x.desc || "")}</small>${sub ? `<i>${esc(sub)}</i>` : ""}</span></button>`;
    };
    const hint = {all: "新しいものほど左上に並びます。", game: "ゲームは、1回の交換で決まった回数だけ遊べます（カードに回数が出ます）。", music: "音楽は1回交換すれば、何回でも聞けます。", book: "本・漫画・絵本は1回交換すれば、何回でも読めます。"}[tab];
    show(`${TT.isTester() ? `<div class="msg" style="background:#e6f7ee;color:#1d6b40;font-weight:800;margin-bottom:6px">先生の確認用の番号（${esc(String(TT.curNum()))}）です。コインを使わずに、全部ためせます。</div>` : ""}<div class="bar"><button class="back" onclick="showHome()">← もどる</button><div class="t">コインで使えるもの</div><span class="chip"><img src="img/ui/ui_coin.webp">${s.points}</span>${sndBtn()}</div>
      <div class="tabs">${TABS.map(([id, name]) => `<button class="tab${tab === id ? " on" : ""}" data-tab="${id}" aria-pressed="${tab === id}">${name}</button>`).join("")}</div>
      <div id="ttHoursNote" class="msg" style="background:#fff4d6;color:#5a3d00;border:2px solid #f0a919;font-weight:800;margin:8px 0 4px;line-height:1.6"${hoursOn() ? "" : " hidden"}>⏰ 平日の昼間（8時30分〜15時40分）は、コインの交換とゲームはできません。本や音楽など交換ずみのものは、いつでも使えます。<br>（今は使えない時間です）</div>
      <div class="hint">${hint}</div>
      ${s.points > 2000 ? `<div id="coinTipLine" style="font-size:13px;line-height:20px;height:20px;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;color:#8a6d2b;font-weight:700;margin:2px 0 0">🪙 コインがたまってきたね。交換してみませんか？</div>` : "" /* 12/31 上村先生：2,000をこえたときの案内は、交換所の中だけ・小さな1行（高さ20px。画面が広くても大きくしない）。ホームの大きなカードは やめた */}
      ${tab === "music" && items().some(x => x.type === "music" && x.src && owns(s, x)) ? `<button class="btn green" id="player" style="margin:8px 0 0">🎧 コインで交換した音楽を聴く</button>` : ""}
      ${tab === "all" || tab === "book" ? `<div id="tkShelf">${tkShelf(s)}</div>` : ""}
      <div class="playgrid">${list.map(card).join("")}</div>
      <div class="center"><a class="cr" href="about.html">© 豊中市立第十七中学校　作品の著作権と利用について</a></div>`);
    document.querySelectorAll("[data-tab]").forEach(b => b.onclick = () => menu(b.dataset.tab));
    if ($("player")) $("player").onclick = () => player();
    document.querySelectorAll("[data-c]").forEach(b => b.onclick = () => use(items().find(x => x.k === +b.dataset.c)));
    tkWire(); tkLoad();
  }
  /* ---------- 12/20 上村さん：漫画「漢字トラベル 東海道五十七次」の巻の棚（第1〜6巻） ----------
     ・公開している話は books/tokaido/eps.js から数える（読みこむまでは下の TK_VOLS の初めの値で出す）。
     ・ここではコインを使わない。押すと、その巻のページ（books/tokaido/index.html?v=巻）へ。値段の表示と交換の確認は、今までどおり巻のページで。
     ・読める話がない巻は「制作中です」で押せない。未公開の話を読めるとは書かない。 */
  const TK_VOLS = [{id: "tokaido-v1", n: 1, cost: 100, from: 1, to: 10, pub: 10}, {id: "tokaido-v2", n: 2, cost: 1000, from: 11, to: 20, pub: 2},
    {id: "tokaido-v3", n: 3, cost: 1000, from: 21, to: 30, pub: 0}, {id: "tokaido-v4", n: 4, cost: 1000, from: 31, to: 40, pub: 0},
    {id: "tokaido-v5", n: 5, cost: 1000, from: 41, to: 50, pub: 0}, {id: "tokaido-v6", n: 6, cost: 1000, from: 51, to: 57, pub: 0}];
  function tkVols() {
    const D = window.TOKAIDO; if (!D || !Array.isArray(D.vols) || !D.eps) return TK_VOLS.map(v => Object.assign({}, v, {last: v.from + v.pub - 1}));
    return D.vols.map(v => { let pub = 0, last = 0; for (let n = v.from; n <= v.to; n++) if (D.eps[n]) { pub++; last = n; } return {id: v.id, n: v.n, cost: v.cost, from: v.from, to: v.to, pub, last}; });
  }
  function tkShelf(s) {
    const books = (s && s.books) || {};
    const vols = tkVols().map(v => {
      const ready = v.pub > 0, own = TT.isTester() || !!books[v.id], full = v.pub >= v.to - v.from + 1;
      const eps = !ready ? "" : full ? `第${v.from}〜${v.to}話` : v.pub === 1 ? `第${v.from}話公開中` : `第${v.from}〜${v.last}話公開中`;
      const more = ready && !full ? `<small style="display:block;color:#7b4fc9">続きは制作中</small>` : "";
      const tag = !ready ? `<span style="color:#888">制作中です</span>` : own ? `<span style="color:#1d6b40">読める</span>` : `<span style="color:#c0392b">🪙 ${v.cost.toLocaleString()}コイン</span>`;
      return `<button class="tkvol" data-tkv="${v.n}"${ready ? "" : " disabled"} style="border:2px solid ${ready ? "#7b4fc9" : "#ccc"};background:${ready ? "#fff" : "#f2f2f2"};border-radius:12px;padding:8px 6px;text-align:center;line-height:1.35;font-size:13px;font-weight:800;${ready ? "cursor:pointer" : "opacity:.7"}">
        <b style="display:block;font-size:17px;color:${ready ? "#2a1a4a" : "#888"}">第${v.n}巻</b>${eps ? `<small style="display:block">${eps}</small>` : ""}${more}${tag}</button>`;
    }).join("");
    return `<div class="card" style="margin:10px 0 0;padding:10px 12px;border:3px solid #7b4fc9;background:#fbf8ff;text-align:left">
      <div style="display:flex;gap:10px;align-items:center;margin-bottom:8px"><img src="books/tokaido/art/cover.webp" alt="" style="width:92px;border-radius:8px;flex:0 0 auto">
        <div><small style="font-weight:800;color:#7b4fc9">漫画</small><div style="font-size:19px;font-weight:900;color:#2a1a4a;line-height:1.3">漢字トラベル 東海道五十七次</div><small style="font-weight:700">5人の東海道の旅。巻をえらんでね（交換は巻のページで）</small></div></div>
      <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(96px,1fr));gap:6px">${vols}</div></div>`;
  }
  function tkWire() { document.querySelectorAll("[data-tkv]").forEach(b => b.onclick = () => { if (!b.disabled) leave("books/tokaido/index.html?v=" + b.dataset.tkv); }); }
  let tkTried = false;
  function tkLoad() {
    if (window.TOKAIDO || tkTried) return; tkTried = true;
    const sc = document.createElement("script"); sc.src = "books/tokaido/eps.js?d=" + TT.today();   // 1日1回は新しい公開状況を読む
    sc.onload = () => { const el = document.getElementById("tkShelf"); if (el) { el.innerHTML = tkShelf(TT.get()); tkWire(); } };
    document.head.appendChild(sc);
  }
  // 2026-12-14 授業時間の黄色い案内：平日8:30〜15:40（TTLock.quiet と同じ判定）だけ表示。開いたままでも1分ごとに切り替える。表示だけで、交換・ゲームの判定は変えない
  function hoursOn() { try { return !!(window.TTLock && TTLock.quiet()); } catch (e) { return false; } }
  function hoursSync() { const el = document.getElementById("ttHoursNote"); if (el) el.hidden = !hoursOn(); }
  setInterval(hoursSync, 30 * 1000);
  document.addEventListener("visibilitychange", () => { if (!document.hidden) hoursSync(); });
  window.addEventListener("pageshow", hoursSync);
  function ask(text, ok) {
    const o = overlay(`<div class="h1" style="font-size:20px">${text}</div>
      <button class="btn gold" id="yes">はい</button><button class="btn gray" id="no">やめる</button>`);
    let done = false;
    o.querySelector("#yes").onclick = () => { if (done) return; done = true; o.remove(); ok(); };
    o.querySelector("#no").onclick = () => o.remove();
  }
  const short = () => { if ((function(){try{return !!(window.TTLock&&TTLock.justBlocked&&TTLock.justBlocked());}catch(e){return false;}})()) return; pop("コインが足りません", "#e04f4f"); };   // 昼間に止めたときは「足りません」を出さない
  function use(x) {
    if (!x || x.soon) return;
    if (x.study) { try { sessionStorage.setItem("tt_kfrom", "play"); } catch (e) {} return leave(x.href); }   // ことばの部屋：無料の勉強なので、いつでも開く
    if (x.song) return leave("rewards/music/index.html?deck=morning-20261208-all&song=" + encodeURIComponent(x.id));
    const s = TT.get();
    if (RWok(x)) return useRW(x);
    if (x.builtin) {
      try { if (window.TTLock && TTLock.quiet()) { TTLock.show(TTLock.guardMessage); return; } } catch (e) {}
      const g = LIST.find(y => y.id === x.id);
      if (!TT.spend(price(x), "ゲーム：" + g.name)) return short();
      return start(g);
    }
    if (x.type === "music" && x.free && x.href) return leave(x.href);
    if (x.type === "game") {
      try { if (window.TTLock && TTLock.quiet()) { TTLock.show(TTLock.guardMessage); return; } } catch (e) {}   // 平日の昼間はゲームを開かない（お知らせの窓）
      if (x.ticket || x.free || x.selfpay) { leave(x.href); return; }   // 夜明けまで・人生 分かれ道ゲーム：ゲームの中で交換する（selfpay：カードの値段は cost のまま出す）
      return ask(`${price(x)}コインを使って<br>「${esc(x.title.replace(/^[^\p{L}\p{N}「]+\s*/u, ""))}」で遊びますか？`, () => {
        if (!TT.spend(price(x), "ゲーム：" + x.title.replace(/^[^\p{L}\p{N}「]+\s*/u, ""))) return short();
        leave(x.href);
      });
    }
    const open = () => {
      if (x.type === "music") return player(x.id);
      if (x.manga) { const e = Manga.EPISODES.find(e => e.id === x.id); if (e) Manga.read(e); return; }
      leave(x.href);
    };
    if (owns(s, x)) return open();
    const what = x.type === "music" ? "音楽" : x.kind || "本";
    const qt = t => /「/.test(t) ? esc(t) : "「" + esc(t) + "」";
    ask(`${price(x)}コインを使って<br>${what}${qt(x.title.replace(/^[^\p{L}\p{N}「]+\s*/u, "").replace(/^(漫画|絵本)/, ""))}を交換しますか？<div class="hint" style="margin-top:6px">1回交換すれば、何回でも${x.type === "music" ? "聞けます" : "読めます"}。</div>`, () => {
      const st = TT.get();
      if (owns(st, x)) return open();
      if (!TT.spend(price(x), (x.type === "music" ? "音楽：" : what + "：") + x.title.replace(/^[^\p{L}\p{N}「]+\s*/u, ""))) return short();
      const box = x.type === "music" ? "music" : x.manga ? "manga" : "books";
      st[box] = st[box] || {}; st[box][x.id] = TT.today(); TT.save();
      open();
    });
  }
  /* ---------- ごほうび作品（街に明かりをつける・なくしもの博物館・87階の展望室） ---------- */
  let rwBusy = false;
  function useRW(x) {
    const it = RW.ITEMS[x.rw], name = x.title.replace(/^[^\p{L}\p{N}「]+\s*/u, "");
    // 12/25 上村先生：全部のゲームを「1回の交換で10回」に。中のゲーム（もぐらたたき など）は、始めるたびに1回へらす
    const go = () => { if (x.builtin) { const g = LIST.find(y => y.id === x.id); RW.finish(x.rw); if (!RW.start(x.rw).ok) return menu(); return start(g); } leave(x.href); };
    // 平日の昼間はゲームを開かない（今までどおり：中のゲーム・ソーラーダッシュ。レストランも同じ）。のこり回数があっても開かない
    if (x.builtin || x.rw === "solar" || x.rw === "restaurant") { try { if (window.TTLock && TTLock.quiet()) { TTLock.show(TTLock.guardMessage); return; } } catch (e) {} }
    if (it.kind === "own" && RW.owns(x.rw)) return go();
    if (it.kind === "plays" && (RW.plays(x.rw) > 0 || TT.isTester())) return go();
    const text = it.kind === "plays"
      ? `${it.cost}コインで<br>「${esc(name)}」を<b>${it.n}回</b>遊べます。コインで交換しますか？<div class="hint" style="margin-top:6px">回数は、ゲームを始めたときに1回ずつへります。</div>`
      : `${it.cost}コインを使って<br>「${esc(name)}」を交換しますか？<div class="hint" style="margin-top:6px">1回交換すれば、何回でも${x.kind === "特別な体験" ? "入れます" : x.kind === "楽器" ? "使えます" : "読めます"}。</div>`;
    ask(text, () => {
      if (rwBusy) return; rwBusy = true;
      const r = RW.buy(x.rw); rwBusy = false;
      if (!r.ok) { if (!r.locked) pop(/足りません/.test(r.msg || "") ? "コインが足りません" : r.msg, "#e04f4f"); return menu(); }
      go();
    });
  }
  /* ---------- 音楽プレーヤー（交換した曲だけ） ---------- */
  function stopMusic() { if (mus) { mus.pause(); mus = null; } musId = null; }
  function player(first) {
    stop(); SND.stop(); stopMusic();
    const s = TT.get(); const mine = items().filter(x => x.type === "music" && x.src && owns(s, x));
    show(`<div class="bar"><button class="back" id="mback">← もどる</button><div class="t">🎧 音楽</div><span class="chip"><img src="img/ui/ui_coin.webp">${s.points}</span></div>
      <div class="hint">曲を押すと流れます。もう一度押すと止まります。</div>
      <div class="playgrid">${mine.map(x => `<button class="pcard" data-m="${x.id}" style="background-image:url(${esc(x.img)})"><span class="cost" style="padding:3px 10px" id="st_${x.id}">▶</span>
        <span class="pt"><b>${esc(x.title)}</b><small>${esc(x.desc)}</small></span></button>`).join("")}</div>`);
    $("mback").onclick = () => { stopMusic(); menu("music"); };
    const mark = id => mine.forEach(x => { const e = $("st_" + x.id); if (e) e.textContent = x.id === id ? "■ 停止" : "▶"; });
    const play = id => {
      const x = mine.find(y => y.id === id); if (!x) return;
      if (mus && musId === id) { stopMusic(); return mark(null); }
      stopMusic(); mus = new Audio(x.src); musId = id; mus.loop = true; mus.play().catch(() => {}); mark(id);
    };
    document.querySelectorAll("[data-m]").forEach(b => b.onclick = () => play(b.dataset.m));
    if (first) play(first);
  }
  function frame(g, inner) {
    show(`<div class="bar"><button class="back" id="pq">× やめる</button><div class="t">${g.ic} ${esc(g.name)}</div><span class="chip">ハイスコア ${hi(g.id)}</span></div>
      <div class="stage" id="stage" style="background-image:url(${G}${g.bg}.webp)">${inner}</div>`);
    $("pq").onclick = () => { stop(); menu(); };
  }
  function end(g, score, unit) {
    if (!alive) return; stop();
    const best = setHi(g.id, score); SND.fan();
    const rid = "bi_" + g.id; RW.finish(rid);
    const lf = RW.plays(rid), it = RW.ITEMS[rid];
    const again = TT.isTester() ? "もう一度" : lf > 0 ? `もう一度（のこり${lf}回）` : `もう一度（${it.cost}コインで${it.n}回）`;
    const o = overlay(`<img src="img/ui/ui_${best ? "trophy" : "star"}.webp" style="width:110px"><div class="h1">${best ? "ハイスコア更新！" : "おしまい！"}</div>
      <div class="big">${score}${unit || ""}</div><div class="hint">ハイスコア ${hi(g.id)}${unit || ""}</div>
      <button class="btn gold" id="pa">${again}</button><button class="btn gray" id="pm">もどる</button>`);
    o.querySelector("#pa").onclick = () => {
      o.remove();
      try { if (window.TTLock && TTLock.quiet()) { TTLock.show(TTLock.guardMessage); return menu(); } } catch (e) {}   // 「もう一度」も、平日の昼間は開かない
      if (TT.isTester() || RW.plays(rid) > 0) { RW.finish(rid); if (!RW.start(rid).ok) return menu(); return start(g); }
      const r = RW.buy(rid);
      if (!r.ok) { if (!r.locked) pop(/足りません/.test(r.msg || "") ? "コインが足りません" : r.msg, "#e04f4f"); return menu(); }
      RW.finish(rid); RW.start(rid); start(g);
    };
    o.querySelector("#pm").onclick = () => { o.remove(); menu(); };
  }
  const hud = (l, r) => `<div class="hud"><span id="hl">${l}</span><span id="hr">${r}</span></div>`;
  function start(g) { stop(); alive = true; ({mole, meteor, rocket, hanabi, race, block, cities})[g.id](g); }

  /* ---------- もぐらたたき ---------- */
  function mole(g) {
    const HOLES = [[23.8, 56.6], [50.8, 56.6], [77.7, 56.6], [21.5, 80.3], [51.1, 80.4], [81.4, 80.3]];
    frame(g, hud("⏱ 30", "0 点") + `<div id="ml"></div>`);
    let t = 30, sc = 0;
    const up = () => {
      if (!alive) return;
      const free = [0, 1, 2, 3, 4, 5].filter(i => !document.querySelector(`.mole[data-h="${i}"]`)); if (!free.length) return;
      const h = free[Math.random() * free.length | 0]; const [x, y] = HOLES[h]; const gold = Math.random() < .15;
      const m = document.createElement("button"); m.className = "mole"; m.dataset.h = h;
      m.style.cssText = `left:${x}%;top:${y + 2}%;width:${(y > 70 ? 21 : 19)}%;transform:translate(-50%,-100%) scaleY(0)`;
      m.innerHTML = `<img src="${G}game_mole_mole.webp"><b style="font-size:clamp(16px,3vw,28px);color:${gold ? "#d08a00" : "#3a2a10"}">${gold ? "★+3" : "+1"}</b>`;
      $("ml").appendChild(m); requestAnimationFrame(() => m.style.transform = "translate(-50%,-100%) scaleY(1)");
      let hit = false;
      m.onpointerdown = () => { if (hit) return; hit = true; sc += gold ? 3 : 1; $("hr").textContent = sc + " 点"; m.querySelector("img").src = G + "game_mole_mole_hit.webp"; SND.beep(gold ? 1300 : 900, .08);
        const hm = document.createElement("img"); hm.src = G + "game_mole_hammer.webp"; hm.className = "sprite"; hm.style.cssText = `left:${x + 6}%;top:${y - 24}%;width:14%;transform:translate(-50%,-50%) rotate(-30deg)`; $("stage").appendChild(hm); setTimeout(() => hm.remove(), 300);
        setTimeout(() => m.remove(), 350); };
      setTimeout(() => { if (!hit) { m.style.transform = "translate(-50%,-100%) scaleY(0)"; setTimeout(() => m.remove(), 200); } }, Math.max(650, 1500 - (30 - t) * 25));
    };
    every(() => { up(); if (t < 20) up(); }, 700);
    every(() => { t--; $("hl").textContent = "⏱ " + t; if (t <= 0) end(g, sc, " 点"); }, 1000);
  }

  /* ---------- 隕石シューティング ---------- */
  function meteor(g) {
    frame(g, hud("🏠🏠🏠", "0 こ") + [1, 2, 3].map((n, i) => `<img class="sprite" id="h${i}" src="${G}game_meteor_house${n}.webp" style="left:${20 + i * 30}%;top:86%;width:16%">`).join(""));
    const st = $("stage"); let sc = 0, lives = [1, 1, 1], ms = [], tick = 0;
    const spawn = () => { const lane = Math.random() * 3 | 0; const el = document.createElement("img"); el.src = G + "game_meteor_rock.webp"; el.className = "sprite"; el.style.pointerEvents = "auto";
      const m = {el, x: 20 + lane * 30 + rnd(-8, 8), y: -8, v: rnd(.18, .3) + sc * .006, lane, w: rnd(9, 13)};
      el.style.width = m.w + "%"; el.style.left = m.x + "%";
      el.onpointerdown = e => { e.stopPropagation(); if (!ms.includes(m)) return; sc++; $("hr").textContent = sc + " こ"; boom(m.x, m.y); el.remove(); ms.splice(ms.indexOf(m), 1); };
      st.appendChild(el); ms.push(m); };
    const boom = (x, y) => { const b = document.createElement("img"); b.src = G + "game_meteor_boom.webp"; b.className = "sprite"; b.style.cssText = `left:${x}%;top:${y}%;width:16%`; st.appendChild(b); setTimeout(() => b.remove(), 400); SND.beep(140, .25, "sawtooth"); };
    const loop = () => { if (!alive) return; tick++;
      if (tick % Math.max(22, 70 - sc) === 0) spawn();
      ms.slice().forEach(m => { m.y += m.v; m.el.style.top = m.y + "%";
        if (m.y > 78) { m.el.remove(); ms.splice(ms.indexOf(m), 1); boom(m.x, 80);
          let i = lives[m.lane] ? m.lane : lives.findIndex(x => x); if (i >= 0) { lives[i] = 0; $("h" + i).src = G + "game_meteor_house_broken.webp"; }
          $("hl").textContent = lives.map(x => x ? "🏠" : "💥").join(""); if (!lives.some(x => x)) return end(g, sc, " こ"); } });
      raf = requestAnimationFrame(loop); };
    loop();
  }

  /* ---------- ロケット宇宙旅行 ---------- */
  function rocket(g) {
    frame(g, hud("0 km", "⭐ 0") + `<img class="sprite" id="rk" src="${G}game_rocket_ship.webp" style="left:50%;top:76%;width:11%">`);
    const st = $("stage"); let x = 50, tx = 50, dist = 0, stars = 0, obs = [], tick = 0;
    const bgs = [3, 4, 5, 6]; let bgi = 0;
    st.onpointerdown = st.onpointermove = e => { if (e.type === "pointermove" && !e.buttons && e.pointerType === "mouse") return; const r = st.getBoundingClientRect(); tx = Math.max(6, Math.min(94, (e.clientX - r.left) / r.width * 100)); };
    document.onkeydown = e => { if (e.key === "ArrowLeft") tx = Math.max(6, tx - 12); if (e.key === "ArrowRight") tx = Math.min(94, tx + 12); };
    const add = () => { const star = Math.random() < .55; const el = document.createElement("img"); el.src = star ? "img/ui/ui_star.webp" : G + "game_meteor_rock.webp"; el.className = "sprite"; const w = star ? 7 : rnd(8, 12); el.style.width = w + "%";
      const o = {el, star, x: rnd(8, 92), y: -8, v: .45 + dist / 4000, w}; el.style.left = o.x + "%"; st.appendChild(el); obs.push(o); };
    const loop = () => { if (!alive) return; tick++; dist += 1 + dist / 3000;
      x += (tx - x) * .18; $("rk").style.left = x + "%";
      if (tick % Math.max(16, 40 - Math.floor(dist / 400)) === 0) add();
      const nb = Math.min(bgs.length - 1, Math.floor(dist / 1500)); if (nb !== bgi) { bgi = nb; st.style.backgroundImage = `url(${G}game_rocket_bg${bgs[nb]}.webp)`; SND.fan(); }
      obs.slice().forEach(o => { o.y += o.v; o.el.style.top = o.y + "%";
        const ar = st.clientWidth / st.clientHeight; const dx = (o.x - x), dy = (o.y - 74) / ar * 1.5;
        if (Math.abs(dx) < (o.w / 2 + 3) && Math.abs(dy) < 5) { o.el.remove(); obs.splice(obs.indexOf(o), 1);
          if (o.star) { stars++; $("hr").textContent = "⭐ " + stars; SND.beep(1500, .08); } else { SND.ng(); return end(g, Math.floor(dist / 10) + stars * 20, " 点"); } }
        else if (o.y > 108) { o.el.remove(); obs.splice(obs.indexOf(o), 1); } });
      $("hl").textContent = Math.floor(dist / 10) * 10 + " km";
      raf = requestAnimationFrame(loop); };
    loop();
  }

  /* ---------- 花火タップ ---------- */
  function hanabi(g) {
    frame(g, hud("⏱ 40", "0 点") + `<canvas id="cv"></canvas>`);
    const cv = $("cv"), cx = cv.getContext("2d"); cv.width = cv.clientWidth * 2; cv.height = cv.clientHeight * 2;
    let shells = [], parts = [], sc = 0, t = 40, tick = 0;
    const W = () => cv.width, H = () => cv.height;
    const burst = (x, y, big) => { const hue = rnd(0, 360), n = big ? 110 : 45;
      for (let i = 0; i < n; i++) { const a = Math.PI * 2 * i / n, sp = (big ? 6 : 3.5) * rnd(.6, 1.1); parts.push({x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, l: 1, c: `hsl(${hue + rnd(0, 50)},100%,${rnd(55, 75)}%)`}); }
      SND.beep(big ? 160 : 260, .3, "triangle"); };
    cv.onpointerdown = e => { const r = cv.getBoundingClientRect(); const px = (e.clientX - r.left) * 2, py = (e.clientY - r.top) * 2;
      let best = null, bd = 1e9; shells.forEach(s => { const d = Math.hypot(s.x - px, s.y - py); if (d < bd) { bd = d; best = s; } });
      if (best && bd < 120) { const nearTop = Math.abs(best.vy) < 2.2; const p = nearTop ? 5 : 1; sc += p; $("hr").textContent = sc + " 点"; burst(best.x, best.y, nearTop); if (nearTop) pop("+5", "#ffd25e"); shells.splice(shells.indexOf(best), 1); } };
    const loop = () => { if (!alive) return; tick++;
      if (tick % 38 === 0 || (t < 20 && tick % 24 === 0)) shells.push({x: rnd(W() * .12, W() * .88), y: H() * .95, vy: -rnd(14, 17)});
      cx.globalCompositeOperation = "destination-out"; cx.fillStyle = "rgba(0,0,0,.2)"; cx.fillRect(0, 0, W(), H()); cx.globalCompositeOperation = "lighter";
      shells.slice().forEach(s => { s.y += s.vy; s.vy += .22; cx.fillStyle = "#fff6c0"; cx.beginPath(); cx.arc(s.x, s.y, 7, 0, 7); cx.fill();
        cx.fillStyle = "rgba(255,200,120,.5)"; cx.beginPath(); cx.arc(s.x, s.y + 14, 4, 0, 7); cx.fill();
        if (s.vy > 4) { shells.splice(shells.indexOf(s), 1); burst(s.x, s.y, false); } });
      parts.forEach(p => { p.x += p.vx; p.y += p.vy; p.vy += .07; p.vx *= .985; p.l -= .013; cx.globalAlpha = Math.max(0, p.l); cx.fillStyle = p.c; cx.beginPath(); cx.arc(p.x, p.y, 3.4, 0, 7); cx.fill(); });
      cx.globalAlpha = 1; parts = parts.filter(p => p.l > 0); raf = requestAnimationFrame(loop); };
    loop();
    every(() => { t--; $("hl").textContent = "⏱ " + t; if (t <= 0) end(g, sc, " 点"); }, 1000);
  }

  /* ---------- 連打レース ---------- */
  function race(g) {
    const R = [{id: "turtle", name: "のんびりカメ", t: 26}, {id: "rabbit", name: "すばしこいウサギ", t: 17}, {id: "falcon", name: "はやぶさ", t: 12}];
    const o = overlay(`<div class="h1">だれと勝負する？</div>${R.map((r, i) => `<button class="btn ${i ? "" : "green"}" data-r="${i}"><img src="${G}game_race_${r.id}.webp" style="height:44px;vertical-align:middle"> ${r.name}</button>`).join("")}`);
    o.querySelectorAll("[data-r]").forEach(b => b.onclick = () => { o.remove(); go(R[+b.dataset.r]); });
    function go(rv) {
      frame(g, hud("よーい…", rv.name) + `<img class="sprite" src="${G}game_race_goal.webp" style="left:92%;top:62%;width:12%">
        <img class="sprite" id="rv" src="${G}game_race_${rv.id}.webp" style="left:8%;top:62%;width:14%">
        <img class="sprite" id="me" src="${G}game_race_car.webp" style="left:8%;top:74%;width:14%;z-index:3">
        <div style="position:absolute;left:0;right:0;top:20%;display:flex;justify-content:space-between;padding:0 3%;z-index:6">
          <button class="pedal" id="pl">左</button><button class="pedal" id="pr">右</button></div>`);
      let p = 0, v = 0, last = "", t0 = 0, rp = 0, on = false;
      const press = side => { if (!on || side === last) return; last = side; v = Math.min(v + .55, 2.6); SND.beep(side === "l" ? 400 : 480, .04); };
      $("pl").onpointerdown = e => { e.preventDefault(); press("l"); }; $("pr").onpointerdown = e => { e.preventDefault(); press("r"); };
      document.onkeydown = e => { if (e.key === "ArrowLeft" || e.key === "z") press("l"); if (e.key === "ArrowRight" || e.key === "x") press("r"); };
      [3, 2, 1].forEach((n, i) => later(() => { $("hl").textContent = n; SND.beep(600, .1); }, i * 700));
      later(() => { $("hl").textContent = "スタート！"; SND.beep(1200, .2); on = true; t0 = performance.now(); loop(); }, 2100);
      const loop = () => { if (!alive) return;
        v *= .965; p += v * .085; rp = (performance.now() - t0) / 1000 / rv.t * 100;
        $("me").style.left = (8 + Math.min(p, 100) * .84) + "%"; $("rv").style.left = (8 + Math.min(rp, 100) * .84) + "%";
        if (p >= 100) { const tm = (performance.now() - t0) / 1000; return end(g, Math.max(0, Math.round(1000 - tm * 30)), " 点"); }
        if (rp >= 100) { $("hl").textContent = rv.name + "の勝ち…"; return end(g, Math.round(p * 3), " 点"); }
        raf = requestAnimationFrame(loop); };
    }
  }

  /* ---------- ジェリーブロック（落ちものパズル） ---------- */
  function block(g) {
    frame(g, hud("0 点", "0 ライン") + `<canvas id="bc" style="left:31%;width:38%;top:3%;height:94%;position:absolute"></canvas>
      <div class="bpad"><button data-k="l">◀</button><button data-k="r">▶</button><button data-k="t">⟳</button><button data-k="d">▼</button></div>`);
    const C = 10, R = 18, cv = $("bc"), cx = cv.getContext("2d"); const cs = Math.floor(Math.min(cv.clientWidth / C, cv.clientHeight / R)) * 2;
    cv.width = cs * C; cv.height = cs * R; cv.style.width = cv.width / 2 + "px"; cv.style.height = cv.height / 2 + "px"; cv.style.left = `calc(50% - ${cv.width / 4}px)`;
    const COL = ["#ff6b6b", "#ffb84d", "#ffe14d", "#5fd47a", "#4db8ff", "#7d7dff", "#d77dff"];
    const SH = [[[1, 1, 1, 1]], [[1, 1], [1, 1]], [[0, 1, 0], [1, 1, 1]], [[1, 0, 0], [1, 1, 1]], [[0, 0, 1], [1, 1, 1]], [[1, 1, 0], [0, 1, 1]], [[0, 1, 1], [1, 1, 0]]];
    const img = new Image(); img.src = G + "game_puzzle_block.webp";
    const tiles = COL.map(c => { const o = document.createElement("canvas"); o.width = o.height = cs; return {o, c}; });
    img.onload = () => tiles.forEach(t => { const x = t.o.getContext("2d"); x.drawImage(img, 0, 0, cs, cs); x.globalCompositeOperation = "source-atop"; x.globalAlpha = .55; x.fillStyle = t.c; x.fillRect(0, 0, cs, cs); });
    const board = [...Array(R)].map(() => Array(C).fill(-1)); let cur, sc = 0, lines = 0, drop = 0;
    const rot = m => m[0].map((_, i) => m.map(r => r[i]).reverse());
    const fits = (m, px, py) => m.every((r, y) => r.every((v, x) => !v || (px + x >= 0 && px + x < C && py + y < R && (py + y < 0 || board[py + y][px + x] < 0))));
    const spawn = () => { const k = Math.random() * 7 | 0; cur = {m: SH[k], k, x: 3, y: -1}; if (!fits(cur.m, cur.x, cur.y + 1)) end(g, sc, " 点"); };
    const lock = () => { cur.m.forEach((r, y) => r.forEach((v, x) => { if (v && cur.y + y >= 0) board[cur.y + y][cur.x + x] = cur.k; }));
      let n = 0; for (let y = R - 1; y >= 0; y--) if (board[y].every(v => v >= 0)) { board.splice(y, 1); board.unshift(Array(C).fill(-1)); n++; y++; }
      if (n) { lines += n; sc += [0, 100, 300, 500, 800][n]; SND.fan(); } else SND.beep(220, .05);
      $("hl").textContent = sc + " 点"; $("hr").textContent = lines + " ライン"; spawn(); };
    const move = k => { if (!alive || !cur) return;
      if (k === "l" && fits(cur.m, cur.x - 1, cur.y)) cur.x--;
      if (k === "r" && fits(cur.m, cur.x + 1, cur.y)) cur.x++;
      if (k === "t") { const m = rot(cur.m); if (fits(m, cur.x, cur.y)) cur.m = m; else if (fits(m, cur.x - 1, cur.y)) { cur.m = m; cur.x--; } else if (fits(m, cur.x + 1, cur.y)) { cur.m = m; cur.x++; } }
      if (k === "d") { while (fits(cur.m, cur.x, cur.y + 1)) { cur.y++; sc += 1; } lock(); }
      draw(); };
    document.querySelectorAll(".bpad button").forEach(b => b.onpointerdown = e => { e.preventDefault(); move(b.dataset.k); });
    document.onkeydown = e => { const m = {ArrowLeft: "l", ArrowRight: "r", ArrowUp: "t", ArrowDown: "d", " ": "d"}[e.key]; if (m) { e.preventDefault(); move(m); } };
    const cell = (x, y, k) => { if (tiles[k].o) cx.drawImage(tiles[k].o, x * cs, y * cs, cs, cs); };
    const draw = () => { cx.clearRect(0, 0, cv.width, cv.height); cx.fillStyle = "rgba(10,25,60,.55)"; cx.fillRect(0, 0, cv.width, cv.height);
      board.forEach((r, y) => r.forEach((v, x) => { if (v >= 0) cell(x, y, v); }));
      if (cur) { let gy = cur.y; while (fits(cur.m, cur.x, gy + 1)) gy++; cx.globalAlpha = .25; cur.m.forEach((r, y) => r.forEach((v, x) => { if (v && gy + y >= 0) cell(cur.x + x, gy + y, cur.k); })); cx.globalAlpha = 1;
        cur.m.forEach((r, y) => r.forEach((v, x) => { if (v && cur.y + y >= 0) cell(cur.x + x, cur.y + y, cur.k); })); } };
    spawn();
    const loop = () => { if (!alive) return; drop++;
      if (drop >= Math.max(8, 40 - lines * 2)) { drop = 0; if (fits(cur.m, cur.x, cur.y + 1)) cur.y++; else lock(); }
      draw(); raf = requestAnimationFrame(loop); };
    loop();
  }

  /* ---------- 都市の神経衰弱 ---------- */
  function cities(g) {
    const nos = shuffle([...Array(21)].map((_, i) => i + 1)).slice(0, 8);
    const cards = shuffle(nos.concat(nos));
    frame(g, hud("0 / 8", "めくった 0") + `<div class="mem">${cards.map((n, i) => `<button class="c" data-i="${i}" style="background-image:url(${G}game_memory_back.webp)"></button>`).join("")}</div>`);
    let open = [], got = 0, fl = 0, lock = false; const t0 = performance.now();
    document.querySelectorAll(".mem .c").forEach(b => b.onclick = () => {
      if (lock || b.classList.contains("open") || b.classList.contains("done")) return;
      const n = cards[+b.dataset.i]; b.classList.add("open"); b.style.cssText = `background-image:url(${cityImg(n)})!important`; open.push(b); fl++; $("hr").textContent = "めくった " + fl;
      if (open.length < 2) return;
      if (cards[+open[0].dataset.i] === cards[+open[1].dataset.i]) { got++; SND.ok(); $("hl").textContent = got + " / 8"; pop(DB.route[n - 1].city, "#fff");
        open.forEach(x => x.classList.add("done")); open = [];
        if (got === 8) later(() => end(g, Math.max(0, 1000 - fl * 20 - Math.round((performance.now() - t0) / 1000) * 3), " 点"), 600); }
      else { lock = true; later(() => { open.forEach(x => { x.classList.remove("open"); x.style.cssText = `background-image:url(${G}game_memory_back.webp)`; }); open = []; lock = false; }, 900); }
    });
  }

  // 12/25 上村先生：最初の画面の宣伝からも、交換所と同じ道（コインの確認・時間の決まり・回数）で開く
  function open(id) { const x = items().find(y => y.id === id); if (id === "rw_restaurant" && (!x || x.rw !== "restaurant" || !RWok(x))) { alert("ページを一度更新してから開いてね。"); return; } if (x) use(x); else menu(); }
  return {menu, open};
})();
