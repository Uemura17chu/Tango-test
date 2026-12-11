/* 動作確認用のダミー問題（3問）。本番では問題バンクの JSON（grammar-XXX.json）に差し替えます。
   形式は問題バンクと同じです：options / answerOptionId / feedbackByOptionId / completedSentence / translationJa、
   並べかえは tokens / answerTokenIds / orderFeedbackJa。 */
window.GR_SAMPLE_QUESTIONS = [
  { id: "demo-001", type: "mc-sentence", instructionJa: "（　）に入るものを1つ選びましょう。",
    prompt: "These days, Ken (　) soccer every Sunday.",
    options: [ {id:"a",text:"plays"}, {id:"b",text:"play"}, {id:"c",text:"played"}, {id:"d",text:"playing"} ],
    answerOptionId: "a", completedSentence: "These days, Ken plays soccer every Sunday.",
    translationJa: "最近、ケンは毎週日曜日にサッカーをしています。",
    explanationJa: "主語 Ken は三人称単数。今の習慣なので plays。",
    clueJa: "Ken と every Sunday",
    feedbackByOptionId: {
      b: "① play は主語が I・you・複数のときの形です。 ② Ken（＝he）を見ましょう。 ③ 正しくは plays。",
      c: "① played は過去形です。 ② These days・every Sunday（今の習慣）を見ましょう。 ③ 正しくは plays。",
      d: "① playing だけでは文の動詞になりません。 ② 主語 Ken のあとを見ましょう。 ③ 正しくは plays。" } },
  { id: "demo-002", type: "mc-dialogue", instructionJa: "会話の（　）に入るものを1つ選びましょう。",
    prompt: "A: Where is Yumi?\nB: She (　) in the library now.",
    options: [ {id:"a",text:"is studying"}, {id:"b",text:"studies"}, {id:"c",text:"studying"}, {id:"d",text:"is study"} ],
    answerOptionId: "a", completedSentence: "She is studying in the library now.",
    translationJa: "A：ユミはどこ？ B：今、図書館で勉強しているよ。",
    explanationJa: "now があるので現在進行形 is＋-ing。",
    clueJa: "now",
    feedbackByOptionId: {
      b: "① studies はふだんの習慣を表します。 ② now を見ましょう。 ③ 正しくは is studying。",
      c: "① be動詞がありません。 ② She のあとを見ましょう。 ③ 正しくは is studying。",
      d: "① is のあとに原形は続けません。 ② is のあとの形を見ましょう。 ③ 正しくは is studying。" } },
  { id: "demo-003", type: "reorder", instructionJa: "日本語に合うように、語句を並べかえましょう。",
    prompt: "私は本を読むのを楽しみます。",
    tokens: [ {id:"t1",text:"I"}, {id:"t2",text:"enjoy"}, {id:"t3",text:"reading"}, {id:"t4",text:"books."} ],
    answerTokenIds: ["t1","t2","t3","t4"], completedSentence: "I enjoy reading books.",
    translationJa: "私は本を読むのを楽しみます。", explanationJa: "enjoy のあとは -ing。",
    clueJa: "enjoy＋-ing", orderFeedbackJa: "まちがえやすい例：I reading enjoy books.（×）" }
];
