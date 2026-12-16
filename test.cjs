const fs=require('node:fs');
const vm=require('node:vm');
const assert=require('node:assert/strict');
const src=['guide','grade','practice','transcript','generator'].map(n=>fs.readFileSync(__dirname+'/'+n+'.js','utf8')).join('\n');
const {generate,accepted,runFilters,GUIDE,drawLevels,complexity,newSet,signature,remember,PRACTICE_GROUPS}=vm.runInNewContext(
  src+'\n({generate,accepted,runFilters,GUIDE,drawLevels,complexity,newSet,signature,remember,PRACTICE_GROUPS})',{crypto:require('node:crypto').webcrypto});
const plans=new Set(),lengths=new Set(),commands=new Set();
let last=[],total=0,streams=0;
for(let i=0;i<3000;i++){
  const s=generate(i,last);
  assert.ok(s.plan.every((item,j)=>item!==last[j]));
  assert.equal(JSON.stringify(s),JSON.stringify(generate(i,last)));
  plans.add(s.plan.join(''));
  last=s.plan;
  assert.ok(s.questions.length>=12&&s.questions.length<=15);
  lengths.add(s.questions.length);
  let index=0;
  for(const line of s.lines){
    assert.ok(line.cwd.startsWith('~/cs201'));
    assert.ok(line.output.every(l=>typeof l==='string'&&!l.includes('undefined')));
    if(line.command)continue;
    assert.equal(line.index,index++);
    const q=s.questions[line.index];
    assert.ok(q.why.length>15);
    total++;
    if(q.stream)streams++;
    for(const a of q.answers){
      commands.add(a);
      assert.ok(accepted(a,q),a);
    }
    assert.ok(!accepted('',q));
    assert.ok(!accepted('echo test',q));
    assert.ok(!accepted(q.answers[0]+' ; echo extra',q));
    assert.ok(!accepted("cat '",q));
  }
  assert.equal(index,s.questions.length);
}
assert.equal(plans.size,336);
assert.equal(lengths.size,4);
const f={in:['ash','elm','ash','oak']};
function match(a,b){
 const q={answers:[a],stream:{input:f,expected:runFilters(a,f)}};
 assert.ok(q.stream.expected);
 return accepted(b,q);
}
assert.ok(match('sort -u in > out','cat in | sort | uniq >out'));
assert.ok(match("grep '^a..$' in | wc -l","grep -c '^a..$' < in"));
assert.ok(match('head -n 3 in | tail -n 2',"sed -n '2,3p' in"));
assert.ok(!match('sort in | tee copy','sort in > copy'));
assert.ok(!match('sort in > in2','sort in > elsewhere'));
assert.ok(!match('head -1 in >> in2','head -1 in > in'));
assert.ok(!match('sort -u in','uniq in'));
assert.ok(!match('cat in','cat in | tee extra'));
assert.equal(runFilters('cat /etc/passwd',f),null);
assert.ok(!accepted('chmod 755 test',{mode:{file:'test',from:'640',to:'740'}}));
assert.ok(accepted('chmod u+x test',{mode:{file:'test',from:'640',to:'740'}}));
assert.ok(!accepted("echo '$?'",{answers:['echo $?']}));
assert.ok(accepted('echo "$?"',{answers:['echo $?']}));
assert.equal(GUIDE.length,new Set(GUIDE.map(row=>row[1])).size);
console.log('3000 sessions,',plans.size,'combinations,',total,'blanks,',streams,'simulated pipelines and',GUIDE.length,'guide entries passed.');

