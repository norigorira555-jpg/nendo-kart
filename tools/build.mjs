// parts/ の部品を1つの parts.json にまとめ、site/ に公開用ファイルを作る
import fs from 'fs';
export const KINDS=['courses','weather','rules','cars'];
export function load(){const o={};for(const k of KINDS)o[k]=fs.readdirSync(`parts/${k}`).filter(f=>f.endsWith('.json')).sort().map(f=>({id:f.slice(0,-5),...JSON.parse(fs.readFileSync(`parts/${k}/${f}`,'utf8'))}));return o}
export function build(){fs.mkdirSync('site',{recursive:true});fs.writeFileSync('site/parts.json',JSON.stringify(load()));
  // 公開先のURLがわかる時だけ、SNSのリンクカード用の情報を入れる
  const u=(process.env.SITE_URL||'').replace(/\/$/,''),og=/^https:\/\/[\w./-]+$/.test(u)?[['og:title','ねんどカート'],['og:description','粘土で作った車がそのまま走る。ぶつかると本当にへこむ。コースとルールは毎日変わる。'],['og:type','website'],['og:url',u+'/'],['og:image',u+'/cover.jpg']].map(([k,v])=>`<meta property="${k}" content="${v}">`).join('\n')+'\n<meta name="twitter:card" content="summary_large_image">':'';
  fs.writeFileSync('site/index.html',fs.readFileSync('index.html','utf8').replace('<!--og-->',og));fs.copyFileSync('docs/cover.jpg','site/cover.jpg');fs.copyFileSync('records.json','site/records.json')}
if(import.meta.url===`file://${process.argv[1]}`){build();console.log('site/ を作りました')}
