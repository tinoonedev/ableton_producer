const {chromium,webkit}=require('playwright');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process');

(async()=>{
  for(const engine of [chromium,webkit]){
    const browser=await engine.launch();
    try{
      const page=await browser.newPage({viewport:{width:1440,height:960}});
      page.setDefaultTimeout(5000);
      const errors=[];
      page.on('pageerror',e=>errors.push(e.message));
      page.on('dialog',d=>d.accept());
      await page.goto(pathToFileURL('Drumforge-2.0.0.html').href);
      await page.click('#duplicate');
      assert.equal(await page.locator('.segment').count(),11);
      await page.click('#undo');
      await page.click('#rollToggle');
      const hit=page.locator('.rollHit').first();
      await hit.click();
      await page.fill('#velocityEdit','91');
      await page.fill('#timingEdit','-6.5');
      assert.match(await hit.getAttribute('title'),/velocity 91 · -6.5 ms/);
      await page.click('#undo');
      assert.doesNotMatch(await hit.getAttribute('title'),/-6.5 ms/);
      await page.click('#redo');
      await page.selectOption('#patternPick','Triplet cascade');
      await page.click('#patternUse');
      await page.click('#patternPlay');
      await page.waitForFunction(()=>document.getElementById('playstate').textContent.includes('Take'));
      await page.click('#stop');
      await page.selectOption('#mapping','tight');
      await page.click('#calibration summary');
      await page.click('#factoryMap');
      assert.equal(await page.inputValue('#map-towel'),'101');
      await page.fill('#songTitle','First song');
      await page.click('#archive');
      await page.click('#archive');
      await page.click('#reset');
      await page.fill('#songTitle','Second song');
      await page.click('#archive');
      const before=await page.evaluate(()=>localStorage.getItem('df-1.9-library'));
      await page.click('#album summary');
      const songs=page.locator('#albumSongs input');
      assert.equal(await songs.count(),2);
      await songs.first().check();await songs.last().check();
      await page.fill('#albumName','Record');
      await page.selectOption('#idPreset','tide');
      await page.click('#saveAlbum');
      await page.reload();
      await page.click('#album summary');
      await page.click('#loadAlbum');
      assert.equal(await page.inputValue('#idName'),'Marea');
      await page.click('#albumReview');
      assert.match(await page.textContent('#albumReport'),/First song/);
      for(const selector of ['#albumZip','#productionZip']){
        const [file]=await Promise.all([page.waitForEvent('download'),page.click(selector)]);
        const path=await file.path();
        execFileSync('unzip',['-tq',path]);
        const list=execFileSync('unzip',['-Z1',path],{encoding:'utf8'});
        assert.equal(list.match(/Full Song.mid/g).length,selector==='#albumZip'?2:1);
        assert.match(list,/Parts\/Kick.mid/);
        assert.match(list,/Quality.json/);
      }
      assert.equal(await page.evaluate(()=>localStorage.getItem('df-1.9-library')),before);
      assert.deepEqual(errors,[]);
      console.log(engine.name(),'roll, factory routing, audio transport, album recall and ZIP integrity passed');
    }finally{await browser.close()}
  }
})().catch(e=>{console.error(e);process.exitCode=1});
