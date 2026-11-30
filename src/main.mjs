import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { T,at,bake } from './kit.mjs';
import { cameras,roomIndex } from './layout.mjs';
import { buildShell,windowGlass } from './architecture.mjs';
import { buildRooms } from './rooms.mjs';
import { buildSnowfield,buildWalkPines,snowfall } from './winter.mjs';
import { globeSnowHeight } from './globe-yard-layout.mjs';
import { snowLettering } from './snow-lettering.mjs';
import { foregroundSnow, enclosedSnow, winterSky } from './atmosphere.mjs';
import { buildGlobe,globeSize } from './globe.mjs';
import { roomLampGain } from './lighting.mjs';
import { createWalkViewer } from './walk.mjs';
import { canStand, floorVisits, roomVisits, gazeLanding, walkingHeight, interiorFloors, routeToGlobeEdge } from './walk-layout.mjs';
import { cameraAngle, joinCameras } from './camera-join.mjs';
import { houseGrowth } from './growth.mjs';
import { chimneySmoke } from './chimney-smoke.mjs';
import { createHouseTour } from './tour.mjs';
import { defaultSnowAmount,maxSnowAmount } from './snow-density.mjs';
import { backgroundMusic } from './background-music.mjs';

const el=id=>document.getElementById(id);
const canvas=el('canvas'),stage=el('stage'), stageStatus=el('stageStatus');
const options=new URLSearchParams(location.search);
const capture=options.get('capture');
const selected=Math.max(0,cameras.findIndex(c=>c.key===capture));
const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
let active=selected, grid=capture==='all', focus=null;
let snowAmount=reducedMotion.matches?0:defaultSnowAmount, preferredSnowAmount=defaultSnowAmount;
const snowSlider=el('snowAmount'),snowSwitch=el('snowSwitch'),snowValue=el('snowValue');
snowSlider.max=String(maxSnowAmount);
const startMusic=capture?null:backgroundMusic(el('backgroundMusic'),el('musicSwitch'));
let daylight=options.get('time')==='day';
let globeMode=options.get('globe')==='inside'?'inside':options.get('globe')==='outside'?'outside':'off';
if(capture)document.body.dataset.capture='true';
const stateSlots=[],tabButtons=[],roomButtons=[];
const overlay=document.createElement('div');overlay.className='view-labels';stage.append(overlay);

stage.style.setProperty('--sky-texture','url("'+winterSky()+'")');
const animateSnow=capture?null:foregroundSnow(stage);
let animateGlobeSnow;
for(let i=0;i<cameras.length;i++){
  const data=cameras[i];
  const slot=document.createElement('div');slot.className='view';slot.dataset.key=data.key;el('views').append(slot);stateSlots.push(slot);
  const tab=document.createElement('button');tab.className='tab';tab.type='button';
  tab.textContent=data.label;el('tabs').append(tab);tabButtons.push(tab);
  tab.addEventListener('click',()=>selectView(i));
  const label=document.createElement('div');label.className='view-label';label.textContent=data.label;overlay.append(label);
}
for(const r of roomIndex){
  const button=document.createElement('button');button.type='button';button.className='room';
  button.style.setProperty('--room',r.color);
  button.innerHTML='<span class="dot" aria-hidden="true"></span><span>'+r.name+'</span>';
  el('roomIndex').append(button);roomButtons.push(button);
  button.addEventListener('click',()=>selectRoom(r));
}

const scale=globeSize.modelScale;
const join=joinCameras();
let transfer, frontWalls, windowCovers, walkPines, pendingRetreat;
let renderer,scene,flakes,controls,dirty=true,w=0,h=0,dpi=1,first=true;
reducedMotion.addEventListener('change',()=>{dirty=true;});
let cam, globeCamera, ortho, lights, openLand, model, globeLand, globe, house, walk;
let growth, growthQueued=false, smoke, smokeOnScreen=false;
let aquarium,fishViewSize=0;
let lettering;
let walking=false;
let tour,tourTimeline;
const tourFade=el('tourFade');
const eyeLevel=1.53;
const entryZoom=3.6;
const globeFrameHeight=45.6;
const globeFrameWidth=27.5;
const globeElevation=.30;
const orbitOrigin=new T.Vector3();
const approachDirection=new T.Vector3();
const approachAim=new T.Vector3();
const approachPan=new T.Vector3();
let globeZoom=1;
let previousFrame=0;
let lastDrawFrame=-Infinity;
const canApproach=()=>globeMode!=='off'&&!grid&&!focus&&!walking&&!transfer;
const floorShortcuts=new Map(floorVisits.flatMap(({floor})=>[[`Numpad${floor+1}`,floor],[`Digit${floor+1}`,floor]]));
const elevationShortcuts={Equal:1,Minus:-1,NumpadAdd:1,PageUp:1,NumpadSubtract:-1,PageDown:-1};
const elevationKeys=new Set();
const lampMaterials=new Map();
const lampGlows=new Map();


function collectLamps(group){
  group.traverse(object=>{
    const m=object.material;
    if(m?.emissiveIntensity>.23)lampMaterials.set(m,m.emissiveIntensity);
    if(object.userData.lampGlow)lampGlows.set(m,m.opacity);
  });
}

