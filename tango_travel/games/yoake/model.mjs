export const LIMIT=5;
export const REWARD_ID='aurora-station';
export const fresh=()=>({version:1,unlocked:false,used:0,active:null,album:[]});
export function apply(s,a){
  if(s.version!==1)throw Error('保存データの形式を確認してください。');
  if(a.type==='redeem')return s.unlocked?s:{...s,unlocked:true};
  if(a.type==='start'){
    if(!s.unlocked||s.used>=LIMIT||s.active)return s;
    return {...s,used:s.used+1,active:{id:a.id,node:'platform',track:null,answer:null,echo:false}};
  }
  if(!s.active||a.id!==s.active.id||a.from!==s.active.node)return s;
  let run=s.active;
  if(a.type==='choice'){
    if(run.node==='platform'&&['follow','call'].includes(a.value))run={...run,node:'water',track:a.value};
    else if(run.node==='water'&&['past','future'].includes(a.value))run={...run,node:'echo',answer:a.value};
    else if(run.node==='echo')run={...run,node:'station',echo:!!a.correct};
    else if(run.node==='station'&&['letter','bridge','window','field','dawn'].includes(a.value))run={...run,node:'ending',ending:a.value};
    else return s;
    return {...s,active:run};
  }
  if(a.type==='finish'&&run.node==='ending'){
    const saved=s.album.find(x=>x.ending===run.ending);
    const entry={ending:run.ending,echo:run.echo};
    const album=saved?s.album.map(x=>x.ending===run.ending?{...x,echo:x.echo||run.echo}:x):[...s.album,entry];
    return {...s,active:null,album};
  }
  return s;
}
