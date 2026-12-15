'use strict';
const $=s=>document.querySelector(s), stage=$('#stage'), titles=['雨の日の駅で、赤い傘をさがそう。','小さなロボットが、はじめて覚えた気持ち。','夢を乗せた列車が、夜の星をめぐる。'];
const seats=['前の席','まんなか','うしろの席'], seatCSS=['near','center','back'], subs=['英語＋日本語','英語','字幕なし'];
const opener=[8,4,2];
const key='tt_theater_v1';
let record={};try{record=JSON.parse(localStorage.getItem(key))||{}}catch{};if(typeof record!=='object'||Array.isArray(record))record={};
let current=-1,seat=1,mode=0,isMuted=true,rate=1,running=false,seq=[],idx=0,passed=0,last=0,frame=0,ttl=0,a=null,lock=false,counted=false;
const storage=()=>{try{localStorage.setItem(key,JSON.stringify(record))}catch{}};
const wallet=()=>$('#wallet').textContent=window.RW?(RW.PROTO?'試作用 ':'')+RW.points()+' コイン':'ポイント未接続';
const notice=s=>{clearTimeout(ttl);$('#notice').textContent=s;ttl=setTimeout(()=>$('#notice').textContent='',3200)};
const headline=()=>stage.querySelector('h1')?.focus({preventScroll:true});
const owns=i=>!!window.RW?.owns(FILMS[i].id);
const price=i=>window.RW?.ITEMS?.[FILMS[i].id]?.cost||200;
const maybe=()=>stop();
function stop(){running=false;cancelAnimationFrame(frame);clearAudio();last=0}
function clearAudio(){if(a){a.pause();a=null}if('speechSynthesis'in window)speechSynthesis.cancel()}
function home(){
 stop();wallet();current=-1;stage.innerHTML='<section class="intro"><p class="eyebrow">SHORT CINEMA / 01–03</p><h1 tabindex="-1">シアター17</h1><p>英語で出会う、３分間の小さな映画。</p><span class="marquee">✦ 上映中 ✦</span></section><section class="tilegrid">'+FILMS.map((f,i)=>'<article class="tile"><img src="'+f.scenes[opener[i]-1].art+'" alt=""><div class="tilebody"><span class="ticket">FILM '+String(i+1).padStart(2,'0')+' ／ '+(owns(i)?'取得済み':price(i)+' コイン')+'</span><h2 lang="en">'+f.en+'</h2><p>'+f.ja+'<br>'+titles[i]+'</p><button data-detail="'+i+'">'+(owns(i)?'見る':'作品を見る')+'</button></div></article>').join('')+'</section><p class="note">１本ずつ取得。選んだ映画は何度でも見られます。視聴回数とスタンプはこの端末内だけに保存します。</p>';headline()
}
function detail(i){
 stop();current=i;wallet();const f=FILMS[i];stage.innerHTML='<section class="details"><button data-home>ロビーへ</button><img src="'+f.scenes[opener[i]-1].art+'" alt=""><p class="eyebrow">FILM '+(i+1)+'</p><h1 tabindex="-1" lang="en">'+f.en+'</h1><p>'+f.ja+'</p><p class="caption">'+titles[i]+'</p>'+(owns(i)?'<p class="caption">席を選んでね。見え方が少し変わります。</p><div class="seats">'+seats.map((s,j)=>'<button data-seat="'+j+'" aria-pressed="'+(j===seat)+'">'+s+'</button>').join('')+'</div><div class="seats"><button data-start class="go">音声ありで上映</button><button data-silent>音声なしで上映</button></div>':'<p class="caption">一度取得すると、何回でも見られます。</p><button class="go" data-buy>'+price(i)+'コインで取得する</button>')+'</section>';headline();
}
async function buy(){
 if(lock||current<0)return; const i=current;
 if(!window.RW?.ITEMS?.[FILMS[i].id])return notice('作品のポイントに接続されていません。');
 if(owns(i))return detail(i);
 lock=true;const b=$('[data-buy]');if(b)b.disabled=true;
 try{const result=await RW.buy(FILMS[i].id);if(result?.ok&&owns(i)){wallet();if(current===i)detail(i)}else if(!result?.locked)notice(result?.msg||'コインが足りません。')}
 catch{notice('取得できませんでした。')}finally{lock=false;if(b)b.disabled=false}
}
function start(muted){
 if(!owns(current))return;
 const f=FILMS[current];counted=false;isMuted=muted;rate=1;
 seq=f.scenes.flatMap((s,n)=>s.lines.map(([en,ja],j)=>({n,j,en,ja,art:s.art,ms:j===0?6200:5300})));
 stage.innerHTML='<div class="film-title"><button data-home>ロビーへ</button><h1 tabindex="-1" lang="en">'+f.en+'</h1><span id="sceneNO"></span></div><article class="player"><div class="screen '+seatCSS[seat]+'"><img alt=""></div><div class="subs"><span lang="en"></span><small></small></div><progress id="progress" max="100" value="0" aria-label="上映の進み具合"></progress><div class="actions"><button data-pause>一時停止</button><button data-back>前の場面へ</button><button data-slow aria-pressed="false">ゆっくり</button><button data-subs>字幕：'+subs[mode]+'</button><button data-mute>音声：'+(isMuted?'なし':'あり')+'</button></div></article><p class="note">音声は英語です。字幕はいつでも切り替えられます。</p>';
 headline();idx=0;passed=0;last=0;running=true;show(true);frame=requestAnimationFrame(tick)
}
function say(){
 clearAudio();if(isMuted||!running)return;const item=seq[idx];if(!item)return;
 const audio=new Audio('audio/'+(current+1)+'-'+(item.n+1)+'-'+item.j+'.mp3');
 a=audio;audio.playbackRate=rate;audio.play().catch(()=>{if(audio===a&&!isMuted&&running&&'speechSynthesis'in window){const u=new SpeechSynthesisUtterance(item.en);u.lang='en-US';u.rate=rate;speechSynthesis.speak(u)}});
}
function show(sound){
 const v=seq[idx], im=$('.screen img');if(im.getAttribute('src')!==v.art){const copy=im.cloneNode();copy.src=v.art;im.replaceWith(copy)}
 $('#sceneNO').textContent=(v.n+1)+' / 12';
 $('.subs span').textContent=mode===2?'':v.en;$('.subs small').textContent=mode===0?v.ja:'';
 if(sound)say()
}
function tick(now){
 if(!running)return;if(!last)last=now;
 passed+=Math.min(now-last,150)*rate;last=now;
 while(passed>=seq[idx].ms){passed-=seq[idx].ms;idx++;if(idx===seq.length)return complete();show(true)}
 $('#progress').value=(idx+passed/seq[idx].ms)/seq.length*100;
 frame=requestAnimationFrame(tick)
}
function pause(){
 if(!seq.length||idx>=seq.length)return;
 running=!running;$('.screen').classList.toggle('paused',!running);$('[data-pause]').textContent=running?'一時停止':'再開';
 if(running){last=0;if(a)a.play().catch(()=>{});else say();frame=requestAnimationFrame(tick)}else{cancelAnimationFrame(frame);if(a)a.pause();if('speechSynthesis'in window)speechSynthesis.cancel()}
}
function prev(){idx=Math.max(0,(Math.floor(idx/3)-1)*3);passed=0;last=0;show(true)}
function complete(){
 stop();if(current<0)return;const f=FILMS[current];
 if(!counted){record[f.id]||={};record[f.id].seen=(record[f.id].seen||0)+1;counted=true;storage()}
 const marks=['😆 Funny!','😢 Sad…','😮 Wow!'];
 stage.innerHTML='<section class="credit"><p class="eyebrow">THE END</p><h1 tabindex="-1" lang="en">'+f.en+'</h1><p class="creditline">作：豊中市立第十七中学校</p><p>どんな気持ちになった？ スタンプは任意です。</p><div class="stamps">'+marks.map((m,i)=>'<button data-stamp="'+i+'" aria-pressed="'+(record[f.id].stamp===i)+'">'+m+'</button>').join('')+'</div><div class="seats"><button data-detail="'+current+'">もう一度見る</button><button data-home class="go">ロビーへ</button></div></section>';headline();
}
stage.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;
 if('home'in d)return home();if('detail'in d)return detail(+d.detail);if('buy'in d)return buy();
 if('seat'in d){seat=+d.seat;stage.querySelectorAll('[data-seat]').forEach((b,i)=>b.setAttribute('aria-pressed',String(i===seat)));return}
 if('start'in d||'silent'in d)return start('silent'in d);if('pause'in d)return pause();if('back'in d)return prev();
 if('slow'in d){rate=rate===1?.72:1;if(a)a.playbackRate=rate;b.setAttribute('aria-pressed',String(rate!==1));return}
 if('subs'in d){mode=(mode+1)%subs.length;b.textContent='字幕：'+subs[mode];show(false);return}
 if('mute'in d){isMuted=!isMuted;b.textContent='音声：'+(isMuted?'なし':'あり');say();return}
 if('stamp'in d){const p=record[FILMS[current].id];p.stamp=+d.stamp;storage();stage.querySelectorAll('[data-stamp]').forEach((x,i)=>x.setAttribute('aria-pressed',String(i===p.stamp)))}
});
$('#brand').addEventListener('click',home);document.addEventListener('visibilitychange',()=>{if(document.hidden&&running)pause()});home();