const lightColor=new T.Color();
function setLighting(amount=Number(daylight)){
  if(!lights)return;
  const {ambient,key,fill}=lights;
  ambient.color.set('#9ebfff').lerp(lightColor.set('#e3efff'),amount);
  ambient.groundColor.set('#35355a').lerp(lightColor.set('#b49a8b'),amount);
  ambient.intensity=1+.47*amount;
  key.color.set('#a5caff').lerp(lightColor.set('#fff0d7'),amount);
  key.position.set(-9+amount,9+3*amount,-4+12*amount);
  key.intensity=1.55+.58*amount;
  fill.color.set('#839dff').lerp(lightColor.set('#bdd8ff'),amount);
  fill.position.set(7,6+amount,12-21*amount);
  fill.intensity=.44+.15*amount;
  renderer.toneMappingExposure=1.12-.10*amount;
  lights.inspection.intensity=(walking||tour?.frame.kind==='interior') ? .42-.17*amount : 0;
  roomLampGain.value=1-.74*amount;
  for(const [m,value] of lampMaterials)m.emissiveIntensity=value*(1-.66*amount);
  for(const [m,value] of lampGlows)m.opacity=value*(1-.78*amount);
  if(globe)globe.glass.uniforms.daylight.value=amount;
  if(globeLand)globeLand.userData.treeLights.daylight.value=amount;
  flakes.material.uniforms.daylight.value=amount;
  growth.setDaylight(amount);
}

function setEnclosure(){
  if(!scene)return;
  if(globeMode!=='off'&&!globe){
    globe=buildGlobe(scene);
    globeLand=buildSnowfield(scene,true);
    bake(globeLand);
    lettering=snowLettering(globeLand,globeSnowHeight);
    walkPines=buildWalkPines(globeLand);
    bake(walkPines);
    walkPines.visible=false;
    collectLamps(globeLand);
    if(!capture)animateGlobeSnow=enclosedSnow(stage,globeSize);
    setLighting();
  }
  openLand.visible=globeMode==='off';
  model.scale.setScalar(globeMode==='off'?1:globeSize.modelScale);
  if(globe){
    globe.root.visible=globeMode!=='off';
    globeLand.visible=globeMode!=='off';
  }
  flakes.material.uniforms.compact.value=Number(globeMode!=='off');
}
const ready=(s)=>{document.documentElement.dataset.viewer=s;};
function setSnowAmount(value){
  snowAmount=value;
  if(value>0)preferredSnowAmount=value;
  snowSlider.value=String(value);
  snowValue.textContent=value+'%';
  snowSwitch.setAttribute('aria-pressed',String(value>0));
  snowSwitch.setAttribute('aria-label',value?'关闭落雪':'开启落雪');
  dirty=true;
}
setSnowAmount(snowAmount);

