"use strict";
const ID="yorimichi", KEY="tt_yorimichi_v1", SLOT="tt_yorimichi_run_v1", MS=180000;
const towns=[
 ["海辺の港町","Harbor Town","赤い灯台","Follow the light.",["ピンクの貝がら","小さな赤い灯台","星の銀色の魚"],["This is a shell.","The lighthouse is red.","The fish is silver."],["Beach","Market","Lighthouse"]],
 ["雪の村","Snow Village","雪の山小屋","It is warm inside.",["雪の結晶","赤い手ぶくろ","雪のスノーグローブ"],["It is snowing.","My mittens are red.","There is a house inside."],["Bridge","Bakery","Mountain Hut"]],
 ["砂ばくのオアシス","Desert Oasis","オアシスの泉","There is water here.",["ナツメヤシの実","青い水がめ","金色の太陽"],["Dates are sweet.","The jar is blue.","The sun is bright."],["Dunes","Shop","Spring"]],
 ["花の市場の町","Flower Market Town","花の市場","Do you like flowers?",["白いデイジー","ピンクのチューリップ","花びらのブローチ"],["This flower is white.","I like pink tulips.","Look at these colors."],["Station","Park","Flower Market"]],
 ["山のお寺の町","Mountain Temple Town","山のお寺","The temple is up there.",["小さなコケの石","山のお寺の鐘","ひすいの葉"],["This stone is small.","Can you hear the bell?","The leaf is green."],["Forest","Lake","Temple"]],
 ["運河の町","Canal Town","運河の船着き場","Let’s take a boat.",["紙の船","小さな石の橋","月夜の小舟"],["This boat is made of paper.","Go across the bridge.","Look at the moon."],["Bridge","Gift Shop","Boat Dock"]]
];
const coords=[[9,77],[16,56],[27,66],[38,53],[29,32],[43,22],[55,38],[65,25],[67,56],[80,63],[91,42]];
const words=[
 [["Hello! Are you a traveler?","こんにちは。旅行者ですか？"],["Yes, I am.","はい、そうです。"],["It is two dollars.","２ドルです。"],["Turn left.","左に曲がって。"]],
 [["This is two dollars.","２ドルです。"],["$2","２ドル"],["$1","１ドル"],["$5","５ドル"]],
 [["Go straight and turn right.","まっすぐ進んで、右に曲がって。"],["Go straight, then right.","まっすぐ、次に右"],["Turn left first.","先に左へ"],["Go straight, then left.","まっすぐ、次に左"]],
 [["Oh no! It’s raining!","雨が降ってきた。何を買う？"],["An umbrella.","かさ"],["A T-shirt.","Ｔシャツ"],["A pencil.","えんぴつ"]],
 [["Would you like some water?","お水はいかがですか？"],["Yes, please.","はい、お願いします。"],["It is a bridge.","橋です。"],["I am twelve.","１２歳です。"]],
 [["There is a park next to the shop.","店のとなりに公園があります。"],["Next to the shop.","店のとなり"],["Behind the station.","駅のうら"],["In the shop.","店の中"]],
];
const routeQuestions=[
 [0,1,2,3,4,5,0,1,4,5],[3,0,1,2,5,4,3,1,0,4],[4,3,2,1,0,5,4,1,2,0],[0,5,3,4,1,2,5,3,2,1],[2,1,0,5,4,3,1,4,0,3],[5,2,1,4,3,0,2,5,4,0]
];
const rar=["ふつう","ちょっとめずらしい","レア"];
const $=id=>document.getElementById(id), app=$("app");
let run=null,tick=null,screen="home",chosen=-1,message="",tapAudio=null;
const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
function get(sel,fallback){try{return JSON.parse(localStorage.getItem(sel))??fallback;}catch{return fallback;}}
function set(sel,f){try{localStorage.setItem(sel,JSON.stringify(f));}catch{}}
const book=get(KEY,{cards:{},visits:[0,0,0,0,0,0]});
function num(){return Object.keys(book.cards).length;}
const buyButton=(s,a,cl="")=>'<button class="'+cl+'" data-a="'+a+'">'+s+'</button>';
const mapImg=(i)=>"img/map-"+i+".webp";
const goalImg=(i)=>"img/goal-"+i+".webp";
const guest=(i,h=false)=>"img/guest-"+i+(h?"-happy":"")+".webp";
const card=(t,i)=>"img/card-"+t+"-"+i+".webp";
function money(){$("wallet").textContent=(RW.PROTO?"試作 ":"")+RW.points()+"ポイント　のこり"+(RW.isTester()?"∞":RW.plays(ID))+"回";}
function speak(s){if(!s)return;if(tapAudio)tapAudio.pause();if("speechSynthesis" in window)speechSynthesis.cancel();const slug=s.toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");
 const a=new Audio("audio/"+slug+".mp3");tapAudio=a;
 a.play().catch(()=>{if(tapAudio!==a||!("speechSynthesis" in window))return;const u=new SpeechSynthesisUtterance(s);u.lang="en-US";u.rate=.88;speechSynthesis.speak(u);});}
