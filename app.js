'use strict';
const bank=[...FOUNDATIONS,...DISCOVERY,...ADVANCED,...CHALLENGE];
const topics=['Command line','Files & directories','Streams & filters','System information','Permissions','Shell & variables','Process control'];
const $=s=>document.querySelector(s);
const esc=v=>String(v??'').replace(/[&<>"']/g,k=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[k]));
const paths={
 practice:'M4 5h16v14H4z M8 9l3 3-3 3 M13 15h3',
 exam:'M9 5H5v16h14V5h-4 M9 3h6v4H9z M9 12h6 M9 16h4',
 guide:'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14',
 progress:'M5 20v-7 M12 20V4 M19 20V9',
 next:'M5 12h14m-6-6 6 6-6 6',prev:'M19 12H5m6-6-6 6 6 6',
 close:'M6 6l12 12 M6 18 18 6',check:'M4 12l5 5L20 6',list:'M9 6h12M9 12h12M9 18h12M3 6h1M3 12h1M3 18h1',
 hint:'M9 17c0-4-4-4-4-9a7 7 0 0 1 14 0c0 5-4 5-4 9z M10 21h4',
 eye:'M2 12Q12-4 22 12 12 28 2 12 M15 12a3 3 0 1 0-6 0 3 3 0 1 0 6 0',
 again:'M4 10a8 8 0 1 1 1 7 M4 4v6h6',
 down:'M6 9l6 6 6-6', time:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 7v5l3 2',
 save:'M5 12l4 4L19 6',shuffle:'M3 6h3c5 0 7 12 12 12h3l-3-3m3 3-3 3 M3 18h3q2 0 4-3m4-6q2-3 4-3h3l-3-3m3 3-3 3'
};
function icon(name){return '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+paths[name]+'"/></svg>'}
function btn(act,label,cls='',extra=''){return '<button class="'+cls+'" data-act="'+act+'" '+extra+'>'+label+'</button>'}
function title(text){return '<h2>'+esc(text)+'</h2>'}
function tag(p){return '<span class="tag">P'+p+' · '+topics[p]+'</span>'}
const pad=n=>('0'+n).slice(-2);
const key='zooshell-1';
let state={current:0,practice:{},exam:null,history:[],recall:{}};
try{Object.assign(state,JSON.parse(localStorage.getItem(key)||'{}'))}catch{}
function save(){try{localStorage.setItem(key,JSON.stringify(state))}catch{$('#save').textContent='Storage unavailable · session only'}}
let page,selected=0,filter='all',term='',guideP='all',recall=null,noticeTimer;
const dialog=$('dialog'),main=$('#main');
function toast(s){$('#notice').textContent=s;clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>$('#notice').textContent='',3200)}
function modal(name,html){
  dialog.innerHTML='<div class="dialogTop"><h2 id="dialogTitle">'+esc(name)+'</h2>'+btn('close',icon('close'),'square','aria-label="Close"')+'</div><div class="dialogBody">'+html+'</div>';
  if(!dialog.open)dialog.showModal();
  dialog.scrollTop=0;
}
function openPage(p){
  if(state.exam&&!state.exam.done&&p!=='exam'){toast('Submit or end your mock exam before switching tabs.');return}
  $('#notice').textContent='';page=p;selected=0;recall=null;dialog.close();
  render();scrollTo(0,0);
}
const blanks=id=>bank[id].lines.filter(Array.isArray);
const exam=()=>page==='exam'&&state.exam;
const current=()=>exam()?exam().ids[exam().pos]:state.current;

function data(id=current()){
  const dict=exam()?exam().responses:state.practice;
  return dict[id]??={a:['','','','',''],marks:[],help:[],seen:[],missed:[],};
}
const count=(arr,f=Boolean)=>arr.filter(f).length;
const correct=d=>count(d.marks,x=>x==='yes'||x==='self');
const finished=d=>d&&count(d.marks,x=>['yes','self','shown'].includes(x))===5;
const review=d=>d&&(d.missed.some(Boolean)||d.help.some(Boolean)||d.seen.some(Boolean)||d.marks.includes('no'));
const answered=d=>count(d.a,x=>x.trim());
function shuffle(a){a=a.slice();for(let i=a.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function render(){
  $('nav').innerHTML=[['practice','Practice'],['exam','Mock exam'],['guide','Command guide']].map(([p,l])=>btn(p,icon(p)+l,page===p?'on':'',page===p?'aria-current="page"':'')).join('');
  $('.progressLink').innerHTML=icon('progress')+'Progress';
  $('.progressLink').classList.toggle('on',page==='progress');
  $('h1').textContent=({practice:'Unix Trainer',exam:'Mock exam',guide:'Command guide',progress:'Your progress'})[page];
  $('.sky').classList.toggle('small',!!exam()&&!exam().done);
  if(page==='guide')guidePage();
  else if(page==='progress')progressPage();
  else if(page==='exam'&&!exam())setup();
  else if(exam()?.done&&exam().pos===-1)results();
  else exercise();
  save();
}
function prompt(cwd='~'){
  return '<span class="prompt"><b>student@zoo</b>:<i>'+esc(cwd)+'</i>$</span>';
}
function exercise(){
  const id=current(),t=bank[id],d=data(),e=exam();
  let i=-1;
  const html=t.lines.map(line=>{
    if(typeof line==='string'){
      const match=line.match(/^([~/][^$]*)?\$ (.*)$/);
      return match?'<div class="cmd">'+prompt(match[1])+' '+esc(match[2])+'</div>':'<div class="out">'+(esc(line)||'&nbsp;')+'</div>';
    }
    i++;
    const m=d.marks[i],locked=e?.done||m==='shown',status=m==='shown'?'Revealed':m==='yes'?'Correct':m==='self'?'Self-credited':m==='no'?'Check again':'';
    return '<div class="block '+(m||'')+'" id="block'+i+'"><div class="entry">'+prompt(line[3])+
      '<label><span>'+(i+1)+'</span><input aria-label="Command '+(i+1)+'" autocomplete="off" autocapitalize="off" spellcheck="false" autocorrect="off" maxlength="350" data-i="'+i+'" value="'+esc(d.a[i])+'" placeholder="Enter command…" '+(locked?'readonly':'')+'></label></div>'+
      (m?'<div class="feedback"><strong>'+status+'</strong> '+(m==='no'&&!e?esc(diagnosis(d.a[i],line)):esc(line[2]))+
       ((m==='shown'||e?.done||m==='self')?'<div>Model answer <code>'+esc(line[0][0])+'</code></div>':'')+
       (m==='no'||m==='self'?btn('compare-'+i,m==='self'?'Undo credit':'Compare answers','link'):'')+'</div>':'')+'</div>';
  }).join('');
  main.innerHTML='<section class="heading"><div>'+tag(t.p)+title(t.title)+'</div><div class="actions">'+
    (e?btn(e.done?'results':'overview',icon('list')+'Section '+(e.pos+1)+' of '+e.ids.length,'outline'):
    btn('picker',icon('list')+'Transcripts <span class="muted">'+pad(id+1)+' / '+bank.length+'</span>'+icon('down'),'outline')+btn('random',icon('shuffle'),'square outline','title="Random transcript" aria-label="Random transcript"'))+'</div></section>'+
    '<div class="columns"><section class="terminal"><div class="titlebar"><span class="lights"><i></i><i></i><i></i></span>student@zoo — bash<span></span></div><div class="screen">'+html+'</div></section><aside></aside></div>';
  side();updateSlots();
}
function side(){
  const d=data(),e=exam(),t=bank[current()],line=blanks(current())[selected];
  $('aside').innerHTML='<div class="card instructions"><h3>'+(e?'Exam instructions':'Your task')+'</h3><p>Fill in the missing commands from the transcript. '+esc(t.intro)+'</p>'+
  '<div class="divider"></div><div class="between"><h4>Commands</h4><span id="tally"></span></div><div class="slots"></div>'+
  (e?examControls():btn('check',icon('check')+'Check answers','primary full')+
   '<div class="pair">'+btn('hint',icon('hint')+'Hint','outline')+btn('reveal',icon('eye')+'Reveal','outline')+'</div>'+
   (d.help[selected]&&!d.marks[selected]?'<div class="tip"><strong>Hint '+(selected+1)+'</strong> '+esc(line[1])+'</div>':'')+
   '<div class="between sub"><span><kbd>Enter</kbd> Next blank</span>'+btn('reset','Restart','link')+'</div>')+'</div>'+
   (!e?'<div class="between pager">'+btn('prev',icon('prev')+'Previous','plain')+btn('next','Next transcript'+icon('next'),'plain')+'</div>':'');
  updateSlots();tick();
}
function updateSlots(){
  const d=data(),e=exam();
  const checked=d.marks.some(Boolean);
  $('#tally').textContent=checked?correct(d)+' / 5 correct':answered(d)+' / 5 filled';
  $('.slots').innerHTML=d.a.map((a,i)=>btn('focus-'+i,(i+1),[d.marks[i]||(a.trim()?'filled':''),selected===i?'active':''].join(' '),'aria-label="Go to command '+(i+1)+'"')).join('');
  if(e&&!e.done)$('#answered').textContent=e.ids.reduce((n,id)=>n+answered(data(id)),0)+' of '+e.ids.length*5+' filled';
}
function focusBlank(i,scroll=true){
  selected=i;
  const input=$('[data-i="'+i+'"]');
  if(!input)return;
  input.focus({preventScroll:true});side();
  if(scroll)input.scrollIntoView({block:'center',behavior:'instant'});
}
function check(id=current(),final=false){
  const d=data(id);
  blanks(id).forEach((b,i)=>{
    if(['shown','self'].includes(d.marks[i]))return;
    if(!d.a[i].trim()&&!final)return;
    d.marks[i]=accepted(d.a[i],b)?'yes':'no';
    if(d.marks[i]==='no')d.missed[i]=true;
  });
}
function checkPractice(){
  const d=data();
  if(!answered(d)){toast('Type a command first.');focusBlank(0);return}
  check();
  if(finished(d))d.completed=Date.now();
  const i=d.a.findIndex((a,j)=>!['yes','shown','self'].includes(d.marks[j]));
  selected=i===-1?0:i;render();
  if(i!==-1)focusBlank(i);
  else {toast(correct(d)+' / 5 correct · Transcript complete');$('.heading').scrollIntoView({block:'start'})}
}
function compare(i){
  const d=data(),b=blanks(current())[i];
  if(d.marks[i]==='self'){d.marks[i]='no';syncScore();render();return}
  modal('Compare command '+(i+1),'<p>Your answer</p><pre>'+esc(d.a[i]||'(blank)')+'</pre><p>Accepted examples</p><pre>'+esc(b[0].slice(0,6).join('\n'))+'</pre><p>'+esc(b[2])+'</p><p>Other solutions may work. Give yourself credit only if your command also meets the instructions and preserves the later output.</p>'+ (d.a[i].trim()?btn('credit-'+i,'Count as equivalent','primary'):''));
  d.seen[i]=true;save();
}
function pick(id){
  state.current=id;openPage('practice');
}
function topicOptions(chosen,includeZero=false){
  return '<option value="all">All principles</option>'+topics.map((v,i)=>!i&&!includeZero?'':'<option value="'+i+'" '+(String(i)===chosen?'selected':'')+'>P'+i+' · '+v+'</option>').join('');
}
function picker(){
  modal('Choose a transcript','<select id="filter" aria-label="Filter transcripts">'+topicOptions(filter)+'</select><div class="choices">'+bank.map((t,id)=>{
    const d=state.practice[id];
    return filter!=='all'&&t.p!==Number(filter)?'':btn('pick-'+id,'<span class="num">'+pad(id+1)+'</span><span>'+esc(t.title)+'<small>P'+t.p+' · '+topics[t.p]+'</small></span><small>'+(finished(d)?correct(d)+'/5 correct':d&&answered(d)?answered(d)+'/5 filled':'')+'</small>'+icon('next'),'choice');
  }).join('')+'</div>');
}

function setup(){
  main.innerHTML='<section class="setup card">'+title('Build a mock exam')+
  '<p>Reconstruct missing commands in linked transcripts. Choose the review set for one transcript from each of Parts 3–6 linked in Yale’s final review. Or select any combination below. Hints and grading stay hidden.</p>'+
  '<div class="between preset"><h3>Principles</h3>'+btn('reviewset','Select review set (P3–6)','link')+'</div><div class="topicGrid">'+topics.map((v,i)=>i?'<label><input type="checkbox" name="topic" value="'+i+'" checked> P'+i+' · '+v+'</label>':'').join('')+'</div>'+
  '<div class="pair"><label>Length<select id="length">'+[2,3,4,6].map(n=>'<option value="'+n+'" '+(n===3?'selected':'')+'>'+n+' transcripts · '+(5*n)+' blanks</option>').join('')+'</select></label>'+
  '<label>Timer<select id="timer"><option value="0">Count up</option><option value="10">10 minutes</option><option value="15">15 minutes</option><option value="20">20 minutes</option><option value="30">30 minutes</option></select></label></div>'+
  '<p class="muted">One point per command. Countdown exams submit at zero, even if you leave the page. Printed exams put the key on separate pages at the end. These are practice settings, not official Yale timings or weights.</p>'+
  '<div class="actions">'+btn('start','Start exam'+icon('next'),'primary')+btn('paper','Print exam + key','outline')+'</div>'+'</section>';
}
function start(paper=false){
  const groups=[...document.querySelectorAll('[name=topic]:checked')].map(el=>
    shuffle(bank.map((t,id)=>id).filter(id=>bank[id].p===+el.value)).sort((a,b)=>exposure(a)-exposure(b)));
  const n=+$('#length').value;
  if(groups.flat().length<n){toast('Select more topics or a shorter exam. Only '+groups.flat().length+' transcripts available.');return}
  const ids=[];
  while(ids.length<n){
    const batch=shuffle(groups.filter(g=>g.length)).sort((a,b)=>exposure(a[0])-exposure(b[0]));
    for(const g of batch)if(ids.length<n)ids.push(g.shift());
  }
  if(paper){printExam(ids);return}
  state.exam={ids,pos:0,responses:{},start:Date.now(),limit:+$('#timer').value*60,done:false};
  openPage('exam');
}
function exposure(id){
  return state.history.filter(h=>h.ids.includes(id)).length*2+(state.practice[id]&&answered(state.practice[id])?1:0)
}
function duration(seconds){return Math.floor(seconds/60)+':'+pad(seconds%60)}
function tick(){
  const e=exam();
  if(!e||e.done)return;
  const elapsed=Math.max(0,Math.floor((Date.now()-e.start)/1000));
  if(e.limit&&elapsed>=e.limit){submit(true);return}
  if($('#clock'))$('#clock').textContent=duration(e.limit?e.limit-elapsed:elapsed);
}
function examControls(){
  const e=exam();
  return (e.done?btn('results','View results','primary full'):
    '<div class="between time"><span>'+icon('time')+'<b id="clock"></b></span><small id="answered"></small></div>')+
    '<div class="pair">'+btn('prev',icon('prev')+'Back','outline',e.pos===0?'disabled':'')+btn('next','Next'+icon('next'),'outline',e.pos===e.ids.length-1?'disabled':'')+'</div>'+
    (e.done?'':btn('submit','Submit exam','primary full')+btn('discard','End without grading','plain full'));
}
function sections(){
  const e=exam();
  return '<div class="choices">'+e.ids.map((id,i)=>btn('section-'+i,'<span class="num">'+pad(i+1)+'</span><span>'+esc(bank[id].title)+'<small>'+topics[bank[id].p]+'</small></span><small>'+(e.done?correct(data(id))+'/5 correct':answered(data(id))+'/5 filled')+'</small>'+icon('next'),'choice')).join('')+'</div>';
}
function submit(timeout=false){
  const e=exam();
  if(!e||e.done)return;
  e.done=true;
  e.seconds=timeout?e.limit:Math.floor((Date.now()-e.start)/1000);
  e.timeout=timeout;
  e.ids.forEach(id=>check(id,true));
  state.history.unshift({ids:e.ids,date:Date.now(),seconds:e.seconds});
  state.history=state.history.slice(0,50);
  syncScore();e.pos=-1;openPage('exam');
}
function syncScore(){
  const e=exam();
  if(!e?.done)return;
  const record=state.history[0];
  record.scores=e.ids.map(id=>correct(data(id)));
  record.manual=e.ids.reduce((n,id)=>n+count(data(id).marks,m=>m==='self'),0);
  record.score=record.scores.reduce((n,v)=>n+v,0);
  record.review=e.ids.map(id=>data(id).marks.map((m,i)=>m==='no'?i:-1).filter(i=>i!==-1));
  save();
}
function results(){
  const h=state.history[0],e=exam();
  main.innerHTML='<div class="setup card"><div class="eyebrow">'+(e.timeout?'TIME IS UP':'EXAM COMPLETE')+'</div>'+title(h.score+' / '+e.ids.length*5+' correct')+
  '<p>'+duration(e.seconds)+' elapsed · '+h.manual+' self-credited. Open a section to compare your answers with the worked solutions.</p>'+sections()+btn('newexam','New mock exam','primary')+' '+btn('progress','Review progress','outline')+'</div>';
}
function guidePage(){
  main.innerHTML='<section class="tools"><input type="search" id="search" aria-label="Search guide" placeholder="Search commands, examples or concepts…" value="'+esc(term)+'"><select id="guideP" aria-label="Filter by principle">'+topicOptions(guideP,true)+'</select>'+btn('recall','Quick recall'+icon('next'),'primary')+'</section><div id="guideList"></div>';
  listGuide();
}
function matches(){
  return GUIDE.filter(([p,k,m,x])=>(guideP==='all'||p===+guideP)&&[k,m,x].some(s=>s.toLowerCase().includes(term.trim().toLowerCase())));
}
function listGuide(){
  const list=matches();
  $('#guideList').innerHTML='<p class="muted">'+list.length+' entries · Examples use Bash on Linux. Click a principle to open Yale’s notes.</p>'+topics.map((t,i)=>{
    const entries=list.filter(([p])=>p===i);
    return entries.length?'<h3><a target="_blank" rel="noopener" href="https://zoo.cs.yale.edu/classes/cs201/UNIX.html#part'+i+'">P'+i+' · '+t+' ↗</a></h3><div class="card guideRows">'+entries.map(([,k,m,x])=>'<div><code>'+esc(k)+'</code><span>'+esc(m)+'</span><code>'+esc(x)+'</code></div>').join('')+'</div>':'';
  }).join('');
}
function beginRecall(){
  const list=shuffle(matches()).sort((a,b)=>(state.recall[a[1]]||0)-(state.recall[b[1]]||0)).slice(0,10);
  if(!list.length){toast('Change your search to include some commands.');return}
  recall={list,i:0,n:0};showCard();
}
function showCard(revealed=false){
  const r=recall;
  if(r.i===r.list.length){
    modal('Round complete',title(r.n+' / '+r.i+' remembered')+'<p>Missed commands get priority in future rounds.</p>'+btn('recall','Another round','primary'));return
  }
  const [p,k,m,x]=r.list[r.i];
  modal('Quick recall · '+(r.i+1)+' / '+r.list.length,tag(p)+'<p class="question">'+esc(m)+'</p>'+
    (revealed?'<h2><code>'+esc(k)+'</code></h2><pre>'+esc(x)+'</pre><div class="pair">'+btn('miss','Study again','outline')+btn('know','Got it','primary')+'</div>':btn('flip','Show command','primary')));
}
function progressPage(){
  const done=bank.filter((t,i)=>finished(state.practice[i])).length;
  const latest=new Map();
  for(const h of state.history)h.ids.forEach((id,i)=>{if(!latest.has(id))latest.set(id,{score:h.scores[i],date:h.date})});
  const needs=bank.map((t,id)=>id).filter(id=>review(state.practice[id])||(latest.get(id)?.score<5&&(!finished(state.practice[id])||(state.practice[id].completed||0)<latest.get(id).date)));
  main.innerHTML='<div class="stats">'+[['Transcripts finished',done+' / '+bank.length],['Mock exams',state.history.length],['Recall cards learned',count(Object.values(state.recall),n=>n>0)+' / '+GUIDE.length]].map(([l,n])=>'<div class="card">'+l+title(n)+'</div>').join('')+'</div>'+
   '<div class="columns"><section class="card report">'+title('Practice by principle')+'<p>Correct commands in your current practice attempts. Revealed answers earn no points.</p>'+topics.map((t,i)=>{
     if(!i)return '';
     const ids=bank.map((q,j)=>j).filter(id=>bank[id].p===i);
     const n=ids.reduce((a,id)=>a+(state.practice[id]?correct(state.practice[id]):0),0);
     return btn('topic-'+i,'<div class="between"><span>P'+i+' · '+t+'</span><span>'+n+' / '+ids.length*5+'</span></div><progress max="'+ids.length*5+'" value="'+n+'"></progress>','topic');
   }).join('')+'</section><section class="card report"><h3>Review queue</h3><p>Revisit mistakes, hints and revealed answers. A clean practice run clears a transcript.</p>'+
   (needs.length?needs.map(id=>btn('retry-'+id,esc(bank[id].title)+icon('next'),'choice')).join(''):'<p>No transcripts to revisit yet.</p>')+'</section></div>'+
   '<section class="card report history">'+title('Mock exam history')+(state.history.length?state.history.map((h,j)=>'<div class="between"><span>'+new Date(h.date).toLocaleString()+' · '+duration(h.seconds)+'</span><strong>'+h.score+' / '+h.ids.length*5+'</strong>'+(j===0&&state.exam?.done?btn('exam','Review','outline'):'')+'</div>').join(''):'<p>No exams submitted yet.</p>')+'</section>';
}

function printExam(ids){
  document.getElementById('paper')?.remove();
  const paper=document.createElement('div');
  paper.id='paper';
  const code=ids.map(i=>pad(i+1)).join('–');
  function sheet(id,pos,key){
    const t=bank[id];
    let n=0;
    const body=key?blanks(id).map(([answers,hint,why],i)=>
      '<section><b>'+(i+1)+'. <code>'+esc(answers[0])+'</code></b><p>'+esc(why)+'</p></section>').join(''):
      '<div class="paperLines">'+t.lines.map(line=>Array.isArray(line)?
        '<div class="writeIn"><b>'+(++n)+'</b> '+esc(line[3]||'~')+'$ <span></span></div>':
        '<div>'+esc(line||' ')+'</div>').join('')+'</div>';
    return '<article><div class="between"><strong>ZooShell &nbsp; / &nbsp; CS 201</strong><span>Form '+code+' &nbsp; · &nbsp; '+(key?'Key':'Section')+' '+(pos+1)+' of '+ids.length+'</span></div>'+
      title(t.title)+'<p>'+(key?'One possible solution per blank. Award one point for any command that fits the evidence and instructions.':'Fill in each missing command. Assume Bash on Linux. '+esc(t.intro))+'</p>'+body+'</article>';
  }
  paper.innerHTML=[false,true].map(key=>ids.map((id,i)=>sheet(id,i,key)).join('')).join('');
  document.body.append(paper);
  document.body.classList.add('printing');
  const cleanup=()=>{paper.remove();document.body.classList.remove('printing')};
  window.addEventListener('afterprint',cleanup,{once:true});
  window.print();
}
function about(){
  modal('Course sources & grading','<p>Original practice for Yale CS 201 / CPSC 2010, Fall 2026. This is an independent study tool.</p>'+
    '<p>The <a href="https://zoo.cs.yale.edu/classes/cs201/fall_2026/lectures/1211.html" target="_blank" rel="noopener">December 11 final review</a> specifies Unix through Principle 6. The <a href="https://zoo.cs.yale.edu/classes/cs201/UNIX.html" target="_blank" rel="noopener">Unix guide</a> supplies the command list. Principle 0 covers the prompt and shortcuts. The transcript bank covers Principles 1–6.</p>'+
    '<p>The model is the separate redacted transcript practice linked from that review. The practice final PDF has no Unix section. Exam lengths and points here are study choices.</p>'+
    '<p>'+[3,4,5,6].map(n=>'<a target="_blank" rel="noopener" href="https://zoo.cs.yale.edu/classes/cs201/fall_2026/lectures/UNIXPart'+n+'.redacted">Part '+n+' ↗</a>').join(' &nbsp; ')+'</p>'+
    '<h3>How answers count</h3><p>Enter one command or pipeline per blank. Use the output as evidence, not as text to echo back. Assume Bash on Linux with default settings, simplified spacing and simulated machine details. Read the whole transcript first. Each blank is graded independently.</p>'+
    '<p>Nothing runs on your Mac. A text checker recognizes curated alternatives and common syntax variations. If it misses a valid solution, compare it with the key and mark it equivalent. Practice hints are free. Revealed answers are unscored.</p>'+
    '<p>Practice, the latest exam and up to 50 scores stay in this browser on this device. No account or network is required.</p>');
}
function move(step){
  const e=exam();
  if(e){e.pos=Math.max(0,Math.min(e.ids.length-1,e.pos+step));openPage('exam')}
  else pick((current()+step+bank.length)%bank.length)
}
function restart(id){
  delete state.practice[id];pick(id)
}
function act(action){
  const [cmd,arg]=action.split('-'),n=+arg,e=exam();
  switch(cmd){
    case 'close':dialog.close();break;
    case 'about':about();break;
    case 'practice':case 'exam':case 'guide':case 'progress':openPage(cmd);break;
    case 'reviewset':
      document.querySelectorAll('[name=topic]').forEach(cb=>cb.checked=+cb.value>=3);
      $('#length').value='4';break;
    case 'start':start();break;
    case 'paper':start(true);break;
    case 'newexam':state.exam=null;openPage('exam');break;
    case 'discard':modal('End this exam?','<p>Your unsubmitted answers will be lost.</p>'+btn('newexam','End exam','primary')+btn('close','Keep working','plain'));break;
    case 'overview':modal('Exam sections',sections());break;
    case 'submit':{
      const missing=e.ids.reduce((sum,id)=>sum+5-answered(data(id)),0);
      modal('Submit exam?', '<p>'+(missing?missing+' unanswered. Blank commands earn no credit.':'All commands filled.')+' Your answers will be locked for review.</p>'+btn('finish','Submit & grade','primary')+btn('close','Keep working','plain'));break
    }
    case 'finish':submit();break;
    case 'results':e.pos=-1;openPage('exam');break;
    case 'section':e.pos=n;openPage('exam');break;
    case 'picker':filter='all';picker();break;
    case 'topic':filter=arg;picker();break;
    case 'pick':pick(n);break;
    case 'random':pick(shuffle(bank.map((t,i)=>i).filter(id=>id!==current())).sort((a,b)=>exposure(a)-exposure(b))[0]);break;
    case 'prev':case 'next':move(cmd==='next'?1:-1);break;
    case 'focus':focusBlank(n);break;
    case 'check':checkPractice();break;
    case 'hint':{
      const d=data();
      if(d.marks[selected]){toast('See the feedback under command '+(selected+1)+'.');break}
      d.help[selected]=true;save();side();break
    }
    case 'reveal':modal('Reveal answers?', '<p>Revealed commands won’t earn points. Already correct answers keep their credit.</p>'+btn('showone','Command '+(selected+1),'primary')+btn('showall','All remaining','outline'));break;
    case 'showone':case 'showall':{
      dialog.close();const d=data();
      blanks(current()).forEach((b,i)=>{
        if((cmd==='showall'||i===selected)&&!['yes','self'].includes(d.marks[i])){
          d.marks[i]='shown';d.seen[i]=true;
        }
      });render();focusBlank(selected);break
    }
    case 'reset':case 'retry':{
      const id=cmd==='retry'?n:current();
      if(!state.practice[id]||(!answered(state.practice[id])&&!state.practice[id].seen.some(Boolean)))restart(id);
      else modal('Restart this transcript?', '<p>This clears the practice answers for '+esc(bank[id].title)+'. Mock exam scores stay saved.</p>'+btn('restart-'+id,'Restart','primary')+btn('close','Cancel','plain'));break
    }
    case 'restart':restart(n);break;
    case 'compare':compare(n);break;
    case 'credit':data().marks[n]='self';syncScore();dialog.close();render();break;
    case 'recall':beginRecall();break;
    case 'flip':showCard(true);break;
    case 'miss':case 'know':{
      const k=recall.list[recall.i][1];
      state.recall[k]=cmd==='know'?(Math.max(0,state.recall[k]||0)+1):-1;
      if(cmd==='know')recall.n++;
      recall.i++;save();showCard();break
    }
  }
}
document.addEventListener('click',event=>{
  const button=event.target.closest('[data-act]');
  if(button)act(button.dataset.act);
  if(event.target.closest('.brand')){event.preventDefault();openPage('practice')}
});
document.addEventListener('focusin',event=>{
  const input=event.target;
  if(input.dataset.i!==undefined&&selected!==+input.dataset.i){selected=+input.dataset.i;side()}
});
document.addEventListener('input',event=>{
  const input=event.target;
  if(input.id==='search'){term=input.value;listGuide();return}
  if(input.dataset.i===undefined||input.readOnly)return;
  const d=data(),i=+input.dataset.i;
  d.a[i]=input.value;d.marks[i]='';d.completed=0;
  input.closest('.block').className='block';
  input.closest('.block').querySelector('.feedback')?.remove();
  updateSlots();save();
});
document.addEventListener('change',event=>{
  if(event.target.id==='guideP'){guideP=event.target.value;listGuide()}
  if(event.target.id==='filter'){filter=event.target.value;picker();$('#filter').focus()}
});
document.addEventListener('keydown',event=>{
  if(event.key!=='Enter'||event.target.dataset.i===undefined||event.isComposing)return;
  event.preventDefault();
  if(event.shiftKey)focusBlank((selected+4)%5);
  else if(selected===4&&!exam())checkPractice();
  else if(selected===4&&exam()?.pos<exam()?.ids.length-1)move(1);
  else focusBlank((selected+1)%5);
});
drawCampus($('#campus'));
$('#save').innerHTML=icon('check')+' Saved in this browser';
openPage(state.exam&&!state.exam.done?'exam':'practice');
setInterval(tick,500);
document.addEventListener('visibilitychange',tick);
