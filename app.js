'use strict';
const $=selector=>document.querySelector(selector);
const escapeHTML=value=>String(value??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
const topics=['Command line','Files & paths','Streams & filters','System information','Permissions','Shell & variables','Processes'];
const storage='zooshell-transcript-2';
const terminal=$('#terminal');
const screenPane=$('#screen');
const message=$('#message');
const guide=$('#guideDialog');
const options=$('#options');
let batch,sheet,answers,marks,revealed,previous=null,undoTimer;
function persist(){
  Object.assign(batch.items[batch.pos],{answers,marks,revealed});
  try{localStorage.setItem(storage,JSON.stringify(batch))}catch{}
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
  // Keep in-progress transcripts from the single-test version.
  batch=saved?.items?saved:saved?.seed!=null?{items:[saved],pos:0,deck:[]}:newSet(12,1);
  const total=batch.items.length;
  $('#testNav').hidden=total===1;
  $('.lights').hidden=total>1;
  $('#testIndex').replaceChildren(...batch.items.map((_,i)=>new Option('Test '+(i+1)+' of '+total,i)));
  $('#newLabel').textContent=total>1?'New set':'New test';
  displayTest();
}
function displayTest(){
  const saved=batch.items[batch.pos];
  sheet=generate(saved.seed,saved.prior,saved.settings);
  batch.recent=remember(batch.recent||[],sheet);
  answers=saved?.answers||sheet.questions.map(()=>'');
  marks=sheet.questions.map((q,i)=>saved?.marks?.[i]&&answers[i]?.trim()
    ?(accepted(answers[i],q)?'yes':'no'):'');
  revealed=saved?.revealed||false;
  const count=sheet.questions.length,total=batch.items.length;
  const blanks=count===1?'1 blank':count+' blanks';
  $('#sizeLabel').textContent=total>1?total+' tests':blanks;
  $('#size').setAttribute('aria-label','Practice size, '+total+(total===1?' test, ':' tests, ')+blanks+' per test');
  $('#testIndex').value=batch.pos;
  $('#prevTest').disabled=batch.pos===0;
  $('#nextTest').disabled=batch.pos===total-1;
  const level=sheet.course?LEVELS[sheet.level]:'Saved test';
  $('#task').textContent='# '+level+' · '+blanks+(sheet.course?' without echo':'');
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
$('.bar').ondblclick=e=>{if(!e.target.closest('button,select'))expandWindow()};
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
    if(result==='no'&&!revealed)input.setAttribute('aria-describedby','clue'+i);
    else input.removeAttribute('aria-describedby');
    if(revealed){
      box.innerHTML='<code>'+escapeHTML(q.answers[0])+'</code><div>'+escapeHTML(q.why)+'</div>';
    }else if(result==='no'){
      box.innerHTML='<div class="clue" id="clue'+i+'">Clue · '+escapeHTML(clueFor(answers[i],q))+'</div><details><summary>Compare answer</summary><code>'+escapeHTML(q.answers[0])+'</code><div>'+escapeHTML(q.why)+'</div><small>Other valid shell commands may work too.</small></details>';
    }else box.replaceChildren();
    if(result)tried++;
    if(result==='yes')right++;
  });
  $('#show').textContent=revealed?'Hide answers':'Show answers';
  $('#show').setAttribute('aria-pressed',revealed);
  if(previous)message.innerHTML=$('#newLabel').textContent+' <button id="undo">Undo</button>';
  else if(tried)message.textContent=right+' / '+sheet.questions.length+' matched'+(tried<sheet.questions.length?' · '+(sheet.questions.length-tried)+' unchecked':'');
  else message.textContent='';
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
function next(count,total){
  clearTimeout(undoTimer);
  const changed=count!==sheet.questions.length||total!==batch.items.length;
  previous=changed||batch.items.some(item=>item.answers?.some(a=>a.trim()))?batch:null;
  start(newSet(count,total,sheet.plan,sheet.level,batch.deck,batch.recent));
  undoTimer=setTimeout(()=>{if(previous){previous=null;refresh()}},15000);
}
function jump(pos){
  if(pos<0||pos>=batch.items.length||pos===batch.pos)return;
  batch.pos=pos;
  displayTest();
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
  else if(message.textContent&&!marks.some(Boolean))message.textContent='';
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
  if(guide.open||options.open||e.isComposing)return;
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
$('#new').onclick=()=>next(sheet.questions.length,batch.items.length);
$('#prevTest').onclick=()=>jump(batch.pos-1);
$('#nextTest').onclick=()=>jump(batch.pos+1);
$('#testIndex').onchange=event=>jump(+event.target.value);
function setCount(input,number){
  const presets=[...input.parentElement.querySelectorAll('button')];
  for(const button of presets){
    button.setAttribute('aria-pressed',number===+button.textContent);
  }
  input.required=!presets.some(button=>+button.textContent===number);
  if(number!==undefined)input.value=input.required?number:'';
}
function readCount(input){
  const selected=input.parentElement.querySelector('[aria-pressed="true"]');
  return selected?+selected.textContent:input.valueAsNumber;
}
$('#size').onclick=()=>{
  setCount($('#testCount'),batch.items.length);
  setCount($('#blankCount'),sheet.questions.length);
  options.showModal();
};
$('#closeOptions').onclick=()=>options.close();
$('#sizes').oninput=event=>setCount(event.target);
$('#sizes').onclick=event=>{
  const preset=event.target.closest('.counts button');
  if(!preset)return;
  setCount(preset.parentElement.querySelector('input'),+preset.textContent);
};
$('#sizes').onsubmit=event=>{
  event.preventDefault();
  options.close();
  next(readCount($('#blankCount')),readCount($('#testCount')));
};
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
for(const dialog of [guide,options])dialog.addEventListener('click',event=>{
  if(event.target!==dialog)return;
  const r=dialog.getBoundingClientRect();
  if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)dialog.close();
});
let current;
try{current=JSON.parse(localStorage.getItem(storage))}catch{}
try{
  // Only refresh untouched sets from older builds. A saved answer always
  // reopens beside the transcript it was written for.
  const old=current?.items||(current?[current]:[]);
  if(old.length&&old[0].settings?.examVersion!==2&&!old.some(t=>t.answers?.some(a=>a.trim()))){
    const item=old[current.pos||0];
    const last=generate(item.seed,item.prior,item.settings);
    current=newSet(old[0].settings?.count||12,old.length,last.plan,last.level,[],[signature(last)]);
  }
  start(current);
}catch{start()}
guide.addEventListener('keydown',event=>{
  if(event.key==='Escape'){event.preventDefault();guide.close()}
});
