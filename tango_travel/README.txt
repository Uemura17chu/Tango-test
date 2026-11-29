単語トラベル（TANGO TRAVEL）第1版　ファイルの説明

■ GitHubへの入れ方
  このフォルダ「tango_travel」を、そのまま Tango-test の中にアップロードします。
  開くURL：https://uemura17chu.github.io/Tango-test/tango_travel/
  生徒は Safari で開き、共有ボタン →「ホーム画面に追加」から使います。

■ フォルダの中身
  index.html ............ アプリ本体（トップ画面）
  css/style.css ......... 見た目
  js/config.js .......... 先生が書きかえる設定（卒業年ごとのデータを消す日・ポイント・カードのランクなど）
  js/core.js ............ 記録・ポイント・出席番号・報告QR（ミッションのHTMLとも共通）
  js/app.js / practice.js / games.js ... 画面・練習・単語ゲーム（練習の中。ポイントがたまる）
  js/manga.js ........... 本屋で読む漫画（1話ごとのコマのデータと、読む画面）。絵は img/manga/ep01/
  js/play.js ............ トップのコインを押すと出る「コインで使えるもの」（ごほうびゲームなど。1回 GAME_COST ポイント）
  js/qrcode.js .......... QRを作る部品（MITライセンス）
  data/words.csv ........ 英単語の一覧（1〜3年 New Words、カテゴリ、基本の単語）
  data/route.csv ........ 217都市の旅のルート
  img/chars ............. 人物（10人×4ポーズ、背景を消したもの）
  img/cities ............ 都市の背景（1〜21都市目。22都市目からは絵ができしだい city022.webp … と足す）
  img/game・img/cards・img/ui ... ゲーム・会員カード・コインなどの絵
  audio ................. タイトル曲・アルバム曲（はじめは音なし。スピーカーボタンで鳴る）
  missions/missions.js .. ミッション（冬休み・夏休みの宿題など）の一覧
  missions/fuyu2026/ .... 冬休みミッション（冬休みの宿題アプリ。HTMLは別のまま）

■ 単語を直したいとき
  data/words.csv を書きかえてアップロードします（Excelで開いて、CSV UTF-8 で保存）。
  列：id, grade(学年), program, section, english, japanese, type, spell(つづり問題に出す=1),
      required(Program練習に出す=1), category, region, basic(小学校で出会った単語=1), alt(別の正解)
  ※ id は記録のもとになるので、すでにある行の id は変えないでください。足すときは最後に新しい番号で。

■ 都市の絵を足したいとき
  img/cities/ に city022.webp のような名前で入れ、js/app.js の「no <= 21」の数字を増やします。

■ ミッション（夏休みの宿題など）を足したいとき
  1. missions フォルダに新しいフォルダ（例：natsu2027）を作り、HTMLと画像を入れる
  2. missions/missions.js のリストに1行足す（from〜to の間だけトップにボタンが出る）
  3. HTMLの中で ../../js/config.js と ../../js/core.js を読みこみ、
     1日分が終わったら TT.missionDay("natsu2027", "3日目", 30)、
     全部終わったら TT.missionComplete("natsu2027", "夏休みミッション", 300) を呼ぶと、
     単語トラベルのポイント通帳にポイントが入ります。

■ 冬休みミッションの期間
  missions/missions.js の from / to を、配る日と締め切りに合わせて書きかえてください（今は 2026-12-01〜2027-01-31）。

■ 報告QRの中身（先生用の読み取りアプリで使う）
  TT1|学年|通し番号|1年の番号|2年の番号|3年の番号|カード|今の都市|覚えた単語数|答えた問題数|正解数|
  聞く|話す|書く|読む|ゲーム|直近30日の旅した日|旅した日の合計|ポイント|ミッション|Program別(覚えた/全部)|日付
  長いときは TTP|id|1/2|… のように分かれて出ます。

■ 第2版で足すもの
  先生用の読み取りアプリ（QR→Forms、復元QR、番号修正QR）、
  旅先のお楽しみ（レストラン・映画館・本屋・より道の旅）の中身、英語の説明文を読んで答える問題
