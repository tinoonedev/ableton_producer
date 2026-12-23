// Run separately with Playwright and installed browser binaries.
const {chromium,webkit}=require('playwright');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');
(async()=>{
 for(const engine of [chromium,webkit]){
  const browser=await engine.launch();
  try{
   for(const [width,height] of [[320,640],[390,844],[412,915],[844,390],[768,1024]]){
    const page=await browser.newPage({viewport:{width,height},isMobile:true,hasTouch:true});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.goto(pathToFileURL(width < 760 ? '../index.html' : 'Drumforge-2.0.0.html').href);
    await page.waitForURL('**/Drumforge-2.0.0.html');
    for(const [key,selector] of Object.entries({Song:'.arranger',Files:'#shelf',Setup:'#generate',Feel:'#liveTry',Grid:'#grid'})){
     await page.tap('#tab'+key);
     await page.locator(selector).waitFor({state:'visible'});
     assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),key+' exceeds '+width);
    }
    await page.selectOption('#phoneSection','1');
    const kick=page.locator('[aria-label^="Kick step 1 "]');
    if(await kick.getAttribute('aria-pressed')==='false')await kick.tap();
    assert.ok((await kick.boundingBox()).width>=44);
    await page.tap('#hitMode');await kick.tap();
    await page.locator('#hitVel').fill('87');await page.locator('#hitTime').fill('7.5');
    await page.tap('#hitForm [type=submit]');
    assert.match(await kick.getAttribute('aria-label'),/velocity 87/);
    await page.tap('#jump3');
    assert.ok(await page.locator('#gridScroll').evaluate(el=>el.scrollLeft>0));
    await page.tap('#phoneUndo');await page.tap('#phoneRedo');
    await page.tap('#tabFeel');await page.tap('#liveTry');
    const [download]=await Promise.all([page.waitForEvent('download'),page.tap('#livePack')]);
    assert.equal(await download.failure(),null);
    assert.deepEqual(errors,[]);
    await page.close();
   }
  }finally{await browser.close()}
 }
})().catch(err=>{console.error(err);process.exitCode=1});
