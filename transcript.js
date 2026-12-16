// New transcripts use short, original variations on the course's worked
// examples. Each block leaves visible evidence before moving to another idea.
// Earlier versions of the app can still replay their own saved seeds.
function courseTranscript(seed,previous,{count,level,classic=false,mix,examVersion,fullFinal=false}){
  let n=seed>>>0;
  function rand(max){
    n=(n+0x6d2b79f5)>>>0;
    let z=Math.imul(n^(n>>>15),1|n);
    z^=z+Math.imul(z^(z>>>7),61|z);
    return ((z^(z>>>14))>>>0)%max;
  }
  const pick=values=>values[rand(values.length)];
  const shuffle=values=>{
    const result=values.slice();
    for(let i=result.length-1;i>0;i--){
      const j=rand(i+1);
      [result[i],result[j]]=[result[j],result[i]];
    }
    return result;
  };
  const parts=Math.ceil(count/3);
  let plan,close=false;
  if(mix){
    plan=mix;
  }else{
    // The previous course format stores a seed without an explicit plan.
    const topics=['jobs','copies','shell','permissions','paths','search','edits','system','catalog'];
    // The four core tasks fit a 12-blank transcript in the past final's format.
    // Vary the order, alternate openers and bring in the lecture exercises.
    close=parts>=3&&previous[0]!=='inspect'&&(classic||rand(3)===0);
    const starts=parts===1?['inspect','read','jobs','system','paths','search','permissions']:['inspect','read','where'];
    plan=[close?'inspect':pick(starts.filter(t=>t!==previous[0]))];
    if(close){
      const core=topics.slice(0,3);
      // Match the exam's order on a fresh 12-blank test. Rotate the topics
      // when a preceding transcript already used one in the same position.
      const orders=core.flatMap((a,i)=>[[a,core[(i+1)%3],core[(i+2)%3]],[a,core[(i+2)%3],core[(i+1)%3]]]);
      const order=orders.find(seq=>seq.every((t,i)=>t!==previous[i+1]));
      plan.push(...order.slice(0,parts-1));
    }
    while(plan.length<parts){
      const available=topics.filter(t=>!plan.includes(t)&&t!==previous[plan.length]);
      plan.push(pick(available));
    }
  }
  const files={},lines=[],questions=[];
  const home='~/cs201',path='/home/student/cs201';
  let cwd=home,stage=0;
  function show(command,...output){
    lines.push({stage,cwd,command,output});
  }
  function ask(answers,output,why,options={}){
    if(!Array.isArray(answers))answers=[answers];
    // A plain-data copy may be graded by its visible output and exact file
    // writes only when the exercise already allows redirection for this copy.
    if(answers[0].startsWith('cp ')){
      const equivalent=answers.find(a=>a.startsWith('cat ')&&a.includes(' > '));
      const expected=equivalent&&runFilters(equivalent,files);
      if(expected)options.stream={input:{...files},expected};
    }
    lines.push({stage,cwd,index:questions.length,output});
    questions.push({stage,answers,why,quietCwd:output.length===0?cwd:null,...options});
  }
  function stream(command,why,alternatives=[]){
    const expected=runFilters(command,files);
    if(!expected)throw Error('Invalid example '+command);
    ask([command,...alternatives],expected.out,why,{stream:{input:{...files},expected}});
    Object.assign(files,expected.writes);
  }
  const revised=examVersion===2;
  const plain=mix&&!plan.some(t=>['copies','shell','lookup','scriptInfo'].includes(t));
  const localOnly=revised&&!plain&&(fullFinal||rand(2)===0);
  const sample=plain?pick([
    ['trees.txt','maple','cedar','pine','elm'],
    ['clubs','math club','chess team','film club','solar car'],
    ['courses','CS 201','MATH 120','ECON 110','PHYS 180'],
    ['week.txt','Monday','Tuesday','Wednesday','Thursday'],
    ['cities','New Haven','Boston','New York','Chicago']
  ]):null;
  const name=plain?sample[0]:localOnly?pick(['finch','gecko','otter','heron']):pick(['test','date','sort','cut','find','tr','uniq','paste','printf','logname']);
  const now='Thu Dec 10 03:'+(plan.indexOf('shell')<plan.indexOf('copies')?'20':'24')+':30 PM EST 2026';
  const effects={pwd:path,whoami:'student',date:now,uname:'Linux',hostname:'zoo'};
  const rows=plain?shuffle(sample.slice(1,4)):shuffle(['pwd','whoami',pick(['date','hostname','uname'])]);
  const copy=localOnly?pick(['badger','robin','wren']):name+pick(['2','.bak','.copy']);
  const flags=pick(['644','664']);
  const directory=pick(['lab','review','work','practice']);
  const group=pick(['graders','staff','tutors']);
  const words=pick(['names','colors','labels','words']);
  files[name]=rows;
  if(plan.includes('search')){
    const [a,b,c]=pick([['red','blue','green'],['maple','oak','elm'],['lake','hill','bay']]);
    files[words]=[a+' one',b+' two',a+' three',c+' four',b+' five'];
  }
  // Populate initial files before the first listing. Later blocks see the
  // same names and any edits made earlier in this transcript.
  const colors=['blue','green','red'];
  if(plan.includes('sort')){
    const [a,b,c]=shuffle(colors);
    files.votes=[b,a,b,c,a,a];
  }
  if(plan.includes('fields')){
    const labels=shuffle(['oak','elm','pine','ash']);
    files.scores=labels.map((word,i)=>word+':'+(7+i));
  }
  if(plan.includes('case'))files.teams=shuffle(['Lake','lake','Hill','Bay','LAKE']);
  if(plan.includes('compare')){
    files.early=rows.slice();
    files.late=rows.slice();
    files.late[1]=plain?sample[4]:pick(['id','groups','uptime']);
  }
  const entries=new Set(Object.keys(files));
  const list=()=>[...entries].sort().join('  ');
  let ownerGroup='students',mode=flags,stamp='15:08';
  const bits=value=>[...value].map(x=>['---','--x','-w-','-wx','r--','r-x','rw-','rwx'][+x]).join('');
  const bytes=file=>files[file].reduce((sum,line)=>sum+line.length+1,0);
  const info=(file,modified,access,team)=>
    `-${bits(access)} 1 student ${team} ${bytes(file)} Dec 10 ${modified} ${file}`;
  const listing=()=>info(name,stamp,mode,ownerGroup);
  const wc=()=>stream('wc '+name,'The three counts are lines, words and bytes. A file argument puts its name beside the counts.');
  const cat=()=>stream('cat '+name,plain?'The lines appear in file order. Read the whole file without labels or numbering.':'These are the lines in the local file. Running the commands in it would print their results.');
  const identify=()=>ask('file '+name,[name+': ASCII text'],'The name and a short description of the contents identify file. A detailed record of times and permissions comes from stat.');
  const stat=()=>ask('stat '+name,[
    '  File: '+name,
    `  Size: ${bytes(name)}        Blocks: 8          IO Block: 4096   regular file`,
    `Device: 0,57     Inode: ${200000+rand(800000)}     Links: 1`,
    `Access: (0${mode}/-${bits(mode)})  Uid: (1001/student)  Gid: (201/students)`,
    'Access: 2026-12-10 15:20:00.000000000 -0500',
    'Modify: 2026-12-10 15:08:00.000000000 -0500',
    'Change: 2026-12-10 15:08:00.000000000 -0500',
    ' Birth: -'
  ],'The inode, size and separate access and modification times are the distinctive output of stat.');
  const which=()=>{
    if(localOnly){
      ask('which '+name,['which: no '+name+' in (/usr/local/bin:/usr/bin:/bin)'],
        'The diagnostic lists the directories searched for an executable. The local file exists in the current directory.');
      return;
    }
    ask(['which '+name,'type -P '+name,...(['test','printf'].includes(name)?[]:['command -v '+name,'type -p '+name])],
    ['/usr/bin/'+name],'This is a program on the search path. The file of the same name in the current directory is separate.');
  };
  const inspect=()=>ask(['ls -l '+name,'ls -ld '+name,'ls -la '+name],[listing()],
    'One row with the mode, owner, group, size and timestamp is a long listing for this file.');
  const pwd=()=>ask(['pwd','pwd -P','printenv PWD'],[cwd.replace('~','/home/student')],
    'The absolute directory path matches the current prompt, with the home directory written out.');
  const showSource=()=>{
    if(mix&&!lines.some(line=>line.output.length===rows.length&&line.output.every((s,i)=>s===rows[i])))show('cat '+name,...rows);
  };
  const clock=()=>plan.indexOf('copies')>=0&&stage>plan.indexOf('copies')?'15:24':'15:20';
  const uptime=()=>` ${clock()}:30 up 2 days,  3:18,  2 users,  load average: 0.16, 0.08, 0.05`;
  const topicsByName={
    scriptInfo(){
      show('cat '+name,...rows);
      wc();
      const builtin=pick(['type','alias','cd','pwd']);
      ask('type '+builtin,[builtin+' is a shell builtin'],
        'The shell describes how the name resolves. The wording distinguishes a built-in command from a program on disk.');
      if(!fullFinal)identify();
    },
    inspect(){
      if(level<=1)show('ls',list());
      cat();wc();stat();
    },
    read(){
      show('ls',list());
      identify();cat();
      if(level>=2&&rand(2))stat();else wc();
    },
    where(){
      pwd();
      show('ls',list());
      inspect();cat();
    },
    jobs(){
      const two=!fullFinal&&level>=2&&!close&&rand(2)===1;
      const secs=pick([100,200,300,500,800,1000]);
      const pid=13000+rand(6000);
      const job=two?2:1;
      if(two)show('sleep 900 &','[1] '+(pid-3));
      ask('sleep '+secs+' &',[`[${job}] ${pid}`],
        'Look ahead to the running job for the duration. The immediate job number and PID mean sleep was started with &.');
      const ps=['  PID TTY          TIME CMD',`${pid-11} pts/2    00:00:00 bash`,
        ...(two?[`${pid-3} pts/2    00:00:00 sleep`]:[]),
        `${pid} pts/2    00:00:00 sleep`,`${pid+1} pts/2    00:00:00 ps`];
      const jobs=[...(two?['[1]-  Running   sleep 900 &']:[]),`[${job}]+  Running   sleep ${secs} &`];
      if(revised){
        ask('ps',ps,'Read the PID column and match it to the number printed at launch.');
        ask('jobs',jobs,'The bracketed number is local to the shell. The command and duration identify the running job.');
      }else if(!close&&level>0&&rand(2)){
        ask('ps',ps,'PID, terminal, CPU time and command are the columns of a process snapshot.');
        show('jobs',...jobs);
      }else{
        show('ps',...ps);
        ask('jobs',jobs,'The bracketed numbers belong to this shell. The process list above uses operating system PIDs.');
      }
      const older=two&&rand(2)===1;
      const target=older?1:job,id=older?pid-3:pid;
      const aliases=older?['%-']:['%+','%%'];
      const choices=['%'+target,String(id),...aliases].flatMap(t=>['kill '+t,'kill -TERM '+t,'kill -15 '+t]);
      const terminated=`[${target}]${older?'-':'+'}  Terminated   sleep ${older?900:secs}`;
      ask(choices,revised?[]:[terminated],
        `The terminated duration identifies job ${target}. Use %${target} for its job number or ${id} for its PID.`);
      if(revised){
        const survivor=older?`[2]+  Running   sleep ${secs} &`:'[1]+  Running   sleep 900 &';
        const report=two?(older?[terminated,survivor]:[survivor,terminated]):[terminated];
        show('jobs',...report);
      }else if(two)show('jobs',older?`[2]+  Running   sleep ${secs} &`:'[1]+  Running   sleep 900 &');
    },
    copies(){
      if(mix)show('ls',list());
      const second=()=>info(copy,'15:21',mode,'students');
      const showBoth=()=>show(`ls -l ${name} ${copy}`,listing(),second());
      const ways=[`cp ${name} ${copy}`];
      if(mode===flags)ways.push(`cat ${name} > ${copy}`);
      ask(ways,[],
        'The silent diff means the files match. Both names survive with separate timestamps, so make a copy.');
      files[copy]=rows.slice();entries.add(copy);
      show(!localOnly&&level>=2&&rand(2)?'diff '+name+'*':`diff ${name} ${copy}`);
      showBoth();
      const changeCopy=!fullFinal&&!close&&rand(2);
      const target=changeCopy?copy:name;
      const changes=['touch '+target,'touch -m '+target];
      if(fullFinal)changes.push(`touch -r ${copy} ${name}`,`touch -m -r ${copy} ${name}`);
      ask(changes,[],
        `Only the timestamp on ${target} moves forward. Touching the file keeps its contents and byte count intact.`);
      if(changeCopy)show(`ls -l ${name} ${copy}`,listing(),info(copy,'15:23',mode,'students'));
      else {stamp=fullFinal?'15:21':'15:23';showBoth()}
      if(localOnly||close||!rand(2))which();
      else if(level>=2)ask(['type '+name],['test','printf'].includes(name)?
        [name+' is a shell builtin']:[name+' is /usr/bin/'+name],
        'Bash type explains how a bare command name resolves. The local copy does not change command lookup.');
      else stream('wc -l '+copy,'The unchanged copy has the same number of lines. Pass the copy by name to print it beside the count.');
    },
    shell(){
      showSource();
      const key=pick(['COURSE','CLASS','TITLE','SUBJECT']);
      const label=pick(['Computer Science','Intro to Programming','Data Structures','Unix Basics']);
      const nick=pick(['course','quick','cs201','mycmd','short']);
      const local=['source ./'+name,'. ./'+name,'bash '+name,'bash ./'+name,'sh '+name,'sh ./'+name,'bash < '+name,'sh < '+name];
      if(localOnly)local.push('source '+name,'. '+name);
      if(mode.startsWith('7'))local.push('./'+name);
      ask(local,rows.map(command=>effects[command]),
        'Read the commands near the top in order. The local file produces all these lines. The ./ prefix selects it even when a system command has the same name.');
      ask(`${key}='${label}'`,[],
        'The next line expands a shell variable. Use no spaces around the equals sign and quote the entire value.');
      show(`echo "$${key}"`,label);
      const expansion=close||fullFinal?'alias':pick(['alias','pwd','whoami','ls -l']);
      ask(`alias ${nick}='${expansion}'`,[],
        'The shortcut on the next prompt has a definition in the listing. Alias takes the name and its replacement as a single argument.');
      const definition=`alias ${nick}='${expansion}'`;
      if(expansion==='alias')show(nick,...[definition,"alias ll='ls -l'","alias la='ls -A'"].sort());
      else{
        if(expansion==='ls -l')show(nick+' '+name,listing());
        else show(nick,effects[expansion]);
        show('alias '+nick,definition);
      }
    },
    permissions(){
      const old=mode;
      const addExec=level<=1||rand(2);
      const updated=addExec?'7'+old.slice(1):old==='644'?'664':'644';
      const symbolic=addExec?'u+x':old==='644'?'g+w':'g-w';
      show('ls -l '+name,listing());
      ask([`chmod ${symbolic} ${name}`,`chmod ${updated} ${name}`],[],
        'Compare each triplet. '+(addExec?'Only the owner gained execute permission.':'Only the group write bit changed.'),
        {mode:{file:name,from:old,to:updated}});
      mode=updated;
      inspect();
      if(mix&&rand(2))ask(['groups','id -Gn'],['students '+group],
        'The two membership names appear together with no numeric IDs.');
      else show('groups','students '+group);
      ask([`chgrp ${group} ${name}`,`chown :${group} ${name}`],[],
        'The owner and all nine permission bits stay the same. Change the group name shown in the next listing.');
      ownerGroup=group;
      show('ls -l '+name,listing());
    },
    paths(){
      show('ls',list());
      ask(['mkdir '+directory,'mkdir -p '+directory],[],
        'The new name was absent above. The next prompt inside that directory proves it must be a directory.');
      entries.add(directory);
      show('ls',list());
      ask(['cd '+directory,'cd '+home+'/'+directory,'cd '+path+'/'+directory],[],
        'The directory at the end of the prompt changes. There is no output on the way in.');
      cwd+='/'+directory;
      if(level<2)pwd();else show('pwd',path+'/'+directory);
      show('cat ../'+name,...rows);
      if(level>=2)ask(['cd -','cd .. && pwd','cd "$OLDPWD" && pwd'],[path],
        'The destination prints automatically as the prompt returns to the previous directory. A plain cd .. would be silent.');
      else show('cd ..');
      cwd=home;
      show('pwd',path);
    },
    search(){
      const first=files[words][0].split(' ')[0];
      const last=files[words][1].split(' ')[0];
      show('cat '+words,...files[words]);
      const side=rand(2)?'head':'tail';
      stream(`${side} -n 2 ${words}`,'Match the two lines to the beginning or end of the file. Keep the order from the original.');
      stream(`grep ${first} ${words}`,'Both lines contain the same word. Their original spelling and order stay intact.');
      if(mix&&level>=2&&rand(2)){
        stream(`sort ${words}`,'The same lines appear in alphabetical order, including the two lines that share a first word.');
      }else if(level===3){
        show(`grep ${last} ${words}`,...files[words].filter(row=>row.includes(last)));
        stream(`grep -c ${last} ${words}`,
          'Count the matches from the preceding search. The -c flag gives just the number.');
      }else if(level===2)stream(`grep -v ${last} ${words}`,
        'Compare with the original file. The only lines missing are the ones containing '+last+'. Invert the match with -v.');
      else stream(`wc -l ${words}`,'The filename after a single number points to a count with a file argument. Count the lines.');
    },
    edits(){
      showSource();
      const work=pick(['draft','notes','record']);
      const useStart=rand(2);
      const extra=useStart?rows[0]:rows.at(-1);
      if(level<=1){
        ask([`cp ${name} ${work}`,`cat ${name} > ${work}`],[],
          'The comparison produces no output. Create the second file with the same lines as the first.');
        show(`diff ${name} ${work}`);
      }else show(`cp ${name} ${work}`);
      files[work]=rows.slice();entries.add(work);
      const append=`${useStart?'head':'tail'} -n 1 ${name} >> ${work}`;
      if(level<=1){
        show(append);
        files[work].push(extra);
      }else stream(append,
        'The three original lines stay in place. Read the matching end of the source and append just that line to the copy.');
      show('cat '+work,...files[work]);
      if(level>=2)ask(`diff ${work} ${name}`,['4d3','< '+extra],
        'The extra fourth line is marked <, so the longer file must be on the left.');
      else ask(`diff ${name} ${work}`,['3a4','> '+extra],
        'The > marker puts the additional fourth line in the second file.');
      stream('wc '+work,'All three counts have changed. Count the lines, words and bytes of the longer file.');
    },
    catalog(){
      const catalog=pick(['all.txt','index.txt','list.txt']);
      show('ls',list());
      ask([`ls > ${catalog}`,`ls -1 > ${catalog}`,`ls >> ${catalog}`],[],
        'Redirect the directory listing. Bash creates the destination before ls runs, so its own name appears in the list.');
      entries.add(catalog);
      files[catalog]=[...entries].sort();
      show('cat '+catalog,...files[catalog]);
      if(level<=1)stream('wc '+catalog,'Each filename occupies one line and one word. The byte count includes every newline.');
      else stream('wc -l < '+catalog,'Only the number appears. Read the saved listing through standard input to omit the filename.',
        ['ls | wc -l','ls -1 | wc -l']);
      const side=rand(2)?'head':'tail';
      stream(`${side} -n 1 ${catalog}`,'Match the filename to the first or last line of the saved directory listing.');
    },
    // Principle 1. Follow names across renames, hidden entries and directories.
    move(){
      const before=pick(['tmp','rough','old']);
      const after=pick(['clean','final','ready']);
      show('cp '+name+' '+before);
      entries.add(before);
      show('ls',list());
      ask(`mv ${before} ${after}`,[],'The old name disappears and the new name has the same contents. Rename the file.');
      entries.delete(before);entries.add(after);
      show('ls',list());
      show('diff '+name+' '+after);
      ask('file '+after,[after+': ASCII text'],'This short description reports the contents of the renamed file.');
      ask(['rm '+after,'rm -f '+after,'unlink '+after],[],
        'Only the renamed copy disappears. The original still appears in the final listing.');
      entries.delete(after);show('ls -A',list());
    },
    hidden(){
      const visible=pick(['cache','memo','hint']),hidden='.'+visible;
      show('ls -A',list());
      ask(['touch '+hidden,'> '+hidden,'cat /dev/null > '+hidden],[],
        'The next long listing shows a new empty file. Its leading dot hides it from ordinary ls.');
      show('ls',list());
      const detailed=level>=2;
      const all=[...(detailed?['.','..']:[]),hidden,...[...entries].sort()].join('  ');
      ask(detailed?['ls -a','ls -a .','ls --all']:['ls -A','ls -A .','ls --almost-all'],[all],
        detailed?'The single-dot and double-dot directory entries appear alongside the hidden name. Use lowercase a.':
          'The dotfile appears but the two special directory entries do not. Uppercase A excludes them.');
      show('ls -l '+hidden,`-${bits(flags)} 1 student students 0 Dec 10 ${clock()} ${hidden}`);
      ask(`mv ${hidden} ${visible}`,[],'The following listing includes hidden names. The old name is gone, so remove its leading dot by renaming it.');
      entries.add(visible);files[visible]=[];
      show('ls -A',list());
    },
    parent(){
      const child='box',out='parent.txt';
      show('mkdir '+child);
      entries.add(child);
      show('ls',list());
      ask(['cd '+child,'cd '+home+'/'+child,'cd '+path+'/'+child],[],
        'The prompt moves into the new directory without printing anything.');
      cwd+='/'+child;
      show('ls');
      ask([`ls .. > ${out}`,`ls -1 .. > ${out}`,`ls .. >> ${out}`,`ls ~/cs201 > ${out}`],[],
        'The file lists the parent directory, including the directory you just entered. Save that listing in the empty child.');
      show('cat '+out,...[...entries].sort());
      ask([`mv ${out} ..`,`mv ${out} ../`,`mv ${out} ../${out}`],[],
        'The child is empty again. The parent now contains the same file under its original name.');
      show('ls');show('cd ..');cwd=home;
      files[out]=[...entries].sort();entries.add(out);
      show('ls',list());show('cat '+out,...files[out]);
    },
    cleanup(){
      const folder=pick(['spare','extra','empty']);
      show('ls',list());
      ask(['mkdir '+folder,'mkdir -p '+folder],[],
        'The next command can put a file inside a directory absent from the original listing.');
      entries.add(folder);
      show(`cp ${name} ${folder}/${name}`);
      show('ls '+folder,name);
      ask([`rm ${folder}/${name}`,`rm -f ${folder}/${name}`,`unlink ${folder}/${name}`],[],
        'The next ls can still enter the directory but finds nothing inside. Remove only its file.');
      show('ls '+folder);
      show('ls',list());
      ask('rmdir '+folder,[],'The folder was just emptied. Remove the empty directory to make its name disappear.');
      entries.delete(folder);show('ls',list());
    },
    locate(){
      const root=pick(['labs','notesdir','bin']),leaf=pick(['main.rkt','hw.rkt','lab.rkt']);
      show('mkdir '+root);
      entries.add(root);
      show(`cp ${name} ${root}/${leaf}`);
      show(`touch ${root}/empty.txt`);
      show('ls '+root,'empty.txt  '+leaf);
      ask([`find ${root} -name '*.rkt'`,`find ${root} -name ${leaf}`,`find ${root} -type f -name '*.rkt'`,`ls ${root}/*.rkt`,`ls ${root}/${leaf}`],
        [root+'/'+leaf],'Match the .rkt file inside the directory. The output includes the directory prefix.');
      ask('file '+root+'/empty.txt',[root+'/empty.txt: empty'],'The short description after the colon identifies an empty file.');
      ask(['rm '+root+'/empty.txt','unlink '+root+'/empty.txt','rm -f '+root+'/empty.txt','rm '+root+'/*.txt'],[],
        'Only the empty text file disappears. The copy is still there.');
      show('ls '+root,leaf);
    },
    links(){
      const link=pick(['shortcut','pointer','current']);
      show('ls',list());
      ask(`ln -s ${name} ${link}`,[],'The arrow points from a new symbolic link to its target. Give ln the target first.');
      show('ls -l '+link,`lrwxrwxrwx 1 student students ${name.length} Dec 10 ${clock()} ${link} -> ${name}`);
      ask('file '+link,[link+': symbolic link to '+name],'This reports the link itself. The target contains plain text.');
      show('cat '+link,...rows);
      ask(['rm '+link,'unlink '+link,'rm -f '+link],[],
        'Remove only the link. The last command still reads the target by its own name.');
      show('ls',list());show('cat '+name,...rows);
    },
    // Principle 2. Vary the operation while keeping one short answer per blank.
    sort(){
      const target='ranked';
      show('cat votes',...files.votes);
      const reversed=level>=2&&rand(2);
      const order=reversed?'sort -r':'sort';
      stream(`${order} votes > ${target}`,
        'All six lines survive. Put them in '+(reversed?'reverse ':'')+'alphabetical order and redirect to the new file.');
      entries.add(target);
      show('cat '+target,...files[target]);
      if(level>=2)stream('uniq -c '+target,'Each count is the length of one adjacent group in the sorted file.');
      else stream('uniq '+target,'The sorted file has adjacent copies. Collapse them to a single copy of each word.');
      const edge=rand(2)?'head':'tail';
      stream(edge+' -n 2 '+target,'Match these rows, including duplicate spellings, to one end of the sorted file.');
    },
    fields(){
      show('cat scores',...files.scores);
      const field=1+rand(2);
      stream('cut -d: -f'+field+' scores','Every line contributes its '+(field===1?'first':'second')+' field. The separator is a colon.');
      stream('nl scores','The left column numbers the original lines starting at one. cat -n also works here.');
      const side=pick(['head','tail']);
      stream(side+' -n 1 scores','The single record matches the '+(side==='head'?'first':'last')+' input row without a line number.');
    },
    case(){
      show('cat teams',...files.teams);
      stream('grep -i lake teams','The matching lines keep their capitalization. Ignore case while searching.');
      stream('tr A-Z a-z < teams','Every line survives, including the nonmatches. Read standard input and translate capitals to lowercase.');
      stream('sort teams','Uppercase letters sort before lowercase in the C locale. Use the original file, which has not changed.');
    },
    redirect(){
      const target=pick(['sample','excerpt','piece']);
      showSource();
      const edge=rand(2)?'head':'tail';
      stream(`${edge} -n 2 ${name} > ${target}`,'Two adjacent rows went into a new file. Match their order to the start or end of the original.');
      entries.add(target);
      show('cat '+target,...files[target]);
      stream(`cat ${target} ${name} > joined`,'The new file contains the two selected lines followed by all three original lines. Put the shorter input first.');
      entries.add('joined');
      show('cat joined',...files.joined);
      stream('wc -c < '+target,'Count bytes, including each newline. Reading standard input leaves the filename out.');
    },
    compare(){
      show('cat early',...files.early);
      show('cat late',...files.late);
      const [a,b]=rand(2)?['late','early']:['early','late'];
      ask(`diff ${a} ${b}`,['2c2','< '+files[a][1],'---','> '+files[b][1]],
        'Only line two changed. The line prefixed by < belongs to the first file and the line prefixed by > to the second.');
      ask([`cp ${a} ${b}`,`cat ${a} > ${b}`],[],
        'The next comparison is silent. The next listing of the contents tells you which version was kept.');
      files[b]=files[a].slice();
      show('diff early late');
      show('cat '+b,...files[b]);
      ask(['rm '+a,'rm -f '+a,'unlink '+a],[],'The surviving name is the file you just printed. Delete the other version.');
      delete files[a];entries.delete(a);
      show('ls -A',list());
    },
    // Principle 3. Distinguish similarly shaped system and account output.
    login(){
      const who=['student  pts/2        2026-12-10 13:10 (lab01)','alex     pts/4        2026-12-10 14:25 (lab02)'];
      ask('who',who,'Each line names a logged-in user, terminal, login time and origin.');
      if(rand(2))ask(['last -2','last -n 2'],[
        'alex     pts/4        lab02            Thu Dec 10 14:25   still logged in',
        'student  pts/2        lab01            Thu Dec 10 13:10   still logged in',
        '','wtmp begins Tue Dec  8 12:02:00 2026'],
        'These are the two most recent login records in reverse order. The wtmp footer identifies last.');
      else ask('uptime',[uptime()],'The elapsed time since boot, user count and three load averages form the uptime summary.');
      ask('w',[uptime(),'USER     TTY   FROM   LOGIN@   IDLE   JCPU   PCPU WHAT',
        'student  pts/2 lab01  13:10    0.00s  0.07s  0.01s w',
        'alex     pts/4 lab02  14:25    1:03   0.04s  0.04s bash'],
        'The summary is followed by a table of users and what they are running. The final column even shows your own command.');
    },
    machine(){
      ask('date',['Thu Dec 10 03:'+clock().slice(-2)+':30 PM EST 2026'],
        'This gives the current calendar date, local time, time zone and year.');
      if(rand(2))ask(['uname','uname -s'],['Linux'],'The kernel name is a single word. The host name is already in the prompt.');
      else ask(['uname -n','hostname'],['zoo'],'This is the machine name after the at sign in the prompt. The -n switch prints the network node name.');
      ask('free',['               total        used        free      shared  buff/cache   available',
        'Mem:         8000000     3000000     2000000       20000     3000000     5000000',
        'Swap:        2000000           0     2000000'],
        'The two rows report physical memory and swap. The default display uses kibibytes.');
    },
    account(){
      ask(['whoami','id -un','printenv USER'],['student'],'The answer is just the login name before the at sign in the prompt.');
      ask(['groups','id -Gn'],['students '+group],'The primary and supplementary group names appear on one line without numeric IDs.');
      ask('getent group '+group,[group+':x:482:student,alex'],
        'Look up the named supplementary group. The colon-separated record contains its ID and members.');
    },
    // Principle 4. A small change to the permission string is the clue.
    mode(){
      const note=pick(['handout','reply','paper']);
      const updated=level>=2?pick(['600','640','660','740']):flags==='664'?'660':'640';
      show('ls',list());
      ask(['touch '+note,'> '+note,'cat /dev/null > '+note],[],'A new zero-byte file appears with the current modification time.');
      entries.add(note);files[note]=[];
      show('ls -l '+note,info(note,clock(),flags,'students'));
      ask('chmod '+updated+' '+note,[],'Convert each displayed group of three permissions to one digit. You can also change the corresponding bits symbolically.',
        {mode:{file:note,from:flags,to:updated}});
      ask(['ls -l '+note,'ls -ld '+note,'ls -la '+note],[info(note,clock(),updated,'students')],
        'A long listing of this one file reveals the new mode. There is no directory total.');
    },
    // Principle 5. Keep alias lookup, variables and executable lookup separate.
    aliases(){
      const nick=pick(['whereami','here','place']);
      const target=pick(['pwd','whoami','uname']);
      show('type '+nick,'bash: type: '+nick+': not found');
      ask(`alias ${nick}=${target}`,[],'The next command now runs a familiar utility. The following definition shows the exact shortcut.');
      show(nick,effects[target]);
      ask('type '+nick,[nick+' is aliased to \u0060'+target+"'"],
        'The wording identifies an alias using the shell’s own command lookup.');
      ask(['unalias '+nick,'unalias -a'],[],'The last lookup fails again. Remove the shortcut without changing the program it referred to.');
      show('type '+nick,'bash: type: '+nick+': not found');
    },
    variables(){
      const key=pick(['LAB','TOPIC','UNIT']);
      const value=pick(['File Names','Unix Tools','Shell Jobs','Week Four']);
      show('unset '+key);
      ask(`${key}='${value}'`,[],'The parent can expand the variable, but the child cannot see it yet. Quote the spaces in the value.');
      show(`echo "$${key}"`,value);
      const probe=`sh -c 'echo "[$${key}]"'`;
      show(probe,'[]');
      ask(['export '+key,`export ${key}='${value}'`,`export ${key}=$${key}`],[],
        'The same child shell now inherits the value. Export the variable that is already set.');
      show(probe,'['+value+']');
      ask(['unset '+key,'unset -v '+key],[],'The variable name disappears from the parent shell. Assigning an empty value would still leave a matching line.');
      show(`set | grep '^${key}='`);
    },
    lookup(){
      const cmd=pick(['pwd','cd','type','alias']);
      ask('type '+cmd,[cmd+' is a shell builtin'],'The words shell builtin come from Bash itself. Ask how the shell resolves this command.');
      which();
      if(rand(2))identify();
      else ask('file .',['.: directory'],'The single dot refers to the current directory. The word after the colon identifies its type.');
    },
    archive(){
      const pack=pick(['week.tar','lab.tar','bundle.tar']);
      show(`tar -cf ${pack} ${name}`);
      show('ls '+pack+'*',pack);
      ask('gzip '+pack,[],'The tar file has been compressed. Only the name ending in .gz remains.');
      show('ls '+pack+'*',pack+'.gz');
      ask(['gunzip '+pack+'.gz','gzip -d '+pack+'.gz'],[],
        'Reverse the compression and leave the tar archive intact.');
      show('ls '+pack+'*',pack);
      ask(['tar -tf '+pack,'tar tf '+pack],[name],
        'List the archive members without unpacking or printing their permissions.');
      entries.add(pack);
    },
    // Principle 6. Stop and continue the same running job.
    resume(){
      const seconds=pick([150,240,360]);
      const cmd='sleep '+seconds;
      show(cmd+' &','[1] '+(18001+rand(900)));
      show('jobs','[1]+  Running   '+cmd+' &');
      ask(['fg %1','fg','fg %+','fg %%','%1'],[cmd,'^Z','[1]+  Stopped   '+cmd],
        'The existing job returns to the foreground. The displayed Ctrl-Z then suspends it.');
      ask(['bg %1','bg','bg %+','bg %%'],['[1]+ '+cmd+' &'],
        'Resume that stopped job in the background. It keeps its original number.');
      ask('jobs',['[1]+  Running   '+cmd+' &'],'The bracketed job number and Running label match the job table at the start.');
      show('kill %1','[1]+  Terminated   '+cmd);
    },
    system(){
      ask(['whoami','id -un','printenv USER'],['student'],
        'A single username matches the login at the start of the prompt. The numeric user and group IDs appear separately below.');
      ask('id',[`uid=1001(student) gid=201(students) groups=201(students),482(${group})`],
        'This output lists the numeric user ID, primary group and supplementary groups together.');
      if(level>=2)ask('getent group '+group,[group+':x:482:student,alex'],
        'Read the group name from the preceding ID. A colon-separated record lists the group number and members.');
      else ask(['uname','uname -s'],['Linux'],'The single word is the name of the operating system kernel.');
    }
  };
  for(const topic of plan){
    topicsByName[topic]();
    stage++;
  }
  const transcript={seed,plan,files,lines,questions,cwd,course:true};
  return chooseBlanks(transcript,plan.map((_,i)=>i),{count,level},rand);
}
