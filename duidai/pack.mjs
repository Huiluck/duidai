import fs from 'node:fs/promises'
import path from 'node:path'
import {createHash} from 'node:crypto'
import {pathToFileURL} from 'node:url'
import {home,rt,harness,loadJSON} from './spark.mjs'
import logic from './logic.js'
const {StructuredSkillExecutor}=await import(pathToFileURL(path.join(harness,'packages/core/src/skills/structured-executor.js')))
const {childEnvironment}=await import(pathToFileURL(path.join(harness,'packages/core/src/harness/process.js')))
const read=filename=>fs.readFile(path.join(home,filename),'utf8')
const data=logic.assertCase(JSON.parse(await read('case.json')))
const measure=JSON.parse(await read('measured.json'))
const boundaries=JSON.parse(await read('boundaries.json'))
const ledger=logic.tally(data,data.demoReview)
for(const [i,r] of measure.records.entries()){
 const check=logic.guard(data,r.n,r.result.code,i<data.notes.length?data.notes:[r.n])
 if(JSON.stringify(check)!==JSON.stringify(r.checked))throw Error('分流规则有改动，请重新测量')
}
const logicSource=await read('logic.js'),uiSource=await read('ui.js')
const template=(await read('desk.html')).replace('/*@@LOGIC@@*/',()=>logicSource).replace('/*@@UI@@*/',()=>uiSource)
const dir=await fs.mkdtemp(path.join(rt,'bundle-'))
const json=v=>JSON.stringify(v,null,2)+'\n'
await fs.writeFile(path.join(dir,'run.json'),json({data,measure,boundaries,ledger}))
await fs.writeFile(path.join(dir,'desk.html'),template)
const exec=new StructuredSkillExecutor({directory:path.join(harness,'resources/python')})
const params={batch:'run.json',template:'desk.html',html:'对袋.html',evidence:'核单结果.json'}
const trace=[]
const execute=parameters=>exec.execute({skill:{id:'duidai',executor:'operations.json'},baseDirectory:home,operation:'bundle',parameters,directory:dir,
 python:path.join(rt,'py',process.platform==='win32'?'Scripts/python.exe':'bin/python'),environment:childEnvironment(),signal:AbortSignal.timeout(30000),
 authorize:async({tool,targets})=>{
  const valid=(tool==='read'?[params.batch,params.template]:[params.html,params.evidence]).map(n=>path.resolve(dir,n))
  if(!targets.every(t=>valid.includes(path.resolve(t))))throw Error('禁止越界读写')
  trace.push({tool,targets:targets.map(t=>path.basename(t))})
 }})
let denied=false
try{await execute({...params,html:'different.html'})}catch(err){if(!/INVALID_ARGUMENTS|was expected/.test(err.message))throw err;denied=true}
if(!denied)throw Error('输出验证未生效')
const {receipt,result}=await execute(params)
const output=path.resolve(home,'../成品')
await fs.mkdir(output,{recursive:true})
for(const f of receipt.outputs){
 const bytes=await fs.readFile(f.path)
 if(createHash('sha256').update(bytes).digest('hex')!==f.sha256)throw Error('输出与回执不一致')
 await fs.writeFile(path.join(output,path.basename(f.path)),bytes)
}
for(const f of [...receipt.inputs,...receipt.outputs,...receipt.executor])f.path=path.basename(f.path)
await fs.writeFile(path.join(output,'运行回执.json'),json({removedAbsolutePaths:true,schemaRejectedWrongOutput:denied,trace,receipt}))
console.log(json(result.score),json(result.packing),trace)