function sync(){
  stage.dataset.tour=tour?(tour.paused?'paused':'playing'):'idle';
  el('tourSwitch').lastElementChild.textContent=tour?'退出':'导览';
  el('tourSwitch').setAttribute('aria-pressed',String(!!tour));
  el('tourSwitch').setAttribute('aria-label',tour?'退出导览':'自动导览');
  el('tourSwitch').title=tour?'退出导览 · T':'自动导览 · T';
  el('tourPause').hidden=!tour;
  el('tourPause').textContent=tour?.paused?'继续':'暂停';
  stage.dataset.mode=grid?'grid':'single';
  stage.dataset.globe=globeMode;
  stage.dataset.walking=String(walking);
  stage.dataset.transition=transfer?.kind??'idle';
  el('walkControls').hidden=!walking;
  const stepButton=el('walkSwitch');
  stepButton.hidden=globeMode!=='inside'||grid||!!capture||!!tour;
  stepButton.lastElementChild.textContent=walking?'返回俯览':'步行漫游';
  stage.dataset.time=daylight?'day':'night';
  el('globeSwitch').setAttribute('aria-pressed',String(globeMode!=='off'));
  el('daySwitch').setAttribute('aria-pressed',String(daylight));
  const inside=el('insideSwitch');
  const insideLabel=globeMode==='inside'?'返回球外':'进入球内';
  inside.hidden=globeMode==='off'||!!tour;
  if(inside.lastElementChild.textContent!==insideLabel)inside.lastElementChild.textContent=insideLabel;
  stateSlots.forEach((b,i)=>b.classList.toggle('active',i===active));
  tabButtons.forEach((b,i)=>b.setAttribute('aria-pressed',String(!grid&&!focus&&i===active)));
  roomButtons.forEach((b,i)=>b.setAttribute('aria-pressed',String(!grid&&focus===roomIndex[i])));
  el('gridSwitch').setAttribute('aria-pressed',String(grid));
  el('gridSwitch').lastElementChild.textContent=grid?'返回单视图':'四视图同屏';
  const section=tour?tour.frame.title:walking?'步行漫游':grid?'四视图同屏':focus?focus.level+' · '+focus.name:cameras[active].label;
  const view=globeMode==='inside'?'球内':globeMode==='outside'?'球外':'';
  el('caption').textContent=view?[view,section].join(' · '):section;
  el('reset').disabled=grid;
  if(controls){
    controls.enabled=!grid&&!walking&&!transfer&&!tour;
    controls.zoomSpeed=canApproach()?1.55:.65;
    controls.panSpeed=1;
    controls.maxZoom=canApproach()?entryZoom*2.5:3.5;
  }
}
function framing(camera,height,aspect,minWidth){
  const s=Math.max(height,minWidth/aspect);
  camera.left=-s*aspect/2;camera.right=s*aspect/2;
  camera.top=s/2;camera.bottom=-s/2;
  camera.updateProjectionMatrix();
}
function frame(camera,index,aspect,room=null){
  const outside=globeMode==='outside';
  const scale=globeMode==='inside'?globeSize.modelScale:1;
  const height=outside?globeFrameHeight:(room?room.scale:cameras[index].height)*scale;
  const minimum=outside?globeFrameWidth:room?5.65*scale:22.15*scale;
  framing(camera,height,aspect,minimum);
}
function placeCamera(camera,index,room=null){
  const d=cameras[index];
  const aim=new T.Vector3(...(room?room.aim:d.target));
  const direction=new T.Vector3(...d.eye).sub(new T.Vector3(...d.target));
  if(room)direction.set(0,1.05,23);
  if(globeMode==='outside'){
    aim.set(0,.22,0);
    direction.y=Math.hypot(direction.x,direction.z)*globeElevation;
    direction.setLength(42);
  }
  if(globeMode==='inside'){
    aim.multiplyScalar(globeSize.modelScale);
    direction.setLength(room?8.3:10.4);
  }
  camera.position.copy(aim).add(direction);
  camera.lookAt(aim);
  return aim;
}
function reset(){
  if(!cam)return;
  controls.enableDamping=false;
  controls.update();
  controls.target.copy(placeCamera(cam,active,focus));
  orbitOrigin.copy(controls.target);
  globeZoom=globeMode==='inside'?entryZoom:1;
  cam.zoom=canApproach()?globeZoom:1;
  cam.updateProjectionMatrix();
  controls.update();
  controls.enableDamping=true;
  frame(cam,active,w/Math.max(1,h),focus);
  dirty=true;
}
function approach(){
  const progress=T.MathUtils.clamp(Math.log(globeZoom)/Math.log(entryZoom),0,1);
  const d=cameras[active];
  const aspect=w/h;
  const scale=globeSize.modelScale;
  const outsideSpan=Math.max(globeFrameHeight,globeFrameWidth/aspect);
  const insideSpan=Math.max(d.height,22.15/aspect)*scale;
  globeCamera.zoom=globeZoom<1?globeZoom:
    Math.pow(outsideSpan/insideSpan,progress)*Math.max(1,globeZoom/entryZoom);
  framing(globeCamera,globeFrameHeight,aspect,globeFrameWidth);
  const advance=T.MathUtils.smoothstep(progress,0,1);
  const lift=T.MathUtils.smoothstep(progress,.08,.93);
  approachDirection.copy(cam.position).sub(controls.target).normalize();
  approachAim.set(
    d.target[0]*scale*lift,
    T.MathUtils.lerp(.22,d.target[1]*scale,lift),
    d.target[2]*scale*lift
  );
  approachPan.copy(controls.target).sub(orbitOrigin);
  approachAim.add(approachPan);
  const distance=T.MathUtils.lerp(42,10.4,advance);
  globeCamera.position.copy(approachAim).addScaledVector(approachDirection,distance);
  globeCamera.lookAt(approachAim);

  const opening=T.MathUtils.smoothstep(progress,.62,.90);
  const inside=progress>=.90;
  const next=inside?'inside':'outside';
  if(globeMode!==next){
    globeMode=next;
    sync();
  }
  // Match pointer travel to the displayed lens while the globe zoom eases.
  controls.panSpeed=((globeCamera.top-globeCamera.bottom)/globeCamera.zoom)/((cam.top-cam.bottom)/cam.zoom);
  const pedestalFade=1-T.MathUtils.smoothstep(progress,.70,.89);
  globe.entrance(1-opening,pedestalFade);
  return globeCamera;
}

function startWalking(target,animate=true){
  if(!walk||capture||globeMode!=='inside'||growth.running)return;
  walking=true;
  focus=null;
  grid=false;
  house.setDoorOpen(true);
  lights.inspection.intensity=daylight?.25:.42;
  sync();
  walk.start(target,animate);
  dirty=true;
}

function stopWalking(){
  const wasTransferring=!!transfer;
  transfer=null;
  pendingRetreat=undefined;
  if(!walking&&!wasTransferring)return;
  walking=false;
  walk.stop();
  house.setDoorOpen(false);
  lights.inspection.intensity=0;
  dirty=true;
}

function requestWalking(){
  if(!walk||capture||walking||transfer||grid||globeMode!=='inside'||growth.running)return;
  if(focus){
    startWalking(roomVisits[focus.id]);
    return;
  }
  const camera=approach();
  const {yaw,pitch}=cameraAngle(camera);
  const side=Math.atan2(camera.position.x,camera.position.z);
  const landing={...gazeLanding(side),yaw,pitch};
  transfer={
    kind:'entry', time:0, duration:880, landing,
    start:camera.position.clone(), span:(camera.top-camera.bottom)/camera.zoom
  };
  house.setDoorOpen(true);
  sync();
}

function leaveOrbit(yaw,pitch){
  const elevation=T.MathUtils.clamp(-pitch,.062,.56);
  const azimuth=new T.Vector3(Math.sin(yaw)*Math.cos(elevation),Math.sin(elevation),Math.cos(yaw)*Math.cos(elevation));
  controls.enableDamping=false;
  controls.update();
  controls.target.set(...cameras[active].target).multiplyScalar(scale);
  orbitOrigin.copy(controls.target);
  cam.position.copy(orbitOrigin).addScaledVector(azimuth,10.4);
  cam.lookAt(orbitOrigin);
  controls.update();
  controls.enableDamping=true;
  globeZoom=entryZoom;
  cam.zoom=entryZoom;
  cam.updateProjectionMatrix();
}

