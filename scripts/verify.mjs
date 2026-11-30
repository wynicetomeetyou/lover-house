import {chromium} from 'playwright';
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
const entry=new URL('../index.html',import.meta.url).href;
const chrome=process.env.CHROME_PATH;
const browser=await chromium.launch({headless:true,channel:chrome?undefined:'chrome',executablePath:chrome});
const errors=[], external=[];
const ctx=await browser.newContext({viewport:{width:1500,height:1020},deviceScaleFactor:1,reducedMotion:'reduce',offline:true});
const p=await ctx.newPage();
p.on('pageerror',e=>{errors.push(e.message);console.error(e.stack);});
p.on('console',m=>{if(['warning','error'].includes(m.type()))console.log(m.type(),m.text().slice(0,1500));});
p.on('request',r=>{if(r.url().startsWith('http'))external.push(r.url());});
async function load(q=''){await p.goto(entry+q,{waitUntil:'load'});await p.locator('html[data-viewer]').waitFor({timeout:45000});assert.equal(await p.locator('html').getAttribute('data-viewer'),'ready');}
const save=process.argv.includes('--save');
const browserOptions=['#scenePanel','#stageDock','#walkControls','.view-labels'];
const dockButton=async name=>{
  if(await p.locator('#stageGrip').isVisible())await p.locator('#stageGrip').hover({force:true});
  await p.getByRole('button',{name}).click();
};
async function immersiveStage(){
  const stage=p.locator('#stage');
  for(const selector of browserOptions)assert.equal(await p.locator(selector).isVisible(),false,selector);
  const {width,height}=await stage.boundingBox();
  const {innerWidth,innerHeight}=await p.evaluate(()=>({innerWidth,innerHeight}));
  assert.ok(Math.abs(width-innerWidth)<1&&Math.abs(height-innerHeight)<1,'the scene fills the screen');
  assert.equal(await p.evaluate(()=>document.activeElement.id),'canvas');
}
const rendered=async action=>{
  const before=Number(await p.locator('#stage').getAttribute('data-frame'));
  await action();
  await p.waitForFunction(frame=>Number(document.querySelector('#stage').dataset.frame)>frame,before);
  await p.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))));
};
try{
  if(save){
    for(const [key,w,h] of [['all',2000,1440],['front',1600,1050],['left',1600,1050],['right',1600,1050],['rear',1600,1050]]){
      await p.setViewportSize({width:w,height:h});await load('?capture='+key);
      await p.screenshot({path:'previews/'+(key==='all'?'four-views':key)+'.jpg',quality:94,animations:'disabled',timeout:45000});console.log('Captured',key);
    }
    const newViews=[
      ['globe-night','?capture=front&globe=outside'],
      ['globe-day','?capture=front&globe=outside&time=day'],
      ['day','?capture=front&globe=inside&time=day']
    ];
    for(const [name,query] of newViews){
      await p.setViewportSize({width:1400,height:1020});await load(query);
      await p.screenshot({path:'previews/'+name+'.jpg',quality:93});console.log('Captured',name);
    }
  }
  await p.setViewportSize({width:1470,height:1000});await load();
  await fs.mkdir('.audit',{recursive:true});
  await p.screenshot({path:'.audit/desktop.png'});
  const stage=p.locator('#stage');
  const orbit=await stage.boundingBox();
  assert.equal(await p.locator('#scenePanel').isVisible(),false);
  assert.deepEqual([orbit.width,orbit.height],[1470,1000]);
  const front=await p.locator('#canvas').screenshot();
  await rendered(async()=>{
    await p.mouse.move(orbit.x+orbit.width*.53,orbit.y+orbit.height*.50);
    await p.mouse.down();
    await p.mouse.move(orbit.x+orbit.width*.67,orbit.y+orbit.height*.54,{steps:6});
    await p.mouse.up();
  });
  const turned=await p.locator('#canvas').screenshot();
  assert.ok(!front.equals(turned),'dragging changes the rendered angle');
  await p.waitForFunction(()=>{
    const audio=document.querySelector('#backgroundMusic');
    return audio.loop&&!audio.paused&&audio.currentTime>0;
  });
  await p.locator('#backgroundMusic').evaluate(audio=>{audio.currentTime=audio.duration-.14;});
  await p.waitForFunction(()=>{
    const audio=document.querySelector('#backgroundMusic');
    return !audio.paused&&!audio.seeking&&audio.currentTime<1;
  });
  await dockButton('暂停音乐');
  assert.equal(await p.locator('#backgroundMusic').evaluate(audio=>audio.paused),true);
  await dockButton('场景设置');
  assert.equal(await p.locator('#backgroundMusic').evaluate(audio=>audio.paused),true);
  assert.equal(await p.locator('.tab').count(),4);
  assert.equal(await p.locator('.room').count(),8);
  assert.equal(await p.locator('.room:visible').count(),0);
  await p.locator('#viewOptions summary').click();
  await p.locator('#roomOptions summary').click();
  const fingerprints=[];
  for(const tab of await p.locator('.tab').all()){
    await rendered(()=>tab.click());
    assert.equal(await tab.getAttribute('aria-pressed'),'true');
    fingerprints.push((await p.locator('#canvas').screenshot()).toString('base64').slice(2000,29000));
  }
  assert.equal(new Set(fingerprints).size,4);
  await rendered(()=>p.getByRole('button',{name:'四视图同屏'}).click());
  assert.equal(await p.locator('#stage').getAttribute('data-mode'),'grid');
  assert.equal(await p.locator('.view-label:visible').count(),4);
  await rendered(()=>p.locator('.room').filter({hasText:'蓝色鱼缸房'}).click());
  assert.match(await p.locator('#caption').innerText(),/蓝色鱼缸房/);
  await p.screenshot({path:'.audit/fish.png'});
  await rendered(()=>p.getByRole('button',{name:'复位视角'}).click());
  assert.equal(await p.locator('#caption').innerText(),'正面剖视');
  const snowAmount=p.getByRole('slider',{name:'雪量'});
  assert.equal(await snowAmount.inputValue(),'0');
  await p.getByRole('button',{name:'开启落雪'}).click();
  assert.equal(await snowAmount.inputValue(),'120');
  await rendered(()=>snowAmount.press('End'));
  assert.equal(await p.locator('#snowValue').textContent(),'160%');
  assert.equal(await p.locator('#snowSwitch').getAttribute('aria-pressed'),'true');
  await p.locator('.foreground-snow:visible').waitFor();
  const elapsedFrames=await p.evaluate(async()=>{
    const viewer=document.querySelector('#stage');
    await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)));
    const current=viewer.dataset.frame;
    await new Promise(done=>setTimeout(done,320));
    return Number(viewer.dataset.frame)-Number(current);
  });
  assert.equal(elapsedFrames,0,'foreground snowfall does not redraw the still 3D model');
  await p.getByRole('button',{name:'关闭落雪'}).click();

  const globe=p.getByRole('button',{name:'水晶球'});
  const daylight=p.getByRole('button',{name:'白天'});
  await rendered(()=>globe.click());
  assert.equal(await stage.getAttribute('data-globe'),'outside');
  const globeSnow=p.locator('canvas.globe-snow');
  await p.getByRole('button',{name:'开启落雪'}).click();
  await globeSnow.waitFor({state:'visible'});
  await p.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))));
  const firstGlobeFrame=await stage.getAttribute('data-frame');
  const firstSnow=await globeSnow.evaluate(canvas=>canvas.toDataURL());
  await p.waitForTimeout(350);
  const nextSnow=await globeSnow.evaluate(canvas=>canvas.toDataURL());
  assert.notEqual(firstSnow,nextSnow,'snow inside the globe moves');
  assert.equal(await stage.getAttribute('data-frame'),firstGlobeFrame,'globe snow does not redraw the house');
  await p.getByRole('button',{name:'关闭落雪'}).click();
  await globeSnow.waitFor({state:'hidden'});
  await rendered(()=>p.getByRole('button',{name:'四视图同屏'}).click());
  await rendered(()=>p.getByRole('button',{name:'开启落雪'}).click());
  await globeSnow.waitFor({state:'visible'});
  await p.waitForTimeout(100);
  const gridSnow=await globeSnow.evaluate(canvas=>canvas.toDataURL());
  await p.waitForTimeout(320);
  assert.ok(await globeSnow.evaluate(canvas=>canvas.toDataURL())!==gridSnow,'snow keeps moving in four views');
  await rendered(()=>p.getByRole('button',{name:'关闭落雪'}).click());
  await rendered(()=>p.getByRole('button',{name:'正面剖视'}).click());
  const nightGlobe=await stage.screenshot();
  await rendered(()=>daylight.click());
  assert.equal(await stage.getAttribute('data-time'),'day');
  assert.ok(!nightGlobe.equals(await stage.screenshot()));
  await rendered(()=>p.getByRole('button',{name:'进入球内'}).click());
  await stage.locator('xpath=self::*[@data-globe="inside"]').waitFor();
  assert.equal(await stage.getAttribute('data-globe'),'inside');
  assert.equal(await daylight.getAttribute('aria-pressed'),'true');
  await rendered(()=>p.getByRole('button',{name:'四视图同屏'}).click());
  assert.equal(await stage.getAttribute('data-mode'),'grid');
  assert.equal(await p.locator('.view-label:visible').count(),4);
  await rendered(()=>p.getByRole('button',{name:'返回球外'}).click());
  assert.equal(await stage.getAttribute('data-globe'),'outside');
  await rendered(()=>p.locator('.room').filter({hasText:'粉色卧室'}).click());
  assert.equal(await stage.getAttribute('data-globe'),'inside');
  assert.match(await p.locator('#caption').innerText(),/粉色卧室/);
  await rendered(()=>globe.click());
  assert.equal(await stage.getAttribute('data-globe'),'off');
  assert.equal(await p.locator('#insideSwitch').isVisible(),false);
  await rendered(()=>daylight.click());
  assert.equal(await stage.getAttribute('data-time'),'night');
  await rendered(()=>p.getByRole('button',{name:'复位视角'}).click());
  await rendered(()=>p.setViewportSize({width:390,height:844}));
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await rendered(()=>globe.click());
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await p.locator('#viewOptions summary').click();
  await p.locator('#roomOptions summary').click();
  await p.screenshot({path:'.audit/mobile.png'});

  await p.setViewportSize({width:1470,height:1000});
  await p.locator('#viewOptions summary').click();
  await rendered(()=>p.getByRole('button',{name:'四视图同屏'}).click());
  await rendered(()=>dockButton('全屏展示'));
  const viewer=p.locator('#viewer');
  assert.equal(await viewer.getAttribute('data-expanded'),'true');
  assert.equal(await p.evaluate(()=>document.fullscreenElement?.id),'viewer');
  assert.equal(await stage.getAttribute('data-mode'),'grid');
  await immersiveStage();
  await rendered(()=>p.keyboard.press('l'));
  assert.equal(await stage.getAttribute('data-time'),'day');
  await rendered(()=>p.keyboard.press('Escape'));
  assert.equal(await viewer.getAttribute('data-expanded'),'false');
  assert.equal(await p.evaluate(()=>document.fullscreenElement),null);
  assert.equal(await p.locator('#tabs').isVisible(),false);
  await dockButton('场景设置');
  await rendered(()=>p.getByRole('button',{name:'正面剖视'}).click());
  await rendered(()=>dockButton('全屏展示'));
  await immersiveStage();
  const fullCanvas=await stage.boundingBox();
  const wheelOnScene=async delta=>{
    await p.mouse.move(fullCanvas.x+fullCanvas.width/2,fullCanvas.y+fullCanvas.height/2);
    await rendered(()=>p.mouse.wheel(0,delta));
  };
  assert.equal(await stage.getAttribute('data-time'),'day');
  await wheelOnScene(-500);
  assert.equal(await stage.getAttribute('data-globe'),'outside','partial zoom stays outside');
  await wheelOnScene(-1800);
  await wheelOnScene(-2400);
  await p.locator('#stage[data-globe="inside"]').waitFor();
  await p.waitForTimeout(1050);
  assert.equal(await stage.getAttribute('data-transition'),'idle','zooming close never starts a walking handoff');
  assert.equal(await stage.getAttribute('data-walking'),'false');
  const nearHouse=await p.locator('#canvas').screenshot();
  await rendered(async()=>{
    await p.mouse.down();
    await p.mouse.move(fullCanvas.x+fullCanvas.width/2,fullCanvas.y+fullCanvas.height*.53,{steps:6});
    await p.mouse.up();
  });
  assert.ok(!nearHouse.equals(await p.locator('#canvas').screenshot()),'the orbit still rotates close to the house');
  await p.keyboard.press('Enter');
  await p.locator('#stage[data-walking="true"]').waitFor();
  await immersiveStage();
  assert.equal(await p.locator('#walkPlace').innerText(),'雪地');
  const walkCanvas=p.locator('#canvas');
  const porch=await walkCanvas.screenshot();
  await rendered(async()=>{
    await p.keyboard.down('w');
    await p.waitForTimeout(400);
    await p.keyboard.up('w');
  });
  assert.ok(!porch.equals(await walkCanvas.screenshot()),'keyboard movement moves the first-person camera');
  await rendered(()=>p.keyboard.press('Escape'));
  assert.equal(await viewer.getAttribute('data-expanded'),'false');
  assert.equal(await stage.getAttribute('data-walking'),'true','Escape leaves the camera in the scene');
  await rendered(()=>p.getByRole('combobox',{name:'快速前往楼层'}).selectOption('1'));
  assert.equal(await p.locator('#walkPlace').innerText(),'二楼');
  await rendered(()=>dockButton('全屏展示'));
  await immersiveStage();
  await p.keyboard.press('e');
  await p.waitForFunction(()=>document.querySelector('#walkPlace').textContent==='三楼',undefined,{timeout:50000});
  await rendered(()=>p.keyboard.press('l'));
  assert.equal(await stage.getAttribute('data-walking'),'true');
  assert.equal(await stage.getAttribute('data-time'),'night');
  await wheelOnScene(2200);
  await p.locator('#stage[data-globe="outside"][data-walking="false"]').waitFor({timeout:60000});
  await rendered(()=>p.keyboard.press('Escape'));
  assert.equal(await viewer.getAttribute('data-expanded'),'false');
  assert.equal(await p.evaluate(()=>document.fullscreenElement),null);

  await p.setViewportSize({width:390,height:844});
  await p.evaluate(()=>{document.querySelector('#viewer').requestFullscreen=undefined;});
  await rendered(()=>dockButton('全屏展示'));
  assert.ok(await viewer.evaluate(el=>el.classList.contains('viewport-fullscreen')));
  await immersiveStage();
  assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),390);
  await rendered(()=>p.keyboard.press('Escape'));
  assert.equal(await viewer.getAttribute('data-expanded'),'false');

  assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
  console.log('Verified offline playback and looping music, the compact settings panel, adjustable snowfall, all 4 views, daylight, narrow layout, fullscreen, continuous globe entry, walking and stairs.');
}finally{await browser.close();}
