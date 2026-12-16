// New transcripts use short, original variations on the course's worked
// examples. Each block leaves visible evidence before moving to another idea.
// Earlier versions of the app can still replay their own saved seeds.
function courseTranscript(seed,previous,{count,level,classic=false}){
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
  const topics=['jobs','copies','shell','permissions','paths','search','edits','system','catalog'];
  // The four core tasks fit a 12-blank transcript in the past final's format.
  // Vary the order, alternate openers and bring in the lecture exercises.
  const close=parts>=3&&previous[0]!=='inspect'&&(classic||rand(3)===0);
  const starts=parts===1?['inspect','read','jobs','system','paths','search','permissions']:['inspect','read','where'];
  const plan=[close?'inspect':pick(starts.filter(t=>t!==previous[0]))];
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
  const files={},lines=[],questions=[];
  const home='~/cs201',path='/home/student/cs201';
  let cwd=home,stage=0;
  function show(command,...output){
    lines.push({stage,cwd,command,output});
  }
  function ask(answers,output,why,options={}){
    if(!Array.isArray(answers))answers=[answers];
    lines.push({stage,cwd,index:questions.length,output});
    questions.push({stage,answers,why,...options});
  }
  function stream(command,why,alternatives=[]){
    const expected=runFilters(command,files);
    if(!expected)throw Error('Invalid example '+command);
    ask([command,...alternatives],expected.out,why,{stream:{input:{...files},expected}});
    Object.assign(files,expected.writes);
  }
  const name=pick(['test','date','sort','cut','find','tr','uniq','paste','printf','logname']);
  const now='Thu Dec 10 03:'+(plan.indexOf('shell')<plan.indexOf('copies')?'20':'24')+':30 PM EST 2026';
  const effects={pwd:path,whoami:'student',date:now,uname:'Linux',hostname:'zoo'};
  const rows=shuffle(['pwd','whoami',pick(['date','hostname','uname'])]);
  const copy=name+pick(['2','.bak','.copy']);
  const flags=pick(['644','664']);
  const directory=pick(['lab','review','work','practice']);
  const group=pick(['graders','staff','tutors']);
  const words=pick(['names','colors','labels','words']);
  files[name]=rows;
  if(plan.includes('search')){
    const [a,b,c]=pick([['red','blue','green'],['maple','oak','elm'],['lake','hill','bay']]);
    files[words]=[a+' one',b+' two',a+' three',c+' four',b+' five'];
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
  const cat=()=>stream('cat '+name,'These are the lines in the local file. Running the commands in it would print their results.');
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
  const which=()=>ask(['which '+name,'type -P '+name,...(['test','printf'].includes(name)?[]:['command -v '+name,'type -p '+name])],
    ['/usr/bin/'+name],'This is a program on the search path. The file of the same name in the current directory is separate.');
  const inspect=()=>ask(['ls -l '+name,'ls -ld '+name,'ls -la '+name],[listing()],
    'One row with the mode, owner, group, size and timestamp is a long listing for this file.');
  const pwd=()=>ask(['pwd','pwd -P','printenv PWD'],[cwd.replace('~','/home/student')],
    'The absolute directory path matches the current prompt, with the home directory written out.');
  const topicsByName={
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
      const two=level>=2&&!close&&rand(2)===1;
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
      if(!close&&level>0&&rand(2)){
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
      ask(choices,[`[${target}]${older?'-':'+'}  Terminated   sleep ${older?900:secs}`],
        `The terminated duration identifies job ${target}. Use %${target} for its job number or ${id} for its PID.`);
      if(two)show('jobs',older?`[2]+  Running   sleep ${secs} &`:'[1]+  Running   sleep 900 &');
    },
    copies(){
      const second=()=>info(copy,'15:21',mode,'students');
      const showBoth=()=>show(`ls -l ${name} ${copy}`,listing(),second());
      const ways=[`cp ${name} ${copy}`];
      if(mode===flags)ways.push(`cat ${name} > ${copy}`);
      ask(ways,[],
        'The silent diff means the files match. Both names survive with separate timestamps, so make a copy.');
      files[copy]=rows.slice();entries.add(copy);
      show(level>=2&&rand(2)?'diff '+name+'*':`diff ${name} ${copy}`);
      showBoth();
      const changeCopy=!close&&rand(2);
      const target=changeCopy?copy:name;
      ask(['touch '+target,'touch -m '+target],[],
        `Only the timestamp on ${target} moves forward. Touching the file keeps its contents and byte count intact.`);
      if(changeCopy)show(`ls -l ${name} ${copy}`,listing(),info(copy,'15:23',mode,'students'));
      else {stamp='15:23';showBoth()}
      if(close||!rand(2))which();
      else if(level>=2)ask(['type '+name],['test','printf'].includes(name)?
        [name+' is a shell builtin']:[name+' is /usr/bin/'+name],
        'Bash type explains how a bare command name resolves. The local copy does not change command lookup.');
      else stream('wc -l '+copy,'The unchanged copy has the same number of lines. Pass the copy by name to print it beside the count.');
    },
    shell(){
      const key=pick(['COURSE','CLASS','TITLE','SUBJECT']);
      const label=pick(['Computer Science','Intro to Programming','Data Structures','Unix Basics']);
      const nick=pick(['course','quick','cs201','mycmd','short']);
      const local=['source ./'+name,'. ./'+name,'bash '+name,'bash ./'+name,'sh '+name,'sh ./'+name,'bash < '+name,'sh < '+name];
      if(mode.startsWith('7'))local.push('./'+name);
      ask(local,rows.map(command=>effects[command]),
        'Read the commands near the top in order. The local file produces all these lines. The ./ prefix selects it even when a system command has the same name.');
      ask(`${key}='${label}'`,[],
        'The next line expands a shell variable. Use no spaces around the equals sign and quote the entire value.');
      show(`echo "$${key}"`,label);
      const expansion=close?'alias':pick(['alias','pwd','whoami','ls -l']);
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
      show('groups','students '+group);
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
      if(level===3){
        show(`grep ${last} ${words}`,...files[words].filter(row=>row.includes(last)));
        stream(`grep -c ${last} ${words}`,
          'Count the matches from the preceding search. The -c flag gives just the number.');
      }else if(level===2)stream(`grep -v ${last} ${words}`,
        'Compare with the original file. The only lines missing are the ones containing '+last+'. Invert the match with -v.');
      else stream(`wc -l ${words}`,'The filename after a single number points to a count with a file argument. Count the lines.');
    },
    edits(){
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
