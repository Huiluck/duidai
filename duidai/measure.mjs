import {home,meta,openSpark,loadJSON} from './spark.mjs'
import logic from './logic.js'
import fs from 'node:fs/promises'
import path from 'node:path'
const data=logic.assertCase(await loadJSON(path.join(home,'case.json')))
const challenges=await loadJSON(path.join(home,'boundaries.json'))
const records=[...data.notes.map((r,i)=>[...r,data.expected[i]]),...challenges]
let ctx
try{
 const start=performance.now()
 ctx=await openSpark()
 const out={meta,loadMs:Math.round(performance.now()-start),timeUTC:new Date().toISOString(),records:[]}
 console.log('loaded',meta.adapter,out.loadMs)
 for(const [i,r] of records.entries()){
   const n=r.slice(0,4), {row}=logic.locate(data,n)
   const result=await ctx.classify(data.menu,row?data.menu[row[2]]:null,n[3])
   const checked=logic.guard(data,n,result.code,i<data.notes.length?data.notes:[n])
   console.log(i+1,result.ms, result.raw, checked.code,r[4],checked.reason)
   out.records.push({n,expected:r[4],result,checked})
   await fs.writeFile(path.join(home,'measured.json'),JSON.stringify(out,null,2))
 }
}finally{await ctx?.stop()}
