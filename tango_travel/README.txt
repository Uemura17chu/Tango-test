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

■ ミッション（春休み・夏休み・冬休みの宿題など）
  missions/missions.js に、3年間分の枠が用意してあります。
    1年：冬（fuyu2026・できている）、春（haru2027）
    2年：夏（natsu2027）、冬（fuyu2027）、春（haru2028）
    3年：夏（natsu2028）、冬（fuyu2028）
  作り方：
  1. missions/_template フォルダをコピーして、名前をその枠の id にする（例：haru2027）
  2. 中の index.html の MISSION_ID を同じ名前にして、問題や画面を作る
  3. missions.js のその行の ready: false を ready: true にする。日付も合わせる
  ひな形では、1日分を終えるとポイント・旅した日が入り、記録は報告QRにも入ります。

■ 冬休みミッションの期間
  missions/missions.js の from / to を、配る日と締め切りに合わせて書きかえてください（今は 2026-12-01〜2027-01-31）。

■ 報告QRの中身（先生用の読み取りアプリで使う）
  TT1|学年|通し番号|1年の番号|2年の番号|3年の番号|カード|今の都市|覚えた単語数|答えた問題数|正解数|
  聞く|話す|書く|読む|ゲーム|直近30日の旅した日|旅した日の合計|ポイント|ミッション|Program別(覚えた/全部)|日付|
  ミッションの記録（例 fuyu2026=… 冬休みミッションの成果QRと同じ中身。名前・番号・20日分・前後テスト）
  長いときは TTP|id|1/2|… のように分かれて出ます。

■ 番号・名前をまちがえて登録したとき（修正QR）
  先生：teacher/fix.html を開く（https://uemura17chu.github.io/Tango-test/tango_travel/teacher/fix.html）
        まちがった番号・正しい番号・正しい名前を入れて「修正QRを作る」
  生徒：トップのいちばん下「🔧 先生のQRを読む」→「📷 QRを写す・選ぶ」で写す
  ・番号と名前だけが直る（練習の記録・ポイント・都市はそのまま。冬休みミッションの番号と名前も直る）
  ・まちがった番号が同じ端末でだけ効く／7日間／1台1回

■ 第2版で足すもの
  先生用の読み取りアプリ（QR→Forms、復元QR、番号修正QR）、
  旅先のお楽しみ（レストラン・映画館・本屋・より道の旅）の中身、英語の説明文を読んで答える問題
