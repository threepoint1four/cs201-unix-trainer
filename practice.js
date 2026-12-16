// Small sets are stratified so the mix is apparent without dozens of rolls.
// A queue carries the remaining draw across single-transcript requests.
const LEVELS=['Warm-up','Core','Medium','Medium+'];
const WEIGHTS=[.10,.35,.40,.15];
const MAX_BLANKS=24, MAX_TESTS=50;
function drawLevels(length,last,random=Math.random){
  const pool=[];
  const offset=length<8?random():.5;
  for(let i=0;i<length;i++){
    let ticket=(i+offset)/length;
    let j=0;
    while(j<WEIGHTS.length-1&&ticket>=WEIGHTS[j])ticket-=WEIGHTS[j++];
    pool.push(j);
  }
  const sequence=[];
  while(pool.length){
    // Avoid streaks. Keep an eye on which levels would fill the tail.
    const options=pool.map((level,index)=>({level,index})).filter(({level})=>level!==last);
    const counts=WEIGHTS.map((_,j)=>pool.filter(x=>x===j).length);
    const urgent=options.filter(x=>counts[x.level]*2>pool.length);
    const choices=urgent.length?urgent:options;
    const index=choices.length?choices[Math.floor(random()*choices.length)].index:0;
    last=pool.splice(index,1)[0];
    sequence.push(last);
  }
  return sequence;
}

// Separate the commands being practiced from their operands. For example,
// "source ./date" and ". ./test" are one skill even though the text differs.
function signature(sheet){
  const commands=sheet.questions.map(q=>{
    const cmd=q.answers[0].split(/\s/)[0];
    if(/^[A-Za-z_]\w*=/.test(cmd))return 'assignment';
    return cmd==='.'?'source':cmd;
  });
  return {seed:sheet.seed,topics:sheet.plan,commands};
}
function remember(recent,sheet){
  return [...recent.filter(x=>x.seed!==sheet.seed),signature(sheet)].slice(-11);
}

// Each group contains mutually exclusive ways to test a related skill.
// A shuffled plan is scored using the actual blanks, after hiding commands.
const PRACTICE_GROUPS=[
  ['inspect','read','where','scriptInfo'],['jobs','resume'],['copies'],['shell'],
  ['permissions','mode'],['paths','parent'],['search'],['edits','compare'],
  ['system','account'],['catalog'],['move'],['hidden'],['variables'],
  ['aliases'],['login','machine'],['sort'],['fields'],['case'],
  ['archive','links'],['lookup'],['cleanup'],['redirect'],['locate']
];
const finalTopics=new Set(['inspect','read','scriptInfo','jobs','resume','copies','shell','aliases','variables','lookup']);
function drawTest(count,level,prior,recent){
  const parts=Math.ceil(count/3);
  const previous=new Set([...prior,...(recent.at(-1)?.topics||[])]);
  const used=new Map(),cost=new Map();
  const weight=(map,key,n)=>map.set(key,(map.get(key)||0)+n);
  for(const [age,item] of recent.slice().reverse().entries()){
    for(const op of item.commands)weight(cost,op,[45,13,7,4,3][age]??1);
    for(const topic of item.topics)weight(used,topic,[30,11,6,4,3][age]??1);
  }
  const candidates=PRACTICE_GROUPS.map(group=>group.filter(t=>
    !previous.has(t)&&!(t==='shell'&&cost.has('source'))&&
    !(level<2&&['links','archive','fields','case','variables','resume','locate'].includes(t))
  )).filter(group=>group.length);
  const start=crypto.getRandomValues(new Uint32Array(1))[0];
  // An occasional 12-blank transcript follows the supplied exam from
  // start to finish. The same recent-topic and sourcing limits still apply.
  const model=['scriptInfo','jobs','copies','shell'];
  if(count===12&&!cost.has('source')&&model.every(t=>!previous.has(t))&&
    (!recent.length||!recent.some(item=>item.topics.includes('scriptInfo')))){
    const settings={count,level,style:'course',mix:model,examVersion:2,fullFinal:true};
    return {recipe:{seed:start,prior,settings},sheet:generate(start,prior,settings)};
  }
  let best,lowest=Infinity;
  for(let i=0;i<36;i++){
    const ranked=candidates.map(group=>{
      const topic=group[Math.floor(Math.random()*group.length)];
      return {topic,rank:Math.random()*8+(used.get(topic)||0)};
    }).sort((a,b)=>a.rank-b.rank);
    // Reserve room for topics shared by both finals while letting the
    // remaining slots use the full lecture pool.
    const anchors=ranked.filter(x=>finalTopics.has(x.topic)).slice(0,Math.floor(parts/2));
    const mix=[];
    for(const {topic} of [...anchors,...ranked]){
      if(mix.includes(topic))continue;
      // Keep the less common tools in the rotation without concentrating
      // them into one disproportionately hard test.
      const bonus=['archive','links','fields','case','locate'];
      if(bonus.includes(topic)&&mix.filter(t=>bonus.includes(t)).length>=Math.ceil(parts/4))continue;
      mix.push(topic);
      if(mix.length===parts)break;
    }
    // Metadata and introductory listings describe the initial directory.
    const opener=mix.findIndex(t=>PRACTICE_GROUPS[0].includes(t));
    if(opener>0)[mix[0],mix[opener]]=[mix[opener],mix[0]];
    const settings={count,level,style:'course',mix,examVersion:2};
    const seed=(start+i)>>>0;
    const sheet=generate(seed,prior,settings);
    const record=signature(sheet);
    let score=mix.reduce((sum,t)=>sum+(used.get(t)||0),0);
    const unique=new Set();
    for(const op of record.commands){
      score+=(cost.get(op)||0)+(unique.has(op)?85:0);
      unique.add(op);
    }
    if(score<lowest){
      best={recipe:{seed,prior,settings},sheet};
      lowest=score;
      if(!score)break;
    }
  }
  return best;
}

