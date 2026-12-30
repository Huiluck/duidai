import http from 'node:http'
import {spawn} from 'node:child_process'
import fs from 'node:fs/promises'
import path from 'node:path'
import {home,openSpark} from './spark.mjs'
import logic from './logic.js'
const page=await fs.readFile(path.resolve(home,'../成品/对袋.html'))
const ctx=await openSpark()
const port=Number(process.env.DUIDAI_PORT||17483)
const origin='http://127.0.0.1:'+port
let busy=false
const server=http.createServer(async(req,res)=>{
 const reply=(status,data,type='application/json')=>{
  res.writeHead(status,{'Content-Type':type+'; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff','X-Frame-Options':'DENY'})
  res.end(data)
 }
 if(req.headers.host!==new URL(origin).host)return reply(403,'{}')
 if(req.method==='GET'&&req.url==='/')return reply(200,page,'text/html')
 if(req.method!=='POST'||req.url!=='/read'||req.headers.origin!==origin||req.headers['content-type']!=='application/json')return reply(404,'{}')
 if(busy)return reply(409,'{}')
 busy=true
 try{
  const bufs=[];let length=0
  for await(const b of req){length+=b.length;if(length>131072)return reply(413,'{}');bufs.push(b)}
  const d=logic.assertCase(JSON.parse(Buffer.concat(bufs).toString('utf8')))
  const rows=[]
  for(const n of d.notes){
    if(res.destroyed)break
    const {row}=logic.locate(d,n)
    const result=await ctx.classify(d.menu,row?d.menu[row[2]]:null,n[3])
    rows.push({n,result,checked:logic.guard(d,n,result.code)})
  }
  reply(200,JSON.stringify(rows))
 }catch{reply(422,'{}')}finally{busy=false}
})
let done=false
async function close(){if(done)return;done=true;server.close();await ctx.stop()}
server.on('error',async err=>{console.error(err.message);await close();process.exitCode=1})
process.once('SIGINT',close);process.once('SIGTERM',close)
server.listen(port,'127.0.0.1',()=>{
 console.log(origin+'   本地识别已就绪。结束时按 Ctrl+C。')
 if(process.argv.includes('--test')){
   const child=spawn(process.execPath,[path.join(home,'browser-test.cjs'),'--live'],{stdio:'inherit',windowsHide:true})
   child.on('exit',async code=>{process.exitCode=code??1;await close()})
 }
})
