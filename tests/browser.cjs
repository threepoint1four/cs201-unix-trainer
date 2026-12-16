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
    await assertPage('sheet.questions.length>=12&&sheet.questions.length<=15');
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
    for(const width of [320,390,560,660,768,1024,1440]){
      await page.setViewportSize({width,height:800});
      for(let i=0;i<5;i++){
        const before=await page.evaluate('sheet.plan');
        await click('new');
        const after=await page.evaluate('sheet.plan');
        assert.ok(after.every((x,j)=>x!==before[j]));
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
    console.log('Offline browser passed generation, grading, corrections, reloads, guide, undo, keyboard navigation and seven widths.');
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
