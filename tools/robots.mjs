// ロボ4段階（のんびり・本気・達人・理論最速）の走りを作って records.json に入れる。
//   node tools/robots.mjs 2027-02-01..2027-02-28   （日付は1つずつでも、..で範囲でもいい）
// その日の記録がもうある日は飛ばす。作り直す時は FORCE=1。1日に使う時間は LIMIT=秒（はじめは150）
// 探し方の中身は tools/robo-core.mjs。部品を足して組み合わせが変わった日は、ここで作り直す
import {chromium} from 'playwright';import {serve} from './serve.mjs';import {build} from './build.mjs';import fs from 'fs';import {robots} from './robo-core.mjs';
const REC=JSON.parse(fs.readFileSync('records.json','utf8')),LIMIT=+process.env.LIMIT||150,NAMES=['のんびりロボ','本気ロボ','達人ロボ','最速ロボ'];
const days=process.argv.slice(2).flatMap(a=>{const m=/^(\d{4}-\d\d-\d\d)\.\.(\d{4}-\d\d-\d\d)$/.exec(a);if(!m)return[a];const o=[];for(let t=Date.parse(m[1]);t<=Date.parse(m[2]);t+=864e5)o.push(new Date(t).toISOString().slice(0,10));return o})
  .filter(d=>/^\d{4}-\d\d-\d\d$/.test(d)&&(process.env.FORCE||!(REC[d]?.length===4)));
if(!days.length){console.log('作る日がありません（日付を指定してください。例：node tools/robots.mjs 2027-02-01..2027-02-28）');process.exit(0)}
// これまでのロボの車も、車の候補に入れる
const extra=[...new Set(Object.values(REC).flat().map(t=>t.split('.').slice(7).join('.')))];
build();const srv=serve(8127),three=fs.readFileSync('node_modules/three/build/three.min.js','utf8');
const b=await chromium.launch({executablePath:process.env.CHROME||undefined,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
let ng=0;const queue=[...days];
async function work(){for(let day;day=queue.shift();){
  const p=await b.newPage({viewport:{width:200,height:360}});
  await p.route(u=>u.hostname!=='127.0.0.1',r=>r.request().url().includes('three')?r.fulfill({body:three,contentType:'text/javascript'}):r.abort());
  await p.addInitScript(()=>{window.__TEST=1;window.requestAnimationFrame=()=>1});await p.goto('http://127.0.0.1:8127/#d-'+day);await p.waitForFunction(()=>window.__k,null,{polling:100});
  const r=await p.evaluate(robots,{day,LIMIT,SEED:+process.env.SEED||0,extra,names:NAMES});await p.close();
  const t=r.times||[],ok=r.codes&&t[0]>t[1]+1&&t[1]>t[2]+.3&&t[2]>t[3]+.5;if(ok)REC[day]=r.codes;else ng++;
  console.log(ok?'できた':'だめ',day,r.err||'',t.map(x=>x.toFixed(2)).join(' / '));for(const l of r.log||[])console.log('  '+l)}}
await Promise.all([1,2,3,4].map(work));await b.close();srv.close();
fs.writeFileSync('records.json','{\n'+Object.keys(REC).sort().map(d=>` "${d}": [\n`+REC[d].map(t=>'  '+JSON.stringify(t)).join(',\n')+'\n ]').join(',\n')+'\n}\n');process.exit(ng?1:0);
