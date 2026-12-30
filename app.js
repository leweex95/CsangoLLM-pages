'use strict';
if (window.self !== window.top) document.body.classList.add('in-console');
const REPO = 'leweex95/CsangoLLM-pages';
const TAGS = [
  ['romanian','Romanian only','#79bdf0','Entire utterance is Romanian'],
  ['non_original','Non-original speech','#b8a0f4','Editorial or administrative material'],
  ['low_value','Low value','#f2bd6d','Limited value for this dataset'],
  ['unintelligible','Unintelligible','#fa8887','Meaning cannot be established'],
  ['auto_labeled','Auto-labeled','#78dcb0','Machine-proposed label']
];
const $ = id => document.getElementById(id);
const make = (tag, cls, text) => {
  const el = document.createElement(tag);
  if (cls) el.className = cls;
  if (text !== undefined) el.textContent = text;
  return el;
};
let lex = [], data = {version:0, entries:{}, history:[]}, drafts = {}, selected = null;
let filter = 'all', query = '', local = false, publicSnapshot = null, pending = null;
let consoleToken = null, managed = false;
if (['localhost','127.0.0.1'].includes(location.hostname)) {
  fetch('/api/session').then(r=>r.ok?r.json():null).then(s=>{
    consoleToken=s?.token||null; updateRelease();
  }).catch(()=>{});
}
const storageKey = 'csango-atlas-public-drafts-v1';
const stamp = value => value ? new Date(value).toLocaleString(undefined,{dateStyle:'medium',timeStyle:'short'}) : 'Never revised';
const base = id => data.entries[id] || {tags:lex.find(x=>x.id===id)?.tags || [],status:'pending',translation:lex.find(x=>x.id===id)?.translation || '',updated_at:null,revision:0};
const current = id => drafts[id] || base(id);
function toast(message) {
  $('toast').textContent = message; $('toast').classList.add('show');
  clearTimeout(toast.timer); toast.timer = setTimeout(()=>$('toast').classList.remove('show'),3500);
}
function persist() {
  if (!local) {
    try { localStorage.setItem(storageKey,JSON.stringify({drafts,pending})); } catch (_) {}
  }
}
function change(patch) {
  const id = selected, old = current(id);
  drafts[id] = {...old,...patch,updated_at:new Date().toISOString()};
  persist(); renderList(); renderStats(); renderStamp();
  if($('discard-draft')) $('discard-draft').hidden=false;
}
function renderStamp() {
  const el = $('revision-stamp');
  if (el) el.textContent = (drafts[selected] ? 'Draft revised · ' : 'Last revised · ') + stamp(current(selected).updated_at);
}
function renderStats() {
  const n = lex.filter(x=>current(x.id).status==='reviewed').length;
  const pct = lex.length ? Math.round(100*n/lex.length) : 0;
  $('percent').textContent = pct+'%'; $('bar').style.width = pct+'%';
  $('progress').textContent = n+' of '+lex.length+' reviewed';
  $('version').textContent = local ? 'Local revision '+data.version : 'Synthetic demo';
  $('version-label').textContent = local ? 'LOCAL DATA STORE' : 'PUBLIC PREVIEW';
  const nDraft = Object.keys(drafts).length;
  $('dirty').textContent = nDraft ? nDraft+' pending '+(nDraft===1?'entry':'entries') : 'No pending changes';
  $('save').disabled = !nDraft;
  updateRelease();
  if(pending) $('dirty').textContent='Awaiting GitHub processing';
  $('filters').replaceChildren();
  for (const [key,label,color] of [['all','All entries','#91a49f'],['pending','Needs review','#91a49f'],...TAGS]) {
    const b = make('button','filter'+(filter===key?' active':''));
    b.type='button'; b.setAttribute('aria-pressed',String(filter===key));
    const dot=make('i','dot'); dot.style.background=color;
    const count = lex.filter(x=>key==='all' || (key==='pending' ? current(x.id).status!=='reviewed' : current(x.id).tags.includes(key))).length;
    b.append(dot,make('span','',label),make('span','n',count));
    b.onclick=()=>{filter=key;renderAll(false)}; $('filters').append(b);
  }
}
function updateRelease() {
  try {
    if (!consoleToken) throw Error('Official releases require the local research console.');
    if (!local) throw Error('Import a local dataset with frozen split assignments.');
    const release = ReleaseGate.prepareRelease(lex, data.entries, $('release-version').value,
      Object.keys(drafts).length > 0);
    $('release').disabled = false;
    $('release-status').textContent = Object.entries(release.counts).map(([k,v])=>k+' '+v).join(' · ');
  } catch (error) {
    $('release').disabled = true; $('release-status').textContent = error.message;
  }
}
$('release-version').oninput = updateRelease;
$('release').onclick = async () => {
  try {
    if (!local) throw Error('Local dataset required.');
    const result = ReleaseGate.prepareRelease(lex, data.entries, $('release-version').value,
      Object.keys(drafts).length > 0);
    if (!consoleToken) throw Error('Local console required.');
    const response=await fetch('/api/datasets/release',{method:'POST',
      headers:{'Content-Type':'application/json','X-Console-Token':consoleToken},
      body:JSON.stringify(result)});
    if (!response.ok) throw Error('Release rejected. Check frozen assignments and version.');
    const receipt=await response.json(); toast('Private release '+receipt.version+' saved.');
  } catch (error) { toast(error.message); }
};
function visible() {
  return lex.filter(x=>{
    const v=current(x.id);
    return (filter==='all' || (filter==='pending' ? v.status!=='reviewed' : v.tags.includes(filter))) &&
      [x.source,v.translation,x.id].join(' ').toLocaleLowerCase().includes(query);
  });
}
function renderList() {
  const rows=visible(); $('count').textContent=rows.length;
  $('list').replaceChildren();
  if (!rows.length) $('list').append(make('p','empty','No matching entries.'));
  for (const x of rows) {
    const v=current(x.id), b=make('button','row'+(x.id===selected?' active':''));
    b.type='button';
    const top=make('div','rowtop'); top.append(make('span','',x.id),make('i','statusdot '+v.status));
    b.append(top,make('div','rowtitle',x.source),make('div','rowbottom',v.translation || 'No proposal'));
    if(v.updated_at) b.append(make('div','rowtime','Revised · '+stamp(v.updated_at)));
    b.onclick=()=>{selected=x.id;renderList();renderEditor()}; $('list').append(b);
  }
}
function renderEditor() {
  const root=$('detail'); root.replaceChildren();
  const x=lex.find(v=>v.id===selected);
  if (!x) {root.append(make('p','empty','Select an entry to review.'));return}
  const v=current(x.id), top=make('div','detailtop');
  top.append(make('span','sectionlabel','ENTRY REVIEW'),make('span','pill',local?'Private research data':'Synthetic demo'));
  root.append(top,make('h2','entrytitle',x.source),make('p','sourceid',x.id+' · '+(x.origin || 'local')));
  if(local && v.model_uncertain) root.append(make('p','hint','Proposal flagged for additional review.'));
  if(local && v.qc_decision==='review') root.append(make('p','hint','Local language detection is inconclusive.'));
  const card=make('div','textcard');
  card.append(make('span','fieldlabel','SOURCE TEXT'),make('p','source',x.source)); root.append(card);
  if (x.before || x.after) {
    const ctx=make('details','textcard');
    ctx.append(make('summary','fieldlabel','NEIGHBORING CONTEXT'),make('p','source',[x.before,x.after].filter(Boolean).join(' · ')));
    root.append(ctx);
  }
  const label=make('label','fieldlabel','HUNGARIAN PROPOSAL'); label.htmlFor='translation';
  const input=make('textarea','translation'); input.id='translation'; input.value=v.translation;
  input.maxLength=500; input.oninput=()=>change({translation:input.value});
  root.append(make('div','fieldlabel','QUALITY TAGS · MULTIPLE ALLOWED'));
  const grid=make('div','taggrid');
  for (const [key,name,color,desc] of TAGS) {
    const b=make('button','tag'); b.type='button'; b.title=desc; b.style.setProperty('--tag',color);
    b.setAttribute('aria-pressed',String(v.tags.includes(key)));
    b.append(make('i','dot'),make('span','',name),make('span','check','✓'));
    b.onclick=()=>{
      const tags=new Set(current(selected).tags); tags.has(key)?tags.delete(key):tags.add(key);
      change({tags:[...tags]}); b.setAttribute('aria-pressed',String(tags.has(key)));
    }; grid.append(b);
  }
  root.append(grid,label,input);
  const bottom=make('div','editbottom'), time=make('span','stamp'); time.id='revision-stamp';
  const reviewed=make('button','primary',v.status==='reviewed'?'Reviewed ✓':'Mark reviewed'); reviewed.type='button';
  reviewed.onclick=()=>{change({status:current(selected).status==='reviewed'?'pending':'reviewed'});renderEditor();renderStats()};
  bottom.append(time,reviewed); root.append(bottom);
  const reset=make('button','quiet','Discard entry draft'); reset.type='button';reset.id='discard-draft';
  reset.hidden=!drafts[selected];
  reset.onclick=()=>{delete drafts[selected];persist();renderAll()}; root.append(reset);
  renderStamp();
}
function renderAll(editor=true) {
  renderStats();renderList();if(editor)renderEditor();
}
async function loadPublic() {
  const response=await fetch('https://raw.githubusercontent.com/'+REPO+'/annotation-data/data/annotations.json?t='+Date.now(),{cache:'no-store'});
  const next=response.ok ? await response.json() : await (await fetch('data/annotations.json',{cache:'no-store'})).json();
  if (!Number.isInteger(next.version) || !next.entries) throw Error('Invalid dataset');
  data=next;
  if (pending && data.history?.some(h=>h.request_id===pending.id)) {
    for (const id of pending.ids) {
      const d=drafts[id], sent=pending.snapshots?.[id];
      if(!d || !sent || JSON.stringify([d.tags,d.status,d.translation])===sent) delete drafts[id];
      else d.revision=data.entries[id]?.revision || d.revision;
    }
    pending=null;persist();toast('Revision committed to the dataset.');
  }
}
async function init() {
  try {
    if (['localhost','127.0.0.1'].includes(location.hostname)) {
      const response=await fetch('/api/atlas',{cache:'no-store'});
      if (!response.ok) throw Error('Private annotation data unavailable.');
      const obj=await response.json();
      local=true; managed=true; lex=obj.lexicon; data=obj; selected=lex[0]?.id;
      $('private-entry').hidden=true;
      for (const [id,label] of Object.entries(data.entries)) {
        if (label.review_basis === 'owner_directed_bulk_status') {
          label.tags=[...new Set([...(label.tags||[]),'auto_labeled'])];
        }
      }
      $('sync').textContent='Private local store · training queue';
      $('public').hidden=true; $('export').hidden=true;
      renderAll(); return;
    }
    $('version-label').textContent='PUBLIC PREVIEW';
    const response=await fetch('data/lexicon.json'); if(!response.ok)throw Error('load');
    lex=await response.json();
    try {const saved=JSON.parse(localStorage.getItem(storageKey)||'{}');drafts=saved.drafts||{};pending=saved.pending||null} catch (_) {}
    try {await loadPublic();$('sync').textContent='Live version history'} catch (_) {
      data=await (await fetch('data/annotations.json')).json();$('sync').textContent='Published snapshot';
    }
    selected=lex[0]?.id; renderAll();
    if(pending) poll();
  } catch (_) {$('detail').textContent='Dataset could not be loaded. Please reload.'}
}
$('search').oninput=e=>{query=e.target.value.trim().toLocaleLowerCase();renderList()};
$('save').onclick=()=>{
  if(managed){savePrivate();return}
  if(local){exportLocal();return}
  if(pending){
    $('modalstatus').textContent='A submission is awaiting processing. Check repository issues before clearing the marker.';
    $('clear-pending').hidden=false;$('dialog').showModal();return;
  }
  if(!Object.keys(drafts).length)return;
  $('clear-pending').hidden=true;
  $('modalstatus').textContent=''; $('token').value=''; $('dialog').showModal();
};
async function savePrivate() {
  try {
    if(!consoleToken) throw Error('Local console connection unavailable.');
    const changes=Object.entries(drafts).map(([id,v])=>({id,revision:v.revision||0,
      tags:v.tags,status:v.status,translation:v.translation}));
    const response=await fetch('/api/atlas/save',{method:'POST',headers:{'Content-Type':'application/json',
      'X-Console-Token':consoleToken},body:JSON.stringify({changes})});
    if(!response.ok) throw Error('Save rejected. Reload to check for conflicting revisions.');
    const receipt=await response.json();
    const fresh=await (await fetch('/api/atlas',{cache:'no-store'})).json();
    data=fresh; lex=fresh.lexicon; drafts={}; renderAll();
    toast('Private revision '+receipt.version+' saved and archived.');
  } catch(error) { toast(error.message); }
}
$('dialog').addEventListener('close',()=>$('token').value='');
$('clear-pending').onclick=()=>{
  if(confirm('Check GitHub issues first. Clear the pending marker and retain your drafts?')){
    pending=null;persist();renderStats();$('dialog').close();
  }
};
function payload() {
  const ids=Object.keys(drafts);
  if(ids.length>20) throw Error('Save at most 20 entries per submission.');
  return {request_id:crypto.randomUUID(),changes:ids.map(id=>({
    id,base_revision:drafts[id].revision||0,tags:drafts[id].tags,
    status:drafts[id].status,translation:drafts[id].translation
  }))};
}
function issueBody(p){return 'csango-annotation-v1\n'+JSON.stringify(p)}
function remember(p) {
  pending={id:p.request_id,ids:p.changes.map(x=>x.id),snapshots:Object.fromEntries(
    p.changes.map(x=>[x.id,JSON.stringify([x.tags,x.status,x.translation])]))};
  persist();renderStats();$('dialog').close();poll()
}
async function poll() {
  if(!pending || local)return;
  for(let i=0;i<24 && pending;i++) {
    await new Promise(r=>setTimeout(r,5000));
    if(local)return;
    try {await loadPublic();renderAll()} catch (_) {}
  }
  if(pending) {
    toast('Submission is awaiting GitHub processing. Check the issue or reload.');
  }
}
$('submit').onclick=async()=>{
  try {
    const p=payload(), token=$('token').value.trim();
    if(!token) throw Error('Enter a token or continue on GitHub.');
    $('submit').disabled=true; $('modalstatus').textContent='Submitting to GitHub…';
    const r=await fetch('https://api.github.com/repos/'+REPO+'/issues',{
      method:'POST',headers:{Authorization:'Bearer '+token,Accept:'application/vnd.github+json','Content-Type':'application/json'},
      body:JSON.stringify({title:'Annotation revision '+p.request_id,body:issueBody(p)})
    });
    if(!r.ok) throw Error('GitHub returned '+r.status+'. Check token permissions.');
    $('token').value=''; remember(p);
  } catch(e){$('modalstatus').textContent=e.message}
  finally {$('submit').disabled=false}
};
$('issue').onclick=()=>{
  try {
    const p=payload(), url='https://github.com/'+REPO+'/issues/new?title='+encodeURIComponent('Annotation revision '+p.request_id)+'&body='+encodeURIComponent(issueBody(p));
    if(url.length>7000)throw Error('Submission is too large for a GitHub link. Use a token or reduce the batch.');
    window.open(url,'_blank','noopener');remember(p);
  } catch(e){$('modalstatus').textContent=e.message}
};
function exportLocal() {
  const entries={...data.entries};
  const changes=[];
  for(const [id,v] of Object.entries(drafts)) {
    entries[id]={...v,revision:(base(id).revision||0)+1}; changes.push({id,...entries[id]});
  }
  const version=data.version+1;
  const history=[...(data.history||[]),{version,updated_at:new Date().toISOString(),changes}];
  const result={version,lexicon:lex,entries,history};
  const url=URL.createObjectURL(new Blob([JSON.stringify(result,null,2)],{type:'application/json'}));
  const a=make('a');a.href=url;a.download='csango-local-v'+result.version+'.json';a.click();URL.revokeObjectURL(url);
  data={version,entries,history};drafts={};renderAll();toast('Local version exported.');
}
$('import').onclick=()=>$('file').click();
$('file').onchange=async e=>{
  try {
    const file=e.target.files[0];if(!file)return;
    const obj=JSON.parse(await file.text()), rows=Array.isArray(obj)?obj:obj.lexicon;
    if(!Array.isArray(rows)||!rows.length||rows.length>10000||rows.some(x=>typeof x.id!=='string'||typeof x.source!=='string')||new Set(rows.map(x=>x.id)).size!==rows.length)throw Error('Expected unique id and source fields.');
    if(!local || managed)publicSnapshot={lex,data,drafts,selected,pending,local,managed};
    managed=false;
    local=true;lex=rows;data={version:obj.version||0,entries:obj.entries||{},history:obj.history||[]};
    if(consoleToken) {
      const ids=lex.map(row=>row.record_id||row.id);
      const response=await fetch('/api/datasets/assignments',{method:'POST',
        headers:{'Content-Type':'application/json','X-Console-Token':consoleToken},
        body:JSON.stringify({ids})});
      const assignments=response.ok ? await response.json() : {};
      lex=lex.map(row=>({...row,split:assignments[row.record_id||row.id] || null}));
    }
    drafts={};pending=null;selected=lex[0].id;filter='all';query='';$('search').value='';
    $('sync').textContent='Local only · never uploaded';$('export').hidden=false;$('public').hidden=false;
    renderAll();toast('Local dataset loaded.');
  } catch(err){toast(err.message)} finally {e.target.value=''}
};
$('export').onclick=exportLocal;
$('public').onclick=()=>{
  if(!publicSnapshot)return;
  ({lex,data,drafts,selected,pending,local,managed}=publicSnapshot);publicSnapshot=null;
  $('sync').textContent=managed?'Private local store · training queue':'Live version history';
  $('export').hidden=true;$('public').hidden=true;
  filter='all';query='';$('search').value='';renderAll();
};
init();
