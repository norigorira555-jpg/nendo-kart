// ロボ4段階（のんびり・本気・達人・理論最速）の走りを、ゲームの中で探す。
// この関数はページの中（window.__k がある所）で動く。tools/robots.mjs が渡して動かす。
// - 理論最速：自動運転で速かった車3台で、コースの中心から横にずらす量を少しずつ変え、一番速い線を探す
// - 本気・のんびり：ゲームの自動運転のまま、タイムが理論最速のおよそ1.2倍・1.45倍になる車を選ぶ
//   （ちょうどいい車がない日は、線をずらしてそのタイムに近づける）
// - 達人：理論最速の線から始めて、本気と理論最速の真ん中のタイムをねらう
// 記録は位置だけなので、ゴーストはゲームのどの端末でも同じように走る
export function robots({day,LIMIT,SEED,extra,names}){
  const k=window.__k,wrap=a=>Math.atan2(Math.sin(a),Math.cos(a)),now=()=>performance.now();
  let sd=SEED>>>0;for(const c of day)sd=sd*31+c.charCodeAt(0)>>>0;const rnd=()=>{sd=sd+0x6D2B79F5>>>0;let t=Math.imul(sd^sd>>>15,1|sd);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
  // 探す間は、へこみの描き直しを省く（性能はスタート時に決まるので、走りは変わらない）
  k.me.remesh=()=>{};for(const a of k.rivals)a.car.remesh=()=>{};
  // 車の候補：部品の車を0〜3削ったもの（性能の合計がいいもの）と、これまでのロボの車。
  // 走るたびにコードから作り直す（ぶつかってへこんだ粘土が、次の試走に残らないように）
  const cars=[],seen=new Set(),add=(d,name)=>{try{const c=k.encode(d);if(seen.has(c))return;seen.add(c);cars.push({name,get d(){return k.decode(c)}})}catch{}};
  for(const q of k.PARTS.cars){let best=null;for(const e of[0,1,2,3]){const c=k.fromPart(q);for(let i=0;i<c.F.length;i++)c.F[i]+=e;try{const d=k.decode(k.encode(c)),f=k.perf(d),s=2*f.bar[0]+f.bar[1]+f.bar[2];if(!best||s>best.s)best={s,d,name:q.name+'（削り'+e+'）'}}catch{}}if(best)add(best.d,best.name)}
  extra.forEach((c,i)=>{try{add(k.decode('NK1.'+c),'これまでのロボの車'+(i+1))}catch{}});
  const finish=()=>{const R=k.R;return R.done?{t:R.time,dents:R.dents}:null};
  const sign=nm=>{document.getElementById('who').value=nm;return k.chText().split('\n').pop()};
  // ゲームの自動運転で走る
  function auto(car){k.setClay(car.d);k.lv=0;k.startRace();k.ctl.auto=true;let n=0;while(!k.R.done&&n<60*150){k.step(1/60);n++}k.ctl.auto=false;return finish()}
  // コースの中心線から横にずらした線（g.o はコース1周を約8mずつ区切った横ずれ）をなぞる。
  // ハンドルは左右ボタンだけで、細かく押し分けて切る。g.m は横すべりのぶんだけ早めに切る量、g.c は区切りごとのブレーキをかける速さ
  const M=k.PT.length,DS=k.LEN/M,SEG=Math.max(1,Math.round(8/DS)),NS=Math.ceil(M/SEG),NOR=k.PT.map((p,i)=>{const a=k.PT[(i+M-1)%M],b=k.PT[(i+1)%M],x=b.x-a.x,z=b.z-a.z,l=Math.hypot(x,z)||1;return{x:z/l,z:-x/l}});
  function race(car,g){k.setClay(car.d);k.lv=0;k.startRace();k.ctl.auto=false;const R=k.R;let n=0,acc=0;
    while(!R.done&&n<60*90){const j=((R.idx+Math.round((g.a+R.v*g.b)/DS))%M+M)%M,f=j/SEG,i0=f|0,w=f-i0,o=g.o[i0%NS]*(1-w)+g.o[(i0+1)%NS]*w,q=k.PT[j],nx=NOR[j];
      const e=wrap(Math.atan2(q.x+nx.x*o-R.p.x,q.z+nx.z*o-R.p.z)-R.h-wrap(R.m-R.h)*g.m),sx=Math.max(-1,Math.min(1,e*g.k));acc+=sx;const v=acc>.5?1:acc<-.5?2:0;acc-=v===1?1:v===2?-1:0;const br=R.v>g.c[((R.idx/SEG|0)%NS+NS)%NS];k.ctl.l=br||v===1;k.ctl.r=br||v===2;k.step(1/60);n++}
    k.ctl.l=k.ctl.r=false;return finish()}
  // 線を少しずつ変えて、よくなったものを残す。goal なしなら一番速く、goal ありならそのタイムに近く（へこみは少ないほどいい）
  function tune(car,ms,goal,nm,g0){const end=now()+ms,sc=r=>!r?1e9:goal==null?r.t+r.dents*.15:Math.abs(r.t-goal)+r.dents*.05;
    let g=g0?{...g0,o:[...g0.o],c:[...g0.c]}:{o:Array(NS).fill(0),c:Array(NS).fill(99),a:9,b:.28,k:4,m:0},r=race(car,g),gs=sc(r),best=r&&{...r,car:car.name,code:sign(nm),g},runs=1;
    while(now()<end&&!(goal!=null&&gs<.3)){const h={...g,o:[...g.o],c:[...g.c]},x=rnd();
      if(x<.15){h.a=Math.max(2,g.a+(rnd()-.5)*4);h.b=Math.max(0,g.b+(rnd()-.5)*.12);h.k=Math.max(1,g.k+(rnd()-.5)*2);h.m=Math.max(0,Math.min(1.5,g.m+(rnd()-.5)*.3))}
      else if(x<.3){const z=rnd()*NS|0;h.c[z]=g.c[z]>90?20+rnd()*40:rnd()<.3?99:Math.max(8,g.c[z]+(rnd()-.5)*10)} // ブレーキをかける速さ（区切りごと）
      else{const z=rnd()*NS|0,n=1+(rnd()*4|0),q=(rnd()-.5)*6;for(let i=0;i<n;i++)h.o[(z+i)%NS]=Math.max(-12,Math.min(12,h.o[(z+i)%NS]+q*(1-i/(n+1))))}
      const t=race(car,h);runs++;const s=sc(t);if(s<gs){gs=s;g=h;best={...t,car:car.name,code:sign(nm),g}}}
    return best&&{...best,runs}}
  const log=[];
  // 1) 自動運転で全部の車を走らせる
  const base=cars.map(c=>({c,r:auto(c)})).filter(x=>x.r);base.sort((a,b)=>a.r.t-b.r.t);
  if(!base.length)return{err:'どの車も自動運転で完走しませんでした'};
  // 2) 理論最速：自動運転で速かった3台を試し、一番よかった車でもう少し磨く
  let fast=null,fc=null;for(const {c} of base.slice(0,3)){const s=tune(c,LIMIT*1000*.2,null,names[3]);if(s&&(!fast||s.t<fast.t)){fast=s;fc=c}}
  if(!fast)return{err:'理論最速の走りが見つかりませんでした'};
  {const s=tune(fc,LIMIT*1000*.15,null,names[3],fast.g);if(s&&s.t<fast.t)fast=s}
  log.push(`理論最速 ${fast.t.toFixed(2)}秒 へこみ${fast.dents} ${fast.car}`);
  // 3) 本気とのんびり：自動運転のタイムが目標に一番近い車。範囲に入る車がなければ、一番近い車で線をずらして近づける
  const pick=(goal,lo,hi,nm)=>{let b=null;for(const x of base)if(x.r.t>=lo&&x.r.t<=hi&&(!b||Math.abs(x.r.t-goal)<Math.abs(b.r.t-goal)))b=x;
    if(b){const r=auto(b.c);return r&&{...r,code:sign(nm),car:b.c.name+'（自動運転）'}}
    const near=[...base].sort((p,q)=>Math.abs(p.r.t-goal)-Math.abs(q.r.t-goal))[0];return tune(near.c,LIMIT*1000*.1,goal,nm)};
  const mid=pick(fast.t*1.21,fast.t*1.13,fast.t*1.3,names[1]);if(!mid)return{err:'本気の走りが見つかりませんでした',log};log.push(`本気 ${mid.t.toFixed(2)}秒 へこみ${mid.dents} ${mid.car}`);
  const slow=pick(fast.t*1.45,Math.max(fast.t*1.32,mid.t+2),fast.t*1.7,names[0]);if(!slow)return{err:'のんびりの走りが見つかりませんでした',log};log.push(`のんびり ${slow.t.toFixed(2)}秒 へこみ${slow.dents} ${slow.car}`);
  // 4) 達人：理論最速の線から始めて、本気と理論最速の真ん中をねらう。車は日ごとに順番を変えて試す（最後は理論最速と同じ車）
  const goal=(mid.t+fast.t)/2,turn=Math.floor(Date.parse(day)/864e5)%base.length,order=[...base.slice(turn),...base.slice(0,turn)].map(x=>x.c).filter(c=>c!==fc).slice(0,3).concat([fc]);let ace=null;
  for(const c of order){const s=tune(c,LIMIT*1000*.25/order.length,goal,names[2],fast.g);if(s&&(!ace||Math.abs(s.t-goal)<Math.abs(ace.t-goal)))ace=s;if(ace&&Math.abs(ace.t-goal)<.6)break}
  if(!ace)return{err:'達人の走りが見つかりませんでした',log};log.push(`達人 ${ace.t.toFixed(2)}秒（目標${goal.toFixed(2)}） へこみ${ace.dents} ${ace.car}`);
  return{codes:[slow.code,mid.code,ace.code,fast.code],times:[slow.t,mid.t,ace.t,fast.t],log}}
