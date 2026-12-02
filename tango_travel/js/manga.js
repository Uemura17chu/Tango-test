/* =========================================================
   単語トラベル 漫画（本屋で読む。縦スクロール）
   1話 = EPISODES の1つ。コマのデータから画面を組み立てる。
   ========================================================= */
const Manga = (() => {
  const M = "img/manga/";
  const CH = (n, p) => `img/chars/char${String(n).padStart(2, "0")}_${p}.webp`;
  const KYOTO = "img/cities/city002.webp";

  /* コマのデータ
     size: "L"=横いっぱい / "S"=半分（2つ並ぶ）
     bg: 背景 {src, pos, zoom}  gray: 白黒にする  colorBack: 白黒→カラー
     sp: 人物 [{src, x(中心%), b(足元%), h(高さ%), flip, anim}]
     tx: ふき出し [{x, y, w, en, ja, who, nar(ナレーション), sfx(効果文字)}]
     quiz: 問題（正解するまで先へ進めない） */
  const EP01 = {
    id: "ep01", no: 1, title: "消えた Thank you", city: "京都", word: "Thank you",
    pages: [
      {h: "1", panels: [
        {size: "L", bg: {src: KYOTO, pos: "50% 60%", zoom: 1}, tx: [{x: 4, y: 6, w: 52, nar: "京都・二年坂。今日もにぎやかな坂道。"}],
         title: true},
        {size: "S", bg: {src: KYOTO, pos: "20% 85%", zoom: 2.2},
         sp: [{src: M + "ep01/grandma_hat.webp", x: 33, b: 2, h: 80}, {src: M + "ep01/emma_surprise.webp", x: 76, b: 2, h: 92}],
         tx: [{x: 3, y: 4, w: 44, ja: "これ、落としましたよ。"}, {x: 52, y: 4, w: 44, en: "Oh! My hat!", ja: "あっ！わたしの帽子！"}]},
        {size: "S", bg: {src: KYOTO, pos: "70% 30%", zoom: 2}, dust: true,
         sp: [{src: M + "ep01/emma_thanks.webp", x: 60, b: 2, h: 92}],
         tx: [{x: 4, y: 8, w: 50, sfx: "ケシケシケシ…"}]},
        {size: "L", bg: {src: KYOTO, pos: "50% 55%", zoom: 1.15}, gray: true,
         sp: [{src: M + "ep01/emma_trouble.webp", x: 70, b: 2, h: 88}],
         tx: [{x: 48, y: 5, w: 30, en: "Th... Th...?"}, {x: 3, y: 6, w: 40, nar: "その日、京都から『Thank you』が消えた。"}]}
      ]},
      {h: "2", panels: [
        {size: "L", bg: {src: KYOTO, pos: "50% 80%", zoom: 1.3}, gray: true,
         sp: [{src: CH(6, "walk"), x: 28, b: 2, h: 80}, {src: CH(1, "walk"), x: 50, b: 2, h: 78}, {src: CH(7, "walk"), x: 72, b: 2, h: 78}],
         tx: [{x: 3, y: 5, w: 48, ja: "よっしゃ、京都に着いた！…って、なんで灰色？", who: "ハヤト"}]},
        {size: "S", bg: {src: KYOTO, pos: "30% 40%", zoom: 2}, gray: true,
         sp: [{src: CH(1, "point"), x: 40, b: 2, h: 88}],
         tx: [{x: 50, y: 6, w: 47, en: "Look! The signs are white!", ja: "看板が真っ白！", who: "アオイ"}]},
        {size: "S", bg: {src: KYOTO, pos: "80% 70%", zoom: 2}, gray: true,
         sp: [{src: M + "ep01/emma_trouble.webp", x: 62, b: 2, h: 92}],
         tx: [{x: 3, y: 6, w: 46, en: "Um... I... I can't say it!", ja: "言えない！", who: "エマ"}]},
        {size: "S", bg: {src: KYOTO, pos: "60% 75%", zoom: 2.2}, gray: true,
         sp: [{src: M + "ep01/yu_camera.webp", x: 38, b: 2, h: 90}],
         tx: [{x: 55, y: 8, w: 42, ja: "ちょっと待って、1枚とらせて。", who: "ユウ"}, {x: 62, y: 60, w: 34, sfx: "カシャ"}]},
        {size: "S", photo: true, bg: {src: KYOTO, pos: "62% 8%", zoom: 3.2}, gray: true,
         sp: [{src: M + "ep01/kezurin_boast.webp", x: 24, b: 56, h: 26, shadow: true}, {src: M + "ep01/keshigon_boast.webp", x: 52, b: 56, h: 20, shadow: true}, {src: M + "ep01/shuseida_boast.webp", x: 79, b: 56, h: 18, shadow: true}],
         tx: [{x: 4, y: 72, w: 60, en: "Who... are they?", ja: "（小声）", who: "ユウ"}]}
      ]},
      {h: "3", panels: [
        {size: "L", tall: true, bang: true, bg: {src: KYOTO, pos: "62% 10%", zoom: 2.4}, gray: true,
         sp: [{src: M + "ep01/kezurin_boast.webp", x: 24, b: 30, h: 58}, {src: M + "ep01/shuseida_boast.webp", x: 77, b: 30, h: 44}, {src: M + "ep01/keshigon_boast.webp", x: 50, b: 26, h: 52}],
         tx: [{x: 28, y: 4, w: 44, en: "We are the Keshigomu Gang!", ja: "めいわくロボット、ケシゴム団！", who: "ケシゴン"}, {x: 70, y: 80, w: 28, sfx: "バーン！"}]},
        {size: "S", bg: {src: KYOTO, pos: "62% 15%", zoom: 2.6}, gray: true,
         sp: [{src: M + "ep01/kezurin_explain.webp", x: 36, b: 2, h: 80}, {src: M + "ep01/keshigon_angry.webp", x: 84, b: 2, h: 46}],
         tx: [{x: 3, y: 4, w: 60, ja: "説明しよう！今日は『Thank you』、明日は『Hello』、あさっては…", who: "ケズリン"}, {x: 58, y: 40, w: 40, ja: "しゃべりすぎだ〜！", who: "ケシゴン"}]},
        {size: "S", bg: {src: KYOTO, pos: "62% 15%", zoom: 2.6}, gray: true,
         sp: [{src: M + "ep01/shuseida_snack.webp", x: 34, b: 2, h: 62}, {src: M + "ep01/keshigon_angry.webp", x: 80, b: 2, h: 52}],
         tx: [{x: 3, y: 4, w: 50, ja: "ボス〜、おやつの時間です〜。", who: "シュウセイダー"}, {x: 56, y: 6, w: 40, ja: "今じゃない！", who: "ケシゴン"}]},
        {size: "L", bg: {src: KYOTO, pos: "50% 75%", zoom: 1.5}, gray: true,
         sp: [{src: M + "ep01/aoi_resolve.webp", x: 30, b: 2, h: 88}],
         tx: [{x: 50, y: 14, w: 46, ja: "言葉は消えない。おぼえている人がいるかぎり！", who: "アオイ"}]}
      ]},
      {h: "4", panels: [
        {size: "L", bg: {src: KYOTO, pos: "40% 80%", zoom: 1.5}, gray: true,
         sp: [{src: M + "ep01/hayato_head.webp", x: 25, b: 2, h: 84}, {src: M + "ep01/yu_hand.webp", x: 70, b: 2, h: 80}],
         tx: [{x: 3, y: 4, w: 40, ja: "でも、なんて言えばいいんだ!?", who: "ハヤト"}, {x: 50, y: 6, w: 32, ja: "（小声）ぼく、知ってる…", who: "ユウ"}]},
        {size: "L", quiz: {q: "エマさんがおばあさんに伝えたいのは？", opts: ["Thank you.", "I'm sorry.", "Good night."], ok: 0}},
        {size: "L", shout: true, bg: {src: KYOTO, pos: "50% 70%", zoom: 1.3}, gray: true,
         sp: [{src: CH(6, "point"), x: 22, b: 2, h: 80}, {src: CH(1, "point"), x: 46, b: 2, h: 80}, {src: CH(7, "point"), x: 68, b: 2, h: 78}, {src: M + "ep01/emma_thanks.webp", x: 88, b: 2, h: 86}],
         tx: [{x: 20, y: 6, w: 60, big: "THANK YOU!!"}]},
        {size: "L", bg: {src: KYOTO, pos: "62% 10%", zoom: 2}, gray: true, flash: true,
         sp: [{src: M + "ep01/gang_blasted.webp", x: 60, b: 30, h: 60, anim: "fly"}],
         tx: [{x: 4, y: 6, w: 40, ja: "あ〜れ〜〜〜！", who: "ケシゴム団"}]}
      ]},
      {h: "5", panels: [
        {size: "L", bg: {src: KYOTO, pos: "50% 55%", zoom: 1}, colorBack: true,
         tx: [{x: 4, y: 6, w: 44, nar: "京都に色がもどった。"}]},
        {size: "S", bg: {src: KYOTO, pos: "20% 85%", zoom: 2.2},
         sp: [{src: M + "ep01/emma_thanks.webp", x: 70, b: 2, h: 92}],
         tx: [{x: 3, y: 6, w: 50, en: "Thank you!", ja: "ありがとう！", who: "エマ"}]},
        {size: "S", bg: {src: KYOTO, pos: "20% 85%", zoom: 2.2},
         sp: [{src: M + "ep01/grandma_smile.webp", x: 30, b: 2, h: 80}],
         tx: [{x: 50, y: 6, w: 47, en: "You're welcome!", ja: "どういたしまして！", who: "おばあさん"}]},
        {size: "S", bg: {src: KYOTO, pos: "55% 0%", zoom: 2.1},
         sp: [{src: M + "ep01/gang_blasted.webp", x: 74, b: 66, h: 22, anim: "twinkle"}],
         tx: [{x: 3, y: 50, w: 60, ja: "きょうのところは、ケシといてやる〜！", who: "ケシゴン"}]},
        {size: "S", bg: {src: KYOTO, pos: "50% 75%", zoom: 1.5},
         sp: [{src: CH(6, "jump"), x: 22, b: 6, h: 76}, {src: CH(1, "jump"), x: 50, b: 6, h: 76}, {src: CH(7, "jump"), x: 78, b: 6, h: 74}],
         tx: [{x: 3, y: 4, w: 30, en: "Yes!", who: "ハヤト"}, {x: 36, y: 4, w: 30, en: "Let's go!", who: "アオイ"}, {x: 66, y: 4, w: 32, ja: "…今の、ちゃんと写真とれた。", who: "ユウ"}]},
        {size: "L", next: {text: "次回、台北の夜市から『Delicious』が消える!?", sub: "おなかペコペコ大ピンチ！"}}
      ]}
    ]
  };
  const EPISODES = [EP01];

  /* ---------- 本屋 ---------- */
  const owned = id => !!((TT.get().manga || {})[id]);
  function shop() {
    const s = TT.get(); const cost = TT.C.GAME_COST || 10;
    show(`<div class="bar"><button class="back" onclick="Play.menu()">← もどる</button><div class="t">📚 本屋</div><span class="chip"><img src="img/ui/ui_coin.webp">${s.points}</span></div>
      <div class="hint">漫画「ケシゴム団をやっつけろ！」は1回買えば、何回でも読めます。絵本は無料で読めます。</div>
      <div class="playgrid">${EPISODES.map(e => `<button class="pcard" data-e="${e.id}" style="background-image:url(${KYOTO})">
        ${owned(e.id) ? `<span class="cost" style="color:#1d6b40">読める</span>` : `<span class="cost"><img src="img/ui/ui_coin.webp">${cost}</span>`}
        <span class="pt"><b>第${e.no}話「${esc(e.title)}」</b><small>${esc(e.city)}編　キーワード：${esc(e.word)}</small></span></button>`).join("")}
        <a class="pcard" href="books/koe/index.html" style="background-image:url(books/koe/images/cover.webp);text-decoration:none;color:inherit"><span class="cost" style="color:#1d6b40">無料</span><span class="pt"><b>絵本「声が見えるまち」</b><small>きみの声は、ここにある。（日本語・全24場面）</small></span></a>
        <div class="pcard soon" style="background-image:url(img/cities/city013.webp)"><span class="pt"><b>第2話</b><small>準備中（台北編）</small></span></div></div>`);
    document.querySelectorAll("[data-e]").forEach(b => b.onclick = () => {
      const e = EPISODES.find(x => x.id === b.dataset.e);
      if (!owned(e.id)) { if (!TT.spend(cost, "漫画：第" + e.no + "話")) { pop("ポイントが足りません", "#e04f4f"); return; } const st = TT.get(); st.manga = st.manga || {}; st.manga[e.id] = TT.today(); TT.save(); }
      read(e);
    });
  }

  /* ---------- 読む ---------- */
  function bubble(t) {
    const pos = `left:${t.x}%;top:${t.y}%;width:${t.w}%`;
    if (t.nar) return `<div class="mnar" style="${pos}">${esc(t.nar)}</div>`;
    if (t.sfx) return `<div class="msfx" style="${pos}">${esc(t.sfx)}</div>`;
    if (t.big) return `<div class="mbig" style="${pos}">${esc(t.big)}</div>`;
    return `<div class="mbub ${t.en ? "en" : ""}" style="${pos}" ${t.en ? `data-say="${esc(t.en)}"` : ""}>
      ${t.who ? `<i>${esc(t.who)}</i>` : ""}${t.en ? `<b>${esc(t.en)}</b>` : ""}${t.ja ? `<span>${esc(t.ja)}</span>` : ""}${t.en ? `<em>🔈</em>` : ""}</div>`;
  }
  function panel(p, i) {
    if (p.quiz) return `<div class="mp L quiz" data-i="${i}"><div class="mq"><div class="mqq">❓ ${esc(p.quiz.q)}</div>
      <div class="mqh">正しい英語を選ぶと、続きが読めるよ！</div>
      <div class="choices">${p.quiz.opts.map((o, k) => `<button class="choice" data-k="${k}">${esc(o)}</button>`).join("")}</div></div></div>`;
    if (p.next) return `<div class="mp L nextp" data-i="${i}"><div class="mnext"><div class="mnt">${esc(p.next.text)}</div><div class="mns">${esc(p.next.sub)}</div>
      <span class="stamp" style="width:120px;height:120px;background-image:url(${KYOTO})"><b>京都 クリア</b></span></div></div>`;
    const b = p.bg;
    const bgs = `background-image:url(${b.src});background-size:${b.zoom * 100}% auto;background-position:${b.pos}`;
    return `<div class="mp ${p.size} ${p.tall ? "tall" : ""} ${p.photo ? "photo" : ""} ${p.bang ? "bang" : ""} ${p.flash ? "flash" : ""} ${p.colorBack ? "cback" : ""} ${p.shout ? "shout" : ""}" data-i="${i}">
      <div class="mbg ${p.gray ? "gray" : ""}" style="${bgs}"></div>
      ${p.dust ? `<div class="mdust">${"<i></i>".repeat(18)}</div>` : ""}
      ${(p.sp || []).map(s => `<img class="msp ${s.shadow ? "shadow" : ""} ${s.anim || ""}" src="${s.src}" style="left:${s.x}%;bottom:${s.b}%;height:${s.h}%">`).join("")}
      ${(p.tx || []).map(bubble).join("")}
      ${p.title ? `<div class="mtitle"><small>ケシゴム団をやっつけろ！</small>第1話「消えた Thank you」</div>` : ""}
    </div>`;
  }
  function read(e) {
    let html = "", i = 0;
    e.pages.forEach(pg => { html += `<div class="mpage"><div class="mph">${pg.h}</div>` + pg.panels.map(p => panel(p, i++)).join("") + `</div>`; });
    show(`<div class="bar"><button class="back" id="mb">← 本屋へ</button><div class="t">第${e.no}話「${esc(e.title)}」</div>${sndBtn()}</div>
      <div class="manga" id="mg">${html}</div>
      <div class="hint center" style="margin:10px">英語のふき出しをタップすると、読み上げます。</div>`);
    $("mb").onclick = shop;
    const all = [...document.querySelectorAll(".mpage")];
    // 問題より後ろは、正解するまでかくす
    const quiz = document.querySelector(".mp.quiz"); let locked = !!quiz;
    const after = []; if (quiz) { let seen = false; document.querySelectorAll(".mp, .mph").forEach(el => { if (el === quiz) seen = true; else if (seen) after.push(el); }); after.forEach(el => el.classList.add("hide")); }
    if (quiz) quiz.querySelectorAll(".choice").forEach(b => b.onclick = () => {
      if (!locked) return; const p = e.pages.flatMap(x => x.panels).find(x => x.quiz); const ok = +b.dataset.k === p.quiz.ok;
      b.classList.add(ok ? "ok" : "ng"); say(p.quiz.opts[+b.dataset.k]);
      if (!ok) { SND.ng(); setTimeout(() => b.classList.remove("ng"), 700); return; }
      SND.fan(); locked = false; TT.earn(1, "漫画の問題に正解");
      after.forEach(el => el.classList.remove("hide"));
      setTimeout(() => after[0] && after[0].scrollIntoView({behavior: "smooth", block: "center"}), 300);
    });
    document.querySelectorAll(".mbub.en").forEach(b => b.onclick = () => say(b.dataset.say));
    // 見えたコマから演出を動かす
    const io = new IntersectionObserver(es => es.forEach(x => { if (x.isIntersecting) { x.target.classList.add("seen"); if (x.target.classList.contains("bang") || x.target.classList.contains("shout")) SND.beep(140, .3, "sawtooth"); io.unobserve(x.target); } }), {threshold: .45});
    document.querySelectorAll(".mp").forEach(p => io.observe(p));
  }
  return {shop, read, EPISODES};
})();