function retreat(distance=0,overviewOnly=false){
  if(transfer?.kind==='exit'){
    if(!overviewOnly)transfer.exitZoom=Math.min(transfer.exitZoom,exitZoom(distance));
    return;
  }
  if(!walking)return;
  const pose=walk.pose();
  if(pose.onStairs){
    pendingRetreat={distance,overviewOnly};
    return;
  }
  const landing=gazeLanding(pose.yaw);
  const route=routeToGlobeEdge(pose,landing);
  // A return request from a constrained landing can still use the safe foyer
  // path. No straight segment is drawn through sealed walls.
  const path=route??routeToGlobeEdge(pose,gazeLanding(0));
  if(!path)return;
  const distances=[0];
  const origin=[pose.x,pose.y,pose.z];
  path.unshift(origin);
  for(let i=1;i<path.length;i++){
    const [x,y,z]=path[i], [px,py,pz]=path[i-1];
    distances.push(distances.at(-1)+Math.hypot(x-px,y-py,z-pz));
  }
  walk.stop();
  walking=false;
  const camera=walk.camera;
  transfer={
    kind:'exit',phase:'walk',time:0,pose,path,distances,
    duration:T.MathUtils.clamp(distances.at(-1)*80,450,2550),
    exitZoom:overviewOnly?entryZoom:exitZoom(distance),
    zoom:camera.zoom,
  };
  sync();
  dirty=true;
}

function exitZoom(distance){
  return distance?T.MathUtils.clamp(entryZoom*Math.exp(-Math.max(distance,250)*.00090),1,entryZoom*.84):1;
}

function animateTransfer(dt){
  if(!transfer)return;
  const move=transfer;
  move.time+=dt;
  dirty=true;
  const t=T.MathUtils.clamp(move.time/move.duration,0,1);
  if(t<1)return;
  if(move.kind==='entry'){
    transfer=null;
    startWalking(move.landing,false);
    return;
  }
  if(move.phase==='walk'){
    move.phase='lift';
    move.time=0;
    move.duration=820;
    leaveOrbit(move.pose.yaw,move.pose.pitch);
    return;
  }
  transfer=null;
  house.setDoorOpen(false);
  lights.inspection.intensity=0;
  cam.zoom=move.exitZoom;
  cam.updateProjectionMatrix();
  sync();
}

function transferCamera(){
  const move=transfer;
  const progress=T.MathUtils.clamp(move.time/move.duration,0,1);
  const aspect=w/h;
  const span=Math.max(cameras[active].height,22.15/aspect)*scale;
  const fov=walk.camera.fov;
  if(move.kind==='entry'){
    const t=T.MathUtils.smoothstep(progress,0,1);
    const settle=T.MathUtils.smoothstep(progress,.055,1);
    const [x,z]=move.landing.spot;
    const [ax,ay,az]=move.start;
    const eye=(walkingHeight(move.landing.floor,x,z)+eyeLevel)*scale;
    join.aim(T.MathUtils.lerp(ax,x*scale,t),T.MathUtils.lerp(ay,eye,settle),
      T.MathUtils.lerp(az,z*scale,t),move.landing.yaw,move.landing.pitch);
    join.lens(move.span,fov,aspect,settle);
    return join.camera;
  }
  if(move.phase==='walk'){
    const distance=move.distances.at(-1)*T.MathUtils.smoothstep(progress,0,1);
    let i=1;
    while(i<move.distances.length-1&&move.distances[i]<distance)i++;
    const t=(distance-move.distances[i-1])/Math.max(.0001,move.distances[i]-move.distances[i-1]);
    const [a,b,c]=move.path[i-1], [d,e,f]=move.path[i];
    const x=T.MathUtils.lerp(a,d,t), y=T.MathUtils.lerp(b,e,t), z=T.MathUtils.lerp(c,f,t);
    const lift=move.pose.eyeLift*(1-T.MathUtils.smoothstep(progress,0,.82));
    join.aim(x*scale,(y+eyeLevel+lift)*scale,z*scale,move.pose.yaw,move.pose.pitch);
    join.lens(span,fov,aspect,1,T.MathUtils.lerp(move.zoom,1,progress));
    return join.camera;
  }
  const t=T.MathUtils.smoothstep(progress,0,1);
  const [x,y,z]=move.path.at(-1);
  const destination=approach();
  const {pitch}=cameraAngle(destination);
  join.aim(T.MathUtils.lerp(x*scale,destination.position.x,t),
    T.MathUtils.lerp((y+eyeLevel)*scale,destination.position.y,t),
    T.MathUtils.lerp(z*scale,destination.position.z,t),move.pose.yaw,T.MathUtils.lerp(move.pose.pitch,pitch,t));
  join.lens(span,fov,aspect,1-t);
  return join.camera;
}

function applyTourOrbit(frame){
  controls.target.copy(orbitOrigin);
  controls.target.y+=frame.panY;
  controls.target.z+=frame.panZ;
  const height=Math.sin(frame.tilt),radius=42*Math.cos(frame.tilt);
  cam.position.copy(controls.target).add(approachDirection.set(
    Math.sin(frame.yaw)*radius,42*height,Math.cos(frame.yaw)*radius));
  cam.lookAt(controls.target);
  cam.zoom=globeZoom=frame.zoom;
  cam.updateProjectionMatrix();
}

function applyTourFrame(frame){
  const previous=tour.frame;
  tour.frame=frame;
  const boundary=previous.kind!==frame.kind;
  if(frame.kind==='interior')globeMode='inside';
  else applyTourOrbit(frame.orbit??frame);
  if(boundary)house.setDoorOpen(frame.kind!=='orbit');
  const changedDay=daylight!==(frame.day>=.5);
  daylight=frame.day>=.5;
  if(boundary||frame.day!==previous.day)setLighting(frame.day);
  tourFade.style.opacity=frame.fade;
  if(boundary||changedDay||frame.title!==previous.title)sync();
}