// Check the size, grading and difficulty of the adjustable generator separately
// from the compatibility tests for pre-existing saved transcripts above.
const score=[0,0,0,0],pipes=[0,0,0,0],sizes=new Set();
let adjustable=0;
for(let i=0;i<2400;i++){
  const count=i%24+1,level=Math.floor(i/24)%4;
  const settings={count,level};
  const s=generate(i,last,settings);
  assert.equal(s.level,level);
  assert.equal(s.questions.length,count);
  assert.equal(new Set(s.questions.map(q=>q.stage)).size,Math.ceil(count/4));
  assert.ok(s.plan.every((p,j)=>p!==last[j]));
  assert.equal(JSON.stringify(s),JSON.stringify(generate(i,last,settings)));
  sizes.add(count);
  last=s.plan;
  let index=0;
  for(const line of s.lines){
    assert.ok(line.output.every(l=>typeof l==='string'&&!l.includes('undefined')));
    if(line.command)continue;
    assert.equal(line.index,index++);
    const q=s.questions[line.index];
    assert.ok(q.why.length>15);
    assert.equal(q.stage,line.stage);
    for(const a of q.answers)assert.ok(accepted(a,q),a);
    assert.ok(!accepted('',q));
    assert.ok(!accepted(q.answers[0]+' ; echo extra',q));
    assert.ok(q.answers[0].split('|').length<=3);
    score[level]+=complexity(q);
    if(q.answers[0].includes('|'))pipes[level]++;
    adjustable++;
  }
  assert.equal(index,count);
}
assert.equal(sizes.size,24);
assert.ok(score.every((v,i)=>!i||v>score[i-1]));
assert.ok(pipes.every((v,i)=>!i||v>pipes[i-1]));
assert.ok(pipes.reduce((n,x)=>n+x,0)<adjustable*.2);
for(const [length,distribution] of [[8,[1,3,3,1]],[12,[1,4,5,2]],[16,[2,5,7,2]],[20,[2,7,8,3]]]){
  for(let i=0;i<40;i++){
    const levels=drawLevels(length,i%4);
    assert.notEqual(levels[0],i%4);
    assert.ok(levels.every((l,j)=>l!==levels[j-1]));
    assert.deepEqual([0,1,2,3].map(l=>levels.filter(x=>x===l).length),distribution);
  }
}
let deck=[],prior=[],previous;
const distribution=[0,0,0,0];
for(let i=0;i<20;i++){
  const set=newSet(12,1,prior,previous,deck);
  const item=set.items[0];
  assert.notEqual(item.settings.level,previous);
  previous=item.settings.level;
  distribution[previous]++;
  prior=generate(item.seed,item.prior,item.settings).plan;
  deck=set.deck;
}
assert.deepEqual(distribution,[2,7,8,3]);
for(const bad of [0,1.5,25,NaN])assert.throws(()=>generate(1,[],{count:bad,level:0}));
for(const bad of [0,1.5,51,NaN])assert.throws(()=>newSet(12,bad));
console.log('2400 adjustable tests,',adjustable,'blanks, all sizes, difficulty mix and single-test draws passed.');

