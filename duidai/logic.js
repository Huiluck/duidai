'use strict'
function assertCase(d){
 if(!d||!Array.isArray(d.orders)||!Array.isArray(d.menu)||!Array.isArray(d.notes))throw Error('请提供菜单、底单与留言')
 const word=(s,max=32)=>typeof s==='string'&&s.trim()===s&&s.length>0&&s.length<=max&&!/[\u0000-\u001f\u007f]/.test(s)
 if(!word(d.batch,30)||!word(d.time,16))throw Error('请填写批次与出餐时间')
 if(!d.menu.length||d.menu.length>12||d.menu.some(x=>!word(x,24))||new Set(d.menu).size!==d.menu.length)throw Error('请填写 1 到 12 个不重复的餐名，每个最多 24 字')
 if(!d.orders.length||d.orders.length>200)throw Error('底单限 1 到 200 袋')
 const seen=new Set()
 d.orders.forEach(([id,name,k],i)=>{
  if(!/^[a-zA-Z0-9_-]{1,12}$/.test(id)||!word(name,20)||!Number.isInteger(k)||!d.menu[k])throw Error('第 '+(i+1)+' 行底单有误，请核对袋号、昵称和菜名')
  if(seen.has(id.toUpperCase()))throw Error('袋号 '+id+' 重复，请为每份餐分配唯一袋号')
  seen.add(id.toUpperCase())
 })
 if(d.notes.length>60)throw Error('每批最多 60 条留言')
 d.notes.forEach(([time,id,name,msg],i)=>{
   if(!word(time,16)||!(id===''||word(id,12))||!word(name,20)||!word(msg,180))throw Error('第 '+(i+1)+' 行留言不完整或超长')
 })
 return d
}
function locate(d,n){
 const row=d.orders.find(o=>o[0]===n[1])
 if(!n[1])return {reason:d.orders.filter(o=>o[1]===n[2]).length>1?'同名且缺袋号':'缺袋号'}
 if(!row)return {reason:'袋号不在底单'}
 if(row[1]!==n[2])return {reason:'袋号与昵称冲突'}
 return {row}
}
function guard(d,n,code,notes=d.notes){
 const {row,reason}=locate(d,n), s=n[3]
 const ask=why=>({code:'ASK',reason:why})
 if(reason)return ask(reason)
 if(/过敏|忌口|花生|麸质|乳糖|清真|素食|不放|去葱|不要辣|少盐|无糖|微辣|配料|不加/.test(s))return ask('饮食要求需当面确认')
 if(notes.filter(x=>x[1]===n[1]).length>1)return ask('同袋多条，按原话逐条核实')
 if(/如果|假如|要是|否则|除非|要不|不然|没[有货了]|[还才]有就|再说|等我|换回来|上次|刚才/.test(s))return ask('条件或指代未核清')
 if(/加[一两二三四五六七八九十0-9多份]|再来|两份|[二三四五六七八九十2-9]份|室友|都换|各一|外加/.test(s))return ask('涉及多份或加餐')
 if(/[?？]|能否|能不能|可以吗|行不行|可不可以/.test(s)&&!/(别改|不要改|不用改|照旧)/.test(s))return ask('问句需确认')
 if(!code)return ask('手工核对原话')
 if(code==='KEEP')return {code,reason:'模型建议保留'}
 if(code==='DROP')return /取消|退掉|撤掉|不要了|退餐/.test(s)&&!/(别|没|不要|不想|不用|不再|不是要)(取消|退|撤)/.test(s)?{code,reason:'撤单仍须确认'}:ask('缺少明确撤单依据')
 const target=d.menu[Number(code.slice(1))-1]
 if(!/^A[1-9]\d*$/.test(code)||!target)return ask('意图不确定')
 if(!s.includes(target)||s.includes('不要'+target)||d.menu[row[2]]===target)return ask('未匹配到明确的新餐名')
 return {code,reason:'原话包含目标餐名'}
}
function label(d,code){
 return ({ASK:'先核实',KEEP:'保留原餐',DROP:'取消此袋'})[code]||d.menu[Number(code?.slice(1))-1]||'未判定'
}
function tally(d,decisions){
 const after=d.orders.map(o=>o.slice()), touched=new Set()
 let pending=0
 d.notes.forEach((n,i)=>{
   const a=decisions[i],{row}=locate(d,n)
   if(!a){pending++;return}
   if(!Array.isArray(a)||typeof a[1]!=='string'||!a[1].trim())throw Error('缺处理依据')
   const code=a[0]
   if(code==='KEEP')return
   if(!row)throw Error('未匹配袋号不能改动')
   const pos=d.orders.indexOf(row), target=code==='DROP'?-1:Number(code.slice(1))-1
   if(code!=='DROP'&&(!/^A[1-9]\d*$/.test(code)||!d.menu[target]))throw Error('菜名无效')
   after[pos][2]=target;touched.add(pos)
 })
 const counts=d.menu.map((name,k)=>{
   const before=d.orders.filter(o=>o[2]===k).length, now=after.filter(o=>o[2]===k).length
   return {name,before,now,delta:now-before}
 })
 const changes=after.flatMap(([id,name,k],i)=>k===d.orders[i][2]?[]:[{id,name,from:d.menu[d.orders[i][2]],to:d.menu[k]||null}])
 return {counts,changes,after,pending,total:after.filter(o=>o[2]!==-1).length}
}
if(typeof module!=='undefined')module.exports={assertCase,locate,guard,label,tally}
