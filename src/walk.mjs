import { T } from './kit.mjs';
import { floorNames } from './layout.mjs';
import { safeWalkPitch } from './camera-join.mjs';
import { canStand, walkStep, walkingHeight, gardenVisit, floorVisits, stairsNear, stairRoute } from './walk-layout.mjs';

const keysForMovement=new Set(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowLeft','ArrowDown','ArrowRight']);

export function createWalkViewer({canvas,stage,scale,change,requestOrbit,stairReady,visited}){
  const camera=new T.PerspectiveCamera(59,1,.035,90);
  camera.rotation.order='YXZ';
  const pointers=new Map();
  const keys=new Set();
  const held=new Map();
  const controls=stage.querySelector('#walkControls');
  const up=controls.querySelector('[data-stairs="1"]');
  const down=controls.querySelector('[data-stairs="-1"]');
  const floorLabel=controls.querySelector('#walkPlace');
  let enabled=false, floor=0, x=0,z=0,y=0,yaw=0,pitch=0,zoom=1, travel;
  let eyeLift=0;
  let gestureWidth=0;
  const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
  let shading;
  const isLifted=()=>Math.abs(eyeLift)>.025;

  function drawCamera(){
    camera.position.set(x*scale,(y+1.53+eyeLift)*scale,z*scale);
    camera.rotation.set(pitch,yaw,0);
    change();
  }

  function clearInputs(){
    keys.clear();
    pointers.clear();
    held.clear();
    gestureWidth=0;
  }

  function setLens(value){
    zoom=T.MathUtils.clamp(value,1,1.75);
    camera.zoom=zoom;
    camera.updateProjectionMatrix();
    change();
  }

  function stairsUI(){
    up.disabled=!!travel||!stairsNear(floor,x,z,1);
    down.disabled=!!travel||!stairsNear(floor,x,z,-1);
    up.hidden=up.disabled;
    down.hidden=down.disabled;
    const label=isLifted()?'悬浮视角':travel?'楼梯':floor===0&&z>3.45?'雪地':floorNames[floor];
    if(floorLabel.textContent!==label)floorLabel.textContent=label;
  }

  function fadeIn(){
    if(reducedMotion.matches)return;
    shading?.cancel();
    shading=stage.querySelector('#walkFade').animate([{opacity:.85},{opacity:0}],{duration:285,easing:'ease-out'});
  }

  function visit(target=gardenVisit,animate=true){
    const [sx,sz]=target.spot;
    if(!canStand(target.floor,sx,sz))return;
    floor=target.floor;
    x=sx;z=sz;
    y=walkingHeight(floor,x,z);
    eyeLift=target.eyeLift??0;
    yaw=target.yaw??Math.atan2(x-target.look[0],z-target.look[1]);
    pitch=safeWalkPitch(target.pitch??-.10);
    travel=null;
    visited?.();
    setLens(target.zoom??1);
    stairsUI();
    drawCamera();
    if(animate)fadeIn();
  }

  function stairs(direction){
    if(!enabled||travel)return;
    const link=stairsNear(floor,x,z,direction);
    if(!link)return;
    const points=stairRoute(link,direction);
    points.unshift([x,y,z]);
    const samples=[0];
    for(let i=1;i<points.length;i++){
      const [a,b,c]=points[i-1], [d,e,f]=points[i];
      samples.push(samples.at(-1)+Math.hypot(d-a,e-b,f-c));
    }
    travel={points,samples,at:0,destination:direction>0?link.to:link.from};
    stairsUI();
    change();
  }

  function travelFrame(dt){
    const {points,samples,destination}=travel;
    travel.at=Math.min(samples.at(-1),travel.at+dt*1.98);
    let i=1;
    while(i<samples.length-1&&samples[i]<travel.at)i++;
    const t=(travel.at-samples[i-1])/Math.max(.0001,samples[i]-samples[i-1]);
    const [a,b,c]=points[i-1],[d,e,f]=points[i];
    x=T.MathUtils.lerp(a,d,t);y=T.MathUtils.lerp(b,e,t);z=T.MathUtils.lerp(c,f,t);
    if(travel.at>=samples.at(-1)){
      floor=destination;
      travel=null;
      stairReady?.();
    }
    stairsUI();
    drawCamera();
  }

  function look(dx,dy){
    yaw-=dx*.0045;
    pitch=safeWalkPitch(pitch-dy*.0043);
    drawCamera();
  }

  function moveRelative(lateral,forward){
    const dx=-Math.sin(yaw)*forward+Math.cos(yaw)*lateral;
    const dz=-Math.cos(yaw)*forward-Math.sin(yaw)*lateral;
    const [nx,nz]=walkStep((a,b)=>canStand(floor,a,b),x,z,dx,dz);
    if(nx===x&&nz===z)return;
    x=nx;z=nz;
    stairsUI();
    drawCamera();
  }

  function step(time,elevation){
    if(!enabled)return;
    const dt=Math.min(.045,time/1000);
    if(elevation){
      // Move only the lens so solid floors and eye-level correction don't stop the lift.
      const wasLifted=isLifted();
      eyeLift+=elevation*dt*3.25;
      if(wasLifted!==isLifted())stairsUI();
      drawCamera();
      return;
    }
    if(travel){
      travelFrame(dt);
      return;
    }
    if(!keys.size&&!held.size&&Math.abs(y-walkingHeight(floor,x,z))<=.002)return;
    const movement=new Set([...keys,...held.values()]);
    const vertical=Number(movement.has('KeyW')||movement.has('ArrowUp'))-Number(movement.has('KeyS')||movement.has('ArrowDown'));
    const lateral=Number(movement.has('KeyD')||movement.has('ArrowRight'))-Number(movement.has('KeyA')||movement.has('ArrowLeft'));
    if(vertical||lateral){
      const pace=2.15*dt/(Math.hypot(vertical,lateral)||1);
      moveRelative(lateral*pace,vertical*pace);
    }
    const target=walkingHeight(floor,x,z);
    if(Math.abs(y-target)>.002){
      y=T.MathUtils.lerp(y,target,1-Math.exp(-dt*14));
      drawCamera();
    }
  }

  function resize(width,height){
    if(!height)return;
    camera.aspect=width/height;
    camera.fov=camera.aspect<.8?69:59;
    camera.updateProjectionMatrix();
  }

  function start(target,animate=true){
    enabled=true;
    visit(target,animate);
    if(controls.matches(':focus-within'))return;
    canvas.focus({preventScroll:true});
  }

  function stop(){
    enabled=false;
    travel=null;
    clearInputs();
    shading?.cancel();
  }

  function wheel(delta){
    if(delta<0){
      setLens(zoom*Math.exp(-delta*.0013));
    }else if(zoom>1.001){
      const next=zoom/Math.exp(delta*.0013);
      setLens(next);
      if(next<.91)requestOrbit(Math.log(.91/next)/.0013);
    }else{
      requestOrbit(delta);
    }
  }

  canvas.addEventListener('wheel',event=>{
    if(!enabled)return;
    event.preventDefault();
    const units=event.deltaMode===1?16:event.deltaMode===2?stage.clientHeight:1;
    wheel(event.deltaY*units);
  },{passive:false});
  canvas.addEventListener('contextmenu',event=>{if(enabled)event.preventDefault();});
  canvas.addEventListener('pointerdown',event=>{
    if(!enabled||(event.pointerType==='mouse'&&event.button!==0&&event.button!==2))return;
    const pan=event.pointerType==='mouse'&&event.button===2;
    pointers.set(event.pointerId,{x:event.clientX,y:event.clientY,pan});
    canvas.setPointerCapture(event.pointerId);
    gestureWidth=0;
  });
  canvas.addEventListener('pointermove',event=>{
    if(!enabled||!pointers.has(event.pointerId))return;
    const previous=pointers.get(event.pointerId);
    const point={x:event.clientX,y:event.clientY,pan:previous.pan};
    pointers.set(event.pointerId,point);
    if(pointers.size>1){
      const [a,b]=pointers.values();
      const width=Math.hypot(a.x-b.x,a.y-b.y);
      if(gestureWidth>10&&width>10)wheel(-Math.log(width/gestureWidth)*850);
      gestureWidth=width;
    }else if(previous.pan){
      if(!travel)moveRelative((previous.x-point.x)*.011,(point.y-previous.y)*.011);
    }else{
      look(point.x-previous.x,point.y-previous.y);
    }
  });
  for(const event of ['pointerup','pointercancel','lostpointercapture']){
    canvas.addEventListener(event,e=>{pointers.delete(e.pointerId);gestureWidth=0;});
  }
  window.addEventListener('keydown',event=>{
    if(!enabled||event.altKey||event.ctrlKey||event.metaKey)return;
    if(!viewerHasFocus(canvas))return;
    if(event.code==='KeyE'&&!event.repeat){
      event.preventDefault();
      if(!up.disabled)stairs(1);
      else stairs(-1);
    }
    if(keysForMovement.has(event.code)){
      event.preventDefault();
      keys.add(event.code);
    }
  });
  window.addEventListener('keyup',event=>keys.delete(event.code));
  window.addEventListener('blur',clearInputs);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)clearInputs();});
  for(const button of controls.querySelectorAll('[data-move]')){
    button.addEventListener('pointerdown',event=>{
      if(!enabled)return;
      event.preventDefault();
      held.set(event.pointerId,button.dataset.move);
      button.setPointerCapture(event.pointerId);
    });
    for(const event of ['pointerup','pointercancel','lostpointercapture'])button.addEventListener(event,e=>held.delete(e.pointerId));
  }
  up.addEventListener('click',()=>stairs(1));
  down.addEventListener('click',()=>stairs(-1));
  controls.querySelector('#walkFloor').addEventListener('change',event=>{
    const value=event.target.value;
    if(value!==''){
      const next=Number(value);
      visit(floorVisits[next]);
      canvas.focus({preventScroll:true});
    }
    event.target.value='';
  });

  return {camera,start,stop,step,resize,visit,isLifted,
    pose:()=>({floor,x,y,z,yaw,pitch,zoom,eyeLift,onStairs:!!travel})};
}

function viewerHasFocus(canvas){
  const active=document.activeElement;
  return active===canvas||active===document.body||
    (canvas.closest('#viewer').contains(active)&&!active.matches('input,select,textarea,[contenteditable]'));
}
