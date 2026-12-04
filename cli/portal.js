// Local portal: a small web page on http://127.0.0.1:<port> to add links,
// build packs, download documents and track status. Listens on localhost only.
"use strict";
const http = require("http");
const fs = require("fs");
const path = require("path");
const lib = require("./lib");

const PAGE = `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Send me a job — portal</title>
<style>
:root{--bg:#f7f4ee;--card:#fffdf9;--ink:#1f1d1a;--muted:#6d675e;--line:#e6dfd3;--accent:#1d4d4f;--err:#b3261e}
@media (prefers-color-scheme:dark){:root{--bg:#151413;--card:#1e1c1a;--ink:#f1ede6;--muted:#a49d92;--line:#34302b;--accent:#5fa3a5;--err:#f2b8b5}}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--ink);font:15px/1.5 system-ui,sans-serif}
[hidden]{display:none!important}.cols{display:grid;grid-template-columns:1fr 1fr;gap:20px;align-items:start}@media(max-width:700px){.cols{grid-template-columns:1fr}}
.wrap{max-width:860px;margin:0 auto;padding:36px 16px 80px}h1{margin:0 0 4px;font-size:28px}.muted{color:var(--muted)}
.card{background:var(--card);border:1px solid var(--line);border-radius:12px;padding:16px;margin:16px 0}
form{display:grid;grid-template-columns:1fr 140px auto;gap:8px}@media(max-width:600px){form{grid-template-columns:1fr}}
input,select{font:inherit;padding:9px 10px;border:1px solid var(--line);border-radius:8px;background:var(--bg);color:var(--ink)}
button{font:inherit;font-weight:600;border:0;border-radius:8px;padding:8px 14px;background:var(--accent);color:#fff;cursor:pointer}
button.ghost{background:transparent;color:var(--accent);border:1px solid var(--line)}button:disabled{opacity:.5}
.job{display:grid;gap:4px;border-top:1px solid var(--line);padding:12px 0}.job:first-child{border-top:0}
.t{font-weight:600}.row{display:flex;gap:8px;flex-wrap:wrap;align-items:center}.pill{font-size:12px;border:1px solid var(--line);border-radius:999px;padding:1px 8px}
a{color:var(--accent)}.err{color:var(--err)}
h2{font-size:18px;margin:28px 0 0}h2 small{font-weight:400;font-size:13px}
.chance{border:1px solid var(--line);border-radius:10px;padding:6px 10px;font-size:13px}.chance summary{cursor:pointer}.pct{font-weight:700;padding:0 8px;border-radius:999px;border:1px solid var(--line)}
.chance.hi .pct{border-color:#1f6b3b}.chance.lo .pct{opacity:.8}.chance ul{margin:4px 0;padding-left:18px}
.advice summary{cursor:pointer;font-weight:600}.advice li{margin:6px 0}
.chip{background:transparent;color:var(--ink);border:1px solid var(--line);padding:4px 12px;font-weight:500}.chip.on{background:var(--accent);color:#fff;border-color:var(--accent)}h3{font-size:15px;margin:18px 0 0}.done{opacity:.6}
dialog.choose{border:1px solid #ccc;border-radius:12px;padding:18px;max-width:420px}dialog.choose button{display:block;width:100%;text-align:left;margin:0 0 8px}dialog.choose small{display:block;font-weight:400;opacity:.8}</style></head><body><div class="wrap">
<h1>Send me a job</h1><p class="muted">Your jobs, stored on this computer in data/jobs.json. Packs are built with your Anthropic API key. Click Apply to choose "Apply now" or "Add to the queue". Queued jobs are filled in by the Claude desktop app (hands-off mode).</p>
<div class="row" id="tabs"><button type="button" class="chip on" data-tab="jobs">Jobs</button><button type="button" class="chip" data-tab="skills">Skills</button><button type="button" class="chip" data-tab="interview">Interview prep</button><button type="button" class="chip" data-tab="status">Application status</button></div>
<div id="tab-jobs">
<div class="card"><form id="add"><input name="url" type="url" required placeholder="Paste a job link"><select name="track" id="track"><option value="">Track: auto</option></select><button>Add</button></form><div id="msg" class="muted"></div></div>
<div class="card"><form id="fb" style="grid-template-columns:1fr auto"><input name="text" maxlength="140" required placeholder="Suggest an improvement to this portal (max 140 characters)"><button>Send</button></form><div class="muted"><span id="fbc">0</span>/140 <span id="fbm"></span></div></div>
<div id="props"></div>
<div id="advice"></div>
<h2>Suggested for you <small class="muted">best chance first</small></h2><div class="card" id="sugs">Loading…</div>
<h2>Build your profile <small class="muted">free programmes and internships linked to your jobs</small></h2>
<div class="card"><div class="row" id="gfilter"></div><div class="row" style="margin-top:8px"><button id="gfind" class="ghost">Find more</button><span id="gmsg" class="muted"></span></div></div>
<h3>Mentorship, internships &amp; work experience</h3><div class="card" id="gprog">Loading…</div>
<h2>Your facts for CVs <small class="muted">only true details; used word for word in packs and chances</small></h2><div class="card"><form id="facts" style="display:block"></form><div class="row" style="margin-top:8px"><button id="fsave">Save facts</button><span id="fmsg" class="muted"></span></div></div>
<h2>Your jobs</h2><div class="card" id="list">Loading…</div></div>
<div id="tab-skills" class="cols" hidden>
<div><div id="skills"></div>
<h2>Your assessment experiences <small class="muted">private · 280 characters</small></h2><div class="card"><form id="exp" style="display:block"><label for="exptext">What happened, what was hard, what would have helped? Leave out test questions and answers.</label><textarea id="exptext" maxlength="280" rows="4" required style="width:100%;font:inherit;background:var(--bg);color:var(--ink);border:1px solid var(--line);border-radius:8px;padding:8px"></textarea><div class="row"><button>Save note</button><span class="muted"><span id="expc">0</span>/280</span><span id="expm" class="muted"></span></div></form><div id="explist"></div></div></div>
<div><h2>Free courses &amp; certifications</h2><div class="card"><div class="row" id="cfilter"></div></div><div class="card" id="gcourse">Loading…</div></div>
</div>
<div id="tab-interview" hidden><h2>Interview preparation <small class="muted">private to this computer</small></h2><p class="muted">Practice questions, not any employer's real ones. Answer truthfully from real events.</p><div id="interview"></div></div>
<div id="tab-status" hidden><div class="row" style="justify-content:space-between"><h2>Application status</h2><select id="stfilter" aria-label="Show applications"><option value="progress">In process</option><option value="offer">Got the job</option><option value="rejected">Rejected</option></select></div><p class="muted">The bar shows the stage reached, not your chance of an offer. <span id="stchecked"></span></p><div class="card" id="stlist">Loading…</div></div>
</div>
<script>
const $=s=>document.querySelector(s);
function el(t,p,...k){const e=document.createElement(t);for(const[a,v]of Object.entries(p||{})){if(a==="text")e.textContent=v;else e.setAttribute(a,v)}k.flat().forEach(x=>x!=null&&x!==false&&e.append(x));return e}
const safe=u=>{try{const x=new URL(u);return x.protocol==="https:"||x.protocol==="http:"}catch(_){return false}};
async function api(p,o){const r=await fetch(p,o);const j=await r.json();if(!r.ok)throw new Error(j.error||r.status);return j}
function chance(j){const c=j.chance;if(!c)return el("div",{class:"muted",text:"Chance of an offer: not estimated yet (run: send-me-a-job score)"});
 const d=el("details",{class:"chance "+(c.percent>=35?"hi":c.percent>=12?"mid":"lo")});
 d.append(el("summary",{},el("span",{class:"pct",text:c.percent+"%"})," estimated chance of an offer ("+c.low+"–"+c.high+"%, "+c.confidence+" confidence)"));
 if(c.summary)d.append(el("p",{text:c.summary}));
 if(c.factors?.length)d.append(el("ul",{},c.factors.map(f=>el("li",{},el("b",{text:f.name+" "+f.score+"/100: "}),f.note))));
 if(c.basis)d.append(el("div",{class:"muted",text:"Starting point: "+c.basis}));
 const src=(c.sources||[]).filter(s=>safe(s.url));if(src.length)d.append(el("div",{class:"muted"},"Sources: ",src.map((s,i)=>[i?" · ":"",el("a",{href:s.url,target:"_blank",rel:"noopener",text:s.title||s.url})])));
 d.append(el("div",{class:"muted",text:"An estimate from public information, not a prediction. Private to this computer."}));return d}
function choose(title,ready){return new Promise(res=>{const d=el("dialog",{class:"choose"});const fin=v=>{d.close();d.remove();res(v)};
 const now=el("button",{type:"button"},"Apply now",el("small",{text:ready?"Queue it for applying straight away.":"Build the CV and cover letter now, then queue it for applying."}));
 const later=el("button",{type:"button",class:"ghost"},ready?"Not now":"Add to the queue",el("small",{text:ready?"Keep the pack ready for later.":"The next scheduled run builds the pack."}));
 const x=el("button",{type:"button",class:"ghost",text:"Cancel"});now.onclick=()=>fin("now");later.onclick=()=>fin(ready?null:"queue");x.onclick=()=>fin(null);d.addEventListener("cancel",e=>{e.preventDefault();fin(null)});
 d.append(el("h3",{text:title}),el("p",{class:"muted",text:"How do you want to apply?"}),now,later,x);document.body.append(d);d.showModal()})}
async function applyNow(j,b,mode){b.disabled=true;
 if(j.status==="suggested"){await api("/api/mark/"+j.id+"/new",{method:"POST"});if(mode==="queue"){load();return}}
 if(j.status!=="ready"){b.textContent="Building…";try{await api("/api/build/"+j.id,{method:"POST"})}catch(e){alert(e.message);load();return}}
 const jj=(await api("/api/jobs")).find(x=>x.id===j.id);if(jj&&jj.status==="ready")await api("/api/mark/"+j.id+"/queued",{method:"POST"});load()}
function applyBtn(row,j){const b=el("button",{text:"Apply"});b.onclick=async()=>{const m=await choose(j.company?j.company+" – "+j.role:j.url,j.status==="ready");if(m)applyNow(j,b,m)};row.append(b)}
function mkBtn(row,j,label,st,ghost){const b=el("button",{class:ghost?"ghost":"",text:label});b.onclick=async()=>{b.disabled=true;await api("/api/mark/"+j.id+"/"+st,{method:"POST"});load()};row.append(b)}
function item(j){const row=el("div",{class:"row"},el("span",{class:"pill",text:j.status}),el("span",{class:"pill",text:j.track||"track: auto"}));
 if(j.status==="suggested"){applyBtn(row,j);mkBtn(row,j,"Not for me","dismissed",1)}
 if(j.status==="new"){applyBtn(row,j);const b=el("button",{class:"ghost",text:"Build pack only"});b.onclick=async()=>{b.disabled=true;b.textContent="Building…";try{await api("/api/build/"+j.id,{method:"POST"})}catch(e){alert(e.message)}load()};row.append(b)}
 if(j.files){for(const[k,v]of Object.entries(j.files))row.append(el("a",{href:"/files/"+j.id+"/"+v.split(/[\\\\/]/).pop(),text:k}))}
 if(j.status==="ready"){applyBtn(row,j);mkBtn(row,j,"Mark applied","applied",1)}
 if(j.status==="queued")mkBtn(row,j,"Unqueue","ready",1);
 if(["awaiting-approval","needs-info"].includes(j.status))mkBtn(row,j,"Mark applied","applied",1);
 const open=!["applied","skipped","dismissed","replaced"].includes(j.status);
 return el("div",{class:"job"},el("div",{class:"t"},el("a",{href:j.url,target:"_blank",rel:"noopener",text:j.company?j.company+" – "+j.role:j.url})),
  j.summary?el("div",{class:"muted",text:j.summary}):null, j.why&&j.status==="suggested"?el("div",{class:"muted",text:j.why}):null,
  j.status==="needs-info"&&j.questions?el("div",{class:"err",text:"Needs you: "+[].concat(j.blocker||[],j.questions).join(" · ")+" — answer in the Claude app."}):null,
  j.status==="awaiting-approval"?el("div",{class:"err",text:"Filled in and waiting for your yes — reply \\"submit "+(j.company||"")+"\\" in the Claude app."}):null,
  open?chance(j):null,row)}
async function loadTracks(){try{const t=await api("/api/tracks");const S=$("#track");t.forEach(k=>S.append(el("option",{value:k,text:k.charAt(0).toUpperCase()+k.slice(1)})))}catch(_){}}
async function load(){const jobs=await api("/api/jobs");const pct=j=>j.chance?j.chance.percent:-1;
 const S=$("#sugs");S.textContent="";const sg=jobs.filter(j=>j.status==="suggested").sort((a,b)=>pct(b)-pct(a));
 if(!sg.length)S.append(el("p",{class:"muted",text:"No suggestions yet. Run: send-me-a-job suggest"}));sg.forEach(j=>S.append(item(j)));
 const L=$("#list");L.textContent="";const mine=jobs.filter(j=>!["suggested","dismissed","replaced"].includes(j.status));
 if(!mine.length){L.append(el("p",{class:"muted",text:"No jobs yet. Paste a link above."}))}else mine.slice().reverse().forEach(j=>L.append(item(j)));
 const a=await api("/api/advice"),A=$("#advice");A.textContent="";
 if(a&&a.items&&a.items.length){const d=el("details",{class:"card advice"},el("summary",{text:"How to raise your chances ("+a.items.length+")"}));if(a.summary)d.append(el("p",{class:"muted",text:a.summary}));
  d.append(el("ol",{},a.items.map(i=>el("li",{},el("b",{text:i.title})," — "+i.detail,i.why?el("div",{class:"muted",text:"Why: "+i.why}):null))));A.append(d)}
 await loadGrowth(jobs);await loadProps()}

async function loadSkills(){const S=$("#skills");try{const d=await api("/api/skills");if(!Array.isArray(d.groups)||!d.groups.length)return;
 S.append(el("h2",{text:d.heading||"Skills for assessments"}));if(d.note)S.append(el("p",{class:"muted",text:d.note}));
 d.groups.forEach(g=>S.append(el("details",{class:"card advice"},el("summary",{text:g.title||""}),el("ul",{},(g.items||[]).map(t=>el("li",{text:t}))))));
 (d.links||[]).filter(l=>safe(l.url)).forEach(l=>S.append(el("p",{},el("a",{href:l.url,target:"_blank",rel:"noopener",text:l.label||l.url}))))}catch(e){S.append(el("p",{class:"err",text:e.message}))}}

function showExp(list){const L=$("#explist");L.textContent="";for(const x of list){const b=el("button",{type:"button",class:"ghost",text:"Delete"});
 b.onclick=async()=>{b.disabled=true;try{showExp(await api("/api/experiences/"+x.id,{method:"DELETE"}))}catch(e){b.disabled=false;$("#expm").textContent=e.message}};
 L.append(el("div",{class:"job"},el("div",{text:x.text}),el("div",{class:"row"},el("span",{class:"muted",text:new Date(x.createdAt).toLocaleDateString()}),b)))}}
$("#exptext").oninput=e=>{$("#expc").textContent=e.target.value.length;$("#expm").textContent=""};
$("#exp").onsubmit=async e=>{e.preventDefault();try{showExp(await api("/api/experiences",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({text:$("#exptext").value})}));e.target.reset();$("#expc").textContent="0";$("#expm").textContent="Saved."}catch(x){$("#expm").textContent=x.message}};
api("/api/experiences").then(showExp).catch(e=>{$("#expm").textContent=e.message});

async function loadInterview(){const B=$("#interview");B.textContent="";try{const d=await api("/api/interview"),S=d.sections||[];
 if(!S.length){B.append(el("p",{class:"muted",text:"Nothing yet. Add data/interview.json (see the README)."}));return}
 S.forEach(s=>B.append(el("details",{class:"card advice"},el("summary",{text:s.title||""}),el("ol",{},(s.questions||[]).map(q=>el("li",{text:q}))))))}catch(e){B.append(el("p",{class:"err",text:e.message}))}}
let TR={};
function showTracker(){const L=$("#stlist"),v=$("#stfilter").value;L.textContent="";$("#stchecked").textContent=TR.checkedAt?"Last checked "+TR.checkedAt+".":"";
 const xs=(TR.items||[]).filter(x=>x.group===v);if(!xs.length){L.append(el("p",{class:"muted",text:"Nothing here yet."}));return}
 for(const x of xs){const p=el("progress",{max:"100",value:String(Number(x.pct)||0),"aria-label":x.stage||"Stage"});p.style.width="100%";
  L.append(el("div",{class:"job"},el("div",{class:"t",text:x.company+" – "+x.role}),el("div",{},el("span",{class:"pill",text:x.stage||""})),p,x.detail?el("div",{class:"muted",text:x.detail}):null))}}
$("#stfilter").onchange=showTracker;
async function loadTracker(){try{TR=await api("/api/tracker");showTracker()}catch(e){$("#stlist").textContent=e.message}}
let GF="all";const ORDER=["3m","6m","1y","1y+"];
const DUR=[["all","Any length"],["3m","Up to 3 months"],["6m","Up to 6 months"],["1y","Up to 1 year"],["1y+","Over 1 year"]];
const durKeys=k=>k==="all"?ORDER.slice():k==="1y+"?["1y+"]:ORDER.slice(0,ORDER.indexOf(k)+1);
function gitem(g,jobs){const row=el("div",{class:"row"},el("span",{class:"pill",text:g.type}),el("span",{class:"pill",text:g.durationLabel||g.bucket}),el("span",{class:"pill",text:g.cost==="free"?"Free":"Free to learn"}));
 if(g.deadline)row.append(el("span",{class:"pill",text:"Closes "+g.deadline}));
 if(g.status==="saved")row.append(el("span",{class:"pill",text:"Saved"}));
 if(g.status==="done")row.append(el("span",{class:"pill",text:"Done"}));
 else{const mk=(label,st,ghost)=>{const b=el("button",{class:ghost?"ghost":"",text:label});b.onclick=async()=>{b.disabled=true;await api("/api/growth/mark/"+g.id+"/"+st,{method:"POST"});load()};row.append(b)};
  if(g.status!=="saved")mk("Save","saved");mk(g.kind==="courses"?"Completed":"Done","done",1);mk("Not for me","dismissed",1)}
 const rel=(g.relatesTo||[]).map(id=>jobs.find(j=>j.id===id)).filter(Boolean).map(j=>j.company?j.company+" – "+j.role:j.url);
 const t=safe(g.url)?el("a",{href:g.url,target:"_blank",rel:"noopener",text:g.title}):el("span",{text:g.title});
 return el("div",{class:"job"+(g.status==="done"?" done":"")},el("div",{class:"t"},t,g.provider?el("span",{class:"muted",text:" · "+g.provider}):null),
  g.why?el("div",{class:"muted",text:g.why}):null,
  rel.length?el("div",{class:"muted",text:"Helps with: "+rel.join(" · ")}):null,
  g.kind==="courses"&&g.boosts?el("div",{class:"muted",text:"Boosts: "+(g.boosts==="both"?"your CV and interviews":g.boosts==="resume"?"your CV (add it once completed)":"interviews and hiring")}):null,
  g.costNote?el("div",{class:"muted",text:g.costNote}):null,g.eligibility?el("div",{class:"muted",text:"Eligibility: "+g.eligibility}):null,row)}
async function loadGrowth(jobs){const items=(await api("/api/growth")).items||[];const keys=durKeys(GF);
 for(const id of["#gfilter","#cfilter"]){const F=$(id);F.textContent="";DUR.forEach(([k,l])=>{const c=el("button",{type:"button",class:"chip"+(GF===k?" on":""),text:l});c.onclick=()=>{GF=k;loadGrowth(jobs)};F.append(c)})}
 const rank={new:0,saved:0,done:1};
 for(const[box,kind,none]of[["#gprog","programmes","No programmes yet."],["#gcourse","courses","No courses yet."]]){const B=$(box);B.textContent="";
  const list=items.filter(i=>i.kind===kind&&i.status!=="dismissed"&&keys.includes(i.bucket)).sort((a,b)=>rank[a.status]-rank[b.status]);
  if(!list.length)B.append(el("p",{class:"muted",text:none+" Press Find more, or run: send-me-a-job growth"}));list.forEach(g=>B.append(gitem(g,jobs)))}}
$("#gfind").onclick=async()=>{const b=$("#gfind"),m=$("#gmsg");b.disabled=true;m.textContent="Researching… this can take a few minutes.";
 try{const r=await api("/api/growth/run",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({durations:durKeys(GF)})});m.textContent="Added "+r.added+" new.";}catch(e){m.textContent=e.message}b.disabled=false;load()};

async function loadProps(){const P=(await api("/api/proposals")).items||[],F=(await api("/api/feedback")).items||[],A=$("#props");A.textContent="";
 const open=P.filter(p=>["awaiting-approval","approved"].includes(p.status)),fresh=F.filter(x=>x.status==="new").length;
 if(!open.length&&!fresh)return;
 const d=el("details",{class:"card advice",open:"open"},el("summary",{text:"Proposed improvements ("+open.filter(p=>p.status==="awaiting-approval").length+" awaiting your approval)"}));
 d.append(el("p",{class:"muted",text:"Built from visitors' suggestions. Nothing is changed or published until you approve it."}));
 if(fresh){const b=el("button",{class:"ghost",text:"Review "+fresh+" new suggestion"+(fresh>1?"s":"")});b.onclick=async()=>{b.disabled=true;b.textContent="Reviewing…";try{await api("/api/improve",{method:"POST"})}catch(e){alert(e.message)}load()};d.append(b)}
 for(const p of open){const row=el("div",{class:"row"},el("span",{class:"pill",text:"impact "+p.impact+"/5"}),el("span",{class:"pill",text:p.effort}),el("span",{class:"pill",text:"risk "+p.risk}),el("span",{class:"pill",text:p.status}));
  if(p.status==="awaiting-approval"){for(const[l,st,g]of[["Approve","approved",0],["Reject","rejected",1]]){const b=el("button",{class:g?"ghost":"",text:l});b.onclick=async()=>{b.disabled=true;await api("/api/proposals/"+p.id+"/"+st,{method:"POST"});load()};row.append(b)}}
  d.append(el("div",{class:"job"},el("div",{class:"t",text:p.title}),el("div",{text:p.change}),p.why?el("div",{class:"muted",text:"Why: "+p.why}):null,p.files&&p.files.length?el("div",{class:"muted",text:"Files: "+p.files.join(", ")}):null,row))}
 A.append(d)}
$("#fb").oninput=e=>{$("#fbc").textContent=e.target.value.length};
$("#fb").onsubmit=async e=>{e.preventDefault();const t=e.target.text.value;try{await api("/api/suggest",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({text:t})});$("#fbm").textContent="Thanks, noted.";e.target.reset();$("#fbc").textContent="0";load()}catch(x){$("#fbm").textContent=x.message}};
$("#add").onsubmit=async e=>{e.preventDefault();const d=Object.fromEntries(new FormData(e.target));try{const r=await api("/api/add",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify(d)});$("#msg").textContent=r.added?"Added.":"Already in your list.";e.target.reset();load()}catch(x){$("#msg").textContent=x.message}};
async function loadFacts(){const r=await api("/api/facts"),F=$("#facts");F.textContent="";
 for(const f of r.schema){const t=el("textarea",{name:f.key,maxlength:"600",rows:"2",placeholder:f.hint});t.value=(r.fields||{})[f.key]||"";t.style.width="100%";F.append(el("label",{text:f.label}),t)}
 $("#fmsg").textContent=r.updatedAt?"Saved "+new Date(r.updatedAt).toLocaleString():"Empty fields are fine; never type anything you can't back up."}
$("#fsave").onclick=async()=>{const fields={};for(const t of $("#facts").querySelectorAll("textarea"))fields[t.name]=t.value;const r=await api("/api/facts",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({fields})});$("#fmsg").textContent="Saved "+new Date(r.updatedAt).toLocaleString()};
for(const b of document.querySelectorAll("#tabs button"))b.onclick=()=>{for(const x of document.querySelectorAll("#tabs button")){const on=x===b;x.classList.toggle("on",on);$("#tab-"+x.dataset.tab).hidden=!on}};
// Long lists show 3 items when collapsed and all of them when expanded.
for(const id of["sugs","list","props","gprog","gcourse","explist"]){const U=document.getElementById(id);let open=false;
 const b=el("button",{type:"button",class:"ghost","aria-controls":id});U.after(b);
 const apply=()=>{const items=U.querySelectorAll(".job");items.forEach((x,i)=>{x.hidden=!open&&i>=3});b.hidden=items.length<=3;b.textContent=open?"Show fewer ▴":"Show all "+items.length+" ▾";b.setAttribute("aria-expanded",open)};
 b.onclick=()=>{open=!open;apply()};new MutationObserver(apply).observe(U,{childList:true,subtree:true});apply()}
loadTracks();load();loadFacts();loadSkills();loadInterview();loadTracker();
</script></body></html>`;

