const {test}=require('node:test')
const assert=require('node:assert/strict')
const {guard,locate,tally,assertCase}=require('./logic.js')
const d=assertCase(require('./case.json'))
const r=require('./measured.json')
test('twelve portions, no net menu change, two bag changes',()=>{
 const result=tally(d,d.demoReview)
 assert.equal(result.total,12)
 assert.deepEqual(result.counts.map(c=>[c.before,c.now,c.delta]),[[6,6,0],[3,3,0],[3,3,0]])
 assert.deepEqual(result.changes.map(c=>[c.id,c.from,c.to]),[['07',d.menu[0],d.menu[1]],['12',d.menu[1],d.menu[0]]])
})
test('unknown, conflicting, and ambiguous identities cannot act',()=>{
 for(const [id,name] of [['99','松子'],['12','松子'],['','林宁']]){
   const n=['11:20',id,name,'取消']
   assert.ok(locate(d,n).reason)
   assert.equal(guard(d,n,'DROP').code,'ASK')
   assert.throws(()=>tally({...d,notes:[n]},[['DROP','x']]))
 }
})
test('undo restores original bag, count changes, and pending lock',()=>{
 const a=structuredClone(d.demoReview)
 a[0]=null
 const t=tally(d,a)
 assert.equal(t.pending,1);assert.deepEqual(t.counts.map(c=>c.delta),[1,-1,0])
 assert.equal(t.changes[0].id,'12');assert.equal(d.orders[6][2],0)
})
test('later correction can restore a canceled bag and KEEP does not undo earlier work',()=>{
 const c={...d,notes:Array(3).fill(d.notes[0])}
 assert.equal(guard(c,c.notes[0],'A2').code,'ASK')
 assert.equal(tally(c,[['DROP','x'],['KEEP','y'],null]).total,11)
 assert.equal(tally(c,[['DROP','x'],['A2','y'],['KEEP','z']]).after[6][2],1)
})
test('reject duplicate IDs, unknown meals and unreviewed decisions',()=>{
 assert.throws(()=>assertCase({...d,orders:[d.orders[0],d.orders[0]]}))
 assert.throws(()=>assertCase({...d,orders:[['1','Someone',99]]}))
 for(const a of [['A6','x'],['ASK','x'],['A1','']])assert.throws(()=>tally(d,[a]))
})
test('callback-needed phrases never trigger a suggested swap or cancellation',()=>{
 for(const msg of ['如果还有就换番茄牛腩饭','我对花生过敏，能换番茄牛腩饭吗','来两份番茄牛腩饭','撤掉我的可以吗？']){
   const n=['12:00','07','松子',msg]
   assert.equal(guard(d,n,'A2',[n]).code,'ASK')
   assert.equal(guard(d,n,'DROP',[n]).code,'ASK')
 }
})
test('all measured records replay in the guard and use the frozen labels',()=>{
 const fixture=d.notes.map((n,i)=>[...n,d.expected[i]]).concat(require('./boundaries.json'))
 assert.equal(fixture.length,18)
 assert.deepEqual(r.records.map(a=>[...a.n,a.expected]),fixture)
 r.records.forEach(({n,result,checked},i)=>assert.deepEqual(guard(d,n,result.code,i<d.notes.length?d.notes:[n]),checked))
})
test('menu deltas sum to lost bags across all 4^4 combinations',()=>{
 for(let j=0;j<256;j++){
   const notes=d.orders.slice(0,4).map(([id,name])=>['11:30',id,name,'test'])
   const decisions=notes.map((n,i)=>[['KEEP','DROP','A1','A3'][(j>>(2*i))&3],'checked'])
   const result=tally({...d,notes},decisions)
   assert.equal(result.total,result.counts.reduce((s,c)=>s+c.now,0))
   assert.equal(d.orders.length-result.total,result.changes.filter(c=>!c.to).length)
 }
})
