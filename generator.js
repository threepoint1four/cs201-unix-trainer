// One seed determines every piece of evidence. Each stage consumes the file
// produced in the previous stage. No part of this code invokes a real shell.
function generate(seed, previous = [], settings=null) {
  // Sessions predating adjustable sizes are replayed with the old draw order.
  const {count,level}=settings||{};
  if(settings&&(!Number.isInteger(count)||count<1||count>MAX_BLANKS||!Number.isInteger(level)||!LEVELS[level]))throw RangeError('Invalid practice settings');
  if(settings?.style==='course')return courseTranscript(seed,previous,settings);
  // Keep the old questions aligned with answers already stored in the browser.
  let stage=0;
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
  if(settings){
    // Weight the topics as well as the blanks. In harder sessions the shell,
    // job state, relative paths and mixed streams appear more often.
    const topics=[
      [[0,2,6],[0,2,4,5],[0,1,8,9,10]],
      [[0,1,2,3,5,6],[0,1,2,3,4,5],[0,1,3,5,8,9,10]],
      [[0,1,2,3,5,6],[0,1,2,3,4,5],[0,1,3,5,8,9,10]],
      [[1,3,5,6],[0,1,2,3,4,5],[0,1,3,4,5,8,9]]
    ][level];
    topics.forEach((pool,i)=>{
      // Avoid reusing a copy/append/diff puzzle elsewhere in the same test.
      const usedAppend=plan[0]===0||(i===2&&plan[1]===2);
      const appendTopic=[0,2,5][i];
      plan[i]=pick(pool.filter(x=>x!==previous[i]&&(i===0||!usedAppend||x!==appendTopic)));
    });
  }
  const sections=settings?Math.ceil(count/4):3;
  const stages=sections===1?[level===0?0:1]:sections===2?(rand(2)?[0,1]:[1,2]):[0,1,2];
  const session={seed,plan,lines:[],files:{},questions:[],cwd:'~/cs201'};
  const files=session.files;
  function show(command,...output){
    session.lines.push({stage,cwd:session.cwd,command,output});
  }
  function ask(answers,why,output=[],options={}){
    if(!Array.isArray(answers))answers=[answers];
    const index=session.questions.length;
    const q={answers,why,stage,...options};
    session.questions.push(q);
    session.lines.push({stage,cwd:session.cwd,index,output});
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
  let [raw,original,other,mid,result,archive]=shuffle(['batch','roster','entries','queue','index','samples','names','items','records','list','input','log']);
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
  const payload=words.map((w,i)=>{
    if(plan[1]===3)return i%2?w.toUpperCase():w;
    if(plan[1]===4)return (i%3?'IN':'OUT')+':'+w;
    if(plan[1]===5&&!settings)return w+':'+(i%2?'B':'A');
    return w;
  });
  const data=payload;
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
  stage=1;
  if(!stages.includes(0)){
    session.cwd='~/cs201';
    for(const file of Object.keys(files))delete files[file];
    files[raw]=data;
    checkpoint();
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
  // Classroom-style reports. The changing evidence matters more than syntax:
  // harder draws hide the step that explains the next two or three outputs.
  if(settings){
    const fileInfo=file=>ask('file '+file,
      'The filename followed by a colon and a description of the contents is the format of file.',
      [file+': ASCII text']);
    const countRows=file=>flow(`wc -l ${file}`,
      'A single number followed by a filename identifies a line count with a file operand.');
    const compare=(file1,file2)=>{
      show(`diff ${file1} ${file2}`);
      status(0);
    };
    const save=(input,output,why)=>{
      const split=level>=2&&reverse&&!input.includes('|');
      if(split){
        flow(`${input} | tee ${output}`,why+' The same rows appear on screen and in the later file.');
        show(`wc -l ${output}`,lineCount(output));
      }else{
        flow(`${input} > ${output}`,why+' The next prompt appears immediately because the output went to a file.');
        show('cat '+output,files[output].join('\n'));
      }
    };
    switch(plan[1]){
      case 0:{
        // Inspect, take an end of the input, then move its boundary.
        const limit=k+2;
        const part=reverse?'tail':'head';
        const opposite=reverse?'head':'tail';
        fileInfo(raw);
        save(`${part} -n ${limit} ${raw}`,mid,'Count the displayed lines and match their order to the beginning or end of the source.');
        if(level>=2)flow(`nl ${raw} | ${part} -n ${limit}`,
          'Look at the numbers. Numbering before the selection preserves the original row positions.');
        else countRows(mid);
        const selected=level===3?`${part} -n ${limit-1} ${mid} | ${opposite} -n ${k}`:`${opposite} -n ${k} ${mid}`;
        save(selected,result,level===3?'The outside rows both disappear. First trim one edge and then take the wanted rows from the other end.':'Take the other end of the shorter file. The same count on the original file would select different lines.');
        if(extra[1])flow(`wc -l < ${result}`,'Reading the file on standard input suppresses the filename next to the count.');
        break;
      }
      case 1:{
        const pattern=level<2?'^'+prefix:'^'+prefix+'..$';
        const why=level<2?`Select lines beginning with ${prefix}. Keep the original order and all repeats.`:
          `Match three letters starting with ${prefix}. The longer word ${c} shares the prefix, so anchor both ends.`;
        if(level>=2)flow(`grep '${pattern}' ${raw} | wc -l`,why+' Count the matching lines without a filename.');
        else fileInfo(raw);
        save(`grep '${pattern}' ${raw}`,mid,why);
        flow(`${take} ${mid}`,'Work from the selected rows. The earlier filter changes which words are at the ends.');
        save(level===3?`sort ${mid} | uniq -c`:`sort -u ${mid}`,result,
          level===3?'Bring repeated matches together before counting them.':'Keep one copy of each selected word in sorted order.');
        if(extra[1])flow(`grep -v '${pattern}' ${raw}`,'The rejected lines return in their original order. Invert the earlier test.');
        break;
      }
      case 2:{
        const m=3+rand(3);
        const useFirst=reverse||level===0;
        const command=useFirst?`head -n ${m} ${raw}`:`tail -n ${m} ${raw}`;
        const marker=pick(['done','end','stop']);
        save(command,mid,'Compare the boundaries of these rows with the input. Their order stays unchanged.');
        ask([`cp ${mid} ${result}`,`cat ${mid} > ${result}`,`cp -p ${mid} ${result}`,command+' > '+result],
          'The silent comparison means the new report is initially identical to the short file. Both names must survive.');
        files[result]=files[mid].slice();
        show(`diff ${mid} ${result}`);
        ask(`echo ${marker} >> ${result}`,
          'The later difference shows the old rows are still present and only one footer was added. Use append.');
        files[result].push(marker);
        if(level>=2)answerDiff(result,mid,[`${m+1}d${m}`,'< '+marker],
          'A < marker puts the extra line on the left. Removing it from the longer file gives the shorter one.');
        else answerDiff(mid,result,[`${m}a${m+1}`,'> '+marker],
          'The > marker puts the extra line in the second file. The addition comes after the original final row.');
        if(extra[1])status(1);
        break;
      }
      case 3:{
        // Use a letter whose two case variants are both present.
        const letter=d[0];
        const match=`grep -i '^${letter}' ${raw}`;
        flow(`grep '^${letter}' ${raw}`,'The lowercase spelling matches. The uppercase spelling is missing.');
        save(match,mid,'Both cases now appear, but the spelling on each row is unchanged. Ignore case during the search.');
        if(level>=2)flow(`${match} | wc -l`,'Count all case variants of the matching lines, including duplicates.');
        else countRows(mid);
        save(`tr A-Z a-z < ${mid}`,result,'The same rows now have a uniform case. Translate capitals using standard input.');
        if(extra[1])flow(`sort ${result} | uniq -c`,'Group the normalized rows before counting. Case no longer separates them.');
        break;
      }
      case 4:{
        const tag=reverse?'OUT':'IN';
        if(level>=2)flow(`grep '^${tag}:' ${raw} | head -n 2`,
          'Find the first two matching records, even when the first two source lines do not both match.');
        else fileInfo(raw);
        save(`grep '^${tag}:' ${raw}`,mid,`Keep every ${tag} record in source order, including the labels.`);
        flow(`grep -v '^${tag}:' ${raw}`,'These are the lines excluded from the earlier file. Invert the match or look for the other label.');
        save(level===3?`cut -d: -f2 ${mid} | sort`:`cut -d: -f2 ${mid}`,result,
          'Use the colon as a field separator. The names are in the second field.'+(level===3?' The names also appear in sorted order.':''));
        if(extra[1])countRows(result);
        break;
      }
      case 5:{
        const order=reverse?'sort -r':'sort';
        save(`${order} ${raw}`,mid,'The same lines appear in '+(reverse?'reverse ':'')+'alphabetical order. Keep the duplicates.');
        flow(`uniq ${mid}`,'Equal rows are now adjacent. Collapse each run to one line.');
        if(level>=2)save(`uniq -c ${mid}`,result,'Each number is the length of a run in the sorted file. The label is preserved.');
        else save(`${take} ${mid}`,result,'Take the requested end of the sorted rows, keeping any repeats.');
        if(level===3)flow(`sort -nr ${result} | head -n 2`,'Use the counts as numbers and select the two highest, breaking ties in reverse lexical order.');
        else countRows(result);
        if(extra[1])flow(`wc -c < ${result}`,'The byte count includes spaces and one newline per row. Standard input omits the name.');
        break;
      }
    }
  }else switch(plan[1]){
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
      const last=payload.length-1-rand(2);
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
  if(!settings&&extra[1]){
    flow(`wc -c < ${result}`,`There are ${bytes(files[result])} bytes in ${result}, including padding and a newline per row. Standard input suppresses the filename.`);
  }
  // Longer sessions pass the current report through additional linked tasks.
  // Do not duplicate the ending's main operation or add disconnected puzzles.
  const endingTopic={0:'access',3:'shell',4:'streams',5:'revision',10:'shell'}[plan[2]];
  const bridges=shuffle(['revision','repeats','access','streams','shell']
    .filter(kind=>kind!==endingTopic&&(kind!=='streams'||level>=2)));
  for(let step=0;step<sections-3;step++){
    stage=step+3;
    stages.push(stage);
    const source=result;
    const rows=files[source];
    const length=rows.length;
    const count=String(length);
    const name=pick(['sheet','view','report','summary'])+(step+1);
    // Keep the final choice available if it would otherwise repeat its slot.
    const slot=bridges.findIndex((kind,i)=>kind!==previous[stage]&&
      !(bridges.length===2&&step+1<sections-3&&bridges[1-i]===previous[stage+1]));
    const [kind]=bridges.splice(slot,1);
    plan.push(kind);
    const fromEnd=!!rand(2);
    switch(kind){
      case 'revision':{
        const tag=pick(['DONE','CLOSED','END']);
        const draft=name+'.tmp';
        ask([`cp ${source} ${draft}`,`cat ${source} > ${draft}`,`cp -p ${source} ${draft}`],
          'The new draft starts with every line of the previous report. The original still exists for the later comparison.');
        files[draft]=rows.slice();
        show(`wc -l ${draft}`,lineCount(draft));
        ask(`echo ${tag} >> ${draft}`,`Only the footer changes. Append ${tag} without removing the first ${count} lines.`);
        files[draft].push(tag);
        show(`diff ${source} ${draft}`,`${count}a${length+1}`,'> '+tag);
        flow(`head -n ${count} ${draft} > ${name}`,
          'The comparison below shows the footer missing again. Keep every earlier line in a new file.');
        session.questions.at(-1).answers.push(`cp ${source} ${name}`);
        show(`diff ${name} ${source}`);
        answerDiff(draft,name,[`${length+1}d${count}`,'< '+tag],
          'The deletion brings the longer draft back to the shorter report. A < line belongs to the first operand.');
        session.questions.at(-1).answers.push(`diff ${draft} ${source}`);
        break;
      }
      case 'repeats':{
        const pair=name+'.pair';
        const slice=fromEnd?'tail':'head';
        const num=Math.min(length-1,1+rand(2))||1;
        flow(`cat ${source} ${source} > ${pair}`,
          'The first and second halves are identical copies of the report. Give both input names to the same command.');
        show(`cat ${pair}`,...files[pair]);
        flow(`sort ${pair} | uniq -c`,'Every original row now occurs twice. Group matches before counting them.');
        flow(`${slice} -n ${num} ${pair} >> ${pair}.extra`,
          `The extra file holds the ${fromEnd?'last':'first'} ${num} rows. Either redirect works on a new file.`);
        show(`cat ${pair}.extra`,...files[pair+'.extra']);
        const pipeline=level>=2?'sort | uniq -c':'sort';
        flow(`cat ${pair} ${pair}.extra | ${pipeline} > ${name}`,
          'The extra rows raise the frequency of selected words. Combine both files before ordering the result.');
        show(`cat ${name}`,...files[name]);
        break;
      }
      case 'access':{
        const initial=pick(['640','644','600']);
        const owner=pick(['tutors','readers','reviewers']);
        const target=pick(['660','740','750']);
        flow(`cat ${source} > ${name}`,
          'The comparison is silent, so preserve the source and create an identical second file.');
        session.questions.at(-1).answers.push(`cp ${source} ${name}`);
        show(`diff ${source} ${name}`);
        show(`chmod ${initial} ${name}`);
        ask([`ls -l ${name}`,`ls -ld ${name}`,`ls -la ${name}`],
          'The listing describes one file with type, permissions, owner and group.',[perms(name,initial)]);

        show('groups','students '+owner);
        ask([`chgrp ${owner} ${name}`,`chown :${owner} ${name}`],
          'The owner and permissions stay put. Change only the group to match the new listing.');
        show('ls -l '+name,perms(name,initial,owner));
        change(name,initial,target,target,'Convert each final triplet to an octal digit. Only this file changes, not the default mask.');
        show('ls -l '+name,perms(name,target,owner));

        break;
      }
      case 'streams':{
        const bad='lost'+step;
        const err=name+'.err',mixed=name+'.both',tmp=name+'.tmp';
        const failure=`cat: ${bad}: No such file or directory`;
        ask([`cat ${source} ${bad} > ${tmp} 2> ${err}`,`cat ${bad} ${source} > ${tmp} 2> ${err}`,
          `cat ${source} ${bad} 2> ${err} > ${tmp}`,`cat ${bad} ${source} 2> ${err} > ${tmp}`],
          'Both streams leave the terminal, but land in different files. The message goes through descriptor 2 and the report through descriptor 1.');
        files[tmp]=rows;files[err]=[failure];
        show('cat '+err,failure);
        show(`diff ${source} ${tmp}`);
        const order=fromEnd?[source,bad]:[bad,source];
        const cmd='cat '+order.join(' ');
        ask([cmd+' &> '+mixed,cmd+' > '+mixed+' 2>&1',cmd+' >& '+mixed],
          'Capture both streams in one file. The comparison reveals whether the failed read occurred before or after the valid one.');
        files[mixed]=fromEnd?[...rows,failure]:[failure,...rows];
        show(`diff ${tmp} ${mixed}`,fromEnd?`${count}a${length+1}`:'0a1','> '+failure);
        flow(`grep '^cat:' ${mixed} | wc -l`,
          'The diagnostic is the only matching row. Send matching lines to the counter on standard input.');
        flow(`grep -v '^cat:' ${mixed} > ${name}`,
          'Exclude the diagnostic before saving the recovered report. Its contents must match the earlier regular output.');
        session.questions.at(-1).answers.push(`cp ${tmp} ${name}`,`cp ${source} ${name}`);
        show(`diff ${tmp} ${name}`);
        break;
      }
      case 'shell':{
        const field=pick(['DOC','REPORT','INPUTFILE']);
        show('unset '+field);
        ask(`${field}=${source}`,'The parent knows the filename, but the first child does not. A plain assignment stays local.');
        show(`echo "$${field}"`,source);
        const probe=`sh -c 'echo "[$${field}]"'`;
        show(probe,'[]');
        ask([`export ${field}`,`export ${field}=$${field}`,`export ${field}=${source}`],
          'The same child shell command can now read the value. Export the existing variable.');
        show(probe,'['+source+']');
        ask([`cp "$${field}" ${name}`,`cp ${source} ${name}`,`cat "$${field}" > ${name}`,`cat ${source} > ${name}`],
          'The next comparison is silent. The new name must be a copy of the file referenced by the variable.');
        files[name]=rows;
        show(`diff "$${field}" ${name}`);
        ask([`unset ${field}`,`unset -v ${field}`],
          'The variable disappears from the parent and child. Assigning an empty value would leave the variable name visible to set.');
        show(`set | grep '^${field}='`);
        show(probe,'[]');
        break;
      }
    }
    result=name;
  }

  stage=2;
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
      if(settings){
        ask('getent group '+group,'The colon-separated group record has a name, group ID and membership list. Use the group from the previous listing.',
          [group+':x:4810:student,alex']);
        change(result,m,final,final,'Compare the three triplets. Keep the same group and change the permission bits on the report.');
        show(`ls -l ${result}`,perms(result,final,group));
        if(extra[2])ask([`ls -l ${raw}`,`ls -ld ${raw}`,`ls -la ${raw}`],'The name at the end belongs to the source data. The change to the report leaves the original alone.',[perms(raw,'644')]);
        break;
      }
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
      const scriptFirst=level===3||(level===2&&reverse);
      const keep=scriptFirst?1:2,stop=3-keep;
      const scriptPid=pid+5*(keep-1),sleepPid=pid+5*(stop-1);
      const sleep=`sleep ${t1}`;
      const launchSleep=()=>show(sleep+' &',`[${stop}] ${sleepPid}`);
      if(!scriptFirst)launchSleep();
      ask(run+' &','The later job table identifies both arguments. The bracketed job number and immediate prompt show this ran in the background.',[`[${keep}] ${scriptPid}`]);
      if(scriptFirst)launchSleep();
      if(settings){
        const processes=[[pid-41,'bash'],[sleepPid,'sleep'],[scriptPid,job.slice(6)],
          [scriptPid+1,'sleep'],[pid+9,'ps']].sort((a,b)=>a[0]-b[0]);
        const output=['  PID TTY          TIME CMD',...processes.map(([id,cmd])=>
          ' '+id+' pts/2    00:00:00 '+cmd)];
        ask('ps','This list uses process IDs. The script also starts a sleep of its own, so there are more processes than shell jobs.',output);
      }
      const table=terminated=>[1,2].map(i=>{
        const done=terminated&&i===stop;
        const marker=terminated?i===keep:i===2;
        return `[${i}]${marker?'+':'-'}  ${done?'Terminated':'Running'}   ${i===stop?sleep:run}${done?'':' &'}`;
      });
      ask('jobs','The shell numbers these jobs separately from their process IDs. The plus marks the current one.',table(false));
      const target=scriptFirst?['kill %+','kill %%']:['kill %-'];
      ask([`kill %${stop}`,...target,`kill ${sleepPid}`,`kill -TERM %${stop}`,`kill -15 ${sleepPid}`],
        `The plain sleep is job ${stop} and PID ${sleepPid}. The script must survive to print the report.`);
      show('jobs',...table(true));
      const foreground=[`fg %${keep}`,'fg','fg %+','fg %%',`fg ${keep}`,`%${keep}`];
      if(extra[2]&&(!settings||level>=2)){
        ask(foreground,'Bring the remaining job forward. Ctrl-Z then suspends it without starting a new process.',[run,'^Z',`[${keep}]+  Stopped   ${run}`]);
        ask([`bg %${keep}`,'bg','bg %+','bg %%',`bg ${keep}`],'Resume the same suspended job in the background. The job number remains unchanged and the prompt returns.',[`[${keep}]+ ${run} &`]);
        show(`fg %${keep}`,run,...rows);
      }else ask(foreground,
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
      if(settings)flow(`tail -n 2 ${result}`,
        'Read the last two rows of the longer report. The final row is the one you just appended.');
      else flow(`sort ${result} | uniq -c | sort -nr | head -n 1`,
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
    case 8:{
      const parent=session.cwd,base=parent.replace('~','/home/student');
      show('mkdir '+sub);
      ask([`cp ${result} ${sub}`,`cp ${result} ${sub}/`,`cp ${result} ${sub}/${result}`,`cat ${result} > ${sub}/${result}`],
        'Both the parent and child still contain the report. The comparison proves that the copy kept the original name.');
      show('ls '+sub,result);
      ask([`cd ${sub}`,`cd ${parent}/${sub}`,`cd ${base}/${sub}`],
        'The prompt now ends in the name of the new directory. Changing into it does not print a path.');
      session.cwd+='/'+sub;
      show(`diff ${result} ../${result}`);
      if(level<2)ask(['pwd','echo $PWD'],'The printed path is the absolute form of the current prompt.',[base+'/'+sub]);
      else ask(['echo $OLDPWD','printenv OLDPWD'],
        'This is the parent path. The next prompt stays in the child, so display the previous directory without switching.',[base]);
      ask(['cd -','cd .. && pwd','cd "$OLDPWD" && pwd'],
        'The prompt switches back and the shell prints its destination. cd with a dash does both.',[base]);
      session.cwd=parent;
      if(extra[2])ask(['echo $OLDPWD','printenv OLDPWD'],'The two path variables traded places when you switched back.',[base+'/'+sub]);
      break;
    }
    case 9:{
      const shortcut=pick(['viewrows','readlog','report']);
      const op=reverse?'tail':'head';
      const nlines=Math.min(2,rows.length);
      const fragment=reverse?rows.slice(-nlines):rows.slice(0,nlines);
      show(`which ${op}`,'/usr/bin/'+op);
      ask(`alias ${shortcut}='${op} -n ${nlines}'`,
        'The next line reveals the shortcut and its full replacement. Quote the value and keep spaces away from the equals sign.');
      ask('type '+shortcut,'Bash can identify its own aliases. A PATH search alone would miss them.',
        [shortcut+" is aliased to \u0060"+op+' -n '+nlines+"'"]);
      ask([`${shortcut} ${result}`,`${op} -n ${nlines} ${result}`],
        'Use the shortcut on the final report. Its expansion selects the indicated end of the file.',fragment);
      show(`alias ${shortcut}='wc -l'`);
      ask([`${shortcut} < ${result}`,`wc -l < ${result}`,`cat ${result} | wc -l`],
        'The shortcut has changed meaning. Standard input keeps the filename out of the count.',[String(rows.length)]);
      if(extra[2])ask(`alias ${shortcut}`,'Printing a single alias shows its latest definition, including the surrounding quotes.',[`alias ${shortcut}='wc -l'`]);
      break;
    }
    case 10:{
      const who=pick(['ME','EGO','OWNER']);
      const report='student.'+result;
      show('unset '+who);
      ask(['whoami','echo $USER','id -un','printenv USER'],
        'The login name is the part before the at sign in the prompt. A plain username has no numeric ID attached.',['student']);
      ask([`${who}=$(whoami)`,`${who}=$USER`,`${who}=\`whoami\``,`${who}=student`,`${who}=$(id -un)`],
        'The following echo reads a new variable. Command substitution stores the output of whoami without its trailing newline.');
      show(`echo "$${who}.${result}"`,report);
      ask([`cp ${result} "$${who}.${result}"`,`cp ${result} ${report}`,`cp ${result} $USER.${result}`,
        `cp ${result} $(whoami).${result}`,`cat ${result} > ${report}`],
        'The dot ends the variable name. The comparison shows that the original and the file prefixed with the username are identical.');
      files[report]=rows;
      show(`diff ${result} "$${who}.${result}"`);
      if(extra[2])status(0);
      ask([`wc -l "$${who}.${result}"`,`wc -l ${report}`,`wc -l $USER.${result}`],
        'The filename beside the count includes the expanded name. Pass the copy as a file argument.',[lineCount(report)]);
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
  return settings?chooseBlanks(session,stages,settings,rand):session;
}
