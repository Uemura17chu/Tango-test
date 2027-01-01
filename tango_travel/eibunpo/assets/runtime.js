(function () {
  "use strict";
  // 進み具合は生徒ごと（同じ端末を別の生徒が使っても混ざらない）。単語トラベルの記録ごとの番号 s.gram.id で分ける
  const WHO=(()=>{try{const x=JSON.parse(localStorage.getItem("tangoTravel_v1"));return x&&x.gram&&x.gram.id?String(x.gram.id):"";}catch(e){return "";}})();
  const KEY="uemura_grammar_grr_progress_v1"+(WHO?":"+WHO:"");
  // 問題は bank/grammar-Mxx.json（中学 M01〜M24、各100問）。dot の確認済み14問と M08 の意味つき指示は、組みこみ時に反映ずみ。
  const COUNTS={"H01": 100, "H02": 100, "M01": 100, "M02": 100, "M03": 100, "M04": 100, "M05": 100, "M06": 100, "M07": 100, "M08": 100, "M09": 100, "M10": 100, "M11": 100, "M12": 100, "M13": 100, "M14": 100, "M15": 100, "M16": 100, "M17": 100, "M18": 100, "M19": 100, "M20": 100, "M21": 100, "M22": 100, "M23": 100, "M24": 100};
  const BANK_V="20270101b";
  const cache={};
  function loadBank(id){
    if(cache[id])return Promise.resolve(cache[id]);
    return fetch("bank/grammar-"+id+".json?v="+BANK_V).then(r=>r.ok?r.json():[]).then(a=>(cache[id]=Array.isArray(a)?a:[])).catch(()=>[]);
  }
  const blank=()=>({version:1,progress:{},recentRuns:[]});
  let memory=blank(), recorded=new Set(), active=null, persisted=false, stale=false, lastGot=null;
  /* 12/22 21:11 dot さんの指摘：2つの画面（タブ）で同じ記録を開くと、古い画面の保存が、先に保存した課題と正解の記録を消してしまう。
     → 保存する前に、保存されている最新の記録を読みなおして、この画面の記録と合わせてから保存する（消さない）。
        ・単元の合格：単元ごとに、よいほうの正答率。・最近の回：両方。・課題の「正解した問題」「やりきった印」：両方。
        ・いまの課題（cur）：あとから決めたほう（curAt＝決めた時刻）。やりきって cur をしまったのも「決めた」に入る。
     → 単語トラベルの記録が消された／登録し直された（記録の番号 s.gram.id がちがう）、またはこの保存場所が消されたあとの古い画面は、
        保存しない・ポイントの記録も書かない。「開き直してください」の案内を出す（消した記録を古い画面で復活させない）。 */
  function readStored(){try{const d=JSON.parse(localStorage.getItem(KEY));if(d&&d.version===1&&d.progress&&Array.isArray(d.recentRuns))return d;}catch(e){}return null;}
  function nowWho(){try{const x=JSON.parse(localStorage.getItem("tangoTravel_v1"));return x&&x.gram&&x.gram.id?String(x.gram.id):"";}catch(e){return "";}}
  { const d=readStored(); if(d){memory=d;persisted=true;} }
  function isStale(){
    if(stale)return true;
    if(nowWho()!==WHO){stale=true;return true;}
    if(persisted&&!readStored()){stale=true;return true;}
    return false;
  }
  function staleNotice(){
    if(typeof document==="undefined"||!document.body||document.getElementById("grStale"))return;
    const o=document.createElement("div");o.id="grStale";
    o.style.cssText="position:fixed;inset:0;z-index:99999;background:rgba(20,20,40,.72);display:flex;align-items:center;justify-content:center;padding:20px";
    o.innerHTML='<div style="background:#fff;border-radius:18px;max-width:420px;width:100%;padding:22px 20px;text-align:center;font-weight:800;line-height:1.7;color:#222">'+
      '<div style="font-size:22px;margin-bottom:8px">🔄 開き直してください</div>'+
      '<div style="font-size:17px">記録が新しくなりました（べつの画面で、消した・登録し直した など）。<br>記録をまちがえないように、この画面では保存しません。<br>単語トラベルから開き直してね。</div>'+
      '<button id="grStaleGo" style="margin-top:14px;font-size:19px;font-weight:900;padding:12px 26px;border:0;border-radius:999px;background:#2e7d32;color:#fff">開き直す</button></div>';
    document.body.appendChild(o);
    document.getElementById("grStaleGo").onclick=()=>{try{sessionStorage.setItem("tt_back","home");}catch(e){}location.href="../index.html";};
  }
  function mergeKadai(a,b){   // a：保存されている、b：この画面
    a=a&&typeof a==="object"?a:{};b=b&&typeof b==="object"?b:{};
    const out={ok:Object.assign({},a.ok||{},b.ok||{}),done:Object.assign({},a.done||{},b.done||{})};
    const ta=+a.curAt||0,tb=+b.curAt||0, useB=tb>ta||(tb===ta&&b.cur!==undefined&&a.cur===undefined);
    out.cur=(useB?b.cur:a.cur)||null; out.curAt=Math.max(ta,tb);
    return out;
  }
  function merge(st){
    if(!st)return memory;
    const m={version:1,progress:Object.assign({},st.progress),recentRuns:[]};
    Object.keys(memory.progress||{}).forEach(id=>{const x=memory.progress[id],y=m.progress[id];if(!y||(x&&x.rate>y.rate))m.progress[id]=x;});
    const seen={};(st.recentRuns||[]).concat(memory.recentRuns||[]).forEach(r=>{if(!seen[r]){seen[r]=1;m.recentRuns.push(r);}});m.recentRuns=m.recentRuns.slice(-80);
    if(st.kadai||memory.kadai)m.kadai=mergeKadai(st.kadai,memory.kadai);
    return m;
  }
  function refresh(){if(isStale())return;const st=readStored();if(st)memory=merge(st);}
  function save(){
    if(isStale()){staleNotice();return false;}
    const keep=memory;memory=merge(readStored());
    try{localStorage.setItem(KEY,JSON.stringify(memory));persisted=true;return true;}catch(e){memory=keep;return false;}
  }
  if(typeof window!=="undefined")window.addEventListener("storage",e=>{if(e.key===KEY||e.key==="tangoTravel_v1"||e.key===null){if(isStale())staleNotice();else refresh();}});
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
    getProgress:id=>{refresh();return Object.hasOwn(memory.progress,id)?memory.progress[id]:null;},
    isStale:()=>{const x=isStale();if(x)staleNotice();return x;},
    // 12/22 上村先生「あなたの課題をこれで克服！！」：課題の記録は、この保存場所の memory.kadai（生徒ごと）だけ。
    // {cur:{ids,at,kind,from}, ok:{問題id:1}（正解したことのある問題）, done:{課題の印:日付}}
    // 読むときは、いつも保存されている最新と合わせてから（ほかの画面が先に保存した分も見える）
    kadaiGet:()=>{refresh();const k=memory.kadai&&typeof memory.kadai==="object"?memory.kadai:{};lastGot=JSON.stringify(k.cur||null);return {cur:k.cur||null,ok:Object.assign({},k.ok||{}),done:Object.assign({},k.done||{})};},
    // 書くとき：いまの課題（cur）を変えたら、変えた時刻 curAt を記録（2つの画面で合わせるとき、あとから決めたほうを使う）
    kadaiPut:k=>{if(isStale()){staleNotice();return false;}refresh();const keep=memory.kadai,old=memory.kadai&&memory.kadai.cur;
      const nk={cur:k.cur||null,ok:k.ok||{},done:k.done||{},curAt:(keep&&+keep.curAt)||0};
      // 12/22 21:25 dot さん：この画面が kadaiGet で受けとった cur をそのまま返してきたとき（正解の印をつけただけ など）は、
      // 受けとったあとにほかの画面が決めた新しい課題を、古い cur で置きかえない。cur を本当に変えたとき（受けとったものとちがう）だけ、あとから決めたことにする。
      const mine=JSON.stringify(nk.cur);
      if(lastGot!==null&&mine===lastGot)nk.cur=old||null;
      else if(JSON.stringify(old||null)!==mine)nk.curAt=Math.max(Date.now(),nk.curAt+1);
      memory.kadai=nk;if(save())return true;memory.kadai=keep;return false;},
    loadBank,
    onSetFinished:r=>{
      if(r&&r.unitId==="kadai")return;   // 課題の練習は、単元の合格・完全制覇には数えない
      if(!r||typeof r.runId!=="string"||!Number.isInteger(r.total)||r.total<=0||!Number.isInteger(r.correct)||r.correct<0||r.correct>r.total||recorded.has(r.runId)||memory.recentRuns.includes(r.runId))return;
      if(!/^[a-z0-9-]+$/i.test(r.unitId)||["constructor","prototype","__proto__"].includes(r.unitId))return;
      if(isStale()){staleNotice();return;}
      refresh();if(memory.recentRuns.includes(r.runId))return;
      const prev=memory.progress[r.unitId],rate=r.correct/r.total;recorded.add(r.runId);
      memory.recentRuns.push(r.runId);memory.recentRuns=memory.recentRuns.slice(-80);
      if(!prev||rate>prev.rate)memory.progress[r.unitId]={rate,correct:r.correct,total:r.total};
      save();
    }
  };
})();
