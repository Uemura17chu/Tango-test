/* レベルと文法単元の設定（仮の枠）。
   単元の最終整理は ChatGPT が行います。
   bank: 共通ポータル用問題バンクの unitId（grammar-M01.json など）。未定は null。 */
window.GR_LEVELS = [
  { id: "L1", title: "中学1年終了レベル", guide: "級別英語検定5級レベル", icon: "sprout",
    units: [
      { id: "be",        title: "be動詞",         bank: "M01" },
      { id: "verb",      title: "一般動詞",       bank: "M02" },
      { id: "3sg",       title: "三単現",         bank: "M03" },
      { id: "wh",        title: "疑問詞",         bank: "M04" },
      { id: "commands", title: "命令文・感嘆文", bank: "M05" },
      { id: "pronoun",   title: "代名詞",         bank: "M07" },
      { id: "noun",      title: "名詞・冠詞",     bank: "M06" },
      { id: "prep",      title: "前置詞",         bank: "M08" }
    ] },
  { id: "L2", title: "中学2年終了レベル", guide: "級別英語検定4級レベル", icon: "leaf",
    units: [
      { id: "past",      title: "過去形",         bank: "M09" },
      { id: "prog",      title: "進行形",         bank: "M10" },
      { id: "modal",     title: "助動詞",         bank: "M12" },
      { id: "future",    title: "未来の表現",     bank: "M11" },
      { id: "compare",   title: "比較",           bank: "M16" },
      { id: "inf",       title: "不定詞",         bank: "M17" },
      { id: "gerund",    title: "動名詞",         bank: "M18" },
      { id: "conj",      title: "接続詞",         bank: "M19" },
      { id: "syntax", title: "文型・語順", bank: "M20" }
    ] },
  { id: "L3", title: "中学3年終了レベル", guide: "級別英語検定3級レベル", icon: "tree",
    units: [
      { id: "passive",   title: "受け身",         bank: "M13" },
      { id: "perfect",   title: "現在完了",       bank: "M14" },
      { id: "perfect-progressive", title: "現在完了進行形", bank: "M15" },
      { id: "participle",title: "分詞",           bank: "M21" },
      { id: "relative",  title: "関係代名詞",     bank: "M22" },
      { id: "indirect",  title: "間接疑問文",     bank: "M23" },
      { id: "subj1",     title: "仮定法の基礎",   bank: "M24" }
    ] },
  { id: "L4", title: "高校2年終了レベル", guide: "級別英語検定準2級レベル", icon: "hill",
    units: [
      { id: "tense2",    title: "時制の発展",     bank: "H01" },
      { id: "modal2",    title: "助動詞の発展",   bank: "H02" },
      { id: "inf2",      title: "不定詞の発展",   bank: "H04" },
      { id: "passive2", title: "受動態の発展", bank: "H03" },
      { id: "gerund2", title: "動名詞の発展", bank: "H05" },
      { id: "compare2", title: "比較の発展", bank: "H08" }
    ] },
  { id: "L5", title: "高校3年終了レベル", guide: "級別英語検定2級レベル", icon: "mountain",
    units: [
      { id: "partcon",   title: "分詞構文",       bank: "H06" },
      { id: "relative2", title: "関係詞の発展",   bank: "H07" },
      { id: "subj2",     title: "仮定法の発展",   bank: "H09" },
      { id: "emphasis",  title: "強調・倒置",     bank: "H15" },
      { id: "linking2", title: "接続表現・従属節", bank: "H10" },
      { id: "speech", title: "話法と時制の一致", bank: "H11" },
      { id: "nouns2", title: "名詞・限定詞・数量", bank: "H12" },
      { id: "pronoun2", title: "代名詞・照応", bank: "H13" },
      { id: "agreement", title: "一致と否定", bank: "H14" },
      { id: "syntax2", title: "文型・語法", bank: "H16" }
    ] },
  { id: "L6", title: "級別英語検定準1級レベル", guide: "応用", icon: "star",
    units: [
      { id: "inversion", title: "倒置",           bank: null },
      { id: "linking",   title: "接続表現の応用", bank: null },
      { id: "complex",   title: "複文",           bank: null },
      { id: "usage",     title: "語法の応用", bank: null }
    ] }
];
