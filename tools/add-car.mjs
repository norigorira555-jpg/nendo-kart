// 投稿された車コードを部品にする： node tools/add-car.mjs red-bean "あずきカー" "作った人" "NK1.…" 2027-01-31
import fs from 'fs';const[,,id,name,author,code,from]=process.argv;
if(!/^[a-z0-9-]{1,40}$/.test(id||'')||!name||!author||!code){console.error('使い方: node tools/add-car.mjs 半角の名前 "車の名前" "作者" "車コード" [登場日]');process.exit(1)}
const f=`parts/cars/${id}.json`;if(fs.existsSync(f)){console.error('同じファイル名があります');process.exit(1)}
fs.writeFileSync(f,JSON.stringify({name,author,code:code.trim(),...(from?{from}:{})},null,1)+'\n');console.log(f+' を作りました。次に npm run check と npm run drive で確かめてください');
