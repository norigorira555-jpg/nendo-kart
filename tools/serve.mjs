// 手元で遊ぶための小さなサーバー
import http from 'http';import fs from 'fs';import {pathToFileURL} from 'url';
export const serve=port=>http.createServer((q,r)=>{const f={'/':'index.html','/index.html':'index.html','/parts.json':'parts.json','/records.json':'records.json'}[q.url.split('?')[0]];if(!f){r.writeHead(404).end();return}r.writeHead(200,{'content-type':f.endsWith('json')?'application/json':'text/html; charset=utf-8'});r.end(fs.readFileSync('site/'+f))}).listen(port,'127.0.0.1');
if(import.meta.url===pathToFileURL(process.argv[1]).href){serve(8080);console.log('http://127.0.0.1:8080 を開いてください')}