function tourCamera(frame){
  if(frame.kind==='orbit')return approach();
  if(frame.kind==='interior'){
    join.aim(...frame.position.map(value=>value*scale),frame.yaw,frame.pitch);
    join.lens(10,walk.camera.fov,w/h,1,frame.zoom);
    return join.camera;
  }
  const camera=approach(),{destination,progress}=frame;
  const angle=cameraAngle(camera),lerp=T.MathUtils.lerp;
  const [x,y,z]=destination.position.map(value=>value*scale);
  join.aim(lerp(camera.position.x,x,progress),lerp(camera.position.y,y,progress),
    lerp(camera.position.z,z,progress),lerp(angle.yaw,destination.yaw,progress),lerp(angle.pitch,destination.pitch,progress));
  join.lens((camera.top-camera.bottom)/camera.zoom,walk.camera.fov,w/h,progress);
  return join.camera;
}

function startTour(){
  if(!walk||capture||tour)return;
  tourTimeline??=createHouseTour();
  growth.finish();
  growthQueued=false;
  stopWalking();
  elevationKeys.clear();
  active=0;focus=null;grid=false;
  globeMode='outside';daylight=false;
  const frame=tourTimeline.sample(0);
  tour={frame,elapsed:0,lastTime:null,paused:false};
  setEnclosure();setLighting();sync();resize();reset();
  house.setDoorOpen(false);
  applyTourFrame(frame);
  growth.play(0,{fromSeed:true});
  growth.step(0);
  stage.dataset.growth=growth.phase;
  canvas.focus({preventScroll:true});
}

function pauseTour(){
  if(!tour)return;
  tour.paused=!tour.paused;
  tour.lastTime=null;
  sync();
  canvas.focus({preventScroll:true});
}

function stopTour(adopt=true){
  if(!tour)return;
  const {frame}=tour;
  let target;
  if(adopt&&frame.kind!=='orbit'){
    const camera=tourCamera(frame);
    const [x,y,z]=camera.position.toArray().map(value=>value/scale);
    const floor=frame.floor??0;
    if(canStand(floor,x,z)){
      target={floor,spot:[x,z],...cameraAngle(camera),zoom:frame.zoom,
        eyeLift:y-walkingHeight(floor,x,z)-eyeLevel};
    }
  }
  tour=null;
  tourFade.style.opacity=0;
  growth.finish();
  stage.dataset.growth=growth.phase;
  house.setDoorOpen(false);
  if(target)startWalking(target,false);
  else sync();
  setLighting();
  dirty=true;
}

function advanceTour(time){
  const previous=tour.lastTime;
  tour.lastTime=time;
  if(previous===null||tour.paused||document.hidden)return;
  tour.elapsed=Math.min(tourTimeline.duration,tour.elapsed+Math.max(0,time-previous)/1000);
  applyTourFrame(tourTimeline.sample(tour.elapsed));
  growth.step(tour.elapsed*1000);
  if(stage.dataset.growth!==growth.phase)stage.dataset.growth=growth.phase;
  if(tour.elapsed===tourTimeline.duration)stopTour();
  dirty=true;
}

function selectView(i){
  stopTour(false);
  stopWalking();
  active=i;focus=null;grid=false;sync();resize();reset();
}
function selectRoom(r){
  stopTour(false);
  if(walking){
    walk.visit(roomVisits[r.id]);
    canvas.focus({preventScroll:true});
    return;
  }
  stopWalking();
  active=0;focus=r;grid=false;
  if(globeMode==='outside')globeMode='inside';
  setEnclosure();sync();resize();reset();
}
function changeGlobe(mode){
  stopTour(false);
  stopWalking();
  globeMode=mode;
  if(mode==='outside')focus=null;
  setEnclosure();sync();reset();dirty=true;
}
el('globeSwitch').addEventListener('click',()=>changeGlobe(globeMode==='off'?'outside':'off'));
el('tourSwitch').addEventListener('click',()=>tour?stopTour():startTour());
el('tourPause').addEventListener('click',pauseTour);
el('walkSwitch').addEventListener('click',()=>{
  if(walking){
    retreat(0,true);
  }else{
    requestWalking();
  }
});
el('insideSwitch').addEventListener('click',()=>{
  if(walking||transfer?.kind==='exit'){
    retreat();
  }else if(canApproach()){
    cam.zoom=globeMode==='outside'?entryZoom:1;
    cam.updateProjectionMatrix();
    dirty=true;
  }else{
    changeGlobe(globeMode==='outside'?'inside':'outside');
  }
});
function toggleDaylight(){
  stopTour();
  daylight=!daylight;
  setLighting();sync();dirty=true;
}
el('daySwitch').addEventListener('click',toggleDaylight);
el('gridSwitch').addEventListener('click',()=>{stopTour(false);stopWalking();grid=!grid;focus=null;sync();resize();if(!grid)reset();dirty=true;});
snowSlider.addEventListener('input',()=>setSnowAmount(snowSlider.valueAsNumber));
snowSwitch.addEventListener('click',()=>setSnowAmount(snowAmount?0:preferredSnowAmount));
el('reset').addEventListener('click',()=>selectView(active));
canvas.addEventListener('dblclick',()=>{if(!grid&&!walking&&!transfer)selectView(active);});
canvas.addEventListener('pointerdown',()=>stopTour(),true);
canvas.addEventListener('wheel',()=>stopTour(),{capture:true,passive:true});
canvas.addEventListener('wheel',event=>{
  if(!transfer)return;
  event.preventDefault();
  if(transfer.kind==='exit'&&event.deltaY>0)retreat(event.deltaY);
},{passive:false});
sync();

