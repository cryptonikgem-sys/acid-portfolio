import http from 'node:http'
import fs from 'node:fs'
const host='127.0.0.1:43127'
const types={html:'text/html',css:'text/css',js:'text/javascript',json:'application/json',woff2:'font/woff2',webp:'image/webp',png:'image/png',bin:'application/octet-stream'}
http.createServer(async(req,res)=>{
 const end=(status,msg='')=>{res.writeHead(status);res.end(msg)}
 if(req.headers.host!==host)return end(403)
 const path=req.url.split('?')[0]
 if(req.method==='POST'&&path==='/content.json'){
  if(req.headers.origin!=='http://'+host||req.headers['content-type']!=='application/json')return end(403)
  try{
   let raw=''
   req.setEncoding('utf8')
   for await(const chunk of req){raw+=chunk;if(raw.length>200000)return end(413)}
   const data=JSON.parse(raw)
   for(const lang of ['ru','en'])for(const field of ['bio','news','projects','posts'])
    if(typeof data[lang]?.[field]!=='string')return end(400)
   fs.writeFileSync('content.tmp',JSON.stringify(data,null,2))
   fs.renameSync('content.tmp','content.json')
   return end(200)
  }catch{return end(400)}
 }
 const file=path==='/'?'index.html':path==='/admin'?'admin.html':path.slice(1)
 if(!/^(index\.html|classic\.html|admin\.html|content\.json|acid-dev\/(?:[\w.-]+\.(?:js|css|webp|png|bin))|[\w.-]+\.(js|css)|glass\/[\w.-]+\.(js|css|woff2))$/.test(file))return end(404)
 res.setHeader('Content-Type',types[file.split('.').pop()]+(/\.(?:html|css|js|json)$/.test(file)?'; charset=utf-8':''))
 res.setHeader('Cache-Control','no-store')
 res.setHeader('X-Frame-Options','SAMEORIGIN')
 fs.readFile(file,(err,b)=>err?end(404):end(200,b))
}).listen(43127,'127.0.0.1',()=>console.log('http://'+host))



