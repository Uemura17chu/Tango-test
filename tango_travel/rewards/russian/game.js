'use strict';
const KEY='tt_russian_v1',main=document.getElementById('main'),starlink=document.getElementById('starlink');
const ids=W.map(w=>w[0]), readStars=()=>{try{const x=JSON.parse(localStorage.getItem(KEY));return Array.isArray(x)?x.filter(a=>ids.includes(a)):[]}catch{return []}};
let seen=new Set(readStars()),view='home',deck='num',index=0,quiz=[],pos=0,right=0,answer=null,opts=[],sound=null,touch=null,origin='home';
// ---------- 単語トラベルのコイン（級別英語練習・中国語の3倍。記録は別の名前 tt_russian_coin_v1 に置き、単語トラベルにはコインを足すだけ） ----------
const COIN_KEY='tt_russian_coin_v1',SET_COIN=15,REPEAT_MAX=30,PERFECT_BONUS=30;
const ttOK=()=>{try{const s=window.TT&&TT.get();return !!(s&&s.entryYear)}catch(e){return false}};
const jday=()=>{try{return TT.today()}catch(e){return new Date().toISOString().slice(0,10)}};
const crec=()=>{try{return JSON.parse(localStorage.getItem(COIN_KEY))||{}}catch(e){return {}}};
const csave=r=>{try{localStorage.setItem(COIN_KEY,JSON.stringify(r))}catch(e){}};
let newAtStart=0,lastCoin=null;
function giveCoins(g){
 lastCoin=null;if(!ttOK())return;
 const r=crec();let n=0,rp=false;
 if(newAtStart*2>=5)n=SET_COIN;
 else{const d=jday();const x=r.rep&&r.rep.d===d?r.rep:{d,n:0};n=Math.max(0,Math.min(SET_COIN,REPEAT_MAX-x.n));x.n+=n;r.rep=x;rp=true}
 let bonus=0;r.perfect=r.perfect||{};if(right===5&&!r.perfect[g]){r.perfect[g]=jday();bonus=PERFECT_BONUS}
 csave(r);const got=n+bonus;
 if(got){try{TT.addPoints(got,'はじめてのロシア語：'+labels[g])}catch(e){}}
 lastCoin={n,bonus,rp};
}
let lastDeck='mix';
const groups={num:[0,10],hi:[10,20],mix:[0,20]},labels={num:'かず（1〜10）',hi:'あいさつ',mix:'かずとあいさつ'};
const esc=s=>String(s).replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[m]);
const button=(attr,txt,cls='')=>'<button '+attr+(cls?' class="'+cls+'"':'')+'>'+txt+'</button>';
const kana=s=>s.split('|').map((x,i)=>i%2?'<b>'+esc(x)+'</b>':esc(x)).join('');
const doll=(i,cls='')=>'<img '+(cls?'class="'+cls+'" ':'')+'src="img/doll-'+(i%5+1)+'.webp" alt="">';
function pick(a){const o=[...a];for(let i=o.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[o[i],o[j]]=[o[j],o[i]];}return o}
function scope(g){const [a,b]=groups[g];return W.slice(a,b)}
function shortName(d){return d[0].startsWith('num')?d[3]:d[1]}
function media(id,slow){return button('data-audio="'+id+'"'+(slow?' data-slow':''),slow?'🐢 ゆっくり':'🔊 音を聞く',slow?'':'go')}
function stop(){if(sound){sound.pause();sound=null}}
function go(v){stop();view=v;render(true);window.scrollTo(0,0)}
function save(id){for(const known of readStars())seen.add(known);seen.add(id);try{localStorage.setItem(KEY,JSON.stringify([...seen]))}catch{}}
function all(){return seen.size===20}
function home(){
 return '<section class="hero"><img src="img/entrance.webp" alt="手描きの模様のマトリョーシカが仲良く並ぶ"><div class="hero-inner"><p class="kicker">かずとあいさつだけ</p><h1 tabindex="-1">はじめてのロシア語</h1><p>マトリョーシカといっしょに</p><p class="greeting ru" lang="ru">Привет!</p><p>プリヴェート！<br>やあ、と言っているよ。押して聞いてみよう。</p>'+media('hi-01',false)+'<p>どちらから始める？</p><div class="deck-actions">'+button('data-deck="num"','かず（1〜10）','go')+button('data-deck="hi"','あいさつ','go')+'</div></div></section><div class="below">'+button('data-quiz="mix"','ためしてみよう（5問）')+button('data-go="stars"','おぼえたカード')+'</div>';
}
function cards(){
 const data=W[index], n=index<10?index+1:0, group=scope(deck), at=group.indexOf(data)+1;
 return '<section class="shell deck" id="swipe"><div class="position">'+labels[deck]+'　'+at+'／10'+(seen.has(data[0])?'　★':'')+'</div><h1 class="title-ru ru" lang="ru" tabindex="-1">'+esc(data[1])+'</h1><p class="kana">'+kana(data[2])+'</p><p class="meaning">'+esc(data[3])+'</p>'+
 (n?'<div class="counting" aria-label="マトリョーシカ'+n+'体" role="img">'+Array.from({length:n},(_,j)=>doll(j)).join('')+'</div>':'<img class="sample-doll" alt="" src="img/doll-'+(index%5+1)+'.webp">')+
 '<div class="row center">'+media(data[0],false)+media(data[0],true)+'</div><p id="audio-status" class="status" role="status"></p><div class="arrows">'+button('data-dir="-1"'+(at===1?' disabled':''),'← 前へ')+
 '<span class="quiet">左右にスワイプ</span>'+button('data-dir="1"'+(at===10?' disabled':''),'次へ →')+'</div></section><div class="below">'+button('data-quiz="'+deck+'"','このコースをためす','go')+button('data-home','入口へ')+'</div>';
}
function quizOptions(){
 const current=quiz[pos];
 const other=W.filter(x=>x[0]!==current[0]&&x[0].slice(0,3)===current[0].slice(0,3));
 opts=pick([current,...pick(other).slice(0,2)]);
}
function launch(g){
 const a=scope(g);if(view!=='quiz'&&view!=='result')origin=view;
 const un=pick(a.filter(x=>!seen.has(x[0]))), old=pick(a.filter(x=>seen.has(x[0])));
 quiz=[...un,...old].slice(0,5);newAtStart=quiz.filter(x=>!seen.has(x[0])).length;lastDeck=g;pos=0;right=0;answer=null;quizOptions();go('quiz');gameSound(quiz[0][0],false);
}
function question(){
 const target=quiz[pos], correct=answer===target[0];
 return '<section class="shell"><p class="kicker">ためしてみよう</p><h1 tabindex="-1">意味はどれかな？</h1><p>問題 '+(pos+1)+'／5　　音は何度でも聞けるよ。</p><div class="bar" aria-hidden="true">'+Array.from({length:5},(_,i)=>'<i class="'+(i<=pos?'on':'')+'"></i>').join('')+'</div><div class="row">'+media(target[0],false)+media(target[0],true)+'</div><p id="audio-status" class="status" role="status"></p>'+
 '<div class="answer-list">'+opts.map(o=>button('data-answer="'+o[0]+'"'+(answer?' disabled':'')+(answer&&o[0]===target[0]?' data-result="right"':answer===o[0]?' data-result="wrong"':''),esc(o[3]))).join('')+'</div>'+
 (answer?'<div class="feedback" role="status"><b>'+(correct?'正解！　このことばに★がついたよ。':'答えは「'+esc(target[3])+'」。聞き直してから進もう。')+'</b><br><span class="ru" lang="ru">'+esc(target[1])+'</span>　'+kana(target[2])+'</div>'+button('data-quiznext',pos===4?'結果を見る':'次の問題へ','go'):'')+'</section><div class="below">'+button('data-back','れんしゅうに戻る')+'</div>';
}
function result(){
 return '<section class="shell deck"><p class="kicker">5問おつかれさま</p><h1 tabindex="-1">'+(right===5?'ぜんぶ正解！':'また聞いてみよう')+'</h1><p>5問中 '+right+' 問正解。おぼえたカードは '+seen.size+'／20 枚。</p>'+
 (right===5?'<div class="nest reveal" aria-label="小さなマトリョーシカが出てきた"><div class="outer">'+doll(0,'lid')+doll(0,'base')+'</div>'+doll(2,'pop')+'</div><p>中から、ちいさなマトリョーシカが出てきたよ。</p>':'')+
 (lastCoin?'<p style="font-weight:800">🪙 単語トラベルのコイン　＋'+(lastCoin.n+lastCoin.bonus)+(lastCoin.bonus?'（全問正解ボーナス ＋'+lastCoin.bonus+'）':'')+(lastCoin.rp&&!lastCoin.n?'　※やり直しのコインは1日'+REPEAT_MAX+'まで':'')+'</p>':'')+
 '<div class="row center">'+button('data-quiz="mix"','もう一度ためす','go')+button('data-go="stars"','おぼえたカード')+button('data-home','入口へ')+'</div></section>';
}
function stars(){
 return '<section class="shell"><p class="kicker">おぼえたカード</p><h1 tabindex="-1">集まった星　'+seen.size+'／20</h1><p>クイズで正解したカードに★がつきます。星のカードを押すと復習できます。</p>'+
 (all()?'<div class="nest" aria-label="一番小さいマトリョーシカまで全部そろった">'+[0,1,2,3,4].map((n)=>'<img class="pop" alt="" style="height:'+(7-n*1.25)+'rem" src="img/doll-'+(n+1)+'.webp">').join('')+'</div><p>いちばん小さなマトリョーシカまで、全部そろったよ！</p>':'')+
 ['num','hi'].map(g=>'<h2>'+labels[g]+'</h2><div class="star-grid">'+scope(g).map((d,i)=>seen.has(d[0])?button('data-open="'+d[0]+'"','<span>★</span><span lang="'+(g==='num'?'ja':'ru')+'">'+esc(shortName(d))+'</span>','full'):button('disabled aria-label="'+(i+1)+'番の未習得カード"','<span>☆</span><span>'+(i+1)+'</span>','empty')).join('')+'</div>').join('')+
 '<div class="row">'+button('data-quiz="mix"','聞いてためす','go')+button('data-home','入口へ')+'</div></section>';
}
function render(focus=false){
 starlink.textContent='おぼえたカード　'+seen.size+'／20';main.innerHTML=({home,cards,quiz:question,result,stars})[view]();
 if(focus)main.querySelector('h1')?.focus({preventScroll:true});
}
function gameSound(id,slow){
 if(!ids.includes(id))return;
 stop();const x=new Audio('audio/'+id+(slow?'-slow':'')+'.mp3');sound=x;
 x.play().catch(()=>{if(sound!==x)return;let p=document.getElementById('audio-status');if(!p){p=document.createElement('p');p.id='audio-status';p.className='status';main.append(p)}p.textContent='音が出ないときは、端末の音量と、ZIPを解凍して開いているかをたしかめてね。'});
}
function turn(n){const [a,b]=groups[deck];if(index+n<a||index+n>=b)return;index+=n;stop();render(true)}
document.addEventListener('click',e=>{
 const d=e.target.closest('button')?.dataset;if(!d)return;
 if('audio'in d)return gameSound(d.audio,'slow'in d);
 if('home'in d)return go('home');if('go'in d&&d.go==='stars')return go('stars');
 if('deck'in d){deck=d.deck;index=groups[deck][0];return go('cards')}
 if('dir'in d)return turn(+d.dir);
 if('quiz'in d)return launch(d.quiz);
 if('answer'in d&&!answer&&view==='quiz'){
  answer=d.answer;if(answer===quiz[pos][0]){right++;save(answer)}render();main.querySelector('[data-quiznext]')?.focus();return;
 }
 if('quiznext'in d&&answer){pos++;answer=null;if(pos===5){giveCoins(lastDeck);return go('result');}quizOptions();render(true);gameSound(quiz[pos][0],false);return;}
 if('back'in d)return go(origin==='cards'?'cards':'home');
 if('open'in d&&seen.has(d.open)){index=ids.indexOf(d.open);deck=index<10?'num':'hi';return go('cards');}
});
main.addEventListener('touchstart',e=>{if(view!=='cards'||e.target.closest('button')||e.touches.length!==1)return;touch=[e.touches[0].clientX,e.touches[0].clientY]}, {passive:true});
main.addEventListener('touchend',e=>{if(!touch||view!=='cards')return;const a=e.changedTouches[0],dx=a.clientX-touch[0],dy=a.clientY-touch[1];touch=null;if(Math.abs(dx)>46&&Math.abs(dx)>Math.abs(dy)*1.5)turn(dx<0?1:-1)}, {passive:true});
main.addEventListener('touchcancel',()=>{touch=null},{passive:true});
window.addEventListener('storage',e=>{if(e.key===KEY){seen=new Set(readStars());if(view!=='quiz')render();}});
render();