function hero(t,sub,alt,img=mapImg(0)){return '<section class="hero" style="--hero:url('+img+')"><small>ONE DAY DETOUR</small><h1>'+t+'</h1><p>'+sub+'</p>'+(alt?'<div class="row">'+alt+'</div>':'')+'</section>';}
function home(){
 if(screen==="play"){message="旅の途中です。最後まで進むか、画面下の「旅を終える」を押してください。";const n=$("note");if(n)n.textContent=message;return;}
 clearInterval(tick);screen="home";run=null;chosen=-1;money();const have=RW.isTester()||RW.plays(ID)>0||RW.activeRun(ID), reg=RW.registered();
 const btn=!reg?"<p>学校用の本体から入ってください。</p>":have?buyButton(RW.activeRun(ID)&&get(SLOT,null)?"つづきから":"町のくじを引く","draw","primary"):RW.PROTO?buyButton(RW.ITEMS[ID].cost+"コインで"+RW.ITEMS[ID].n+"回分を交換する","buy","primary"):"<p>単語トラベルの一覧で、コインと"+RW.ITEMS[ID].n+"回分を交換してね。</p>";
 app.innerHTML=hero("より道の旅","英語の看板をたよりに、知らない小さな町へ。<br>１回３分、６つの町と18枚のおみやげ。",btn+buyButton("おみやげ棚 "+num()+"/18","shelf"))+'<section class="shell"><h2>きょうは、どの町へ？</h2><p>くじで町を選ぶと１回使います。途中で間違えても、答えを見て先へ進めます。</p><div class="tiles">'+towns.map(([n],i)=>'<article class="tile"><img src="'+mapImg(i)+'" alt=""><p>'+n+'</p></article>').join("")+'</div><p class="hint">'+(RW.PROTO?"試作用ポイントで遊べます。本物の残高や学校の報告には反映しません。":"成績・報告QRへの反映はありません。")+'</p><p class="notice" id="note" role="status">'+esc(message)+'</p></section>';
}
function price(){const r=RW.buy(ID);message=r.ok?RW.ITEMS[ID].n+"回分を取得しました。町のくじを引こう。":(r.locked?"":r.msg);home();}
function draw(){
 if(run)return;const g=RW.start(ID);if(!g.ok){message="のこりの回数がありません。";home();return;}
 const old=get(SLOT,null);if(g.resumed&&old&&old.town>=0&&old.town<towns.length) run=old;
 else {const low=Math.min(...book.visits);const pool=book.visits.map((n,i)=>n<=low+1?i:-1).filter(n=>n>=0);const town=pool[Math.floor(Math.random()*pool.length)];run={town,step:0,end:Date.now()+MS,correct:0,miss:0,choices:[],reply:null};}
 screen="play";message="";save();show();clearInterval(tick);tick=setInterval(clock,300);clock();
}
function save(){set(SLOT,run);}
function time(ms){const n=Math.max(0,Math.ceil(ms/1000));return Math.floor(n/60)+":"+String(n%60).padStart(2,"0");}
function clock(){if(!run)return;const x=$("time");if(x)x.textContent=time(run.end-Date.now());if(Date.now()>=run.end)finish(false);}
function mixed(k){return [[0,1,2],[1,2,0],[2,0,1],[2,1,0],[1,0,2],[0,2,1]][k%6];}
function question(){
 const t=towns[run.town], step=run.step;
 if(step===0||step===5||step===9){
  const goal=t[6][2], turnA=t[6][0],turnB=t[6][1];
  if(step===0)return [["← "+turnA+"\n→ "+goal,"目的地の看板を選ぼう。"],[goal,t[2]],[turnA,"別の場所"],[turnB,"別の場所"]];
  if(step===5)return [[turnA+": CLOSED today\n"+turnB+": OPEN today","今日は開いているほうへ。"],[turnB,"開いている場所"],[turnA,"もう一方"],[goal,"今日のゴール"]];
  return [["Go straight to the "+goal.toLowerCase()+".","もう少しでゴール。どこへ行く？"],[goal,t[2]],[turnB,"別の場所"],[turnA,"別の場所"]];
 }
 return words[routeQuestions[run.town][step]];
}
function map(){
 const pts=coords.map(e=>e.join(",")).join(" ");
 return '<div class="map"><img src="'+mapImg(run.town)+'" alt="架空の町を上から見た地図"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><polyline points="'+pts+'" fill="none" stroke="#213b37" stroke-width="2.3" stroke-linejoin="round"/><polyline points="'+pts+'" fill="none" stroke="#fff1ad" stroke-width="1.15" stroke-dasharray="2 1.2"/></svg>'+coords.map(([x,y],i)=>'<span aria-hidden="true" class="pin '+(i<run.step?"done ":"")+(i===run.step?"active ":"")+(i===10&&i!==run.step?"goal":"")+'" style="left:'+x+'%;top:'+y+'%">'+(i===0?"出":i===10?"着":i)+'</span>').join("")+'</div>';
}
function show(){
 if(!run)return;money();const t=towns[run.town], q=question();
 const order=mixed(run.town+run.step);
 app.innerHTML='<section class="meter"><div>のこり<b id="time">'+time(run.end-Date.now())+'</b></div><div>地図<b>'+(run.step+1)+' / 11</b></div><div>正解<b>'+run.correct+'</b></div></section><div class="game"><section class="shell"><h2>'+t[0]+'</h2><p class="hint" lang="en">'+t[1]+'</p>'+map()+'<p class="hint">ゴール：'+t[2]+'</p></section><section class="shell"><div class="talk"><img src="'+guest(run.town,!!run.reply?.ok)+'" alt=""><div><h3>'+(run.step===0||run.step===5||run.step===9?"英語の道しるべ":"町のできごと")+'</h3><span class="hint">'+q[0][1]+'</span></div></div><p class="sign" lang="en">'+esc(q[0][0])+'</p><div class="row">'+buyButton("🔊 聞く","speak")+'</div>'+(run.reply?'<div class="feedback '+(!run.reply.ok?"miss":"")+'" role="status"><b>'+(run.reply.ok?"そのとおり！":"６秒ぶん、より道。でも、先へ進めるよ。")+'</b><p lang="en">'+esc(run.reply.correct)+'</p><small>'+esc(run.reply.note)+'</small></div>'+buyButton(run.step===9?"ゴールへ":"つぎのマスへ","advance","primary"):'<div class="choices">'+order.map(i=>'<button data-a="answer" data-i="'+i+'"><span lang="en">'+esc(q[i+1][0])+'</span><small>'+esc((run.step===0||run.step===5||run.step===9)? "": q[i+1][1])+'</small></button>').join("")+'</div>')+'<p id="note" class="notice" role="status">'+esc(message)+'</p></section></div><div class="shell row">'+buyButton("旅を終える","quit")+'<span class="hint">終えると、この回は使い切ります。</span></div>';
}
function answer(i){
 if(!run||run.reply)return;const q=question(),ok=i===0;
 if(ok)run.correct++;else {run.miss++;run.end-=6000;}
 run.reply={ok,correct:q[1][0],note:q[1][1]};save();show();
 if(Date.now()>=run.end)finish(false);
}
function advance(){
 if(!run||!run.reply)return;if(run.step===9){finish(true);return;}run.step++;run.reply=null;save();show();app.querySelector('.sign')?.scrollIntoView({block:"nearest"});
}
function finish(success){
 if(!run)return;clearInterval(tick);const g=run,t=towns[g.town];run=null;set(SLOT,null);RW.finish(ID);screen="result";money();
 let i=-1, isNew=false;
 if(success){
   book.visits[g.town]++;
   const roll=Math.random();i=roll<.64?0:roll<.92?1:2;
   const first=[0,1,2].find(k=>!book.cards[g.town+":"+k]);if(book.visits[g.town]%3===0&&first!==undefined)i=first;
   const k=g.town+":"+i;isNew=!book.cards[k];book.cards[k]=(book.cards[k]||0)+1;set(KEY,book);
 }
 app.innerHTML=hero(success?t[2]+"に着いた！":"今日の旅はここまで",success?t[3]:"また新しい町へ行ってみよう。",buyButton("入口に戻る","home")+buyButton("おみやげ棚","shelf"),goalImg(g.town))+'<section class="shell center"><h2>'+(success?"おみやげをゲット！":"また次の旅で")+'</h2>'+(success?'<img class="award" src="'+card(g.town,i)+'" alt=""><p class="badge">'+rar[i]+(isNew?" ／ NEW":"")+'</p><h3>'+t[4][i]+'</h3><p lang="en">'+t[5][i]+'</p>':'<p>ゴールに着くと、その町のおみやげが手に入ります。</p>')+'<p class="hint">正解 '+g.correct+' 問 ・ より道 '+g.miss+' 回</p></section>';
}
function shelf(){
 if(screen==="play")return;screen="shelf";money();
 app.innerHTML=hero("おみやげ棚","集めたカードは "+num()+" / 18",buyButton("入口に戻る","home"),mapImg(5))+(num()===18?'<section class="shell center"><h2>🌍 18枚コンプリート！</h2><p>旅の地球儀が棚に加わりました。</p></section>':'')+towns.map(([n,,,hint,cards,backs],t)=>'<section class="shell"><h2>'+n+'</h2><div class="shelf">'+cards.map((nm,i)=>{const have=book.cards[t+":"+i];return have?'<button class="collect" data-a="flip" data-t="'+t+'" data-i="'+i+'"><img src="'+card(t,i)+'" alt=""><b>'+nm+'</b><small>'+rar[i]+' ×'+have+'</small></button>':'<div class="blank">'+rar[i]+'　？</div>';}).join("")+'</div></section>').join("")+'<section id="cardback" class="shell center" hidden aria-live="polite"></section>';
}
app.addEventListener("click",e=>{const b=e.target.closest("button[data-a]");if(!b)return;const a=b.dataset.a,i=+b.dataset.i;
 if(a==="home"){message="";return home();}if(a==="buy")return price();if(a==="draw")return draw();if(a==="shelf")return shelf();if(a==="answer")return answer(i);if(a==="advance")return advance();if(a==="quit")return finish(false);if(a==="speak"){const q=question()[0][0].replace(/←/g,"Left:").replace(/→/g,"Right:").replace(/\n/g,". ");return speak(q);}
 if(a==="flip"){const t=towns[+b.dataset.t],el=$("cardback");el.hidden=false;el.innerHTML='<b>'+esc(t[4][i])+'</b><p lang="en">'+esc(t[5][i])+'</p>';el.scrollIntoView({block:"nearest"});speak(t[5][i]);}
});
$("home").addEventListener("click",()=>{message="";home();});home();
