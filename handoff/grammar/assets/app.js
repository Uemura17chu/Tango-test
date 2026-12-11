/* 英語の文法　一気に総復習 — 画面の枠（ダミーで画面遷移できるところまで）
   読み上げ・採点・ポイント・保存の本実装は ChatGPT が GR_HOOKS を差し替えて行います。 */
(function () {
  "use strict";

  /* ---------- 設定 ---------- */
  var CONFIG = {
    DEMO: false,            // 確認用ボタン（足もと）を出す。公開時は false に。
    PASS_RATE: 0.8,        // 8割合格の基準（完了したセットの正答率）
    SET_SIZES: [5, 10, 20]   // 1セットの問題数の選択肢
  };

  /* ---------- 差し替え口（ChatGPT が本実装に置きかえる） ---------- */
  var memory = { progress: {} };   // 枠の中だけの仮の記録（保存しない）
  var HOOKS = window.GR_HOOKS = Object.assign({
    // 問題を読み込む。unit.bank（例 "M03"）から grammar-M03.json を読む想定。今はダミー3問。
    loadQuestions: function (unit, count) {
      return Promise.resolve(window.GR_SAMPLE_QUESTIONS.slice(0, count));
    },
    // 読み上げ。opts.kind = "sentence" | "choice" | "completed" | "token"
    // 答え合わせ前の文は、空欄を読まないように text に空欄を含めず渡します。
    speak: function (text, opts) { /* ここに読み上げを実装 */ },
    // 採点（ダミー）。本実装では正規化などを ChatGPT が行う。
    check: function (q, answer) {
      if (q.type === "reorder") return answer.join(",") === q.answerTokenIds.join(",");
      return answer === q.answerOptionId;
    },
    // セット完了時。{unitId, correct, total} を受け取り、保存・ポイントを処理して記録を返す。
    onSetFinished: function (r) {
      var rate = r.total ? r.correct / r.total : 0;
      var best = memory.progress[r.unitId];
      if (!best || rate > best.rate) memory.progress[r.unitId] = { rate: rate, correct: r.correct, total: r.total };
    },
    getProgress: function (unitId) { return memory.progress[unitId] || null; }
  }, window.GR_HOOKS || {});

  /* ---------- 小さな道具 ---------- */
  var app = document.getElementById("app");
  function h(tag, attrs, kids) {
    var el = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) {
      var v = attrs[k];
      if (k === "class") el.className = v;
      else if (k === "html") el.innerHTML = v;
      else if (k.slice(0, 2) === "on") el.addEventListener(k.slice(2), v);
      else if (v !== false && v != null) el.setAttribute(k, v === true ? "" : v);
    });
    (kids || []).forEach(function (c) { if (c != null) el.appendChild(typeof c === "string" ? document.createTextNode(c) : c); });
    return el;
  }
  var ICONS = {
    speaker: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4z" fill="#1f6f99"/><path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" stroke="#1f6f99" stroke-width="2" fill="none" stroke-linecap="round"/></svg>',
    sprout: '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M16 28V15" stroke="#2f8a4a" stroke-width="3" stroke-linecap="round"/><path d="M16 16c-1-6-6-9-11-8 0 6 5 9 11 8zM16 13c1-5 5-8 10-7 0 5-4 8-10 7z" fill="#5fc46f"/></svg>',
    leaf: '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M6 26C6 12 15 5 27 5c0 13-8 21-21 21z" fill="#5fc46f"/><path d="M7 25L22 10" stroke="#2f8a4a" stroke-width="2.5" stroke-linecap="round"/></svg>',
    tree: '<svg viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="12" r="9" fill="#5fc46f"/><rect x="14" y="18" width="4" height="10" rx="2" fill="#8a5a2b"/></svg>',
    hill: '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M2 27c5-12 10-16 14-16s9 4 14 16z" fill="#7cc46a"/><circle cx="24" cy="8" r="4" fill="#f2b92c"/></svg>',
    mountain: '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M2 27L12 9l6 9 3-4 9 13z" fill="#5a9fc4"/><path d="M12 9l3 5-3-1-2 2z" fill="#fff"/></svg>',
    star: '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M16 3l3.8 8 8.7 1-6.4 6 1.7 8.6L16 22.4 8.2 26.6 9.9 18 3.5 12l8.7-1z" fill="#f2b92c" stroke="#b9820b" stroke-width="1.5" stroke-linejoin="round"/></svg>',
    check: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="#7cc46a"/><path d="M7 12.5l3.2 3.2L17 9" stroke="#fff" stroke-width="2.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    medal: '<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M20 4h10l4 18h-10zM44 4H34l-4 18h10z" fill="#2c8fd1"/><circle cx="32" cy="40" r="18" fill="#f2c94c" stroke="#b9820b" stroke-width="3"/><path d="M32 29l3.4 7 7.6.8-5.7 5.1 1.6 7.5L32 45.6l-6.9 3.8 1.6-7.5-5.7-5.1 7.6-.8z" fill="#fff6d6"/></svg>',
    pass: '<svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="28" fill="#7cc46a"/><path d="M19 33l9 9 18-19" stroke="#fff" stroke-width="6" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    flag: '<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M16 8v50" stroke="#3d5f75" stroke-width="4" stroke-linecap="round"/><path d="M18 10h30l-6 9 6 9H18z" fill="#7fd0f2"/></svg>'
  };
  function icon(name) { return h("span", { class: "ico", html: ICONS[name] || "" }); }
  function findUnit(id) {
    for (var i = 0; i < GR_LEVELS.length; i++) for (var j = 0; j < GR_LEVELS[i].units.length; j++)
      if (GR_LEVELS[i].units[j].id === id) return { level: GR_LEVELS[i], unit: GR_LEVELS[i].units[j] };
    return null;
  }
  function stateOf(unitId) {
    var p = HOOKS.getProgress(unitId);
    if (!p) return { key: "none", label: "未挑戦" };
    if (p.rate >= 1) return { key: "perfect", label: "完全制覇しました。" };
    if (p.rate >= CONFIG.PASS_RATE) return { key: "pass", label: "8割合格しました。" };
    return { key: "tried", label: "最高 " + Math.round(p.rate * 100) + "%" };
  }
  var LEVEL_ART={sprout:"seed-book",leaf:"paper-plane",tree:"compass",hill:"telescope",mountain:"bridge",star:"peak"};
  function art(name,cls){return h("img",{class:cls||"level-art",src:"assets/art/"+name+".svg",alt:"","aria-hidden":"true"});}
  function shuffled(items){var a=items.slice();for(var i=a.length-1;i>0;i--){var j=Math.floor(Math.random()*(i+1)),v=a[i];a[i]=a[j];a[j]=v;}return a;}
  function readyCount(u){return HOOKS.questionCount?HOOKS.questionCount(u):0;}
  function focusMain() { app.focus({ preventScroll: true }); window.scrollTo(0, 0); }
  // 読み上げボタンの見た目（再生中の表示）
  function sayButton(content, text, kind, cls) {
    var b = h("button", { type: "button", class: "say " + (cls || ""), "aria-label": "読み上げ：" + text },
      [content]);
    b.addEventListener("click", function () {
      b.classList.add("speaking"); setTimeout(function () { b.classList.remove("speaking"); }, 900);
      HOOKS.speak(text, { kind: kind });
    });
    return b;
  }
  // 空欄つきの文を表示用ノードに
  function withBlank(line) {
    var parts = line.split("(　)"); var span = h("span");
    parts.forEach(function (p, i) { span.appendChild(document.createTextNode(p)); if (i < parts.length - 1) span.appendChild(h("span", { class: "blank", "aria-label": "空欄" }, ["　"])); });
    return span;
  }
  // 答え合わせ前の読み上げ用：空欄は読まない
  function speakableBeforeCheck(line) { return line.replace(/^[AB]: /, "").replace("(　)", "…"); }

  // 誤答解説「① … ② … ③ …」を項目ごとに分けて表示
  function steps(text) {
    var parts = String(text).split(/\s*(?=[②③])/);
    if (parts.length < 2) return h("p", null, [text]);
    return h("ul", { class: "fb-steps" }, parts.map(function (t) { return h("li", null, [t.trim()]); }));
  }

  /* ---------- 画面：タイトル ---------- */
  function viewTitle() {
    return h("section", { class: "title-screen", "aria-label": "タイトル" }, [
      h("div", { class: "title-bg", "aria-hidden": "true", html: TITLE_BG }),
      h("div", { class: "title-card" }, [
        art("title-story","hero-art"),
        h("p", { class: "title-en" }, ["ENGLISH GRAMMAR ", h("span", null, ["REVIEW"])]),
        h("h1", { class: "title-ja" }, [h("span", null, ["英語の文法"]), h("span", null, ["一気に総復習"])]),
        h("p", { class: "title-sub" }, ["中学1年から準1級レベルまで"])
      ]),
      h("a", { class: "btn start", href: "#/levels" }, ["▶ 総復習をはじめる"])
    ]);
  }
  var TITLE_BG = '<svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#bfe9fb"/><stop offset="1" stop-color="#e9f7fd"/></linearGradient></defs><rect width="400" height="300" fill="url(#sky)"/><g fill="#ffffff" opacity=".85"><ellipse cx="70" cy="60" rx="46" ry="14"/><ellipse cx="96" cy="52" rx="26" ry="14"/><ellipse cx="320" cy="90" rx="52" ry="15"/><ellipse cx="346" cy="80" rx="28" ry="15"/><ellipse cx="230" cy="250" rx="70" ry="16"/></g><g font-family="Georgia,serif" font-weight="700" fill="#7fc3e3" opacity=".55"><text x="34" y="150" font-size="34">A</text><text x="350" y="200" font-size="30">b</text><text x="300" y="40" font-size="22">is</text><text x="60" y="250" font-size="24">have</text><text x="150" y="40" font-size="20">the</text><text x="330" y="270" font-size="22">to</text></g><g fill="#f2b92c"><path d="M120 110l3 7 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z"/><path d="M290 150l2 5 5 .6-4 3.4 1 5-4-2.4-4 2.4 1-5-4-3.4 5-.6z"/><path d="M250 60l2 4 4 .5-3 3 .7 4-3.7-2-3.7 2 .7-4-3-3 4-.5z"/></g></svg>';

  /* ---------- 画面：ホーム ---------- */
  function viewHome() {
    var wrap = h("div");
    var levels = h("div", {class:"levels"});
    wrap.appendChild(h("p", { class: "lead" }, ["レベルを選んで、苦手な文法の単元に挑戦しよう。正答率8割で合格、全問正解で完全制覇です。"]));
    wrap.appendChild(levels);
    GR_LEVELS.forEach(function (lv) {
      var units = h("div", { class: "units" });
      lv.units.forEach(function (u) {
        var st = readyCount(u) ? stateOf(u.id) : {key:"none",label:"準備中"};
        var btn = h("button", { type: "button", class: "unit-btn is-" + st.key + (readyCount(u) ? "" : " is-empty"),
          "aria-label": u.title + "（" + st.label + "）", onclick: function () { location.hash = "#/unit/" + u.id; } },
          [h("span", { class: "unit-name" }, [u.title]), h("span", { class: "unit-state" }, [st.label])]);
        if (st.key === "pass") btn.appendChild(h("span", { class: "mark", html: ICONS.check }));
        if (st.key === "perfect") btn.appendChild(h("span", { class: "mark", html: ICONS.star }));
        units.appendChild(btn);
      });
      levels.appendChild(h("section", { class: "level", "aria-labelledby": "lv-" + lv.id }, [
        h("div", { class: "level-head" }, [
          art(LEVEL_ART[lv.icon]),
          h("div", null, [h("h2", { class: "level-title", id: "lv-" + lv.id }, [lv.title]), h("span", { class: "level-guide" }, ["目安：" + lv.guide])])
        ]), units]));
    });
    return wrap;
  }

  /* ---------- 画面：単元 ---------- */
  function viewUnit(id) {
    var f = findUnit(id); if (!f) return viewHome();
    var st = stateOf(id);
    var badgeCls = st.key === "perfect" ? "perfect" : st.key === "pass" ? "pass" : "none";
    var btns = h("div", { class: "row" });
    var size=readyCount(f.unit);
    var options=CONFIG.SET_SIZES.filter(function(n){return n<=size;});
    if(size && size<=20 && options.indexOf(size)<0) options.push(size);
    options.forEach(function (n) {
      btns.appendChild(h("button", { type: "button", class: "btn", disabled: !size,
        onclick: function () { startSet(f.unit, n); } }, [n + "問に挑戦"]));
    });
    btns.appendChild(h("a", { class: "btn sub", href: "#/levels" }, ["単元一覧へもどる"]));
    return h("div", { class: "panel" }, [
      art(LEVEL_ART[f.level.icon],"unit-art"),
      h("p", { class: "crumb" }, [f.level.title + "（目安：" + f.level.guide + "）"]),
      h("h1", { style: "margin:0 0 8px" }, [f.unit.title]),
      h("span", { class: "badge " + badgeCls }, [st.label]),
      size ? h("p",{class:"lead",style:"margin-top:12px"},["確認済みの問題："+size+"問"]) : h("p", { class: "lead", style: "margin-top:12px" }, ["この単元の問題は準備中です。"]),
      btns
    ]);
  }

  /* ---------- 練習セット ---------- */
  var run = null; // {unit, qs, i, correct, answered}
  function startSet(unit, n) {
    HOOKS.loadQuestions(unit, n).then(function (qs) {
      if(!qs.length)return;
      run = { unit: unit, qs: qs, i: 0, correct: 0, answered:{}, id: String(Date.now())+"-"+String(Math.random()).slice(2) };
      location.hash = "#/play";
    });
  }

  function viewPlay() {
    if (!run || !run.qs.length) { location.hash = "#/levels"; return h("div"); }
    var q = run.qs[run.i], total = run.qs.length;
    if(run.answered[q.id]){ if(run.i>=total-1){location.hash="#/result";return h("div");} run.i++; return viewPlay(); }
    var root = h("div", { class: "panel play-panel" });
    var qbox=h("div",{class:"question-block"});
    root.appendChild(h("div", { class: "q-top" }, [
      h("div", { class: "progress", role: "progressbar", "aria-valuemin": 0, "aria-valuemax": total, "aria-valuenow": run.i + 1 },
        [h("span", { style: "width:" + ((run.i) / total * 100) + "%" })]),
      h("span", { class: "count" }, [(run.i + 1) + " / " + total])
    ]));
    root.appendChild(qbox);
    qbox.appendChild(h("p", { class: "instruction" }, [q.instructionJa, q.type==="reorder"?null:h("span",{class:"tap-hint"},["英文をタップすると読み上げます"])]));

    // 本文・会話・問題文（タップで読み上げ。空欄は読まない）
    var sent = h("div", { class: "sentence-list" });
    if (q.context && q.type === "mc-reading") {sent.appendChild(sayButton(withBlank(q.context), speakableBeforeCheck(q.context), "sentence"));if(q.context.indexOf(q.prompt)<0) sent.appendChild(sayButton(withBlank(q.prompt),speakableBeforeCheck(q.prompt),"sentence"));}
    else if (q.type === "reorder") sent.appendChild(h("div", { class: "say jp" }, [q.prompt]));
    else q.prompt.split("\n").forEach(function (line) { sent.appendChild(sayButton(withBlank(line), speakableBeforeCheck(line), "sentence")); });
    qbox.appendChild(sent);

    var area = h("div"); root.appendChild(area);
    var checkBtn = h("button", { type: "button", class: "btn", disabled: true }, ["答え合わせ"]);
    var answer = null;

    if (q.type === "reorder") {
      var line = h("div", { class: "answer-line", "aria-label": "並べた答え" });
      var bank = h("div", { class: "token-bank" });
      var placed = [];
      // 表示順はシャッフル（本実装でも同様に）
      var shown = shuffled(q.tokens);
      if(shown.map(function(t){return t.id;}).join()===q.answerTokenIds.join()) shown.push(shown.shift());
      function redraw() {
        line.innerHTML = ""; bank.innerHTML = "";
        placed.forEach(function (t, idx) {
          line.appendChild(h("button", { type: "button", class: "token placed", "aria-label": t.text + "（もどす）",
            onclick: function () { placed.splice(idx, 1); redraw(); } }, [t.text]));
        });
        shown.forEach(function (t) {
          if (placed.indexOf(t) >= 0) return;
          bank.appendChild(h("button", { type: "button", class: "token", onclick: function () { placed.push(t); HOOKS.speak(t.text,{kind:"token"}); redraw(); } }, [t.text]));
        });
        answer = placed.map(function (t) { return t.id; });
        checkBtn.disabled = placed.length !== q.tokens.length;
      }
      area.appendChild(line); area.appendChild(bank); redraw();
    } else {
      var list = h("div", { class: "choices", role: "radiogroup", "aria-label": "選択肢" });
      var shownOpts = shuffled(q.options); // 並び順と正答は切りはなす
      shownOpts.forEach(function (o, k) {
        var card = h("div", { class: "choice", "data-id": o.id });
        var main = h("button", { type: "button", class: "choice-main", role: "radio", "aria-checked": "false",
          onclick: function () {
            HOOKS.speak(o.text,{kind:"choice"});
            if(run.answered[q.id])return;
            answer = o.id; checkBtn.disabled = false;
            list.querySelectorAll(".choice").forEach(function (c) { c.classList.toggle("selected", c === card); c.querySelector(".choice-main").setAttribute("aria-checked", c === card ? "true" : "false"); });
          } }, [h("span", { class: "choice-key" }, [String(k + 1)]), o.text]);
        card.appendChild(main); list.appendChild(card);
      });
      area.appendChild(list);
    }

    var actions = h("div", { class: "row q-actions" }, [checkBtn, h("a", { class: "btn sub", href: "#/unit/" + run.unit.id }, ["単元へもどる"])]);
    root.appendChild(actions);

    checkBtn.addEventListener("click", function () {
      if(answer===null||checkBtn.disabled||run.answered[q.id])return;
      var ok = HOOKS.check(q, answer);
      run.answered[q.id]={correct:ok};
      if (ok) run.correct++;
      checkBtn.disabled = true;
      if(q.type === "reorder") area.querySelectorAll("button").forEach(function(b){b.disabled=true;});
      if(!ok)root.classList.add("is-wrong");
      if (q.type !== "reorder") area.querySelectorAll(".choice").forEach(function (c) {
        var id = c.getAttribute("data-id");
        if (id === q.answerOptionId) c.classList.add("correct");
        else if (id === answer) c.classList.add("wrong");
      });
      var fb = h("div", { class: "feedback " + (ok ? "ok" : "ng"), role: "status" }, [
        h("h3", null, [ok ? "正解！" : "おしい！"]),
        ok ? h("p", null, [q.explanationJa]) : steps(q.type === "reorder" ? (q.orderFeedbackJa || q.explanationJa) : (q.feedbackByOptionId[answer] || q.explanationJa)),
        h("p", { class: "label" }, ["完成した英文（タップで読み上げ）"]),
        sayButton(h("span", null, [q.completedSentence]), q.completedSentence, "completed"),
        h("p", { class: "label" }, ["日本語の意味"]),
        h("p", null, [q.translationJa])
      ]);
      root.insertBefore(fb, actions);
      var last = run.i >= run.qs.length - 1;
      var next = h("button", { type: "button", class: "btn", onclick: function () {
        if (last) location.hash = "#/result"; else { run.i++; render(); }
      } }, [last ? "結果を見る" : "次の問題"]);
      actions.insertBefore(next, actions.firstChild);
      checkBtn.remove(); next.focus();
    });
    return root;
  }

  /* ---------- 画面：結果 ---------- */
  var lastResult = null;
  function viewResult() {
    if (run) {
      if(Object.keys(run.answered).length!==run.qs.length){location.hash="#/unit/"+run.unit.id;return h("div");}
      var r = { unitId: run.unit.id, correct: run.correct, total: run.qs.length, runId:run.id };
      HOOKS.onSetFinished(r);
      lastResult = { unit: run.unit, correct: r.correct, total: r.total };
      run = null;
    }
    if (!lastResult) { location.hash = "#/levels"; return h("div"); }
    return resultPanel(lastResult);
  }
  function resultPanel(res) {
    var rate = res.total ? res.correct / res.total : 0;
    var kind = rate >= 1 ? "perfect" : rate >= CONFIG.PASS_RATE ? "pass" : "none";
    var msg = kind === "perfect" ? "完全制覇しました。" : kind === "pass" ? "8割合格しました。" : "あと少し！ 8割で合格です。";
    return h("div", { class: "panel result" }, [
      h("p", { class: "crumb" }, [res.unit.title]),
      h("p", { class: "score" }, [res.correct + " / " + res.total]),
      h("p", { class: "rate" }, ["正答率 " + Math.round(rate * 100) + "%"]),
      h("div", { class: "award " + kind }, [kind === "perfect" ? art("result-badge","result-art") : h("span", { html: ICONS[kind === "pass" ? "pass" : "flag"] }), h("strong", null, [msg])]),
      h("div", { class: "row", style: "justify-content:center" }, [
        h("button", { type: "button", class: "btn", onclick: function () { startSet(res.unit, res.total); } }, ["もう一度"]),
        h("a", { class: "btn sub", href: "#/unit/" + res.unit.id }, ["単元へもどる"]),
        h("a", { class: "btn sub", href: "#/levels" }, ["単元一覧へ"])
      ])
    ]);
  }

  /* ---------- 画面の切りかえ ---------- */
  function render() {
    var hash = location.hash || "#/", view;
    var m = hash.match(/^#\/unit\/([\w-]+)/);
    if (m) view = viewUnit(m[1]);
    else if (hash === "#/play") view = viewPlay();
    else if (hash === "#/result") view = viewResult();
    else if (hash === "#/levels") view = viewHome();
    else view = viewTitle();
    document.body.classList.toggle("on-title", view.classList.contains("title-screen"));
    app.innerHTML = ""; app.appendChild(view); focusMain();
  }
  window.addEventListener("hashchange", function(){if(HOOKS.stopAudio)HOOKS.stopAudio();render();});

  /* ---------- 確認用（ダミーの達成状態） ---------- */
  if (CONFIG.DEMO) {
    var bar = document.getElementById("demoBar"); bar.hidden = false;
    bar.addEventListener("click", function (e) {
      var v = e.target.getAttribute && e.target.getAttribute("data-demo"); if (!v) return;
      if (v === "reset") { memory.progress = {}; lastResult = null; location.hash = "#/levels"; render(); return; }
      var u = GR_LEVELS[0].units[v === "80" ? 0 : 1];
      var total = 10, correct = v === "80" ? 8 : 10;
      HOOKS.onSetFinished({ unitId: u.id, correct: correct, total: total });
      lastResult = { unit: u, correct: correct, total: total };
      location.hash = "#/result"; render();
    });
  }

  render();
})();
