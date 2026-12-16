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

// Persist the recipe for each transcript. Only the displayed one needs the
// question text, filter inputs, and explanations in memory.
function newSet(count,length,prior=[],last,remaining=[]){
  if(!Number.isInteger(length)||length<1||length>MAX_TESTS)throw RangeError('Invalid test count');
  let deck=[];
  if(length===1)deck=remaining.length?[...remaining]:drawLevels(20,last);
  const levels=length===1?[deck.shift()]:drawLevels(length,last);
  const used=new Set();
  const items=levels.map(level=>{
    const classic=count===12&&typeof prior[0]!=='string';
    const settings={level,count,classic,style:'course'};
    const startingSeed=crypto.getRandomValues(new Uint32Array(1))[0];
    let candidate;
    for(let i=0;i<12;i++){
      candidate=generate((startingSeed+i)>>>0,prior,settings);
      if(!used.has(candidate.plan.join()))break;
    }
    used.add(candidate.plan.join());
    const item={seed:candidate.seed,prior,settings};
    prior=candidate.plan;
    return item;
  });
  return {items,pos:0,deck};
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
