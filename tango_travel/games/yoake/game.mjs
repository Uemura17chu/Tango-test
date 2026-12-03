import{apply,fresh,LIMIT,REWARD_ID}from'./model.mjs';
import{endings}from'./story.mjs';
import{createSky}from'./sky.mjs';
const $=s=>document.querySelector(s), el=(tag,cl,t)=>{const n=document.createElement(tag);if(cl)n.className=cl;if(t!=null)n.textContent=t;return n};
const main=$('#main'),coins=$('#coins'),coinset=$('#coinset'),place=$('#place'), sound=$('#sound');
const demo=false; // 単語トラベル版：試遊モードなし（必ずコインで交換）
const KEY='aurora-preview-v1', LOCK='aurora-preview-tx';
const load=()=>JSON.parse(localStorage.getItem(KEY)||'null')||fresh();
const adapter=demo?{status:()=>load(),action:(_id,action)=>{
  const tx=()=>{const state=apply(load(),action);localStorage.setItem(KEY,JSON.stringify(state));return state;};
  return navigator.locks?navigator.locks.request(LOCK,tx):tx();
}}:window.AuroraRewardStore;
const showSky=createSky($('#sky'));let state=fresh(),view='home',problem='',pending=false,epoch=0,muted=true,ctx;
const bg=new Image();bg.onload=()=>document.body.classList.add('has-cover');bg.src='./aurora.webp';
function tone(i){
 if(muted)return;
 try{ctx??=new (window.AudioContext||window.webkitAudioContext)();ctx.resume();const a=ctx.createOscillator(),b=ctx.createGain(),t=ctx.currentTime;a.type='sine';a.frequency.value=[392,523.25,659.25,784][i%4];b.gain.setValueAtTime(.0001,t);b.gain.exponentialRampToValueAtTime(.095,t+.045);b.gain.exponentialRampToValueAtTime(.0001,t+.62);a.connect(b);b.connect(ctx.destination);a.start(t);a.stop(t+.65)}catch{}
}
sound.onclick=()=>{muted=!muted;sound.textContent=muted?'音 OFF':'音 ON';sound.setAttribute('aria-pressed',!muted);tone(1)};
function sky(name,label){document.body.dataset.sky=name;showSky(name);place.textContent=label}
function button(word,fn,big=false){const b=el('button','btn'+(big?' primary':''),word);b.type='button';b.onclick=fn;return b}
const para=(word,c='storytext')=>el('p',c,word);
function shell(kicker,title,kind='story'){
 const p=el('section','panel '+kind),h=el(kind==='hero'?'h1':'h2',null,title);h.tabIndex=-1;p.append(para(kicker,'kicker'),h);main.replaceChildren(p);return p;
}
function pick(p,choices,klass='choices'){
 const group=el('div',klass);for(const [label,fn,primary] of choices)group.append(button(label,fn,primary));p.append(group);return group;
}
function go(v){view=v;render(true)}
async function dispatch(a,next='run'){
 if(pending||!adapter)return;
 pending=true;for(const b of main.querySelectorAll('button')) b.disabled=true;
 try{state=await adapter.action(REWARD_ID,a);problem='';view=next;tone(3)}
 catch(e){problem=e?.message||'保存できませんでした。少し待って、もう一度お試しください。'}
 finally{pending=false;render(true)}
}
const event=(type,extras={})=>({type,id:state.active.id,from:state.active.node,...extras});
const choose=(value)=>dispatch(event('choice',{value}));
function begin(){dispatch({type:'start',id:globalThis.crypto?.randomUUID?.()??String(Date.now())})}
function home(){
 sky('station','北灯駅 4:44');
 const p=shell('AURORA  //  04:44',null,'hero');
 const h=p.querySelector('h1');h.append(document.createTextNode('夜明けまで、'),el('br'),el('em',null,'あと5枚'));
 p.append(para('引っ越す友だちに「またね」と言えなかった。\n夜明け前、澪の町に一度も見たことのない電車が止まった。','intro'));
 const choices=[];
 if(!adapter)p.append(para('単語トラベルのコイン機能に接続されていません。','faint bad'));
 else if(!state.unlocked){
   if(demo)choices.push(['試遊用に開く（無料）',()=>dispatch({type:'redeem'},'home'),true]);
   else if(Number.isFinite(state.cost))choices.push([` ${state.cost} コインで交換する`.trim(),()=>go('confirm'),true]);
   else p.append(para('交換に必要なコイン数を読み込めませんでした。','faint bad'));
 }else if(state.active)choices.push(['途中から続ける',()=>go('run'),true]);
 else if(state.used<LIMIT)choices.push(['切符を1枚使って始める',begin,true]);
 else p.append(para('5枚の切符を使い切りました。集めた景色はアルバムで見返せます。','faint'));
 if(state.unlocked)choices.push(['思い出アルバム',()=>go('album')]);
 if(choices.length)pick(p,choices,'actions');
 p.append(para(demo?'試遊版。実際のコインは使いません。交換後は5回まで。':'単語学習で貯めたコインで一度交換すると、5回まで遊べます。続きから再開する場合は切符を使いません。','notes'));
}
function confirmPurchase(){
 sky('station','北灯駅 4:44');const p=shell('交換の確認','切符を受け取る');
 p.append(para(`${state.cost} コインを使って、このゲームと5回分の切符を受け取ります。始めるときにコインを再び払う必要はありません。`));
 pick(p,[['コインを使って交換する',()=>dispatch({type:'redeem'},'home'),true],['戻る',()=>go('home')]],'actions');
}
function alley(){
 const r=state.active;if(!r){view='home';return home()}
 if(r.node==='platform'){
   sky('station','第一景　北灯駅');const p=shell('北灯駅　4:44','時計が一分だけ戻った');
   p.append(para('転校する凪に渡すはずだった絵を、澪はまだ鞄に隠している。\n「べつに平気」と言った放課後の声が、いまも耳に残る。\n見たことのない電車の窓に、凪の横顔が映った。'));
   pick(p,[['声をかける',()=>choose('call')],['だまって隣に座る',()=>choose('follow')]]);
 }else if(r.node==='water'){
   sky('water','第二景　逆さまの湖');const p=shell('車窓　4:43','湖に落ちるのは空のほう');
   p.append(para((r.track==='call'?'「凪！」声が思ったより大きかった。凪はつかの間、ほっとした顔をした。':'澪が隣に座ると、凪は自分の手袋の片方を差し出した。二人とも何も言わなかった。')+'\n電車が湖の底を走り始めた。窓の外には、逆さまに光る二枚のガラス。どちらに触れる？'));
   pick(p,[['昨日の放課後が映るガラス',()=>choose('past')],['来年の教室が映るガラス',()=>choose('future')]]);
 }else if(r.node==='echo'){
   sky('echo','第三景　光の音');const p=shell('星のトンネル　4:42','光の順番を覚えて');
   p.append(para((r.answer==='past'?'昨日の教室に凪がいた。澪が帰った後、凪は澪の絵をじっと見ていたらしい。':'来年の教室に自分がいた。スケッチブックには、まだ見たことのない街の絵が並んでいた。')+'\n車窓に三つの光がつく。まねをすると、小さな思い出が一つ残る。'));
   puzzle(p,r);
 }else if(r.node==='station'){
   sky('door','第四景　空の分岐駅');const p=shell('空の分岐駅　4:41','夜明けへの出口を選ぶ');
   p.append(para('駅には五つの出口があった。ドアより先に光だけがほどけて、知らない空の色がこぼれ出す。\n凪は「澪が決めて」と言った。'));
   pick(p,[['切手のない郵便受け',()=>choose('letter')],['空にぶら下がる橋',()=>choose('bridge')],['来年に開く窓',()=>choose('window')],['星が降らずに昇る野原',()=>choose('field')],['ただの白線があるホーム',()=>choose('dawn')]]);
 }else if(r.node==='ending'){
   const e=endings[r.ending];sky(r.ending,'最終景　'+e.subtitle);
   const p=shell('夜が明けた　／　'+e.subtitle,e.name);
   p.append(para(e.text));if(r.echo)p.append(para('光の記憶も見つけた。アルバムに小さな星がつく。','faint'));
   pick(p,[['思い出をしまう',()=>dispatch(event('finish'),'album'),true]],'actions');
 }
}
function puzzle(p,r){
 const seq=r.answer==='past'?[0,2,1]:[1,0,2], box=el('div','pattern'),msg=para('「見本を見る」を押してください。','puzzlemsg');msg.setAttribute('role','status');
 let ready=false, at=0, mistakes=0, showing=false;const stamp=epoch;
 const ss=['●','◆','▲'],labels=['丸','ひし形','三角'];
 const orbs=ss.map((s,i)=>{
   const b=el('button','orb',s);b.type='button';b.dataset.tone=i;b.setAttribute('aria-label',labels[i]);box.append(b);
   b.onclick=()=>{
     if(!ready)return;tone(i);b.classList.add('flash');setTimeout(()=>b.classList.remove('flash'),210);
     if(i!==seq[at]){at=0;mistakes++;msg.textContent=mistakes>1?'最初からどうぞ。何度でも見本を見られます。':'少し違うみたい。最初の光からもう一度。';return}
     at++;msg.textContent=at===3?'成功。光の記憶を見つけた。':`${at} / 3`;
     if(at===3){ready=false;setTimeout(()=>{if(epoch===stamp)dispatch(event('choice',{correct:true}))},430)}
   };return b;
 });
 const actions=el('div','actions');
 const show=button('見本を見る',async()=>{
   if(showing)return;showing=true;ready=false;at=0;show.disabled=true;
   msg.textContent=matchMedia('(prefers-reduced-motion: reduce)').matches?seq.map(i=>labels[i]).join('、'):'光を見て…';
   for(const i of seq){if(epoch!==stamp)return;orbs[i].classList.add('flash');tone(i);await new Promise(r=>setTimeout(r,380));orbs[i].classList.remove('flash');await new Promise(r=>setTimeout(r,210))}
   if(epoch!==stamp)return;showing=false;ready=true;show.disabled=false;show.textContent='もう一度 見本を見る';
   msg.textContent=matchMedia('(prefers-reduced-motion: reduce)').matches?seq.map(i=>labels[i]).join('、'):'光った順に押してみよう。';
 },true);
 actions.append(show,button('そのまま進む',()=>dispatch(event('choice',{correct:false}))));
 p.append(box,msg,actions);
}
function album(){
 sky('bridge','五つの景色');const p=shell('ALBUM','思い出アルバム');
 p.append(para(`見つけた景色  ${state.album.length} / 5`));
 if(state.album.length){
   const items=el('ul','archive');
   for(const a of state.album){const li=el('li');li.append(button((a.echo?'✦ ':'')+endings[a.ending].name,()=>go('saved:'+a.ending)));items.append(li)}
   p.append(items)
 }else p.append(para('まだ記録はありません。最後まで遊ぶと、見つけた景色が残ります。','faint'));
 pick(p,[['北灯駅に戻る',()=>go('home'),true]],'actions');
}
function saved(key){
 const e=endings[key];if(!e||!state.album.some(a=>a.ending===key))return album();
 sky(key,'思い出　'+e.subtitle);const p=shell('ALBUM　／　'+e.subtitle,e.name);
 p.append(para(e.text));pick(p,[['アルバムに戻る',()=>go('album'),true]],'actions');
}
function render(focus=false){
 epoch++;
 const left=state.unlocked?Math.max(0,LIMIT-state.used):0;
 coins.textContent=state.unlocked?`残り ${left} 回`:'未交換';
 coinset.replaceChildren(...Array.from({length:LIMIT},(_,i)=>el('span',i<left?'':'off')));
 if(view==='run')alley();else if(view==='album')album();else if(view==='confirm')confirmPurchase();else if(view.startsWith('saved:'))saved(view.slice(6));else home();
 if(problem)main.querySelector('.panel')?.append(para(problem,'notes bad'));
 if(focus)main.querySelector('h1,h2')?.focus({preventScroll:true});
}
if(adapter)try{state=await adapter.status(REWARD_ID);if(state.active)view='run'}catch{problem='保存データを読み込めませんでした。再読み込みしてください。'}
render();
if(demo)addEventListener('storage',e=>{if(e.key===KEY&&!pending){try{state=load();render()}catch{}}});
