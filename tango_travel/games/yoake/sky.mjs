export function createSky(canvas){
  const g=canvas.getContext('2d'), motion=matchMedia('(prefers-reduced-motion: reduce)');
  const palettes={
    station:['#061225','#183751','#73f4bd','#69b7ee','#a87bf6','#102a38'],
    water:['#040b20','#193250','#66f3dd','#60b4f7','#be89ff','#091e3f'],
    echo:['#180c29','#362b58','#ffbdb1','#c99df6','#74f2e0','#261e44'],
    door:['#050f29','#192849','#a9ffcf','#8e86ff','#ef8ed5','#101734'],
    letter:['#181130','#65415e','#ffd5a6','#ef9ccf','#c0a2ff','#4d304e'],
    bridge:['#031926','#25485c','#9affd7','#6bd6f7','#a396ff','#133642'],
    window:['#150b38','#4a3567','#dce8ff','#aa7eff','#f8aada','#2e2459'],
    field:['#081c22','#244449','#e9fca5','#80efab','#9acaff','#0b3938'],
    dawn:['#241c3f','#775770','#ffdba9','#f7a9b8','#9de4f1','#583953']
  };
  let scene='station',w=0,h=0,stars=[],last=0,lastTime=0;
  function rand(i){return (Math.sin(i*135.143+9.23)*47618.83)%1+1}
  function size(){const dpr=Math.min(devicePixelRatio||1,1.6);w=innerWidth;h=innerHeight;canvas.width=w*dpr;canvas.height=h*dpr;g.setTransform(dpr,0,0,dpr,0,0);stars=Array.from({length:140},(_,i)=>[(rand(i)%1)*w,(rand(i+200)%1)*h*.78, .27+(rand(i+400)%1)*1.35]);draw(lastTime)}
  function mountain(seed,y,height,fill,up=false){g.beginPath();g.moveTo(0,up?0:h);for(let i=0;i<=29;i++){const x=i*w/29;const v=Math.abs(Math.sin(i*1.14+seed)*.48+Math.cos(i*.46)*.44+(rand(i+seed)%1)*.18);g.lineTo(x,y+(up?1:-1)*v*height)}g.lineTo(w,up?0:h);g.closePath();g.fillStyle=fill;g.fill()}
  function draw(now){
    lastTime=now;
    const p=palettes[scene]||palettes.station,t=motion.matches?0:now*.00026;
    const bg=g.createLinearGradient(0,0,0,h);bg.addColorStop(0,p[0]);bg.addColorStop(.74,p[1]);bg.addColorStop(1,p[5]);g.fillStyle=bg;g.fillRect(0,0,w,h);
    for(let i=0;i<stars.length;i++){const [x,y,r]=stars[i];g.globalAlpha=.33+Math.sin(t*2.2+i)*.19;g.fillStyle=i%7===0?p[3]:'#f1f8ff';g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill()}
    g.globalAlpha=1;g.save();g.globalCompositeOperation='screen';
    for(let band=0;band<3;band++){
      for(let i=0;i<82;i++){
        const u=i/81,x=w*(.02+u*1.05),a=u*6.6+band*.75+t;
        let y=h*(.12+band*.11+Math.sin(a)*(.066+band*.012)+.10*u);
        if(scene==='water')y=h*.57-y*.53;
        if(scene==='window')y+=Math.cos(u*17)*h*.045;
        const spread=h*(.1+.115*(Math.sin(a*.79+1.2)+1));
        const ray=g.createLinearGradient(0,y-spread*.15,0,y+spread);
        ray.addColorStop(0,p[4]+'00');ray.addColorStop(.24,p[band+2]+'40');ray.addColorStop(.53,p[band+2]+'22');ray.addColorStop(1,p[band+2]+'00');
        g.fillStyle=ray;g.beginPath();g.moveTo(x-w*.023,y-spread*.15);g.lineTo(x+w*.019,y-spread*.15);g.lineTo(x+w*.043,y+spread);g.lineTo(x+w*.018,y+spread);g.closePath();g.fill();
      }
      g.strokeStyle=p[band+2]+'83';g.lineWidth=1.1;g.beginPath();
      for(let i=0;i<110;i++){const u=i/109;let y=h*(.12+band*.11+Math.sin(u*6.6+band*.75+t)*(.066+band*.012)+.1*u);if(scene==='water')y=h*.57-y*.53;if(scene==='window')y+=Math.cos(u*17)*h*.045;const x=w*(.02+u*1.05);i?g.lineTo(x,y+h*.043):g.moveTo(x,y+h*.043)}g.stroke();
    }
    g.restore();
    if(['door','echo','window','bridge'].includes(scene)){
      const x=w*.78,y=h*.42,r=Math.min(w,h)*.19;
      g.save();g.translate(x,y);g.rotate(t*.4+.38);g.shadowBlur=17;g.shadowColor=p[2];
      for(let j=0;j<3;j++){const q=r*(1-j*.22);g.strokeStyle=p[2]+['5c','41','35'][j];g.lineWidth=1.6;g.strokeRect(-q/2+(j-1)*14,-q/2+(j-1)*24,q,q)}
      g.restore()
    }
    if(scene==='water')mountain(20,h*.12,h*.25,'#15263c',true);
    const floor=scene==='water'?.70:.84;
    mountain(14,h*floor,h*.23,p[5]);mountain(7,h*(floor+.075),h*.15,'#071626');
    g.globalAlpha=.46;
    for(let k=0;k<33;k++){
      const y=h*(floor+.04+(rand(k+90)%1)*.21),center=w*(.45+(rand(k+150)%1)*.55);
      g.strokeStyle=p[k%3+2]+'57';g.lineWidth=1;g.beginPath();g.moveTo(center,y);g.lineTo(center+w*.09*(rand(k+300)%1+.21),y);g.stroke();
    }
    g.globalAlpha=1
  }
  function loop(t){if(!motion.matches&&t-last>48){draw(t);last=t}requestAnimationFrame(loop)}
  size();addEventListener('resize',size,{passive:true});requestAnimationFrame(loop);
  return name=>{scene=name;draw(lastTime)};
}
