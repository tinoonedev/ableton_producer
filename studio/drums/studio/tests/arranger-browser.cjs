const { chromium } = require('playwright');
const { pathToFileURL } = require('node:url');
const assert = require('node:assert/strict');

(async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport:{width:1440,height:900} });
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.goto(pathToFileURL('../index.html').href);
    await page.click('#exportButton');
    const [file] = await Promise.all([
      page.waitForEvent('download'), page.click('[data-export="json"]')
    ]);
    await page.click('a[href*="Drumforge-2.0.0"]');
    await page.setInputFiles('#load', await file.path());
    await page.locator('#toast').filter({hasText:'Arranger copy loaded'}).waitFor({timeout:5000});
    assert.equal(await page.inputValue('#songTitle'), 'Midnight Run');
    assert.ok(await page.isDisabled('#liveTry'));
    await page.click('#freeze');
    await page.click('#liveTry');
    assert.ok(await page.isEnabled('#livePack'));
    await page.click('a[href="../index.html#arranger"]');
    assert.equal(await page.inputValue('#projectTitle'), 'Midnight Run');
    assert.deepEqual(errors, []);
    console.log('Arranger export, Studio import, Live Room and return passed');
  } finally {
    await browser.close();
  }
})().catch(error => {console.error(error); process.exitCode = 1});
