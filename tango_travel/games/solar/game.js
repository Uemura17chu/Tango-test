'use strict';
const $=id=>document.getElementById(id), app=$('app'), canvas=$('space'), ctx=canvas.getContext('2d');
const planets=[
 ['sun','太陽','SUN','#ffad67','太陽系の中心にある、自ら光を放つ恒星。'],
 ['mercury','水星','MERCURY','#c3caf1','太陽にいちばん近い惑星。表面にはクレーターが多く見える。'],
 ['venus','金星','VENUS','#ffdda2','分厚い雲の下には高温の地表。惑星のなかで地表がもっとも熱い。'],
 ['earth','地球','EARTH','#89caff','青く見えるのは、広い海があるから。私たちの出発点。'],
 ['mars','火星','MARS','#ffad8c','赤い大地が目印。太陽系最大級の火山、オリンポス山がある。'],
 ['jupiter','木星','JUPITER','#ffcfaf','太陽系最大の惑星。大赤斑は巨大な嵐。'],
 ['saturn','土星','SATURN','#ffe1b8','美しい輪は、主に氷の粒からできている。'],
 ['uranus','天王星','URANUS','#a2fff1','横倒しに近い状態で自転している。土星ほど目立たないが、輪もある。'],
 ['neptune','海王星','NEPTUNE','#9eaaff','太陽系の８つの惑星のうち、太陽からもっとも遠い。']
];
const sprites=planets.map(([key])=>{const img=new Image();img.src='worlds/'+key+'.webp';return img;});
$('route').replaceChildren(...planets.map(([_,name])=>Object.assign(document.createElement('span'),{textContent:name})));
const flights=18, windowLo=.58, windowHi=.87, tabs=['title','flight','arrival','gallery'];
const mq=matchMedia('(prefers-reduced-motion: reduce)');
let reduced=mq.matches, sound=false, audio, mode='title', gate=0, combo=0, best=0, selected=8, pending=0, pause=0, cooldown=0;
let energy=0, hitTime=0, status='', clock=0, w=0,h=0,dpr=1,current=-1,frameTime=0,lastCue='',wasReady=false;
const colors=['#8bcaff','#a992fe','#83fff4','#e9faff','#5c92f7'];
let seed=1867;
function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;}
const stars=Array.from({length:380},()=>[rand(),rand(),rand(),rand(),Math.floor(rand()*colors.length)]);
const particles=Array.from({length:54},()=>[rand()*Math.PI*2,.25+rand(),.5+rand(), rand()]);
const dust=Array.from({length:52},()=>[rand(),rand(),rand(),Math.floor(rand()*colors.length)]);
function resize(){w=canvas.clientWidth;h=canvas.clientHeight;dpr=Math.min(1.65,devicePixelRatio||1);canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);ctx.setTransform(dpr,0,0,dpr,0,0);}
addEventListener('resize',resize);resize();
const tracks=['humming-calluses.m4a','semiconductor.mp3','cobalt-thunder.m4a'];
const music = new Audio();
music.preload = 'none';
music.loop = true;
music.volume = .28;
if (window.TTLock) TTLock.bgm(music);
let musicIndex = -1;
function syncMusic(){
 if (!sound || document.hidden || (window.TTLock && TTLock.quiet())){music.pause();return;}   // 平日 8:30〜15:40 は流さない
 const index=mode==='flight'?(current<3?0:current<6?1:2):mode==='arrival'?2:0;
 if(musicIndex!==index){musicIndex=index;music.src='audio/'+tracks[index];}
 if(music.paused) music.play().catch(()=>{});
}
document.addEventListener('visibilitychange',syncMusic);
function switchMode(next){mode=next;app.dataset.mode=next;for(const t of tabs) $(t).hidden=t!==next;syncMusic();}
function paintRoute(i){Array.from($('route').children).forEach((el,n)=>{el.className=n===i?'active':n<i?'past':'';if(n===i)el.setAttribute('aria-current','step');else el.removeAttribute('aria-current');});}
function segment(){let i=Math.min(8,Math.floor(gate/2));if(current===i)return;current=i;const p=planets[i];$('step').textContent=String(i+1).padStart(2,'0')+' / 09  ·  '+p[2];$('planet').textContent=p[1];paintRoute(i);syncMusic();}
function begin(){gate=0;combo=0;best=0;pending=0;pause=0;cooldown=0;energy=0;hitTime=0;current=-1;status='';wasReady=false;switchMode('flight');segment();$('dash').focus({preventScroll:true});tone(196,0,.3);}
function finish(){switchMode('arrival');$('score').textContent=best+' 連続';paintRoute(8);$('replay').focus({preventScroll:true});for(let i=0;i<4;i++)tone([392,494,587,784][i],i*.095,.55);}
function gallery(i){selected=(i+9)%9;const p=planets[selected];$('galleryName').textContent=p[1]+' / '+p[2];$('galleryCopy').textContent=p[4];paintRoute(selected);}
function tone(freq,delay=0,length=.19){
 if(!sound||!audio||audio.state!=='running')return;
 const t=audio.currentTime+delay,o=audio.createOscillator(),a=audio.createGain();
 o.type='sine';o.frequency.setValueAtTime(freq,t);o.frequency.exponentialRampToValueAtTime(freq*1.36,t+length*.54);
 a.gain.setValueAtTime(.001,t);a.gain.exponentialRampToValueAtTime(.13,t+.025);a.gain.exponentialRampToValueAtTime(.001,t+length);
 o.connect(a).connect(audio.destination);o.start(t);o.stop(t+length+.015);
}
function beat(){return gate===0?2.45:(gate%2===0?2.08:1.51);}
function resolve(good){
 if(pending)return;
 if(good){combo++;best=Math.max(combo,best);energy=1;status=combo===1?'ナイスブースト！':combo+' 連続ブースト！';tone(285+Math.min(combo,10)*22);tone(470+Math.min(combo,10)*22,.065,.21);}
 else {combo=0;energy=.29;status='オート通過';tone(155,0,.12);}
 hitTime=clock;pause=good?.47:.36;pending=1;wasReady=false;
}
function attempt(){
 if(mode!=='flight'||pending||clock<cooldown)return;
 cooldown=clock+.18;
 if(approach/beat()>=windowLo&&approach/beat()<=windowHi)resolve(true);
 else if(approach/beat()<windowLo){status='もう少し引きつけて';hitTime=clock;tone(130,0,.09);}
 else {status='次の光の輪を狙おう';hitTime=clock;}
}
let approach=0;
// 12/25 上村先生：ソーラーダッシュも「120コインで10回」。飛ぶたびに1回へる（先生の番号はへらない）
function launch(){if(!(window.RW&&RW.ITEMS&&RW.ITEMS.solar&&RW.registered&&RW.registered())){alertNoPlays();return;}RW.finish('solar');if(!RW.start('solar').ok){alertNoPlays();return;}approach=0;begin();}
function alertNoPlays(){var d=document.createElement('div');d.style.cssText='position:fixed;inset:0;z-index:9999;background:rgba(4,10,24,.86);display:flex;align-items:center;justify-content:center;padding:20px';var ok=!!(window.RW&&RW.ITEMS&&RW.ITEMS.solar);d.innerHTML='<div style="background:#fff;color:#1a2340;border-radius:18px;padding:22px;max-width:420px;text-align:center;font-weight:800;font-size:18px;line-height:1.7">'+(ok?'のこりの回数がありません。<br>コイン交換所で、'+RW.ITEMS.solar.cost+'コインと交換すると、'+RW.ITEMS.solar.n+'回遊べます。':'単語トラベルのコイン交換所から入ってね。')+'<br><a href="../../index.html" style="display:inline-block;margin-top:12px;background:#f0a919;color:#3a2600;border-radius:12px;padding:10px 18px;text-decoration:none">← 単語トラベルにもどる</a></div>';document.body.appendChild(d);}
$('launch').onclick=launch;$('replay').onclick=launch;$('dash').onclick=attempt;
$('openGallery').onclick=()=>{switchMode('gallery');gallery(8);$('next').focus({preventScroll:true});};
$('closeGallery').onclick=()=>{switchMode('arrival');paintRoute(8);$('openGallery').focus({preventScroll:true});};
$('prev').onclick=()=>gallery(selected-1);$('next').onclick=()=>gallery(selected+1);
function refreshMotion(){$('motion').setAttribute('aria-pressed',reduced);$('motion').textContent=reduced?'演出：おだやか':'演出：標準';}
refreshMotion();$('motion').onclick=()=>{reduced=!reduced;refreshMotion();};
$('sound').onclick=()=>{
 sound=!sound;
 $('sound').textContent='音：'+(sound?'ON':'OFF');
 $('sound').setAttribute('aria-pressed',sound);
 syncMusic();
 if(sound){try{const AC=window.AudioContext||window.webkitAudioContext;if(AC){audio ||= new AC();audio.resume().then(()=>tone(450)).catch(()=>{});}}catch(e){}}
};
app.addEventListener('click',e=>{if(mode==='flight'&&!e.target.closest('button'))attempt();});
addEventListener('keydown',e=>{
 if((e.code==='Space'||e.key===' ')&&!e.repeat&&!e.altKey&&!e.ctrlKey&&!e.metaKey){
  if(e.target.closest?.('button')&&e.target!==$('dash'))return;
  if(mode==='title'||mode==='flight'){e.preventDefault();if(mode==='title')launch();else attempt();}
 }
});
function bg(cx,cy,t){
 ctx.globalAlpha=1;ctx.fillStyle='#040617';ctx.fillRect(0,0,w,h);
 for(let i=0;i<5;i++){
  const x=w*(.24+i*.145)+Math.sin(t*.07+i*1.49)*w*.06,y=h*(.18+i*.144);
  const gr=ctx.createRadialGradient(x,y,0,x,y,Math.max(w,h)*(.34+i*.027));
  gr.addColorStop(0,['#10479e45','#422a9452','#00577832','#54438641','#220b6c36'][i]);gr.addColorStop(1,'#00000000');
  ctx.fillStyle=gr;ctx.fillRect(0,0,w,h);
 }
 for(const [x0,y0,z0,b,k] of stars){
  const st=reduced?0:t*(mode==='flight'?.027:.008);
  const z=(z0+1-st%1+1)%1, sx0=(x0-.5)*2.9, sy0=(y0-.5)*2.75, scale=.22+.84*z*z,
        sx=cx+sx0*scale*w,sy=cy+sy0*scale*h;
  if(sx<0||sy<0||sx>w||sy>h)continue;
  const value=(.27+b*.68)*(.55+.35*z+.1*Math.sin(t*.8+b*18));
  ctx.globalAlpha=value;ctx.fillStyle=colors[k];let size=.35+b*b*(.75+z*.45);ctx.fillRect(sx,sy,size,size);
  if(!reduced&&energy>.1&&z>.28&&mode==='flight'){
   ctx.globalAlpha=value*energy*.8;ctx.strokeStyle=colors[k];ctx.lineWidth=.7+b*.75;
   ctx.beginPath();ctx.moveTo(sx,sy);ctx.lineTo(sx+(sx-cx)*energy*.33*z,sy+(sy-cy)*energy*.33*z);ctx.stroke();
  }
 }
 ctx.globalAlpha=1;
}
function world(i,cx,cy,unit,spin,opacity=1){
 const sp=sprites[i];ctx.save();ctx.translate(cx,cy);ctx.rotate(spin);ctx.globalAlpha=opacity;
 if(sp.complete&&sp.naturalWidth){
  const dim=sp.naturalWidth/(i===6||i===7?470:606)*unit*2, hei=dim*sp.naturalHeight/sp.naturalWidth;
  ctx.drawImage(sp,-dim/2,-hei/2,dim,hei);
 }else{
  let gr=ctx.createRadialGradient(-unit*.36,-unit*.37,unit*.1,0,0,unit);
  gr.addColorStop(0,planets[i][3]);gr.addColorStop(1,'#141831');ctx.fillStyle=gr;ctx.beginPath();ctx.arc(0,0,unit,0,Math.PI*2);ctx.fill();
 }
 ctx.restore();
}
function drawGate(cx,cy,m,p,ready){
 const rad=m*(.045+Math.pow(Math.min(1.2,p),2.1)*.45);
 if(rad<5)return;
 const stroke=ready?'#9bfff1':'#5ed4f5';ctx.save();ctx.translate(cx,cy);
 ctx.strokeStyle=stroke;ctx.lineWidth=ready?2.6:1.15;ctx.globalAlpha=ready?.87:.46;
 ctx.beginPath();ctx.ellipse(0,0,rad,rad*.72,0,0,Math.PI*2);ctx.stroke();
 ctx.globalAlpha=ready?.54:.24;ctx.lineWidth=ready?7:4;ctx.beginPath();ctx.ellipse(0,0,rad*1.052,rad*.75,0,0,Math.PI*2);ctx.stroke();
 ctx.globalAlpha=ready?1:.65;ctx.lineWidth=ready?3.6:2;ctx.lineCap='round';
 for(let j=0;j<8;j++){const a=(reduced?0:clock*.53)+j*Math.PI/4;ctx.beginPath();ctx.ellipse(0,0,rad*1.095,rad*.79,0,a,a+.14+(j%2)*.05);ctx.stroke();}
 ctx.restore();
}
function drawShip(cx,cy,m){
 const s=Math.max(18,m*.048), flame=reduced?.62:.5+Math.sin(clock*25)*.16+energy*1.08;
 ctx.save();ctx.translate(cx,cy);ctx.scale(s,s);
 const gr=ctx.createLinearGradient(0,.13,0,1.6*flame);gr.addColorStop(0,'#e4ffff');gr.addColorStop(.24,'#71fcff');gr.addColorStop(1,'#366aff00');
 ctx.fillStyle=gr;ctx.beginPath();ctx.moveTo(-.32,.12);ctx.quadraticCurveTo(-.21,flame*.92,0,flame*1.7);ctx.quadraticCurveTo(.21,flame*.92,.32,.12);ctx.fill();
 ctx.lineWidth=.052;ctx.strokeStyle='#85efff';ctx.fillStyle='#142843';ctx.beginPath();ctx.moveTo(0,-.54);ctx.lineTo(.81,.35);ctx.lineTo(.27,.22);ctx.lineTo(0,.43);ctx.lineTo(-.27,.22);ctx.lineTo(-.81,.35);ctx.closePath();ctx.fill();ctx.stroke();
 ctx.fillStyle='#d9ffff';ctx.beginPath();ctx.moveTo(0,-.4);ctx.lineTo(.16,.08);ctx.lineTo(-.16,.08);ctx.closePath();ctx.fill();ctx.restore();
}
function orbit(cx,cy,m,t){
 ctx.save();ctx.translate(cx,cy);ctx.rotate(-.35);
 for(const [p,q,z,k] of dust){const a=p*6.283+(reduced?0:t*(.022+.012*z)),r=m*(.28+q*.44);
  ctx.globalAlpha=.14+.3*z;ctx.fillStyle=colors[k];ctx.fillRect(Math.cos(a)*r,Math.sin(a)*r*.29,z*1.7+.35,z*1.7+.35);}
 ctx.restore();
}
function draw(){
 const m=Math.min(w,h), mobile=w<600;
 const cx=w*.5, cy=h*(mobile?.438:.47), t=reduced?1:clock;
 bg(cx,cy,t);
 if(mode==='title'){
  if(!app.classList.contains('has-cover'))world(6,w*(mobile?.57:.72),h*(mobile?.36:.48),m*(mobile?.25:.34),.08);
 }else if(mode==='gallery'||mode==='arrival'){
  const x=w*(mobile?.53:.64), y=h*(mobile?.37:.40), i=mode==='gallery'?selected:8;
  orbit(x,y,m,t);world(i,x+(reduced?0:Math.sin(t*.4)*m*.021),y,m*(mobile?.264:.34),reduced?0:Math.sin(t*.41)*.045);
 }else{
  const i=Math.min(8,Math.floor(gate/2)), p=Math.min(1,approach/beat()), b=gate%2;
  const arrive=pending?Math.min(1,(clock-hitTime)*2.8):0;
  const zoom=reduced?.34:(.19+.14*b+p*.16+(b?arrive*.29:0));
  const x=w*(mobile?.63:.66)+(reduced?0:Math.sin(t*.67)*m*.015+(b?arrive*m*.23:0)),y=h*(mobile?.46:.43)+(reduced?0:b?-arrive*m*.07:0);
  orbit(x,y,m,t);world(i,x,y,m*zoom,reduced?0:-.09+t*.013);
  if(i===3)world(1,x-m*.27,y-m*.22,m*.068,.12,.94);
  if(i===5)world(4,x-m*.31,y-m*.17,m*.053,.15,.79);
  if(!pending)drawGate(cx,cy,m,reduced?.71:p,p>=windowLo&&p<=windowHi);
  if(energy>.08&&!reduced){
   const q=Math.max(0,clock-hitTime);
   ctx.save();ctx.globalCompositeOperation='screen';
   for(const [a,r,s,z] of particles){
    const dist=m*(.14+q*(.65+r));ctx.globalAlpha=energy*(.20+z*.72);
    ctx.strokeStyle=colors[Math.floor(z*colors.length)];ctx.lineWidth=1+s*1.37;
    ctx.beginPath();ctx.moveTo(cx+Math.cos(a)*dist,cy+Math.sin(a)*dist);ctx.lineTo(cx+Math.cos(a)*(dist+energy*48*s),cy+Math.sin(a)*(dist+energy*48*s));ctx.stroke();
   }
   ctx.restore();
  }
  drawShip(cx,h*(mobile?.643:.675),m);
 }
}
function cycle(ts){
 const dt=frameTime?Math.min(.05,(ts-frameTime)/1000):0;frameTime=ts;clock+=dt;
 energy=Math.max(0,energy-dt*1.39);
 if(mode==='flight'){
  if(pending){pause-=dt;if(pause<=0){pending=0;approach=0;gate++;if(gate>=flights)finish();else segment();}}
  else{approach+=dt;if(approach>=beat())resolve(false);}
  if(mode==='flight'){
   const p=approach/beat(), r=!pending&&p>=windowLo&&p<=windowHi;
   if(r&&!wasReady)tone(340,0,.09);wasReady=r;
   const cue=pending?'光の輪を通過！':r?'いまだ！ タップで加速':gate<2?'輪が光ったらタップ':'次の光の輪に接近中';
   if(cue!==lastCue){$('cue').textContent=cue;lastCue=cue;}
   $('dash').classList.toggle('ready',r);$('gates').textContent=(gate+pending)+' / 18';$('boost').textContent='×'+combo;
   $('meter').firstElementChild.style.transform='scaleX('+Math.min(1,p)+')';
   $('callout').textContent=clock-hitTime<.62?status:'';
  }
 }
 draw();requestAnimationFrame(cycle);
}
const cover=new Image();cover.onload=()=>app.classList.add('has-cover');cover.src='cover.webp';
requestAnimationFrame(cycle);
