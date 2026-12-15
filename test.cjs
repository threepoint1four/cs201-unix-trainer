const fs=require('node:fs');
const vm=require('node:vm');
const assert=require('node:assert/strict');
const src=['guide','grade','generator'].map(n=>fs.readFileSync(__dirname+'/'+n+'.js','utf8')).join('\n');
const {generate,accepted,runFilters,GUIDE}=vm.runInNewContext(src+'\n({generate,accepted,runFilters,GUIDE})');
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