// Build the whole set against the predicted order, but remember only tests
// actually opened when deciding what the next New test/New set should show.
function newSet(count,length,prior=[],last,remaining=[],recent=[]){
  if(!Number.isInteger(length)||length<1||length>MAX_TESTS)throw RangeError('Invalid test count');
  let deck=[];
  if(length===1)deck=remaining.length?[...remaining]:drawLevels(20,last);
  const levels=length===1?[deck.shift()]:drawLevels(length,last);
  let history=recent;
  const items=levels.map(level=>{
    const {recipe,sheet}=drawTest(count,level,prior,history);
    history=remember(history,sheet);
    prior=sheet.plan;
    return recipe;
  });
  return {items,pos:0,deck,recent};
}

// Rate the actual operation. A short command can require tracking a previous
// shell change, a preserved attribute, a second stream or a relative path.
function complexity(q){
  const a=q.answers[0];
  const pipes=(a.match(/\|/g)||[]).length;
  if(pipes>=3||a.includes('2>&1')||/^[A-Z]+=.* ~\/bin/.test(a))return 4;
  if(pipes>=2||a.includes('$(')||a.includes('&>')||a.includes('2>')||
      /^(cp -p|ln -s|source |tar -c|expr |tr -s|alias |cut -d ' ')/.test(a))return 3;
  if(q.mode){
    const diff=parseInt(q.mode.from,8)^parseInt(q.mode.to,8);
    return (diff&(diff-1))?3:2;
  }
  if(/^(ls |mkdir |cd [^.\-]|rm |echo \$\?|gzip |gunzip |jobs$|wc -[lwc] |type )/.test(a))return 1;
  return 2;
}

// Allocate blanks across every selected stage. Unselected commands become
// evidence in place, so later changes still have their cause in the transcript.
function chooseBlanks(session,stages,settings,random){
  const {count,level}=settings;
  const target=[1.1,2,3,4][level];
  const selected=new Set();
  const ordered=[];
  for(const stage of stages){
    const candidates=session.questions.map((q,index)=>({q,index})).filter(x=>x.q.stage===stage);
    const pairs=candidates.map(({q,index})=>{
      const rank=complexity(q);
      const score=random(1000)/1000-Math.abs(rank-target)*.83;
      return {index,score};
    }).sort((a,b)=>b.score-a.score);
    const minimum=Math.floor(count/stages.length);
    for(const {index} of pairs.splice(0,minimum))selected.add(index);
    ordered.push(...pairs);
  }
  for(const {index} of ordered.sort((a,b)=>b.score-a.score)){
    if(selected.size===count)break;
    selected.add(index);
  }
  const questions=[];
  const lines=[];
  const keep=new Set(stages);
  for(const line of session.lines){
    if(!keep.has(line.stage))continue;
    if(line.index!==undefined){
      const q=session.questions[line.index];
      if(selected.has(line.index)){
        line.index=questions.length;
        questions.push(q);
      }else{
        line.command=q.answers[0];
        delete line.index;
      }
    }
    lines.push(line);
  }
  if(questions.length!==count)throw Error('Incorrect command count');
  return {...session,lines,questions,level};
}
