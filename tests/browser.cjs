// Requires Playwright and Chrome. The app itself needs neither.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const {resolve}=require('node:path');
(async()=>{
  const browser=await chromium.launch({channel:'chrome',headless:true});
  const url=pathToFileURL(resolve(process.argv[2]||'index.html')).href;
  try{
    const page=await browser.newPage({viewport:{width:1280,height:800},offline:true});
    page.setDefaultTimeout(3500);
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())});
    await page.goto(url);
    const assertPage=async expression=>assert.ok(await page.evaluate(expression),expression);
    const click=id=>page.locator('#'+id).click();
    const input=i=>page.locator('[data-i="'+i+'"]');
    const visible=async selector=>assert.ok(await page.locator(selector).isVisible());
    await assertPage('sheet.questions.length===12&&batch.items.length===1');
    await assertPage('sheet.course&&!!batch.items[0].settings.mix');
    await assertPage('document.querySelector("#intro").textContent.includes("without echo")');
    assert.equal(await page.locator('#intro #keys').innerText(),'# Enter next · Shift+Enter back · ⌘+Enter check');
    await assertPage('message.textContent===""');
    await assertPage('$("#intro").offsetHeight===parseFloat(getComputedStyle($("#intro")).lineHeight)');
    // Load the fixed reference example to exercise its two common mistakes.
    await page.evaluate('start({seed:401,prior:[],settings:{style:"course",level:2,count:12,classic:true}})');
    await click('check');await assertPage('message.textContent.includes("Enter a command")');
    const reviewKeys=await page.evaluate('sheet.questions.map(q=>q.answers[0])');
    for(let i=0;i<reviewKeys.length;i++)await input(i).fill(reviewKeys[i]);
    await assertPage('message.textContent===""');
    await click('check');await assertPage('marks.every(m=>m==="yes")');
    await page.reload();await assertPage('sheet.course&&marks.every(m=>m==="yes")');
    await input(2).fill(reviewKeys[2].replace('stat ','file '));
    await input(3).fill(reviewKeys[3].replace(' &',''));
    await click('check');await assertPage('marks[2]==="no"&&marks[3]==="no"');
    await visible('#clue2');assert.match(await page.locator('#clue2').innerText(),/inode/);
    assert.equal(await page.locator('#line2 code').isVisible(),false);
    await input(2).fill(reviewKeys[2]);await click('check');
    await assertPage('marks[2]==="yes"&&!document.querySelector("#clue2")');
    await click('show');await visible('#line2 code');await click('show');
    for(let i=0;i<11;i++){
      await click('new');
      await assertPage('!signature(sheet).commands.includes("source")');
      if(i===4)await page.reload();
    }
    // Refresh an older untouched batch while retaining its dimensions.
    await page.evaluate(`localStorage.setItem(storage,JSON.stringify({
      items:Array.from({length:8},(_,i)=>({seed:i,prior:[],settings:{level:2,count:16}})),pos:0,deck:[]
    }))`);
    await page.reload();
    await assertPage('sheet.course&&sheet.questions.length===16&&batch.items.length===8');
    // Preserve a partially answered older set with its original grading key.
    await page.evaluate('start({seed:1,prior:[],settings:{level:2,count:16}})');
    await input(1).fill('saved work');
    await page.reload();await assertPage('!sheet.course&&answers[1]==="saved work"');
    await click('new');await assertPage('sheet.course&&sheet.questions.length===16');
    await click('undo');await assertPage('!sheet.course&&answers[1]==="saved work"');
    await page.evaluate('start({seed:0,prior:[]})');
    await assertPage('document.querySelector("#screen").innerText.includes(\'echo "$SRC"\')');
    await assertPage('!document.querySelector("#screen").innerText.includes("undefined")');
    await assertPage('document.querySelector(".prompt").innerText==="student@zoo:~/cs201$ "');
    await assertPage('getComputedStyle(document.querySelector(".blank .point"),"::after").visibility==="visible"');
    await click('expand');
    await assertPage('document.querySelector("main").classList.contains("expanded")');
    await page.keyboard.press('Escape');
    await assertPage('!document.querySelector("main").classList.contains("expanded")');
    const quoted='grep "a b" < names | sort -u';
    await input(0).fill(quoted);
    await page.keyboard.press('Control+e');
    await page.keyboard.press('Control+u');
    assert.equal(await input(0).inputValue(),'');
    await page.keyboard.press('Control+y');
    assert.equal(await input(0).inputValue(),quoted);
    await page.reload();
    assert.equal(await input(0).inputValue(),quoted);
    const original=await page.evaluate('sheet.seed');
    await input(0).fill('<img src=x onerror=alert(1)>');
    await page.keyboard.press('Enter');
    await assertPage('document.activeElement.dataset.i==="1"');
    await page.keyboard.press('Shift+Enter');
    await assertPage('document.activeElement.dataset.i==="0"');
    await page.keyboard.press('Meta+Enter');
    await visible('#line0 summary');
    await page.locator('#line0 summary').click();
    await visible('#line0 code');
    await click('new');
    assert.notEqual(await page.evaluate('sheet.seed'),original);
    await click('undo');
    assert.equal(await page.evaluate('sheet.seed'),original);
    assert.equal(await input(0).inputValue(),'<img src=x onerror=alert(1)>');
    await page.reload();await assertPage('marks[0]==="no"');
    await click('guide');await page.fill('#search','chmod');
    await assertPage('document.querySelector("#entries code").textContent==="chmod"');
    await page.selectOption('#topic','4');await visible('#entries section:first-child');
    await page.keyboard.press('Escape');
    await click('show');await visible('#line0 code');
    await click('show');await assertPage('!revealed');
    const keys=await page.evaluate('sheet.questions.map(q=>q.answers[0])');
    for(let i=0;i<keys.length;i++)await input(i).fill(keys[i]);
    await click('check');await assertPage('marks.every(m=>m==="yes")');
    await page.reload();await assertPage('marks.every(m=>m==="yes")');
    const preset=(row,n)=>page.locator('.counts').nth(row).getByText(String(n),{exact:true}).click();
    for(const total of [8,12,16]){
      await click('size');await visible('#options');
      await preset(0,total);await preset(1,total);
      await click('generate');
      await assertPage('batch.items.length==='+total+'&&document.querySelectorAll(".blank").length==='+total);
      await assertPage('new Set(batch.items.map(item=>item.settings.level)).size===4');
      await assertPage('batch.items.filter(item=>[1,2].includes(item.settings.level)).length==='+total*.75);
      await assertPage('document.querySelector("#prevTest").disabled');
      const key=await page.evaluate('sheet.questions[0].answers[0]');
      const seed=await page.evaluate('sheet.seed');
      await input(0).fill(key);await click('check');
      await click('nextTest');
      await assertPage('batch.pos===1&&answers.every(a=>!a)&&!revealed');
      await input(0).fill('another answer');await click('show');await page.reload();
      await assertPage('batch.pos===1&&revealed&&answers[0]==="another answer"');
      await click('prevTest');
      assert.equal(await input(0).inputValue(),key);
      await assertPage('marks[0]==="yes"&&!revealed&&sheet.seed==='+seed);
      await page.selectOption('#testIndex',String(total-1));
      await assertPage('batch.pos===batch.items.length-1&&document.querySelector("#nextTest").disabled');
      await click('new');await assertPage('batch.pos===0&&batch.items.length==='+total);
      await click('undo');await assertPage('batch.pos===batch.items.length-1');
      await page.selectOption('#testIndex','0');assert.equal(await input(0).inputValue(),key);
    }
    await click('size');
    for(const [selector,value] of [['#testCount','0'],['#testCount','51'],['#blankCount','25'],['#blankCount','2.5']]){
      await page.fill(selector,value);await click('generate');
      await assertPage('options.open&&!document.querySelector("#sizes").checkValidity()');
      await page.fill(selector,'9');
    }
    await page.fill('#testCount','7');await page.fill('#blankCount','17');await page.press('#blankCount','Enter');
    await assertPage('batch.items.length===7&&sheet.questions.length===17&&!options.open');
    await click('new');await assertPage('batch.items.length===7&&sheet.questions.length===17');
    await click('size');await page.keyboard.press('Escape');await assertPage('!options.open');
    await click('size');await page.fill('#testCount','50');await page.fill('#blankCount','24');await click('generate');
    await page.selectOption('#testIndex','49');await page.reload();
    await assertPage('batch.items.length===50&&batch.pos===49&&sheet.questions.length===24');
    for(const width of [320,375,390,560,561,650,768,1280]){
      await page.setViewportSize({width,height:800});
      await assertPage('document.documentElement.scrollWidth<=innerWidth');
      await assertPage('document.querySelector(".bar").scrollWidth<=document.querySelector(".bar").clientWidth+1');
      await assertPage('$("#keys").offsetHeight<=parseFloat(getComputedStyle($("#intro")).lineHeight)');
      await assertPage('$("#intro").offsetHeight<=2*parseFloat(getComputedStyle($("#intro")).lineHeight)');
      await click('size');
      await assertPage('options.scrollWidth<=options.clientWidth+1&&options.clientHeight<500');
      await click('closeOptions');
    }
    await click('size');await preset(0,1);await page.fill('#blankCount','1');await click('generate');
    await assertPage('sheet.questions.length===1&&document.querySelector("#testNav").hidden');
    await click('size');await preset(1,16);await click('generate');
    await assertPage('sheet.questions.length===16&&batch.items.length===1');
    for(const width of [320,390,560,660,768,1024,1440]){
      await page.setViewportSize({width,height:800});
      for(let i=0;i<5;i++){
        const before=await page.evaluate('sheet.plan');
        await click('new');
        const after=await page.evaluate('sheet.plan');
        assert.ok(after.every(x=>!before.includes(x)));
        await assertPage('document.documentElement.scrollWidth<=innerWidth');
        await assertPage('document.querySelectorAll(".blank").length===answers.length');
        await assertPage('!document.querySelector("#terminal").innerText.includes("undefined")');
        await input(1).fill('cat roster | grep -v "^OUT:" | cut -d: -f2 | sort | uniq -c | sort -nr | tee result');
        await assertPage('document.activeElement.scrollHeight<=document.activeElement.clientHeight+1');
        await assertPage('document.activeElement.scrollWidth<=document.activeElement.clientWidth+1');
        await assertPage('document.querySelector("#screen").scrollWidth<=document.querySelector("#screen").clientWidth+1');
        await input(1).fill('');
        await click('show');
        await assertPage('document.documentElement.scrollWidth<=innerWidth');
        await page.evaluate('screenPane.scrollTop=screenPane.scrollHeight');
        await assertPage('screenPane.scrollTop>0');
        await assertPage('screenPane.scrollWidth<=screenPane.clientWidth+1');
        await assertPage('document.querySelector("footer").getBoundingClientRect().bottom<=innerHeight+1');
      }
      await click('guide');await assertPage('document.querySelector("dialog").scrollWidth<=document.querySelector("dialog").clientWidth+1');await click('close');
    }
    assert.deepEqual(errors,[]);
    console.log('Offline browser passed custom sizes, presets, set navigation, validation, grading, reloads, guide, undo, keyboard and responsive layouts.');
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
