// One seed determines every piece of evidence. Each stage consumes the file
// produced in the previous stage. No part of this code invokes a real shell.
function generate(seed, previous = []) {
  let n = seed >>> 0;
  function rand(max) {
    n=(n+0x6d2b79f5)>>>0;
    let z=Math.imul(n^(n>>>15),1|n);
    z^=z+Math.imul(z^(z>>>7),61|z);
    return ((z^(z>>>14))>>>0)%max;
  }
  const pick = a => a[rand(a.length)];
  function shuffle(a){
    a=a.slice();
    for(let i=a.length-1;i>0;i--){
      const j=rand(i+1);
      [a[i],a[j]]=[a[j],a[i]];
    }
    return a;
  }
  const plan=[7,6,8].map((len,i)=>pick(Array.from({length:len},(_,j)=>j).filter(j=>j!==previous[i])));
  const extra=[!!rand(2),!!rand(2),!!rand(2)];
  const session={seed,plan,lines:[],files:{},questions:[],cwd:'~/cs201'};
  const files=session.files;
  function show(command,...output){
    session.lines.push({cwd:session.cwd,command,output});
  }
  function ask(answers,why,output=[],options={}){
    if(!Array.isArray(answers))answers=[answers];
    const index=session.questions.length;
    const q={answers,why,...options};
    session.questions.push(q);
    session.lines.push({cwd:session.cwd,index,output});
  }
  // Stream questions are also graded against actual output and writes.
  function flow(answers,why){
    if(!Array.isArray(answers))answers=[answers];
    const expected=runFilters(answers[0],files);
    if(!expected)throw Error('Invalid authored pipeline '+answers[0]);
    ask(answers,why,expected.out,{stream:{input:{...files},expected}});
    Object.assign(files,expected.writes);
  }
  const sorted=a=>a.slice().sort();
  const list=(...names)=>sorted(names).join('  ');
  const quote=s=>"'"+s+"'";
  const bits=m=>[...m].map(x=>['---','--x','-w-','-wx','r--','r-x','rw-','rwx'][+x]).join('');
  const bytes=lines=>lines.reduce((s,l)=>s+l.length+1,0);
  const perms=(file,mode,group='students')=>`-${bits(mode)} 1 student ${group} ${bytes(files[file])} Dec 10 15:12 ${file}`;
  const change=(file,from,to,mode,why)=>{
    ask([`chmod ${mode} ${file}`,`chmod ${to} ${file}`],why,[],{mode:{file,from,to}});
  };
  const [raw,original,other,mid,result,archive]=shuffle(['batch','roster','entries','queue','index','samples','names','items','records','list','input','log']);
  const [dir,sub]=shuffle(['lab','work','stage','drafts','section','review','project']);
  const [variable,key]=shuffle(['SRC','SET','DATA','FILE','ITEMS','LIST']);
  const group=pick(['editors','staff','graders','partners']);
  const vocab=pick([
    ['bay','bee','birch','oak','elm'],['sun','sea','stone','ash','pine'],
    ['red','ray','river','sky','dew'],['ant','ape','apple','fin','fox'],
    ['owl','one','olive','jay','hen'],['ice','ink','iris','tea','nut']
  ]);

  const [a,b]=shuffle(vocab.slice(0,2));
  const [c,d,e]=vocab.slice(2);
  const prefix=a[0];
  const words=shuffle([a,b,c,d,e,a,d,a,...(rand(2)?[b]:[])]);
  words.splice(words.indexOf(d),0,d);
  const data=words.map((w,i)=>{
    if(plan[1]===3)return i%2?w.toUpperCase():w;
    if(plan[1]===4)return (i%3?'IN':'OUT')+':'+w;
    if(plan[1]===5)return w+':'+(i%2?'B':'A');
    return w;
  });
  const visible=data.join('\n');
  const checkpoint=()=>show(`cat ${raw}`,visible);
  const reverse=!!rand(2);
  const lineCount=file=>`${files[file].length} ${file}`;
  const hidden='.'+original;
  const answerDiff=(x,y,output,why)=>ask(`diff ${x} ${y}`,why,output);
  function status(code){
    ask(['echo $?','echo "\${?}"'],'The shell stores the exit status of the last foreground command in $?. Read it before another command replaces it.',[String(code)]);
  }
  // Recover a working file. Later lines constrain both the path and its contents.
  switch(plan[0]){
    case 0:{
      const first=data.slice(0,-1);
      files[original]=first;
      show('ls',original);
      show('cat '+original,first.join('\n'));
      ask([`cp ${original} ${raw}`,`cp -p ${original} ${raw}`,`cat ${original} > ${raw}`],
        `Both names survive. The comparison later shows that ${raw} started as a copy of ${original}.`);
      show('ls',list(raw,original));
      show(`wc -l ${raw}`,first.length+' '+raw);
      ask(`echo ${data.at(-1)} >> ${raw}`,
        `The original ${first.length} lines survive. The extra line in the comparison must have been appended to ${raw}.`);
      files[raw]=data;
      const k=first.length;
      if(reverse)answerDiff(raw,original,[`${k+1}d${k}`,'< '+data.at(-1)],'The < line is in the first file only. The longer file must be first.');
      else answerDiff(original,raw,[`${k}a${k+1}`,'> '+data.at(-1)],'The > line belongs to the second file. The addition after the last original line pins down the argument order.');
      if(extra[0])status(1);
      ask([`mv ${original} ${hidden}`],`The shorter file is still present under a hidden name. A copy would leave the visible original too.`);
      show('ls -A',list(hidden,raw));
      show(`wc -l ${hidden}`,first.length+' '+hidden);
      files[hidden]=first;delete files[original];
      break;
    }
    case 1:{
      const split=3+rand(3);
      const [x,y]=reverse?[original,other]:[other,original];
      files[x]=data.slice(0,split);files[y]=data.slice(split);
      show('ls',list(x,y));
      show('cat '+x,files[x].join('\n'));
      show('cat '+y,files[y].join('\n'));
      flow(`cat ${x} ${y} > ${raw}`,
        `The comparison below shows every line of ${x} followed by all of ${y}. Reversing the operands changes the boundary.`);
      show('ls',list(x,y,raw));
      const k=files[x].length;
      answerDiff(x,raw,[`${k}a${k+1},${data.length}`,...files[y].map(l=>'> '+l)],
        `The first ${k} lines match. All additions are marked >, so ${raw} belongs on the right.`);
      if(extra[0])status(1);
      flow(`tail -n ${data.length-k} ${raw} > ${mid}.tmp`,
        `The next comparison is silent. The suffix of ${raw} has exactly the ${data.length-k} lines in ${y}.`);
      session.questions.at(-1).answers.push(`cp ${y} ${mid}.tmp`);
      show(`diff ${mid}.tmp ${y}`);
      ask([`rm ${mid}.tmp`,`rm -f ${mid}.tmp`,`unlink ${mid}.tmp`],
        'Only the temporary file vanishes. Both source fragments and the combined file remain.');
      delete files[mid+'.tmp'];
      show('ls -A',list(x,y,raw));
      break;
    }
    case 2:{
      show('ls',other);
      if(extra[0])ask(['ls -A','ls -A .','ls --almost-all'],'The hidden source appears, but . and .. are absent. Uppercase A omits those two entries.',[list(hidden,other)]);
      else show('ls -A',list(hidden,other));
      show(`wc -l ${hidden} ${other}`,`${data.length} ${hidden}\n2 ${other}\n${data.length+2} total`);
      ask([`mkdir ${dir}`,`mkdir -p ${dir}`],
        `The first listing has no ${dir}. The upcoming prompt is inside that directory, so it must be created first.`);
      ask([`cd ${dir}`,`cd ~/cs201/${dir}`],`The prompt moves down one level. No path is printed by an ordinary cd.`);
      session.cwd+='/'+dir;
      ask([`cp ../${hidden} ${raw}`,`cp -p ../${hidden} ${raw}`,`cat ../${hidden} > ${raw}`],
        `The original is still in the parent and the later comparison is silent. Its copy here is called ${raw}.`);
      show('ls',raw);
      ask([`mv ../${other} .`,`mv ../${other} ${other}`,`mv ../${other} ./`],
        `The visible file moves out of the parent. A single dot names the directory in the current prompt.`);
      show('ls -A ..',list(hidden,dir));
      show('ls',list(other,raw));
      show(`diff ../${hidden} ${raw}`);
      files[raw]=data;
      checkpoint();
      break;
    }
    case 3:{
      const setup=pick(['config','init','settings']);
      const content=['#!/bin/bash',`${variable}=${original}`,`echo "$${variable}"`];
      files[setup]=content;files[original]=data;
      show('ls',list(original,setup));
      show('cat '+setup,content.join('\n'));
      show('ls -l '+setup,perms(setup,'640'));
      show('./'+setup,`bash: ./${setup}: Permission denied`);
      change(setup,'640','740','u+x','Only the owner gained execute permission. The later direct run needs that bit.');
      show('ls -l '+setup,perms(setup,'740'));
      ask(['./'+setup,`bash ${setup}`,`sh ${setup}`],`A child can print ${original}, but its assignment disappears when it exits. The next echo proves that the parent is unchanged.`,[original]);
      show(`echo "[$${variable}]"`,'[]');
      ask([`source ./${setup}`,`. ./${setup}`,`source ${setup}`,`. ${setup}`],
        'The same output now comes with a persistent assignment. Sourcing runs the file in the current shell.',[original]);
      show(`echo "[$${variable}]"`,'['+original+']');
      ask([`cp $${variable} ${raw}`,`cp ${original} ${raw}`,`cat $${variable} > ${raw}`,`cat ${original} > ${raw}`],
        `The new file equals the one named by $${variable}. The source must survive for the comparison.`);
      show(`diff "$${variable}" ${raw}`);
      if(extra[0])status(0);
      files[raw]=data;
      checkpoint();
      break;
    }
    case 4:{
      const bundle=archive+'.tar';
      show('ls',bundle+'.gz');
      ask([`gunzip ${bundle}.gz`,`gzip -d ${bundle}.gz`],
        'Only the compression suffix disappears. The archive itself has not yet been unpacked.');
      show('ls',bundle);
      ask([`tar -tf ${bundle}`,`tar tf ${bundle}`],
        'The names appear without modes or dates. The next listing proves that nothing has been extracted yet.',[original,other]);
      show('ls',bundle);
      ask([`tar -xf ${bundle}`,`tar xf ${bundle}`],
        'Both members appear in the directory, the archive remains and no names were printed. That rules out verbose extraction.');
      show('ls',list(bundle,original,other));
      show(`wc -l ${original} ${other}`,`${data.length} ${original}\n1 ${other}\n${data.length+1} total`);
      ask(`mv ${original} ${raw}`,`The ${data.length}-line file changes name. The one-line member still has its original name.`);
      show('ls',list(bundle,other,raw));
      if(extra[0]){
        ask([`gzip ${bundle}`,`gzip -f ${bundle}`],'Recompress the archive without disturbing either extracted file. The uncompressed archive disappears.');
        show('ls',list(bundle+'.gz',other,raw));
      }
      files[raw]=data;checkpoint();
      break;
    }
    case 5:{
      const stem=pick(['part','lab','day','set']);
      const [u,v,w]=[1,2,10].map(n=>stem+n);
      files[u]=data.slice(0,4);files[v]=data.slice(4);files[w]=['skip'];
      show('ls',list(u,v,w));
      show(`cat ${u}`,files[u].join('\n'));
      show(`cat ${v}`,files[v].join('\n'));
      show(`cat ${w}`,'skip');
      ask([`cat ${stem}? > ${raw}`,`cat ${u} ${v} > ${raw}`,`cat ${stem}[12] > ${raw}`],
        `The two short suffixes contribute every line. A * would also insert ${w} between them in C order. A single ? excludes it.`);
      files[raw]=data;
      show(`wc -l ${raw}`,lineCount(raw));
      ask([`diff ${u} ${raw}`],'The first four rows survive intact. The numbered additions match the second fragment.',
        [`4a5,${data.length}`,...files[v].map(l=>'> '+l)]);
      if(extra[0])status(1);
      ask([`mkdir ${dir}`,`mkdir -p ${dir}`],'The destination is a directory and was absent from the first listing. Create it before moving either fragment.');
      ask([`mv ${stem}? ${dir}`,`mv ${stem}? ${dir}/`,`mv ${u} ${v} ${dir}/`,`mv ${u} ${v} ${dir}`,`mv ${v} ${u} ${dir}`],
        `Both one-digit filenames have moved. ${w} still appears beside the assembled file.`);
      show('ls',list(w,raw,dir));
      show('ls '+dir,list(u,v));
      delete files[u];delete files[v];
      break;
    }
    case 6:{
      const backup=original+'.bak';
      const pos=2+rand(4);
      const changed=data.slice(); changed[pos]='???';
      files[original]=changed;files[backup]=data;
      show('ls',list(original,backup));
      show(`cat ${original}`,changed.join('\n'));
      ask(`diff ${original} ${backup}`,
        'The < marker identifies the file containing the placeholder. The replacement belongs to the backup.',[`${pos+1}c${pos+1}`,'< ???','---','> '+data[pos]]);
      if(extra[0])status(1);
      ask([`cp ${backup} ${raw}`,`cat ${backup} > ${raw}`,`cp -p ${backup} ${raw}`],
        'The next comparison is silent, so the new file must contain the corrected row. The backup still exists at that point.');
      files[raw]=data;
      show(`diff ${raw} ${backup}`);
      ask([`mv ${original} ${hidden}`], 'The damaged file survives under a dot name. The corrected file has not replaced it.');
      show('ls -A',list(hidden,raw,backup));
      ask([`rm ${backup}`,`rm -f ${backup}`,`unlink ${backup}`],
        'Only the backup goes away. The later listing retains both a hidden damaged file and the repaired working file.');
      show('ls -A',list(hidden,raw));
      files[hidden]=changed;delete files[original];delete files[backup];
      show(`diff ${hidden} ${raw}`,`${pos+1}c${pos+1}`,'< ???','---','> '+data[pos]);
      break;
    }
  }
  // Each branch produces a result that the last stage must consume.
  // The result name appears downstream, sometimes several prompts after it was created.
  const temp=mid+'.all';
  const k=2+rand(2);
  const end=reverse?'head':'tail';
  const take=`${end} -n ${k}`;
  const materialize=(pipeline,filename,why)=>{
    if(reverse){
      flow(`${pipeline} | tee ${filename}`,why+' The same output appears on screen and on disk. tee does both.');
      show(`wc -l ${filename}`,lineCount(filename));
    } else {
      flow(`${pipeline} > ${filename}`,why+' The immediate return to the prompt indicates that the result went to a file.');
      show('cat '+filename,files[filename].join('\n'));
    }
  };
  switch(plan[1]){
    case 0:{
      flow(`sort ${raw} | uniq -c | sort -nr | tee ${mid}`,
        'Separate occurrences must count together, so group identical lines before counting. The high counts appear first and the next command reads the same tally from disk.');
      show(`wc -l ${mid}`,lineCount(mid));
      flow(`${take} ${mid} | tr -s ' ' > ${temp}`,
        `The ${end==='head'?'highest':'lowest'} ${k} rows survive. The next command reads one leading space rather than the padding from uniq -c.`);
      show(`cat ${temp}`,files[temp].join('\n'));
      flow(`cut -d ' ' -f3 ${temp} > ${result}`,
        'The leading space creates an empty first field. The count is field two and the word is field three.');
      show(`cat ${result}`,files[result].join('\n'));
      flow(`sort ${raw} | uniq -d`,'Sort before looking for repeated words. Each repeated word occurs once in the output, with no count.');
      break;
    }
    case 1:{
      const regex='^'+prefix+'..$';
      materialize(`grep ${quote(regex)} ${raw}`,mid,
        `Only three-letter words beginning with ${prefix} survive. The longer word ${c} is the counterexample that makes the end anchor important.`);
      flow(`sort ${mid} | uniq -c`,'Repeated matches are counted even when separated in the input. Sort before counting.');
      materialize(`sort -u ${mid}`,result,'One copy of each match remains, in lexical order.');
      flow(`grep -v ${quote(regex)} ${raw} | sort -u`,'Take the complement of the earlier selection before deduplicating. The longer word sharing that prefix returns.');
      break;
    }
    case 2:{
      const start=2+rand(2);
      const last=data.length-1-rand(2);
      materialize(`head -n ${last} ${raw} | tail -n ${last-start+1}`,mid,
        `These are rows ${start} through ${last}, inclusive. The first filter stops at the last wanted row. The second keeps ${last-start+1} of them.`);
      flow(`nl ${raw} | tail -n ${k}`,'The labels are the original line numbers. Numbering after slicing would restart at one.');
      const z=reverse?'sort -ru':'sort -u';
      materialize(`${z} ${mid}`,result,`The selected interval is deduplicated in ${reverse?'reverse ':''}alphabetical order.`);
      flow(`cat ${result} ${mid} | sort | uniq -c`,
        'Every distinct word from the selected interval has gained one occurrence. Combine the summary with the interval before sorting and counting.');
      break;
    }
    case 3:{
      const lower=!!rand(2);
      const map=lower?'A-Z a-z':'a-z A-Z';
      materialize(`tr ${map} < ${raw}`,mid,'The order and multiplicity are unchanged. Translate the case before comparing words.');
      flow(`sort ${raw} | uniq -c`,'The split counts prove this report came from the original mixed-case file. Uppercase precedes lowercase in C order.');
      materialize(`sort ${mid} | uniq -c | sort -nr`,result,'Now both cases contribute to one count. Sort the normalized file, count runs, then rank the counts.');
      flow(`${take} ${result} | tr -s ' ' | cut -d ' ' -f3`,
        'First choose the indicated end of the ranked list. Squeezing the padding leaves one leading space and puts the word in field three.');
      break;
    }
    case 4:{
      const tag=reverse?'OUT':'IN';
      materialize(`grep '^${tag}:' ${raw} | cut -d: -f2`,mid,`Match ${tag} records before dropping the label. Cutting first would lose the information needed for selection.`);
      flow(`grep -v '^${tag}:' ${raw} | cut -d: -f2 | sort`,
        'The other label supplies these names. They are sorted, and repeated entries must survive.');
      materialize(`sort ${mid} | uniq -c`,result,'Repeated names are counted only within the selected group. The result is ordered by name.');
      flow(`cut -d: -f1 ${raw} | sort | uniq -c`,'The counts refer to both labels. Only the original data still has the field to the left of the colon.');
      break;
    }
    case 5:{
      materialize(`cut -d: -f1 ${raw} | sort`,mid,'The suffix disappears but duplicate names survive. Extract the first field before sorting.');
      flow(`uniq -c ${mid}`,'The intermediate file already groups adjacent duplicates. Count the runs without another sort.');
      materialize(`uniq -d ${mid}`,result,'Only words occurring more than once survive. The lines with count one distinguish this from ordinary uniq.');
      const tag=reverse?'A':'B';
      flow(`grep ':${tag}$' ${raw} | cut -d: -f1`,'The original order returns, restricted to a single suffix. Select the tagged rows before extracting their names.');
      break;
    }
  }
  if(extra[1]){
    flow(`wc -c < ${result}`,`There are ${bytes(files[result])} bytes in ${result}, including padding and a newline per row. Standard input suppresses the filename.`);
  }
  const rows=files[result];
  // Resolve the fate of the exact result produced above.
  switch(plan[2]){
    case 0:{
      const mode=pick(['640','600','644']);
      const m=mode==='600'?'640':'660';
      const final=pick(['740','750','700','755']);
      show(`ls -l ${result}`,perms(result,mode));
      show('groups','students '+group);
      ask([`chgrp ${group} ${result}`,`chown :${group} ${result}`],
        `The owner is still student. Only the group field changes to ${group}, which is in the membership list.`);
      show(`ls -l ${result}`,perms(result,mode,group));
      change(result,mode,m,m,`The new mode is ${m}. Count r as 4, w as 2 and x as 1 in each triplet. Leave the group name alone.`);
      show(`ls -l ${result}`,perms(result,m,group));
      const snapshot=result+'.bak';
      ask([`cp -p ${result} ${snapshot}`,`cp -a ${result} ${snapshot}`,`cp --preserve ${result} ${snapshot}`],
        'The copy keeps the nondefault group, mode and timestamp, but not subsequent permission changes. A hard link would share those changes.');
      files[snapshot]=rows;
      change(result,m,final,final,`The original becomes ${final}, but the earlier copy stays at ${m}. The mode change must come after the copy.`);
      show(`ls -l ${result} ${snapshot}`,perms(result,final,group),perms(snapshot,m,group));
      show(`diff ${snapshot} ${result}`);
      if(extra[2])status(0);
      break;
    }
    case 1:{
      const t1=180+10*rand(9), t2=t1+30+10*rand(7), pid=4100+rand(1400);
      const job='~/bin/'+pick(['send','publish','deliver']);
      show('cat '+job,'#!/bin/bash','sleep "$1"','cat "$2"');
      const run=`${job} ${t2} ${result}`;
      show(`sleep ${t1} &`,`[1] ${pid}`);
      ask(run+' &','The later job table identifies both arguments. The bracketed job number and immediate prompt show this ran in the background.',[`[2] ${pid+5}`]);
      ask('jobs','The shell numbers these jobs separately from their process IDs. The plus marks the current one.',[`[1]-  Running   sleep ${t1} &`,`[2]+  Running   ${run} &`]);
      ask(['kill %1','kill %-',`kill ${pid}`,'kill -TERM %1',`kill -15 ${pid}`],
        `The plain sleep is job 1 and PID ${pid}. The script must survive to print the report.`);
      show('jobs',`[1]-  Terminated   sleep ${t1}`,`[2]+  Running      ${run} &`);
      if(extra[2]){
        ask(['fg %2','fg','fg %+','fg %%','fg 2','%2'],'Bring the remaining job forward. Ctrl-Z then suspends it without starting a new process.',[run,'^Z',`[2]+  Stopped   ${run}`]);
        ask(['bg %2','bg','bg %+','bg %%','bg 2'],'Resume the same suspended job in the background. The job number remains unchanged and the prompt returns.',[`[2]+ ${run} &`]);
        show('fg %2',run,...rows);
      }else ask(['fg %2','fg','fg %+','fg %%','fg 2','%2'],
        `The shell prints the existing command, then the contents of ${result} as it finishes. A new launch would lack the foreground job announcement.`,[run,...rows]);
      show('jobs');
      break;
    }
    case 2:{
      const tar=archive+'-final.tar';
      const order=reverse?[result,raw]:[raw,result];
      ask([`tar -cf ${tar} ${order.join(' ')}`,`tar cf ${tar} ${order.join(' ')}`],
        'The archive listing fixes both the member order and the names. Creation is silent, so leave out the verbose flag.');
      show(`tar -tf ${tar}`,...order);
      ask(`gzip ${tar}`,'The archive disappears and a .gz file takes its place. Both original members remain.');
      show(`ls ${tar}*`,tar+'.gz');
      show('mkdir '+sub);
      ask([`mv ${tar}.gz ${sub}`,`mv ${tar}.gz ${sub}/`,`mv ${tar}.gz ${sub}/${tar}.gz`],
        'The compressed file is missing from the parent and appears in the new directory. Copying would leave the original.');
      show(`ls ${tar}.gz`,`ls: cannot access '${tar}.gz': No such file or directory`);
      show('cd '+sub);session.cwd+='/'+sub;
      show('ls',tar+'.gz');
      ask(['tar -xzf ','tar xzf ','tar -zxf ','tar -xf ','tar xf '].map(x=>x+tar+'.gz'),
        'The compressed archive remains alongside its two members. Extract it directly. GNU tar recognizes gzip on input.');
      show('ls',list(tar+'.gz',raw,result));
      if(extra[2]){
        show(`echo end >> ${result}`);
        answerDiff('../'+result,result,[`${rows.length}a${rows.length+1}`,'> end'],
          'Only the restored report received a new line. The > marker puts it second, after the parent’s original.');
      }else show(`diff ${result} ../${result}`);
      show('echo $?',extra[2]?'1':'0');
      break;
    }
    case 3:{
      const script='~/bin/'+pick(['readout','inspect','printout']);
      show('cat '+script,'#!/bin/bash',`echo "[$${key}]"`,`if [ -n "$${key}" ]; then cat "$${key}"; fi`);
      show('unset '+key);
      ask(`${key}=${result}`,
        `The parent expands $${key} but the first child does not. Start with a shell assignment and no export.`);
      show(`echo "$${key}"`,result);
      show(script,'[]');
      ask([`export ${key}`,`export ${key}=${result}`,`export ${key}=$${key}`],
        'Now the same child sees the variable. Exporting makes subsequent processes inherit its value.');
      show(script,'['+result+']',...rows);
      ask([`${key}=${raw} ${script}`,`env ${key}=${raw} ${script}`],
        `Only this invocation reads ${raw}. Prefix the command with a temporary assignment so the parent still points to ${result}.`,
        ['['+raw+']',...data]);
      show(`echo "$${key}"`,result);
      ask([`unset ${key}`,`unset -v ${key}`],
        'The anchored search finds no assignment. An empty string would still produce a line ending in =.');
      show(`set | grep '^${key}='`);
      if(extra[2])status(1);else show('echo $?','1');
      break;
    }
    case 4:{
      const missing=pick(['absent','lost','missing']);
      const error=`cat: ${missing}: No such file or directory`;
      const errors=archive+'.err',combined=archive+'.out';
      ask([`cat ${result} ${missing} 2> ${errors}`,`cat ${missing} ${result} 2> ${errors}`],
        `The report reaches the screen. The later contents of ${errors} show that only standard error went to the file.`,rows);
      if(extra[2])status(1);
      show('cat '+errors,error);
      const both=reverse?[missing,result]:[result,missing];
      const begin=`cat ${both.join(' ')}`;
      ask([begin+' &> '+combined,begin+' > '+combined+' 2>&1',begin+' >& '+combined],
        `Both streams now land in ${combined}. The position of the diagnostic reveals which file cat tried first.`);
      files[combined]=reverse?[error,...rows]:[...rows,error];
      files[errors]=[error];
      show('cat '+combined,files[combined].join('\n'));
      flow(`grep -v '^cat:' ${combined} > ${combined}.clean`,
        'Remove the diagnostic, preserving all report rows in their original order. The silent comparison verifies the recovered file.');
      session.questions.at(-1).answers.push(`cp ${result} ${combined}.clean`);
      show(`diff ${result} ${combined}.clean`);
      answerDiff(combined+'.clean',combined,[reverse?'0a1':`${rows.length}a${rows.length+1}`,'> '+error],
        'The > line occurs only on the right. The insertion position confirms whether the failed read came first or last.');
      session.questions.at(-1).answers.push(`diff ${result} ${combined}`);
      break;
    }
    case 5:{
      const copy=result+'.old';
      files[copy]=rows;
      const append=reverse?rows[0]:rows.at(-1);
      ask([`cp ${result} ${copy}`,`cp -p ${result} ${copy}`,`cat ${result} > ${copy}`],
        'The longer report later contains the shorter file unchanged as a prefix. Preserve a snapshot before appending.');
      show(`wc -l ${copy}`,`${rows.length} ${copy}`);
      const source=reverse?'head':'tail';
      flow(`${source} -n 1 ${copy} >> ${result}`,
        `The new final line matches the ${reverse?'first':'last'} row of the snapshot. Append it without replacing the existing report.`);
      show(`wc -l ${result}`,`${rows.length+1} ${result}`);
      answerDiff(result,copy,[`${rows.length+1}d${rows.length}`,'< '+append],
        'The deletion instruction and < marker put the extended report first and the shorter snapshot second.');
      if(extra[2])status(1);
      flow(`sort ${result} | uniq -c | sort -nr | head -n 1`,
        'Count complete lines after grouping duplicates, then choose the largest count. Padding from an earlier count remains part of the line.');
      break;
    }
    case 6:{
      const parent=session.cwd, path=parent.replace('~','/home/student');
      const link=pick(['latest','current','active']);
      show('mkdir '+sub);
      ask([`cd ${sub}`,`cd ${parent}/${sub}`], 'The prompt gains one directory level. The report stays behind in the parent.');
      session.cwd+='/'+sub;
      ask([`ln -s ../${result} ${link}`,`ln -s ../${result} ./${link}`,`ln --symbolic ../${result} ${link}`],
        'The arrow points from the new link name to a relative path. A copy would have no arrow and would survive moving the target.');
      show(`ls -l ${link}`,`lrwxrwxrwx 1 student students ${result.length+3} Dec 10 15:13 ${link} -> ../${result}`);
      show(`cat ${link}`,...rows);
      ask(['cd -','cd "$OLDPWD" && pwd','cd .. && pwd'],'Changing to the previous directory with a dash also prints the path. Ordinary cd .. would be silent.',[path]);
      session.cwd=parent;
      ask([`mv ${result} ${sub}`,`mv ${result} ${sub}/`,`mv ${result} ${sub}/${result}`,`mv ${result} $OLDPWD`],
        'The report is now beside the link. The link still points to the parent, so its stored path no longer resolves.');
      show(`cat ${sub}/${link}`,`cat: ${sub}/${link}: No such file or directory`);
      show('ls '+sub,list(result,link));
      if(extra[2]){
        ask([`mv ${sub}/${result} .`,`mv ${sub}/${result} ${result}`,`mv ${sub}/${result} ./`],
          'Moving the report back restores the stored path. The final listing confirms that only the link remains in the child.');
        show('ls '+sub,link);
        show(`cat ${sub}/${link}`,...rows);
      }
      break;
    }
    case 7:{
      const word=pick(['tallyrows','measureit','auditrows']);
      const op=reverse?'wc -l':'wc -c';
      const count=reverse?rows.length:bytes(rows);
      show(`type ${word}`,`bash: type: ${word}: not found`);
      ask(`alias ${word}='${op}'`,
        'The next report gives the exact shortcut. Quote the entire replacement and omit spaces around the equal sign.');
      ask(`type ${word}`,
        'Bash describes an alias using this wording. The external PATH search does not inspect shell aliases.',
        [word+" is aliased to \u0060"+op+"'"]);
      show(`${word} ${result}`,`${count} ${result}`);
      ask([`${key}=$(${word} < ${result})`,`${key}=$(${op} < ${result})`,
        `${key}=$(cat ${result} | ${word})`,`${key}=$(cat ${result} | ${op})`],
        'Capture the number with command substitution. Passing the file on standard input avoids storing its name.');
      show(`echo "[$${key}]"`,`[${count}]`);
      if(extra[2]){
        show(`sh -c 'echo "[$${key}]"'`,'[]');
        ask([`export ${key}`,`export ${key}=$${key}`],
          'The child had no value at first. Export the existing shell variable so the second child inherits it.');
        show(`sh -c 'echo "[$${key}]"'`,`[${count}]`);
      }
      const divisor=pick([2,3,5,7]);
      show('DIVISOR='+divisor+'    # report the remainder using the saved count');
      ask([`expr $${key} % $DIVISOR`,`echo $((${key} % DIVISOR))`,`echo $(($${key} % $DIVISOR))`,`expr $${key} % ${divisor}`],
        `The check is the remainder when ${count} is divided by ${divisor}. The next echo confirms the captured value was not changed.`,
        [String(count%divisor)]);
      show(`echo "$${key}"`,String(count));
      break;
    }
  }
  return session;
}
