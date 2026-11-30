import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright';

const chrome = process.env.CHROME_PATH;
const browser = await chromium.launch({channel:chrome ? undefined : 'chrome',executablePath:chrome});
const errors = [];
try {
  const page = await browser.newPage({viewport:{width:1120,height:800},reducedMotion:'reduce',offline:true});
  page.on('pageerror',error => errors.push(error.message));
  page.on('console',message => { if(message.type()==='error') errors.push(message.text()); });
  await page.goto(new URL('../index.html',import.meta.url).href);
  await page.waitForSelector('html[data-viewer=ready]');
  const canvas = page.locator('#canvas');
  const phase = value => page.waitForFunction(value => document.querySelector('#stage').dataset.growth===value,value,{timeout:10000});
  const save = process.argv.includes('--save');
  if(save) await mkdir('.audit',{recursive:true});
  const screenshot = name => canvas.screenshot(save ? {path:`.audit/growth-${name}.png`} : {});
  // Compare the scene independently of the controls, whose audio icon changes on first input.
  const controlsHidden=await page.addStyleTag({content:'.stage-dock{visibility:hidden}'});
  await canvas.focus();
  const finished = await screenshot('finished');
  const beatTimes = page.evaluate(() => new Promise(resolve => {
    const stage = document.querySelector('#stage'), beats = {};
    const observer = new MutationObserver(() => {
      const name = stage.dataset.growth;
      beats[name] ??= performance.now();
      if(name==='growing'){ observer.disconnect(); resolve(beats); }
    });
    observer.observe(stage,{attributes:true,attributeFilter:['data-growth']});
  }));
  await page.keyboard.press('Space');
  await phase('dissolving');
  await page.waitForTimeout(680);
  const dissolving = await screenshot('dissolving');
  assert.ok(!dissolving.equals(finished),'the finished house changes during its particle dissolve');
  await phase('waiting');
  const clearing = await screenshot('clearing');
  assert.ok(!clearing.equals(dissolving),'the particle cloud clears before the house returns');
  if(save){await page.waitForTimeout(520);await screenshot('star');}
  await phase('growing');
  const beats = await beatTimes;
  assert.ok(beats.growing-beats.waiting>=1100,'there is a visible pause between the dissolve and regrowth');
  const foundation = await screenshot('foundation');
  assert.ok(!foundation.equals(finished),'Space starts a visible animation on the canvas');
  await page.waitForTimeout(1250);
  assert.ok(!(await screenshot('middle')).equals(foundation),'geometry and snow move during the animation');
  if(save){await page.waitForTimeout(1400);await screenshot('upper-floors');}
  await phase('idle');
  assert.ok((await screenshot('restored')).equals(finished),'the house and idle composition are restored');

  await controlsHidden.evaluate(style=>style.remove());
  if(await page.locator('#stageGrip').isVisible())await page.locator('#stageGrip').hover({force:true});
  await page.click('#settingsSwitch');
  await page.click('#globeSwitch');
  await page.click('#fullscreen');
  await page.waitForSelector('#viewer[data-expanded=true]');
  await page.keyboard.press('KeyL');
  await page.waitForSelector('#stage[data-time=day][data-globe=outside]');
  await page.keyboard.press('Space');
  await phase('growing');
  await page.waitForTimeout(1250);
  await screenshot('day-globe');
  assert.equal(await page.locator('#stageDock').isVisible(),false);
  await phase('idle');
  await page.keyboard.press('Escape');
  await page.waitForSelector('#viewer[data-expanded=false]');

  await page.click('#settingsSwitch');
  await page.click('#roomOptions summary');
  await page.locator('.room').filter({hasText:'绿色音乐室'}).click();
  await page.click('#walkSwitch');
  await page.waitForSelector('#stage[data-walking=true]');
  await canvas.focus();
  await page.keyboard.press('Space');
  await page.waitForSelector('#stage[data-transition=exit]');
  await phase('growing');
  await page.waitForSelector('#stage[data-walking=false][data-transition=idle][data-globe=inside]');
  await phase('idle');
  assert.deepEqual(errors,[]);
  console.log('Particle dissolve, pause, moving growth and snow, daylight globe, immersive fullscreen and walking retreat verified.');
} finally {
  await browser.close();
}
