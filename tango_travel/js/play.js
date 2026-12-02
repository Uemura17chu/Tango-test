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

  function menu() {
    stop(); SND.play("title");
    const s = TT.get(); const cost = TT.C.GAME_COST || 10;
    const C = `<span class="cost"><img src="img/ui/ui_coin.webp">${cost}</span>`;
    const SOON = [["🍽️", "レストラン", "game_hanabi_bg2"], ["🎬", "映画館", "game_rocket_bg6"], ["🧳", "より道の旅", "game_race_bg"]];
    show(`<div class="bar"><button class="back" onclick="showHome()">← もどる</button><div class="t">コインで使えるもの</div><span class="chip"><img src="img/ui/ui_coin.webp">${s.points}</span>${sndBtn()}</div>
      <div class="hint">右上の <img src="img/ui/ui_coin.webp" style="width:16px;vertical-align:middle">${cost} は、1回に使うポイントです。練習でポイントをためよう。</div>
      <div class="playgrid">${LIST.map(g => `<button class="pcard" data-p="${g.id}" style="background-image:url(${G}${g.bg}.webp)">${C}
        <span class="pt"><b>${g.ic} ${g.name}</b><small>${g.desc}</small><i>ハイスコア ${hi(g.id)}</i></span></button>`).join("")}
        <button class="pcard" id="shop" style="background-image:url(${G}game_spell_bg.webp)">${C}<span class="pt"><b>📚 本屋</b><small>漫画「ケシゴム団をやっつけろ！」・絵本</small><i>漫画は1回買えば何回でも読める</i></span></button>
        <a class="pcard" href="books/koe/index.html" style="background-image:url(books/koe/images/cover.webp);text-decoration:none;color:inherit"><span class="cost" style="color:#1d6b40">無料</span><span class="pt"><b>📖 絵本「声が見えるまち」</b><small>きみの声は、ここにある。</small><i>コインはいりません</i></span></a>
        ${SOON.map(x => `<div class="pcard soon" style="background-image:url(${G}${x[2]}.webp)"><span class="pt"><b>${x[0]} ${x[1]}</b><small>準備中</small></span></div>`).join("")}</div>`);
    $("shop").onclick = () => Manga.shop();
    document.querySelectorAll("[data-p]").forEach(b => b.onclick = () => {
      const g = LIST.find(x => x.id === b.dataset.p);
      if (!TT.spend(cost, "ゲーム：" + g.name)) { pop("ポイントが足りません", "#e04f4f"); return; }
      start(g);
    });
  }
  function frame(g, inner) {
    show(`<div class="bar"><button class="back" id="pq">× やめる</button><div class="t">${g.ic} ${esc(g.name)}</div><span class="chip">ハイスコア ${hi(g.id)}</span></div>
      <div class="stage" id="stage" style="background-image:url(${G}${g.bg}.webp)">${inner}</div>`);
    $("pq").onclick = () => { stop(); menu(); };
  }
  function end(g, score, unit) {
    if (!alive) return; stop();
    const best = setHi(g.id, score); SND.fan();
    const o = overlay(`<img src="img/ui/ui_${best ? "trophy" : "star"}.webp" style="width:110px"><div class="h1">${best ? "ハイスコア更新！" : "おしまい！"}</div>
      <div class="big">${score}${unit || ""}</div><div class="hint">ハイスコア ${hi(g.id)}${unit || ""}</div>
      <button class="btn gold" id="pa">もう一度（${TT.C.GAME_COST || 10}ポイント）</button><button class="btn gray" id="pm">もどる</button>`);
    o.querySelector("#pa").onclick = () => { o.remove(); if (!TT.spend(TT.C.GAME_COST || 10, "ゲーム：" + g.name)) { pop("ポイントが足りません", "#e04f4f"); return menu(); } start(g); };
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

  return {menu};
})();
