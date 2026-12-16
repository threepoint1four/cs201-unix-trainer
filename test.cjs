const fs=require('node:fs');
const vm=require('node:vm');
const assert=require('node:assert/strict');
const src=['guide','grade','practice','generator'].map(n=>fs.readFileSync(__dirname+'/'+n+'.js','utf8')).join('\n');
const {generate,accepted,runFilters,GUIDE,drawLevels,complexity,newSet}=vm.runInNewContext(
  src+'\n({generate,accepted,runFilters,GUIDE,drawLevels,complexity,newSet})',{crypto:require('node:crypto').webcrypto});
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
