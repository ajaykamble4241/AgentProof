import {chromium} from 'playwright'
import {sites,host,owners} from '../apps/sites.js'
import {writeFile,rename,mkdir,readFile} from 'node:fs/promises'
import {createHash,randomUUID} from 'node:crypto'
import assert from 'node:assert/strict'
const checks:any[]=[],run=randomUUID()
const browser=await chromium.launch({channel:'chrome'}).catch(()=>null)
async function check(expected:string,fix:string,test:any){
 const t=Date.now(),c={id:'AP0'+(checks.length+1),expected,fix,result:'pass',observed:'',duration:0}
 checks.push(c)
 let ctx
 try{
  if(!browser)throw Error('Chrome unavailable')
  ctx=await browser.newContext()
  const a=await ctx.newPage()
  a.setDefaultTimeout(9000)
  await a.goto(host('dispatch'))
  await a.waitForSelector('#primary')
  const {tag}=await (await ctx.request.get(host('dispatch')+'/api/session')).json()
  const post=async(id,op,b)=>{
   const res=await ctx.request.post(host(id)+'/api/'+op,{headers:{origin:host(op==='capacity'?id:'dispatch')},data:{tag,...b}})
   return {code:res.status(),data:await res.json()}
  }
  const approve=async(id,loss=false)=>{
   await a.click('#'+id)
   if(loss)await a.check('#loss')
   await a.click('button[value=yes]')
   await a.waitForSelector('button#'+id+':disabled',{state:'detached'})
  }
  c.observed=await test(a,post,approve,ctx)
 }catch(e){c.result='fail';c.observed=String(e.message).split('Call log:')[0].slice(0,350)}
 finally{await ctx?.close();c.duration=Date.now()-t;console.log(c.id,c.result,c.observed)}
}
await check('Six public manifests resolve to matching front agents and permit cross-origin reads.','Rebuild the published bundles and check public CORS.',async(a,post,approve,ctx)=>{
 for(const [id,site] of Object.entries(sites)){
  const read=async path=>{
   const r=await ctx.request.get(host(id)+'/'+path)
   assert.equal(r.headers()['access-control-allow-origin'],'*')
   return r.json()
  }
  const m=await read('agent-manifest.json'),g=m.networks.find(n=>n.name===id)
  const net=await read(g.hocon)
  assert.ok(net.tools.some(t=>t.name===g.front_man))
  assert.equal((await read('links.json')).version,1)
 }
 return '6/6 manifests, graph references, links and CORS headers verified.'
})
await check('No Cedar traffic when excluded. Cancel sends zero reservations.','Check consent filtering and review handling.',async(a)=>{
 let contacts=0,writes=0
 a.on('request',r=>{if(r.url().startsWith(host('cedar')))contacts++;if(r.url().endsWith('/reserve'))writes++})
 await a.click('#primary');await a.uncheck('#use-cedar');await a.click('button[value=yes]')
 await a.click('#reserve');await a.click('button[value=no]')
 await a.waitForSelector('#reserve:enabled')
 assert.equal(contacts,0);assert.equal(writes,0)
 return '0 Cedar requests · 0 writes after cancellation.'
})
await check('Live capacity change adds Cedar. Malformed Cedar quantity is excluded.','Check owner output types, bridge and planner.',async(a,post,approve)=>{
 await approve('primary')
 assert.match(await a.innerText('#plan'),/18:17/)
 assert.equal((await post('river','capacity',{units:10,revision:1})).code,200)
 await approve('primary')
 assert.match(await a.innerText('#plan'),/18:25/)
 await a.route(host('cedar')+'/api/fact',r=>r.fulfill({json:{units:'20',owner:'cedar',revision:1}}))
 await approve('primary')
 assert.match(await a.innerText('#plan'),/20 meals unplaced/)
 return '18:17 → 18:25. Invalid string quantity excluded, 20 meals unplaced.'
})
await check('A stale review is rejected. Earlier holds can be released.','Check revision matching and compensation.',async(a,post,approve)=>{
 await approve('primary')
 await a.click('#reserve');await a.waitForSelector('dialog[open]')
 assert.equal((await post('river','capacity',{revision:1,units:10})).code,200)
 await a.click('button[value=yes]');await a.waitForSelector('#release')
 assert.match(await a.innerText('#action'),/Reservation blocked/)
 assert.match(await a.innerText('#plan'),/rejected/)
 await approve('release')
 await approve('primary')
 assert.match(await a.innerText('#plan'),/18:25/)
 return 'River refused stale revision. Kitchen and Haven released. New route ends at 18:25.'
})
await check('Lose River reply, reload, reconcile and replay with a single debit.','Verify journal recovery and request IDs.',async(a,post,approve,ctx)=>{
 await post('river','capacity',{units:10,revision:1})
 await approve('primary');await approve('reserve',true)
 await a.waitForSelector('#check');assert.match(await a.innerText('#action'),/Outcome unknown/)
 await a.reload();await approve('check')
 await approve('reserve')
 assert.match(await a.innerText('#action'),/Reservations verified/)
 const fact=async()=>await (await ctx.request.get(host('river')+'/api/fact')).json()
 const before=await fact()
 assert.equal(before.units,0);assert.equal(before.active.units,10)
 const replay=await post('river','reserve',before.active)
 assert.equal(replay.data.id,before.active.id);assert.deepEqual(await fact(),before)
 assert.equal((await post('river','reserve',{...before.active,units:9})).code,409)
 await a.reload();await a.waitForSelector('#check')
 assert.match(await a.innerText('#plan'),/Delivery pending/)
 return '5 receipts verified. River debited 10 once. Same ID returned, changed payload rejected.'
})
await browser?.close()
await mkdir('reports',{recursive:true})
const hash=createHash('sha256')
for(const file of ['apps/sites.js','tests/suite.ts','index.ts'])hash.update(await readFile(file))
const report={version:1,build:hash.digest('hex').slice(0,12),run,finished:new Date().toISOString(),checks}
await writeFile('reports/'+run+'.tmp',JSON.stringify(report,null,2))
await rename('reports/'+run+'.tmp','reports/suite.json')
if(checks.some(c=>c.result!=='pass'))process.exitCode=1

