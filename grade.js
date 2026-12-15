// Compare shell spellings without ever evaluating the student's command.
// Preserve literal metacharacters so echo '$HOME' cannot pass for echo "$HOME".
function lex(text){
  const words=[];
  let q='',word='',open=false;
  function push(){
    if(open)words.push(word);
    word='';open=false;
  }
  function literal(ch){word+=(/[$*?~[\x60|&<>;\\()]/.test(ch)?'\\':'')+ch;open=true}
  const s=text.trim().replace(/^\$\s+/,'');
  for(let i=0;i<s.length;i++){
    const ch=s[i];
    if(q===ch){q='';continue}
    if(q==="'"){
      if(ch==='$'&&s[i+1]==="'")word+=ch;
      else literal(ch);
      continue
    }
    if(ch==='\\'){
      if(i+1===s.length)return null;
      if(q==='"'&&!/["$\\\x60]/.test(s[i+1]))literal(ch);
      else literal(s[++i]);
      continue;
    }
    if(q==='"'){
      if(ch==='$'||(ch==='?'&&word.endsWith('$'))||ch.charCodeAt(0)===96)word+=ch;
      else literal(ch);
      continue
    }
    if(ch==='"'||ch==="'"){q=ch;open=true;continue}
    if(ch==='\n'||ch==='\r')return null;
    if(/\s/.test(ch)){push();continue}
    if(!open&&ch==='#')break;
    const op=s.slice(i).match(/^(?:&>>|&>|>>|>&|<<|\|\||&&|[;<>|&])/);
    if(op){
      const fd=/^\d+$/.test(word)&&/[<>]/.test(ch)?word:'';
      if(fd){word='';open=false}
      push();words.push(fd+op[0]);i+=op[0].length-1;continue
    }
    open=true;word+=ch;
  }
  if(q)return null;
  push();
  if(words.at(-1)===';')words.pop();
  return words;
}
function normalized(text){
  let a=lex(text);
  if(!a?.length)return null;
  const cmd=a[0];
  a=a.map((w,i)=>{
    if(i&&w.startsWith('./')&&w.length>2&&!w.startsWith('./-')&&
      /^(cd|cp|mv|cat|mkdir|rm|rmdir|touch|head|tail|wc|chmod|chgrp|ls|sort|uniq|diff|cut|tr)$/.test(cmd))return w.slice(2);
    if(w==='1>')return '>';
    if(w==='1>>')return '>>';
    if(w==='0<')return '<';
    if(/^\$\{[A-Za-z_]\w*\}$/.test(w))return '$'+w.slice(2,-1);
    return w
  });
  if(cmd==='chmod'&&/^0[0-7]{3}$/.test(a[1]))a[1]=a[1].slice(1);
  if(cmd==='cd'&&a.length===2)a[1]=a[1].replace(/(.)\/+$/,'$1');
  // Canonicalize short switches only on commands whose flags here take no arguments.
  for(let i=0;i<a.length;i++){
    if(i&&a[i-1]!=='|')continue;
    const op=a[i];
    if(['head','tail'].includes(op)){
      if(/^-\d+$/.test(a[i+1]))a[i+1]='-n'+a[i+1].slice(1);
      if(a[i+1]==='-n'&&a[i+2])a.splice(i+1,2,'-n'+a[i+2]);
    }
    if(op==='cut'){
      for(let j=i+1;j<a.length&&a[j]!=='|';j++){
        if(['-d','-f','-c'].includes(a[j])&&a[j+1])a.splice(j,2,a[j]+a[j+1]);
      }
    }
    if(['sort','ls','id','wc','grep','tr'].includes(op)){
      let j=i+1,flags='';
      while(/^-[a-zA-Z]+$/.test(a[j]||''))flags+=a[j++].slice(1);
      if(flags)a.splice(i+1,j-i-1,'-'+flags.split('').sort().join(''));
    }
  }
  return JSON.stringify(a);
}
// For a mode change the whole result matters, including bits that stayed set.
// Initial and target modes follow from the two visible listings in each exercise.
const changes = {
  'chmod 660 notes':[0o600,0o660,'octal'],
  'chmod g-w notes':[0o660,0o640,'symbolic'],
  'chmod u+x announce':[0o640,0o740],
  'chmod g+x announce':[0o740,0o750],
  'chmod g+w drafts':[0o750,0o770],
  'chmod 640 src/a.rkt':[0o644,0o640,'octal'],
  'chmod a-x src/b.rkt':[0o755,0o644,'symbolic']
};
function modeResult(spec,before){
  if(/^0?[0-7]{3}$/.test(spec))return parseInt(spec,8);
  let mode=before;
  for(const part of spec.split(',')){
    const m=part.match(/^([ugoa]+)([-+=])([rwx]*)$/);
    if(!m)return null;
    const [,who,op,rights]=m;
    const bits=(rights.includes('r')?4:0)|(rights.includes('w')?2:0)|(rights.includes('x')?1:0);
    for(const [index,group] of ['o','g','u'].entries()){
      if(!who.includes(group)&&!who.includes('a'))continue;
      const shift=index*3, mask=bits<<shift;
      if(op==='=')mode&=~(7<<shift);
      if(op==='-')mode&=~mask;
      else mode|=mask;
    }
  }
  return mode;
}
function modeCheck(key,target){
  const [before,after,kind]=changes[target];
  const [cmd,spec,path,...extra]=JSON.parse(key);
  if(cmd!=='chmod'||path!==target.split(' ')[2]||extra.length)return false;
  const numeric=/^\d/.test(spec);
  if(kind==='octal'&&!numeric||kind==='symbolic'&&numeric)return false;
  return modeResult(spec,before)===after;
}


function accepted(answer,blank){
  const key=normalized(answer);
  if(key&&Object.hasOwn(changes,blank[0][0]))return modeCheck(key,blank[0][0]);
  return !!key&&blank[0].some(x=>key===normalized(x))
}
function diagnosis(answer,blank){
  const words=lex(answer),target=lex(blank[0][0]);
  if(!words)return 'Check your quotation marks and backslashes.';
  if(!words.length)return 'Enter a command first.';
  if(target[0]==='chmod'&&words[0]==='chmod'&&changes[blank[0][0]]){
    const [before,after,kind]=changes[blank[0][0]];
    const result=modeResult(words[1]||'',before);
    if(result===after&&words[2]===target[2]&&kind)return 'That mode matches, but this blank asks for '+kind+' notation.';
    if(result!==null&&result!==after)return 'Your change takes '+before.toString(8)+' to '+result.toString(8).padStart(3,'0')+'. Recheck the owner, group and other triplets.';
  }
  if(target[0]==='ls'&&target.includes('-a')&&words.includes('-A'))return 'Uppercase -A omits . and .., which both appear here.';
  if(target[0]==='ls'&&target.includes('-A')&&words.includes('-a'))return 'Lowercase -a would also list . and .., which do not appear here.';
  if(target.includes('>>')&&words.includes('>'))return 'A single > replaces the file. Check whether earlier lines survived.';
  if(target.includes('>')&&words.includes('>>'))return 'Appending would keep the old contents. Check the next listing.';
  if(target.includes('2>')&&words.includes('>'))return 'That redirects normal output. Which stream carries the diagnostic?';
  if(target[0]==='diff'&&words[1]===target[2])return 'Check the file order. The < lines come from the first operand.';
  if(target[0]==='cp'&&words[0]==='mv')return 'Moving removes the source. Look for it again later.';
  if(target[0]==='mv'&&words[0]==='cp')return 'Copying leaves the original behind. Check the next listing.';
  if(target[0]==='wc'&&words[0]==='wc'&&target.includes('<')&&!words.includes('<'))return 'A filename operand adds a label to the count. Compare the output.';
  if(target[0]==='echo'&&answer.includes("'$"))return 'Single quotes keep a dollar sign literal. Does the output show the value?';
  if(target.includes('&')&&!words.includes('&'))return 'The prompt returns while the process is still running.';
  if(['kill','fg','bg'].includes(target[0])&&words[0]===target[0])return 'Check the job number in brackets against the process ID. A % selects a shell job.';
  return blank[1];
}
