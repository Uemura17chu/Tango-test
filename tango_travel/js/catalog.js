/* =========================================================
   コインで使えるもの の一覧（ゲーム・音楽・本）
   ・新しいものを足すときは、この一覧に1行足すだけ。
   ・added（入れた日）が新しいものほど左上に並び、入れてから14日間「NEW」が付く。
   ・値段は config.js の GAME_COST / BOOK_COST / MUSIC_COST で決まる。cost: を書いた作品は、その値段（例：東海道五十七次）。
   type:  game＝ゲーム　music＝音楽　book＝本・漫画・絵本
   bg:    カードの絵の位置の調整（なくてもよい。絵の上下に余白がある表紙だけ）
   rw:    ごほうび作品（rewards/rw.js で値段・回数・持っているかを管理。値段は config.js の REWARD_COSTS）
   ========================================================= */
window.TT_CATALOG = [
  // ---- ごほうび作品（2026年12月） ----
  {id: "rw_town", rw: "town", type: "game", title: "🏮 街に明かりをつける", desc: "夜の街をなぞって、明かりをつけよう", img: "rewards/town/img/02-lit-town.webp", href: "rewards/town/index.html", added: "2026-12-05"},
  {id: "rw_museum", rw: "museum", type: "book", kind: "体験型の読み物", title: "なくしもの博物館", desc: "絵にさわって進む、3つの短いお話", img: "rewards/museum/img/00-entrance.webp", href: "rewards/museum/index.html", added: "2026-12-05"},
  {id: "rw_f87", rw: "f87", type: "book", kind: "特別な体験", title: "87階の展望室", desc: "招待状から始まる、遠い空への旅", img: "rewards/f87/img/01-opening-approved.webp", href: "rewards/f87/index.html", added: "2026-12-05"},
  // ---- 本 ----
  {id: "ai_robot_future", type: "book", kind: "好奇心の本棚", title: "AIとロボットの未来", desc: "全14章", img: "books/ai_robot_future/images/scene-01.webp", href: "books/ai_robot_future/index.html", added: "2026-12-04"},
  {id: "animals", type: "book", kind: "好奇心の本棚", title: "世界の珍しい動物", desc: "全10章", img: "books/animals/images/scene-01.webp", href: "books/animals/index.html", added: "2026-12-04"},
  {id: "architecture", type: "book", kind: "好奇心の本棚", title: "世界の不思議な建築物", desc: "全10章", img: "books/architecture/images/01.webp", href: "books/architecture/index.html", added: "2026-12-04"},
  {id: "deep_sea", type: "book", kind: "好奇心の本棚", title: "深海生物図鑑", desc: "全10章", img: "books/deep_sea/images/scene-20.webp", href: "books/deep_sea/index.html", added: "2026-12-04"},
  {id: "illusions", type: "book", kind: "好奇心の本棚", title: "錯視と脳の不思議", desc: "全10章", img: "books/illusions/images/scene-02.webp", href: "books/illusions/index.html", added: "2026-12-04"},
  {id: "invention_history", type: "book", kind: "好奇心の本棚", title: "人類の発明と失敗の歴史", desc: "全10章", img: "books/invention_history/images/scene-02.webp", href: "books/invention_history/index.html", added: "2026-12-04"},
  {id: "island", type: "book", kind: "好奇心の本棚", title: "無人島で生き抜く方法", desc: "全10章", img: "books/island/images/scene-02.webp", href: "books/island/index.html", added: "2026-12-04"},
  {id: "languages", type: "book", kind: "好奇心の本棚", title: "世界の言語と文字", desc: "全10章", img: "books/languages/images/scene-03.webp", href: "books/languages/index.html", added: "2026-12-04"},
  {id: "law", type: "book", kind: "好奇心の本棚", title: "身近な犯罪と法律", desc: "全10章", img: "books/law/images/scene-01.webp", href: "books/law/index.html", added: "2026-12-04"},
  {id: "money", type: "book", kind: "好奇心の本棚", title: "お金と経済のしくみ", desc: "全10章", img: "books/money/images/scene-02.webp", href: "books/money/index.html", added: "2026-12-04"},
  {id: "psychology", type: "book", kind: "好奇心の本棚", title: "心を動かす心理学", desc: "全10章", img: "books/psychology/images/scene-01.webp", href: "books/psychology/index.html", added: "2026-12-04"},
  {id: "railway", type: "book", kind: "好奇心の本棚", title: "鉄道と乗り物の進化", desc: "全10章", img: "books/railway/images/scene-01.webp", href: "books/railway/index.html", added: "2026-12-04"},
  {id: "sports", type: "book", kind: "好奇心の本棚", title: "世界のスポーツ図鑑", desc: "全10章", img: "books/sports/images/scene-01.webp", href: "books/sports/index.html", added: "2026-12-04"},
  {id: "universe", type: "book", kind: "好奇心の本棚", title: "宇宙の果てには何がある？", desc: "全10章", img: "books/universe/images/scene-02.webp", href: "books/universe/index.html", added: "2026-12-04"},
  {id: "world_myths", type: "book", kind: "好奇心の本棚", title: "世界の神話と伝説", desc: "全10章", img: "books/world_myths/images/scene-01.webp", href: "books/world_myths/index.html", added: "2026-12-04"},
  {id: "konchu", type: "book", kind: "本", title: "エンサイクロペディア 昆虫百科事典", desc: "そうなんだ！びっくり昆虫10", img: "books/konchu/images/cover.webp", href: "books/konchu/index.html", added: "2026-12-04"},
  {id: "rekishi", type: "book", kind: "本", title: "流れでつかむ 日本の歴史", desc: "旧石器時代から現代まで", img: "books/rekishi/images/hist_cover.webp", href: "books/rekishi/index.html", added: "2026-12-04"},
  {id: "chiri", type: "book", kind: "本", title: "地形でつながる 47都道府県", desc: "山脈・川・平野から、日本の暮らしを読む", img: "books/chiri/images/geo_cover.webp", href: "books/chiri/index.html", added: "2026-12-04"},
  {id: "manabi", type: "book", kind: "本", title: "学びの扉", desc: "勉強が少し楽になる、心理学の12の秘密", img: "books/manabi/diagrams/cover.svg", href: "books/manabi/index.html", added: "2026-12-04"},
  {id: "drawing", type: "book", kind: "本", title: "君でも描ける！イラストの描き方", desc: "丸・三角・四角から始める12のレッスン", img: "books/drawing/diagrams/cover.svg", href: "books/drawing/index.html", added: "2026-12-04"},
  {id: "chinese", type: "book", kind: "本", title: "你好！超かんたん中国語", desc: "ひとことで、世界が広がる小さな旅", img: "books/chinese/images/cover.webp", bg: "background-size:auto 212%;background-position:center 50%", href: "books/chinese/index.html", added: "2026-12-04"},
  {id: "recipe", type: "book", kind: "本", title: "君でも作れる！はじめての料理", desc: "自分で作ると、もっとおいしい！", img: "books/recipe/images/cover.webp", href: "books/recipe/index.html", added: "2026-12-04"},
  {id: "koe", type: "book", kind: "絵本", title: "絵本「声が見えるまち」", desc: "きみの声は、ここにある。", img: "books/koe/images/cover.webp", href: "books/koe/index.html", added: "2026-12-02"},
  {id: "tokaido-v1", shelf: "tokaido", type: "book", kind: "漫画", cost: 100, title: "漫画「漢字トラベル 東海道五十七次」第1巻", desc: "5人の東海道の旅　第1〜10話（第1話から順に公開）", img: "books/tokaido/art/cover.webp", href: "books/tokaido/index.html?v=1", added: "2026-12-17"},
  {id: "500-yen-four-futures", type: "book", kind: "漫画", title: "漫画「500円の、その先。」", desc: "選べる4つの未来（4話セット）", img: "books/500yen/art/kaito-1.webp", href: "books/500yen/index.html", added: "2026-12-05"},
  {id: "ep01", type: "book", kind: "漫画", manga: true, title: "漫画「ケシゴム団をやっつけろ！」", desc: "第1話「消えた Thank you」　京都編", img: "img/cities/city002.webp", added: "2026-11-29"},

  // ---- ゲーム（外のページ） ----
  {id: "solar", rw: "solar", type: "game", title: "🚀 ソーラーダッシュ", desc: "光の輪をくぐって、太陽系を横断しよう", img: "games/solar/cover.webp", href: "games/solar/ten.html", added: "2026-12-04"},
  // 12/31 上村先生：レオ・キラと話そう【先生だけの版】。teacherOnly：先生の確認用番号のときだけカードを出す（play.js）。日にちで自動に開くことは、ない。
  //   生徒に出すときは、teacherOnly を外して from: "2027-01-01" などにし、games/kaiwa/index.html の TEACHER_ONLY を false にする（2か所）。
  //   selfpay：交換は、開いた先のページの中で（レオ・キラそれぞれ 3000。一度 交換したら何回でも）。カードの値段は cost を出すだけ。
  {id: "kaiwa", type: "game", selfpay: true, cost: 3000, from: "2027-01-01", title: "💬 レオ・キラと話そう", desc: "話しかけてくれる友だち。レオとキラ、どちらにする？", freeTxt: "1人 3000。一度 交換すれば、何回でも", img: "games/kaiwa/cover.webp", href: "games/kaiwa/index.html", added: "2027-01-01"},
  {id: "wakaremichi", type: "game", selfpay: true, cost: 100, title: "🧭 人生 分かれ道ゲーム", desc: "生まれてから30歳まで。道は、自分で決める", img: "games/wakaremichi/cover.webp", href: "games/wakaremichi/index.html", added: "2026-12-29"},
  {id: "yoake", type: "game", ticket: true, title: "🌌 夜明けまで、あと5枚", desc: "1回の交換で5回遊べる、オーロラの駅の物語", img: "games/yoake/aurora.webp", href: "games/yoake/index.html", added: "2026-12-04"},
  // ---- ゲーム（単語トラベルの中のごほうびゲーム：play.js） ----
  {id: "mole", rw: "bi_mole", type: "game", builtin: true, added: "2026-11-01"},
  {id: "meteor", rw: "bi_meteor", type: "game", builtin: true, added: "2026-11-01"},
  {id: "rocket", rw: "bi_rocket", type: "game", builtin: true, added: "2026-11-01"},
  {id: "hanabi", rw: "bi_hanabi", type: "game", builtin: true, added: "2026-11-01"},
  {id: "race", rw: "bi_race", type: "game", builtin: true, added: "2026-11-01"},
  {id: "block", rw: "bi_block", type: "game", builtin: true, added: "2026-11-01"},
  {id: "cities", rw: "bi_cities", type: "game", builtin: true, added: "2026-11-01"},
  // 12/25 上村先生：レストランは「レで終わっちゃいけないしりとり」（日本語）。絵は使わない。30コインで10回（rewards/rw.js の restaurant）
  {id: "rw_restaurant", rw: "restaurant", type: "game", title: "🍽️ レストラン", desc: "「れ」で終わったら負けのしりとり", img: "img/game/game_hanabi_bg2.webp", href: "rewards/restaurant/index.html", added: "2026-12-25"},
  {id: "theater", type: "game", free: true, kind: "映画館", freeTxt: "入場無料・映画1本200コイン", title: "🎬 シアター17", desc: "英語のショート映画3本（字幕つき）", img: "rewards/theater/img/stars-02.webp", href: "rewards/theater/index.html", added: "2026-12-05"},
  {id: "music", type: "music", free: true, kind: "音楽", freeTxt: "入場無料・全20曲", title: "🎧 ミュージックルーム", desc: "新作17曲と既存3曲。交換後は何度でも聞ける", img: "rewards/music/art/song01.webp", href: "rewards/music/index.html", added: "2026-12-07"},
  // 12/27：ことばの部屋を最初の画面からここへ移した（無料）。勉強なので、平日の昼間も開く（study）
  {id: "kotoba", type: "game", free: true, study: true, kind: "ことば", freeTxt: "無料・何度でも", title: "🌏 ことばの部屋", desc: "英語の級・中国語・ロシア語", img: "img/cities/city031.webp", href: "kotoba.html", added: "2026-12-05"},
  {id: "russian", type: "game", free: true, kind: "ことば", freeTxt: "無料・何度でも", title: "🪆 はじめてのロシア語", desc: "マトリョーシカといっしょに、かずとあいさつ", img: "rewards/russian/img/entrance.webp", href: "rewards/russian/index.html", added: "2026-12-05"},
  {id: "dino", type: "game", free: true, freeTxt: "卵は無料・おせわ1回10コイン", title: "🥚 ひとりぼっちの卵", desc: "卵を育てて、仲間の島へ帰そう。恐竜図鑑つき", img: "rewards/dino/img/forest.webp", href: "rewards/dino/index.html", added: "2026-12-05"},
  {id: "rw_gakki", rw: "gakki", type: "game", kind: "楽器", title: "🎵 にじいろ木琴", desc: "タップでドレミ。木琴・ピアノ・ふえ・ベル", img: "rewards/gakki/img/thumb.webp", href: "rewards/gakki/index.html", added: "2026-12-05"},
  {id: "rw_yorimichi", rw: "yorimichi", type: "game", title: "🧳 より道の旅", desc: "英語の看板をたよりに、地図にない町へ", img: "rewards/yorimichi/img/map-0.webp", href: "rewards/yorimichi/index.html", added: "2026-12-05"},

  // ---- 音楽（1回交換すれば、何回でも聞ける） ----
  {id: "m_humming", type: "music", title: "🎵 Humming Calluses", desc: "約1分10秒", src: "rewards/music/audio/humming-calluses.mp3", img: "rewards/music/art/humming.webp", added: "2026-12-04"},
  {id: "m_semi", type: "music", title: "🎵 半導体", desc: "約1分10秒", src: "games/solar/audio/semiconductor.mp3", img: "rewards/music/art/semiconductor.webp", added: "2026-12-04"},
  {id: "m_cobalt", type: "music", title: "🎵 Cobalt Thunder", desc: "約2分", src: "rewards/music/audio/cobalt-thunder.mp3", img: "rewards/music/art/cobalt.webp", added: "2026-12-04"}
];
