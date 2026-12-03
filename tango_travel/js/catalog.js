/* =========================================================
   コインで使えるもの の一覧（ゲーム・音楽・本）
   ・新しいものを足すときは、この一覧に1行足すだけ。
   ・added（入れた日）が新しいものほど左上に並び、入れてから14日間「NEW」が付く。
   ・値段は config.js の GAME_COST / BOOK_COST / MUSIC_COST で決まる。
   type:  game＝ゲーム　music＝音楽　book＝本・漫画・絵本
   ========================================================= */
window.TT_CATALOG = [
  // ---- 本 ----
  {id: "konchu", type: "book", kind: "本", title: "エンサイクロペディア 昆虫百科事典", desc: "そうなんだ！びっくり昆虫10", img: "books/konchu/images/cover.webp", href: "books/konchu/index.html", added: "2026-12-04"},
  {id: "rekishi", type: "book", kind: "本", title: "流れでつかむ 日本の歴史", desc: "旧石器時代から現代まで", img: "books/rekishi/images/hist_cover.webp", href: "books/rekishi/index.html", added: "2026-12-04"},
  {id: "chiri", type: "book", kind: "本", title: "地形でつながる 47都道府県", desc: "山脈・川・平野から、日本の暮らしを読む", img: "books/chiri/images/geo_cover.webp", href: "books/chiri/index.html", added: "2026-12-04"},
  {id: "manabi", type: "book", kind: "本", title: "学びの扉", desc: "勉強が少し楽になる、心理学の12の秘密", img: "books/manabi/diagrams/cover.svg", href: "books/manabi/index.html", added: "2026-12-04"},
  {id: "drawing", type: "book", kind: "本", title: "君でも描ける！イラストの描き方", desc: "丸・三角・四角から始める12のレッスン", img: "books/drawing/diagrams/cover.svg", href: "books/drawing/index.html", added: "2026-12-04"},
  {id: "chinese", type: "book", kind: "本", title: "你好！超かんたん中国語", desc: "ひとことで、世界が広がる小さな旅", img: "books/chinese/images/cover.svg", href: "books/chinese/index.html", added: "2026-12-04"},
  {id: "recipe", type: "book", kind: "本", title: "君でも作れる！はじめての料理", desc: "自分で作ると、もっとおいしい！", img: "books/recipe/images/cover.svg", href: "books/recipe/index.html", added: "2026-12-04"},
  {id: "koe", type: "book", kind: "絵本", title: "絵本「声が見えるまち」", desc: "きみの声は、ここにある。", img: "books/koe/images/cover.webp", href: "books/koe/index.html", added: "2026-12-02"},
  {id: "ep01", type: "book", kind: "漫画", manga: true, title: "漫画「ケシゴム団をやっつけろ！」", desc: "第1話「消えた Thank you」　京都編", img: "img/cities/city002.webp", added: "2026-11-29"},
  {id: "ep02", type: "book", kind: "漫画", soon: true, title: "漫画「ケシゴム団をやっつけろ！」", desc: "第2話　準備中（台北編）", img: "img/cities/city013.webp", added: "2000-01-01"},

  // ---- ゲーム（外のページ） ----
  {id: "solar", type: "game", title: "🚀 ソーラーダッシュ", desc: "光の輪をくぐって、太陽系を横断しよう", img: "games/solar/cover.webp", href: "games/solar/index.html", added: "2026-12-04"},
  {id: "yoake", type: "game", ticket: true, title: "🌌 夜明けまで、あと5枚", desc: "1回の交換で5回遊べる、オーロラの駅の物語", img: "games/yoake/aurora.webp", href: "games/yoake/index.html", added: "2026-12-04"},
  // ---- ゲーム（単語トラベルの中のごほうびゲーム：play.js） ----
  {id: "mole", type: "game", builtin: true, added: "2026-11-01"},
  {id: "meteor", type: "game", builtin: true, added: "2026-11-01"},
  {id: "rocket", type: "game", builtin: true, added: "2026-11-01"},
  {id: "hanabi", type: "game", builtin: true, added: "2026-11-01"},
  {id: "race", type: "game", builtin: true, added: "2026-11-01"},
  {id: "block", type: "game", builtin: true, added: "2026-11-01"},
  {id: "cities", type: "game", builtin: true, added: "2026-11-01"},
  {id: "s_rest", type: "game", soon: true, title: "🍽️ レストラン", desc: "準備中", img: "img/game/game_hanabi_bg2.webp", added: "2000-01-01"},
  {id: "s_movie", type: "game", soon: true, title: "🎬 映画館", desc: "準備中", img: "img/game/game_rocket_bg6.webp", added: "2000-01-01"},
  {id: "s_trip", type: "game", soon: true, title: "🧳 より道の旅", desc: "準備中", img: "img/game/game_race_bg.webp", added: "2000-01-01"},

  // ---- 音楽（1回買えば、何回でも聞ける） ----
  {id: "m_humming", type: "music", title: "🎵 Humming Calluses", desc: "約1分10秒", src: "games/solar/audio/humming-calluses.m4a", img: "games/solar/worlds/venus.webp", added: "2026-12-04"},
  {id: "m_semi", type: "music", title: "🎵 半導体", desc: "約1分10秒", src: "games/solar/audio/semiconductor.mp3", img: "games/solar/worlds/earth.webp", added: "2026-12-04"},
  {id: "m_cobalt", type: "music", title: "🎵 Cobalt Thunder", desc: "約2分", src: "games/solar/audio/cobalt-thunder.m4a", img: "games/solar/worlds/neptune.webp", added: "2026-12-04"}
];
