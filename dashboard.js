export function dashboard(current,api){
 const $=id=>document.getElementById(id)
 const esc=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
 const names=['Published networks','Consent boundaries','Partner compatibility','Stale capacity','Lost reply & replay']
 let report=null,timer
 const intro=document.getElementById("intro").textContent
 const panel=$('dashboard')
 panel.innerHTML='<div class="grid"><article><small>AgentProof / Browser checks</small><h2 id="score">Waiting for report</h2><p id="date"></p><div class="buttons"><button id="run" class="act">Run all checks</button><button class="act alt" id="export">Export JSON</button></div><div class="tests" id="checks"></div></article><aside><small>Current rescue</small><h2 id="phase"></h2><div id="operations"></div><details><summary>Observed events</summary><pre id="events"></pre></details><hr><p>Tests use separate, temporary browser sessions and real local partner APIs. These checks do not certify the official specification or live inference.</p></aside></div>'
 async function refresh(){
  clearTimeout(timer)
  const data=await (await fetch('/api/suite',{cache:'no-store'})).json()
  report=data.report
  $('run').disabled=data.running||data.readonly; if(data.readonly)$("run").textContent="Saved local test report"
  $('score').textContent=data.running?'Running isolated checks…':report?report.checks.filter(c=>c.result==='pass').length+' of 5 checks passed':'No tests run'
  $('date').textContent=report?'Last completed · '+new Date(report.finished).toLocaleString()+' · '+report.build:'Results will appear after the first run.'
  $('checks').innerHTML=names.map((name,i)=>{
   const c=report?.checks[i],status=c?.result||'Not run'
   return '<details><summary><span class="badge '+(c?status==='pass'?'good':'bad':'')+'">'+esc(status)+'</span>AP0'+(i+1)+' · '+name+'</summary>'+(c?'<p>'+c.duration+' ms</p><b>Expected</b><p>'+esc(c.expected)+'</p><b>Observed</b><pre>'+esc(c.observed)+'</pre>'+(status==='pass'?'':'<p>'+esc(c.fix)+'</p>'):'No evidence yet.')+'</details>'
  }).join('')
  const s=current()
  $('phase').textContent=s.phase
  $('operations').innerHTML=(s.requests||[]).map(r=>'<details><summary>'+esc(r.owner)+' · '+esc(s.receipts[r.owner]||'Not sent')+'</summary><code>'+esc(r.id)+'</code><p>'+r.units+' meals · r'+r.revision+'</p></details>').join('')||'No requests yet.'
  $('events').textContent=s.events.map(e=>e.at+' '+e.text).join('\n')
  if(data.running&&!panel.hidden)timer=setTimeout(()=>refresh().catch(showError),1000)
 }
 function showError(e){$('score').textContent=e.message;$('run').disabled=false}
 $('proof').onclick=()=>{
  panel.hidden=!panel.hidden;document.getElementById("intro").textContent=panel.hidden?intro:'Inspect test evidence and the current rescue ledger.';$('desk').hidden=$('agent').hidden=!panel.hidden
  $('proof').textContent=panel.hidden?'AgentProof':'Back to dispatch'
  $('title').textContent=panel.hidden?'Orchard Kitchen · K80':'AgentProof'
  if(!panel.hidden)refresh().catch(showError)
 }
 $('run').onclick=async()=>{
  $('run').disabled=true
  try{await api('dispatch','suite');await refresh()}catch(e){showError(e)}
 }
 $('export').onclick=()=>{
  const a=document.createElement('a'),s=current()
  a.download='agentproof.json'
  a.href=URL.createObjectURL(new Blob([JSON.stringify({suite:report,rescue:{phase:s.phase,requests:s.requests,receipts:s.receipts,events:s.events}},null,2)],{type:'application/json'}))
  a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)
 }
}



