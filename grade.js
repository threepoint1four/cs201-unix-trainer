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

// Model a small set of line-oriented filters. All file contents live in memory.
// Unsupported syntax falls back to answer comparison, never to a real shell.
function runFilters(source,files){
  const tokens=lex(source);
  if(!tokens?.length||tokens.length>100||source.length>450)return null;
  const steps=[[]],writes=Object.create(null);
  const clean=w=>w.replace(/^\.\//,'').replace(/\\(.)/g,'$1');
  const exists=f=>Object.hasOwn(files,f);
  const validFile=f=>/^[a-zA-Z0-9.][a-zA-Z0-9_.-]*$/.test(f)&&!['.','..'].includes(f);
  const read=f=>exists(f)?files[f].slice():null;
  const write=(f,lines,append)=>{
    if(!validFile(f)||Object.hasOwn(writes,f))return false;
    writes[f]=[...(append&&exists(f)?read(f):[]),...lines];
    return true;
  };
  for(const tok of tokens){
    if(tok==='|')steps.push([]);
    else steps.at(-1).push(tok);
  }
  if(steps.length>12)return null;
  let out=null;
  for(const step of steps){
    let dest=null,append=false,src=null;
    const args=[];
    for(let i=0;i<step.length;i++){
      const t=step[i];
      if(['<','0<','>','1>','>>','1>>'].includes(t)){
        const f=step[++i];
        if(!f||!validFile(clean(f)))return null;
        if(t.endsWith('<')){
          if(src!==null||out!==null)return null;
          src=clean(f);
        }else{
          if(dest!==null||step!==steps.at(-1))return null;
          dest=clean(f);append=t.endsWith('>>');
        }
      }else args.push(t.replace(/\\(.)/g,'$1'));
    }
    const cmd=args.shift();
    if(!cmd)return null;
    let flags='',delim='\t',field=null,chars=null,amount=null;
    const rest=[];
    for(let i=0;i<args.length;i++){
      const v=args[i];
      if(cmd==='cut'&&/^-[dfc]/.test(v)){
        const val=v.slice(2)||args[++i];
        if(!val)return null;
        if(v[1]==='d')delim=val;
        if(v[1]==='f')field=val;
        if(v[1]==='c')chars=val;
      }else if((cmd==='head'||cmd==='tail')&&/^-(n|\d)/.test(v)){
        amount=v==='-n'?args[++i]:v.replace(/^-n?/,'');
        if(!/^\+?\d{1,5}$/.test(amount))return null;
      }else if(/^-[A-Za-z]+$/.test(v))flags+=v.slice(1);
      else rest.push(v);
    }
    const allowed={cat:'n',head:'',tail:'',tee:'a',cut:'s',nl:'',wc:'lwcm',uniq:'cdui',sort:'nur',grep:'ivcEFx',fgrep:'ivcx',tr:'ds',sed:'n'}[cmd];
    if(typeof allowed!=='string'||[...flags].some(f=>!allowed.includes(f)))return null;
    const has=f=>flags.includes(f);
    let pat;
    if(['grep','fgrep','sed'].includes(cmd))pat=rest.shift();
    const parameters=cmd==='tr'||cmd==='tee'?rest.splice(0):[];
    const paths=rest.map(clean);
    if(cmd!=='cat'&&paths.length>1)return null;
    if(paths.length&&src!==null)return null;
    if(src)paths.push(src);
    if(paths.length){
      if(out!==null||paths.some(f=>!exists(f)||f===dest||Object.hasOwn(writes,f)))return null;
      out=paths.flatMap(read);
    }
    if(!out||out.length>500)return null;
    if(cmd==='cat'||cmd==='nl'){
      if(cmd==='nl'||has('n'))out=out.map((x,i)=>String(i+1).padStart(6)+'\t'+x);
    }else if(cmd==='head'||cmd==='tail'){
      const n=Number(amount??10);
      out=cmd==='head'?out.slice(0,n):amount?.startsWith('+')?out.slice(Math.max(0,n-1)):n?out.slice(-n):[];
    }else if(cmd==='sort'){
      const cmp=(a,b)=>a<b?-1:a>b?1:0;
      out=out.slice().sort((a,b)=>(has('n')?((parseFloat(a)||0)-(parseFloat(b)||0)):0)||cmp(a,b));
      if(has('u'))out=out.filter((v,i)=>!i||(has('n')?(parseFloat(v)||0)!==(parseFloat(out[i-1])||0):v!==out[i-1]));
      if(has('r'))out.reverse();
    }else if(cmd==='uniq'){
      const groups=[];
      for(const row of out){
        const key=has('i')?row.toLowerCase():row;
        if(groups.at(-1)?.key===key)groups.at(-1).count++;
        else groups.push({key,row,count:1});
      }
      out=groups.filter(g=>(!has('d')||g.count>1)&&(!has('u')||g.count===1))
        .map(g=>(has('c')?String(g.count).padStart(7)+' ':'')+g.row);
    }else if(cmd==='tee'){
      if(parameters.length!==1||!write(clean(parameters[0]),out,has('a')))return null;
    }else if(cmd==='cut'){
      if(!!field===!!chars||delim.length!==1)return null;
      const range=(field||chars).match(/^([1-9]\d*)(-([1-9]\d*)?)?$/);
      if(!range)return null;
      const start=Number(range[1])-1,stop=range[2]?Number(range[3]||Infinity):start+1;
      if(field&&has('s'))out=out.filter(x=>x.includes(delim));
      out=out.map(x=>chars?x.slice(start,stop):x.includes(delim)?x.split(delim).slice(start,stop).join(delim):x);
    }else if(cmd==='grep'||cmd==='fgrep'){
      if(!pat||pat.length>64)return null;
      const fold=s=>has('i')?s.toLowerCase():s;
      const p=fold(pat);
      let matches;
      if(has('F')||cmd==='fgrep')matches=x=>has('x')?fold(x)===p:fold(x).includes(p);
      else {
        // No nested, repeated or user-defined patterns. Only literal text,
        // anchors and single-character dots are needed by the generator.
        if(!/^\^?[a-zA-Z0-9:. _-]+\$?$/.test(p))return null;
        const rx=new RegExp(has('x')?'^'+p+'$':p);
        matches=x=>rx.test(fold(x));
      }
      out=out.filter(x=>matches(x)!==has('v'));
      if(has('c'))out=[String(out.length)];
    }else if(cmd==='tr'){
      if(parameters.length<1||parameters.length>2)return null;
      const expand=s=>s.replace(/a-z|\[:lower:\]/g,'abcdefghijklmnopqrstuvwxyz').replace(/A-Z|\[:upper:\]/g,'ABCDEFGHIJKLMNOPQRSTUVWXYZ').replace('0-9','0123456789');
      const x=expand(parameters[0]),y=expand(parameters[1]||'');
      if(!x||(!y&&!has('s')&&!has('d')))return null;
      out=out.map(line=>{
        let result='';
        for(const char of line){
          const j=x.indexOf(char);
          if(j>=0&&has('d'))continue;
          const v=j>=0&&y?y[Math.min(j,y.length-1)]:char;
          if(has('s')&&(y||x).includes(v)&&result.endsWith(v))continue;
          result+=v;
        }
        return result;
      });
    }else if(cmd==='sed'){
      const m=pat?.match(/^(\d+)(?:,(\d+))?p$/);
      if(!has('n')||!m)return null;
      out=out.slice(+m[1]-1,Number(m[2]||m[1]));
    }else if(cmd==='wc'){
      const cols=[];
      if(!flags||has('l'))cols.push(out.length);
      if(!flags||has('w'))cols.push(out.reduce((n,x)=>n+(x.match(/\S+/g)||[]).length,0));
      if(!flags||has('c')||has('m'))cols.push(out.reduce((n,x)=>n+x.length+1,0));
      // GNU wc aligns all three columns to the width of the byte count
      // for a regular file. Keep the one-count form unpadded.
      if(!flags&&!src&&paths.length){
        const width=String(cols.at(-1)).length;
        for(let i=0;i<cols.length;i++)cols[i]=String(cols[i]).padStart(width);
      }
      if(!src&&paths.length)cols.push(rest[0]);
      out=[cols.join(' ')];
    }else return null;
    if(dest){
      if(!write(dest,out,append))return null;
      out=[];
    }
  }
  return {out,writes};
}

function accepted(text,q){
  const key=normalized(text);
  if(!key)return false;
  if(q.mode){
    const [cmd,spec,target,...extra]=JSON.parse(key);
    return cmd==='chmod'&&target===q.mode.file&&!extra.length&&
      modeResult(spec,parseInt(q.mode.from,8))===parseInt(q.mode.to,8);
  }
  if(q.answers.some(a=>normalized(a)===key))return true;
  if(!q.stream)return false;
  const result=runFilters(text,q.stream.input);
  return result!==null&&JSON.stringify(result)===JSON.stringify(q.stream.expected);
}
