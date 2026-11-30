/* =========================================================
   先生用の回収表（Excel）の列の並び
   - 単語トラベルの報告QRの列のあとに、1年に3回（夏・冬・春）×3学年＝9つの休みに65列ずつ確保する
   - 9 × 65列 = 585列。中身がまだない休みの列は空のまま
   - どのミッションがどの枠に入るかは missions/missions.js の grades と season で決まる
   - 読み取りページ（これから作る）は、この並びでExcelに書き出す
   ========================================================= */
window.TT_LAYOUT = (() => {
  const base = ["出席番号（今の学年）", "名前", "学年", "通し番号", "1年の番号", "2年の番号", "3年の番号", "会員カード", "今の都市",
    "覚えた単語数", "答えた問題数", "正解数", "聞く", "話す", "書く", "読む", "ゲーム", "直近30日の旅した日", "旅した日の合計",
    "ポイント", "Program別（覚えた/全部）", "報告した日"];
  const COLS = 65;
  // 冬休み（fuyu2026）の65列：名前・番号・スタンプ ＋ 力だめし前・後 ＋ 20日×（リスニング・スピーキング・つづり）
  const fuyu = ["名前", "出席番号", "スタンプの数", "はじめの力だめし", "さいごの力だめし"];
  for (let d = 1; d <= 20; d++) fuyu.push(d + "日目 リスニング", d + "日目 スピーキング", d + "日目 つづり");
  const blank = title => Array.from({length: COLS}, (_, i) => title + " " + (i + 1));
  // 1年に3回（夏・冬・春）× 3学年 = 9つの枠。ミッションは missions.js の grades と season で枠に入る
  // 1年冬（fuyu2026）だけ、65列の中身の名前が決まっている
  const missions = [];
  [1, 2, 3].forEach(g => ["夏", "冬", "春"].forEach(se => {
    const title = g + "年 " + se + "休み";
    missions.push({key: g + "-" + se, grade: g, season: se, title, cols: (g === 1 && se === "冬") ? fuyu : blank(g + "年" + se)});
  }));
  missions.forEach(m => { if (m.cols.length !== COLS) throw new Error(m.id + " の列が65ではありません"); });
  return {base, missions, COLS, total: base.length + missions.length * COLS};
})();
