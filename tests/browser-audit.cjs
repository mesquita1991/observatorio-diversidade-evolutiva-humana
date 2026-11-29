const {chromium}=require('playwright');
const axe=require.resolve('axe-core/axe.min.js');
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const path=require('node:path');
(async()=>{
const browser=await chromium.launch({headless:true,args:['--no-sandbox']});
const findings=[];
try{
for(const [width,height] of [[1440,900],[768,1024],[390,844],[360,800]]){
 const page=await browser.newPage({viewport:{width,height}});
 const errors=[];page.on('pageerror',e=>errors.push(String(e)));
 await page.goto(pathToFileURL(path.resolve('site/index.html')).href);
 await page.waitForSelector('#records tbody tr');
 assert.equal(await page.locator('#records tbody tr').count(),317);
 await page.keyboard.press('Tab');
 assert.equal(await page.evaluate(()=>document.activeElement.className),'skip');
 await page.keyboard.press('Enter');
 assert.equal(await page.evaluate(()=>document.activeElement.id),'conteudo');
 await page.click('[data-research-preset="1kg"]');
 assert.equal(await page.locator('#records tbody tr').count(),234);
 await page.selectOption('#f_sample_scope','1KG população constituinte');
 assert.equal(await page.locator('#records tbody tr').count(),234);
 await page.selectOption('#f_variant','rs1426654');
 assert.equal(await page.locator('#records tbody tr').count(),26);
 assert.equal(await page.locator('#b option').count(),25);
 assert.equal(await page.evaluate(()=>makeReport('selection').rows.length),26);
 assert.equal(await page.evaluate(()=>makeReport('map').rows.length),26);
 const report=await page.evaluate(()=>makeReport('comparison'));
 assert.equal(report.rows.length,2);
 assert.ok(report.text.includes('Diferença B − A:')&&report.text.includes('SHA-256')&&report.html.includes('Apêndice de rastreabilidade'));
 await page.click('[data-report-mode="comparison"]');
 assert.equal(await page.locator('#reportmode').inputValue(),'comparison');
 const event=page.waitForEvent('download');
 await page.click('#report-txt');
 assert.equal((await event).suggestedFilename(),'relatorio-comparison.txt');
 await page.selectOption('#reportmode','selection');
 await page.selectOption('#f_panel_group','EUR');
 assert.equal(await page.locator('#records tbody tr').count(),5);
 assert.equal(await page.evaluate(()=>makeReport('selection').rows.length),5);
 await page.click('#reset');
 assert.equal(await page.locator('#records tbody tr').count(),317);
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'horizontal overflow '+width);
 assert.equal(await page.evaluate(()=>makeReport('all').rows.length),317);
 assert.equal(await page.evaluate(()=>makeReport('time').rows.length),4);
 await page.selectOption('#reportmode','all');
 const download=page.waitForEvent('download');await page.click('#report-html');assert.equal((await download).suggestedFilename(),'relatorio-all.html');
 await page.selectOption('#reportmode','selection');
 await page.addScriptTag({path:axe});
 const result=await page.evaluate(async()=>await axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']}}));
 findings.push({width,violations:result.violations.map(v=>({id:v.id,impact:v.impact,targets:v.nodes.slice(0,4).map(n=>n.target)})),incomplete:result.incomplete.map(v=>v.id)});
 assert.deepEqual(errors,[]);
 await page.close();
}
console.log('BROWSER AUDIT',JSON.stringify(findings));
assert.ok(findings.every(f=>!f.violations.some(v=>v.impact==='critical'||v.impact==='serious')),'serious/critical axe violations');
}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});