const viewer=el('viewer');
const fullscreenButton=el('fullscreen');
const scenePanel=el('scenePanel'), settingsButton=el('settingsSwitch');
const stageDock=el('stageDock'), stageTools=el('stageTools'), stageGrip=el('stageGrip');
let dockTimer,dockHovered=false;
function showDock(){
  if(capture)return;
  clearTimeout(dockTimer);
  stageDock.dataset.tucked='false';
  stageTools.inert=false;
  stageGrip.hidden=true;
  dockTimer=setTimeout(()=>{
    if(!scenePanel.hidden||dockHovered||stageTools.querySelector(':focus-visible'))return;
    stageDock.dataset.tucked='true';
    stageTools.inert=true;
    stageGrip.hidden=false;
  },10000);
}
for(const type of ['pointerenter','pointerleave']){
  stageDock.addEventListener(type,event=>{
    if(event.pointerType!=='mouse')return;
    dockHovered=type==='pointerenter';
    showDock();
  });
}
stageDock.addEventListener('focusout',event=>{
  if(stageDock.dataset.tucked==='false'&&!stageDock.contains(event.relatedTarget))showDock();
});
stageGrip.addEventListener('click',()=>{
  showDock();
  el('tourSwitch').focus({preventScroll:true});
});
function setSettingsOpen(open){
  scenePanel.hidden=!open;
  settingsButton.setAttribute('aria-expanded',String(open));
  if(!open&&viewer.dataset.expanded!=='true')showDock();
}
settingsButton.addEventListener('click',()=>setSettingsOpen(scenePanel.hidden));
document.addEventListener('pointerdown',event=>{
  if(!scenePanel.hidden&&!scenePanel.contains(event.target)&&!settingsButton.contains(event.target))setSettingsOpen(false);
},true);

function sceneShortcut(event){
  if(!cam||capture||grid||transfer||event.altKey||event.ctrlKey||event.metaKey)return;
  if(!viewer.contains(event.target)||event.target.closest?.('input,select,textarea,[contenteditable]'))return;

  // The main keyboard's + shares the = key and is commonly held with Shift.
  if(elevationShortcuts[event.code]){
    event.preventDefault();
    elevationKeys.add(event.code);
    return;
  }
  if(event.shiftKey)return;

  const floor=floorShortcuts.get(event.code);
  if(floor!==undefined&&globeMode!=='off'){
    event.preventDefault();
    if(event.repeat||growth.running)return;
    const target=floorVisits[floor];
    if(walking){
      walk.visit(target);
    }else{
      globeMode='inside';
      setEnclosure();
      startWalking(target);
    }
    return;
  }

}

function elevationDirection(){
  let rising=false,falling=false;
  for(const code of elevationKeys){
    if(elevationShortcuts[code]>0)rising=true;
    else falling=true;
  }
  return Number(rising)-Number(falling);
}

function syncFullscreen(){
  const wasExpanded=viewer.dataset.expanded==='true';
  const expanded=document.fullscreenElement===viewer||viewer.classList.contains('viewport-fullscreen');
  viewer.dataset.expanded=String(expanded);
  if(expanded!==wasExpanded)dirty=true;
  if(expanded)setSettingsOpen(false);
  else if(wasExpanded)showDock();
  if(wasExpanded&&!expanded)stopTour();
  if(expanded||wasExpanded)canvas.focus({preventScroll:true});
}

fullscreenButton.addEventListener('click',async()=>{
  if(viewer.dataset.expanded==='true')return;
  if(document.fullscreenEnabled&&viewer.requestFullscreen){
    try{
      await viewer.requestFullscreen();
      return;
    }catch{
      // Some embedded and mobile browsers only allow the page to fill the viewport.
    }
  }
  viewer.classList.add('viewport-fullscreen');
  syncFullscreen();
});
document.addEventListener('fullscreenchange',syncFullscreen);
window.addEventListener('keyup',event=>elevationKeys.delete(event.code));
window.addEventListener('blur',()=>elevationKeys.clear());
document.addEventListener('visibilitychange',()=>{
  if(document.hidden)elevationKeys.clear();
  if(tour)tour.lastTime=null;
});
viewer.addEventListener('focusout',event=>{
  if(!viewer.contains(event.relatedTarget)||event.relatedTarget?.closest('input,select,textarea,[contenteditable]'))elevationKeys.clear();
});
document.addEventListener('keydown',event=>{
  const plain=!event.altKey&&!event.ctrlKey&&!event.metaKey&&!event.shiftKey;
  if(event.key==='Escape'&&!scenePanel.hidden){
    setSettingsOpen(false);
    settingsButton.focus({preventScroll:true});
    return;
  }
  if(plain&&event.code==='KeyM'&&!event.repeat&&event.target===canvas&&!capture){
    el('musicSwitch').click();
    return;
  }
  if(plain&&event.code==='KeyT'&&!event.repeat&&event.target===canvas){
    event.preventDefault();
    if(tour)stopTour();else startTour();
    return;
  }
  if(tour){
    if(plain&&event.code==='Space'&&event.target===canvas){
      event.preventDefault();
      if(!event.repeat)pauseTour();
      return;
    }
    if(event.key==='Escape')stopTour();
    else if(!(plain&&event.code==='KeyL'&&viewer.dataset.expanded==='true'))return;
  }
  sceneShortcut(event);
  if(event.code==='Enter'&&event.target===canvas&&!event.repeat&&
    !event.altKey&&!event.ctrlKey&&!event.metaKey&&!event.shiftKey&&globeMode==='inside'&&!walking&&!grid){
    event.preventDefault();
    requestWalking();
  }
  if(event.code==='Space'&&!event.altKey&&!event.ctrlKey&&!event.metaKey&&!event.shiftKey&&
    document.documentElement.dataset.viewer==='ready'&&!capture&&
    !event.target.closest?.('input,textarea,select,[contenteditable],a,button:focus-visible')){
    event.preventDefault();
    if(!event.repeat&&!growth.running)growthQueued=true;
  }
  if(viewer.dataset.expanded!=='true')return;
  if(event.key==='Escape'){
    if(document.fullscreenElement===viewer)document.exitFullscreen().catch(()=>{});
    else{
      viewer.classList.remove('viewport-fullscreen');
      syncFullscreen();
    }
  }
  if(event.code==='KeyL'&&!event.repeat&&!event.altKey&&!event.ctrlKey&&!event.metaKey&&document.documentElement.dataset.viewer==='ready'){
    toggleDaylight();
  }
});
syncFullscreen();

