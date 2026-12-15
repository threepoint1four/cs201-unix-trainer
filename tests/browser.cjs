const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const {resolve}=require('node:path');
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true});
 try{
 const page=await browser.newPage({viewport:{width:1360,height:900},offline:true});
 page.setDefaultTimeout(3000);
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())});
 const click=act=>page.locator('[data-act="'+act+'"]').first().click();
 const check=async expr=>assert.ok(await page.evaluate(expr),expr);
 const fill=(i,str)=>page.locator('[data-i="'+i+'"]').fill(str);
 const shot=async name=>page.screenshot({path:name+'.png',fullPage:true});
 await page.goto(pathToFileURL(resolve(process.argv[2]||'index.html')).href);
 await shot('desktop');
 await check('document.querySelectorAll(".entry").length===5');
 await fill(0,'ls -A');await click('check');await check('data().marks[0]==="no"');
 await click('compare-0');await click('credit-0');await check('data().marks[0]==="self"');
 await click('compare-0');await check('data().marks[0]==="no"');
 await fill(0,'ls -a');await page.keyboard.press('Enter');await check('selected===1');
 await click('hint');await check('!!document.querySelector(".tip")');
 await fill(1,'mkdir review');await page.reload();await check('data().a[1]==="mkdir review"');
 await fill(2,'cp .draft review/essay.txt');await fill(3,'mv notes.txt review');await fill(4,'cd ./review/');await click('check');
 await check('correct(data())===5');
 await click('progress');await check('document.querySelector(".report").innerText.includes("Files")');
 await click('retry-0');await click('restart-0');await check('!answered(data())');
 await click('reveal');await click('showone');await check('data().marks[0]==="shown"');
 await click('picker');await page.selectOption('#filter','6');await click('pick-17');
 await check('current()===17');await click('next');await click('prev');
 await click('guide');await page.fill('#search','chmod');await check('matches().some(x=>x[1]==="chmod")');
 await click('recall');await click('flip');await click('know');await click('close');
 await page.fill('#search','');await page.selectOption('#guideP','4');await shot('guide');
 await click('exam');await shot('setup');await click('start');await check('exam().ids.length===3');
 await fill(0,'<script>alert(1)</script>');await click('guide');await check('page==="exam"');
 await page.reload();await check('data().a[0].startsWith("<script>")');
 await click('overview');await click('section-2');await click('prev');await click('next');
 await check('!document.querySelector(".feedback")');
 await click('submit');await click('finish');await check('state.history[0].score===0');
 await click('section-0');await check('document.querySelector("[data-i]").readOnly');
 await click('compare-0');await click('credit-0');await check('state.history[0].manual===1&&state.history[0].score===1');
 await click('results');await shot('results');await click('newexam');
 await page.selectOption('#timer','10');await click('start');
 await page.evaluate('state.exam.start-=610000;tick()');await check('exam().done&&exam().timeout');
 await click('newexam');await page.selectOption('#length','6');await click('start');
 for(let j=0;j<6;j++){
    const keys=await page.evaluate('blanks(current()).map(b=>b[0][0])');
    for(let k=0;k<5;k++)await fill(k,keys[k]);
    if(j!==5)await click('next');
 }
 await click('submit');await click('finish');await check('state.history[0].score===30');
 await click('progress');await shot('progress');
 await click('exam');await click('newexam');await click('reviewset');await click('start');
 await check('exam().ids.map(i=>bank[i].p).sort().join("")==="3456"');
 await click('discard');await click('newexam');
 await click('practice');await page.evaluate('restart(0)');
 for(const width of [390,320,768,805,1024,1400]){
   await page.setViewportSize({width,height:850});
   for(const section of ['practice','exam','progress','guide']){
     await click(section);
     if(width===390&&section==='practice')await shot('phone');
     await check('document.documentElement.scrollWidth<=innerWidth');
   }
 }
 await page.setViewportSize({width:390,height:844});
 await page.evaluate('openPage("practice")');
 const report=await page.evaluate(`bank.map((t,i)=>{
   pick(i);const d=data();
   d.a=blanks(i).map(b=>b[0][0]);check();render();
   return [i,correct(d),document.documentElement.scrollWidth,document.querySelectorAll('.entry').length]
 })`);
 assert.deepEqual(report.filter(([i,n,w,l])=>n!==5||w>390||l!==5),[]);
 assert.deepEqual(errors,[]);
 console.log('Offline Chrome passed practice, hints, compare, reveal, persistence, filtering, recall, exams (including timeout and 30/30), progress and six viewport widths. All 30 exercises rendered and graded.');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
