(function () {
  "use strict";
  // 進み具合は生徒ごと（同じ端末を別の生徒が使っても混ざらない）。単語トラベルの記録ごとの番号 s.gram.id で分ける
  const WHO=(()=>{try{const x=JSON.parse(localStorage.getItem("tangoTravel_v1"));return x&&x.gram&&x.gram.id?String(x.gram.id):"";}catch(e){return "";}})();
  const KEY="uemura_grammar_grr_progress_v1"+(WHO?":"+WHO:"");
  // 問題は bank/grammar-Mxx.json（中学 M01〜M24、各100問）。dot の確認済み14問と M08 の意味つき指示は、組みこみ時に反映ずみ。
  const COUNTS={"H01": 100, "H02": 100, "M01": 100, "M02": 100, "M03": 100, "M04": 100, "M05": 100, "M06": 100, "M07": 100, "M08": 100, "M09": 100, "M10": 100, "M11": 100, "M12": 100, "M13": 100, "M14": 100, "M15": 100, "M16": 100, "M17": 100, "M18": 100, "M19": 100, "M20": 100, "M21": 100, "M22": 100, "M23": 100, "M24": 100};
  const BANK_V="20261211";
  const cache={};
  function loadBank(id){
    if(cache[id])return Promise.resolve(cache[id]);
    return fetch("bank/grammar-"+id+".json?v="+BANK_V).then(r=>r.ok?r.json():[]).then(a=>(cache[id]=Array.isArray(a)?a:[])).catch(()=>[]);
  }
  const blank=()=>({version:1,progress:{},recentRuns:[]});
  let memory=blank(), recorded=new Set(), active=null;
  try {const d=JSON.parse(localStorage.getItem(KEY));if(d&&d.version===1&&d.progress&&Array.isArray(d.recentRuns))memory=d;}catch(e){}
  function save(){try{localStorage.setItem(KEY,JSON.stringify(memory));}catch(e){}}
  function stopAudio(){if(active){active.pause();active=null}if(window.speechSynthesis)window.speechSynthesis.cancel();}
  function voice(text,options){
    stopAudio();
    const clean=String(text).replace(/\(\s*\)|[（(][ 　]+[）)]/g," … ").replace(/^[AB]:\s*/,"").trim();
    if(!clean)return;
    const file=(window.GR_AUDIO||{})[clean];
    if(file){const a=new Audio(file);active=a;a.play().catch(()=>{if(active===a){active=null;speakNative(clean)}});return;}
    speakNative(clean);
  }
  function speakNative(clean){
    if(!window.speechSynthesis||!window.SpeechSynthesisUtterance){
      const note=document.getElementById("audioStatus");
      if(note)note.textContent="このブラウザーでは読み上げが利用できません。";
      return;
    }
    const u=new SpeechSynthesisUtterance(clean);
    const english=window.speechSynthesis.getVoices().filter(v=>/^en[-_]/i.test(v.lang));
    u.lang="en-US";u.rate=.9;
    const picked=english.find(v=>/^en[-_]US$/i.test(v.lang)&&v.localService)||english.find(v=>/^en[-_]US$/i.test(v.lang))||english[0];
    if(picked){u.voice=picked;u.lang=picked.lang;}
    window.speechSynthesis.speak(u);
  }
  // 単語をさわったとき：その単語だけを鳴らす（文全体は読まない）。音読さんの単語音声 ../audio/w/ を使い、ないときは端末の声
  function speakWord(word){
    stopAudio();
    const w=String(word||"").replace(/’/g,"'").replace(/^[^A-Za-z]+|[^A-Za-z]+$/g,"");
    if(!w)return;
    const hash=(window.GR_WORDS||{})[w.toLowerCase()];
    if(!hash){speakNative(w);return;}
    const a=new Audio("../audio/w/w_"+hash+".mp3");active=a;
    a.onerror=()=>{if(active===a){active=null;speakNative(w)}};
    a.play().catch(()=>{if(active===a){active=null;speakNative(w)}});
  }
  function mix(a){const x=a.slice();for(let i=x.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[x[i],x[j]]=[x[j],x[i]];}return x;}
  window.GR_HOOKS={
    questionCount:u=>COUNTS[u.bank]||0,
    loadQuestions:(u,n)=>loadBank(u.bank).then(a=>mix(a).slice(0,n)),
    speak:voice,speakWord,stopAudio,
    check:(q,a)=>q.type==="reorder"?Array.isArray(a)&&a.length===q.answerTokenIds.length&&a.every((x,i)=>x===q.answerTokenIds[i]):a===q.answerOptionId,
    getProgress:id=>Object.hasOwn(memory.progress,id)?memory.progress[id]:null,
    onSetFinished:r=>{
      if(!r||typeof r.runId!=="string"||!Number.isInteger(r.total)||r.total<=0||!Number.isInteger(r.correct)||r.correct<0||r.correct>r.total||recorded.has(r.runId)||memory.recentRuns.includes(r.runId))return;
      if(!/^[a-z0-9-]+$/i.test(r.unitId)||["constructor","prototype","__proto__"].includes(r.unitId))return;
      const prev=memory.progress[r.unitId],rate=r.correct/r.total;recorded.add(r.runId);
      memory.recentRuns.push(r.runId);memory.recentRuns=memory.recentRuns.slice(-80);
      if(!prev||rate>prev.rate)memory.progress[r.unitId]={rate,correct:r.correct,total:r.total};
      save();
    }
  };
})();
