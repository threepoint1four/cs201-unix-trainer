'use strict';
const $=selector=>document.querySelector(selector);
const escapeHTML=value=>String(value??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;'}[ch]));
const pad=n=>String(n).padStart(2,'0');
const topics=['Command line','Files & paths','Streams & filters','System information','Permissions','Shell & variables','Processes'];
const storage='zooshell-transcript-2';
const terminal=$('#terminal');
const message=$('#message');
const guide=$('dialog');
let sheet,answers,marks,revealed,previous=null,undoTimer;
const shortcut='<kbd>Enter</kbd> Next blank <span class="space"></span><kbd>⌘ ↵</kbd> Check';
function persist(){
  try{localStorage.setItem(storage,JSON.stringify({seed:sheet.seed,prior:sheet.prior,answers,marks,revealed}))}catch{}
}
function start(saved){
  const prior=saved?.prior||sheet?.plan||[];
  let seed=saved?.seed??crypto.getRandomValues(new Uint32Array(1))[0];
  sheet=generate(seed,prior);
  // Lead with a comparison or a shell-state puzzle on the first visit.
  if(!saved&&!prior.length){
    for(let i=0;i<24&&![0,1,3,6].includes(sheet.plan[0]);i++)sheet=generate(++seed,prior);
  }
  sheet.prior=prior;
  answers=saved?.answers||sheet.questions.map(()=>'');
  marks=saved?.marks||sheet.questions.map(()=>'');
  revealed=saved?.revealed||false;
  $('#intro').innerHTML='Fill in <strong>'+sheet.questions.length+' missing commands</strong> in one Bash session. Use later output to work backward.';
  terminal.innerHTML=sheet.lines.map(line=>{
    const i=line.index;
    const blank=i!==undefined;
    const input=blank?'<label><span class="index">'+pad(i+1)+'</span><input data-i="'+i+'" aria-label="Command '+(i+1)+'" value="'+escapeHTML(answers[i])+'" placeholder="Enter command" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" maxlength="420"><span class="mark"></span></label>':escapeHTML(line.command);
    return '<div class="line'+(blank?' blank':'')+'" '+(blank?'id="line'+i+'"':'')+'><div class="command"><span class="prompt">'+escapeHTML(line.cwd)+' <b>$</b></span>'+input+'</div>'+
      (line.output.length?'<div class="out">'+escapeHTML(line.output.join('\n'))+'</div>':'')+
      (blank?'<div class="reason"></div>':'')+'</div>';
  }).join('');
  refresh();persist();window.scrollTo(0,0);
}
function refresh(){
  let right=0,tried=0;
  sheet.questions.forEach((q,i)=>{
    const row=$('#line'+i),result=marks[i];
    row.classList.toggle('yes',result==='yes');
    row.classList.toggle('no',result==='no');
    const marker=row.querySelector('.mark');
    marker.textContent=result==='yes'?'✓':result==='no'?'×':'';
    marker.title=result==='yes'?'Accepted':result==='no'?'No match':'';
    const input=row.querySelector('input');
    input.setAttribute('aria-invalid',result==='no'?'true':'false');
    const box=row.querySelector('.reason');
    if(revealed){
      box.innerHTML='<code>'+escapeHTML(q.answers[0])+'</code><div>'+escapeHTML(q.why)+'</div>';
    }else if(result==='no'){
      box.innerHTML='<details><summary>Compare answer</summary><code>'+escapeHTML(q.answers[0])+'</code><div>'+escapeHTML(q.why)+'</div><small>Other valid shell commands may work too.</small></details>';
    }else box.replaceChildren();
    if(result)tried++;
    if(result==='yes')right++;
  });
  $('#show').textContent=revealed?'Hide answers':'Show answers';
  $('#show').setAttribute('aria-pressed',revealed);
  if(previous)message.innerHTML='New transcript <button id="undo">Undo</button>';
  else if(tried)message.textContent=right+' / '+sheet.questions.length+' matched'+(tried<sheet.questions.length?' · '+(sheet.questions.length-tried)+' unchecked':'');
  else message.innerHTML=shortcut;
}
function focusAt(i){
  const el=$('[data-i="'+i+'"]');
  if(!el)return;
  el.focus({preventScroll:true});
  const rect=el.getBoundingClientRect();
  if(rect.bottom>innerHeight-140||rect.top<105)el.scrollIntoView({block:'center'});
}
function check(){
  previous=null;
  if(!answers.some(a=>a.trim())){
    message.textContent='Enter a command to check it.';
    focusAt(0);return;
  }
  marks=answers.map((a,i)=>!a.trim()?'':accepted(a,sheet.questions[i])?'yes':'no');
  refresh();persist();
  const wrong=marks.indexOf('no');
  if(wrong!==-1)focusAt(wrong);
  else if(marks.includes(''))focusAt(marks.indexOf(''));
}
function next(){
  clearTimeout(undoTimer);
  if(answers.some(a=>a.trim()))previous={seed:sheet.seed,prior:sheet.prior,answers,marks,revealed};
  start();
  undoTimer=setTimeout(()=>{if(previous){previous=null;refresh()}},15000);
}
message.addEventListener('click',e=>{
  if(e.target.id==='undo'&&previous){
    const saved=previous;previous=null;start(saved);
  }
});
terminal.addEventListener('input',e=>{
  const i=+e.target.dataset.i;
  if(!Number.isInteger(i))return;
  answers[i]=e.target.value;
  if(marks[i]||previous){marks[i]='';previous=null;refresh()}
  else if(!marks.some(Boolean)&&!message.querySelector('kbd'))message.innerHTML=shortcut;
  persist();
});
document.addEventListener('keydown',e=>{
  if(guide.open||e.key!=='Enter'||e.isComposing)return;
  if(e.metaKey||e.ctrlKey){e.preventDefault();check();return}
  if(e.target.dataset.i===undefined)return;
  e.preventDefault();
  const next=+e.target.dataset.i+(e.shiftKey?-1:1);
  if(next===answers.length)check();
  else focusAt(Math.max(0,next));
});
$('#check').onclick=check;
$('#show').onclick=()=>{
  const anchor=[...document.querySelectorAll('.line')].find(row=>row.getBoundingClientRect().bottom>100);
  const old=anchor?.getBoundingClientRect().top;
  revealed=!revealed;refresh();persist();
  if(anchor)window.scrollBy(0,anchor.getBoundingClientRect().top-old);
};
$('#new').onclick=next;
$('#topic').innerHTML='<option value="">All principles</option>'+topics.map((t,i)=>'<option value="'+i+'">P'+i+' · '+t+'</option>').join('');
function list(){
  const q=$('#search').value.trim().toLowerCase(),p=$('#topic').value;
  const matches=GUIDE.filter(([i,...fields])=>(p===''||+p===i)&&fields.slice(0,3).some(v=>v.toLowerCase().includes(q)));
  const rank=k=>k.toLowerCase()===q?0:k.toLowerCase().startsWith(q)?1:2;
  if(q)matches.sort((a,b)=>rank(a[1])-rank(b[1]));
  $('#entries').innerHTML=matches.map(([i,k,m,x])=>'<section><code>'+escapeHTML(k)+'</code><div><div>'+escapeHTML(m)+'</div><pre>'+escapeHTML(x)+'</pre></div></section>').join('')||'<p>No matching commands.</p>';
  $('#entries').scrollTop=0;
}
$('#guide').onclick=()=>{list();guide.showModal();$('#search').focus()};
$('#search').oninput=list;
$('#topic').onchange=list;
$('#close').onclick=()=>guide.close();
guide.addEventListener('click',event=>{
  if(event.target!==guide)return;
  const r=guide.getBoundingClientRect();
  if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)guide.close();
});
let current;
try{current=JSON.parse(localStorage.getItem(storage))}catch{}
try{start(current)}catch{start()}
guide.addEventListener('keydown',event=>{
  if(event.key==='Escape'){event.preventDefault();guide.close()}
});
