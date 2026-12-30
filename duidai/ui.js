const $=s=>document.querySelector(s)
const h=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const demo=JSON.parse($('#demo').textContent)
const local=location.protocol==='http:'&&location.hostname==='127.0.0.1'
const pop=$('#pop'),app=$('#app')
let d=demo.data,tips=demo.measure.records.slice(0,d.notes.length),decisions=structuredClone(d.demoReview),tab='all',timer,busy=false,edited=false
const icon=(id)=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="'+({
 pot:'M3 10h18l-2 10H5zM2 7h20M9 7V4h6v3M3 12H1m20 0h2',
 bag:'M4 8h16l1 13H3zM8 9V6a4 4 0 0 1 8 0v3m-8 5 3 3 5-5',
 arrow:'M3 12h17m-6-6 6 6-6 6',download:'M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4',
 print:'M6 8V3h12v5M6 17H2V8h20v9h-4M6 13h12v8H6zM18 11h1',reset:'M3 11a9 9 0 1 1 2 7M3 4v7h7',
 list:'M8 5h13M8 12h13M8 19h13M3 5h.01M3 12h.01M3 19h.01'})[id]+'"/></svg>'
function bowl(k){
 const fill=['#df8343','#cb5431','#94ad61'][k%3]
 return '<svg class="iFood" viewBox="0 0 58 46" aria-hidden="true"><g stroke="#463b2b" stroke-width="1.7" stroke-linejoin="round"><path d="M6 21Q7 10 15 11Q17 7 23 9Q30 3 39 10Q48 9 51 21Z" fill="#fff7da"/><path d="M12 20Q8 11 16 9Q25 3 25 17L34 21Z" fill="#92b265"/><g fill="'+fill+'">'+[
 '<path d="M41 14l7-7q3-4 5 0t-2 4l-7 6" fill="#fbf5de"/><path d="M47 15q-1-6-11-5t-10 9q1 6 12 4t9-8Z"/>',
 '<rect x="23" y="10" width="13" height="12" rx="3" transform="rotate(14 30 15)"/><rect x="37" y="12" width="12" height="11" rx="3" fill="#9f5737" transform="rotate(-14 42 14)"/>',
 '<rect x="22" y="11" width="13" height="12" transform="rotate(15 30 15)" fill="#ffdf97"/><path d="M37 20l1-6q-8 1-4-4q6-7 14 2q1 3-6 2l3 6Z" fill="#d3a277"/>'
 ][k%3]+'</g><path d="M4 20h50Q50 35 36 38l1 3H21l1-3Q8 34 4 20Z" fill="#f9f5dc"/><path d="M6 25h46Q50 30 46 32H12Q8 30 6 25Z" fill="'+fill+'"/></g></svg>'
}
function illustration(changes){
 const bag=(x,y,a,color,t)=>'<g transform="translate('+x+' '+y+') rotate('+a+' 48 60)"><path d="M25 37C27 -6 69 0 69 37" fill="none" stroke="#153b32" stroke-width="4.2"/><path d="M14 29h68l10 79H3Z" fill="'+color+'" stroke="#153b32" stroke-width="3"/><path d="m82 30-4 77h15z" fill="#16392d"/><path d="M15 44l60 2M11 95l58 1" stroke="#274235" stroke-width="1.5" stroke-dasharray="3 4"/><rect x="18" y="52" width="51" height="35" rx="4" fill="#fcf3d7"/><text x="44" y="79" text-anchor="middle" font-family="Consolas,monospace" font-weight="900" font-size="29" fill="#1d392f">'+h(t)+'</text></g>'
 return '<svg class="heroart" viewBox="0 0 252 133" aria-hidden="true"><ellipse cx="131" cy="116" rx="115" ry="9" fill="#d9dbcc"/>'+bag(10,5,-8,'#ef9160',(changes[0]?.id||'✓').slice(0,3))+bag(146,9,9,'#89b89c',(changes[1]?.id||'✓').slice(0,3))+
 '<g fill="none" stroke="#1d392f" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round"><path d="M95 18q29-18 62 1l-4-12m4 12-13 1M147 101q-18 13-39 1l4 10m-4-10 11-1"/><path d="m116 60 8 7 12-18" stroke-width="5" stroke="#b74221"/></g></svg>'
}
function flash(s){clearTimeout(timer);$('#flash').textContent=s;$('#flash').hidden=false;timer=setTimeout(()=>$('#flash').hidden=true,3200)}
function modal(title,content,wide=false){
 pop.className=wide?'wide':''
 pop.innerHTML='<div class="row dialogtop"><h2>'+h(title)+'</h2><button class="close" data-do="close" aria-label="关闭">×</button></div><div class="dialogbody">'+content+'</div>'
 if(!pop.open)pop.showModal()
 pop.scrollTop=0
}
function pack(c){
 const at=d.notes.findLastIndex((n,i)=>n[1]===c.id&&decisions[i]&&decisions[i][0]!=='KEEP')
 return '<div class="pack"><div class="slot"><b class="num">'+h(c.id)+'</b><span>'+h(c.name)+'</span></div><div class="pair"><div class="flex swap"><s>'+h(c.from)+'</s>'+icon('arrow')+'<b>'+h(c.to||'撤袋 · 不出餐')+'</b></div><button data-do="review" data-i="'+at+'">看原话</button></div></div>'
}
function allRows(t){
 return '<div class="listrow gray"><span>袋号</span><span>昵称</span><span>底单</span><span>确认后</span></div>'+t.after.map(([id,name,k],i)=>'<div class="listrow"><b class="num">'+h(id)+'</b><span>'+h(name)+'</span><span>'+h(d.menu[d.orders[i][2]])+'</span><strong class="'+(k!==d.orders[i][2]?'warn':'')+'">'+h(d.menu[k]||'撤袋')+'</strong></div>').join('')
}
function render(){
 const t=tally(d,decisions), demoing=d===demo.data, pending=t.pending, eq=t.counts.every(c=>!c.delta), n=t.changes.length
 const title=pending?'还有 <em>'+pending+' 条留言</em>没核完':!n?'核对完成，原单照做':eq?'各菜份数没变，<em>'+n+' 袋要换餐</em>':'后厨有调整，<em>'+n+' 袋有变动</em>'
 const subtitle=pending?'下方暂计已确认的改动。核完所有留言后再交给后厨和打包员。':eq&&n?'后厨按原数备餐。打包员只需核对标出的袋号和新餐品。':'按确认后的数量备餐，按袋号逐份核对，可打印完整交接单。'
 const tasks=tips.filter(r=>r.checked.code==='ASK').length
 const text=d.notes.map(([time,id,name,msg],i)=>{
   const a=decisions[i],g=tips[i].checked,hold=g.code==='ASK'
   if(tab==='todo'&&a||tab==='flag'&&!hold)return ''
   return '<div class="logline"><span class="num">'+h(time)+'</span><strong><span class="chip">'+h(id||'??')+'</span>'+h(name)+'</strong><span>'+h(msg)+'</span><span><span class="tag '+(hold?'stop':'')+'">'+h(hold?g.reason:label(d,g.code))+'</span></span><span class="'+(a?'':'warn')+'">'+(a?'✓ '+h(a[0]==='KEEP'?'维持现状':label(d,a[0])):'待确认')+'</span><button class="link" data-do="review" data-i="'+i+'">'+(a?'查看':'核对')+'</button></div>'
 }).join('')
 const rows=t.counts.map((c,k)=>'<div class="kt"><strong class="left name">'+bowl(k)+h(c.name)+'</strong><b class="gray">'+c.before+'</b><span class="'+(c.delta?'delta':'gray')+'">'+(c.delta>0?'+':'')+(c.delta||'—')+'</span><b class="final">'+c.now+'</b></div>').join('')
 const state=(pending?'暂计':'共')
 app.innerHTML='<section class="banner"><div><div class="legend"><i class="dot"></i>'+h(d.batch)+'<span>·</span>'+h(d.time)+' 出餐<span class="badge">'+(demoing?'模拟订单':'本次导入')+'</span></div><h1>'+title+'</h1><p class="sub">'+subtitle+'</p></div>'+illustration(t.changes)+'</section>'+
 '<div class="grid"><section class="panel"><div class="row"><div class="flex title"><span class="square">'+icon('pot')+'</span><h2>后厨备餐</h2></div><span class="sub">'+state+' <strong class="counter">'+t.total+'</strong> 份</span></div><div class="kt head"><span>餐品</span><span>原单</span><span>增减</span><span>'+(pending?'暂计':'备餐')+'</span></div>'+rows+'</section>'+
 '<section class="panel"><div class="row"><div class="flex title"><span class="square warm">'+icon('bag')+'</span><h2>打包改动</h2></div><button class="link" data-do="bags">全单 '+d.orders.length+' 袋 ↗</button></div><div class="packList">'+(t.changes.map(pack).join('')||'<div class="blank">暂时没有改动的袋子</div>')+'</div></section></div>'+
 '<div class="row bottom"><span class="sub '+(pending?'warn':'')+'">'+(pending?'核对进度 '+(d.notes.length-pending)+' / '+d.notes.length+'　·　交接暂锁':demoing&&!edited?'演示已模拟店员确认，可点「重新核对」从头试一次。':'✓ 留言已全部核对，交接前请再抽查一次。')+'</span><div class="flex"><button class="outline" data-do="csv" '+(pending?'disabled':'')+'>'+icon('download')+'导出明细</button><button class="solid" data-do="print" '+(pending?'disabled':'')+'>'+icon('print')+'打印交接单</button></div></div>'+
 '<section class="log"><div class="tabbar"><div class="flex tabs">'+[['all','全部留言',d.notes.length],['todo','待确认',pending],['flag','需核实',tasks]].map(([key,txt,c])=>'<button class="'+(tab===key?'active':'')+'" data-do="tab" data-key="'+key+'">'+txt+' '+c+'</button>').join('')+'</div><button class="link" data-do="reset">'+icon('reset')+'重新核对</button></div><div class="logline lh"><span>时间</span><span>袋号 / 昵称</span><span>留言原话</span><span>建议或需核实原因</span><span>店员处理</span><span></span></div>'+(text||'<div class="blank">这里没有留言</div>')+'</section>'
 $('#privacy').textContent=(local?'本机推理服务 · 新单可用 Spark':'单文件离线版 · 新单手工核对')+'　/　只在当前页面保留输入，刷新即清空'
 $('#printOnly').innerHTML=pending?'':'<h1>'+h(d.batch)+' · '+h(d.time)+' 出餐'+(demoing?'（演示）':'')+'</h1><h2>后厨备餐　'+t.total+' 份</h2><p>'+t.counts.map(c=>h(c.name)+' × '+c.now+'（'+(c.delta>0?'+':'')+c.delta+'）').join('　')+'</p><h2>打包改动　'+n+' 袋</h2><div id="wing">'+t.changes.map(pack).join('')+'</div><h2>逐袋核对</h2>'+allRows(t)+'<br>后厨签收 __________　　 打包复核 __________'
}
function review(i){
 const n=d.notes[i], rec=tips[i], chk=rec.checked, a=decisions[i], {row,reason}=locate(d,n)
 const choices=['KEEP',...d.menu.map((_,k)=>'A'+(k+1)),'DROP']
 const last=d.notes.findIndex((x,j)=>row&&j>i&&x[1]===row[0]&&decisions[j]&&decisions[j][0]!=='KEEP')
 const seen=tally(d,decisions.map((x,j)=>j<i?x:null)).after.find(o=>o[0]===n[1])
 const mark=chk.code==='ASK', code=a?.[0]||(!mark?chk.code:'')
 const matched=d.orders.filter(o=>o[1]===n[2]).map(o=>h(o[0])+' 号 '+h(d.menu[o[2]])).join('、')
 const original=row?'底单为 '+h(d.menu[row[2]])+'，此前的处理结果为 '+h(d.menu[seen[2]]||'已撤袋'):(matched?'昵称对应 '+matched+'。':'')+'无法确定是哪袋，这条留言没有改动底单。'
 const desc=rec.result?'Spark '+h(rec.result.raw||'无有效输出')+' · '+rec.result.ms+' ms　'+h(rec.result.raw?label(d,rec.result.code):'已转人工'):'当前采用手工核对'
 modal('第 '+(i+1)+' 条留言 · '+h(n[0]),'<div class="legend">'+h(n[1]||'未报袋号')+'　'+h(n[2])+'</div><div class="note"><blockquote>'+h(n[3])+'</blockquote><p class="sub">'+original+'</p></div>'+
 '<div class="details">'+desc+'</div><span class="pill '+(mark?'stop':'')+'">'+h(mark?chk.reason:label(d,chk.code))+'</span>'+(reason?'<p class="sub" style="margin-top:8px">同名或未匹配的留言只能登记为不执行。如要更正，点「修正输入」重新核对。</p>':'')+
 (last>=0?'<p class="warn">第 '+(last+1)+' 条还有同袋改动，最终以靠后的明确操作为准。</p>':'')+
 '<label for="decision">店员核对结果</label><select id="decision"><option value="">请先核对，再选择</option>'+choices.filter(c=>row||c==='KEEP').map(c=>'<option value="'+c+'" '+(code===c?'selected':'')+'>'+h(c==='KEEP'?'不执行这条变更，保持当前状态':c==='DROP'?'撤袋，不再出餐':'最终餐品 · '+label(d,c))+'</option>').join('')+'</select>'+
 '<label for="why">确认依据'+(mark?'（必填）':'')+'</label><input id="why" maxlength="120" placeholder="例如，已向下单人确认袋号和餐名" value="'+h(a?.[1]||'')+'"><p class="warn" id="problem" role="alert"></p><div class="btns">'+(reason?'<button class="link" data-do="edit">修正输入</button>':'')+(a?'<button data-do="undo" data-i="'+i+'" class="outline">撤销确认</button>':'')+'<button class="solid" id="apply">确认并更新</button></div>')
 $('#decision').onchange=()=>{$('#why').value=''}
 $('#apply').onclick=()=>{
  const pick=$('#decision').value,why=$('#why').value.trim()
  if(!pick||((mark||pick!==chk.code||pick==='DROP')&&!why)){$('#problem').textContent='请选处理结果。需核实、撤单或改判时，请填写依据。';return}
  decisions[i]=[pick,why||'已核对原话'];edited=true;pop.close();render()
  flash(decisions.includes(null)?'已更新，可继续核对':'已全部核对，可以交接')
 }
}
function trace(){
 const {score,measure:m}=demo
 const e=m.records.map((r,i)=>'<div class="listrow ev"><span class="num">'+(i+1)+'</span><span>'+h([r.n[1]||'缺号',r.n[2],r.n[3]].join(' · '))+'</span><pre class="'+(r.expected===r.result.code?'':'warn')+'">'+h(r.result.raw||'空输出')+'</pre><span>'+h(r.checked.code)+'<br><span class="small gray">'+h(r.checked.reason)+'</span></span><b>'+h(r.expected)+'</b><span>'+r.result.ms+'</span></div>').join('')
 modal('模拟数据 · 本机实测记录','<p>先写下预期，再用同一批留言比较两种处理方式。前 6 条属于演示订单，其余各自独立。下表是保存的实测，和当前导入的订单无关。</p><div class="choice" style="margin:15px 0"><span class="pill">单看模型 <em>'+score.model+'/'+score.n+'</em></span><span class="pill">加规则后 <em>'+score.guarded+'/'+score.n+'</em></span><span class="pill">'+(score.ms/1000).toFixed(2)+' 秒 · 仅推理</span></div>'+
 '<div class="note">第 5 条缺袋号，同名的林宁有两位。即使模型说撤餐，也不能猜是谁。第 13 条模型选回了原餐，规则只能转交店员，没有给出正确的新餐。</div><p class="sub">A1 鸡腿　A2 牛腩　A3 豆腐　KEEP 不变　DROP 撤单　ASK 询问。红色表示模型未给出预期代码。样本为自拟，不能代表真实店铺准确率。</p><div class="details"><details><summary>版本和参数 · SparkACEHarness</summary><pre>'+h(JSON.stringify(m.meta,null,2))+'</pre>冷启动及文件校验 '+m.loadMs+' ms</details></div><div class="listrow ev head gray"><span>序</span><span>输入</span><span>模型原始回答</span><span>核对后</span><span>预期</span><span>毫秒</span></div>'+e,true)
}
function importer(edit){
 const src=edit?d:demo.data
 modal(edit?'修正本批输入':'导入新单','<p class="sub">一袋一份，袋号唯一，餐名要一致。可粘贴表格列，或用竖线分隔。按留言先后顺序处理。提交后会重置本批确认。</p><div class="labels"><div><label for="batch">批次</label><input id="batch" maxlength="30" value="'+h(src.batch)+'"></div><div><label for="time">出餐时间</label><input id="time" maxlength="16" value="'+h(src.time)+'"></div></div>'+
 '<label for="menu">菜单 · 用逗号隔开</label><input id="menu" value="'+h(src.menu.join('，'))+'"><label for="orders">底单 · 袋号 | 昵称 | 餐名</label><textarea id="orders" rows="4">'+h(src.orders.map(([id,name,k])=>[id,name,src.menu[k]].join(' | ')).join('\n'))+'</textarea>'+
 '<label for="notes">留言 · 时间 | 袋号（可空） | 昵称 | 原话</label><textarea id="notes" rows="4">'+h(src.notes.map(r=>r.join(' | ')).join('\n'))+'</textarea><p class="details">'+(local?'可调用本机 Spark 逐条识别，仍需店员确认。':'此文件无需联网。自填留言由店员核对，只有内置案例带模型记录。')+' 如有多人改同一袋，以最后一次明确操作为准。</p><p class="warn" id="problem" role="alert"></p><div class="btns"><button id="clear" class="link">清空示例</button><button id="manual" class="'+(local?'outline':'solid')+'">手工核对</button>'+(local?'<button id="infer" class="solid">用本机 Spark 识别</button>':'')+'</div>')
 $('#clear').textContent=edit?'清空输入':'清空示例'
 $('#clear').onclick=()=>{for(const s of ['#batch','#menu','#time','#orders','#notes'])$(s).value='';$('#batch').focus()}
 const split=(key,len)=>$(key).value.split(/\r?\n/).filter(s=>s.trim()).map((s,i)=>{
  const a=s.split(/\t|[|｜]/).map(x=>x.trim())
  if(a.length!==len)throw Error((key==='#orders'?'底单':'留言')+'第 '+(i+1)+' 行需 '+len+' 列')
  return a
 })
 async function make(ai){
  if(busy)return
  try{
   const menu=$('#menu').value.split(/[,，]/).map(x=>x.trim())
   const c=assertCase({batch:$('#batch').value.trim(),time:$('#time').value.trim(),menu,orders:split('#orders',3).map(([id,name,item])=>[id,name,menu.indexOf(item)]),notes:split('#notes',4)})
   let rows=c.notes.map(n=>({n,checked:guard(c,n,null)}))
   if(ai){
     busy=true
     pop.querySelectorAll('button,input,textarea').forEach(v=>v.disabled=true)
     $('#problem').textContent='正在本机逐条核对 '+c.notes.length+' 条留言…'
     const res=await fetch('/read',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(c)})
     if(!res.ok)throw Error('推理服务忙或输入未通过，请重试或手工核对')
     rows=await res.json()
     if(rows.length!==c.notes.length)throw Error('返回内容不完整，请重试')
   }
   d=c;decisions=Array(c.notes.length).fill(null);tips=rows;tab='all';edited=true
   pop.close();render();window.scrollTo(0,0);flash('已载入 '+c.orders.length+' 袋 · '+c.notes.length+' 条留言')
  }catch(e){$('#problem').textContent=e.message}
  finally{busy=false;pop.querySelectorAll('button,input,textarea').forEach(v=>v.disabled=false)}
 }
 $('#manual').onclick=()=>make(false)
 if(local)$('#infer').onclick=()=>make(true)
}
function csv(){
 const t=tally(d,decisions);if(t.pending)return
 const cells=[['批次','出餐时间','袋号','昵称','底单餐品','最终餐品','打包','处理记录']]
 t.after.forEach(([id,name,k],i)=>{
  const history=d.notes.flatMap((n,j)=>n[1]===id&&n[2]===name?[n[0]+' '+n[3]+' → '+(decisions[j][0]==='KEEP'?'保持当前状态':label(d,decisions[j][0]))+' / '+decisions[j][1]]:[])
  cells.push([d.batch,d.time,id,name,d.menu[d.orders[i][2]],k<0?'':d.menu[k],k<0?'撤袋':k===d.orders[i][2]?'照旧':'换餐',history.join('；')])
 })
 d.notes.forEach((n,j)=>{if(!locate(d,n).row)cells.push([d.batch,d.time,n[1],n[2],'','','未匹配 · 未执行',n[0]+' '+n[3]+' / '+decisions[j][1]])})
 const quote=(s,i)=>'"'+((/^[\s]*[=+@-]/.test(s)||i===2&&/^0\d/.test(s)?"'":'')+s).replaceAll('"','""')+'"'
 const blob=new Blob(['\uFEFF'+cells.map(r=>r.map(quote).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'})
 const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='对袋-'+d.batch.replace(/[\\/:*?"<>|]/g,'-')+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)
}
document.addEventListener('click',e=>{
 const b=e.target.closest('button[data-do]');if(!b||busy)return
 const key=b.dataset.key,i=Number(b.dataset.i)
 switch(b.dataset.do){
  case 'tab':tab=key;render();break
  case 'review':review(i);break
  case 'close':pop.close();break
  case 'undo':decisions[i]=null;edited=true;pop.close();render();flash('已撤销，交接暂锁');break
  case 'bags':modal('逐袋核对 · '+(tally(d,decisions).pending?'暂计':'已完成'),allRows(tally(d,decisions)));break
  case 'trace':trace();break
  case 'csv':csv();break
  case 'print':if(!tally(d,decisions).pending)window.print();break
  case 'import':importer(false);break
  case 'edit':importer(true);break
  case 'reset':
    if(decisions.some(Boolean)&&!confirm('清空本批的确认结果？底单和留言将保留。'))break
    decisions=Array(d.notes.length).fill(null);tab='todo';edited=true;render();document.querySelector('.log').scrollIntoView({block:'start'});break
  case 'sample':
    if(edited&&!confirm('本次输入将被演示订单替换。继续吗？'))break
    d=demo.data;tips=demo.measure.records.slice(0,d.notes.length);decisions=structuredClone(d.demoReview);tab='all';edited=false;render();window.scrollTo(0,0);break
  case 'help':
    modal('一次交接怎么做','<p><b>1　先留一张底单。</b> 一份餐一个袋号。只用取餐昵称，勿粘贴手机号、地址或群聊全文。支持改餐、撤袋和保留原状。新增订单请另开批次或更新底单。</p><div class="note"><b>2　逐条确认留言。</b> 看原话和模型建议，按实际回访结果选最终操作。缺号、姓名冲突不能直接改餐。点「修正输入」补齐信息后重新核对。过敏、配料和特殊要求一律线下再确认，本工具不作食安判断。</div><p><b>3　分别交接。</b> 后厨看每种菜的总量。打包员按袋号检查替换与撤单。未处理完的批次不能导出或打印。刷新会清空本次工作，导出的文件由你保管。</p><p class="details">可点「重新核对」亲手处理模拟留言。实际订单没有演示默认答案。时间仅展示，请按发生顺序录入。</p>');break
 }
})
pop.oncancel=e=>{if(busy)e.preventDefault()}
render()