function send(res, code, body, type = "application/json") {
  res.writeHead(code, { "content-type": type, "cache-control": "no-store" });
  res.end(type === "application/json" ? JSON.stringify(body) : body);
}

function readBody(req) {
  return new Promise((ok, bad) => { let b = ""; req.on("data", c => { b += c; if (b.length > 1e5) req.destroy(); }); req.on("end", () => { try { ok(b ? JSON.parse(b) : {}); } catch (e) { bad(e); } }); });
}

function serve(cfg, port) {
  const server = http.createServer(async (req, res) => {
    try {
      // Only answer requests addressed to localhost (blocks DNS-rebinding), and only same-origin writes.
      if (!/^(127\.0\.0\.1|localhost)(:\d+)?$/.test(req.headers.host || "")) return send(res, 403, { error: "forbidden" });
      if (req.method !== "GET" && req.headers.origin && !/^http:\/\/(127\.0\.0\.1|localhost):\d+$/.test(req.headers.origin)) return send(res, 403, { error: "forbidden" });
      const u = new URL(req.url, "http://x");
      let m;
      if (req.method === "GET" && u.pathname === "/") return send(res, 200, PAGE, "text/html; charset=utf-8");
      if (req.method === "GET" && u.pathname === "/api/jobs") return send(res, 200, lib.readJobs(cfg).map(({ advertText, ...j }) => j));
      if (req.method === "GET" && u.pathname === "/api/facts") return send(res, 200, { ...lib.readFacts(cfg), schema: lib.FACT_FIELDS.map(([key, label, hint]) => ({ key, label, hint })) });
      if (req.method === "POST" && u.pathname === "/api/facts") { const b = await readBody(req); return send(res, 200, lib.writeFacts(cfg, b.fields)); }
      if (req.method === "GET" && u.pathname === "/api/experiences") return send(res, 200, lib.readExperiences(cfg));
      if (req.method === "POST" && u.pathname === "/api/experiences") { const b = await readBody(req); return send(res, 200, lib.addExperience(cfg, b.text)); }
      if (req.method === "DELETE" && (m = u.pathname.match(/^\/api\/experiences\/(\w+)$/))) return send(res, 200, lib.deleteExperience(cfg, m[1]));
      if (req.method === "GET" && u.pathname === "/api/skills") return send(res, 200, lib.readSkills(cfg));
      if (req.method === "GET" && u.pathname === "/api/interview") return send(res, 200, lib.readData(cfg, "interview.json"));
      if (req.method === "GET" && u.pathname === "/api/tracker") return send(res, 200, lib.readData(cfg, "tracker.json"));
      if (req.method === "GET" && u.pathname === "/api/advice") return send(res, 200, lib.readAdvice(cfg) || {});
      if (req.method === "GET" && u.pathname === "/api/tracks") { try { return send(res, 200, lib.trackNames(lib.loadProfile(cfg))); } catch (_) { return send(res, 200, []); } }
      if (req.method === "GET" && u.pathname === "/api/feedback") return send(res, 200, lib.readFeedback(cfg));
      if (req.method === "GET" && u.pathname === "/api/proposals") return send(res, 200, lib.readProposals(cfg));
      if (req.method === "POST" && u.pathname === "/api/suggest") { const b = await readBody(req); return send(res, 200, lib.addFeedback(cfg, { text: b.text, source: "portal" })); }
      if (req.method === "POST" && u.pathname === "/api/improve") return send(res, 200, { proposals: await lib.improve(cfg, () => {}) });
      if (req.method === "POST" && (m = u.pathname.match(/^\/api\/proposals\/([\w-]+)\/(approved|rejected)$/))) return send(res, 200, lib.markProposal(cfg, m[1], m[2]));
      if (req.method === "GET" && u.pathname === "/api/growth") return send(res, 200, lib.readGrowth(cfg));
      if (req.method === "POST" && u.pathname === "/api/growth/run") {
        const b = await readBody(req);
        const durations = Array.isArray(b.durations) ? b.durations.filter(d => lib.DURATIONS.includes(d)) : undefined;
        const before = lib.readGrowth(cfg).items.length;
        await lib.growth(cfg, lib.loadProfile(cfg), { kind: lib.GROWTH_KINDS.includes(b.kind) ? b.kind : undefined, durations });
        return send(res, 200, { added: lib.readGrowth(cfg).items.length - before });
      }
      if (req.method === "POST" && u.pathname === "/api/add") { const b = await readBody(req); return send(res, 200, lib.addJob(cfg, { url: b.url, track: b.track, source: "portal" })); }
      if (req.method === "POST" && (m = u.pathname.match(/^\/api\/build\/([\w-]+)$/))) {
        const job = lib.readJobs(cfg).find(j => j.id === m[1]);
        if (!job) return send(res, 404, { error: "not found" });
        const done = await lib.buildJob(cfg, lib.loadProfile(cfg), job);
        return send(res, 200, done || lib.readJobs(cfg).find(j => j.id === m[1]));
      }
      if (req.method === "POST" && (m = u.pathname.match(/^\/api\/mark\/([\w-]+)\/([\w-]+)$/))) {
        if (!lib.STATUSES.includes(m[2])) return send(res, 400, { error: "bad status" });
        return send(res, 200, lib.updateJob(cfg, m[1], { status: m[2], ...(m[2] === "applied" ? { appliedAt: Date.now() } : {}) }));
      }
      if (req.method === "POST" && (m = u.pathname.match(/^\/api\/growth\/mark\/([\w-]+)\/([\w-]+)$/))) return send(res, 200, lib.markGrowth(cfg, m[1], m[2]));
      if (req.method === "GET" && (m = u.pathname.match(/^\/files\/([\w-]+)\/([\w.-]+)$/))) {
        const file = path.resolve(process.cwd(), cfg.outputDir, m[1], m[2]);
        if (!file.startsWith(path.resolve(process.cwd(), cfg.outputDir) + path.sep) || !fs.existsSync(file)) return send(res, 404, { error: "not found" });
        res.writeHead(200, { "content-type": m[2].endsWith(".md") ? "text/markdown; charset=utf-8" : "application/octet-stream", "content-disposition": `attachment; filename="${m[2]}"` });
        return fs.createReadStream(file).pipe(res);
      }
      send(res, 404, { error: "not found" });
    } catch (e) { send(res, 400, { error: e.message }); }
  });
  server.listen(port, "127.0.0.1", () => console.log(`Portal running at http://127.0.0.1:${server.address().port}  (Ctrl+C to stop)`));
  return server;
}

module.exports = { serve };
