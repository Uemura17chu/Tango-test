"use strict";
const app=document.querySelector("#app"), statusBar=document.querySelector("#status"), balance=document.querySelector("#balance");
const routeOrder=[0,2,3,1];
const id="500-yen-four-futures", key="four-futures-demo-v1";
/* 単語トラベルの中（../../js/core.js がある）では、本物のコインと「本」の持ち物で開く。
   値段は config.js の BOOK_COST（本と同じ）。コインのページで買っても、ここで買っても同じ記録になる。 */
const embedded=!!window.TT;
const cost=embedded?((TT.C&&TT.C.BOOK_COST)||30):5;
const unit=embedded?"コイン":"ポイント";
const TTReg=()=>{try{const s=TT.get();return !!(s&&s.entryYear);}catch{return false;}};
const TTHost={
 async status(){const s=TT.get()||{};return {owned:TT.isTester()||!!(s.books||{})[id]};},
 async purchase(){
  if(!TTReg())return {owned:false,reason:"unregistered"};
  const s=TT.get();if(TT.isTester()||(s.books||{})[id])return {owned:true};
  if(!TT.spend(cost,"漫画：500円の、その先。"))return {owned:false,reason:(function(){try{return !!(window.TTLock&&TTLock.justBlocked&&TTLock.justBlocked());}catch(e){return false;}})()?"locked":"insufficient"};
  const t=TT.get();t.books=t.books||{};t.books[id]=TT.today();TT.save();return {owned:true};
 }
};
const icon='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M3 9v6h4l5 4V5L7 9H3zM16 9a4 4 0 0 1 0 6M18.5 6.5a7.5 7.5 0 0 1 0 11"/></svg>';
const coin='<div class="coin" aria-label="500円玉" role="img"><span>500<small>YEN</small></span></div>';
let opened=false, reading=null, sound=null, pressed=null, timer=null, busy=false, selected=null;
const html=(x)=>String(x).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[c]);
const image=(r,i)=>"art/"+r[0]+"-"+(i+1)+".webp";
function host(){if(embedded)return TTHost;try{return window.parent!==window?window.parent.TangoTravelRewards:window.TangoTravelRewards;}catch{return null;}}
function notice(s){clearTimeout(timer);statusBar.textContent=s;timer=setTimeout(()=>{statusBar.textContent="";},4600);}
function stop(){if(sound){sound.pause();sound=null;}if("speechSynthesis" in window) speechSynthesis.cancel();if(pressed){pressed.setAttribute("aria-pressed","false");pressed=null;}}
function scrollFocus(){window.scrollTo(0,0);app.querySelector("h1")?.focus({preventScroll:true});}
function syncBalance(){ balance.textContent=embedded?(opened?"読める":cost+unit):(opened?"試読：取得済み":"試読残高　５ pt");}
function home(focus=true){
 stop();reading=null;app.style.removeProperty("--accent");
 syncBalance();
 app.innerHTML='<section class="hero">'+coin+'<p class="tag">選べる縦読みストーリー</p><h1 tabindex="-1">500円の、その先。</h1><p>手の中に、小さな500円玉が一枚。<br>きみなら、この500円を何の始まりにする？</p><span class="pill">４話セット'+(opened?'':' ／ '+cost+unit+'・初回のみ')+'</span>'+(!opened?'<div class="promise"><button id="unlock" class="primary">'+cost+unit+'で４話を開く</button><small>'+(embedded?(TTReg()?'1回交換すれば、何回でも読めます。':'先に単語トラベルで、出席番号を登録してね。'):'試読用ポイントです。単語トラベルの残高は変わりません。')+'</small></div>':'')+'</section><h2 class="choose">どの未来を選ぶ？</h2><section class="grid" aria-label="４つの未来">'+routeOrder.map(i=>[STORIES[i],i]).map(([r,i])=>'<button class="card" data-route="'+i+'" style="--route:'+r[5]+'"><img src="'+image(r,0)+'" alt="" decoding="async"><span class="category">'+r[1]+'編</span><span class="title">'+r[2]+'</span><span class="meta">'+r[3]+'</span></button>').join("")+'</section>';
 if(focus)scrollFocus();
}
function read(i){
 stop();syncBalance();const r=STORIES[i];reading=i;const [slug,genre,title,pick,name,color,place,panels]=r;app.style.setProperty("--accent",color);
 app.innerHTML='<article class="reader"><header class="readerhead"><button class="plain" data-home>４つの未来</button><p class="tag">'+genre+'編 ／ '+name+'</p><h1 tabindex="-1">'+title+'</h1><p>🔊 のついた言葉は、タップすると聞けます。</p></header>'+panels.map(([head,body,art,lines],j)=>'<section class="panel '+(Number.isInteger(art)?'':'quiet')+'">'+(Number.isInteger(art)?'<img src="'+image(r,art)+'" alt="" '+(j===0?'':'loading="lazy"')+' decoding="async">':'')+'<div class="copy"><h2>'+html(head)+'</h2><p>'+html(body)+'</p>'+(lines?'<div class="audio">'+lines.map(([spoken,translation,lang],k)=>'<button class="line" data-p="'+j+'" data-s="'+k+'" aria-pressed="false">'+icon+'<span><span lang="'+(lang||"en")+'">'+html(spoken)+'</span><small>'+html(translation)+'</small></span></button>').join('')+'</div>':'')+'</div></section>').join('')+'<section class="echo"><p>大人になった'+name+'が思い出す。<br>'+place+'で、500円玉を握っていた、あの日。</p><figure><img src="'+image(r,11)+'" alt="500円玉を握った、あの日の回想">'+'</figure><h2>きみなら、この500円を<br>何の始まりにする？</h2><button class="primary" data-home>４つの未来を選ぶ</button>'+(slug==="ren"?'<p>FXの損益は物語上の描写です。取引をすすめるものではありません。</p>':'')+'</section></article>';
 scrollFocus();
}
async function unlock(){
 if(busy||opened)return;busy=true;const b=document.querySelector("#unlock");if(b)b.disabled=true;
 try{
   if(embedded){const h=host();if(!h)throw new Error("現在は単語トラベルのポイントに接続されていません。");
     const r=await h.purchase({id,cost});
     if(r?.reason==="locked")return;   // 昼間に止めたときは、お知らせの窓だけ（「足りません」は出さない）
     if(!r?.owned)throw new Error(r?.reason==="insufficient"?"コインが足りません（"+cost+"コイン必要）":r?.reason==="unregistered"?"先に単語トラベルで、出席番号を登録してね。":"取得できませんでした。");
   }else{try{localStorage.setItem(key,"1");}catch{}}
   opened=true;const go=selected;selected=null;go===null?home():read(go);
 }catch(e){notice(e.message||"取得できませんでした。");}finally{busy=false;if(b?.isConnected)b.disabled=false;}
}
function play(b){
   const previous=pressed===b;stop();if(previous)return;
   const j=Number(b.dataset.p), k=Number(b.dataset.s), [line,,lang,file]=STORIES[reading][7][j][3][k];
   pressed=b;b.setAttribute("aria-pressed","true");
   const a=new Audio("audio/"+file);sound=a;a.addEventListener("ended",()=>{if(sound===a)stop();},{once:true});
   a.play().catch(()=>{if(sound!==a)return;if(!("speechSynthesis" in window)){notice("この端末では音声を再生できません。");stop();return;}const u=new SpeechSynthesisUtterance(line);u.lang=lang==="fr"?"fr-FR":"en-US";u.rate=.88;const voices=speechSynthesis.getVoices();const v=voices.find(x=>x.lang===u.lang)||voices.find(x=>x.lang.startsWith(u.lang.slice(0,2)));if(v)u.voice=v;u.onend=()=>{if(sound===a)stop();};u.onerror=()=>{if(sound===a){notice("この端末では音声を再生できません。");stop();}};speechSynthesis.speak(u);});
}
app.addEventListener("click",e=>{
 const b=e.target.closest("button");if(!b)return;
 if(b.id==="unlock")return unlock();
 if("home" in b.dataset)return home();
 if("route" in b.dataset){const i=Number(b.dataset.route);if(opened)return read(i);selected=i;document.querySelector("#unlock")?.focus();notice("最初に"+cost+unit+"で４話まとめて開けます。");return;}
 if("p" in b.dataset)return play(b);
});
document.querySelector("#home").addEventListener("click",()=>home());
(async()=>{if(embedded){try{opened=!!(await host()?.status({id}))?.owned;}catch{}}else{try{opened=localStorage.getItem(key)==="1";}catch{}}home(false);})();
