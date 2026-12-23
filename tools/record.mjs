// 「達人」ロボの走りを探して records.json に入れる： node tools/record.mjs [2027-01-06 …]（日付なしなら全部の日）
// 「理論最速」の走りの線をお手本に、ふつうの部品の車で追いかける。目標タイムは「本気」と「理論最速」の真ん中。
// とどかない日は、LIMIT=秒 で長く探すか、CAR=車の名前 で車をしぼるか、SEED=数字 で探し方を変える
// 操作は左右ボタンだけで、切り替えは1秒に10回まで
import {chromium} from 'playwright';import {serve} from './serve.mjs';import {build} from './build.mjs';import fs from 'fs';
const REC=JSON.parse(fs.readFileSync('records.json','utf8')),days=process.argv.slice(2).length?process.argv.slice(2):Object.keys(REC),NAME='達人ロボ',LIMIT=+process.env.LIMIT||45;
const nameOf=t=>Buffer.from(t.split('.')[5],'base64url').toString(),timeOf=t=>+t.split('.')[2]/100;
build();const srv=serve(8126),three=fs.readFileSync('node_modules/three/build/three.min.js','utf8');
const b=await chromium.launch({executablePath:process.env.CHROME||undefined,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
let ng=0;const queue=[...days];
async function work(){for(let day;day=queue.shift();){
  const old=(REC[day]||[]).filter(t=>nameOf(t)!==NAME);if(old.length!==3){console.log(day,'「のんびり・本気・理論最速」の3本がないので飛ばします');ng++;continue}
  const goal=(timeOf(old[1])+timeOf(old[2]))/2,p=await b.newPage({viewport:{width:200,height:360}});
  await p.route(u=>u.hostname!=='127.0.0.1',r=>r.request().url().includes('three')?r.fulfill({body:three,contentType:'text/javascript'}):r.abort());
  await p.addInitScript(()=>{window.__TEST=1;window.requestAnimationFrame=()=>1});await p.goto('http://127.0.0.1:8126/#d-'+day);await p.waitForFunction(()=>window.__k,null,{polling:100});
  const r=await p.evaluate(({day,goal,NAME,LIMIT,line,car,SEED,CAR})=>{const k=__k,wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
    // お手本の線：0.2秒ごとの位置（挑戦状の書き方と同じ）と、そこまでの道のり、その時の速さ
    const bin=atob(line),n0=bin.length/6,dv=new DataView(new ArrayBuffer(bin.length));for(let i=0;i<bin.length;i++)dv.setUint8(i,bin.charCodeAt(i));
    const L=[];for(let i=0;i<n0;i++){const x=dv.getInt16(i*6)/20,z=dv.getInt16(i*6+2)/20,q=L[i-1],d=q?Math.hypot(x-q.x,z-q.z):0;L.push({x,z,s:q?q.s+d:0,v:d/.2})}const N=Math.ceil(n0/5);
    let sd=SEED;for(const c of day)sd=sd*31+c.charCodeAt(0)>>>0;const rnd=()=>{sd=sd+0x6D2B79F5>>>0;let t=Math.imul(sd^sd>>>15,1|sd);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
    document.getElementById('who').value=NAME;
    // 車：日ごとにちがう部品の車を、1〜3だけ削ったもの。性能の合計がいい削り方を選ぶ
    const cars=k.PARTS.cars.map(q=>{let best=null;for(const e of[0,1,2,3]){const c=k.fromPart(q);for(let i=0;i<c.F.length;i++)c.F[i]+=e;try{const d=k.decode(k.encode(c)),f=k.perf(d),s=2*f.bar[0]+f.bar[1]+f.bar[2];if(!best||s>best.s)best={s,d,name:q.name+'（削り'+e+'）'}}catch{}}return best}).filter(Boolean);
    const turn=Math.floor(Date.parse(day)/864e5)%cars.length,order=[...cars.slice(turn),...cars.slice(0,turn),{d:k.decode('NK1.'+car),name:'お手本の車'}]; // 部品の車でとどかない日は、お手本と同じ車を使う
    function run(g){k.lv=0;k.startRace();const R=k.R;let u=0,n=0;k.ctl.auto=false;
      const at=s=>{let i=Math.min(u,n0-2);while(i<n0-2&&L[i+1].s<s)i++;const a=L[i],c=L[i+1],l=Math.max(c.s-a.s,.01),f=Math.min(1.5,(s-a.s)/l),o=g.o[i/5|0];return{x:a.x+(c.x-a.x)*f+(c.z-a.z)/l*o,z:a.z+(c.z-a.z)*f-(c.x-a.x)/l*o,v:c.v}};
      while(!R.done&&n<60*70){if(n%6===0){let bd=1e9,bi=u;for(let i=u;i<Math.min(n0,u+12);i++){const e=(L[i].x-R.p.x)**2+(L[i].z-R.p.z)**2;if(e<bd){bd=e;bi=i}}u=bi;
        const s=L[u].s,q=at(s+g.a+R.v*g.b),e=wrap(Math.atan2(q.x-R.p.x,q.z-R.p.z)-R.h-wrap(R.m-R.h)*g.m),br=R.v>15&&R.v>at(s+R.v*.25).v*g.c;k.ctl.l=br||e>g.d;k.ctl.r=br||e<-g.d}k.step(1/60);n++}
      k.ctl.l=k.ctl.r=false;return R.done?R.time:999}
    // 探す間は、へこみの描き直しを省く（性能はスタート時に決まるので、走りは変わらない）
    k.me.remesh=()=>{};for(const a of k.rivals)a.car.remesh=()=>{};
    if(CAR){const one=order.filter(c=>c.name.startsWith(CAR));if(one.length)order.splice(0,order.length,...one)}
    const t0=performance.now(),rate=g=>run(g)+k.R.dents*.15;let win=null,runs=0;
    for(let c=0;c<order.length&&!(win&&Math.abs(win.t-goal)<.6);c++){k.setClay(order[c].d);let g,t=1e9,stuck=0;const end=t0+LIMIT*1000*(c+1)/order.length;
      const keep=()=>{const q=k.R.time;if(!win||Math.abs(q-goal)<Math.abs(win.t-goal))win={t:q,car:order[c].name,dents:k.R.dents,code:k.chText().split('\n').pop()}};
      const go=h=>{runs++;const u=rate(h);stuck++;if(u<t){t=u;g=h;stuck=0;if(k.R.done)keep()}};
      const first=()=>{t=1e9;for(let i=0;i<40&&t>goal&&performance.now()<end;i++)go({o:Array(N).fill(0),a:2+rnd()*8,b:.08+rnd()*.3,d:.01+rnd()*.1,c:.9+rnd()*.5,m:rnd()});stuck=0};first();
      while(performance.now()<end&&t>goal){if(stuck>150){first();continue} // 行きづまったら最初から探し直す
        const h={...g,o:[...g.o]};
        if(rnd()<.2){h.a=Math.max(2,g.a+(rnd()-.5)*3);h.b=Math.max(.05,g.b+(rnd()-.5)*.1);h.d=Math.max(.01,g.d+(rnd()-.5)*.04);h.c=Math.max(.7,g.c+(rnd()-.5)*.2);h.m=Math.max(0,Math.min(1,g.m+(rnd()-.5)*.3))}
        else{const z=rnd()*N|0,n=1+(rnd()*3|0),q=(rnd()-.5)*3;for(let i=0;i<n;i++)h.o[(z+i)%N]=Math.max(-4,Math.min(4,h.o[(z+i)%N]+q))}
        go(h)}}
    if(win)win.runs=runs;return win},{day,goal,NAME,LIMIT,line:old[2].split('.')[6],car:old[2].split('.').slice(7).join('.'),SEED:+process.env.SEED||0,CAR:process.env.CAR||''});await p.close();
  const ok=r&&r.t<timeOf(old[1])-.3&&r.t>timeOf(old[2])+1&&timeOf(r.code)===Math.round(r.t*100)/100;if(ok)REC[day]=[old[0],old[1],r.code,old[2]];else ng++;
  console.log(ok?'できた':'だめ',day,`目標${goal.toFixed(2)} → ${r?.t.toFixed(2)}秒 へこみ${r?.dents} ${r?.car} ${r?.runs}回試走`)}}
await Promise.all([1,2,3,4].map(work));await b.close();srv.close();
fs.writeFileSync('records.json','{\n'+Object.keys(REC).sort().map(d=>` "${d}": [\n`+REC[d].map(t=>'  '+JSON.stringify(t)).join(',\n')+'\n ]').join(',\n')+'\n}\n');process.exit(ng?1:0);
