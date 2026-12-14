単語トラベル まとめ版（Claude）：授業時間のお知らせ2件 ＋ もぐらたたきスマホ修正
土台：Uemura17chu/Tango-test main 5feec96（2026-12-14 00:04）
この1つで、17:59のClaude版ZIP と 18:18のdot版 mole-mobile.patch の両方を置きかえます（2つを別々に当てないでください。index.html がぶつかります）。

変えたファイル（5つ。同じ場所に上書き、または combined.patch を git apply）
  tango_travel/index.html          … 版番号だけ：style.css 20261214-mole／games.js 20261214-mole／play.js 2.52-hours
  tango_travel/js/play.js          … コインで使えるものの黄色い案内を平日8:30〜15:40だけ表示（Claude版）
  tango_travel/rewards/music/index.html … 「授業中に音楽を流すことは、先生の許可がない限りひかえましょう。」を同じ時間だけ表示（Claude版）
  tango_travel/js/games.js         … もぐらたたき：問題欄を盤面の外に出せる形に（dot版のまま）
  tango_travel/css/style.css       … 600px以下だけ問題欄を盤面の上へ（dot版のまま）

テスト（Chromium・まとめた状態で）
  黄色：火8:29かくれる／8:30表示／15:39表示／15:40かくれる／土・12/24かくれる、開いたまま切りかわり
  音楽の案内：開いたまま8:29→8:30で表示
  もぐらたたき：390px 問題欄とモグラの重なり0（修正前は1）・正解で1/10、1024px 配置は修正前と同じ・正解で1/10
  JSエラーなし
未確認：iPad・スマホの実機
変えていないもの：spendlock.js・core.js・config.js、コイン・ゲーム制限、出題・採点、ポイント、学習記録、成績QR、引っ越しQR