// The current course generator has a deliberately lower ceiling. Each blank
// can be solved with a single short command like the sample final.
const forms=new Set(),topics=new Set();
const needsRedirection=[0,0,0,0],totals=[0,0,0,0];
last=[];
for(let i=0;i<2400;i++){
  const count=1+i%24,level=Math.floor(i/24)%4,settings={style:'course',count,level};
  const s=generate(i,last,settings);
  assert.equal(s.questions.length,count);
  assert.equal(s.plan.length,Math.ceil(count/3));
  assert.ok(s.plan.every((topic,j)=>topic!==last[j]));
  assert.equal(new Set(s.plan).size,s.plan.length);
  assert.equal(JSON.stringify(generate(i,last,settings)),JSON.stringify(s));
  for(const t of s.plan)topics.add(t);
  if(count===12)forms.add(s.plan.join());
  let next=0;
  for(const line of s.lines){
    assert.ok(line.cwd.startsWith('~/cs201'));
    assert.ok(line.output.every(value=>typeof value==='string'&&!value.includes('undefined')));
    if(line.command)continue;
    assert.equal(line.index,next++);
    const q=s.questions[line.index];
    assert.equal(q.stage,line.stage);
    assert.ok(q.why.length>12);
    const key=q.answers[0];
    assert.doesNotMatch(key,/^echo\b|[|;`]|\$\(|2>|&&/);
    assert.ok(key.length<=40,key);
    assert.ok(!accepted('echo student',q));
    assert.ok(!accepted(key+' ; extra',q));
    for(const ans of q.answers)assert.ok(accepted(ans,q),ans);
    totals[level]++;
    if(/[<>]/.test(key))needsRedirection[level]++;
  }
  assert.equal(next,count);
  last=s.plan;
}
assert.ok(forms.size>48);
assert.equal(topics.size,12);
assert.ok(needsRedirection[0]+needsRedirection[1]<needsRedirection[2]+needsRedirection[3]);
for(const level of [0,1,2,3]){
  const example=generate(401,[],{count:12,level,classic:true,style:'course'});
  const q=example.questions;
  assert.equal(q.map(x=>x.answers[0].split(/[ =]/)[0]).join(' ').replace(/[A-Z]{5,7}/,'VAR'),
    'cat wc stat sleep jobs kill cp touch which source VAR alias');
  const file=q[0].answers[0].split(' ')[1];
  const output=i=>example.lines.find(line=>line.index===i).output;
  const bytes=output(0).join('\n').length+1;
  assert.equal(output(1)[0],' 3  3 '+bytes+' '+file);
  assert.ok(output(2)[1].includes('Size: '+bytes+' '));
  assert.ok(!accepted('file '+file,q[2]));
  assert.ok(!accepted(q[3].answers[0].replace(/ &$/,''),q[3]));
  assert.ok(accepted('kill '+output(3)[0].split(' ')[1],q[5]));
  assert.ok(!accepted('kill 1',q[5]));
  assert.ok(accepted('. ./'+file,q[9]));
  assert.ok(accepted(q[10].answers[0].replaceAll("'",'"'),q[10]));
  assert.ok(!accepted(q[10].answers[0].replaceAll("'",''),q[10]));
  assert.ok(accepted(q[11].answers[0].replaceAll("'",''),q[11]));
}
console.log('2400 course transcripts,',totals.reduce((a,b)=>a+b),'short answers,',forms.size,'12-blank plans and past-final checks passed.');

// The mix is chosen before a test is opened. A stored recipe must replay
// exactly, even if opened out of order or after a reload.
const families=new Set();
function checkMix(s){
  assert.equal(s.questions.length,s.lines.filter(line=>line.index!==undefined).length);
  assert.equal(new Set(s.plan).size,s.plan.length);
  assert.equal(s.plan.length,Math.ceil(s.questions.length/3));
  let idx=0;
  for(const line of s.lines){
    assert.ok(line.output.every(v=>typeof v==='string'&&!v.includes('undefined')));
    if(line.command)continue;
    assert.equal(line.index,idx++);
    const q=s.questions[line.index];
    assert.equal(q.stage,line.stage);
    assert.doesNotMatch(q.answers[0],/^echo\b|[|;`]|\$\(|2>|&&/);
    assert.ok(q.answers[0].length<=40,q.answers[0]);
    assert.ok(q.why.length>15);
    for(const ans of q.answers)assert.ok(accepted(ans,q),ans);
    assert.ok(!accepted('',q)&&!accepted(q.answers[0]+' ; extra',q));
  }
  for(const op of signature(s).commands)families.add(op);
}
for(const topic of PRACTICE_GROUPS.flat()){
  for(let seed=0;seed<28;seed++){
    const s=generate(seed,[],{style:'course',mix:[topic],count:3,level:seed%4});
    checkMix(s);
  }
}
assert.ok(families.size>=50);
for(const key of ['source','fg','bg','chmod','chgrp','ls','date','tar','find','who','uniq','tr','groups','sort','alias','type','unset']){
  assert.ok(families.has(key),key);
}
let recent=[],priorPlan=[],index=0,sourceAt=-12;
for(const count of [8,12,16,24,...sizes]){
  const series=newSet(count,12,priorPlan,undefined,[],recent);
  for(const item of series.items){
    const sheet=generate(item.seed,item.prior,item.settings);
    assert.equal(sheet.questions.length,count);
    assert.ok(sheet.plan.every(topic=>!priorPlan.includes(topic)));
    checkMix(sheet);
    const stored=JSON.parse(JSON.stringify(item));
    assert.equal(JSON.stringify(sheet),JSON.stringify(generate(stored.seed,stored.prior,stored.settings)));
    if(signature(sheet).commands.includes('source')){
      assert.ok(index-sourceAt>=12);
      sourceAt=index;
    }
    priorPlan=sheet.plan;recent=remember(recent,sheet);
    assert.ok(recent.length<=11);
    index++;
  }
}
console.log(PRACTICE_GROUPS.flat().length,'topics,',families.size,'command types and',index,'tests across sets passed rotation, replay and source spacing.');

const comparison=generate(3,[],{style:'course',mix:['compare'],count:3,level:1});
const copyQuestion=comparison.questions.find(q=>q.answers[0].startsWith('cp '));
const [,original,dest]=copyQuestion.answers[0].split(' ');
assert.ok(accepted('cat < '+original+' > '+dest,copyQuestion));
assert.ok(accepted('cp -- ./'+original+' ./'+dest,copyQuestion));
assert.ok(!accepted('cat '+original+' >> '+dest,copyQuestion));
assert.ok(!accepted('cat '+original+' | tee '+dest,copyQuestion));
assert.ok(!accepted('mv '+original+' '+dest,copyQuestion));
assert.ok(match('sort -u in > out','cat in | sort --unique > out'));
assert.ok(match('head -n 2 in','head --lines=2 in'));
assert.ok(accepted('kill -s TERM %2',{answers:['kill %2']}));
assert.ok(!accepted('kill -s KILL %2',{answers:['kill %2']}));

assert.ok(accepted('cp /home/student/cs201/'+original+' ~/cs201/'+dest,copyQuestion));
assert.ok(!accepted('cp /tmp/'+original+' ~/cs201/'+dest,copyQuestion));

const first=newSet(12,1).items[0];
assert.ok(first.settings.fullFinal);
const scripts=new Set(),durations=new Set();
for(let seed=0;seed<40;seed++){
  const s=generate(seed,first.prior,first.settings);
  const keys=s.questions.map(q=>q.answers[0]);
  assert.deepEqual(Array.from(keys,k=>k.split(/[ =]/)[0]).slice(0,10),
    ['wc','type','sleep','ps','jobs','kill','cp','touch','which','source']);
  const file=keys[0].split(' ')[1];
  scripts.add(file);durations.add(keys[2]);
  assert.equal(s.lines[0].command,'cat '+file);
  const line=i=>s.lines.find(l=>l.index===i);
  const pid=line(2).output[0].split(' ')[1];
  assert.ok(line(3).output.some(row=>row.startsWith(pid+' ')&&row.endsWith(' sleep')));
  assert.ok(line(4).output[0].includes(keys[2]));
  assert.equal(line(5).output.length,0);
  assert.ok(s.lines.some(l=>l.command==='jobs'&&l.output[0].includes('Terminated')));
  assert.ok(line(8).output[0].includes('no '+file+' in'));
  assert.ok(accepted('source '+file,s.questions[9]));
  assert.ok(accepted('kill '+pid,s.questions[5]));
  assert.ok(!accepted('ps',s.questions[4]));
  assert.ok(keys.every(k=>!k.includes('|')));
}
assert.ok(scripts.size>=3&&durations.size>=4);
console.log('Second-final sequence, evidence and accepted alternatives passed.');
