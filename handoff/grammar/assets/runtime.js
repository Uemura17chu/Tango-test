(function () {
  "use strict";
  const KEY="uemura_grammar_grr_progress_v1";
  const bank=window.GR_REVIEWED||{};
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
  function mix(a){const x=a.slice();for(let i=x.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[x[i],x[j]]=[x[j],x[i]];}return x;}
  window.GR_HOOKS={
    questionCount:u=>(bank[u.bank]||[]).length,
    loadQuestions:(u,n)=>Promise.resolve(mix(bank[u.bank]||[]).slice(0,n)),
    speak:voice,stopAudio,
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