function fallback(){
  ready('fallback');
  stageStatus.innerHTML='<div>这个浏览器暂时无法显示实时 3D。<br><a href="previews/four-views.jpg">打开静态四视图</a></div>';
  for(const b of [...tabButtons,...roomButtons,el('gridSwitch'),snowSwitch,snowSlider,el('reset'),el('daySwitch'),el('globeSwitch'),el('insideSwitch'),el('walkSwitch'),el('tourSwitch'),el('tourPause'),settingsButton,fullscreenButton])b.disabled=true;
}
function resize(){
  if(!renderer)return;
  const width=stage.clientWidth,height=stage.clientHeight;
  if(!width||!height)return;
  const budget=1350000;
  const nextDpi=capture?1:Math.min(devicePixelRatio||1,1.4,Math.sqrt(budget/(width*height)));
  if(width===w&&height===h&&nextDpi===dpi)return;
  w=width;h=height;
  dpi=nextDpi;
  renderer.setPixelRatio(dpi);renderer.setSize(w,h,false);
  frame(cam,active,w/h,focus);
  walk?.resize(w,h);
  dirty=true;
}
function draw(time){
  if(!renderer||w<2||h<2)return;
  renderer.setScissorTest(false);renderer.clear();
  renderer.setScissorTest(true);
  const camera=tour?tourCamera(tour.frame):transfer?transferCamera():walking?walk.camera:canApproach()?approach():cam;
  const touringInside=tour?.frame.kind==='interior';
  const onFoot=touringInside||walking||(transfer?.kind==='exit'&&transfer.phase==='walk');
  const levelHeight=camera.position.y/scale-(walking&&walk.isLifted()?0:eyeLevel);
  const levels=onFoot?interiorFloors(camera.position.x/scale,levelHeight,camera.position.z/scale):[];
  frontWalls.forEach((wall,i)=>{wall.visible=levels.includes(i);});
  for(const covers of windowCovers)covers.visible=!onFoot;
  windowGlass.visible=onFoot;
  if(walkPines)walkPines.visible=onFoot;
  if(globe&&(!canApproach()||touringInside)){
    const outside=globeMode==='outside';
    globe.entrance(Number(outside),Number(outside));
  }
  flakes.visible=capture ? globeMode!=='inside' : snowAmount>0&&(walking||!!transfer||(tour&&tour.frame.kind!=='orbit'));
  flakes.userData.setSnowAmount(capture?100:snowAmount,onFoot&&daylight);
  flakes.material.uniforms.time.value=time;
  const ambientTime=reducedMotion.matches?7.4:time;
  const light=tour?.frame.day??daylight;
  smoke.update(ambientTime,light,growth.smokeAmount);
  aquarium.update(ambientTime);
  if(globeLand?.visible)lettering.update(growth.lettering,reducedMotion.matches&&!growth.running?7.4:time,light);
  smokeOnScreen=false;
  fishViewSize=0;
  const setView=(camera,x,y,vw,vh)=>{
    renderer.setViewport(x,y,vw,vh);renderer.setScissor(x,y,vw,vh);
    growth.resizeView(vh*dpi);
    if(globeLand?.visible){
      lettering.uniforms.pixelHeight.value=vh*dpi;
      globeLand.userData.treeLights.pixelHeight.value=vh*dpi;
    }
    if(flakes.visible){
      const projection=camera.projectionMatrix.elements;
      const perspective=camera.isPerspectiveCamera?1:Math.abs(projection[11])>.0001?.80:0;
      flakes.material.uniforms.perspectiveWeight.value=perspective;
      flakes.material.uniforms.pixelScale.value=perspective
        ? vh*dpi*.80
        : Math.abs(projection[5])*vh*dpi*.5;
    }
    if(globeMode==='outside'){
      const spanX=camera.right-camera.left;
      const spanY=camera.top-camera.bottom;
      const size=globeSize.radius*camera.zoom;
      globe.glass.uniforms.lensExtent.value.set(size/spanX,size/spanY);
    }
    renderer.render(scene,camera);
    smokeOnScreen ||= smoke.visibleIn(camera);
    fishViewSize=Math.max(fishViewSize,aquarium.sizeIn(camera,vh*dpi));
  };
  if(grid){
    const cw=Math.floor(w/2),ch=Math.floor(h/2);
    for(let i=0;i<4;i++){
      const a=i%2===0?cw:w-cw,b=i<2?h-ch:ch;
      placeCamera(ortho[i],i);
      frame(ortho[i],i,a/b);
      setView(ortho[i],i%2===0?0:cw,i<2?ch:0,a,b);
    }
  }else setView(camera,0,0,w,h);
  growth.presented();
  renderer.setScissorTest(false);
  if(first){first=false;stageStatus.hidden=true;ready('ready');}
  stage.dataset.frame=String((Number(stage.dataset.frame)||0)+1);
}
function animate(time){
  if(document.documentElement.dataset.viewer==='fallback')return;
  requestAnimationFrame(animate);
  const dt=previousFrame?Math.min(time-previousFrame,50):16;
  previousFrame=time;
  const elevation=elevationDirection();
  if(walking)walk.step(dt,elevation);
  else if(elevation&&controls.enabled){
    const view=canApproach()?globeCamera:cam;
    const shift=(view.top-view.bottom)/view.zoom*.31*dt/1000*elevation;
    cam.position.y+=shift;
    controls.target.y+=shift;
    dirty=true;
  }
  animateTransfer(dt);
  if(growthQueued&&!transfer){
    if(walking){if(!pendingRetreat)retreat(0,true);}
    else{
      growthQueued=false;
      if(focus)selectView(active);
      growth.play(time);
    }
  }
  if(tour)advanceTour(time);
  else if(growth.step(time)){
    if(stage.dataset.growth!==growth.phase)stage.dataset.growth=growth.phase;
    dirty=true;
  }
  if(controls.enabled&&controls.update())dirty=true;
  if(canApproach()&&globeZoom!==cam.zoom){
    const smoothing=1-Math.exp(-dt/85);
    globeZoom=T.MathUtils.lerp(globeZoom,cam.zoom,smoothing);
    if(Math.abs(globeZoom-cam.zoom)<.0008)globeZoom=cam.zoom;
    dirty=true;
  }
  const inTourScene=tour&&tour.frame.kind!=='orbit';
  const geometrySnow=!capture&&snowAmount>0&&(walking||!!transfer||inTourScene);
  const movingAmbient=!capture&&!reducedMotion.matches&&
    (smokeOnScreen||fishViewSize>0||(globeLand?.visible&&lettering.isOnScreen()));
  const ambientInterval=grid?150:fishViewSize>=125?34:82;
  const elapsedSinceDraw=time-lastDrawFrame;
  if(dirty||(geometrySnow&&elapsedSinceDraw>=32)||(movingAmbient&&elapsedSinceDraw>=ambientInterval)){
    dirty=false;
    draw(capture?7.4:time*.001);
    lastDrawFrame=time;
  }
  animateSnow?.(time,snowAmount>0&&globeMode==='off',daylight,snowAmount);
  animateGlobeSnow?.(time,snowAmount>0&&globeMode!=='off'&&!walking&&!transfer&&!inTourScene,canApproach()?globeCamera:cam,globeMode==='inside',daylight,grid?ortho:null,snowAmount);
}
function start(){
  try{
    renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:'high-performance',preserveDrawingBuffer:!!capture});
    renderer.setClearColor(0x000000,0);
    renderer.outputColorSpace=T.SRGBColorSpace;
    renderer.toneMapping=T.ACESFilmicToneMapping;
    renderer.toneMappingExposure=1.12;
    renderer.autoClear=false;
  }catch(e){console.warn('WebGL could not start',e);fallback();return;}
  scene=new T.Scene();
  lights={
    ambient:new T.HemisphereLight(),
    key:new T.DirectionalLight(),
    fill:new T.DirectionalLight(),
    inspection:new T.AmbientLight('#d9d5ef',0),
  };
  scene.add(...Object.values(lights));
  openLand=buildSnowfield(scene);
  model=at(scene);house=buildShell(model);
  const rooms=buildRooms(model);
  aquarium=rooms.aquarium;
  frontWalls=rooms.frontWalls;
  windowCovers=[house.windowCovers,rooms.windowCovers];
  for(const group of [...frontWalls,...windowCovers]){
    bake(group);
    group.userData.keepTransform=true;
  }
  bake(model);bake(openLand);
  growth=houseGrowth(model);
  smoke=chimneySmoke(house.chimney);
  stage.dataset.growth=growth.phase;
  collectLamps(model);
  collectLamps(openLand);
  flakes=snowfall(scene);
  setEnclosure();
  setLighting();
  ortho=cameras.map(()=>new T.OrthographicCamera(-10,10,7,-7,.1,130));
  cam=new T.OrthographicCamera(-10,10,7,-7,.1,130);
  globeCamera=cam.clone();
  controls=new OrbitControls(cam,canvas);
  controls.enableDamping=true;controls.dampingFactor=.13;
  controls.enablePan=true;controls.screenSpacePanning=true;
  controls.rotateSpeed=.58;controls.zoomSpeed=.65;
  controls.minZoom=.46;controls.maxZoom=3.5;
  controls.maxPolarAngle=Math.PI*.50;controls.minPolarAngle=.06;
  controls.addEventListener('change',()=>{dirty=true;});
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();fallback();},{once:true});
  walk=createWalkViewer({canvas,stage,scale:globeSize.modelScale,change:()=>{dirty=true;},requestOrbit:retreat,
    visited:()=>{pendingRetreat=undefined;},stairReady:()=>{
    if(pendingRetreat){
      const {distance,overviewOnly}=pendingRetreat;
      pendingRetreat=undefined;
      queueMicrotask(()=>retreat(distance,overviewOnly));
    }
  }});
  resize();sync();reset();draw(capture?7.4:performance.now()*.001);dirty=false;
  showDock();
  new ResizeObserver(resize).observe(stage);
  requestAnimationFrame(animate);
}
requestAnimationFrame(()=>requestAnimationFrame(()=>{
  try{start();}catch(e){console.error(e);fallback();}
  startMusic?.();
}));
