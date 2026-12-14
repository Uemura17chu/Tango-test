/* =========================================================
   単語トラベル ゲーム
   ========================================================= */
const Games = (() => {
  const G = "img/game/";
  let timers = [];
  const later = (f, ms) => { const t = setTimeout(f, ms); timers.push(t); return t; };
  const every = (f, ms) => { const t = setInterval(f, ms); timers.push(t); return t; };
  const stopAll = () => { timers.forEach(t => { clearTimeout(t); clearInterval(t); }); timers = []; cancelAnimationFrame(rafId); };
  let rafId = 0;

  function frame(title, inner, bg, outsidePrompt) {
    const stage = `<div class="stage" id="stage" style="background-image:url(${G}${bg}.webp)">${inner}</div>`;
    show(`<div class="bar"><button class="back" id="gq">× やめる</button><div class="t">${esc(title)}</div><span class="chip" id="hudr"></span></div>
      ${outsidePrompt ? `<div class="mole-board">${outsidePrompt}${stage}</div>` : stage}`);
  }
  function end(title, score, back, note) {
    stopAll();
    SND.fan();
    const o = overlay(`<img src="img/ui/ui_trophy.webp" style="width:110px"><div class="h1">${esc(title)}</div><div class="big">${score}</div>
      <div class="hint">${note || ""}</div><button class="btn gold" id="gend">OK</button>`);
    o.querySelector("#gend").onclick = () => { o.remove(); Practice.finishSession(back); };
  }
  const quit = (back) => { $("gq").onclick = () => { stopAll(); Practice.finishSession(back); }; };

  /* ---------- 入力パネル（打つゲーム共通） ---------- */
  function typePanel(opts) {
    // opts: {ghost, onRight(w), onWrong(w), getWord()}
    const p = document.createElement("div"); p.className = "gq" + (opts.top ? " top" : "");
    p.innerHTML = `<div class="jp" id="tjp"></div>${opts.ghost ? `<div class="ghost" id="tgh"></div>` : ""}
      <input id="tin" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="英語で打とう">`;
    $("stage").appendChild(p);
    const inp = $("tin"); let miss = 0;
    const refresh = () => { const w = opts.getWord(); $("tjp").innerHTML = w ? esc(w.ja) + ` <button class="iconbtn" style="width:34px;height:34px;font-size:15px;pointer-events:auto" id="tsay">🔈</button>` : "";
      if (w && $("tsay")) $("tsay").onclick = () => say(w.en);
      if (opts.ghost && w) $("tgh").textContent = w.en; miss = 0; };
    inp.oninput = () => { const w = opts.getWord(); if (w && Practice.isRight(w, inp.value)) { inp.value = ""; say(w.en); opts.onRight(w); refresh(); } };
    inp.onkeydown = e => { if (e.key !== "Enter") return; const w = opts.getWord(); if (!w || !inp.value.trim()) return;
      if (Practice.isRight(w, inp.value)) return inp.oninput();
      miss++; SND.ng(); inp.style.borderColor = "#e04f4f"; setTimeout(() => inp.style.borderColor = "", 400);
      if (miss >= 2) { pop(w.en, "#e04f4f"); say(w.en); inp.value = ""; opts.onWrong(w); refresh(); } };
    setTimeout(() => inp.focus(), 100);
    return {refresh, inp};
  }

  /* ---------- 花火大会 ---------- */
  function hanabi(words, back) {
    frame("花火大会", `<canvas id="cv"></canvas><div class="hud"><span id="tm">60</span><span id="sc">🎆 0</span></div>`, "game_hanabi_bg");
    quit(back);
    const cv = $("cv"), cx = cv.getContext("2d"); const fit = () => { cv.width = cv.clientWidth * 2; cv.height = cv.clientHeight * 2; }; fit();
    let parts = [], score = 0, t = 60; const pool = shuffle(words); let k = 0; const cur = () => pool[k % pool.length];
    const burst = () => {
      const x = cv.width * (.15 + Math.random() * .7), y = cv.height * (.12 + Math.random() * .3);
      const hue = Math.random() * 360; const n = 70;
      for (let i = 0; i < n; i++) { const a = Math.PI * 2 * i / n, sp = 3 + Math.random() * 5;
        parts.push({x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 1, c: `hsl(${hue + Math.random() * 40},100%,${60 + Math.random() * 20}%)`}); }
      SND.beep(180, .3, "triangle"); SND.beep(1200, .15, "sine", .05);
    };
    const loop = () => {
      cx.globalCompositeOperation = "destination-out"; cx.fillStyle = "rgba(0,0,0,.18)"; cx.fillRect(0, 0, cv.width, cv.height);
      cx.globalCompositeOperation = "lighter";
      parts.forEach(p => { p.x += p.vx; p.y += p.vy; p.vy += .06; p.vx *= .985; p.life -= .012; cx.fillStyle = p.c; cx.globalAlpha = Math.max(p.life, 0); cx.beginPath(); cx.arc(p.x, p.y, 3.2, 0, 7); cx.fill(); });
      cx.globalAlpha = 1; parts = parts.filter(p => p.life > 0); rafId = requestAnimationFrame(loop);
    };
    loop();
    const tp = typePanel({getWord: cur, onRight: w => { Practice.answer(w, true, "G"); score++; $("sc").textContent = "🎆 " + score; burst(); k++; }, onWrong: w => { Practice.answer(w, false, "G"); k++; }});
    tp.refresh();
    every(() => { t--; $("tm").textContent = t; if (t <= 0) end("花火大会", score + " 発", back, "夜空にたくさんの花火が上がった！"); }, 1000);
  }

  /* ---------- 隕石ディフェンス ---------- */
  function meteor(words, back) {
    frame("隕石ディフェンス", `<div class="hud"><span id="sc">☄️ 0 / 15</span><span id="hp">🏠🏠🏠</span></div>
      <img class="sprite" id="h0" src="${G}game_meteor_house1.webp" style="left:20%;top:86%;width:16%">
      <img class="sprite" id="h1" src="${G}game_meteor_house2.webp" style="left:50%;top:86%;width:16%">
      <img class="sprite" id="h2" src="${G}game_meteor_house3.webp" style="left:80%;top:86%;width:16%">`, "game_meteor_bg");
    quit(back);
    const st = $("stage"); const pool = shuffle(words); let k = 0, score = 0, alive = [true, true, true], over = false;
    const ms = [];
    const spawn = () => {
      if (over || ms.length >= 2) return;
      const w = pool[k++ % pool.length]; const lane = [0, 1, 2].filter(i => !ms.some(m => m.lane === i))[Math.random() * 2 | 0] ?? 0;
      const el = document.createElement("div"); el.className = "sprite"; el.style.cssText = `left:${20 + lane * 30}%;top:-10%;width:15%;text-align:center`;
      el.innerHTML = `<img src="${G}game_meteor_rock.webp" style="width:100%"><div style="background:rgba(255,255,255,.92);border-radius:10px;padding:2px 6px;font-weight:900;font-size:clamp(12px,2vw,18px);margin-top:-12%">${esc(w.ja)}</div>`;
      st.appendChild(el); ms.push({w, el, y: -10, lane, v: .07 + Math.random() * .03 + score * .004});
      tp.refresh();
    };
    const target = () => ms.slice().sort((a, b) => b.y - a.y)[0];
    const tp = typePanel({getWord: () => (target() || {}).w, onRight: w => {
      const m = target(); Practice.answer(w, true, "G"); score++; $("sc").textContent = `☄️ ${score} / 15`;
      const b = document.createElement("img"); b.src = G + "game_meteor_boom.webp"; b.className = "sprite"; b.style.cssText = `left:${m.el.style.left};top:${m.y + 6}%;width:22%`;
      st.appendChild(b); setTimeout(() => b.remove(), 500); m.el.remove(); ms.splice(ms.indexOf(m), 1); SND.beep(120, .3, "sawtooth");
      if (score >= 15) { over = true; end("隕石ディフェンス", "町を守った！", back, `${score}個の隕石をこわした`); }
    }, onWrong: w => { Practice.answer(w, false, "G"); }});
    const loop = () => {
      if (over) return;
      ms.slice().forEach(m => { m.y += m.v; m.el.style.top = m.y + "%";
        if (m.y > 74) { m.el.remove(); ms.splice(ms.indexOf(m), 1); Practice.answer(m.w, false, "G");
          const hi = alive[m.lane] ? m.lane : alive.findIndex(x => x);
          if (hi >= 0) { alive[hi] = false; $("h" + hi).src = G + "game_meteor_house_broken.webp"; SND.ng(); }
          $("hp").textContent = alive.map(a => a ? "🏠" : "💥").join("");
          tp.refresh();
          if (!alive.some(x => x)) { over = true; end("隕石ディフェンス", `${score}個こわした`, back, "町がやられた…次こそ守りぬこう！"); }
        } });
      rafId = requestAnimationFrame(loop);
    };
    spawn(); every(spawn, 2600); loop();
  }

  /* ---------- ライバルレース ---------- */
  function race(words, back) {
    const R = [{id: "turtle", name: "のんびりカメ", t: 110}, {id: "rabbit", name: "すばしこいウサギ", t: 75}, {id: "falcon", name: "はやぶさ", t: 50}];
    const o = overlay(`<div class="h1">だれと勝負する？</div><div class="hint">10問正解でゴール</div>
      ${R.map((r, i) => `<button class="btn ${i ? "" : "green"}" data-r="${i}"><img src="${G}game_race_${r.id}.webp" style="height:44px;vertical-align:middle"> ${r.name}</button>`).join("")}`);
    o.querySelectorAll("[data-r]").forEach(b => b.onclick = () => { o.remove(); go(R[+b.dataset.r]); });
    function go(rv) {
      frame("ライバルレース", `<div class="hud"><span id="sc">0 / 10</span><span>${esc(rv.name)}</span></div>
        <img class="sprite" src="${G}game_race_goal.webp" style="left:92%;top:62%;width:12%">
        <img class="sprite" id="rv" src="${G}game_race_${rv.id}.webp" style="left:8%;top:70%;width:15%;transition:left .3s linear">
        <img class="sprite" id="me" src="${G}game_race_car.webp" style="left:8%;top:84%;width:15%;transition:left .4s">`, "game_race_bg");
      quit(back);
      let score = 0, t0 = performance.now(), over = false; const pool = shuffle(words); let k = 0;
      const tp = typePanel({top: true, getWord: () => pool[k % pool.length], onRight: w => { Practice.answer(w, true, "G"); score++; k++; $("sc").textContent = score + " / 10"; $("me").style.left = (8 + score * 8.4) + "%"; SND.beep(500 + score * 40, .08);
        if (score >= 10 && !over) { over = true; end("ライバルレース", "かち！", back, `${rv.name}に勝った！ タイム ${((performance.now() - t0) / 1000).toFixed(1)}秒`); } },
        onWrong: w => { Practice.answer(w, false, "G"); k++; }});
      tp.refresh();
      every(() => { if (over) return; const p = Math.min(1, (performance.now() - t0) / 1000 / rv.t); $("rv").style.left = (8 + p * 84) + "%";
        if (p >= 1) { over = true; end("ライバルレース", `${score} / 10`, back, `${rv.name}が先にゴール…もう一度挑戦しよう！`); } }, 300);
    }
  }

  /* ---------- ロケット発射 ---------- */
  function rocket(words, back) {
    frame("ロケット発射", `<div class="hud"><span id="tm">60</span><span id="sc">0 km</span></div>
      <img class="sprite bob" id="rk" src="${G}game_rocket_ship.webp" style="left:50%;top:52%;width:16%">`, "game_rocket_bg1");
    quit(back);
    const st = $("stage"); const names = ["発射台", "雲の上", "地球の外", "月", "火星", "土星"];
    let score = 0, t = 60; const pool = shuffle(words); let k = 0;
    const tp = typePanel({getWord: () => pool[k % pool.length], onRight: w => { Practice.answer(w, true, "G"); score++; k++;
      const lv = Math.min(5, Math.floor(score / 3)); st.style.backgroundImage = `url(${G}game_rocket_bg${lv + 1}.webp)`;
      $("sc").textContent = (score * 1000).toLocaleString() + " km　" + names[lv];
      $("rk").animate([{transform: "translate(-50%,-50%)"}, {transform: "translate(-50%,-80%)"}, {transform: "translate(-50%,-50%)"}], {duration: 500}); SND.beep(300, .2, "sawtooth"); },
      onWrong: w => { Practice.answer(w, false, "G"); k++; }});
    tp.refresh();
    every(() => { t--; $("tm").textContent = t; if (t <= 0) end("ロケット発射", (score * 1000).toLocaleString() + " km", back, names[Math.min(5, Math.floor(score / 3))] + " まで到達！"); }, 1000);
  }

  /* ---------- スペルチャレンジ ---------- */
  function spell(words, back) {
    frame("スペルチャレンジ", `<div class="hud"><span id="sc">0 / 10</span><span>うすい文字をなぞって打とう</span></div>
      <div id="big" style="position:absolute;left:20%;right:20%;top:24%;text-align:center;font-size:clamp(30px,6vw,60px);font-weight:900;color:#3a2a10"></div>`, "game_spell_bg");
    quit(back);
    const pool = shuffle(words).slice(0, 10); let k = 0, score = 0;
    const tp = typePanel({ghost: true, getWord: () => pool[k], onRight: w => { Practice.answer(w, true, "G"); score++; $("big").textContent = "⭐ " + w.en; SND.ok(); next(); },
      onWrong: w => { Practice.answer(w, false, "G"); next(); }});
    const next = () => { k++; $("sc").textContent = `${k} / 10`; if (k >= pool.length) return later(() => end("スペルチャレンジ", `${score} / ${pool.length}`, back), 600); };
    tp.refresh();
  }

  /* ---------- 神経衰弱 ---------- */
  function memory(words, back) {
    const ps = []; const seen = new Set();
    shuffle(words).forEach(w => { if (ps.length < 6 && !seen.has(w.ja) && !seen.has(w.en)) { seen.add(w.ja); seen.add(w.en); ps.push(w); } });
    const cards = shuffle(ps.flatMap(w => [{w, t: w.en, en: 1}, {w, t: w.ja, en: 0}]));
    frame("神経衰弱", `<div class="hud"><span id="sc">0 / ${ps.length} ペア</span><span id="fl">めくった 0</span></div>
      <div class="mem">${cards.map((c, i) => `<button class="c" data-i="${i}" style="background-image:url(${G}game_memory_back.webp)"></button>`).join("")}</div>`, "game_memory_table");
    quit(back);
    let open = [], got = 0, flips = 0, lock = false;
    document.querySelectorAll(".mem .c").forEach(b => b.onclick = () => {
      const i = +b.dataset.i; const c = cards[i];
      if (lock || b.classList.contains("open") || b.classList.contains("done")) return;
      b.classList.add("open"); b.textContent = c.t; if (c.en) say(c.w.en); open.push(b); flips++; $("fl").textContent = "めくった " + flips;
      if (open.length < 2) return;
      const [a, d] = open.map(x => cards[+x.dataset.i]);
      if (a.w.id === d.w.id && a.en !== d.en) {
        Practice.answer(a.w, true, "G"); got++; SND.ok(); say(a.w.en);
        open.forEach(x => { x.classList.remove("open"); x.classList.add("done"); }); open = []; $("sc").textContent = `${got} / ${ps.length} ペア`;
        if (got === ps.length) later(() => end("神経衰弱", `${flips} 回でクリア`, back, "全部のペアを見つけた！"), 600);
      } else { lock = true; later(() => { open.forEach(x => { x.classList.remove("open"); x.textContent = ""; }); open = []; lock = false; }, 1000); }
    });
  }

  /* ---------- もぐらたたき ---------- */
  function mole(words, back) {
    const HOLES = [[23.8, 56.6], [50.8, 56.6], [77.7, 56.6], [21.5, 80.3], [51.1, 80.4], [81.4, 80.3]];
    frame("もぐらたたき", `<div class="hud"><span id="sc">0 / 10</span><span id="rd">1 回目</span></div>
      <div id="ml"></div>`, "game_mole_bg",
      `<div class="gq mole-prompt"><div class="jp" id="mjp"></div></div>`);
    quit(back);
    let round = 0, score = 0, lock = false; const pool = shuffle(words);
    const next = () => {
      if (round >= 10) return end("もぐらたたき", `${score} / 10`, back, "日本語に合う英語のもぐらをたたいた！");
      const w = pool[round % pool.length]; round++; $("rd").textContent = round + " 回目";
      $("mjp").textContent = w.ja; lock = false;
      const opts = shuffle([w].concat(Practice.distractors(w, 2, words))); const hs = shuffle([0, 1, 2, 3, 4, 5]).slice(0, 3);
      $("ml").innerHTML = opts.map((o, i) => { const [x, y] = HOLES[hs[i]]; const sc = y > 70 ? 1.12 : 1;
        return `<button class="mole" data-i="${i}" style="left:${x}%;top:${y + 2}%;width:${19 * sc}%;transform:translate(-50%,-100%) scaleY(0)"><img src="${G}game_mole_mole.webp"><b>${esc(o.en)}</b></button>`; }).join("");
      requestAnimationFrame(() => document.querySelectorAll(".mole").forEach(m => m.style.transform = "translate(-50%,-100%) scaleY(1)"));
      document.querySelectorAll(".mole").forEach(m => m.onclick = e => {
        if (lock) return; lock = true; const o = opts[+m.dataset.i]; const ok = o.id === w.id;
        m.querySelector("img").src = G + "game_mole_mole_hit.webp";
        const hm = document.createElement("img"); hm.src = G + "game_mole_hammer.webp"; hm.className = "sprite"; hm.style.cssText = `left:${parseFloat(m.style.left) + 6}%;top:${parseFloat(m.style.top) - 22}%;width:14%;transform:translate(-50%,-50%) rotate(-30deg)`;
        $("stage").appendChild(hm); setTimeout(() => hm.remove(), 400);
        Practice.answer(w, ok, "G"); say(w.en);
        if (ok) { score++; SND.ok(); pop("⭕"); } else { SND.ng(); pop(w.en, "#e04f4f"); }
        $("sc").textContent = score + " / 10";
        later(next, ok ? 700 : 1400);
      });
      later(() => { if (!lock) { lock = true; Practice.answer(w, false, "G"); pop(w.en, "#e04f4f"); say(w.en); later(next, 1200); } }, 6000);
    };
    next();
  }

  /* ---------- ジグソーパズル ---------- */
  function jigsaw(words, back) {
    const s = TT.get(); const got = [1].concat(s.stamps.map(x => x.no)).filter(n => n <= 21);
    const no = got[Math.random() * got.length | 0] || 1; const img = cityImg(no);
    frame("ジグソーパズル", `<div class="hud"><span id="sc">0 / 9 ピース</span><span>${esc(DB.route[no - 1].city)}</span></div>
      <div class="jig">${[...Array(9)].map((_, i) => `<div style="background-image:url(${img});background-position:${(i % 3) * 50}% ${Math.floor(i / 3) * 50}%"></div>`).join("")}</div>
      <div class="gq" id="jq"></div>`, "game_memory_table");
    quit(back);
    const order = shuffle([0, 1, 2, 3, 4, 5, 6, 7, 8]); let got9 = 0, q = 0; const pool = shuffle(words);
    const next = () => {
      if (got9 >= 9 || q >= 15) return later(() => end("ジグソーパズル", `${got9} / 9 ピース`, back, got9 >= 9 ? DB.route[no - 1].city + "の絵が完成！" : "もう少し！"), 800);
      const w = pool[q % pool.length]; q++;
      const opts = shuffle([w].concat(Practice.distractors(w, 3, words)));
      $("jq").innerHTML = `<div class="jp">${esc(w.en)} <button class="iconbtn" style="width:34px;height:34px;font-size:15px" id="js">🔈</button></div>
        <div class="choices" style="margin-top:8px">${opts.map((o, i) => `<button class="choice" style="min-height:52px;padding:8px" data-i="${i}">${esc(o.ja)}</button>`).join("")}</div>`;
      $("js").onclick = () => say(w.en); say(w.en);
      let lock = false;
      document.querySelectorAll("#jq .choice").forEach(b => b.onclick = () => {
        if (lock) return; lock = true; const ok = opts[+b.dataset.i].id === w.id; b.classList.add(ok ? "ok" : "ng");
        Practice.answer(w, ok, "G");
        if (ok) { SND.ok(); document.querySelectorAll(".jig div")[order[got9]].classList.add("on"); got9++; $("sc").textContent = got9 + " / 9 ピース"; } else SND.ng();
        later(next, ok ? 600 : 1300);
      });
    };
    next();
  }

  const MAP = {hanabi, meteor, race, rocket, spell, memory, mole, jigsaw};
  function start(id, words, set, back) { stopAll(); MAP[id](words, back); }
  return {start};
})();
