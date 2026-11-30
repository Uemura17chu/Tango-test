/* =========================================================
   ミッション（夏休み・冬休み・春休みの宿題など）の一覧
   - 1年に3回（夏・冬・春）× 3年分の枠。season と grades で、回収表のどの65列に入るかが決まる
   - from〜to の間だけ、その学年のトップにボタンが出ます
   - ready: false の行は「枠」だけ。HTMLができたら true にすると出ます
   - 新しいミッションのHTMLは missions/_template/index.html をコピーして作る
   - 次の学年（2029年入学など）で使うときは、id と日付を新しくした行を足す
   ========================================================= */
window.TT_MISSIONS = [
  // 1年生
  {id: "natsu2026", season: "夏", grades: [1], title: "夏休みミッション", icon: "🌻", url: "missions/natsu2026/index.html", from: "2026-07-18", to: "2026-08-31", ready: false},
  {id: "fuyu2026",  season: "冬", grades: [1], title: "冬休みミッション", icon: "⛄", url: "missions/fuyu2026/index.html",  from: "2026-11-28", to: "2027-01-20"},
  {id: "haru2027",  season: "春", grades: [1], title: "春休みミッション", icon: "🌸", url: "missions/haru2027/index.html",  from: "2027-03-19", to: "2027-04-07", ready: false},
  // 2年生
  {id: "natsu2027", season: "夏", grades: [2], title: "夏休みミッション", icon: "🌻", url: "missions/natsu2027/index.html", from: "2027-07-17", to: "2027-08-31", ready: false},
  {id: "fuyu2027",  season: "冬", grades: [2], title: "冬休みミッション", icon: "⛄", url: "missions/fuyu2027/index.html",  from: "2027-12-18", to: "2028-01-20", ready: false},
  {id: "haru2028",  season: "春", grades: [2], title: "春休みミッション", icon: "🌸", url: "missions/haru2028/index.html",  from: "2028-03-18", to: "2028-04-07", ready: false},
  // 3年生（3年の春休みは卒業後なので、ふつうは使わない）
  {id: "natsu2028", season: "夏", grades: [3], title: "夏休みミッション", icon: "🌻", url: "missions/natsu2028/index.html", from: "2028-07-15", to: "2028-08-31", ready: false},
  {id: "fuyu2028",  season: "冬", grades: [3], title: "冬休みミッション", icon: "⛄", url: "missions/fuyu2028/index.html",  from: "2028-12-16", to: "2029-01-20", ready: false},
  {id: "haru2029",  season: "春", grades: [3], title: "春休みミッション", icon: "🌸", url: "missions/haru2029/index.html",  from: "2029-03-17", to: "2029-04-07", ready: false}
];
