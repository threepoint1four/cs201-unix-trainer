// Run with node test.cjs. No user-provided command is ever executed.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const src=['foundations','discovery','advanced','challenge','guide','grade'].map(name=>fs.readFileSync(__dirname+'/'+name+'.js','utf8')).join('\n');
const {bank,guide,normalized,accepted}=vm.runInNewContext(src+'\n({bank:[...FOUNDATIONS,...DISCOVERY,...ADVANCED,...CHALLENGE],guide:GUIDE,normalized,accepted})');
let total=0,variants=0;
assert.equal(new Set(bank.map(t=>t.title)).size,bank.length);
for(const exercise of bank){
  const blanks=exercise.lines.filter(Array.isArray);
  assert.equal(blanks.length,5,exercise.title);
  assert.ok(exercise.intro&&exercise.p>=1&&exercise.p<=6);
  for(const b of blanks){
    total++;
    assert.ok(b[0].length&&b[1]&&b[2]);
    for(const a of b[0]){
      variants++;
      assert.ok(normalized(a),a);
      assert.ok(accepted('  '+a+'  ',b),a);
      assert.ok(!accepted(a+' ; echo extra',b),a);
    }
    assert.ok(!accepted('',b));
    assert.ok(!accepted("echo '",b));
  }
}
assert.equal(new Set(guide.map(t=>t[1])).size,guide.length);
for(let i=0;i<=6;i++)assert.ok(guide.some(row=>row[0]===i));
for(const [a,b] of [
  ['ls -la','ls -a -l'],['chmod 0750 a','chmod 750 a'],['echo "hi">file','echo hi > file'],
  ['cat a|sort -rn','cat a | sort -n -r'],['head -n 3 a','head -3 a'],['$ cd ./review/','cd review'],
  ['cut -d: -f1 roster','cut -d ":" -f 1 roster'],['sleep 20&','sleep 20 &'],['echo "$?"','echo $?'],
  ['cat f 2>e','cat f 2> e'],['echo "${HOME}"','echo $HOME']
])assert.equal(normalized(a),normalized(b),a+' vs '+b);
for(const [a,b] of [
  ['echo "$HOME"', "echo '$HOME'"],['echo *.txt','echo "*.txt"'],['echo a >log','echo a >>log'],
  ['echo hello | wc','echo hello "|" wc'],['kill %1','kill 1'],['cat a 2>e','cat a 2 >e'],
  ["grep 'lab\\.' tags","grep lab. tags"],['alias p="ls -l"','alias p=ls -l'],
  ['chmod 740 a','chmod 754 a'],['grep -F a.b','grep a.b'],['cd ~','cd "~"'],
  ['cp a b','mv a b'],['cd ..','cd .'],['echo $HOME','echo HOME'],['cat f &> a','cat f > a']
])assert.notEqual(normalized(a),normalized(b),a+' vs '+b);
const modeBlank=bank.find(t=>t.title==='Study group access').lines.filter(Array.isArray)[4];
assert.ok(accepted('chmod gu=rw,g-w,o-rwx notes',modeBlank));
assert.ok(!accepted('chmod 640 notes',modeBlank));
assert.ok(!accepted('chmod g-rw notes',modeBlank));
assert.ok(!accepted('chmod g-w other',modeBlank));
assert.equal(normalized("grep '^...$' words"),normalized('grep "^...$" words'));
console.log(bank.length+' transcripts, '+total+' blanks, '+variants+' accepted examples, '+guide.length+' guide entries. All checks passed.');
