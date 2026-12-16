'use strict';
const $=selector=>document.querySelector(selector);
const escapeHTML=value=>String(value??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
const topics=['Command line','Files & paths','Streams & filters','System information','Permissions','Shell & variables','Processes'];
const storage='zooshell-transcript-2';
const terminal=$('#terminal');
const screenPane=$('#screen');
const message=$('#message');
const guide=$('dialog');
let sheet,answers,marks,revealed,previous=null,undoTimer;
const shortcut='<kbd>Enter</kbd> Next blank <span class="space"></span><kbd>⌘ ↵</kbd> Check';
function persist(){
  try{localStorage.setItem(storage,JSON.stringify({seed:sheet.seed,prior:sheet.prior,answers,marks,revealed}))}catch{}
}
function formatOutput(line){
  const text=line.output.join('\n');
  // Keep multi-file counts and job descriptions in their terminal columns.
  if(line.command?.startsWith('wc -l ')&&text.endsWith(' total')){
    const width=text.split('\n').at(-1).indexOf(' ');
    return text.replace(/^\d+/gm,n=>n.padStart(width));
  }
  return text.replace(/^(\[\d+\][+-]  )(Running|Stopped|Terminated) +/gm,
    (_,number,state)=>number+state.padEnd(24));
}
function start(saved){
  const prior=saved?(saved.prior||[]):(sheet?.plan||[]);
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
  $('#intro').textContent='# Fill in the '+sheet.questions.length+' missing commands. Use later output to work backward.';
  terminal.innerHTML=sheet.lines.map(line=>{
    const i=line.index;
    const blank=i!==undefined;
    const prompt='<span class="prompt"><span class="host">student@zoo:</span><span class="path">'+escapeHTML(line.cwd)+'</span><span class="dollar">$ </span></span>';
    const input=blank?'<textarea rows="1" data-i="'+i+'" aria-label="Command '+(i+1)+'" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" enterkeyhint="next" maxlength="420">'+escapeHTML(answers[i])+'</textarea><div class="mirror" aria-hidden="true"></div><span class="mark"></span>':escapeHTML(line.command);
    return '<div class="line'+(blank?' blank':'')+'" '+(blank?'id="line'+i+'"':'')+'><div class="command" style="--path-length:'+line.cwd.length+'">'+prompt+input+'</div>'+
      (line.output.length?'<div class="out">'+escapeHTML(formatOutput(line))+'</div>':'')+
      (blank?'<div class="reason"></div>':'')+'</div>';
  }).join('');
  terminal.querySelectorAll('textarea').forEach(drawEditor);
  refresh();persist();
  screenPane.scrollTop=0;
  window.scrollTo(0,0);
  if(matchMedia('(pointer:fine)').matches){
    const first=terminal.querySelector('textarea');
    first.focus({preventScroll:true});
    first.setSelectionRange(first.value.length,first.value.length);
    drawEditor(first);
  }
}
// The mirror gives each command its natural number of terminal rows. Native
// textareas retain selection, dictation, editing shortcuts, and screen reader support.
function drawEditor(input){
  const command=input.closest('.command');
  const mirror=command.querySelector('.mirror');
  const text=input.value,at=input.selectionStart;
  const active=input===document.activeElement&&input.selectionEnd===at;
  command.classList.toggle('editor-active',active);
  command.parentElement.classList.toggle('empty',!text);
  if(active){
    const point=document.createElement('span');
    point.className='point';
    point.textContent=text[at]||' ';
    mirror.replaceChildren(text.slice(0,at),point,text.slice(at+1));
  }else mirror.textContent=text;
  input.scrollTop=0;
}
terminal.addEventListener('focusin',event=>{
  if(event.target.matches('textarea'))drawEditor(event.target);
});
terminal.addEventListener('focusout',event=>{
  if(event.target.matches('textarea'))drawEditor(event.target);
});
document.addEventListener('selectionchange',()=>{
  const input=document.activeElement;
  if(input.matches('textarea')&&terminal.contains(input))drawEditor(input);
});
// Derive the window dimensions from the displayed character grid.
function dimensions(){
  const sample=document.createElement('span');
  sample.textContent='0000000000';
  sample.style.cssText='position:absolute;visibility:hidden;white-space:pre';
  screenPane.append(sample);
  const cell=sample.getBoundingClientRect();
  const css=getComputedStyle(screenPane);
  const w=screenPane.clientWidth-parseFloat(css.paddingLeft)-parseFloat(css.paddingRight);
  const h=screenPane.clientHeight-parseFloat(css.paddingTop)-parseFloat(css.paddingBottom);
  sample.remove();
  $('#geometry').textContent=' — '+Math.floor(10*w/cell.width)+'×'+Math.floor(h/parseFloat(css.lineHeight));
}
new ResizeObserver(dimensions).observe(screenPane);
function expandWindow(){
  const anchor=firstVisible();
  const old=anchor?.getBoundingClientRect().top-screenPane.getBoundingClientRect().top;
  const expanded=$('main').classList.toggle('expanded');
  const label=expanded?'Restore terminal':'Expand terminal';
  const button=$('#expand');
  button.setAttribute('aria-label',label);
  button.setAttribute('aria-pressed',expanded);
  button.title=label;
  button.querySelector('path').setAttribute('d',expanded?'M10 4v6H4m16 0h-6V4M4 14h6v6m4 0v-6h6':'M4 10V4h6M14 4h6v6M20 14v6h-6M10 20H4v-6');
  if(anchor)screenPane.scrollTop+=anchor.getBoundingClientRect().top-screenPane.getBoundingClientRect().top-old;
}
$('#expand').onclick=expandWindow;
$('.bar').ondblclick=e=>{if(!e.target.closest('button'))expandWindow()};
function firstVisible(){
  const top=screenPane.getBoundingClientRect().top;
  return [...terminal.querySelectorAll('.line')].find(row=>row.getBoundingClientRect().bottom>top);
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
    const input=row.querySelector('textarea');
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
  const view=screenPane.getBoundingClientRect();
  if(rect.bottom>view.bottom-60||rect.top<view.top+36){
    screenPane.scrollTop+=rect.top-view.top-view.height*.36;
  }
  drawEditor(el);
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
  const input=e.target;
  if(/[\r\n]/.test(input.value))input.value=input.value.replace(/[\r\n]+/g,' ');
  answers[i]=input.value;
  drawEditor(input);
  if(marks[i]||previous){marks[i]='';previous=null;refresh()}
  else if(!marks.some(Boolean)&&!message.querySelector('kbd'))message.innerHTML=shortcut;
  persist();
});
// Bash-style line editing. The cut buffer stays in this tab.
let cutText='';
terminal.addEventListener('keydown',event=>{
  const field=event.target;
  if(!field.matches('textarea')||!event.ctrlKey||event.metaKey||event.altKey||
     event.shiftKey||event.isComposing)return;
  const key=event.key.toLowerCase();
  if(!['a','e','u','k','y'].includes(key))return;
  // Keep the platform select-all shortcut outside macOS.
  if(key==='a'&&!/Mac/.test(navigator.platform))return;
  event.preventDefault();
  if(key==='a'||key==='e'){
    const at=key==='a'?0:field.value.length;
    field.setSelectionRange(at,at);
    drawEditor(field);
    return;
  }
  const from=key==='u'?0:field.selectionStart;
  const to=key==='k'?field.value.length:field.selectionEnd;
  if(key==='y'){
    if(!cutText)return;
    field.setRangeText(cutText.slice(0,field.maxLength-field.value.length+to-from),from,to,'end');
  }else{
    if(from===to)return;
    cutText=field.value.slice(from,to);
    field.setRangeText('',from,to,'end');
  }
  field.dispatchEvent(new Event('input',{bubbles:true}));
});
document.addEventListener('keydown',e=>{
  if(guide.open||e.isComposing)return;
  if(e.key==='Escape'&&$('main').classList.contains('expanded')){
    e.preventDefault();expandWindow();return;
  }
  if(e.key!=='Enter')return;
  if(e.metaKey||e.ctrlKey){e.preventDefault();check();return}
  if(e.target.dataset.i===undefined)return;
  e.preventDefault();
  const next=+e.target.dataset.i+(e.shiftKey?-1:1);
  if(next===answers.length)check();
  else focusAt(Math.max(0,next));
});
$('#check').onclick=check;
$('#show').onclick=()=>{
  const anchor=firstVisible();
  const old=anchor?.getBoundingClientRect().top;
  revealed=!revealed;refresh();persist();
  if(anchor)screenPane.scrollTop+=anchor.getBoundingClientRect().top-old;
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
