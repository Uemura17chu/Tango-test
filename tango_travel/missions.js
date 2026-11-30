/* =========================================================
   ミッション（春休み・夏休み・冬休みの宿題など）の一覧
   - from〜to の間だけ、トップにボタンが出ます（grades:[1] なら1年生だけ）
   - ready: false の行は「枠」だけ。HTMLができたら true にすると出ます
   - 新しいミッションのHTMLは missions/_template/index.html をコピーして作ると、
     ポイント・旅した日・報告QRへの記録が最初からつながっています
   ========================================================= */
window.TT_MISSIONS = [
  // 1年生
  {id: "fuyu2026",  title: "冬休みミッション", icon: "⛄", url: "missions/fuyu2026/index.html",  from: "2026-11-28", to: "2027-01-20", grades: [1]},
  {id: "haru2027",  title: "春休みミッション", icon: "🌸", url: "missions/haru2027/index.html",  from: "2027-03-19", to: "2027-04-07", grades: [1], ready: false},
  // 2年生
  {id: "natsu2027", title: "夏休みミッション", icon: "🌻", url: "missions/natsu2027/index.html", from: "2027-07-17", to: "2027-08-31", grades: [2], ready: false},
  {id: "fuyu2027",  title: "冬休みミッション", icon: "⛄", url: "missions/fuyu2027/index.html",  from: "2027-12-18", to: "2028-01-20", grades: [2], ready: false},
  {id: "haru2028",  title: "春休みミッション", icon: "🌸", url: "missions/haru2028/index.html",  from: "2028-03-18", to: "2028-04-07", grades: [2], ready: false},
  // 3年生
  {id: "natsu2028", title: "夏休みミッション", icon: "🌻", url: "missions/natsu2028/index.html", from: "2028-07-15", to: "2028-08-31", grades: [3], ready: false},
  {id: "fuyu2028",  title: "冬休みミッション", icon: "⛄", url: "missions/fuyu2028/index.html",  from: "2028-12-16", to: "2029-01-20", grades: [3], ready: false}
];
