const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const {resolve}=require('node:path');
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true});
 try{
 const page=await browser.newPage({offline:true});
 await page.goto(pathToFileURL(resolve(process.argv[2]||'index.html')).href);
 await page.evaluate('window.print=()=>{};openPage("exam");printExam(bank.map((_,i)=>i))');
 await page.emulateMedia({media:'print'});
 const heights=await page.evaluate('[...document.querySelectorAll("article")].map(a=>a.offsetHeight)');
 console.log('Tallest sheet',Math.max(...heights),'available height',9.9*96);
 await page.setViewportSize({width:710,height:945});
 await page.screenshot({path:'print.png'});
 const buf=await page.pdf({preferCSSPageSize:true,displayHeaderFooter:false});
 const pages=buf.toString('latin1').match(/\/Type\s*\/Page\b/g).length;
 console.log(pages,'pages for',heights.length,'sheets');
 assert.equal(pages,heights.length);
 }finally{await browser.close()}
})()
