// 部品の決まりを確かめる（値の範囲、コースの形、文字の長さ）
import {CatmullRomCurve3,Vector3} from 'three';
import {load} from './build.mjs';
const P=load(),bad=[];
const RANGE={weather:{sun:[.3,1.2],hemi:[.35,1],grip:[.6,1.1]},rules:{grip:[.35,1.2],jump:[0,14],gravity:[8,30],rivalScale:[.5,1.7],rivalSpeed:[.8,1.1],speed:[.8,1.25],dent:[.5,2.5],bounce:[.8,2],pads:[1,10],cones:[1,60]}};
const TXT=['name','author','text','from','id'],COL=/^#[0-9A-Fa-f]{6}$/,NAMES=['gray','white','yellow','orange','red','pink','blue','green','black'];
const num=(v,a,b)=>typeof v==='number'&&v>=a&&v<=b,vec=(v,n,a,b)=>Array.isArray(v)&&v.length===n&&v.every(x=>num(x,a,b));
for(const k in P){const seen=new Set();if(P[k].length<3)bad.push(`${k}: 3つ以上必要です`);for(const p of P[k]){const no=m=>bad.push(`parts/${k}/${p.id}.json: ${m}`),only=l=>Object.keys(p).filter(x=>!TXT.includes(x)&&!l.includes(x)).forEach(x=>no(`知らない項目「${x}」`));
  if(!/^[a-z0-9-]{1,40}$/.test(p.id))no('ファイル名は半角小文字・数字・ハイフンだけです');
  for(const[f,n]of[['name',14],['author',24],...(k==='rules'?[['text',24]]:[])])if(typeof p[f]!=='string'||!p[f].trim()||[...p[f]].length>n||/[<>\n]|https?:/i.test(p[f]))no(`${f} は1〜${n}文字で、URLや記号< >は使えません`);
  if(seen.has(p.name))no('同じ名前の部品があります');seen.add(p.name);
  if(p.from!==undefined&&!(/^\d{4}-\d\d-\d\d$/.test(p.from)&&!isNaN(Date.parse(p.from))))no('from は 2027-01-31 の形で書きます');
  if(RANGE[k]){for(const f in RANGE[k])if(p[f]!==undefined&&!num(p[f],...RANGE[k][f]))no(`${f} は ${RANGE[k][f].join('〜')} の数字です`)}
  if(k==='rules')only(Object.keys(RANGE.rules));
  if(k==='weather'){only(['sky','ground','light','fog','drop',...Object.keys(RANGE.weather)]);for(const f of['sky','ground','light'])if(p[f]!==undefined&&!COL.test(p[f]))no(`${f} は #RRGGBB の形です`);if(p.fog&&!(vec(p.fog,2,10,400)&&p.fog[1]-p.fog[0]>=50&&p.fog[1]>=80))no('fog は [近い, 遠い]。遠いは80以上、差は50以上');if(p.drop&&!(COL.test(p.drop.color)&&num(p.drop.size,.1,.9)&&num(p.drop.speed,2,60)))no('drop の値が範囲外です')}
  if(k==='courses'){only(['points']);if(!Array.isArray(p.points)||p.points.length<8||p.points.length>30||!p.points.every(q=>vec(q,2,-115,95))){no('points は [横, 縦] を8〜30個');continue}
    const M=700,c=new CatmullRomCurve3(p.points.map(q=>new Vector3(q[0],0,q[1])),true,'centripetal'),L=c.getLength(),T=c.getSpacedPoints(M).slice(0,M),D=L/M,t=T.map((q,i)=>T[(i+1)%M].clone().sub(T[(i+M-1)%M]).normalize());let rad=1e9,sep=1e9;
    if(!num(L,420,900))no(`1周の長さが ${L|0}。420〜900にします`);
    for(let i=0;i<M;i++){const a=t[(i+M-6)%M],b=t[(i+6)%M],k=Math.abs(Math.asin(Math.max(-1,Math.min(1,a.x*b.z-a.z*b.x))))/(12*D);rad=Math.min(rad,1/(k||1e-9));for(let j=i+1;j<M;j++){const g=Math.min(j-i,M-j+i)*D;if(g>60)sep=Math.min(sep,T[i].distanceTo(T[j]))}if(T[i].x<-124||T[i].x>104||T[i].z<-68||T[i].z>92){no('台からはみ出しています（横 -124〜104、縦 -68〜92）');break}}
    if(rad<8)no(`曲がりが急すぎます（半径 ${rad.toFixed(1)}、8以上）`);if(sep<27)no(`道どうしが近すぎます（${sep.toFixed(1)}、27以上）`)}
  if(k==='cars'){only(['parts','eyes','code']);if(p.code!==undefined){if(!/^NK1\.[A-Za-z0-9+/=]{4,60000}\.[\d_-]{0,900}$/.test(p.code))no('車コードの形が違います')}else if(!Array.isArray(p.parts)||!p.parts.length||p.parts.length>40)no('parts は1〜40個');else for(const q of p.parts)if(!['box','egg'].includes(q.shape)||!vec(q.at,3,0,84)||!vec(q.size,3,1,42)||!NAMES.includes(q.color)||(q.round!==undefined&&!num(q.round,.2,10))||(q.blend!==undefined&&!num(q.blend,.2,8)))no('parts の値が範囲外です');if(p.eyes&&!(Array.isArray(p.eyes)&&p.eyes.length<=40&&p.eyes.every(e=>vec(e,4,.5,84)&&e[3]<=8)))no('eyes は [横,高さ,前後,大きさ] です')}
}}
if(bad.length){console.error(bad.join('\n'));process.exit(1)}console.log('部品の検査：合格',Object.entries(P).map(([k,v])=>k+' '+v.length).join(' / '));
