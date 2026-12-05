'use strict';
const COST=Object.freeze({egg:0,care:10,perDay:3});
const KEY='tt_dino_v1', $=q=>document.querySelector(q), main=$('#main');
const DAY=new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Tokyo',year:'numeric',month:'2-digit',day:'2-digit'});
const TIME=new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Tokyo',hour:'2-digit',hourCycle:'h23'});
const date=()=>DAY.format(new Date());
const dif=(a,b)=>Math.round((Date.parse(a)-Date.parse(b))/864e5);
const url=(name)=>'img/'+name+'.webp';
const code=i=>String(i+1).padStart(2,'0');
function phase(n){return n<2?'egg':n===2?'hatch':n<5?'baby':n<7?'young':'adult'}
function sprite(i,stage){return url('d'+code(i)+'-'+stage)}
function blank(){return {v:1,home:null,released:[],last:'',day:'',today:0,endingSeen:false};}
function load(){try{const x=JSON.parse(localStorage.getItem(KEY));if(x?.v===1&&Array.isArray(x.released))return x}catch{}return blank()}
function save(){try{localStorage.setItem(KEY,JSON.stringify(state));return true}catch{return false}}
function storageOK(){try{localStorage.setItem(KEY+'-test','1');localStorage.removeItem(KEY+'-test');return true}catch{return false}}
function demoReady(){return !!window.RW&&typeof RW.pay==='function'&&typeof RW.registered==='function'&&RW.registered()}
function isTester(){return !!window.RW?.isTester?.()}
function points(){try{return Math.max(0,Number(window.RW?.points?.())||0)}catch{return 0}}
function freshDay(){const now=date();if(now!==state.day && (!state.day||dif(now,state.day)>0)){state.day=now;state.today=0;}}
function useWallet(){const p=$('#wallet');p.textContent=!demoReady()?'ポイント未接続':isTester()?'先生の確認用':(RW.PROTO?'試用 ':'')+points()+' コイン';}
const slug=s=>s.toLowerCase().replace(/[’']/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
const spoken=[];let audio=null,fxAudio=null;
function stopAudio(){if(audio){audio.pause();audio=null}if('speechSynthesis'in window)speechSynthesis.cancel()}
function speak(k){
 const s=spoken[Number(k)];if(!s)return;stopAudio();
 const x=new Audio('audio/'+slug(s)+'.mp3');audio=x;
 x.play().catch(()=>{if(audio!==x||!('speechSynthesis'in window))return;const u=new SpeechSynthesisUtterance(s);u.lang='en-US';u.rate=.86;speechSynthesis.speak(u)});
}
function fx(k){if(fxAudio)fxAudio.pause();fxAudio=new Audio('audio/fx-'+k+'.mp3');fxAudio.volume=.28;fxAudio.play().catch(()=>{});}
function esc(s){return String(s).replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[m]);}
function pair(z){const [en,ja]=typeof z==='string'?L[z]:z;return '<div class="bilingual"><div><b lang="en">'+esc(en)+'</b><small>'+esc(ja)+'</small></div><button class="sound" data-speak="'+(spoken.push(en)-1)+'" aria-label="英語を聞く">🔊</button></div>'}
function bi(z){const [en,ja]=L[z];return '<span lang="en">'+en+'</span><small>'+ja+'</small>'}
function action(attr,content,css=''){return '<button '+attr+(css?' class="'+css+'"':'')+'>'+content+'</button>'}
function bg(name){return '<img class="bg" alt="" src="'+url(name)+'">'}
function stars(n){return '<div class="spark" aria-hidden="true">'+Array.from({length:n},(_,i)=>'<i style="--x:'+(10+(i*23)%81)+';--y:'+(7+(i*11)%25)+';--n:'+i+'">✦</i>').join('')+'</div>'}
function body(name,inside,css=''){return '<div class="frame '+css+'">'+bg(name)+inside+'</div>'}
function who(){return state.home&&state.home.i}
function creature(pic,css='',tap=true,name='恐竜'){const b='<img src="'+pic+'" alt="">';return tap?action('data-touch aria-label="'+esc(name)+'をなでる（無料）"',b,'creature '+css):'<div class="creature '+css+'">'+b+'</div>'}
const countReached=()=>state.released.length;
let state=load(), view='nest', detail=-1, parentView='guide', parentDetail=-1, confirmKind=null, vibe=null, textNow=null, extra=null, t=0, inhibit=false, pending=false, night=Number(TIME.format(new Date()))>=18||Number(TIME.format(new Date()))<6, saveBlocked=!storageOK();
freshDay();
if(state.home&&state.last&&dif(date(),state.last)>=3){vibe='back';textNow='back'}
if(!state.last||dif(date(),state.last)>=0)state.last=date();
if(!saveBlocked)save();
function known(i){return state.released.includes(i)||(state.home?.i===i&&state.home.n>=2)}
function cancel(){clearTimeout(t);t=0;vibe=null;textNow=null;extra=null;stopAudio();}
function animate(v,z,more=null,ms=2600){
 clearTimeout(t);vibe=v;textNow=z;extra=more;render();
 t=setTimeout(()=>{vibe=null;render();},ms);
}
function show(v,i=-1){cancel();confirmKind=null;parentView=view;parentDetail=detail;view=v;detail=i;render();main.querySelector('h1')?.focus({preventScroll:true});window.scrollTo(0,0)}
function mark(){document.querySelectorAll('.tabs button').forEach(b=>b.setAttribute('aria-current',b.dataset.go===view?'page':'false'));}
function nest(){
 if(!demoReady()||saveBlocked){
  const why=saveBlocked?'このブラウザーでは記録を保存できません。保存できるブラウザーで開いてください。':window.RW?.registered?.()===false?'先に単語トラベルで出席番号を登録してね。':'ポイントにつながっていません。';
  return body('forest','')+'<section class="copy"><h1>はじめる前に</h1><p>'+why+'</p></section>';
 }
 if(!state.home){
  if(countReached()===D.length)return body('final',stars(12),'finish')+'<section class="copy"><h1>みんなの島</h1>'+pair('finish')+action('data-go="island"','仲間の島に行く','go')+'</section>';
  return body('forest','<p class="stamp">森のすみ</p>'+creature(url('egg-'+(countReached()%4+1)), 'egg',false))+'<section class="copy"><h1 tabindex="-1">森のすみに、小さな卵。</h1>'+pair('intro')+'<p class="hint">卵をもらうのは無料。好きなときに会いに来てね。</p>'+action('data-take',bi('take'),'go')+'</section>';
 }
 const {i,n,egg}=state.home, d=D[i], s=phase(n), art=s==='egg'?url('egg-'+egg):sprite(i,s);
 const visuals=textNow&&vibe!=null&&['warm','food','play'].includes(extra?.kind)?'<span class="effect '+extra.kind+'" aria-hidden="true">'+(extra.kind==='food'?(d[5]==='leaf'?'🌿':d[5]==='fish'?'🐟':'🍖'):extra.kind==='play'?'♪':'')+'</span>':'';
 const dots='<div class="track" role="img" aria-label="おせわ '+n+' 回、全7回">'+[1,2,3,4,5,6,7].map(k=>'<i class="'+(n>=k?'on':'')+'"></i>').join('')+'</div>';
 let label=textNow||(n===7?'seven':n===6?[d[7],d[8]]:STEP[n]);
 return body('nest','<p class="stamp">巣 ／ '+L[s][1]+'</p>'+creature(art,(s==='egg'?'egg ':'')+(vibe!==null?'anim-'+vibe:''),true,n<2?'卵':d[1])+visuals+(n===2&&vibe===2?stars(7):''))+
 '<section class="copy"><h1 tabindex="-1">'+(n<2?'ちいさな卵':d[1])+'</h1>'+(n>=2?pair([d[0],d[1]]):'')+pair(label)+(extra?.z?pair(extra.z):'')+dots+
 '<p class="hint">おせわ '+n+' / 7 回 ・ 今日のおせわ '+state.today+' / '+COST.perDay+' 回</p>'+
 (n===7?action('data-depart',bi('return'),'go'):'<div class="controls">'+['warm','food','play'].map((k,j)=>action('data-care="'+k+'"'+(state.today>=COST.perDay||pending||inhibit?' disabled':''),'<span lang="en">'+['🔥',n<2?'🥚':d[5]==='leaf'?'🌿':d[5]==='fish'?'🐟':'🍖','♪'][j]+' '+L[k][0]+'</span><small>'+L[k][1]+'</small><small>'+COST.care+' コイン</small>')).join('')+'</div>')+
 (state.today>=COST.perDay&&n<7?pair('tomorrow'):'')+
 '<div class="row">'+action('data-touch','なでる（無料）')+action('data-call',n<2?'たまごの音（無料）':'鳴き声（無料）')+(vibe!==null?action('data-skip','演出をとばす'):'')+(n>=2?action('data-book="'+i+'"','この恐竜の図鑑'):'')+'</div></section>';
}
function island(){
 const pals=state.released, positions=[[17,70],[35,72],[52,66],[71,73],[87,69],[25,53],[46,50],[63,53],[81,52],[13,40],[37,36],[70,38]];
 const place=pals.map((i,k)=>action('data-letter="'+i+'" aria-label="'+esc(D[i][1])+'の手紙" style="--x:'+positions[k][0]+';--y:'+positions[k][1]+'"','<img alt="" src="'+sprite(i,'adult')+'">','isle')).join('');
 return body(pals.length===12?'final':night?'island-night':'island-day',place+(pals.length===12?stars(12):'')+'<p class="stamp">仲間の島 ／ '+pals.length+' 種類</p>','island')+'<section class="copy"><div class="detailhead"><h1 tabindex="-1">仲間の島</h1>'+action('data-night',night?'昼の島を見る':'夜の島を見る')+'</div>'+pair('island')+'<p class="hint">'+(pals.length?'恐竜をタップすると手紙が読めます。いつでも無料です。':'ここに、帰した恐竜たちが住むよ。')+'</p>'+
 (pals.length===12?action('data-final','みんなから最後の手紙を読む','go'):'')+'<div class="list">'+pals.map(i=>tile(i,'letter')).join('')+'</div></section>';
}
function tile(i,target){const d=D[i];return action('data-'+target+'="'+i+'"','<img alt="" src="'+sprite(i,'adult')+'"><span>'+d[1]+'</span><small lang="en">'+d[0]+'</small>','cell');}
function guide(){return '<section class="details"><div class="detailhead"><h1 tabindex="-1">恐竜図鑑</h1><span>'+D.filter((_,i)=>known(i)).length+' / 12 種類</span></div>'+pair('guide')+'<p class="hint">ふ化して出会った恐竜から、図鑑が開きます。</p><div class="list">'+D.map((_,i)=>known(i)?tile(i,'book'):'<div class="cell locked"><span>未発見</span><small>？</small></div>').join('')+'</div></section>'}
function facts(i){const d=D[i], foods={leaf:'植物（草食）',fish:'魚など（肉食）',meat:'ほかの動物（肉食）'};return '<section class="details letter"><div class="detailhead"><h1 tabindex="-1">'+d[1]+'</h1>'+action('data-bookback','もどる')+'</div><img class="portrait" alt="'+d[1]+'の復元イラスト" src="'+sprite(i,'adult')+'">'+pair([d[0],d[1]])+
 '<dl><dt>時代</dt><dd>'+d[2]+'<br>'+d[3]+'</dd><dt>全長</dt><dd>'+d[4]+'</dd><dt>食べ物</dt><dd>'+foods[d[5]]+'</dd></dl><ul style="text-align:left">'+d[6].map(f=>'<li>'+esc(f)+'</li>').join('')+'</ul>'+pair([d[7],d[8]])+'<p class="hint">大きさは化石からの推定です。英語はゲームのための創作文です。</p></section>'}
function letter(i){
 const all=i<0,d=D[i];
 return (all?body('final',stars(12),'finish'):body(night?'island-night':'island-day',creature(sprite(i,'adult'),'',false)))+
 '<section class="copy letter"><h1 tabindex="-1">'+(all?'みんなからの手紙':d[1]+'からの手紙')+'</h1>'+pair(all?'finish':[d[9],d[10]])+'<div class="row">'+action('data-go="island"','仲間の島へ','go')+(!all?action('data-book="'+i+'"','図鑑を見る'):'')+action('data-go="nest"','巣にもどる')+'</div></section>';
}
function goodbye(){
 const i=detail;return body('beach','<p class="stamp">夕方の海辺</p><div class="flock" aria-hidden="true">'+[0,1,2].map(()=>'<img alt="" src="'+sprite(i,'adult')+'">').join('')+'</div>'+creature(sprite(i,'adult'),'anim-bye',false)+stars(9))+'<section class="copy"><h1 tabindex="-1">仲間の待つ海辺</h1>'+pair('shore')+'<div class="row">'+action('data-skip','演出をとばす')+'</div></section>';
}
function askCare(k){
 if(!['warm','food','play'].includes(k)||!state.home||pending||inhibit||saveBlocked)return;
 freshDay();
 if(state.today>=COST.perDay)return render();
 if(!isTester()&&points()<COST.care)return animate(null,'wait');
 clearTimeout(t);vibe=null;confirmKind=k;render();
 const dlg=main.querySelector('dialog');if(dlg?.showModal)dlg.showModal();else dlg?.setAttribute('open','');
 dlg?.querySelector('[data-cancelcare]')?.focus();
 dlg?.addEventListener('cancel',e=>{e.preventDefault();confirmKind=null;render();});
}
function render(){
 freshDay();spoken.length=0;mark();useWallet();
 main.innerHTML=(view==='nest'?nest():view==='island'?island():view==='guide'?guide():view==='book'?facts(detail):view==='farewell'?goodbye():letter(detail))+(confirmKind?'<dialog class="care-dialog" aria-labelledby="care-title"><h2 id="care-title">'+L[confirmKind][1]+'</h2><p>'+(isTester()?'先生の確認用：コインは使いません。':COST.care+'コインでおせわする？')+'</p><div class="row">'+action('data-cancelcare','やめる')+action('data-confirmcare','おせわする','go')+'</div></dialog>':'');
}
async function guard(task){
 if(pending||inhibit||!demoReady()||saveBlocked)return;pending=true;
 try{
  const run=async()=>{state=load();freshDay();await task()};
  if(navigator.locks&&window.isSecureContext)await navigator.locks.request(KEY,{ifAvailable:true},lock=>lock?run():undefined);else await run();
 }catch{animate(null,'wait')}finally{pending=false;render();}
}
function take(){return guard(()=>{
 if(state.home||countReached()>=D.length)return;
 const pool=D.map((_,i)=>i).filter(i=>!state.released.includes(i));
 state.home={i:pool[Math.floor(Math.random()*pool.length)],n:0,egg:1+Math.floor(Math.random()*4)};state.last=date();save();
 fx('egg');animate(0,'tap',null,1700);
});}
function care(kind){return guard(async()=>{
 if(!state.home||state.home.n>=7||state.today>=COST.perDay||!['warm','food','play'].includes(kind))return;
 const test=isTester();
 if(!test&&(points()<COST.care||!(await RW.pay(COST.care,'恐竜：おせわ')))){animate(null,'wait');return}
 const p=state.home;p.n++;state.today++;state.last=date();save();
 const d=D[p.i], mo=kind==='warm'?'soft':kind==='play'?'talk':p.n<2?'eggfood':d[5];
 const z=p.n===6?[d[7],d[8]]:STEP[p.n];
 if([1,2,4].includes(p.n))fx(p.n===1?'egg':'call-'+code(p.i));
 inhibit=true;
 setTimeout(()=>{inhibit=false;render()},550);
 animate(p.n,z,{kind,z:mo},p.n===2?4400:2700);
});}
function release(){return guard(()=>{
 if(!state.home||state.home.n!==7)return;
 const i=state.home.i;
 if(!state.released.includes(i))state.released.push(i);
 state.home=null;state.last=date();save();
 show('farewell',i);
 t=setTimeout(()=>show('letter',i),5400);
});}
function backVisit(){if(view==='nest'&&state.home&&vibe==='back')t=setTimeout(()=>{vibe=null;render()},2600)}
function safeReturn(){if(view==='farewell'){show('letter',detail);return}if(view==='nest'){vibe=null;clearTimeout(t);render()}}
document.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b||b.disabled)return;
 const d=b.dataset;
 if('speak'in d)return speak(d.speak);
 if('go'in d)return show(d.go);
 if('take'in d)return take();
 if('care'in d)return askCare(d.care);
 if('confirmcare'in d){const k=confirmKind;confirmKind=null;return k&&care(k);}
 if('cancelcare'in d){const k=confirmKind;confirmKind=null;render();main.querySelector('[data-care='+k+']')?.focus();return;}
 if('touch'in d&&state.home){return animate('tap',state.home.n<2?'tap':'touch',null,750);}
 if('call'in d&&state.home){const egg=state.home.n<2;fx(egg?'egg':'call-'+code(who()));return animate('tap',egg?'knock':'call',null,750);}
 if('depart'in d)return release();
 if('skip'in d)return safeReturn();
 if('night'in d){night=!night;return render()}
 if('letter'in d&&state.released.includes(Number(d.letter)))return show('letter',Number(d.letter));
 if('final'in d&&countReached()===12)return show('letter',-1);
 if('book'in d&&known(Number(d.book)))return show('book',Number(d.book));
 if('bookback'in d)return show(['island','nest','letter'].includes(parentView)?parentView:'guide',parentDetail);
});
window.addEventListener('storage',e=>{if(e.key===KEY&&!pending){state=load();freshDay();if(view==='nest'||view==='island'||view==='guide')render()}});
document.addEventListener('visibilitychange',()=>{if(document.hidden)return;const before=state.day;freshDay();if(before!==state.day){if(state.home&&state.last&&dif(date(),state.last)>=3){vibe='back';textNow='back';backVisit()}if(!state.last||dif(date(),state.last)>=0)state.last=date();if(!saveBlocked)save();render()}});
render();backVisit();
if(typeof setInterval==='function')setInterval(()=>{if(!document.hidden&&!confirmKind&&date()!==state.day)render()},20000);
